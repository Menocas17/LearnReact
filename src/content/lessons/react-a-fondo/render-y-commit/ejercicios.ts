import type { ExerciseDef } from "@/content/types";

/** B + A: el tipo de lo que acepta un setter (valor o actualizador) y cómo se aplica. */
const setter: ExerciseDef = {
  id: "react-render-tipo-setter",
  title: "El tipo del setter: valor o actualizador",
  language: "ts",
  concepts: ["react.batching"],
  instructions:
    "El setter de `useState` acepta un valor nuevo o un actualizador `(previo) => nuevo`. En /setter.ts, `Accion<S>` solo admite valores. Define `Accion<S>` como la unión de `S` y una función que recibe el estado previo y devuelve el siguiente, de modo que `Setter<number>` acepte `1` y `(n) => n + 1` (con `n` inferido como number, sin anotarlo) pero rechace `\"x\"`, `(n) => String(n)` y `(n: string) => 1`. No uses `any`. Después implementa `siguiente(actual, accion)` (aplica una sola acción) y `procesarCola(inicial, cola)`, que recorre la cola en orden como hace React: un valor sustituye al estado y un actualizador recibe el estado acumulado. Simplificación: `S` no es nunca una función.",
  starter: {
    "/setter.ts": `export type Accion<S> = S;
export type Setter<S> = (accion: Accion<S>) => void;

export function siguiente<S>(actual: S, accion: Accion<S>): S {
  return accion;
}

export function procesarCola<S>(inicial: S, cola: Accion<S>[]): S {
  return inicial;
}
`,
  },
  tests: {
    "/setter.test.ts": `import { procesarCola, siguiente } from "./setter";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts":
    'import type { Setter } from "./setter";\\n' +
    "declare const setN: Setter<number>;\\n" +
    "declare const setU: Setter<{ nombre: string; edad: number }>;\\n" +
    cuerpo,
});

test("compila sin errores de tipos y sin any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/setter.ts"]).not.toMatch(/\\bany\\b/);
});

test("el setter acepta valores y actualizadores con el parámetro inferido", async () => {
  await expectNoTypeErrors(
    uso(
      "setN(1);\\n" +
        "setN((n) => n + 1);\\n" +
        "setU({ nombre: 'Ana', edad: 3 });\\n" +
        "setU((u) => ({ ...u, edad: u.edad + 1 }));\\n",
    ),
  );
});

test("un valor de otro tipo es un error (2345)", async () => {
  await expectTypeError(uso("setN('x');\\n"), 2345);
  await expectTypeError(uso("setU({ nombre: 'Ana' });\\n"), 2345);
});

test("un actualizador que devuelve otro tipo es un error (2345)", async () => {
  await expectTypeError(uso("setN((n) => String(n));\\n"), 2345);
});

test("un actualizador que declara otro tipo de parámetro es un error (2345)", async () => {
  await expectTypeError(uso("setN((n: string) => 1);\\n"), 2345);
});

test("siguiente aplica un valor o un actualizador", () => {
  expect(siguiente(5, 7)).toBe(7);
  expect(siguiente(5, (n) => n * 2)).toBe(10);
  expect(siguiente("a", (s) => s + "b")).toBe("ab");
});

test("procesarCola: varios valores, gana el último", () => {
  expect(procesarCola(0, [1, 1, 1])).toBe(1);
});

test("procesarCola: los actualizadores se encadenan sobre el estado acumulado", () => {
  expect(procesarCola(0, [(n) => n + 1, (n) => n + 1, (n) => n + 1])).toBe(3);
  expect(procesarCola(1, [(n) => n + 1, (n) => n * 2])).toBe(4);
});

test("procesarCola: mezcla de valores y actualizadores (tabla de la documentación)", () => {
  expect(procesarCola(0, [5, (n) => n + 1])).toBe(6);
  expect(procesarCola(0, [5, (n) => n + 1, 42])).toBe(42);
});

test("procesarCola: cola vacía y objetos sin mutar la entrada", () => {
  expect(procesarCola(3, [])).toBe(3);
  const inicial = Object.freeze({ a: 1 });
  const r = procesarCola<{ a: number }>(inicial, [(p) => ({ a: p.a + 1 }), (p) => ({ a: p.a * 10 })]);
  expect(r).toEqual({ a: 20 });
  expect(inicial).toEqual({ a: 1 });
});
`,
  },
  solution: {
    "/setter.ts": `export type Accion<S> = S | ((previo: S) => S);
export type Setter<S> = (accion: Accion<S>) => void;

export function siguiente<S>(actual: S, accion: Accion<S>): S {
  return typeof accion === "function" ? (accion as (previo: S) => S)(actual) : accion;
}

export function procesarCola<S>(inicial: S, cola: Accion<S>[]): S {
  let estado = inicial;
  for (const accion of cola) estado = siguiente(estado, accion);
  return estado;
}
`,
  },
  hints: [
    "`type Accion<S> = S | ((previo: S) => S)`: así el parámetro `n` de `(n) => n + 1` se infiere como number.",
    "Para distinguir un actualizador de un valor usa `typeof accion === \"function\"` (y una aserción de tipo para llamarlo).",
    "`procesarCola` es un bucle que va guardando el estado acumulado y se lo pasa a cada acción.",
  ],
};

