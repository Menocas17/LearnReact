import type { ExerciseDef } from "@/content/types";

/** A: modelado en TS (tipos borrados). La «vista» de una tabla: filtrar -> ordenar -> paginar. */
const vista: ExerciseDef = {
  id: "tablas-calcular-vista",
  title: "La vista de la tabla: filtrar, ordenar y paginar",
  language: "ts",
  concepts: ["perf.tablas"],
  instructions:
    "En DevBoard, tres pantallas calculan «lo que se ve» de su tabla cada una a su manera, y una de ellas pagina ANTES de filtrar. Implementa en /vista.ts la función pura `calcularVista(filas, opciones)` que modela lo que hace una tabla headless en el cliente (simplificación propia: no usa TanStack Table). Las `opciones` son `{ filtro, columnasFiltro, orden, pagina, tamano }`. Pasos, en este orden: (1) FILTRAR: si `filtro` (sin espacios en los extremos) no está vacío, conserva las filas en las que alguna de las `columnasFiltro` contiene el texto, sin distinguir mayúsculas (`String(valor)`); con filtro vacío se conservan todas. (2) ORDENAR: si `orden` no es `null`, ordena por `orden.clave` (números como números; el resto, como texto con `localeCompare(…, \"es\")`); `desc: true` invierte el sentido; el orden es estable (los empates conservan su orden relativo, también en descendente). (3) PAGINAR: `pagina` empieza en 0; `paginas = ceil(total / tamano)`, donde `total` es el número de filas tras filtrar; si `pagina` queda fuera de rango se ajusta al rango [0, max(paginas - 1, 0)] y se devuelve la página ya ajustada. Devuelve `{ filas, total, paginas, pagina }`. No mutes el array de entrada. Si `tamano` no es un entero >= 1, lanza un `RangeError`.",
  starter: {
    "/vista.ts": `export type Orden = { clave: string; desc: boolean } | null;

export type Opciones<T> = {
  filtro: string;
  columnasFiltro: readonly (keyof T & string)[];
  orden: Orden;
  pagina: number;
  tamano: number;
};

export type Vista<T> = { filas: T[]; total: number; paginas: number; pagina: number };

// Versión del ticket: pagina primero y filtra/ordena solo lo que cabe en la página.
export function calcularVista<T extends Record<string, unknown>>(filas: readonly T[], o: Opciones<T>): Vista<T> {
  const pagina = filas.slice(o.pagina * o.tamano, (o.pagina + 1) * o.tamano);
  const q = o.filtro.toLowerCase();
  const filtradas = pagina.filter((f) => o.columnasFiltro.some((c) => String(f[c]).toLowerCase().includes(q)));
  return { filas: filtradas, total: filtradas.length, paginas: 1, pagina: o.pagina };
}
`,
  },
  tests: {
    "/vista.test.ts": `import { calcularVista } from "./vista";

type Persona = { nombre: string; rol: string; edad: number };
const personas: Persona[] = [
  { nombre: "Dani", rol: "dev", edad: 19 },
  { nombre: "Ana", rol: "dev", edad: 30 },
  { nombre: "Eva", rol: "dev", edad: 33 },
  { nombre: "Carla", rol: "qa", edad: 41 },
  { nombre: "beto", rol: "dev", edad: 25 },
  { nombre: "Fer", rol: "dev", edad: 30 },
];
const base = { filtro: "", columnasFiltro: ["nombre", "rol"] as ("nombre" | "rol")[], orden: null, pagina: 0, tamano: 4 };
const nombres = (v: { filas: Persona[] }) => v.filas.map((p) => p.nombre).join(",");

test("sin filtro ni orden: pagina en el orden original", () => {
  const v = calcularVista(personas, base);
  expect(nombres(v)).toBe("Dani,Ana,Eva,Carla");
  expect(v.total).toBe(6);
  expect(v.paginas).toBe(2);
  expect(v.pagina).toBe(0);
  expect(nombres(calcularVista(personas, { ...base, pagina: 1 }))).toBe("beto,Fer");
});

test("filtra sobre TODAS las filas y antes de paginar", () => {
  const v = calcularVista(personas, { ...base, filtro: "dev", tamano: 2, pagina: 1 });
  expect(v.total).toBe(5);
  expect(v.paginas).toBe(3);
  expect(nombres(v)).toBe("Eva,beto");
});

test("el filtro no distingue mayúsculas, ignora espacios en los extremos y busca en las columnas indicadas", () => {
  expect(nombres(calcularVista(personas, { ...base, filtro: "  CARLA " }))).toBe("Carla");
  expect(calcularVista(personas, { ...base, filtro: "30" }).total).toBe(0);
  expect(calcularVista(personas, { ...base, filtro: "30", columnasFiltro: ["nombre"] }).total).toBe(0);
});

test("ordena antes de paginar (numérico, ascendente y descendente)", () => {
  const asc = calcularVista(personas, { ...base, orden: { clave: "edad", desc: false }, tamano: 3 });
  expect(nombres(asc)).toBe("Dani,beto,Ana");
  const desc = calcularVista(personas, { ...base, orden: { clave: "edad", desc: true }, tamano: 3 });
  expect(nombres(desc)).toBe("Carla,Eva,Ana");
});

test("el orden es estable también en descendente (empates en su orden original)", () => {
  const asc = calcularVista(personas, { ...base, orden: { clave: "edad", desc: false }, tamano: 6 });
  expect(nombres(asc)).toBe("Dani,beto,Ana,Fer,Eva,Carla");
  const desc = calcularVista(personas, { ...base, orden: { clave: "edad", desc: true }, tamano: 6 });
  expect(nombres(desc)).toBe("Carla,Eva,Ana,Fer,beto,Dani");
});

test("los números se comparan como números, no como texto", () => {
  const datos = [{ n: "a", edad: 100 }, { n: "b", edad: 9 }, { n: "c", edad: 20 }];
  const v = calcularVista(datos, { filtro: "", columnasFiltro: ["n"], orden: { clave: "edad", desc: false }, pagina: 0, tamano: 3 });
  expect(v.filas.map((f) => f.n).join(",")).toBe("b,c,a");
});

test("texto con localeCompare en español, mayúsculas incluidas", () => {
  const v = calcularVista(personas, { ...base, orden: { clave: "nombre", desc: false }, tamano: 6 });
  expect(nombres(v)).toBe("Ana,beto,Carla,Dani,Eva,Fer");
});

test("filtrar, ordenar y paginar a la vez", () => {
  const v = calcularVista(personas, { ...base, filtro: "dev", orden: { clave: "edad", desc: true }, tamano: 2, pagina: 1 });
  expect(nombres(v)).toBe("Fer,beto");
  expect(v.total).toBe(5);
  expect(v.paginas).toBe(3);
});

test("una página fuera de rango se ajusta y se devuelve ajustada", () => {
  const alta = calcularVista(personas, { ...base, pagina: 99 });
  expect(alta.pagina).toBe(1);
  expect(nombres(alta)).toBe("beto,Fer");
  expect(calcularVista(personas, { ...base, pagina: -3 }).pagina).toBe(0);
});

test("sin resultados: 0 páginas, página 0 y filas vacías", () => {
  const v = calcularVista(personas, { ...base, filtro: "zzz", pagina: 4 });
  expect(v).toEqual({ filas: [], total: 0, paginas: 0, pagina: 0 });
});

test("no muta la entrada", () => {
  const copia = JSON.stringify(personas);
  calcularVista(personas, { ...base, filtro: "dev", orden: { clave: "edad", desc: true } });
  expect(JSON.stringify(personas)).toBe(copia);
});

test("tamano inválido lanza RangeError", () => {
  expect(() => calcularVista(personas, { ...base, tamano: 0 })).toThrow(RangeError);
  expect(() => calcularVista(personas, { ...base, tamano: 2.5 })).toThrow(RangeError);
});
`,
  },
  solution: {
    "/vista.ts": `export type Orden = { clave: string; desc: boolean } | null;

export type Opciones<T> = {
  filtro: string;
  columnasFiltro: readonly (keyof T & string)[];
  orden: Orden;
  pagina: number;
  tamano: number;
};

export type Vista<T> = { filas: T[]; total: number; paginas: number; pagina: number };

function comparar(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "es");
}

export function calcularVista<T extends Record<string, unknown>>(filas: readonly T[], o: Opciones<T>): Vista<T> {
  if (!Number.isInteger(o.tamano) || o.tamano < 1) throw new RangeError("tamano debe ser un entero >= 1");

  // 1. filtrar (todas las filas)
  const q = o.filtro.trim().toLowerCase();
  const filtradas = q === "" ? [...filas] : filas.filter((f) => o.columnasFiltro.some((c) => String(f[c]).toLowerCase().includes(q)));

  // 2. ordenar (sort es estable; se ordena una copia)
  const { orden } = o;
  const ordenadas = orden
    ? [...filtradas].sort((a, b) => (orden.desc ? -1 : 1) * comparar(a[orden.clave], b[orden.clave]))
    : filtradas;

  // 3. paginar (al final)
  const total = ordenadas.length;
  const paginas = Math.ceil(total / o.tamano);
  const pagina = Math.min(Math.max(o.pagina, 0), Math.max(paginas - 1, 0));
  return { filas: ordenadas.slice(pagina * o.tamano, (pagina + 1) * o.tamano), total, paginas, pagina };
}
`,
  },
  hints: [
    "El orden de las etapas importa: lo que cuenta como «total» y como «número de páginas» sale de lo que queda tras filtrar.",
    "[...filas].sort(...) ordena una copia; multiplicar la comparación por -1 invierte el sentido sin romper la estabilidad.",
    "Math.min(Math.max(pagina, 0), Math.max(paginas - 1, 0)) ajusta la página al rango válido.",
  ],
};

