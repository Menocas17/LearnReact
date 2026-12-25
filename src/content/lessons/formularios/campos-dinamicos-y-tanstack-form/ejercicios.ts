import type { ExerciseDef } from "@/content/types";

const listaDeFilas: ExerciseDef = {
  id: "forms-lista-de-filas-con-key",
  title: "Una lista de filas con identidad estable",
  language: "ts",
  concepts: ["forms.dinamicos"],
  instructions:
    "Modela lo que hace `useFieldArray` con las filas, como código propio (simplificación: no es la librería). Implementa `crearLista(valores, nuevaKey)`, que devuelve una lista INMUTABLE con `filas` (un array de `{ key, value }`), `valores()` (los valores sin las keys, en un array nuevo en cada llamada) y las operaciones `append(v)`, `prepend(v)`, `remove(i)`, `swap(a, b)` y `move(desde, hasta)`. Reglas: (1) `nuevaKey` se llama una vez por cada fila nueva, en orden: primero las iniciales y después cada `append`/`prepend`. (2) Las filas que ya existían conservan SU key cuando otra fila se elimina, se mueve o se intercambia: la key viaja con la fila, no con la posición. (3) Cada operación devuelve una lista nueva y no modifica la original. (4) `move(desde, hasta)` saca la fila de `desde` y la inserta de modo que quede en el índice `hasta` del resultado. (5) Un índice que no sea un entero dentro del rango lanza un `RangeError`.",
  starter: {
    "/lista.ts": `export type Fila<T> = { key: string; value: T };

export type Lista<T> = {
  filas: readonly Fila<T>[];
  valores(): T[];
  append(value: T): Lista<T>;
  prepend(value: T): Lista<T>;
  remove(index: number): Lista<T>;
  swap(a: number, b: number): Lista<T>;
  move(from: number, to: number): Lista<T>;
};

// Esta versión usa la POSICIÓN como identidad: arréglala.
export function crearLista<T>(valores: readonly T[], nuevaKey: () => string): Lista<T> {
  const desdeValores = (vs: readonly T[]): Lista<T> => ({
    filas: vs.map((value, i) => ({ key: String(i), value })),
    valores: () => [...vs],
    append: (v) => desdeValores([...vs, v]),
    prepend: (v) => desdeValores([v, ...vs]),
    remove: (i) => desdeValores(vs.filter((_, j) => j !== i)),
    swap: (a, b) => {
      const c = [...vs];
      [c[a], c[b]] = [c[b], c[a]];
      return desdeValores(c);
    },
    move: (from, to) => {
      const c = [...vs];
      const [x] = c.splice(from, 1);
      c.splice(to, 0, x);
      return desdeValores(c);
    },
  });
  void nuevaKey;
  return desdeValores(valores);
}
`,
  },
  tests: {
    "/lista.test.ts": `import { crearLista } from "./lista";

function contador() {
  let n = 0;
  return () => "k" + n++;
}
const keys = (l: { filas: readonly { key: string }[] }) => l.filas.map((f) => f.key).join(",");
const vals = (l: { valores(): string[] }) => l.valores().join(",");

describe("crearLista", () => {
  test("asigna una key a cada fila inicial, en orden", () => {
    const l = crearLista(["a", "b", "c"], contador());
    expect(keys(l)).toBe("k0,k1,k2");
    expect(vals(l)).toBe("a,b,c");
  });

  test("remove conserva las keys de las demás filas y append no reutiliza keys", () => {
    const l = crearLista(["a", "b", "c"], contador()).remove(0);
    expect(keys(l)).toBe("k1,k2");
    expect(keys(l.append("d"))).toBe("k1,k2,k3");
    const otra = crearLista(["a", "b", "c"], contador()).remove(0);
    expect(keys(otra.prepend("z"))).toBe("k3,k1,k2");
  });

  test("swap y move mueven la fila con su key", () => {
    const l = crearLista(["a", "b", "c"], contador());
    const s = l.swap(0, 2);
    expect(vals(s)).toBe("c,b,a");
    expect(keys(s)).toBe("k2,k1,k0");
    const m = l.move(0, 2);
    expect(vals(m)).toBe("b,c,a");
    expect(keys(m)).toBe("k1,k2,k0");
    expect(vals(l.move(2, 0))).toBe("c,a,b");
  });

  test("es inmutable: la lista original no cambia", () => {
    const original = crearLista(["a", "b", "c"], contador());
    const antes = keys(original);
    original.remove(1);
    original.append("x");
    original.swap(0, 1);
    original.move(0, 2);
    expect(keys(original)).toBe(antes);
    expect(vals(original)).toBe("a,b,c");
    expect(original.remove(1)).not.toBe(original);
  });

  test("valores() devuelve un array nuevo sin las keys", () => {
    const l = crearLista([{ n: 1 }, { n: 2 }], contador());
    const v = l.valores();
    expect(v).toEqual([{ n: 1 }, { n: 2 }]);
    v.pop();
    expect(l.valores()).toHaveLength(2);
  });

  test("un índice inválido lanza RangeError", () => {
    const l = crearLista(["a", "b"], contador());
    expect(() => l.remove(2)).toThrow(RangeError);
    expect(() => l.remove(-1)).toThrow(RangeError);
    expect(() => l.remove(0.5)).toThrow(RangeError);
    expect(() => l.swap(0, 5)).toThrow(RangeError);
    expect(() => l.move(3, 0)).toThrow(RangeError);
  });
});
`,
  },
  solution: {
    "/lista.ts": `export type Fila<T> = { key: string; value: T };

export type Lista<T> = {
  filas: readonly Fila<T>[];
  valores(): T[];
  append(value: T): Lista<T>;
  prepend(value: T): Lista<T>;
  remove(index: number): Lista<T>;
  swap(a: number, b: number): Lista<T>;
  move(from: number, to: number): Lista<T>;
};

export function crearLista<T>(valores: readonly T[], nuevaKey: () => string): Lista<T> {
  return desde(
    valores.map((value) => ({ key: nuevaKey(), value })),
    nuevaKey,
  );
}

function desde<T>(filas: readonly Fila<T>[], nuevaKey: () => string): Lista<T> {
  const comprobar = (i: number) => {
    if (!Number.isInteger(i) || i < 0 || i >= filas.length) throw new RangeError("Índice fuera de rango: " + i);
  };
  return {
    filas,
    valores: () => filas.map((f) => f.value),
    append: (value) => desde([...filas, { key: nuevaKey(), value }], nuevaKey),
    prepend: (value) => desde([{ key: nuevaKey(), value }, ...filas], nuevaKey),
    remove(i) {
      comprobar(i);
      return desde(
        filas.filter((_, j) => j !== i),
        nuevaKey,
      );
    },
    swap(a, b) {
      comprobar(a);
      comprobar(b);
      const c = [...filas];
      [c[a], c[b]] = [c[b], c[a]];
      return desde(c, nuevaKey);
    },
    move(from, to) {
      comprobar(from);
      comprobar(to);
      const c = [...filas];
      const [fila] = c.splice(from, 1);
      c.splice(to, 0, fila);
      return desde(c, nuevaKey);
    },
  };
}
`,
  },
  hints: [
    "La key se genera UNA vez, al crear la fila; después viaja con ella.",
    "Guarda `filas` (con keys) y deriva `valores()` de ellas, en lugar de reconstruir las keys desde cero.",
    "`move`: `splice(desde, 1)` saca la fila y `splice(hasta, 0, fila)` la inserta.",
  ],
};

