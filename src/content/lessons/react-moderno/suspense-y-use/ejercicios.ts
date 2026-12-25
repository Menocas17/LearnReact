import type { ExerciseDef } from "@/content/types";

/** C: un límite por cada trozo que debe poder cargar por separado. */
const limites: ExerciseDef = {
  id: "susp-limites-ficha",
  title: "Dos límites para una ficha",
  language: "tsx",
  concepts: ["react.suspense"],
  instructions:
    "La ficha de proyecto de DevBoard tiene un título fijo y dos bloques que leen su promesa con `use`: `Resumen` y `Actividad` (ya hechos en /recursos.tsx; no los edites). En /ficha.tsx `Ficha` los envuelve en un único `Suspense`, así que mientras uno carga desaparece también el otro. Reorganízala para que: (1) el título «Ficha del proyecto» se vea siempre; (2) `Resumen` tenga su propio límite con el fallback «Cargando resumen...»; (3) `Actividad` tenga el suyo con «Cargando actividad...»; (4) cada bloque aparezca en cuanto su promesa se resuelva, sin esperar al otro.",
  starter: {
    "/recursos.tsx": `import { use } from "react";

export function Resumen({ promesa }: { promesa: Promise<string> }) {
  return (
    <section>
      <h2>Resumen</h2>
      <p>{use(promesa)}</p>
    </section>
  );
}

export function Actividad({ promesa }: { promesa: Promise<string[]> }) {
  const eventos = use(promesa);
  return (
    <section>
      <h2>Actividad</h2>
      <ul>
        {eventos.map((evento) => (
          <li key={evento}>{evento}</li>
        ))}
      </ul>
    </section>
  );
}
`,
    "/ficha.tsx": `import { Suspense } from "react";
import { Actividad, Resumen } from "./recursos";

export function Ficha({
  resumen,
  actividad,
}: {
  resumen: Promise<string>;
  actividad: Promise<string[]>;
}) {
  return (
    <div>
      <h1>Ficha del proyecto</h1>
      <Suspense fallback={<p>Cargando...</p>}>
        <Resumen promesa={resumen} />
        <Actividad promesa={actividad} />
      </Suspense>
    </div>
  );
}
`,
  },
  tests: {
    "/ficha.test.tsx": `import { render, act } from "learnreact/dom";
import { Ficha } from "./ficha";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function diferida() {
  let ok: any;
  const promesa = new Promise((r) => {
    ok = r;
  });
  return { promesa, ok };
}

async function montar() {
  const resumen = diferida();
  const actividad = diferida();
  const view = await render(<Ficha resumen={resumen.promesa} actividad={actividad.promesa} />);
  return { view, resumen, actividad };
}

const resolver = (d: any, valor: unknown) =>
  act(async () => {
    d.ok(valor);
    await sleep(5);
  });

test("el título se ve aunque nada haya cargado", async () => {
  const { view } = await montar();
  expect(view.text()).toContain("Ficha del proyecto");
  await view.unmount();
});

test("cada bloque tiene su propio fallback mientras carga", async () => {
  const { view } = await montar();
  expect(view.text()).toContain("Cargando resumen...");
  expect(view.text()).toContain("Cargando actividad...");
  await view.unmount();
});

test("el resumen aparece sin esperar a la actividad", async () => {
  const { view, resumen } = await montar();
  await resolver(resumen, "Migración a React 19");
  expect(view.text()).toContain("Migración a React 19");
  expect(view.text()).not.toContain("Cargando resumen...");
  expect(view.text()).toContain("Cargando actividad...");
  await view.unmount();
});

test("la actividad aparece sin esperar al resumen", async () => {
  const { view, actividad } = await montar();
  await resolver(actividad, ["Ana abrió #12", "Luis cerró #9"]);
  expect(view.queryAll("li").length).toBe(2);
  expect(view.text()).toContain("Cargando resumen...");
  expect(view.text()).not.toContain("Cargando actividad...");
  await view.unmount();
});

test("con todo cargado no queda ningún fallback", async () => {
  const { view, resumen, actividad } = await montar();
  await resolver(resumen, "Resumen listo");
  await resolver(actividad, ["Evento"]);
  expect(view.text()).not.toContain("Cargando");
  expect(view.text()).toContain("Resumen listo");
  await view.unmount();
});
`,
  },
  solution: {
    "/recursos.tsx": `import { use } from "react";

export function Resumen({ promesa }: { promesa: Promise<string> }) {
  return (
    <section>
      <h2>Resumen</h2>
      <p>{use(promesa)}</p>
    </section>
  );
}

export function Actividad({ promesa }: { promesa: Promise<string[]> }) {
  const eventos = use(promesa);
  return (
    <section>
      <h2>Actividad</h2>
      <ul>
        {eventos.map((evento) => (
          <li key={evento}>{evento}</li>
        ))}
      </ul>
    </section>
  );
}
`,
    "/ficha.tsx": `import { Suspense } from "react";
import { Actividad, Resumen } from "./recursos";

export function Ficha({
  resumen,
  actividad,
}: {
  resumen: Promise<string>;
  actividad: Promise<string[]>;
}) {
  return (
    <div>
      <h1>Ficha del proyecto</h1>
      <Suspense fallback={<p>Cargando resumen...</p>}>
        <Resumen promesa={resumen} />
      </Suspense>
      <Suspense fallback={<p>Cargando actividad...</p>}>
        <Actividad promesa={actividad} />
      </Suspense>
    </div>
  );
}
`,
  },
  hints: [
    "Un límite `Suspense` trata a todos sus hijos como una unidad: si quieres que dos cosas se revelen por separado, cada una necesita el suyo.",
    "El título no lee ninguna promesa; déjalo fuera de cualquier `Suspense`.",
    "Cada `Suspense` lleva su propio `fallback` con el texto exacto que piden los tests.",
  ],
};