/** B: comprobación de tipos. Columnas tipadas contra los datos. */
const columnas: ExerciseDef = {
  id: "tablas-columnas-tipadas",
  title: "Columnas que no se pueden equivocar de propiedad",
  language: "ts",
  concepts: ["perf.tablas"],
  instructions:
    "En las tres tablas de DevBoard cada columna se define con `{ clave: \"titulo\", ... }` y un typo en la clave solo se descubre en producción, cuando la celda sale vacía. Escribe en /columnas.ts el tipo genérico `Columna<T>` para que, dado `type Tarea = { id: number; titulo: string; prioridad: number; hecha: boolean }`: (1) `clave` solo admita nombres de propiedades de `T` (`\"nombre\"` debe dar el error TS2322); (2) `titulo` sea un `string`; (3) `formato`, opcional, reciba el valor de ESA propiedad con su tipo exacto y devuelva `string` (en `{ clave: \"prioridad\", formato: (v) => v.toFixed(0) }` el parámetro `v` es `number`; usar `toFixed` en una columna `titulo` es un error de tipos). El tipo debe ser una unión discriminada por `clave` (un tipo mapeado indexado por `keyof T`); no valen `any` ni las sobrecargas. Simplificación: es un tipo propio, TanStack Table ofrece lo suyo (`createColumnHelper`) pero no está en el sandbox.",
  starter: {
    "/columnas.ts": `// Una columna describe cómo mostrar UNA propiedad de T.
export type Columna<T> = {
  clave: string;
  titulo: string;
  formato?: (valor: unknown) => string;
};
`,
  },
  tests: {
    "/columnas.test.ts": `const tarea = [
  "export type Tarea = { id: number; titulo: string; prioridad: number; hecha: boolean };",
  "import type { Columna } from './columnas';",
].join("\\n");
const con = (cuerpo: string) => ({ ...studentFiles(), "/uso.ts": tarea + "\\n" + cuerpo });

test("las columnas correctas compilan y formato recibe el tipo de su propiedad", async () => {
  await expectNoTypeErrors(
    con(
      [
        "export const cols: Columna<Tarea>[] = [",
        "  { clave: 'titulo', titulo: 'Título', formato: (v) => v.toUpperCase() },",
        "  { clave: 'prioridad', titulo: 'Prioridad', formato: (v) => v.toFixed(0) },",
        "  { clave: 'hecha', titulo: 'Hecha', formato: (v) => (v ? 'Sí' : 'No') },",
        "  { clave: 'id', titulo: 'Id' },",
        "];",
      ].join("\\n"),
    ),
  );
});

test("una clave que no existe en Tarea es un error TS2322", async () => {
  await expectTypeError(con("export const c: Columna<Tarea> = { clave: 'nombre', titulo: 'Nombre' };"), 2322);
});

test("formato recibe el tipo de SU propiedad: toFixed en una columna de texto no compila", async () => {
  const d = await diagnostics(con("export const c: Columna<Tarea> = { clave: 'titulo', titulo: 'T', formato: (v) => v.toFixed(0) };"));
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
});

test("un formato de otro tipo se rechaza (TS2322)", async () => {
  await expectTypeError(
    con("export const c: Columna<Tarea> = { clave: 'titulo', titulo: 'T', formato: (v: number) => String(v) };"),
    2322,
  );
});

test("formato debe devolver string", async () => {
  await expectTypeError(
    con("export const c: Columna<Tarea> = { clave: 'prioridad', titulo: 'P', formato: (v) => v * 2 };"),
    2322,
  );
});

test("titulo debe ser string", async () => {
  await expectTypeError(con("export const c: Columna<Tarea> = { clave: 'id', titulo: 3 };"), 2322);
});

test("es genérico: sirve para otro tipo de datos", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/otro.ts": [
      "import type { Columna } from './columnas';",
      "type Miembro = { nombre: string; activo: boolean };",
      "export const c: Columna<Miembro>[] = [{ clave: 'nombre', titulo: 'Nombre' }, { clave: 'activo', titulo: 'Activo', formato: (v) => String(v) }];",
    ].join("\\n"),
  });
  await expectTypeError(
    {
      ...studentFiles(),
      "/otro.ts": [
        "import type { Columna } from './columnas';",
        "type Miembro = { nombre: string; activo: boolean };",
        "export const c: Columna<Miembro> = { clave: 'titulo', titulo: 'x' };",
      ].join("\\n"),
    },
    2322,
  );
});

test("sin any (ni explícito ni implícito)", async () => {
  const src = studentFiles()["/columnas.ts"].replace(/\\/\\/.*$/gm, "");
  expect(src).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles(), { noImplicitAny: true });
});
`,
  },
  solution: {
    "/columnas.ts": `// Una columna describe cómo mostrar UNA propiedad de T.
export type Columna<T> = {
  [K in keyof T & string]: {
    clave: K;
    titulo: string;
    formato?: (valor: T[K]) => string;
  };
}[keyof T & string];
`,
  },
  hints: [
    "Un tipo mapeado { [K in keyof T & string]: ... } crea una variante por propiedad; indexarlo con [keyof T & string] las junta en una unión.",
    "Dentro de cada variante, clave: K y formato?: (valor: T[K]) => string.",
  ],
};

