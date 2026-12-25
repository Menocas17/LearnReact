import type { ExerciseDef } from "@/content/types";

const textoQuePinta: ExerciseDef = {
  id: "rcl-texto-que-pinta-react",
  title: "¿Qué pinta React con este valor?",
  language: "ts",
  concepts: ["react.renderizado-condicional"],
  instructions:
    "Implementa `textoQuePinta(valor)`, que devuelve el texto que React pinta dentro de un `<div>` cuando ese valor es su único hijo. `null`, `undefined`, `true` y `false` no pintan nada (cadena vacía). Los números y las cadenas se pintan tal cual: el `0` y el `NaN` también, y el `-0` se pinta como `0`. Los tests comparan tu función con el resultado real de `renderToStaticMarkup` de React.",
  starter: {
    "/texto.ts": `export function textoQuePinta(valor: unknown): string {
  // Ahora mismo convierte todo con String(...)
  return String(valor);
}
`,
  },
  tests: {
    "/texto.test.ts": `import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { textoQuePinta } from "./texto";

function real(valor: unknown): string {
  const html = renderToStaticMarkup(createElement("div", null, valor as never));
  return html.slice("<div>".length, html.length - "</div>".length);
}

const casos: [string, unknown][] = [
  ["cero", 0],
  ["menos cero", -0],
  ["cadena vacía", ""],
  ["texto", "hola"],
  ["la cadena '0'", "0"],
  ["NaN", NaN],
  ["null", null],
  ["undefined", undefined],
  ["false", false],
  ["true", true],
  ["decimal", 1.5],
  ["bigint cero", 0n],
];

describe("textoQuePinta", () => {
  for (const [nombre, valor] of casos) {
    test("coincide con React para " + nombre, () => {
      expect(textoQuePinta(valor)).toBe(real(valor));
    });
  }

  test("la trampa del cero: items.length && ... pinta '0'", () => {
    const items: string[] = [];
    expect(textoQuePinta(items.length && "lista")).toBe("0");
    expect(textoQuePinta(items.length > 0 && "lista")).toBe("");
  });
});
`,
  },
  solution: {
    "/texto.ts": `export function textoQuePinta(valor: unknown): string {
  if (valor === null || valor === undefined || typeof valor === "boolean") return "";
  return String(valor);
}
`,
  },
  hints: [
    "React trata null, undefined, true y false como huecos.",
    "Para todo lo demás (cadenas y números, incluido el 0) basta con String(valor).",
  ],
};

