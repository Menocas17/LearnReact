import type { ExerciseDef } from "@/content/types";

const cacheDeHuecos: ExerciseDef = {
  id: "comp-ej-cache-huecos",
  title: "La libreta del compilador: memoización por identidad",
  language: "ts",
  concepts: ["react.compiler"],
  instructions:
    "El código que genera el React Compiler guarda en una caché por componente las entradas de cada cálculo y su resultado, y solo recalcula si alguna entrada cambia (comparada con `!==`, por identidad). Modela esa libreta (simplificación: el compilador real la crea con un Hook interno y la genera en tiempo de compilación; aquí la escribes a mano). Implementa: `crearCache(huecos)` → un array con `huecos` posiciones; `memo(cache, hueco, deps, calcular)` → devuelve el valor guardado en ese hueco si TODAS las entradas de `deps` son idénticas (`===`, y mismo número de entradas) a las de la última vez; si no, ejecuta `calcular()`, guarda entradas y resultado y lo devuelve. `memo` debe ser genérica: el tipo que devuelve es el de `calcular`. Con `deps` vacío se calcula una sola vez. Los huecos son independientes. Por último, `crearRender()` devuelve una función `(lista, filtro)` que filtra la lista (`x.includes(filtro)`) usando `memo`: con la misma `lista` y el mismo `filtro` devuelve EL MISMO array (`===`); con una copia de la lista (otra identidad) calcula uno nuevo.",
  starter: {
    "/cache.ts": `export type Cache = unknown[];

export function crearCache(huecos: number): Cache {
  return new Array(huecos).fill(undefined);
}

export function memo<T>(cache: Cache, hueco: number, deps: readonly unknown[], calcular: () => T): T {
  return calcular();
}

export function crearRender() {
  const cache = crearCache(1);
  return (lista: readonly string[], filtro: string): string[] => {
    return lista.filter((x) => x.includes(filtro));
  };
}
`,
  },
  tests: {
    "/cache.test.ts": `import { crearCache, memo, crearRender } from "./cache";

function contador<T>(valor: T) {
  const c = { llamadas: 0, calcular: () => { c.llamadas++; return valor; } };
  return c;
}

test("con las mismas entradas devuelve el valor guardado sin recalcular", () => {
  const cache = crearCache(1);
  const c = contador({ a: 1 });
  const x = memo(cache, 0, ["a", 1], c.calcular);
  const y = memo(cache, 0, ["a", 1], c.calcular);
  expect(c.llamadas).toBe(1);
  expect(y).toBe(x);
});

test("recalcula si cambia alguna entrada; se compara por identidad, no por contenido", () => {
  const cache = crearCache(1);
  const c = contador(0);
  const lista = [1, 2];
  memo(cache, 0, [lista, "x"], c.calcular);
  memo(cache, 0, [lista, "y"], c.calcular);
  expect(c.llamadas).toBe(2);
  memo(cache, 0, [[...lista], "y"], c.calcular);
  expect(c.llamadas).toBe(3);
  memo(cache, 0, [[...lista], "y"], c.calcular);
  expect(c.llamadas).toBe(4);
});

test("sin entradas se calcula una sola vez, y los huecos son independientes", () => {
  const cache = crearCache(2);
  const a = contador("A");
  const b = contador("B");
  expect(memo(cache, 0, [], a.calcular)).toBe("A");
  expect(memo(cache, 1, [], b.calcular)).toBe("B");
  memo(cache, 0, [], a.calcular);
  memo(cache, 1, [], b.calcular);
  expect(a.llamadas).toBe(1);
  expect(b.llamadas).toBe(1);
});

test("crearRender reutiliza el array con la misma lista y el mismo filtro", () => {
  const render = crearRender();
  const nombres = ["ana", "luis", "ada"];
  const r1 = render(nombres, "a");
  expect(r1).toEqual(["ana", "ada"]);
  expect(render(nombres, "a")).toBe(r1);
  const r3 = render([...nombres], "a");
  expect(r3).toEqual(["ana", "ada"]);
  expect(r3).not.toBe(r1);
  expect(render(nombres, "l")).toEqual(["luis"]);
});

test("memo es genérica: el tipo devuelto es el de calcular", async () => {
  const uso = 'import { memo, crearCache } from "./cache";\\nconst n: number = memo(crearCache(1), 0, [], () => 1);\\n';
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
  const malo = 'import { memo, crearCache } from "./cache";\\nconst s: string = memo(crearCache(1), 0, [], () => 1);\\n';
  await expectTypeError({ ...studentFiles(), "/uso2.ts": malo }, 2322);
});

test("sin any explícito y sin errores de tipos", async () => {
  expect(studentFiles()["/cache.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
});
`,
  },
  solution: {
    "/cache.ts": `export type Cache = unknown[];

type Entrada<T> = { deps: readonly unknown[]; valor: T };

export function crearCache(huecos: number): Cache {
  return new Array(huecos).fill(undefined);
}

export function memo<T>(cache: Cache, hueco: number, deps: readonly unknown[], calcular: () => T): T {
  const previa = cache[hueco] as Entrada<T> | undefined;
  if (previa && previa.deps.length === deps.length && deps.every((d, i) => d === previa.deps[i])) {
    return previa.valor;
  }
  const valor = calcular();
  cache[hueco] = { deps: [...deps], valor } satisfies Entrada<T>;
  return valor;
}

export function crearRender() {
  const cache = crearCache(1);
  return (lista: readonly string[], filtro: string): string[] =>
    memo(cache, 0, [lista, filtro], () => lista.filter((x) => x.includes(filtro)));
}
`,
  },
  hints: [
    "Guarda en cada hueco un objeto con las entradas (`deps`) y el `valor`; al volver a llamar, compara una a una con `===`.",
    "Copia las entradas al guardarlas (`[...deps]`): así no dependes de que quien llama no mute su array.",
    "`crearRender` es una sola llamada a `memo` con `[lista, filtro]` como entradas.",
  ],
};

