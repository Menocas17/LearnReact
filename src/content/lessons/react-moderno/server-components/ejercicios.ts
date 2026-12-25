import type { ExerciseDef } from "@/content/types";

const SIMPLIFICACION =
  "Simplificación declarada: los Server Components no se pueden ejecutar en el sandbox de la plataforma (no hay bundler de Server Components ni entorno `react-server`), así que este ejercicio modela la frontera con código propio. Lo que se prueba es la regla, no el bundler real.";

const bundleCliente: ExerciseDef = {
  id: "sc-ej-bundle-cliente",
  title: "Qué viaja al navegador",
  language: "ts",
  concepts: ["react.server-components"],
  instructions: `La frontera \`"use client"\` se dibuja en el **grafo de módulos**: un módulo marcado y todo lo que importa (transitivamente) forman el subárbol de cliente. Implementa \`analizar(grafo, entrada)\` en \`/frontera.ts\`.

- \`grafo\` es un objeto \`{ "page.js": { importa: ["header.js", "boton.js"] }, "boton.js": { cliente: true, importa: [...] }, ... }\`.
- Parte de \`entrada\` y sigue los \`importa\`. Un módulo con \`cliente: true\` es un punto de entrada del cliente: no se ejecuta en el servidor (en el servidor solo hay una referencia a él) y se envía al navegador **junto con todos sus imports transitivos**, tengan directiva o no.
- Devuelve \`{ servidor, cliente }\`, dos arrays **ordenados alfabéticamente** y sin repetidos. \`servidor\`: módulos que se ejecutan en el servidor (alcanzables desde la entrada sin cruzar ningún módulo cliente; incluye la entrada). \`cliente\`: módulos que llegan al navegador (cada módulo cliente alcanzado y todos sus imports transitivos).
- Un módulo importado desde ambos lados aparece en los dos arrays. Si la propia \`entrada\` es \`cliente: true\`, \`servidor\` queda vacío. Los módulos que nadie alcanza desde la entrada no aparecen. Puede haber ciclos de imports: no los recorras infinitamente.

${SIMPLIFICACION}

Qué se prueba: que la frontera es del grafo de módulos (no del árbol de render) y que un módulo compartido se compila para ambos lados.`,
  starter: {
    "/frontera.ts": `export type Modulo = { cliente?: boolean; importa: string[] };
export type Grafo = Record<string, Modulo>;

export function analizar(grafo: Grafo, entrada: string): { servidor: string[]; cliente: string[] } {
  // TODO: recorre el grafo desde la entrada.
  return { servidor: [], cliente: [] };
}
`,
  },
  tests: {
    "/frontera.test.ts": `import { analizar } from "./frontera";

const grafo = {
  "page.js": { importa: ["header.js", "contador.js", "db.js"] },
  "header.js": { importa: ["fecha.js"] },
  "db.js": { importa: [] },
  "contador.js": { cliente: true, importa: ["fecha.js", "boton.js"] },
  "boton.js": { importa: ["icono.js"] },
  "icono.js": { importa: [] },
  "fecha.js": { importa: [] },
  "huerfano.js": { importa: [] },
};

test("separa servidor y cliente", () => {
  const r = analizar(grafo, "page.js");
  expect(r.servidor).toEqual(["db.js", "fecha.js", "header.js", "page.js"]);
  expect(r.cliente).toEqual(["boton.js", "contador.js", "fecha.js", "icono.js"]);
});

test("los imports de un módulo cliente son cliente aunque no tengan directiva", () => {
  const r = analizar(grafo, "page.js");
  expect(r.cliente).toContain("boton.js");
  expect(r.cliente).toContain("icono.js");
  expect(r.servidor).not.toContain("boton.js");
});

test("el módulo cliente no se ejecuta en el servidor y lo que solo él importa tampoco", () => {
  const g = {
    "page.js": { importa: ["panel.js"] },
    "panel.js": { cliente: true, importa: ["solo-cliente.js"] },
    "solo-cliente.js": { importa: [] },
  };
  expect(analizar(g, "page.js")).toEqual({ servidor: ["page.js"], cliente: ["panel.js", "solo-cliente.js"] });
});

test("una entrada marcada como cliente deja el servidor vacío", () => {
  const g = { "app.js": { cliente: true, importa: ["util.js"] }, "util.js": { importa: [] } };
  expect(analizar(g, "app.js")).toEqual({ servidor: [], cliente: ["app.js", "util.js"] });
});

test("soporta ciclos de imports", () => {
  const g = {
    "a.js": { importa: ["b.js"] },
    "b.js": { importa: ["a.js", "c.js"] },
    "c.js": { cliente: true, importa: ["d.js"] },
    "d.js": { importa: ["c.js"] },
  };
  expect(analizar(g, "a.js")).toEqual({ servidor: ["a.js", "b.js"], cliente: ["c.js", "d.js"] });
});

test("sin repetidos aunque se importe varias veces", () => {
  const g = {
    "p.js": { importa: ["x.js", "y.js", "x.js"] },
    "x.js": { importa: ["z.js"] },
    "y.js": { importa: ["z.js"] },
    "z.js": { importa: [] },
  };
  expect(analizar(g, "p.js").servidor).toEqual(["p.js", "x.js", "y.js", "z.js"]);
});
`,
  },
  solution: {
    "/frontera.ts": `export type Modulo = { cliente?: boolean; importa: string[] };
export type Grafo = Record<string, Modulo>;

export function analizar(grafo: Grafo, entrada: string): { servidor: string[]; cliente: string[] } {
  const servidor = new Set<string>();
  const cliente = new Set<string>();

  function visitarCliente(nombre: string) {
    if (cliente.has(nombre)) return;
    cliente.add(nombre);
    for (const hijo of grafo[nombre]?.importa ?? []) visitarCliente(hijo);
  }

  function visitarServidor(nombre: string) {
    if (grafo[nombre]?.cliente) return visitarCliente(nombre);
    if (servidor.has(nombre)) return;
    servidor.add(nombre);
    for (const hijo of grafo[nombre]?.importa ?? []) visitarServidor(hijo);
  }

  visitarServidor(entrada);
  return { servidor: [...servidor].sort(), cliente: [...cliente].sort() };
}
`,
  },
  hints: [
    "Haz dos recorridos con un Set de visitados cada uno: uno que cuenta módulos de servidor y se detiene en los marcados como cliente, y otro que, desde un módulo cliente, recorre todos sus imports.",
    "Un módulo puede estar en el Set del servidor y en el del cliente a la vez: son dos Set distintos.",
  ],
};