/** B + A: un modelo mínimo de lo que hace `use` con una promesa, tipado como unión discriminada. */
const modelo: ExerciseDef = {
  id: "use-modelo-recurso",
  title: "Un modelo de `use`: estado de la promesa y caché",
  language: "ts",
  concepts: ["react.use"],
  instructions:
    "React anota en la propia promesa si está pendiente, cumplida o rechazada, y `use` actúa según ese estado: devuelve el valor, lanza el motivo o lanza la promesa para suspender. Simplificación: aquí el estado vive en un contenedor `Recurso<T>` (`{ actual: Estado<T> }`) en vez de en la promesa. En /recurso.ts: (1) define `Estado<T>` como unión discriminada por `estado`: `{ estado: \"pendiente\"; promesa: Promise<T> }`, `{ estado: \"cumplido\"; valor: T }` y `{ estado: \"rechazado\"; razon: unknown }`, de modo que `valor` solo exista al comprobar `\"cumplido\"` (un acceso sin comprobar debe dar TS2339); (2) `crearRecurso(promesa)` devuelve un recurso pendiente que pasa a cumplido o rechazado cuando la promesa se asienta; (3) `leer(recurso)` devuelve el valor si está cumplido, lanza `razon` si está rechazado y lanza la propia promesa si está pendiente; (4) `crearCache(cargar)` devuelve `{ obtener, invalidar }`: `obtener(clave)` crea el recurso con `cargar` solo la primera vez y devuelve siempre la misma instancia para la misma clave; `invalidar(clave)` la olvida. No uses `any`.",
  starter: {
    "/recurso.ts": `export type Estado<T> = { estado: string; promesa?: Promise<T>; valor?: T; razon?: unknown };

export type Recurso<T> = { actual: Estado<T> };

export function crearRecurso<T>(promesa: Promise<T>): Recurso<T> {
  return { actual: { estado: "pendiente", promesa } };
}

export function leer<T>(recurso: Recurso<T>): T {
  return recurso.actual.valor as T;
}

export function crearCache<K, T>(cargar: (clave: K) => Promise<T>) {
  return {
    obtener(clave: K): Recurso<T> {
      return crearRecurso(cargar(clave));
    },
    invalidar(clave: K): void {},
  };
}
`,
  },
  tests: {
    "/recurso.test.ts": `import { crearCache, crearRecurso, leer } from "./recurso";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts":
    'import { crearCache, crearRecurso, leer, type Estado } from "./recurso";\\n' + cuerpo,
});

test("compila sin errores de tipos y sin any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/recurso.ts"]).not.toMatch(/\\bany\\b/);
});

test("leer devuelve el tipo del recurso y Estado se estrecha por la unión", async () => {
  await expectNoTypeErrors(
    uso(
      "const n: number = leer(crearRecurso(Promise.resolve(1)));\\n" +
        "const c = crearCache((id: string) => Promise.resolve({ id }));\\n" +
        "const x: { id: string } = leer(c.obtener('a'));\\n" +
        "function f(e: Estado<number>): unknown {\\n" +
        "  if (e.estado === 'cumplido') return e.valor + 1;\\n" +
        "  if (e.estado === 'pendiente') return e.promesa.then((v) => v + 1);\\n" +
        "  return e.razon;\\n" +
        "}\\n" +
        "export { n, x, f };\\n",
    ),
  );
});

test("un tipo de valor equivocado es un error (2322)", async () => {
  await expectTypeError(uso("const s: string = leer(crearRecurso(Promise.resolve(1)));\\n"), 2322);
});

test("valor no existe sin comprobar el estado (2339)", async () => {
  await expectTypeError(uso("export function g(e: Estado<number>) { return e.valor; }\\n"), 2339);
});

test("un estado cumplido sin valor no compila", async () => {
  const d = await diagnostics(uso("export const e: Estado<number> = { estado: 'cumplido', razon: 1 };\\n"));
  expect(d.length).toBeGreaterThan(0);
});

test("la caché solo acepta el tipo de clave de cargar (2345)", async () => {
  await expectTypeError(
    uso("const c = crearCache((id: string) => Promise.resolve(id));\\nc.obtener(1);\\n"),
    2345,
  );
});

test("leer una promesa pendiente lanza la propia promesa", () => {
  const promesa = new Promise<number>(() => {});
  const recurso = crearRecurso(promesa);
  let lanzado: unknown;
  try {
    leer(recurso);
  } catch (e) {
    lanzado = e;
  }
  expect(lanzado).toBe(promesa);
});

test("leer una promesa cumplida devuelve el valor", async () => {
  const promesa = Promise.resolve(7);
  const recurso = crearRecurso(promesa);
  await promesa;
  expect(leer(recurso)).toBe(7);
});

test("leer una promesa rechazada lanza el motivo", async () => {
  const promesa = Promise.reject(new Error("fallo"));
  const recurso = crearRecurso(promesa);
  await promesa.catch(() => {});
  expect(() => leer(recurso)).toThrow("fallo");
});

test("la caché devuelve el mismo recurso para la misma clave y carga una sola vez", () => {
  const pedidos: string[] = [];
  const cache = crearCache((id: string) => {
    pedidos.push(id);
    return new Promise<string>(() => {});
  });
  const a1 = cache.obtener("a");
  const a2 = cache.obtener("a");
  const b = cache.obtener("b");
  expect(a1).toBe(a2);
  expect(a1).not.toBe(b);
  expect(pedidos).toEqual(["a", "b"]);
});

test("invalidar fuerza una carga nueva", () => {
  let cargas = 0;
  const cache = crearCache((id: string) => {
    cargas++;
    return new Promise<string>(() => {});
  });
  const antes = cache.obtener("a");
  cache.invalidar("a");
  const despues = cache.obtener("a");
  expect(despues).not.toBe(antes);
  expect(cargas).toBe(2);
});
`,
  },
  solution: {
    "/recurso.ts": `export type Estado<T> =
  | { estado: "pendiente"; promesa: Promise<T> }
  | { estado: "cumplido"; valor: T }
  | { estado: "rechazado"; razon: unknown };

export type Recurso<T> = { actual: Estado<T> };

export function crearRecurso<T>(promesa: Promise<T>): Recurso<T> {
  const recurso: Recurso<T> = { actual: { estado: "pendiente", promesa } };
  promesa.then(
    (valor) => {
      recurso.actual = { estado: "cumplido", valor };
    },
    (razon: unknown) => {
      recurso.actual = { estado: "rechazado", razon };
    },
  );
  return recurso;
}

export function leer<T>(recurso: Recurso<T>): T {
  const e = recurso.actual;
  switch (e.estado) {
    case "cumplido":
      return e.valor;
    case "rechazado":
      throw e.razon;
    case "pendiente":
      throw e.promesa;
  }
}

export function crearCache<K, T>(cargar: (clave: K) => Promise<T>) {
  const recursos = new Map<K, Recurso<T>>();
  return {
    obtener(clave: K): Recurso<T> {
      let recurso = recursos.get(clave);
      if (!recurso) {
        recurso = crearRecurso(cargar(clave));
        recursos.set(clave, recurso);
      }
      return recurso;
    },
    invalidar(clave: K): void {
      recursos.delete(clave);
    },
  };
}
`,
  },
  hints: [
    "Una unión discriminada tiene un campo literal común (`estado`) y cada miembro añade solo los campos que le corresponden.",
    "Para que el recurso cambie cuando la promesa se asienta, usa `promesa.then(alCumplir, alRechazar)` y reasigna `recurso.actual`.",
    "`leer` puede ser un `switch` sobre `e.estado`; con los tres casos TypeScript sabe que la función siempre devuelve o lanza.",
    "La caché es un `Map<K, Recurso<T>>`: crea el recurso solo si `get` devuelve `undefined`.",
  ],
};