const keyEnLasFilas: ExerciseDef = {
  id: "forms-key-estable-en-filas",
  title: "La nota que cambia de fila",
  language: "tsx",
  concepts: ["forms.dinamicos"],
  instructions:
    "Es el bug del ticket: en la lista de líneas, cada fila tiene un botón «Añadir nota» que muestra un campo de texto (estado local de la fila). Al quitar una línea, la nota «salta» a otra fila. Arregla `Lineas` para que cada fila conserve su estado al quitar otras filas. No cambies `FilaLinea`.",
  starter: {
    "/lineas.tsx": `import { useState } from "react";

export type Linea = { id: string; concepto: string };

function FilaLinea({ linea, onQuitar }: { linea: Linea; onQuitar: () => void }) {
  const [conNota, setConNota] = useState(false);
  return (
    <li>
      <span>{linea.concepto}</span>
      <button type="button" onClick={() => setConNota(!conNota)}>
        {conNota ? "Ocultar nota" : "Añadir nota"}
      </button>
      {conNota && <input aria-label="Nota" />}
      <button type="button" onClick={onQuitar}>
        Quitar
      </button>
    </li>
  );
}

export function Lineas({ inicial }: { inicial: Linea[] }) {
  const [lineas, setLineas] = useState(inicial);
  return (
    <ul>
      {lineas.map((linea, i) => (
        <FilaLinea key={i} linea={linea} onQuitar={() => setLineas(lineas.filter((l) => l.id !== linea.id))} />
      ))}
    </ul>
  );
}
`,
  },
  tests: {
    "/lineas.test.tsx": `import { render } from "learnreact/dom";
import { Lineas } from "./lineas";

const inicial = [
  { id: "l1", concepto: "Cemento" },
  { id: "l2", concepto: "Arena" },
  { id: "l3", concepto: "Grava" },
];
const filas = (view: { queryAll(s: string): Element[] }) => view.queryAll("li");
const conNota = (view: { queryAll(s: string): Element[] }) =>
  filas(view).filter((li) => li.querySelector("input")).map((li) => li.querySelector("span")!.textContent);
const botonNota = (view: { queryAll(s: string): Element[] }, concepto: string) =>
  filas(view).find((li) => li.querySelector("span")!.textContent === concepto)!.querySelector("button")!;
const quitar = (view: { queryAll(s: string): Element[] }, concepto: string) =>
  filas(view).find((li) => li.querySelector("span")!.textContent === concepto)!.querySelectorAll("button")[1];

describe("Lineas", () => {
  test("renderiza las líneas", async () => {
    const view = await render(<Lineas inicial={inicial} />);
    expect(filas(view).map((li) => li.querySelector("span")!.textContent)).toEqual(["Cemento", "Arena", "Grava"]);
  });

  test("al quitar la fila con nota, la nota desaparece con ella", async () => {
    const view = await render(<Lineas inicial={inicial} />);
    await view.click(botonNota(view, "Cemento"));
    expect(conNota(view)).toEqual(["Cemento"]);
    await view.click(quitar(view, "Cemento"));
    expect(conNota(view)).toEqual([]);
  });

  test("al quitar otra fila, la nota se queda en SU fila", async () => {
    const view = await render(<Lineas inicial={inicial} />);
    await view.click(botonNota(view, "Grava"));
    await view.click(quitar(view, "Cemento"));
    expect(conNota(view)).toEqual(["Grava"]);
    await view.click(quitar(view, "Arena"));
    expect(conNota(view)).toEqual(["Grava"]);
  });
});
`,
  },
  solution: {
    "/lineas.tsx": `import { useState } from "react";

export type Linea = { id: string; concepto: string };

function FilaLinea({ linea, onQuitar }: { linea: Linea; onQuitar: () => void }) {
  const [conNota, setConNota] = useState(false);
  return (
    <li>
      <span>{linea.concepto}</span>
      <button type="button" onClick={() => setConNota(!conNota)}>
        {conNota ? "Ocultar nota" : "Añadir nota"}
      </button>
      {conNota && <input aria-label="Nota" />}
      <button type="button" onClick={onQuitar}>
        Quitar
      </button>
    </li>
  );
}

export function Lineas({ inicial }: { inicial: Linea[] }) {
  const [lineas, setLineas] = useState(inicial);
  return (
    <ul>
      {lineas.map((linea) => (
        <FilaLinea key={linea.id} linea={linea} onQuitar={() => setLineas(lineas.filter((l) => l.id !== linea.id))} />
      ))}
    </ul>
  );
}
`,
  },
  hints: ["¿Qué identifica a una línea de forma estable cuando otras se eliminan? Mira las propiedades de `Linea`."],
};