const renderPuro: ExerciseDef = {
  id: "comp-ej-render-puro",
  title: "Un componente que el compilador sí puede optimizar",
  language: "tsx",
  concepts: ["react.compiler"],
  instructions:
    "El compilador solo puede fiarse de componentes que cumplen las Reglas de React: idempotentes (misma entrada, misma salida), sin mutar las props y sin efectos secundarios en el render. Este `ListaOrdenada` rompe tres: ordena la prop `items` en su sitio (`items.sort()` la muta), incrementa una variable de módulo en cada render y la enseña (`Visita n`). Reescríbelo para que pinte exactamente `<div><ul>` + un `<li>` por elemento en orden alfabético ascendente + `</ul><p>Elementos: N</p></div>`, sin tocar `items` (que puede llegar congelado) y sin nada que dependa de cuántas veces se renderizó. Simplificación: el sandbox no incluye el compilador, así que el test comprueba la pureza (mismas props, mismo HTML; props intactas), que es el contrato del que depende.",
  starter: {
    "/lista.tsx": `let visitas = 0;

export function ListaOrdenada({ items }: { items: string[] }) {
  visitas++;
  items.sort();
  return (
    <div>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p>Elementos: {items.length}</p>
      <small>Visita {visitas}</small>
    </div>
  );
}
`,
  },
  tests: {
    "/lista.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { ListaOrdenada } from "./lista";

const esperado = "<div><ul><li>kiwi</li><li>manzana</li><li>pera</li></ul><p>Elementos: 3</p></div>";

test("ordena sin mutar: funciona con una lista congelada", () => {
  const items = Object.freeze(["pera", "manzana", "kiwi"]) as string[];
  expect(renderToStaticMarkup(<ListaOrdenada items={items} />)).toBe(esperado);
});

test("no cambia el orden del array que recibe", () => {
  const items = ["pera", "manzana", "kiwi"];
  renderToStaticMarkup(<ListaOrdenada items={items} />);
  expect(items).toEqual(["pera", "manzana", "kiwi"]);
});

test("es idempotente: mismas props, mismo HTML en cada render", () => {
  const items = ["pera", "manzana", "kiwi"];
  const a = renderToStaticMarkup(<ListaOrdenada items={items} />);
  const b = renderToStaticMarkup(<ListaOrdenada items={items} />);
  const c = renderToStaticMarkup(<ListaOrdenada items={[...items]} />);
  expect(a).toBe(esperado);
  expect(b).toBe(a);
  expect(c).toBe(a);
});

test("lista vacía", () => {
  expect(renderToStaticMarkup(<ListaOrdenada items={[]} />)).toBe("<div><ul></ul><p>Elementos: 0</p></div>");
});
`,
  },
  solution: {
    "/lista.tsx": `export function ListaOrdenada({ items }: { items: string[] }) {
  const ordenados = [...items].sort((a, b) => a.localeCompare(b));
  return (
    <div>
      <ul>
        {ordenados.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p>Elementos: {ordenados.length}</p>
    </div>
  );
}
`,
  },
  hints: [
    "Ordena una copia: `[...items].sort(...)` (mutar el array local que tú creas no rompe ninguna regla; mutar la prop sí).",
    "Quita la variable de módulo y el `<small>`: el resultado solo puede depender de las props.",
  ],
};

const campoComoProp: ExerciseDef = {
  id: "ref-ej-campo-como-prop",
  title: "Un Campo sin forwardRef",
  language: "tsx",
  concepts: ["react.ref-como-prop"],
  instructions:
    "La librería de formularios del ticket #2455 tiene un `CampoTexto` con `forwardRef`. En React 19 `ref` es una prop normal de los componentes de función: reescríbelo sin `forwardRef`, como función normal `CampoTexto({ etiqueta, ref, ...resto })` que pinta `<label>{etiqueta}<input ref={ref} {...resto} /></label>`. Debe funcionar con una ref de objeto, con una ref de función (incluida una que devuelve una limpieza: al desmontar se ejecuta la limpieza y NO se llama al callback con `null`) y sin ninguna ref. El resto de props (`placeholder`, `name`, …) pasan al `<input>`.",
  starter: {
    "/campo.tsx": `import { forwardRef } from "react";

type Props = { etiqueta: string; placeholder?: string; name?: string };

export const CampoTexto = forwardRef<HTMLInputElement, Props>(function CampoTexto(
  { etiqueta, ...resto },
  ref,
) {
  return (
    <label>
      {etiqueta}
      <input ref={ref} {...resto} />
    </label>
  );
});
`,
  },
  tests: {
    "/campo.test.tsx": `import { createRef } from "react";
import { render } from "learnreact/dom";
import { CampoTexto } from "./campo";

test("es una función normal, sin forwardRef", () => {
  expect(studentFiles()["/campo.tsx"]).not.toContain("forwardRef");
  expect(typeof CampoTexto).toBe("function");
});

test("una ref de objeto apunta al input y el resto de props llegan a él", async () => {
  const r = createRef<HTMLInputElement>();
  const view = await render(<CampoTexto etiqueta="Nombre" ref={r} placeholder="Ana" name="nombre" />);
  expect(r.current?.tagName).toBe("INPUT");
  expect(r.current?.getAttribute("placeholder")).toBe("Ana");
  expect(r.current?.getAttribute("name")).toBe("nombre");
  expect(view.query("label")?.textContent).toBe("Nombre");
});

test("una ref de función con limpieza: se asigna al montar y se limpia al desmontar, sin llamada con null", async () => {
  const registro: string[] = [];
  const view = await render(
    <CampoTexto
      etiqueta="Correo"
      ref={(n: HTMLInputElement | null) => {
        registro.push("asigna " + n?.tagName);
        return () => { registro.push("limpia"); };
      }}
    />,
  );
  expect(registro).toEqual(["asigna INPUT"]);
  await view.unmount();
  expect(registro).toEqual(["asigna INPUT", "limpia"]);
});

test("sin ref también funciona", async () => {
  const view = await render(<CampoTexto etiqueta="Libre" />);
  expect(view.html()).toBe("<label>Libre<input></label>");
});
`,
  },
  solution: {
    "/campo.tsx": `import type { Ref } from "react";

type Props = { etiqueta: string; placeholder?: string; name?: string; ref?: Ref<HTMLInputElement> };

export function CampoTexto({ etiqueta, ref, ...resto }: Props) {
  return (
    <label>
      {etiqueta}
      <input ref={ref} {...resto} />
    </label>
  );
}
`,
  },
  hints: [
    "En React 19 `ref` llega en las props como cualquier otra: `function CampoTexto({ etiqueta, ref, ...resto })`.",
    "Pásala al `<input>` con `ref={ref}`; no hay que hacer nada especial para los callbacks con limpieza: React se encarga.",
  ],
};

const tiposRef: ExerciseDef = {
  id: "ref-ej-tipo-callback",
  title: "El tipo de un callback de ref con limpieza",
  language: "ts",
  concepts: ["react.ref-como-prop"],
  instructions:
    "Desde React 19 un callback de ref puede devolver una función de limpieza, y los tipos rechazan que devuelva otra cosa (por eso `ref={(n) => (instancia = n)}` ya no compila). El sandbox no incluye `@types/react`, así que aquí modelas ese tipo (simplificación del tipo real). (1) Escribe `RefCallback<T>`: una función cuyo parámetro es `T | null` y que devuelve `void` o una función `() => void`. Debe aceptar `(n) => { x = n; }` y `(n) => { x = n; return () => { x = null; }; }`, y dar error TS2322 con `(n) => (x = n)`, con `(n) => 42` y con un parámetro que no admite `null`. Sin `any` ni `unknown`. (2) Implementa `montarRef(ref, nodo)`: llama a `ref(nodo)` y devuelve una función `desmontar`: si el callback devolvió una función, `desmontar` la ejecuta (y no llama al callback con `null`); si no, llama a `ref(null)`.",
  starter: {
    "/ref-tipos.ts": `export type RefCallback<T> = (instance: T | null) => void;

export function montarRef<T>(ref: RefCallback<T>, nodo: T): () => void {
  ref(nodo);
  return () => {};
}
`,
  },
  tests: {
    "/ref-tipos.test.ts": `import { montarRef, type RefCallback } from "./ref-tipos";

const base = 'import type { RefCallback } from "./ref-tipos";\\nlet x: HTMLDivElement | null = null;\\n';
const op = { dom: true } as const;

test("acepta un callback sin retorno y uno que devuelve una limpieza", async () => {
  const uso =
    base +
    'export const a: RefCallback<HTMLDivElement> = (n) => { x = n; };\\n' +
    'export const b: RefCallback<HTMLDivElement> = (n) => { x = n; return () => { x = null; }; };\\n';
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso }, op);
});

test("rechaza el retorno implícito del nodo (TS2322)", async () => {
  const uso = base + 'export const c: RefCallback<HTMLDivElement> = (n) => (x = n);\\n';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322, op);
});