/** C (React): batching y actualizadores en un componente real. */
const contador: ExerciseDef = {
  id: "react-render-contador-actualizadores",
  title: "Tres setN seguidos y un temporizador",
  language: "tsx",
  concepts: ["react.batching", "react.render-commit"],
  instructions:
    "En /contador.tsx, el botón \"+3\" llama tres veces a `setN(n + 1)` y solo suma 1; \"(+1) x2\" debería dar (n + 1) * 2 y no lo hace; y \"+1 diferido\" suma 1 tras 10 ms pero, pulsado dos veces seguidas antes de que el primer temporizador se dispare, solo suma 1 en total. Arréglalos usando actualizadores `setN((x) => ...)` sin cambiar los textos ni los `data-accion`. Cada clic debe producir un único commit (no uses `flushSync`).",
  starter: {
    "/contador.tsx": `import { useState } from "react";

export function Contador() {
  const [n, setN] = useState(0);

  function sumarTres() {
    setN(n + 1);
    setN(n + 1);
    setN(n + 1);
  }

  function sumarUnoYDuplicar() {
    setN(n + 1);
    setN(n * 2);
  }

  function sumarUnoDiferido() {
    setTimeout(() => setN(n + 1), 10);
  }

  return (
    <div>
      <p>Cuenta: {n}</p>
      <button data-accion="tres" onClick={sumarTres}>+3</button>
      <button data-accion="duplicar" onClick={sumarUnoYDuplicar}>(+1) x2</button>
      <button data-accion="diferido" onClick={sumarUnoDiferido}>+1 diferido</button>
    </div>
  );
}
`,
  },
  tests: {
    "/contador.test.tsx": `import { Profiler } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act, render } from "learnreact/dom";
import { Contador } from "./contador";

const boton = (accion: string) => "button[data-accion='" + accion + "']";
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("render inicial", () => {
  expect(renderToStaticMarkup(<Contador />)).toContain("Cuenta: 0");
});

test("+3 suma tres en cada clic y solo hace un commit por clic", async () => {
  let commits = 0;
  const view = await render(
    <Profiler id="c" onRender={() => commits++}>
      <Contador />
    </Profiler>,
  );
  commits = 0;
  await view.click(boton("tres"));
  expect(view.text()).toContain("Cuenta: 3");
  expect(commits).toBe(1);
  await view.click(boton("tres"));
  expect(view.text()).toContain("Cuenta: 6");
  expect(commits).toBe(2);
});

test("(+1) x2 encadena los dos cambios sobre el estado acumulado", async () => {
  const view = await render(<Contador />);
  await view.click(boton("duplicar"));
  expect(view.text()).toContain("Cuenta: 2");
  await view.click(boton("duplicar"));
  expect(view.text()).toContain("Cuenta: 6");
});

test("las dos operaciones se combinan en el orden de los clics", async () => {
  const view = await render(<Contador />);
  await view.click(boton("tres"));
  await view.click(boton("duplicar"));
  expect(view.text()).toContain("Cuenta: 8");
});

test("dos clics seguidos en +1 diferido suman 2 en total", async () => {
  const view = await render(<Contador />);
  await view.click(boton("diferido"));
  await view.click(boton("diferido"));
  await act(async () => {
    await dormir(60);
  });
  expect(view.text()).toContain("Cuenta: 2");
});

test("no se usa flushSync", () => {
  expect(studentFiles()["/contador.tsx"]).not.toMatch(/flushSync/);
});
`,
  },
  solution: {
    "/contador.tsx": `import { useState } from "react";

export function Contador() {
  const [n, setN] = useState(0);

  function sumarTres() {
    setN((x) => x + 1);
    setN((x) => x + 1);
    setN((x) => x + 1);
  }

  function sumarUnoYDuplicar() {
    setN((x) => x + 1);
    setN((x) => x * 2);
  }

  function sumarUnoDiferido() {
    setTimeout(() => setN((x) => x + 1), 10);
  }

  return (
    <div>
      <p>Cuenta: {n}</p>
      <button data-accion="tres" onClick={sumarTres}>+3</button>
      <button data-accion="duplicar" onClick={sumarUnoYDuplicar}>(+1) x2</button>
      <button data-accion="diferido" onClick={sumarUnoDiferido}>+1 diferido</button>
    </div>
  );
}
`,
  },
  hints: [
    "En un mismo render `n` vale siempre lo mismo: `setN(n + 1)` tres veces es `setN(0 + 1)` tres veces.",
    "`setN((x) => x + 1)` pone en la cola «haz algo con el valor que haya en ese momento».",
    "El temporizador también captura el `n` del render en que se creó: usa un actualizador dentro del callback.",
  ],
};