const nombresTipados: ExerciseDef = {
  id: "forms-nombres-de-campo-tipados",
  title: "Nombres de campo que el compilador valida",
  language: "ts",
  concepts: ["forms.tanstack-form"],
  instructions:
    "TanStack Form rechaza en compilación `<form.Field name=\"nomber\">`. Reproduce la idea con tus propios tipos (simplificación: no es la librería). Escribe `FieldPath<T>`: la unión de las rutas válidas de un objeto `T`. Las propiedades se separan con `.` y los elementos de un array se indexan como `[0]`, `[1]`... (en tipos, `[${number}]`). Para `{ titulo: string; lineas: { concepto: string }[]; cliente: { nombre: string } }` son válidas, por ejemplo, `\"titulo\"`, `\"lineas\"`, `\"lineas[0]\"`, `\"lineas[7].concepto\"` y `\"cliente.nombre\"`; NO lo son `\"titulos\"`, `\"lineas.concepto\"`, `\"lineas.0.concepto\"` ni `\"titulo.length\"`. No uses `any` ni `string` plano como atajo: el compilador debe rechazar las rutas inexistentes.",
  starter: {
    "/paths.ts": `// Sustituye este tipo por uno que solo admita rutas reales de T.
export type FieldPath<T> = string;

export function field<T>(_defaults: T, _name: FieldPath<T>): void {}
`,
  },
  tests: {
    "/paths.test.ts": `const base = \`import { field } from "./paths";
const d = { titulo: "", lineas: [{ concepto: "", cantidad: 1 }], cliente: { nombre: "" } };
\`;
const con = (linea: string) => ({ ...studentFiles(), "/uso.ts": base + linea });
const errorEnUso = async (linea: string) => {
  const ds = await diagnostics(con(linea));
  return ds.filter((x) => x.file === "/uso.ts").map((x) => x.code);
};

describe("FieldPath", () => {
  test("las rutas válidas compilan", async () => {
    await expectNoTypeErrors(
      con(\`field(d, "titulo"); field(d, "lineas"); field(d, "lineas[0]"); field(d, "lineas[7].concepto"); field(d, "lineas[2].cantidad"); field(d, "cliente.nombre"); field(d, "cliente");\`),
    );
  });

  test("un nombre mal escrito es un error de tipos", async () => {
    expect((await errorEnUso('field(d, "titulos");')).length).toBeGreaterThan(0);
    expect((await errorEnUso('field(d, "lineas[0].cantidd");')).length).toBeGreaterThan(0);
  });

  test("los índices van entre corchetes y solo en arrays", async () => {
    expect((await errorEnUso('field(d, "lineas.concepto");')).length).toBeGreaterThan(0);
    expect((await errorEnUso('field(d, "lineas.0.concepto");')).length).toBeGreaterThan(0);
  });

  test("no se baja por las propiedades de los primitivos y un string cualquiera no vale", async () => {
    expect((await errorEnUso('field(d, "titulo.length");')).length).toBeGreaterThan(0);
    expect((await errorEnUso("declare const s: string; field(d, s);")).length).toBeGreaterThan(0);
  });

  test("no se usa any", () => {
    expect(studentFiles()["/paths.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/paths.ts": `type Sub<T> = T extends readonly (infer U)[]
  ? \`[\${number}]\` | \`[\${number}]\${Sub<U>}\`
  : T extends object
    ? { [K in keyof T & string]: \`.\${K}\` | \`.\${K}\${Sub<T[K]>}\` }[keyof T & string]
    : never;

export type FieldPath<T> = Sub<T> extends infer S ? (S extends \`.\${infer R}\` ? R : S) : never;

export function field<T>(_defaults: T, _name: FieldPath<T>): void {}
`,
  },
  hints: [
    "Necesitas un tipo recursivo con template literal types: para un array, \`[${number}]\`; para un objeto, cada clave K con \`.${K}\`.",
    "Construye primero las rutas con un punto delante (\`.titulo\`, \`.lineas[0].concepto\`) y quita el primer punto al final con \`infer\`.",
    "Los primitivos (string, number) no tienen subrutas: la rama final devuelve \`never\`.",
  ],
};