/** A: modelado en TS (tipos borrados). Trocear trabajo para ceder al navegador. */
const lotes: ExerciseDef = {
  id: "resp-procesar-por-lotes",
  title: "Trocear una tarea larga",
  language: "ts",
  concepts: ["perf.responsividad"],
  instructions:
    "El botón «Recalcular informe» de DevBoard procesa 20 000 tareas en un solo bucle y bloquea el hilo principal (una tarea larga: más de 50 ms según web.dev). Implementa en /lotes.ts `procesarPorLotes(items, procesar, { presupuestoMs, ahora, ceder })`, una función `async` que devuelva el array con `procesar(item, indice)` de cada elemento, EN ORDEN, cediendo el hilo entre lotes. Reglas: (1) un lote empieza al principio o justo después de ceder; (2) tras procesar cada elemento, si QUEDAN más elementos y `ahora() - inicioDelLote >= presupuestoMs`, haz `await ceder()` y empieza un lote nuevo (`inicioDelLote = ahora()`); (3) nunca cedas tras el último elemento ni con una lista vacía; (4) cada lote procesa al menos un elemento (con `presupuestoMs: 0` se cede entre cada elemento, pero siempre se avanza); (5) si `procesar` lanza un error, la promesa se rechaza con ese error. `ahora` y `ceder` se inyectan para que sea determinista (en la app serían `performance.now` y algo como `() => new Promise(r => setTimeout(r))`). Simplificación: no hay cancelación ni prioridades.",
  starter: {
    "/lotes.ts": `export type OpcionesLotes = {
  presupuestoMs: number;
  ahora: () => number;
  ceder: () => Promise<void>;
};

export async function procesarPorLotes<T, R>(
  items: readonly T[],
  procesar: (item: T, indice: number) => R,
  _opciones: OpcionesLotes,
): Promise<R[]> {
  // Versión del ticket: todo de golpe.
  return items.map((item, i) => procesar(item, i));
}
`,
  },
  tests: {
    "/lotes.test.ts": `import { procesarPorLotes } from "./lotes";

function entorno(coste = 10) {
  let t = 0;
  const log: string[] = [];
  return {
    log,
    ahora: () => t,
    ceder: async () => {
      log.push("ceder");
      await new Promise((r) => setTimeout(r, 0));
    },
    procesar: (x: number) => {
      t += coste;
      log.push("p" + x);
      return x * 2;
    },
  };
}

test("devuelve los resultados en orden y cede entre lotes de ~presupuesto", async () => {
  const e = entorno();
  const out = await procesarPorLotes([1, 2, 3, 4, 5, 6, 7], e.procesar, { presupuestoMs: 25, ahora: e.ahora, ceder: e.ceder });
  expect(out).toEqual([2, 4, 6, 8, 10, 12, 14]);
  expect(e.log.join(" ")).toBe("p1 p2 p3 ceder p4 p5 p6 ceder p7");
});

test("espera a que ceder termine antes de seguir", async () => {
  const e = entorno();
  let liberar: () => void = () => {};
  const ceder = () => {
    e.log.push("ceder");
    return new Promise<void>((r) => {
      liberar = r;
    });
  };
  const promesa = procesarPorLotes([1, 2, 3], e.procesar, { presupuestoMs: 10, ahora: e.ahora, ceder });
  await new Promise((r) => setTimeout(r, 5));
  expect(e.log.join(" ")).toBe("p1 ceder");
  liberar();
  await new Promise((r) => setTimeout(r, 5));
  expect(e.log.join(" ")).toBe("p1 ceder p2 ceder");
  liberar();
  expect(await promesa).toEqual([2, 4, 6]);
});

test("el reloj se reinicia tras ceder (el tiempo cedido no cuenta)", async () => {
  let t = 0;
  const log: string[] = [];
  const ceder = async () => {
    log.push("ceder");
    t += 1000;
  };
  const procesar = (x: number) => {
    t += 10;
    return x;
  };
  await procesarPorLotes([1, 2, 3, 4], procesar, { presupuestoMs: 15, ahora: () => t, ceder });
  expect(log.length).toBe(1);
});

test("presupuesto 0: cede entre cada elemento pero siempre avanza", async () => {
  const e = entorno();
  const out = await procesarPorLotes([1, 2, 3, 4], e.procesar, { presupuestoMs: 0, ahora: e.ahora, ceder: e.ceder });
  expect(out).toEqual([2, 4, 6, 8]);
  expect(e.log.join(" ")).toBe("p1 ceder p2 ceder p3 ceder p4");
});

test("no cede si cabe en un lote, ni con lista vacía, ni tras el último", async () => {
  const e = entorno();
  expect(await procesarPorLotes([], e.procesar, { presupuestoMs: 0, ahora: e.ahora, ceder: e.ceder })).toEqual([]);
  await procesarPorLotes([1, 2], e.procesar, { presupuestoMs: 1000, ahora: e.ahora, ceder: e.ceder });
  await procesarPorLotes([5], e.procesar, { presupuestoMs: 0, ahora: e.ahora, ceder: e.ceder });
  expect(e.log.join(" ")).toBe("p1 p2 p5");
});

test("procesar recibe el índice y los errores rechazan la promesa", async () => {
  const e = entorno();
  const indices: number[] = [];
  await procesarPorLotes(["a", "b", "c"], (_x, i) => indices.push(i), { presupuestoMs: 1000, ahora: e.ahora, ceder: e.ceder });
  expect(indices).toEqual([0, 1, 2]);
  await expect(
    procesarPorLotes([1, 2, 3], (x) => {
      if (x === 2) throw new Error("fallo en 2");
      return x;
    }, { presupuestoMs: 1000, ahora: e.ahora, ceder: e.ceder }),
  ).rejects.toThrow("fallo en 2");
});
`,
  },
  solution: {
    "/lotes.ts": `export type OpcionesLotes = {
  presupuestoMs: number;
  ahora: () => number;
  ceder: () => Promise<void>;
};

export async function procesarPorLotes<T, R>(
  items: readonly T[],
  procesar: (item: T, indice: number) => R,
  { presupuestoMs, ahora, ceder }: OpcionesLotes,
): Promise<R[]> {
  const resultados: R[] = [];
  let inicioDelLote = ahora();
  for (let i = 0; i < items.length; i++) {
    resultados.push(procesar(items[i] as T, i));
    const quedan = i < items.length - 1;
    if (quedan && ahora() - inicioDelLote >= presupuestoMs) {
      await ceder();
      inicioDelLote = ahora();
    }
  }
  return resultados;
}
`,
  },
  hints: [
    "Procesa primero el elemento y comprueba el presupuesto después: así cada lote avanza al menos uno.",
    "Mide el tiempo desde el inicio del lote, no desde el inicio de todo, y reinicia el cronómetro tras ceder.",
  ],
};