const propsSerializables: ExerciseDef = {
  id: "sc-ej-props-serializables",
  title: "Qué puede cruzar la frontera",
  language: "ts",
  concepts: ["react.server-components"],
  instructions: `Los props que un Server Component pasa a un Client Component se serializan, y solo los valores de la lista de react.dev pueden cruzar. Implementa \`propsNoSerializables(props)\` en \`/serializable.ts\`: devuelve las **rutas** de los valores que NO pueden cruzar, en el orden en que se encuentran.

Pueden cruzar: \`string\`, \`number\`, \`bigint\`, \`boolean\`, \`undefined\`, \`null\`; símbolos **registrados** con \`Symbol.for\` (los de \`Symbol("x")\` no); \`Array\`, \`Set\` y \`Map\` con contenido serializable; \`Date\`; objetos planos (prototipo \`Object.prototype\`) con propiedades serializables; promesas; elementos de React (\`isValidElement\`, que ya viene importado, no los recorras por dentro); y las Server Functions, que ya están marcadas con \`serverFunction(fn)\` (se reconocen con \`esServerFunction\`). No pueden: funciones normales, instancias de clases, objetos sin prototipo, símbolos no registrados.

Formato de las rutas: propiedad del objeto raíz \`autor\`; anidada \`meta.callback\`; en un array \`lista[1]\`. Para un \`Set\` o \`Map\` que contiene algo no serializable, informa la ruta de la propia colección (\`ids\`). Si hay objetos circulares, no entres en bucle (un objeto ya visitado se da por válido).

${SIMPLIFICACION}

Qué se prueba: las reglas de serialización de props (react.dev, \`'use client'\`) y por qué una función normal falla pero una Server Function pasa.`,
  starter: {
    "/serializable.ts": `import { isValidElement } from "react";

const MARCA = Symbol.for("learnreact.serverFunction");

/** Marca una función como Server Function (modela la directiva "use server"). */
export function serverFunction<T extends (...args: never[]) => unknown>(fn: T): T {
  return Object.assign(fn, { [MARCA]: true });
}

export function esServerFunction(valor: unknown): boolean {
  return typeof valor === "function" && (valor as unknown as Record<symbol, unknown>)[MARCA] === true;
}

export function propsNoSerializables(props: Record<string, unknown>): string[] {
  // TODO: recorre las props y devuelve las rutas no serializables.
  void isValidElement;
  return [];
}
`,
  },
  tests: {
    "/serializable.test.ts": `import { createElement } from "react";
import { propsNoSerializables, serverFunction } from "./serializable";

class Usuario {
  constructor(public nombre: string) {}
}

test("valores primitivos y de la lista cruzan", () => {
  const props = {
    titulo: "Hola", likes: 3, grande: 10n, activo: true, nada: undefined, vacio: null,
    creado: new Date(0), etiquetas: ["a", "b"], ids: new Set([1, 2]), mapa: new Map([["k", 1]]),
    meta: { id: 7, ok: true }, simbolo: Symbol.for("registrado"), promesa: Promise.resolve(1),
  };
  expect(propsNoSerializables(props)).toEqual([]);
});

test("funciones normales, instancias de clase y símbolos locales no cruzan", () => {
  const props = { a: 1, formatear: (n: number) => n + " likes", autor: new Usuario("Ana"), id: Symbol("local"), b: 2 };
  expect(propsNoSerializables(props)).toEqual(["formatear", "autor", "id"]);
});

test("las Server Functions sí cruzan", () => {
  const guardar = serverFunction(async () => {});
  expect(propsNoSerializables({ guardar })).toEqual([]);
  expect(propsNoSerializables({ guardar, onClick: () => {} })).toEqual(["onClick"]);
});

test("rutas anidadas y en arrays", () => {
  const props = { meta: { id: 1, callback: () => {} }, lista: [1, new Usuario("x"), { f() {} }] };
  expect(propsNoSerializables(props)).toEqual(["meta.callback", "lista[1]", "lista[2].f"]);
});

test("colecciones con contenido inválido informan la colección", () => {
  const props = { ids: new Set([1, () => {}]), mapa: new Map([["a", new Usuario("z")]]), ok: new Set([1]) };
  expect(propsNoSerializables(props)).toEqual(["ids", "mapa"]);
});

test("los elementos de React (JSX) cruzan aunque su tipo sea una función", () => {
  function Cart() {
    return null;
  }
  expect(propsNoSerializables({ children: createElement(Cart, null), titulo: createElement("b", null, "hola") })).toEqual([]);
});

test("objetos sin prototipo no cruzan", () => {
  expect(propsNoSerializables({ o: Object.create(null) })).toEqual(["o"]);
});

test("objetos circulares no producen bucle infinito", () => {
  const o: Record<string, unknown> = { a: 1 };
  o.yo = o;
  expect(propsNoSerializables({ o })).toEqual([]);
  const p: Record<string, unknown> = { f: () => {} };
  p.yo = p;
  expect(propsNoSerializables({ p })).toEqual(["p.f"]);
});
`,
  },
  solution: {
    "/serializable.ts": `import { isValidElement } from "react";

const MARCA = Symbol.for("learnreact.serverFunction");

/** Marca una función como Server Function (modela la directiva "use server"). */
export function serverFunction<T extends (...args: never[]) => unknown>(fn: T): T {
  return Object.assign(fn, { [MARCA]: true });
}

export function esServerFunction(valor: unknown): boolean {
  return typeof valor === "function" && (valor as unknown as Record<symbol, unknown>)[MARCA] === true;
}

function valido(valor: unknown, vistos: WeakSet<object>): boolean {
  if (valor === null) return true;
  switch (typeof valor) {
    case "string":
    case "number":
    case "bigint":
    case "boolean":
    case "undefined":
      return true;
    case "symbol":
      return Symbol.keyFor(valor) !== undefined;
    case "function":
      return esServerFunction(valor);
  }
  const objeto = valor as object;
  if (isValidElement(objeto) || objeto instanceof Date || objeto instanceof Promise) return true;
  if (vistos.has(objeto)) return true;
  vistos.add(objeto);
  if (Array.isArray(objeto)) return objeto.every((v) => valido(v, vistos));
  if (objeto instanceof Set) return [...objeto].every((v) => valido(v, vistos));
  if (objeto instanceof Map) return [...objeto].every(([k, v]) => valido(k, vistos) && valido(v, vistos));
  if (Object.getPrototypeOf(objeto) !== Object.prototype) return false;
  return Object.values(objeto).every((v) => valido(v, vistos));
}

function buscar(valor: unknown, ruta: string, salida: string[], vistos: WeakSet<object>): void {
  const esColeccion = valor instanceof Set || valor instanceof Map;
  const esRecorrible =
    valor !== null && typeof valor === "object" && !esColeccion && !isValidElement(valor) &&
    !(valor instanceof Date) && !(valor instanceof Promise) &&
    (Array.isArray(valor) || Object.getPrototypeOf(valor) === Object.prototype);
  if (!esRecorrible) {
    if (!valido(valor, new WeakSet())) salida.push(ruta);
    return;
  }
  if (vistos.has(valor as object)) return;
  vistos.add(valor as object);
  if (Array.isArray(valor)) valor.forEach((v, i) => buscar(v, ruta + "[" + i + "]", salida, vistos));
  else for (const [k, v] of Object.entries(valor as object)) buscar(v, ruta + "." + k, salida, vistos);
}

export function propsNoSerializables(props: Record<string, unknown>): string[] {
  const salida: string[] = [];
  const vistos = new WeakSet<object>();
  for (const [k, v] of Object.entries(props)) buscar(v, k, salida, vistos);
  return salida;
}
`,
  },
  hints: [
    "Escribe primero una función `valido(valor)` que diga si UN valor puede cruzar; después otra que recorra objetos planos y arrays construyendo la ruta.",
    "Cuidado con el orden de las comprobaciones: `typeof null === \"object\"`, y una Server Function es una función que SÍ cruza.",
    "Para los ciclos, guarda los objetos ya visitados en un `WeakSet`.",
  ],
};