const rutasYErrores: ExerciseDef = {
  id: "forms-rutas-de-campo-y-errores",
  title: "Rutas de campo y errores por campo",
  language: "ts",
  concepts: ["forms.tanstack-form", "forms.dinamicos"],
  instructions:
    "Un formulario con filas guarda sus valores en un objeto anidado y nombra cada campo con una ruta como `lineas[1].cantidad`. Implementa en `rutas.ts` (simplificación del núcleo de una librería de formularios): `parseRuta(ruta)` (`\"lineas[1].cantidad\"` → `[\"lineas\", 1, \"cantidad\"]`: los índices entre corchetes son números), `nombreDeRuta(path)` (la inversa), `getBy(obj, ruta)` (devuelve `undefined` si algo del camino falta, sin lanzar), `setBy(obj, ruta, valor)` (devuelve un objeto nuevo SIN modificar el original; copia solo las ramas del camino y comparte por referencia el resto; si falta una rama intermedia la crea: un array si la siguiente parte es un número y un objeto si es un nombre) y `erroresPorCampo(issues)`, que agrupa en `{ [nombreDeRuta]: mensajes[] }` los problemas `{ path, message }` de un esquema de validación (los que tienen `path` vacío se agrupan bajo la clave `\"$form\"`).",
  starter: {
    "/rutas.ts": `export type Issue = { path: (string | number)[]; message: string };

export function parseRuta(ruta: string): (string | number)[] {
  return [ruta];
}

export function nombreDeRuta(path: readonly (string | number)[]): string {
  return path.join(".");
}

export function getBy(obj: unknown, ruta: string): unknown {
  return (obj as Record<string, unknown>)?.[ruta];
}

export function setBy<T>(obj: T, ruta: string, valor: unknown): T {
  return { ...obj, [ruta]: valor };
}

export function erroresPorCampo(issues: readonly Issue[]): Record<string, string[]> {
  void issues;
  return {};
}
`,
  },
  tests: {
    "/rutas.test.ts": `import { parseRuta, nombreDeRuta, getBy, setBy, erroresPorCampo } from "./rutas";

const estado = {
  titulo: "Presupuesto",
  lineas: [
    { concepto: "Cemento", cantidad: 2 },
    { concepto: "Arena", cantidad: 5 },
  ],
  cliente: { nombre: "Ana" },
};

describe("rutas", () => {
  test("parseRuta separa nombres e índices numéricos", () => {
    expect(parseRuta("titulo")).toEqual(["titulo"]);
    expect(parseRuta("lineas[1].cantidad")).toEqual(["lineas", 1, "cantidad"]);
    expect(parseRuta("cliente.nombre")).toEqual(["cliente", "nombre"]);
    expect(parseRuta("lineas[0]")).toEqual(["lineas", 0]);
  });

  test("nombreDeRuta es la inversa de parseRuta", () => {
    expect(nombreDeRuta(["lineas", 1, "cantidad"])).toBe("lineas[1].cantidad");
    expect(nombreDeRuta(["cliente", "nombre"])).toBe("cliente.nombre");
    expect(nombreDeRuta(["lineas", 0])).toBe("lineas[0]");
    for (const r of ["titulo", "lineas[3].concepto", "a.b.c"]) expect(nombreDeRuta(parseRuta(r))).toBe(r);
  });

  test("getBy lee y devuelve undefined si el camino no existe", () => {
    expect(getBy(estado, "lineas[1].concepto")).toBe("Arena");
    expect(getBy(estado, "cliente.nombre")).toBe("Ana");
    expect(getBy(estado, "lineas[5].concepto")).toBeUndefined();
    expect(getBy(estado, "nada.mas.abajo")).toBeUndefined();
  });

  test("setBy no modifica el original", () => {
    const copia = JSON.stringify(estado);
    const nuevo = setBy(estado, "lineas[1].cantidad", 9);
    expect(JSON.stringify(estado)).toBe(copia);
    expect(getBy(nuevo, "lineas[1].cantidad")).toBe(9);
    expect(getBy(nuevo, "lineas[1].concepto")).toBe("Arena");
  });

  test("setBy copia solo la rama modificada y comparte el resto", () => {
    const nuevo = setBy(estado, "lineas[1].cantidad", 9);
    expect(nuevo).not.toBe(estado);
    expect(nuevo.lineas).not.toBe(estado.lineas);
    expect(nuevo.lineas[1]).not.toBe(estado.lineas[1]);
    expect(nuevo.lineas[0]).toBe(estado.lineas[0]);
    expect(nuevo.cliente).toBe(estado.cliente);
    expect(Array.isArray(nuevo.lineas)).toBe(true);
  });

  test("setBy crea las ramas que faltan (array si la siguiente parte es un índice)", () => {
    const vacio = setBy({} as Record<string, unknown>, "lineas[0].concepto", "Cal");
    expect(vacio).toEqual({ lineas: [{ concepto: "Cal" }] });
    expect(Array.isArray(vacio.lineas)).toBe(true);
    expect(setBy({} as Record<string, unknown>, "a.b", 1)).toEqual({ a: { b: 1 } });
  });

  test("erroresPorCampo agrupa por nombre de campo", () => {
    const issues = [
      { path: ["lineas", 1, "concepto"], message: "Obligatorio" },
      { path: ["lineas", 1, "concepto"], message: "Mínimo 2 letras" },
      { path: ["titulo"], message: "Demasiado largo" },
      { path: [], message: "Añade al menos una línea" },
    ];
    expect(erroresPorCampo(issues)).toEqual({
      "lineas[1].concepto": ["Obligatorio", "Mínimo 2 letras"],
      titulo: ["Demasiado largo"],
      $form: ["Añade al menos una línea"],
    });
    expect(erroresPorCampo([])).toEqual({});
  });
});
`,
  },
  solution: {
    "/rutas.ts": `export type Issue = { path: (string | number)[]; message: string };

export function parseRuta(ruta: string): (string | number)[] {
  const out: (string | number)[] = [];
  for (const m of ruta.matchAll(/([^.[\\]]+)|\\[(\\d+)\\]/g)) out.push(m[2] !== undefined ? Number(m[2]) : m[1]);
  return out;
}

export function nombreDeRuta(path: readonly (string | number)[]): string {
  return path.map((p, i) => (typeof p === "number" ? "[" + p + "]" : i === 0 ? p : "." + p)).join("");
}

export function getBy(obj: unknown, ruta: string): unknown {
  let actual: unknown = obj;
  for (const parte of parseRuta(ruta)) {
    if (actual === null || typeof actual !== "object") return undefined;
    actual = (actual as Record<string | number, unknown>)[parte];
  }
  return actual;
}

function poner(nodo: unknown, path: readonly (string | number)[], valor: unknown): unknown {
  if (path.length === 0) return valor;
  const [clave, ...resto] = path;
  const base = (nodo ?? (typeof clave === "number" ? [] : {})) as Record<string | number, unknown>;
  const hijo = poner(base[clave], resto, valor);
  if (Array.isArray(base)) {
    const copia = [...base];
    copia[clave as number] = hijo;
    return copia;
  }
  return { ...base, [clave]: hijo };
}

export function setBy<T>(obj: T, ruta: string, valor: unknown): T {
  return poner(obj, parseRuta(ruta), valor) as T;
}

export function erroresPorCampo(issues: readonly Issue[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const nombre = issue.path.length === 0 ? "$form" : nombreDeRuta(issue.path);
    (out[nombre] ??= []).push(issue.message);
  }
  return out;
}
`,
  },
  hints: [
    "Una expresión regular con matchAll sobre /([^.[\\]]+)|\\[(\\d+)\\]/g da nombres e índices en orden.",
    "setBy es recursivo: copia el nodo actual (array o objeto) y sustituye solo el hijo del camino.",
    "Para erroresPorCampo, `(out[nombre] ??= []).push(...)` crea la lista la primera vez.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [listaDeFilas, keyEnLasFilas, nombresTipados, rutasYErrores];