/** C: el bug del ticket. La promesa debe ser la misma entre renders; el rechazo va a un error boundary. */
const estable: ExerciseDef = {
  id: "use-promesa-estable",
  title: "La ficha que nunca termina de cargar",
  language: "tsx",
  concepts: ["react.use", "react.suspense"],
  instructions:
    "Ticket #1388: tras migrar la ficha a `use`, se queda en «Cargando...» para siempre y el servidor recibe peticiones sin parar. En /ficha.tsx, `Ficha` llama a `pedirProyecto(id)` (de /servidor.ts, que simula el servidor y no debes editar) en cada render, así que `use` recibe una promesa distinta cada vez. Arréglalo: (1) `FichaPage({ id })` debe pedir cada proyecto una sola vez, aunque se renderice varias veces (usa una caché por `id` a nivel de módulo; la promesa tiene que ser la misma entre renders); (2) mientras carga, «Cargando...»; cuando llega, «Proyecto: <nombre>»; (3) si el id ya se pidió antes y volvemos a él, no se vuelve a pedir; (4) si la promesa se rechaza, un error boundary (`ErrorBoundary` de /limites.tsx) muestra «No se pudo cargar». Simplificación: la caché nunca expira.",
  starter: {
    "/servidor.ts": `type Pedido = {
  id: string;
  resolver: (proyecto: { nombre: string }) => void;
  rechazar: (error: Error) => void;
};

/** Cada llamada a pedirProyecto queda registrada aquí y sigue pendiente hasta que alguien la resuelva. */
export const pedidos: Pedido[] = [];

export function reiniciarPedidos() {
  pedidos.length = 0;
}

export function pedirProyecto(id: string): Promise<{ nombre: string }> {
  return new Promise((resolver, rechazar) => {
    pedidos.push({ id, resolver, rechazar });
  });
}
`,
    "/limites.tsx": `import { Component } from "react";

export class ErrorBoundary extends Component<{ fallback: any; children: any }, { error: boolean }> {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
`,
    "/ficha.tsx": `import { Suspense, use } from "react";
import { ErrorBoundary } from "./limites";
import { pedirProyecto } from "./servidor";

function Ficha({ id }: { id: string }) {
  const proyecto = use(pedirProyecto(id));
  return <h1>Proyecto: {proyecto.nombre}</h1>;
}

export function FichaPage({ id }: { id: string }) {
  return (
    <Suspense fallback={<p>Cargando...</p>}>
      <Ficha id={id} />
    </Suspense>
  );
}
`,
  },
  tests: {
    "/ficha.test.tsx": `import { render, act } from "learnreact/dom";
import { FichaPage } from "./ficha";
import { pedidos, reiniciarPedidos } from "./servidor";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const esperar = () =>
  act(async () => {
    await sleep(5);
  });
const pedidosDe = (id: string) => pedidos.filter((p) => p.id === id).length;
const responder = (id: string, nombre: string) =>
  act(async () => {
    pedidos.filter((p) => p.id === id).forEach((p) => p.resolver({ nombre }));
    await sleep(5);
  });

beforeEach(() => {
  reiniciarPedidos();
});

test("pide el proyecto una sola vez y lo muestra al llegar", async () => {
  const view = await render(<FichaPage id="p-uno" />);
  await esperar();
  expect(view.text()).toBe("Cargando...");
  expect(pedidosDe("p-uno")).toBe(1);
  await responder("p-uno", "Uno");
  expect(view.text()).toBe("Proyecto: Uno");
  await view.rerender(<FichaPage id="p-uno" />);
  await esperar();
  expect(pedidosDe("p-uno")).toBe(1);
  await view.unmount();
});

test("al cambiar de id pide el nuevo y al volver no repite la petición", async () => {
  const view = await render(<FichaPage id="p-a" />);
  await responder("p-a", "A");
  expect(view.text()).toBe("Proyecto: A");
  await view.rerender(<FichaPage id="p-b" />);
  await esperar();
  expect(view.html()).toContain("Cargando...");
  expect(pedidosDe("p-b")).toBe(1);
  await responder("p-b", "B");
  expect(view.text()).toBe("Proyecto: B");
  await view.rerender(<FichaPage id="p-a" />);
  await esperar();
  expect(view.text()).toBe("Proyecto: A");
  expect(pedidosDe("p-a")).toBe(1);
  await view.unmount();
});

test("si la petición falla se muestra el error boundary", async () => {
  const oe = console.error;
  console.error = () => {};
  try {
    const view = await render(<FichaPage id="p-error" />);
    await esperar();
    await act(async () => {
      pedidos.find((p) => p.id === "p-error")!.rechazar(new Error("500"));
      await sleep(5);
    });
    expect(view.text()).toBe("No se pudo cargar");
    await view.unmount();
  } finally {
    console.error = oe;
  }
});
`,
  },
  solution: {
    "/servidor.ts": `type Pedido = {
  id: string;
  resolver: (proyecto: { nombre: string }) => void;
  rechazar: (error: Error) => void;
};

/** Cada llamada a pedirProyecto queda registrada aquí y sigue pendiente hasta que alguien la resuelva. */
export const pedidos: Pedido[] = [];

export function reiniciarPedidos() {
  pedidos.length = 0;
}

export function pedirProyecto(id: string): Promise<{ nombre: string }> {
  return new Promise((resolver, rechazar) => {
    pedidos.push({ id, resolver, rechazar });
  });
}
`,
    "/limites.tsx": `import { Component } from "react";

export class ErrorBoundary extends Component<{ fallback: any; children: any }, { error: boolean }> {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
`,
    "/ficha.tsx": `import { Suspense, use } from "react";
import { ErrorBoundary } from "./limites";
import { pedirProyecto } from "./servidor";

const cache = new Map<string, Promise<{ nombre: string }>>();

function proyecto(id: string) {
  let promesa = cache.get(id);
  if (!promesa) {
    promesa = pedirProyecto(id);
    cache.set(id, promesa);
  }
  return promesa;
}

function Ficha({ id }: { id: string }) {
  const datos = use(proyecto(id));
  return <h1>Proyecto: {datos.nombre}</h1>;
}

export function FichaPage({ id }: { id: string }) {
  return (
    <ErrorBoundary fallback={<p>No se pudo cargar</p>}>
      <Suspense fallback={<p>Cargando...</p>}>
        <Ficha id={id} />
      </Suspense>
    </ErrorBoundary>
  );
}
`,
  },
  hints: [
    "`pedirProyecto` devuelve una promesa nueva en cada llamada; si la llamas dentro del render, `use` nunca ve la misma dos veces.",
    "Una caché a nivel de módulo (un `Map` de id a promesa) garantiza la misma instancia entre renders y entre reintentos de un render que suspende.",
    "El error boundary va por fuera del `Suspense`: el `Suspense` gestiona la espera y el error boundary los fallos.",
  ],
};