/** C (React): el render debe ser puro; React puede llamarlo más de una vez. */
const listaNumerada: ExerciseDef = {
  id: "react-render-lista-impura",
  title: "La lista que se numera a sí misma",
  language: "tsx",
  concepts: ["react.render-commit"],
  instructions:
    "En /lista-numerada.tsx, cada `Fila` incrementa una variable del módulo mientras se renderiza para saber su número. Con un solo render parece funcionar, pero si ocultas y vuelves a mostrar la lista, o si React llama a los componentes más de una vez (como hace `StrictMode` en desarrollo), los números salen mal. Haz que el render sea puro: el número debe calcularse a partir de las props (por ejemplo el índice de `map`), sin variables externas mutadas durante el render. El formato de cada fila es `N. texto`.",
  starter: {
    "/lista-numerada.tsx": `import { useState } from "react";

let contador = 0;

function Fila({ texto }: { texto: string }) {
  contador += 1;
  return <li>{contador}. {texto}</li>;
}

export function ListaNumerada({ textos }: { textos: string[] }) {
  const [visible, setVisible] = useState(true);
  return (
    <div>
      <button onClick={() => setVisible(!visible)}>Alternar</button>
      {visible && (
        <ul>
          {textos.map((t) => (
            <Fila key={t} texto={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
`,
  },
  tests: {
    "/lista-numerada.test.tsx": `import { StrictMode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { ListaNumerada } from "./lista-numerada";

const textos = ["Revisar PR", "Escribir tests", "Desplegar"];
const filas = (view: { queryAll: (s: string) => Element[] }) => view.queryAll("li").map((li) => li.textContent);

test("misma entrada, misma salida: dos renders del servidor dan el mismo HTML", () => {
  const a = renderToStaticMarkup(<ListaNumerada textos={textos} />);
  const b = renderToStaticMarkup(<ListaNumerada textos={textos} />);
  expect(a).toBe(b);
  expect(a).toContain("<li>1. Revisar PR</li><li>2. Escribir tests</li><li>3. Desplegar</li>");
});

test("al ocultar y volver a mostrar la lista, la numeración es la misma", async () => {
  const view = await render(<ListaNumerada textos={textos} />);
  expect(filas(view)).toEqual(["1. Revisar PR", "2. Escribir tests", "3. Desplegar"]);
  await view.click("button");
  expect(filas(view)).toEqual([]);
  await view.click("button");
  expect(filas(view)).toEqual(["1. Revisar PR", "2. Escribir tests", "3. Desplegar"]);
});

test("con StrictMode (dos llamadas por componente en desarrollo) la numeración sigue bien", async () => {
  const view = await render(
    <StrictMode>
      <ListaNumerada textos={textos} />
    </StrictMode>,
  );
  expect(filas(view)).toEqual(["1. Revisar PR", "2. Escribir tests", "3. Desplegar"]);
});

test("una lista distinta se numera desde 1", async () => {
  const view = await render(<ListaNumerada textos={["A", "B"]} />);
  expect(filas(view)).toEqual(["1. A", "2. B"]);
});

test("no hay variables del módulo que cambien durante el render", () => {
  const fuente = studentFiles()["/lista-numerada.tsx"];
  expect(fuente).not.toMatch(/^let\\s/m);
  expect(fuente).not.toMatch(/\\+\\+|\\+=\\s*1/);
});
`,
  },
  solution: {
    "/lista-numerada.tsx": `import { useState } from "react";

function Fila({ numero, texto }: { numero: number; texto: string }) {
  return <li>{numero}. {texto}</li>;
}

export function ListaNumerada({ textos }: { textos: string[] }) {
  const [visible, setVisible] = useState(true);
  return (
    <div>
      <button onClick={() => setVisible(!visible)}>Alternar</button>
      {visible && (
        <ul>
          {textos.map((t, i) => (
            <Fila key={t} numero={i + 1} texto={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
`,
  },
  hints: [
    "Un componente puro devuelve lo mismo para las mismas props: nada de contadores externos.",
    "`textos.map((t, i) => ...)` te da el índice; pásalo como prop (`numero={i + 1}`).",
  ],
};