const resumenCarrito: ExerciseDef = {
  id: "rcl-resumen-carrito",
  title: "El carrito que pintaba un 0",
  language: "tsx",
  concepts: ["react.renderizado-condicional"],
  instructions:
    "Arregla `ResumenCarrito({ items, descuento = 0 })`. Debe pintar un `<section>` con: si `items` está vacío, `<p>Tu carrito está vacío</p>` y nada más; si no, `<p>1 producto</p>` o `<p>N productos</p>` (plural a partir de 2); y, solo si hay productos y `descuento` es mayor que 0, `<p>Descuento: D%</p>`. Nunca debe aparecer un `0` suelto.",
  starter: {
    "/resumen.tsx": `export function ResumenCarrito({ items, descuento = 0 }: { items: string[]; descuento?: number }) {
  return (
    <section>
      {items.length && <p>{items.length} productos</p>}
      {!items.length && <p>Tu carrito está vacío</p>}
      {descuento && <p>Descuento: {descuento}%</p>}
    </section>
  );
}
`,
  },
  tests: {
    "/resumen.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { ResumenCarrito } from "./resumen";

const html = (items: string[], descuento?: number) =>
  renderToStaticMarkup(<ResumenCarrito items={items} descuento={descuento} />);

test("carrito vacío: solo el mensaje, sin ningún 0", () => {
  expect(html([])).toBe("<section><p>Tu carrito está vacío</p></section>");
});

test("un producto va en singular", () => {
  expect(html(["libro"])).toBe("<section><p>1 producto</p></section>");
});

test("varios productos van en plural", () => {
  expect(html(["a", "b", "c"])).toBe("<section><p>3 productos</p></section>");
});

test("descuento 0 no pinta nada", () => {
  expect(html(["a", "b"], 0)).toBe("<section><p>2 productos</p></section>");
});

test("descuento positivo se muestra", () => {
  expect(html(["a", "b"], 15)).toBe("<section><p>2 productos</p><p>Descuento: 15%</p></section>");
});

test("con el carrito vacío no se muestra descuento", () => {
  expect(html([], 15)).toBe("<section><p>Tu carrito está vacío</p></section>");
});
`,
  },
  solution: {
    "/resumen.tsx": `export function ResumenCarrito({ items, descuento = 0 }: { items: string[]; descuento?: number }) {
  const n = items.length;
  return (
    <section>
      {n === 0 ? <p>Tu carrito está vacío</p> : <p>{n} {n === 1 ? "producto" : "productos"}</p>}
      {n > 0 && descuento > 0 && <p>Descuento: {descuento}%</p>}
    </section>
  );
}
`,
  },
  hints: [
    "Cuando la izquierda de && es un número, el resultado puede ser ese número: compara con > 0.",
    "Un ternario entre dos <p> resuelve el carrito vacío sin repetir condiciones.",
  ],
};

const tareas: ExerciseDef = {
  id: "rcl-tareas-con-keys",
  title: "Tareas que no cambian de dueño",
  language: "tsx",
  concepts: ["react.listas-keys"],
  instructions:
    "La lista de tareas usa el índice como key, y cada fila guarda en su propio estado si está marcada. Al quitar o añadir tareas, las marcas saltan a la fila equivocada. Arréglalo para que cada marca siga a su tarea: los datos ya tienen un `id` estable (asignado al crear la tarea, no durante el render).",
  starter: {
    "/tareas.tsx": `import { useState } from "react";

type Tarea = { id: number; texto: string };

function Fila({ texto, onQuitar }: { texto: string; onQuitar: () => void }) {
  const [hecha, setHecha] = useState(false);
  return (
    <li>
      <button className="marcar" onClick={() => setHecha(!hecha)}>
        {hecha ? "[x] " : "[ ] "}
        {texto}
      </button>
      <button className="quitar" onClick={onQuitar}>
        Quitar
      </button>
    </li>
  );
}

export function Tareas({ iniciales }: { iniciales: string[] }) {
  const [tareas, setTareas] = useState<Tarea[]>(() => iniciales.map((texto, i) => ({ id: i + 1, texto })));
  const [siguiente, setSiguiente] = useState(iniciales.length + 1);

  function anadirArriba() {
    setTareas([{ id: siguiente, texto: "Nueva" }, ...tareas]);
    setSiguiente(siguiente + 1);
  }

  return (
    <div>
      <button className="anadir" onClick={anadirArriba}>
        Añadir arriba
      </button>
      <ul>
        {tareas.map((t, i) => (
          <Fila key={i} texto={t.texto} onQuitar={() => setTareas(tareas.filter((x) => x.id !== t.id))} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/tareas.test.tsx": `import { render } from "learnreact/dom";
import { Tareas } from "./tareas";

const filas = (view: { queryAll(s: string): Element[] }) =>
  view.queryAll("li").map((li) => li.querySelector(".marcar")!.textContent);

test("estado inicial", async () => {
  const view = await render(<Tareas iniciales={["A", "B", "C"]} />);
  expect(filas(view)).toEqual(["[ ] A", "[ ] B", "[ ] C"]);
});

test("quitar una tarea marcada no marca a la siguiente", async () => {
  const view = await render(<Tareas iniciales={["A", "B", "C"]} />);
  await view.click(view.queryAll("li")[0].querySelector(".marcar")!);
  expect(filas(view)).toEqual(["[x] A", "[ ] B", "[ ] C"]);
  await view.click(view.queryAll("li")[0].querySelector(".quitar")!);
  expect(filas(view)).toEqual(["[ ] B", "[ ] C"]);
});

test("la marca de una tarea la acompaña cuando otra desaparece", async () => {
  const view = await render(<Tareas iniciales={["A", "B", "C"]} />);
  await view.click(view.queryAll("li")[1].querySelector(".marcar")!);
  await view.click(view.queryAll("li")[0].querySelector(".quitar")!);
  expect(filas(view)).toEqual(["[x] B", "[ ] C"]);
});

test("añadir arriba no desplaza las marcas", async () => {
  const view = await render(<Tareas iniciales={["A", "B"]} />);
  await view.click(view.queryAll("li")[0].querySelector(".marcar")!);
  await view.click(".anadir");
  expect(filas(view)).toEqual(["[ ] Nueva", "[x] A", "[ ] B"]);
});
`,
  },
  solution: {
    "/tareas.tsx": `import { useState } from "react";

type Tarea = { id: number; texto: string };

function Fila({ texto, onQuitar }: { texto: string; onQuitar: () => void }) {
  const [hecha, setHecha] = useState(false);
  return (
    <li>
      <button className="marcar" onClick={() => setHecha(!hecha)}>
        {hecha ? "[x] " : "[ ] "}
        {texto}
      </button>
      <button className="quitar" onClick={onQuitar}>
        Quitar
      </button>
    </li>
  );
}

export function Tareas({ iniciales }: { iniciales: string[] }) {
  const [tareas, setTareas] = useState<Tarea[]>(() => iniciales.map((texto, i) => ({ id: i + 1, texto })));
  const [siguiente, setSiguiente] = useState(iniciales.length + 1);

  function anadirArriba() {
    setTareas([{ id: siguiente, texto: "Nueva" }, ...tareas]);
    setSiguiente(siguiente + 1);
  }

  return (
    <div>
      <button className="anadir" onClick={anadirArriba}>
        Añadir arriba
      </button>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} texto={t.texto} onQuitar={() => setTareas(tareas.filter((x) => x.id !== t.id))} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: ["Cada tarea ya trae un id que no cambia aunque la lista se reordene.", "La key va en el elemento que devuelve el map."],
};

const clavesDuplicadas: ExerciseDef = {
  id: "rcl-claves-duplicadas",
  title: "Detecta keys repetidas antes de renderizar",
  language: "ts",
  concepts: ["react.listas-keys"],
  instructions:
    "Implementa y tipa `clavesDuplicadas(items, clave)`: devuelve, sin repetir y en el orden en que se detecta la repetición, las claves que aparecen más de una vez entre `items`. La clave que devuelve `clave(item)` debe ser un `string` o un `number` (como las keys de React; un objeto, un booleano o un símbolo debe dar un error de tipos TS2322), y el resultado debe tener el mismo tipo que las claves (`K[]`, con `K` genérico). No uses `any`, `unknown` ni `@ts-ignore`: los tests comprueban los tipos con el compilador de TypeScript.",
  starter: {
    "/claves.ts": `export function clavesDuplicadas<T>(items: readonly T[], clave: (item: T) => any): any[] {
  return [];
}
`,
  },
  tests: {
    "/claves.test.ts": `import { clavesDuplicadas } from "./claves";

const usuarios = [
  { id: 1, nombre: "Ana" },
  { id: 2, nombre: "Luis" },
  { id: 1, nombre: "Eva" },
  { id: 2, nombre: "Ana" },
  { id: 1, nombre: "Pau" },
];

describe("en ejecución", () => {
  test("sin repeticiones devuelve una lista vacía", () => {
    expect(clavesDuplicadas([{ id: 1 }, { id: 2 }], (x) => x.id)).toEqual([]);
  });

  test("devuelve cada clave repetida una sola vez, en orden de detección", () => {
    expect(clavesDuplicadas(usuarios, (u) => u.id)).toEqual([1, 2]);
    expect(clavesDuplicadas(usuarios, (u) => u.nombre)).toEqual(["Ana"]);
  });

  test("el orden es el de detección de la repetición, no el de primera aparición ni el alfabético", () => {
    expect(clavesDuplicadas([3, 1, 3, 1], (x) => x)).toEqual([3, 1]);
    expect(clavesDuplicadas([1, 2, 2, 1], (x) => x)).toEqual([2, 1]);
  });

  test("distingue 1 de '1'", () => {
    expect(clavesDuplicadas([1, "1", 1], (x) => x)).toEqual([1]);
  });
});

describe("en tipos", () => {
  const cabecera = 'import { clavesDuplicadas } from "./claves"; const u = [{ id: 1, nombre: "a" }]; ';
  const con = (cuerpo: string) => ({ ...studentFiles(), "/uso.ts": cabecera + cuerpo });

  test("el código fuente no usa any, unknown ni @ts-", () => {
    const src = studentFiles()["/claves.ts"];
    expect(src).not.toMatch(/\\bany\\b/);
    expect(src).not.toMatch(/\\bunknown\\b/);
    expect(src).not.toMatch(/@ts-/);
  });

  test("el uso correcto compila y el resultado conserva el tipo de la clave", async () => {
    await expectNoTypeErrors(con("const a: number[] = clavesDuplicadas(u, (x) => x.id); const b: string[] = clavesDuplicadas(u, (x) => x.nombre);"));
  });

  test("el resultado no se puede tomar por otro tipo de clave", async () => {
    await expectTypeError(con("const n: number[] = clavesDuplicadas(u, (x) => x.nombre);"), 2322);
  });

  test("una clave que es un objeto da TS2322", async () => {
    await expectTypeError(con("clavesDuplicadas(u, (x) => x);"), 2322);
  });

  test("una clave booleana da TS2322", async () => {
    await expectTypeError(con("clavesDuplicadas(u, (x) => x.id > 0);"), 2322);
  });

  test("una clave symbol da TS2322", async () => {
    await expectTypeError(con("clavesDuplicadas(u, () => Symbol());"), 2322);
  });

  test("una clave posiblemente undefined da TS2322", async () => {
    await expectTypeError(con("clavesDuplicadas([{ id: 1 as number | undefined }], (x) => x.id);"), 2322);
  });
});
`,
  },
  solution: {
    "/claves.ts": `export function clavesDuplicadas<T, K extends string | number>(items: readonly T[], clave: (item: T) => K): K[] {
  const vistas = new Set<K>();
  const repetidas: K[] = [];
  for (const item of items) {
    const k = clave(item);
    if (vistas.has(k)) {
      if (!repetidas.includes(k)) repetidas.push(k);
    } else {
      vistas.add(k);
    }
  }
  return repetidas;
}
`,
  },
  hints: [
    "Añade un segundo parámetro de tipo K con la restricción string | number y úsalo en el retorno de clave y en el resultado.",
    "Un Set<K> sirve para recordar las claves ya vistas.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [textoQuePinta, resumenCarrito, tareas, clavesDuplicadas];
