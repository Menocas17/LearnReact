import type { ExerciseDef } from "@/content/types";

const informeBundle: ExerciseDef = {
  id: "bu-informe-bundle",
  title: "El informe de un bundle",
  concepts: ["perf.code-splitting"],
  instructions: `Antes de dividir nada hay que saber qué pesa. Implementa en \`/informe.js\` dos funciones que resumen la salida de un analizador de bundle:

1. \`nombreDePaquete(ruta)\` devuelve el paquete de npm al que pertenece un módulo. Si la ruta contiene \`node_modules/\`, es el nombre que sigue a la **última** aparición (\`@ámbito/nombre\` si empieza por \`@\`, si no el primer segmento). Si no, \`"(app)"\`. Ejemplos: \`"src/main.js"\` → \`"(app)"\`; \`"node_modules/react-dom/cjs/x.js"\` → \`"react-dom"\`; \`"node_modules/@tanstack/react-virtual/dist/index.js"\` → \`"@tanstack/react-virtual"\`; \`"node_modules/.pnpm/a@1/node_modules/a/i.js"\` → \`"a"\`.
2. \`informarBundle(chunks, { limiteKB = 500 } = {})\`. \`chunks\` es un array de \`{ nombre, inicial, modulos }\`, donde \`inicial\` indica si el chunk hay que descargarlo antes de la primera pantalla y \`modulos\` es un objeto \`{ ruta: bytes }\`. Devuelve \`{ inicialBytes, totalBytes, avisos, paquetes }\`:
   - \`totalBytes\`: suma de todos los módulos; \`inicialBytes\`: suma de los de chunks con \`inicial: true\`.
   - \`avisos\`: nombres de los chunks (en el orden recibido) cuyo tamaño sin comprimir supera \`limiteKB\` (1 kB = 1000 bytes). Es la regla de \`build.chunkSizeWarningLimit\` de Vite (por defecto 500), simplificada.
   - \`paquetes\`: \`[{ nombre, bytes }]\` con los bytes de cada paquete sumados entre **todos** los chunks, de mayor a menor (a igualdad, por nombre).

Simplificación: un analizador real mide también el tamaño comprimido y el tamaño que cada módulo ocupa tras minificar.`,
  starter: {
    "/informe.js": `export function nombreDePaquete(ruta) {
  return "(app)";
}

export function informarBundle(chunks, { limiteKB = 500 } = {}) {
  return { inicialBytes: 0, totalBytes: 0, avisos: [], paquetes: [] };
}
`,
  },
  tests: {
    "/informe.test.js": `import { nombreDePaquete, informarBundle } from "./informe";

describe("nombreDePaquete", () => {
  test("código de la app", () => {
    expect(nombreDePaquete("src/main.js")).toBe("(app)");
    expect(nombreDePaquete("/proyecto/src/node_modulesx/a.js")).toBe("(app)");
  });
  test("paquetes normales y con ámbito", () => {
    expect(nombreDePaquete("node_modules/react-dom/cjs/x.js")).toBe("react-dom");
    expect(nombreDePaquete("/p/node_modules/@tanstack/react-virtual/dist/index.js")).toBe("@tanstack/react-virtual");
  });
  test("usa la última aparición de node_modules (pnpm)", () => {
    expect(nombreDePaquete("node_modules/.pnpm/a@1/node_modules/a/i.js")).toBe("a");
    expect(nombreDePaquete("node_modules/a/node_modules/@b/c/i.js")).toBe("@b/c");
  });
});

describe("informarBundle", () => {
  const chunks = [
    {
      nombre: "index",
      inicial: true,
      modulos: {
        "src/main.js": 1_000,
        "node_modules/react-dom/x.js": 120_000,
        "node_modules/react/y.js": 8_000,
      },
    },
    {
      nombre: "informes",
      inicial: false,
      modulos: {
        "src/informes.js": 500,
        "node_modules/marked/lib.js": 40_000,
        "node_modules/react/y.js": 2_000,
      },
    },
  ];

  test("totales y tamaño inicial", () => {
    const r = informarBundle(chunks);
    expect(r.totalBytes).toBe(171_500);
    expect(r.inicialBytes).toBe(129_000);
  });
  test("agrupa por paquete entre chunks y ordena de mayor a menor", () => {
    expect(informarBundle(chunks).paquetes).toEqual([
      { nombre: "react-dom", bytes: 120_000 },
      { nombre: "marked", bytes: 40_000 },
      { nombre: "react", bytes: 10_000 },
      { nombre: "(app)", bytes: 1_500 },
    ]);
  });
  test("a igualdad de bytes, por nombre", () => {
    const r = informarBundle([{ nombre: "a", inicial: true, modulos: { "node_modules/b/i.js": 10, "node_modules/a/i.js": 10, "src/z.js": 10 } }]);
    expect(r.paquetes.map((p) => p.nombre)).toEqual(["(app)", "a", "b"]);
  });
  test("avisos: solo chunks estrictamente por encima del límite, en el orden recibido", () => {
    expect(informarBundle(chunks).avisos).toEqual([]);
    expect(informarBundle(chunks, { limiteKB: 100 }).avisos).toEqual(["index"]);
    expect(informarBundle(chunks, { limiteKB: 129 }).avisos).toEqual([]);
    expect(informarBundle(chunks, { limiteKB: 40 }).avisos).toEqual(["index", "informes"]);
    expect(informarBundle(chunks, { limiteKB: 42.5 }).avisos).toEqual(["index"]);
    // 1 kB = 1000 bytes (no 1024)
    expect(informarBundle([{ nombre: "x", inicial: true, modulos: { "src/a.js": 1_010 } }], { limiteKB: 1 }).avisos).toEqual(["x"]);
  });
  test("sin chunks", () => {
    expect(informarBundle([])).toEqual({ inicialBytes: 0, totalBytes: 0, avisos: [], paquetes: [] });
  });
});
`,
  },
  solution: {
    "/informe.js": `export function nombreDePaquete(ruta) {
  const marca = "node_modules/";
  const i = ruta.lastIndexOf(marca);
  if (i === -1 || (i > 0 && ruta[i - 1] !== "/")) return "(app)";
  const partes = ruta.slice(i + marca.length).split("/");
  return partes[0].startsWith("@") ? partes[0] + "/" + partes[1] : partes[0];
}

export function informarBundle(chunks, { limiteKB = 500 } = {}) {
  let totalBytes = 0;
  let inicialBytes = 0;
  const avisos = [];
  const porPaquete = new Map();
  for (const chunk of chunks) {
    let tamano = 0;
    for (const [ruta, bytes] of Object.entries(chunk.modulos)) {
      tamano += bytes;
      const nombre = nombreDePaquete(ruta);
      porPaquete.set(nombre, (porPaquete.get(nombre) ?? 0) + bytes);
    }
    totalBytes += tamano;
    if (chunk.inicial) inicialBytes += tamano;
    if (tamano > limiteKB * 1000) avisos.push(chunk.nombre);
  }
  const paquetes = [...porPaquete]
    .map(([nombre, bytes]) => ({ nombre, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.nombre.localeCompare(b.nombre));
  return { inicialBytes, totalBytes, avisos, paquetes };
}
`,
  },
  hints: [
    "`lastIndexOf` te da la última aparición de `node_modules/`; comprueba que va al principio o detrás de una barra.",
    "Un `Map` de paquete a bytes sirve para sumar entre chunks.",
    "Compara con `limiteKB * 1000` y con `>`: un chunk que mide exactamente el límite no avisa.",
  ],
};