/** A (TS con tipos borrados): un mini-React que separa render, commit y batching. */
const miniRaiz: ExerciseDef = {
  id: "react-render-mini-raiz",
  title: "Un mini-React: cola, un render y commit con diferencias",
  language: "ts",
  concepts: ["react.render-commit", "react.batching"],
  instructions:
    "Implementa `crearRaiz(render, inicial)` en /raiz.ts, un modelo muy simplificado de lo que hace React (sin componentes, sin efectos y con un solo estado). `render(estado)` es una función pura que devuelve el texto de la pantalla. (1) Al crear la raíz se hace el render inicial y su commit: `renders` y `escrituras` valen 1 y `pantalla()` devuelve el texto. (2) `manejar(handler)` simula un evento: llama a `handler(set, estado)`, donde `estado` es la instantánea del último render y `set(accion)` solo encola la acción (un valor, o un actualizador `(previo) => siguiente`); `set` no cambia nada de inmediato. (3) Al terminar el handler (batching) se procesa la cola entera en orden (un valor sustituye, un actualizador recibe el estado acumulado). Si el resultado es igual al estado actual según `Object.is`, no hay render. Si es distinto, se actualiza el estado y se hace UN render (`renders` aumenta en 1). (4) El commit solo escribe en la pantalla si el texto devuelto por `render` es distinto del que ya hay; en ese caso `escrituras` aumenta en 1. Una cola vacía no renderiza.",
  starter: {
    "/raiz.ts": `export type Accion<S> = S | ((previo: S) => S);
export type Set<S> = (accion: Accion<S>) => void;

export type Raiz<S> = {
  pantalla(): string;
  readonly renders: number;
  readonly escrituras: number;
  manejar(handler: (set: Set<S>, estado: S) => void): void;
};

export function crearRaiz<S>(render: (estado: S) => string, inicial: S): Raiz<S> {
  const raiz: Raiz<S> = {
    pantalla: () => "",
    renders: 0,
    escrituras: 0,
    manejar() {},
  };
  return raiz;
}
`,
  },
  tests: {
    "/raiz.test.ts": `import { crearRaiz } from "./raiz";

const contador = () => crearRaiz((n: number) => "n=" + n, 0);

test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("el render inicial hace un render y un commit", () => {
  const r = contador();
  expect(r.pantalla()).toBe("n=0");
  expect(r.renders).toBe(1);
  expect(r.escrituras).toBe(1);
});

test("set no cambia la instantánea dentro del handler", () => {
  const r = contador();
  const vistos: number[] = [];
  r.manejar((set, n) => {
    set(n + 1);
    vistos.push(n);
    set(n + 1);
    vistos.push(n);
  });
  expect(vistos).toEqual([0, 0]);
  expect(r.pantalla()).toBe("n=1");
});

test("tres veces set(n + 1) con la misma instantánea suman 1 y hacen un solo render", () => {
  const r = contador();
  r.manejar((set, n) => {
    set(n + 1);
    set(n + 1);
    set(n + 1);
  });
  expect(r.pantalla()).toBe("n=1");
  expect(r.renders).toBe(2);
});

test("tres actualizadores suman 3 con un solo render", () => {
  const r = contador();
  r.manejar((set) => {
    set((x) => x + 1);
    set((x) => x + 1);
    set((x) => x + 1);
  });
  expect(r.pantalla()).toBe("n=3");
  expect(r.renders).toBe(2);
});

test("mezcla de valores y actualizadores", () => {
  const a = contador();
  a.manejar((set, n) => {
    set(n + 5);
    set((x) => x + 1);
  });
  expect(a.pantalla()).toBe("n=6");
  const b = contador();
  b.manejar((set, n) => {
    set(n + 5);
    set((x) => x + 1);
    set(42);
  });
  expect(b.pantalla()).toBe("n=42");
});

test("el siguiente evento ve la instantánea del render anterior", () => {
  const r = contador();
  r.manejar((set) => set(10));
  let visto = -1;
  r.manejar((set, n) => {
    visto = n;
    set(n + 1);
  });
  expect(visto).toBe(10);
  expect(r.pantalla()).toBe("n=11");
  expect(r.renders).toBe(3);
});

test("un resultado igual al estado actual (Object.is) no renderiza", () => {
  const r = contador();
  r.manejar((set) => set(0));
  r.manejar((set) => set((x) => x));
  r.manejar(() => {});
  expect(r.renders).toBe(1);
  expect(r.escrituras).toBe(1);
});

test("Object.is: NaN es igual a NaN", () => {
  const r = crearRaiz((n: number) => "n=" + n, NaN);
  r.manejar((set) => set(NaN));
  expect(r.renders).toBe(1);
});

test("un render con la misma salida no escribe en la pantalla", () => {
  const r = crearRaiz((n: number) => "visto: " + Math.min(n, 1), 0);
  r.manejar((set) => set(1));
  expect(r.renders).toBe(2);
  expect(r.escrituras).toBe(2);
  r.manejar((set) => set(2));
  expect(r.renders).toBe(3);
  expect(r.escrituras).toBe(2);
  expect(r.pantalla()).toBe("visto: 1");
});

test("funciona con estados de objeto", () => {
  const r = crearRaiz((s: { a: number }) => "a=" + s.a, { a: 1 });
  r.manejar((set) => {
    set((p) => ({ a: p.a + 1 }));
    set((p) => ({ a: p.a * 10 }));
  });
  expect(r.pantalla()).toBe("a=20");
  expect(r.renders).toBe(2);
});
`,
  },
  solution: {
    "/raiz.ts": `export type Accion<S> = S | ((previo: S) => S);
export type Set<S> = (accion: Accion<S>) => void;

export type Raiz<S> = {
  pantalla(): string;
  readonly renders: number;
  readonly escrituras: number;
  manejar(handler: (set: Set<S>, estado: S) => void): void;
};

export function crearRaiz<S>(render: (estado: S) => string, inicial: S): Raiz<S> {
  let estado = inicial;
  let pantalla = render(estado);
  let renders = 1;
  let escrituras = 1;

  return {
    pantalla: () => pantalla,
    get renders() {
      return renders;
    },
    get escrituras() {
      return escrituras;
    },
    manejar(handler) {
      const cola: Accion<S>[] = [];
      handler((accion) => {
        cola.push(accion);
      }, estado);
      if (cola.length === 0) return;
      let siguiente = estado;
      for (const accion of cola) {
        siguiente = typeof accion === "function" ? (accion as (previo: S) => S)(siguiente) : accion;
      }
      if (Object.is(siguiente, estado)) return;
      estado = siguiente;
      renders += 1;
      const salida = render(estado);
      if (salida !== pantalla) {
        pantalla = salida;
        escrituras += 1;
      }
    },
  };
}
`,
  },
  hints: [
    "El handler recibe la instantánea `estado` del último render: no la cambies mientras el handler se ejecuta.",
    "Procesar la cola es un bucle: si la acción es una función, se llama con el estado acumulado; si no, sustituye al estado.",
    "Para `renders` y `escrituras` usa getters (`get renders() { ... }`) o devuelve el objeto con propiedades que se actualicen.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [setter, contador, listaNumerada, miniRaiz];