test("rechaza devolver cualquier otra cosa (TS2322)", async () => {
  const uso = base + 'export const d: RefCallback<HTMLDivElement> = (n) => 42;\\n';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322, op);
});

test("el parámetro admite null y es el del elemento: no vale uno que no lo admita ni el de otro elemento", async () => {
  const sinNull = base + 'export const e: RefCallback<HTMLDivElement> = (n: HTMLDivElement) => {};\\n';
  await expectTypeError({ ...studentFiles(), "/uso.ts": sinNull }, 2322, op);
  const otro = base + 'export const f: RefCallback<HTMLInputElement> = (n: HTMLAnchorElement | null) => {};\\n';
  await expectTypeError({ ...studentFiles(), "/uso.ts": otro }, 2322, op);
});

test("sin any ni unknown", () => {
  expect(studentFiles()["/ref-tipos.ts"]).not.toMatch(/\\b(any|unknown)\\b/);
});

test("montarRef con limpieza: la ejecuta al desmontar y no llama con null", () => {
  const registro: string[] = [];
  const desmontar = montarRef<string>((n) => {
    registro.push("asigna " + n);
    return () => { registro.push("limpia"); };
  }, "input");
  expect(registro).toEqual(["asigna input"]);
  desmontar();
  expect(registro).toEqual(["asigna input", "limpia"]);
});

test("montarRef sin limpieza: al desmontar llama al callback con null", () => {
  const registro: (string | null)[] = [];
  const desmontar = montarRef<string>((n) => {
    registro.push(n);
  }, "input");
  desmontar();
  expect(registro).toEqual(["input", null]);
});
`,
  },
  solution: {
    "/ref-tipos.ts": `export type RefCallback<T> = (instance: T | null) => void | (() => void);

export function montarRef<T>(ref: RefCallback<T>, nodo: T): () => void {
  const limpieza = ref(nodo);
  return () => {
    if (typeof limpieza === "function") limpieza();
    else ref(null);
  };
}
`,
  },
  hints: [
    "Con `=> void` a secas TypeScript acepta cualquier retorno (una función que devuelve un valor es asignable a una que devuelve `void`). El tipo de retorno debe ser una unión que NO incluya cualquier cosa: `void | (() => void)`.",
    "En `montarRef`, guarda lo que devuelve `ref(nodo)` y decide con `typeof limpieza === \"function\"`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cacheDeHuecos, renderPuro, campoComoProp, tiposRef];