const podarExports: ExerciseDef = {
  id: "bu-podar-exports",
  title: "Tree shaking: qué sobrevive",
  concepts: ["perf.code-splitting"],
  instructions: `El tree shaking quita del bundle lo que ningún camino de imports alcanza. Modela el análisis en \`/podar.js\`: \`podar(modulos, usos)\`.

- \`modulos\` es \`{ [id]: { cjs?: boolean, exports: { [nombre]: string[] } } }\`. Cada export lista sus dependencias como \`"modulo#export"\`.
- \`usos\` es un array de \`"modulo#export"\`: lo que importa la entrada.
- Un export usado **se conserva** junto con todas sus dependencias, de forma transitiva (cuidado con los ciclos).
- Un módulo \`cjs: true\` no se puede analizar de forma estática: si se conserva **cualquiera** de sus exports, se conservan **todos** (con sus dependencias).
- Se ignoran las referencias a módulos o exports que no existen.
- Devuelve \`{ [modulo]: string[] }\` con los exports conservados, en orden alfabético, y solo los módulos que conserven algo.

Es el modelo que explica por qué \`import { debounce } from "lodash-es"\` (módulos ES) pesó 2,74 kB y \`import _ from "lodash"\` (CommonJS) 70,66 kB en la medición de la lección. Simplificación: un bundler real también mira efectos secundarios (\`sideEffects\`), y no trabaja con nombres sino con el código de cada módulo.`,
  starter: {
    "/podar.js": `export function podar(modulos, usos) {
  // Ahora se conserva todo, como si todos los módulos fueran CommonJS
  return Object.fromEntries(
    Object.entries(modulos).map(([id, m]) => [id, Object.keys(m.exports).sort()]),
  );
}
`,
  },
  tests: {
    "/podar.test.js": `import { podar } from "./podar";

const esm = {
  util: { exports: { debounce: ["util#now"], throttle: ["util#now"], now: [], chunk: [] } },
  app: { exports: { main: ["util#debounce"] } },
};

describe("podar", () => {
  test("solo sobrevive lo alcanzable desde los usos", () => {
    expect(podar(esm, ["util#debounce"])).toEqual({ util: ["debounce", "now"] });
  });
  test("varios usos y dependencias entre módulos", () => {
    expect(podar(esm, ["app#main"])).toEqual({ app: ["main"], util: ["debounce", "now"] });
    expect(podar(esm, ["util#chunk", "util#throttle"])).toEqual({ util: ["chunk", "now", "throttle"] });
  });
  test("un módulo CommonJS se conserva entero (y arrastra sus dependencias)", () => {
    const m = {
      lodash: { cjs: true, exports: { debounce: [], map: ["helpers#iter"], chunk: [] } },
      helpers: { exports: { iter: [], otro: [] } },
    };
    expect(podar(m, ["lodash#debounce"])).toEqual({ lodash: ["chunk", "debounce", "map"], helpers: ["iter"] });
  });
  test("un CommonJS que nadie usa desaparece", () => {
    expect(podar({ lodash: { cjs: true, exports: { a: [] } }, b: { exports: { x: [] } } }, ["b#x"])).toEqual({ b: ["x"] });
  });
  test("una dependencia ESM de un CommonJS conservado no es entera", () => {
    const m = {
      a: { cjs: true, exports: { f: ["b#g"] } },
      b: { exports: { g: [], h: [] } },
    };
    expect(podar(m, ["a#f"])).toEqual({ a: ["f"], b: ["g"] });
  });
  test("los ciclos terminan", () => {
    const m = { a: { exports: { x: ["b#y"] } }, b: { exports: { y: ["a#x"], z: [] } } };
    expect(podar(m, ["a#x"])).toEqual({ a: ["x"], b: ["y"] });
  });
  test("se ignoran referencias inexistentes", () => {
    expect(podar(esm, ["util#nada", "fantasma#x"])).toEqual({});
    expect(podar({ a: { exports: { x: ["zz#q", "a#nada"] } } }, ["a#x"])).toEqual({ a: ["x"] });
  });
  test("no modifica la entrada", () => {
    const copia = JSON.stringify(esm);
    podar(esm, ["util#debounce"]);
    expect(JSON.stringify(esm)).toBe(copia);
  });
});
`,
  },
  solution: {
    "/podar.js": `export function podar(modulos, usos) {
  const guardados = new Set();
  const pendientes = [...usos];
  while (pendientes.length > 0) {
    const ref = pendientes.pop();
    const [id, nombre] = ref.split("#");
    const m = modulos[id];
    if (!m || !(nombre in m.exports)) continue;
    const refs = m.cjs ? Object.keys(m.exports).map((n) => id + "#" + n) : [ref];
    for (const r of refs) {
      if (guardados.has(r)) continue;
      guardados.add(r);
      const [rid, rn] = r.split("#");
      pendientes.push(...modulos[rid].exports[rn]);
    }
  }
  const resultado = {};
  for (const ref of guardados) {
    const [id, nombre] = ref.split("#");
    (resultado[id] ??= []).push(nombre);
  }
  for (const id of Object.keys(resultado)) resultado[id].sort();
  return resultado;
}
`,
  },
  hints: [
    "Recorre con una pila de referencias pendientes y un conjunto de las ya conservadas: así los ciclos no se repiten.",
    "Cuando alcanzas un export de un módulo `cjs`, añade a las pendientes todos los exports de ese módulo.",
    "`\"a#b\".split(\"#\")` separa módulo y export.",
  ],
};