const islaCliente: ExerciseDef = {
  id: "sc-ej-isla-cliente",
  title: "Una isla de cliente con children",
  language: "tsx",
  concepts: ["react.server-components"],
  instructions: `\`/cart.tsx\` es un componente "de servidor" (en el proyecto real leería datos de una base de datos). \`/modal.tsx\` es hoy un componente con estado que **importa** \`Cart\`: eso arrastraría \`Cart\` al bundle del cliente. Reestructúralo con el patrón de la doc de Next.js:

1. \`/modal.tsx\` debe empezar por la directiva \`"use client"\` (primera línea), **no importar** \`./cart\`, y recibir \`titulo\` (string) y \`children\`. Muestra un botón con el texto \`Ver {titulo}\`; al pulsarlo alterna (abre/cierra) y, cuando está abierto, renderiza \`children\` dentro de un \`<section>\`. Cerrado, no renderiza \`children\`.
2. \`/page.tsx\` exporta \`Page({ items })\` y compone \`<Modal titulo="carrito"><Cart items={items} /></Modal>\`: el que posee el JSX de \`Cart\` es \`Page\`, no \`Modal\`.

${SIMPLIFICACION} Aquí la cadena \`"use client"\` es solo texto: lo que el test comprueba con \`studentFiles()\` es que el archivo la contiene como primera línea y que no importa \`Cart\`; el comportamiento (abrir y cerrar, \`children\` dentro) se prueba ejecutando React de verdad.

Qué se prueba: la frontera con \`children\` (un Server Component dentro de un Client Component sin importarlo), y la isla mínima de estado.`,
  starter: {
    "/cart.tsx": `export function Cart({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
`,
    "/modal.tsx": `import { useState } from "react";
import { Cart } from "./cart";

export function Modal({ items }: { items: string[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div>
      <button onClick={() => setAbierto(!abierto)}>Ver carrito</button>
      {abierto && <Cart items={items} />}
    </div>
  );
}
`,
    "/page.tsx": `import { Modal } from "./modal";

export function Page({ items }: { items: string[] }) {
  return <Modal items={items} />;
}
`,
  },
  tests: {
    "/isla.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Page } from "./page";
import { Modal } from "./modal";

test("cerrado: solo el botón, sin el contenido", () => {
  const html = renderToStaticMarkup(<Page items={["pan", "leche"]} />);
  expect(html).toContain("Ver carrito");
  expect(html).not.toContain("pan");
});

test("al pulsar se abre con Cart dentro de una section y al volver a pulsar se cierra", async () => {
  const view = await render(<Page items={["pan", "leche"]} />);
  await view.click("button");
  expect(view.queryAll("section li").length).toBe(2);
  expect(view.text()).toContain("leche");
  await view.click("button");
  expect(view.query("section")).toBeNull();
});

test("Modal es genérico: muestra cualquier children y su título", async () => {
  const view = await render(<Modal titulo="aviso"><p id="x">hola</p></Modal>);
  expect(view.text()).toContain("Ver aviso");
  expect(view.query("#x")).toBeNull();
  await view.click("button");
  expect(view.query("section #x")).not.toBeNull();
});

test("modal.tsx empieza por la directiva use client", () => {
  const primera = studentFiles()["/modal.tsx"].trimStart().split("\\n")[0];
  expect(primera).toMatch(/^(["'])use client\\1;?$/);
});

test("modal.tsx no importa Cart (el servidor sigue siendo el dueño de Cart)", () => {
  expect(studentFiles()["/modal.tsx"]).not.toMatch(/from\\s+["']\\.\\/cart/);
});

test("page.tsx es quien compone Cart dentro de Modal", () => {
  expect(studentFiles()["/page.tsx"]).toMatch(/from\\s+["']\\.\\/cart/);
});
`,
  },
  solution: {
    "/cart.tsx": `export function Cart({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
`,
    "/modal.tsx": `"use client";

import { useState, type ReactNode } from "react";

export function Modal({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div>
      <button onClick={() => setAbierto(!abierto)}>Ver {titulo}</button>
      {abierto && <section>{children}</section>}
    </div>
  );
}
`,
    "/page.tsx": `import { Cart } from "./cart";
import { Modal } from "./modal";

export function Page({ items }: { items: string[] }) {
  return (
    <Modal titulo="carrito">
      <Cart items={items} />
    </Modal>
  );
}
`,
  },
  hints: [
    "La directiva va antes de cualquier import. El tipo de `children` es `ReactNode`.",
    "Un Client Component no necesita saber qué hay dentro de `children`: lo coloca donde quiere y ya.",
  ],
};

const payloadServidor: ExerciseDef = {
  id: "sc-ej-payload-servidor",
  title: "Renderizar en el servidor un árbol con islas",
  language: "ts",
  concepts: ["react.server-components"],
  instructions: `Modelo mínimo de lo que hace React en el servidor. \`/modelo.ts\` ya define \`h(tipo, props, ...hijos)\` (crea un nodo), \`ref(nombre)\` (una **referencia a un Client Component**) y reutiliza \`propsNoSerializables\`. Implementa \`renderizarServidor(nodo)\` en \`/servidor.ts\`, asíncrona:

- Texto o número → se devuelve tal cual. \`null\`, \`undefined\` y booleanos se descartan. Un array de hijos se aplana.
- Tipo \`string\` (etiqueta HTML) → \`{ tipo, hijos: [...renderizados] }\`; si tiene \`props\` además de los hijos, se copian en \`props\` (omite \`props\` si no hay ninguna).
- Tipo **función** (Server Component) → se **ejecuta** con \`{ ...props, children }\` y se renderiza lo que devuelva. Puede ser \`async\`: espera su resultado.
- Tipo \`ref(nombre)\` (Client Component) → **no se ejecuta**. Se comprueba que sus props (sin \`children\`) son serializables con \`propsNoSerializables\`; si no, lanza \`Error("Props no serializables para <Nombre>: a, b")\` con las rutas separadas por coma. Si todo va bien devuelve \`{ cliente: nombre, props, hijos: [...] }\`, donde los \`children\` **sí se renderizan en el servidor** (son salida ya renderizada que el cliente colocará).

${SIMPLIFICACION}

Qué se prueba: qué se ejecuta dónde (los Server Components, también dentro de los children de un Client Component), que el Client Component no se ejecuta (solo queda su referencia), y que un prop no serializable es un error.`,
  starter: {
    "/modelo.ts": `export const REF = Symbol.for("learnreact.clienteRef");

export type Nodo = { tipo: unknown; props: Record<string, unknown>; hijos: unknown[] };

export function ref(nombre: string) {
  return { [REF]: true, nombre };
}

export function h(tipo: unknown, props: Record<string, unknown> | null, ...hijos: unknown[]): Nodo {
  return { tipo, props: props ?? {}, hijos };
}

export function esRef(tipo: unknown): tipo is { nombre: string } {
  return typeof tipo === "object" && tipo !== null && (tipo as Record<symbol, unknown>)[REF] === true;
}

export function propsNoSerializables(props: Record<string, unknown>): string[] {
  const malas: string[] = [];
  const ok = (v: unknown): boolean =>
    v === null || ["string", "number", "boolean", "undefined", "bigint"].includes(typeof v) ||
    (typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype && Object.values(v as object).every(ok)) ||
    (Array.isArray(v) && v.every(ok)) || v instanceof Date;
  for (const [k, v] of Object.entries(props)) if (!ok(v)) malas.push(k);
  return malas;
}
`,
    "/servidor.ts": `import { esRef, propsNoSerializables, type Nodo } from "./modelo";

export async function renderizarServidor(nodo: unknown): Promise<unknown> {
  // TODO: implementa el render del servidor descrito en el enunciado.
  return nodo;
}
`,
  },
  tests: {
    "/servidor.test.ts": `import { h, ref } from "./modelo";
import { renderizarServidor } from "./servidor";

test("etiquetas, texto y descartados", async () => {
  const arbol = h("ul", null, h("li", null, "uno"), null, false, h("li", { id: "b" }, 2));
  expect(await renderizarServidor(arbol)).toEqual({
    tipo: "ul",
    hijos: [{ tipo: "li", hijos: ["uno"] }, { tipo: "li", props: { id: "b" }, hijos: [2] }],
  });
});

test("los Server Components se ejecutan, también los async, y reciben children", async () => {
  const log: string[] = [];
  function Pagina() {
    log.push("Pagina");
    return h("main", null, h(Cabecera, { titulo: "Hola" }), h(Lista, null, "x", "y"));
  }
  async function Cabecera({ titulo }: { titulo: string }) {
    log.push("Cabecera");
    await Promise.resolve();
    return h("h1", null, titulo);
  }
  function Lista({ children }: { children: unknown[] }) {
    log.push("Lista");
    return h("ul", null, children);
  }
  const salida = await renderizarServidor(h(Pagina, null));
  expect(salida).toEqual({
    tipo: "main",
    hijos: [{ tipo: "h1", hijos: ["Hola"] }, { tipo: "ul", hijos: ["x", "y"] }],
  });
  expect(log).toEqual(["Pagina", "Cabecera", "Lista"]);
});

test("el Client Component se serializa como referencia con sus props", async () => {
  const salida = await renderizarServidor(h(ref("Boton"), { likes: 3, creado: new Date(0) }));
  expect(salida).toEqual({ cliente: "Boton", props: { likes: 3, creado: new Date(0) }, hijos: [] });
});

test("los children de un Client Component se renderizan en el servidor", async () => {
  const log: string[] = [];
  function Carrito() {
    log.push("Carrito");
    return h("ul", null, h("li", null, "pan"));
  }
  const salida = await renderizarServidor(h(ref("Modal"), { titulo: "Carrito" }, h(Carrito, null)));
  expect(log).toEqual(["Carrito"]);
  expect(salida).toEqual({
    cliente: "Modal",
    props: { titulo: "Carrito" },
    hijos: [{ tipo: "ul", hijos: [{ tipo: "li", hijos: ["pan"] }] }],
  });
});

test("un prop no serializable es un error con las rutas", async () => {
  await expect(renderizarServidor(h(ref("Boton"), { onClick: () => {}, likes: 1, fmt: () => "" }))).rejects.toThrow(
    "Props no serializables para <Boton>: onClick, fmt",
  );
});

test("un Server Component puede devolver un Client Component", async () => {
  function Pagina() {
    return h("div", null, h(ref("Contador"), { inicial: 5 }));
  }
  expect(await renderizarServidor(h(Pagina, null))).toEqual({
    tipo: "div",
    hijos: [{ cliente: "Contador", props: { inicial: 5 }, hijos: [] }],
  });
});
`,
  },
  solution: {
    "/modelo.ts": `export const REF = Symbol.for("learnreact.clienteRef");

export type Nodo = { tipo: unknown; props: Record<string, unknown>; hijos: unknown[] };

export function ref(nombre: string) {
  return { [REF]: true, nombre };
}

export function h(tipo: unknown, props: Record<string, unknown> | null, ...hijos: unknown[]): Nodo {
  return { tipo, props: props ?? {}, hijos };
}

export function esRef(tipo: unknown): tipo is { nombre: string } {
  return typeof tipo === "object" && tipo !== null && (tipo as Record<symbol, unknown>)[REF] === true;
}

export function propsNoSerializables(props: Record<string, unknown>): string[] {
  const malas: string[] = [];
  const ok = (v: unknown): boolean =>
    v === null || ["string", "number", "boolean", "undefined", "bigint"].includes(typeof v) ||
    (typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype && Object.values(v as object).every(ok)) ||
    (Array.isArray(v) && v.every(ok)) || v instanceof Date;
  for (const [k, v] of Object.entries(props)) if (!ok(v)) malas.push(k);
  return malas;
}
`,
    "/servidor.ts": `import { esRef, propsNoSerializables, type Nodo } from "./modelo";

async function hijos(lista: unknown[]): Promise<unknown[]> {
  const salida: unknown[] = [];
  for (const hijo of lista) {
    if (Array.isArray(hijo)) salida.push(...(await hijos(hijo)));
    else {
      const r = await renderizarServidor(hijo);
      if (r !== undefined) salida.push(r);
    }
  }
  return salida;
}

export async function renderizarServidor(nodo: unknown): Promise<unknown> {
  if (nodo === null || nodo === undefined || typeof nodo === "boolean") return undefined;
  if (typeof nodo === "string" || typeof nodo === "number") return nodo;
  const { tipo, props, hijos: hijosCrudos } = nodo as Nodo;
  if (typeof tipo === "function") {
    const resultado = await tipo({ ...props, children: hijosCrudos });
    return renderizarServidor(resultado);
  }
  const renderizados = await hijos(hijosCrudos);
  if (esRef(tipo)) {
    const malas = propsNoSerializables(props);
    if (malas.length > 0) throw new Error("Props no serializables para <" + tipo.nombre + ">: " + malas.join(", "));
    return { cliente: tipo.nombre, props, hijos: renderizados };
  }
  const conProps = Object.keys(props).length > 0;
  return conProps ? { tipo, props, hijos: renderizados } : { tipo, hijos: renderizados };
}
`,
  },
  hints: [
    "Una función recursiva con casos: primitivo, array, Server Component (función), referencia de cliente y etiqueta.",
    "Los hijos de un nodo que es función llegan como \`children\` (un array); si lo devuelves dentro de otro nodo, se aplana.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [bundleCliente, propsSerializables, islaCliente, payloadServidor];