/** C: `use` con un contexto cuyo valor es una promesa, y lectura condicional. */
const contexto: ExerciseDef = {
  id: "use-contexto-promesa",
  title: "Una promesa en un contexto",
  language: "tsx",
  concepts: ["react.use"],
  instructions:
    "DevBoard comparte el usuario actual por contexto como una PROMESA (para no esperar en el layout). En /usuario.tsx exporta `UsuarioContext` (valor por defecto `null`) y el componente `Saludo`, que (1) lee el contexto con `use`; (2) si el valor es `null` (nadie ha provisto un usuario) devuelve `<p>Invitado</p>` sin leer ninguna promesa; (3) si hay una promesa, la lee también con `use` y devuelve `<p>Hola, <nombre></p>` (la promesa se resuelve con `{ nombre: string }`). Deja que el `Suspense` de quien lo use muestre el fallback mientras la promesa está pendiente.",
  starter: {
    "/usuario.tsx": `import { createContext, use } from "react";

export const UsuarioContext = createContext<Promise<{ nombre: string }> | null>(null);

export function Saludo() {
  return <p>Hola</p>;
}
`,
  },
  tests: {
    "/usuario.test.tsx": `import { Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render, act } from "learnreact/dom";
import { Saludo, UsuarioContext } from "./usuario";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("sin proveedor es Invitado, sin leer ninguna promesa", () => {
  expect(renderToStaticMarkup(<Saludo />)).toBe("<p>Invitado</p>");
});

test("con una promesa pendiente muestra el fallback del Suspense", async () => {
  const promesa = new Promise<{ nombre: string }>(() => {});
  const view = await render(
    <UsuarioContext value={promesa}>
      <Suspense fallback={<p>Cargando usuario...</p>}>
        <Saludo />
      </Suspense>
    </UsuarioContext>,
  );
  expect(view.text()).toBe("Cargando usuario...");
  await view.unmount();
});

test("cuando la promesa se resuelve saluda por el nombre", async () => {
  let ok: any;
  const promesa = new Promise<{ nombre: string }>((r) => {
    ok = r;
  });
  const view = await render(
    <UsuarioContext value={promesa}>
      <Suspense fallback={<p>Cargando usuario...</p>}>
        <Saludo />
      </Suspense>
    </UsuarioContext>,
  );
  await act(async () => {
    ok({ nombre: "Ana" });
    await sleep(5);
  });
  expect(view.text()).toBe("Hola, Ana");
  await view.unmount();
});
`,
  },
  solution: {
    "/usuario.tsx": `import { createContext, use } from "react";

export const UsuarioContext = createContext<Promise<{ nombre: string }> | null>(null);

export function Saludo() {
  const promesa = use(UsuarioContext);
  if (promesa === null) return <p>Invitado</p>;
  const usuario = use(promesa);
  return <p>Hola, {usuario.nombre}</p>;
}
`,
  },
  hints: [
    "El valor del contexto es la promesa; hace falta un `use` para obtenerla del contexto y otro para esperar su valor.",
    "A diferencia de un Hook, `use` puede ir detrás de un `return` anticipado: comprueba el `null` primero.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [limites, modelo, estable, contexto];