const ventanaTs: ExerciseDef = {
  id: "vz-ventana-generica",
  title: "Qué filas hay que montar (con tipos)",
  language: "ts",
  concepts: ["perf.virtualizacion"],
  instructions: `Implementa en \`/ventana.ts\` el núcleo de una lista virtualizada: \`ventanear(items, tamano, { scrollTop, alto, overscan })\`. Devuelve \`{ total, items }\`, donde \`total\` es la altura total de la lista y \`items\` son solo los elementos que hay que montar, cada uno como \`{ item, index, start, size }\` (\`start\` es la posición del borde superior).

- \`tamano(item, index)\` devuelve la altura de cada elemento.
- Antes de nada, \`scrollTop\` se recorta al rango \`[0, max(0, total - alto)]\`: el navegador no deja desplazarse más allá.
- Un elemento está en la **ventana visible** si termina **después** de \`scrollTop\` y empieza **antes** de \`scrollTop + alto\`. Se añaden \`overscan\` elementos por cada lado (0 por defecto), sin salirse de la lista.
- Lista vacía: \`{ total: 0, items: [] }\`.

**Tipos.** \`ventanear\` debe ser genérica: el tipo de \`item\` en el resultado es el de los elementos que pasas, y \`tamano\` recibe ese mismo tipo (un acceso a una propiedad inexistente en la función de tamaño debe dar el error TS2339). Sin \`any\`.

Simplificación: mide cada elemento con una función; el \`Virtualizer\` real de TanStack Virtual parte de una estimación y la corrige midiendo el DOM.`,
  starter: {
    "/ventana.ts": `export type Opciones = { scrollTop: number; alto: number; overscan?: number };

export type ItemVirtual<T> = { item: T; index: number; start: number; size: number };

export function ventanear(
  items: readonly unknown[],
  tamano: (item: unknown, index: number) => number,
  opciones: Opciones,
): { total: number; items: ItemVirtual<unknown>[] } {
  // Ahora monta todo
  const resultado: ItemVirtual<unknown>[] = [];
  let start = 0;
  items.forEach((item, index) => {
    const size = tamano(item, index);
    resultado.push({ item, index, start, size });
    start += size;
  });
  return { total: start, items: resultado };
}
`,
  },
  tests: {
    "/ventana.test.ts": `import { ventanear } from "./ventana";

const filas = [10, 20, 30, 40, 50, 60, 70, 80].map((h, i) => ({ id: "f" + i, h }));
const resumen = (v: { items: { index: number; start: number; size: number }[] }) =>
  v.items.map((i) => [i.index, i.start, i.size]);

describe("ventanear (comportamiento)", () => {
  test("tamaños variables con overscan", () => {
    const v = ventanear(filas, (f) => f.h, { scrollTop: 95, alto: 100, overscan: 1 });
    expect(v.total).toBe(360);
    expect(resumen(v)).toEqual([[2, 30, 30], [3, 60, 40], [4, 100, 50], [5, 150, 60], [6, 210, 70]]);
    expect(v.items[0].item).toBe(filas[2]);
  });
  test("scrollTop se recorta al máximo", () => {
    const v = ventanear(filas, (f) => f.h, { scrollTop: 10000, alto: 100, overscan: 2 });
    expect(resumen(v)).toEqual([[4, 100, 50], [5, 150, 60], [6, 210, 70], [7, 280, 80]]);
    const w = ventanear(filas, (f) => f.h, { scrollTop: -50, alto: 25 });
    expect(resumen(w)).toEqual([[0, 0, 10], [1, 10, 20]]);
  });
  test("lista larga de tamaño fijo", () => {
    const muchas = Array.from({ length: 1000 }, (_, i) => i);
    const v = ventanear(muchas, () => 40, { scrollTop: 200000, alto: 400, overscan: 5 });
    expect(v.total).toBe(40000);
    expect(v.items.map((i) => i.index)).toEqual(Array.from({ length: 15 }, (_, k) => 985 + k));
    const w = ventanear(muchas, () => 40, { scrollTop: 0, alto: 400, overscan: 3 });
    expect(w.items.map((i) => i.index)).toEqual(Array.from({ length: 13 }, (_, k) => k));
  });
  test("los bordes: termina después / empieza antes", () => {
    const muchas = Array.from({ length: 100 }, (_, i) => i);
    expect(ventanear(muchas, () => 40, { scrollTop: 80, alto: 400 }).items.map((i) => i.index)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(ventanear(muchas, () => 40, { scrollTop: 100, alto: 400 }).items.map((i) => i.index)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  test("lista más corta que el contenedor y lista vacía", () => {
    expect(ventanear([1, 2, 3], () => 10, { scrollTop: 500, alto: 400 }).items.map((i) => i.index)).toEqual([0, 1, 2]);
    expect(ventanear([], () => 10, { scrollTop: 0, alto: 400, overscan: 2 })).toEqual({ total: 0, items: [] });
  });
  test("tamano recibe el elemento y su índice", () => {
    const vistos: string[] = [];
    ventanear(["a", "b"], (s, i) => (vistos.push(s + i), 10), { scrollTop: 0, alto: 100 });
    expect(vistos).toContain("a0");
    expect(vistos).toContain("b1");
  });
});

const con = (extra: string) => ({
  ...studentFiles(),
  "/main.ts":
    'import { ventanear } from "./ventana";\\n' +
    "const pedidos = [{ nombre: 'a', lineas: 3 }];\\n" +
    "const v = ventanear(pedidos, (p) => p.lineas, { scrollTop: 0, alto: 10 });\\n" +
    extra,
});

describe("ventanear (tipos)", () => {
  test("no usa any", () => {
    for (const texto of Object.values(studentFiles())) expect(texto).not.toMatch(/\\bany\\b/);
  });
  test("el item conserva su tipo", async () => {
    await expectNoTypeErrors(con("export const n: string = v.items[0].item.nombre;\\nexport const t: number = v.total;"));
  });
  test("asignar una propiedad de texto a un número da TS2322", async () => {
    await expectTypeError(con("export const n: number = v.items[0].item.nombre;"), 2322);
  });
  test("tamano recibe el tipo de los elementos: una propiedad inexistente da TS2339", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/main.ts":
          'import { ventanear } from "./ventana";\\n' +
          "ventanear([{ nombre: 'a' }], (p) => p.lineas, { scrollTop: 0, alto: 10 });",
      },
      2339,
    );
  });
  test("alto es obligatorio", async () => {
    await expectTypeError(
      { ...studentFiles(), "/main.ts": 'import { ventanear } from "./ventana";\\nventanear([1, 2], (n) => n, { scrollTop: 0 });' },
      2345,
    );
  });
});
`,
  },
  solution: {
    "/ventana.ts": `export type Opciones = { scrollTop: number; alto: number; overscan?: number };

export type ItemVirtual<T> = { item: T; index: number; start: number; size: number };

export function ventanear<T>(
  items: readonly T[],
  tamano: (item: T, index: number) => number,
  { scrollTop, alto, overscan = 0 }: Opciones,
): { total: number; items: ItemVirtual<T>[] } {
  const todos: ItemVirtual<T>[] = [];
  let total = 0;
  items.forEach((item, index) => {
    const size = tamano(item, index);
    todos.push({ item, index, start: total, size });
    total += size;
  });
  if (todos.length === 0) return { total: 0, items: [] };

  const top = Math.min(Math.max(scrollTop, 0), Math.max(0, total - alto));
  let primero = 0;
  while (primero < todos.length - 1 && todos[primero].start + todos[primero].size <= top) primero++;
  let ultimo = primero;
  while (ultimo + 1 < todos.length && todos[ultimo + 1].start < top + alto) ultimo++;

  const desde = Math.max(0, primero - overscan);
  const hasta = Math.min(todos.length - 1, ultimo + overscan);
  return { total, items: todos.slice(desde, hasta + 1) };
}
`,
  },
  hints: [
    "Calcula primero el inicio y el tamaño de todos los elementos; la ventana es una sub-lista contigua de esa.",
    "Con `<T>` en la función, TypeScript infiere T a partir de `items` y lo usa en `tamano` y en el resultado.",
    "Recorta `scrollTop` con `Math.min(Math.max(...))` antes de buscar el primer elemento visible.",
  ],
};