/** C: React. useDeferredValue + memo para que teclear no espere a la lista. */
const buscador: ExerciseDef = {
  id: "resp-buscador-diferido",
  title: "Un buscador que no se atasca al teclear",
  language: "tsx",
  concepts: ["perf.responsividad"],
  instructions:
    "El buscador de tareas de DevBoard filtra una lista enorme en cada pulsación y el campo va a trompicones (INP alto). En /buscador.tsx, `Buscador` guarda la consulta en un estado y le pasa esa MISMA consulta a `Lista`. Arréglalo con las dos piezas que pide la documentación de React: (1) `Lista` debe recibir una versión DIFERIDA de la consulta (`useDeferredValue`), de modo que la actualización del campo sea la urgente y la lista se re-renderice después, en segundo plano; (2) `Lista` debe estar envuelta en `memo`, porque sin ello el render urgente (con el valor diferido aún viejo) volvería a renderizarla igualmente y no ganarías nada. (3) Indica que el contenido está desactualizado, como hace la documentación: envuelve `Lista` en un `<div className=\"resultados\">` con `aria-busy` igual a `true` mientras la consulta del campo y la diferida sean distintas y `false` cuando coinciden. La lista sigue mostrando las tareas cuyo `titulo` contiene la consulta sin distinguir mayúsculas. No cambies cómo `Lista` llama a `alRenderizar`: es el observador que usan los tests para saber cuándo se renderiza (simplificación del ejercicio; el runner no mide rendimiento real, solo comprueba el orden y el número de renders).",
  starter: {
    "/buscador.tsx": `import { useState } from "react";

type Tarea = { id: number; titulo: string };

function Lista({ consulta, tareas, alRenderizar }: { consulta: string; tareas: Tarea[]; alRenderizar: (consulta: string) => void }) {
  alRenderizar(consulta); // observador para los tests
  const q = consulta.toLowerCase();
  return (
    <ul>
      {tareas
        .filter((t) => t.titulo.toLowerCase().includes(q))
        .map((t) => (
          <li key={t.id}>{t.titulo}</li>
        ))}
    </ul>
  );
}

export function Buscador({ tareas, alRenderizarLista }: { tareas: Tarea[]; alRenderizarLista: (consulta: string) => void }) {
  const [consulta, setConsulta] = useState("");
  return (
    <div>
      <input value={consulta} onChange={(e) => setConsulta(e.target.value)} />
      <div className="resultados">
        <Lista consulta={consulta} tareas={tareas} alRenderizar={alRenderizarLista} />
      </div>
    </div>
  );
}
`,
  },
  tests: {
    "/buscador.test.tsx": `import { render } from "learnreact/dom";
import { Buscador } from "./buscador";

const tareas = [
  { id: 1, titulo: "Migrar tabla de tareas" },
  { id: 2, titulo: "Revisar PR" },
  { id: 3, titulo: "Tabla de miembros" },
];

function montar() {
  const eventos: { consulta: string; ocupado: string | null }[] = [];
  const alRenderizarLista = (consulta: string) => {
    const caja = document.querySelector(".resultados");
    eventos.push({ consulta, ocupado: caja ? caja.getAttribute("aria-busy") : "(sin montar)" });
  };
  return { eventos, alRenderizarLista };
}

test("filtra por título sin distinguir mayúsculas", async () => {
  const m = montar();
  const view = await render(<Buscador tareas={tareas} alRenderizarLista={m.alRenderizarLista} />);
  expect(view.queryAll("li").length).toBe(3);
  await view.type("input", "TABLA");
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Migrar tabla de tareas", "Tabla de miembros"]);
  await view.unmount();
});

test("la lista se renderiza en segundo plano: cuando lo hace, el DOM ya está marcado como desactualizado", async () => {
  const m = montar();
  const view = await render(<Buscador tareas={tareas} alRenderizarLista={m.alRenderizarLista} />);
  m.eventos.length = 0;
  await view.type("input", "ta");
  const ultimo = m.eventos[m.eventos.length - 1];
  expect(ultimo.consulta).toBe("ta");
  expect(ultimo.ocupado).toBe("true");
  await view.unmount();
});

test("al terminar, el contenido ya no está marcado como desactualizado", async () => {
  const m = montar();
  const view = await render(<Buscador tareas={tareas} alRenderizarLista={m.alRenderizarLista} />);
  await view.type("input", "ta");
  expect(view.query(".resultados")?.getAttribute("aria-busy")).toBe("false");
  await view.unmount();
});

test("la lista se renderiza una sola vez por pulsación (memo)", async () => {
  const m = montar();
  const view = await render(<Buscador tareas={tareas} alRenderizarLista={m.alRenderizarLista} />);
  m.eventos.length = 0;
  await view.type("input", "t");
  expect(m.eventos.length).toBe(1);
  await view.type("input", "ta");
  expect(m.eventos.length).toBe(2);
  await view.unmount();
});
`,
  },
  solution: {
    "/buscador.tsx": `import { memo, useDeferredValue, useState } from "react";

type Tarea = { id: number; titulo: string };

const Lista = memo(function Lista({
  consulta,
  tareas,
  alRenderizar,
}: {
  consulta: string;
  tareas: Tarea[];
  alRenderizar: (consulta: string) => void;
}) {
  alRenderizar(consulta); // observador para los tests
  const q = consulta.toLowerCase();
  return (
    <ul>
      {tareas
        .filter((t) => t.titulo.toLowerCase().includes(q))
        .map((t) => (
          <li key={t.id}>{t.titulo}</li>
        ))}
    </ul>
  );
});

export function Buscador({ tareas, alRenderizarLista }: { tareas: Tarea[]; alRenderizarLista: (consulta: string) => void }) {
  const [consulta, setConsulta] = useState("");
  const diferida = useDeferredValue(consulta);
  return (
    <div>
      <input value={consulta} onChange={(e) => setConsulta(e.target.value)} />
      <div className="resultados" aria-busy={consulta !== diferida}>
        <Lista consulta={diferida} tareas={tareas} alRenderizar={alRenderizarLista} />
      </div>
    </div>
  );
}
`,
  },
  hints: [
    "const diferida = useDeferredValue(consulta); y se la pasas a Lista, no la consulta.",
    "Envuelve la función Lista en memo(...): sus props (diferida, tareas, alRenderizar) no cambian durante el render urgente.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [vista, columnas, lotes, buscador];