const listaVirtualReact: ExerciseDef = {
  id: "vz-lista-virtual-react",
  title: "Una lista virtualizada en React",
  language: "tsx",
  concepts: ["perf.virtualizacion"],
  instructions: `Convierte \`<ListaVirtual>\` en \`/lista.tsx\` en una lista virtualizada de elementos de **altura fija**. Props: \`items: string[]\`, \`alto\` (alto del contenedor en px), \`tamano\` (alto de cada fila en px), \`scrollTop\` y \`overscan\` (2 por defecto). Estructura exacta:

- Un \`<div>\` exterior con \`style={{ height: alto, overflow: "auto" }}\`.
- Dentro, un \`<ul>\` con \`style={{ height: items.length * tamano, position: "relative", margin: 0, padding: 0, listStyle: "none" }}\`.
- Una \`<li>\` por cada elemento **montado**, con \`key\` = índice, \`aria-setsize\` = número total de elementos, \`aria-posinset\` = posición (desde 1) y \`style={{ position: "absolute", top: 0, left: 0, width: "100%", height: tamano, transform: ... }}\`, donde \`transform\` vale \`"translateY(Npx)"\` con N = índice × \`tamano\`. El contenido es el texto del elemento.
- Se montan las filas visibles más \`overscan\` por cada lado. \`scrollTop\` se recorta a \`[0, max(0, items.length * tamano - alto)]\`.

Simplificación: aquí \`scrollTop\` es una prop; un componente real lo leería del evento \`scroll\` (y TanStack Virtual lo hace por ti). El runner no tiene diseño: se comprueba el marcado, no el rendimiento real.`,
  starter: {
    "/lista.tsx": `type Props = { items: string[]; alto: number; tamano: number; scrollTop: number; overscan?: number };

export function ListaVirtual({ items, alto, tamano }: Props) {
  // Ahora monta todas las filas
  return (
    <div style={{ height: alto, overflow: "auto" }}>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {items.map((texto, i) => (
          <li key={i} style={{ height: tamano }}>
            {texto}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/lista.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { ListaVirtual } from "./lista";

const items = Array.from({ length: 10000 }, (_, i) => "Pedido " + i);
const filas = (html: string) =>
  [...html.matchAll(/<li([^>]*)>([^<]*)<\\/li>/g)].map((m) => ({
    texto: m[2],
    pos: Number(/aria-posinset="(\\d+)"/.exec(m[1])?.[1]),
    size: Number(/aria-setsize="(\\d+)"/.exec(m[1])?.[1]),
    y: Number(/translateY\\((\\d+)px\\)/.exec(m[1])?.[1]),
  }));
const html = (p: { scrollTop: number; overscan?: number }) =>
  renderToStaticMarkup(<ListaVirtual items={items} alto={400} tamano={40} {...p} />);

describe("ListaVirtual", () => {
  test("al inicio monta 10 filas visibles más 2 de overscan", () => {
    const f = filas(html({ scrollTop: 0 }));
    expect(f).toHaveLength(12);
    expect(f[0].texto).toBe("Pedido 0");
    expect(f.at(-1)?.texto).toBe("Pedido 11");
  });
  test("a mitad de la lista monta solo la ventana", () => {
    const f = filas(html({ scrollTop: 200010, overscan: 5 }));
    expect(f).toHaveLength(21);
    expect(f[0].texto).toBe("Pedido 4995");
    expect(f.at(-1)?.texto).toBe("Pedido 5015");
  });
  test("scrollTop se recorta al máximo", () => {
    const f = filas(html({ scrollTop: 999999, overscan: 1 }));
    expect(f[0].texto).toBe("Pedido 9989");
    expect(f.at(-1)?.texto).toBe("Pedido 9999");
  });
  test("cada fila declara su posición y el tamaño del conjunto completo", () => {
    const f = filas(html({ scrollTop: 200000 }));
    for (const fila of f) {
      expect(fila.size).toBe(10000);
      expect(fila.texto).toBe("Pedido " + (fila.pos - 1));
      expect(fila.y).toBe((fila.pos - 1) * 40);
    }
  });
  test("el ul conserva la altura total para que el scroll mida lo mismo", () => {
    const h = html({ scrollTop: 0 });
    expect(h).toMatch(/height:400000px/);
    expect(h).toMatch(/^<div[^>]*height:400px/);
    expect((h.match(/<li/g) ?? []).length).toBeLessThan(20);
  });
  test("una lista corta se monta entera", () => {
    const h = renderToStaticMarkup(<ListaVirtual items={["a", "b", "c"]} alto={400} tamano={40} scrollTop={0} />);
    expect(filas(h).map((f) => f.texto)).toEqual(["a", "b", "c"]);
    expect(renderToStaticMarkup(<ListaVirtual items={[]} alto={400} tamano={40} scrollTop={0} />)).not.toMatch(/<li/);
  });
});
`,
  },
  solution: {
    "/lista.tsx": `type Props = { items: string[]; alto: number; tamano: number; scrollTop: number; overscan?: number };

export function ListaVirtual({ items, alto, tamano, scrollTop, overscan = 2 }: Props) {
  const total = items.length * tamano;
  const top = Math.min(Math.max(scrollTop, 0), Math.max(0, total - alto));
  const primero = Math.floor(top / tamano);
  const ultimo = Math.min(items.length - 1, Math.ceil((top + alto) / tamano) - 1);
  const desde = Math.max(0, primero - overscan);
  const hasta = Math.min(items.length - 1, ultimo + overscan);

  const montadas = [];
  for (let i = desde; i <= hasta; i++) {
    montadas.push(
      <li
        key={i}
        aria-setsize={items.length}
        aria-posinset={i + 1}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: tamano,
          transform: \`translateY(\${i * tamano}px)\`,
        }}
      >
        {items[i]}
      </li>,
    );
  }

  return (
    <div style={{ height: alto, overflow: "auto" }}>
      <ul style={{ height: total, position: "relative", margin: 0, padding: 0, listStyle: "none" }}>{montadas}</ul>
    </div>
  );
}
`,
  },
  hints: [
    "Es la misma cuenta que `ventana()` de la lección: primera fila visible con `floor`, última con `ceil`.",
    "Una lista vacía no debe romperse: `hasta` será menor que `desde` y el bucle no itera.",
    "`aria-posinset` empieza en 1, el índice en 0.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [informeBundle, podarExports, ventanaTs, listaVirtualReact];
