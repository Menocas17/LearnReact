import type { ExerciseDef } from "@/content/types";

/** Texto con el que los tests rechazan los atajos: `any`, aserciones `as`, `!` y directivas `@ts-`. */
const atajos = String.raw`/\bany\b|\bas\s|@ts-|\w!(?!=)/`;

const carrito: ExerciseDef = {
  id: "ts-arreglar-carrito",
  title: "El carrito con tipos rotos",
  language: "ts",
  concepts: ["ts.tipos-basicos"],
  instructions:
    "Este módulo del carrito no compila con `strict`. Corrige el código (no los tipos de `Linea` ni `Cupon`) hasta que no haya errores de tipos, sin usar `any`, aserciones `as`, el operador `!` ni comentarios `@ts-`. Los datos deben acabar siendo números donde el tipo dice number; `aplicar` debe devolver el total sin cambios cuando no hay cupón, y `etiqueta` debe ser el subtotal con dos decimales como string.",
  starter: {
    "/carrito.ts": `export interface Linea {
  nombre: string;
  precio: number;
  cantidad: number;
}

/** Código del cupón y porcentaje de descuento. */
export type Cupon = [codigo: string, porcentaje: number];

export function subtotal(lineas: Linea[]): number {
  let total = 0;
  for (const linea of lineas) total += linea.precio * linea.cantidad;
  return total;
}

export const lineas: Linea[] = [
  { nombre: "Teclado", precio: "49.90", cantidad: 1 },
  { nombre: "Ratón", precio: 19.5, cantidad: "2" },
];

export const cupon: Cupon = ["BIENVENIDA", 10, true];

export function aplicar(total: number, cupon: Cupon | null): number {
  return total - (total * cupon[1]) / 100;
}

export const etiqueta: string = subtotal(lineas);
`,
  },
  tests: {
    "/carrito.test.ts": `import { subtotal, lineas, cupon, aplicar, etiqueta } from "./carrito";

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("no usa atajos (any, as, !, @ts-)", () => {
  expect(studentFiles()["/carrito.ts"]).not.toMatch(${atajos});
});

test("los datos del carrito son numéricos", () => {
  expect(lineas).toEqual([
    { nombre: "Teclado", precio: 49.9, cantidad: 1 },
    { nombre: "Ratón", precio: 19.5, cantidad: 2 },
  ]);
  expect(subtotal(lineas)).toBeCloseTo(88.9, 5);
});

test("el cupón es una tupla de dos elementos", () => {
  expect(cupon).toEqual(["BIENVENIDA", 10]);
});

test("aplicar admite que no haya cupón", () => {
  expect(aplicar(100, null)).toBe(100);
  expect(aplicar(200, ["X", 25])).toBe(150);
});

test("etiqueta es el subtotal con dos decimales", () => {
  expect(etiqueta).toBe("88.90");
});
`,
  },
  solution: {
    "/carrito.ts": `export interface Linea {
  nombre: string;
  precio: number;
  cantidad: number;
}

/** Código del cupón y porcentaje de descuento. */
export type Cupon = [codigo: string, porcentaje: number];

export function subtotal(lineas: Linea[]): number {
  let total = 0;
  for (const linea of lineas) total += linea.precio * linea.cantidad;
  return total;
}

export const lineas: Linea[] = [
  { nombre: "Teclado", precio: 49.9, cantidad: 1 },
  { nombre: "Ratón", precio: 19.5, cantidad: 2 },
];

export const cupon: Cupon = ["BIENVENIDA", 10];

export function aplicar(total: number, cupon: Cupon | null): number {
  if (cupon === null) return total;
  return total - (total * cupon[1]) / 100;
}

export const etiqueta: string = subtotal(lineas).toFixed(2);
`,
  },
  hints: [
    "Hay cinco errores: dos propiedades con el tipo equivocado, una tupla con un elemento de más, un valor que puede ser null y un number asignado a un string.",
    "Para `etiqueta` no cambies el tipo: convierte el number en string con `toFixed(2)`.",
    "En `aplicar`, comprueba `cupon === null` antes de leer `cupon[1]`.",
  ],
};

const cantidad: ExerciseDef = {
  id: "ts-leer-cantidad-unknown",
  title: "Leer una cantidad desconocida",
  language: "ts",
  concepts: ["ts.tipos-basicos", "ts.por-que"],
  instructions:
    "Un formulario te entrega `unknown`. Implementa `leerCantidad(valor: unknown): number` sin `any` ni `as`: si `valor` es un número entero mayor o igual que 1 lo devuelve; si es un string que, sin espacios alrededor, contiene solo dígitos y representa un entero mayor o igual que 1, devuelve ese número; en cualquier otro caso (null, undefined, booleanos, decimales, 0, negativos, strings vacíos o con letras, objetos) lanza un `RangeError`. El parámetro debe seguir siendo `unknown`: cualquier valor tiene que poder pasarse sin error de tipos.",
  starter: {
    "/cantidad.ts": `export function leerCantidad(valor: unknown): number {
  return valor;
}
`,
  },
  tests: {
    "/cantidad.test.ts": `import { leerCantidad } from "./cantidad";

test("acepta enteros positivos", () => {
  expect(leerCantidad(3)).toBe(3);
  expect(leerCantidad(1)).toBe(1);
});

test("acepta strings numéricos, con espacios alrededor", () => {
  expect(leerCantidad("3")).toBe(3);
  expect(leerCantidad("  12 ")).toBe(12);
});

test("rechaza lo demás con RangeError", () => {
  const malos: unknown[] = [0, -2, 2.5, NaN, Infinity, "", "  ", "abc", "3x", "2.5", "-1", "0", null, undefined, true, {}, [3], () => 3];
  for (const malo of malos) expect(() => leerCantidad(malo)).toThrow(RangeError);
});

test("compila con strict y no usa atajos", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/cantidad.ts"]).not.toMatch(${atajos});
});

test("el parámetro es unknown: acepta cualquier valor sin error de tipos", async () => {
  await expectNoTypeErrors({
    "/cantidad.ts": studentFiles()["/cantidad.ts"],
    "/uso.ts": [
      // El especificador se parte en dos para que el runner no lo trate como un import real.
      'import { leerCantidad } from "' + "." + '/cantidad";',
      "export const a: number = leerCantidad(JSON.parse('1'));",
      "export const b: number = leerCantidad({});",
      "export const c: number = leerCantidad(undefined);",
      "export const d: number = leerCantidad('5');",
    ].join("\\n"),
  });
});
`,
  },
  solution: {
    "/cantidad.ts": `export function leerCantidad(valor: unknown): number {
  if (typeof valor === "number" && Number.isInteger(valor) && valor >= 1) return valor;
  if (typeof valor === "string") {
    const texto = valor.trim();
    if (/^\\d+$/.test(texto)) {
      const n = Number(texto);
      if (Number.isSafeInteger(n) && n >= 1) return n;
    }
  }
  throw new RangeError("Cantidad no válida");
}
`,
  },
  hints: [
    "Con `unknown` no puedes usar el valor hasta estrecharlo: `typeof valor === \"number\"` te da un number dentro del `if`.",
    "Para el string, `trim()` y una expresión regular `^\\d+$` descartan decimales, signos y letras antes de convertir.",
  ],
};

const producto: ExerciseDef = {
  id: "ts-validar-producto",
  title: "El ticket #731: validar en ejecución",
  language: "ts",
  concepts: ["ts.por-que", "ts.tipos-basicos"],
  instructions:
    "El backend ya manda `precio` como string (`\"19.90\"`) y `as Producto` lo dejó pasar. Escribe `parseProducto(json: unknown): Producto` que valide de verdad, sin `any` ni `as`: `json` debe ser un objeto no nulo y no array con `id` (número entero), `nombre` (string no vacío) y `precio` (un número finito, o un string numérico como \"19.90\" que se convierte a número). Devuelve un objeto nuevo `{ id, nombre, precio }` con el precio ya como number. Si algo falla lanza un `Error` cuyo mensaje contenga el nombre del campo inválido (`\"id\"`, `\"nombre\"` o `\"precio\"`), o `\"objeto\"` si no es un objeto.",
  starter: {
    "/producto.ts": `export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

export function parseProducto(json: unknown): Producto {
  return json as Producto;
}
`,
  },
  tests: {
    "/producto.test.ts": `import { parseProducto } from "./producto";

test("acepta un producto válido", () => {
  expect(parseProducto({ id: 7, nombre: "Teclado", precio: 49.9 })).toEqual({ id: 7, nombre: "Teclado", precio: 49.9 });
});

test("convierte el precio en string a number", () => {
  const p = parseProducto({ id: 7, nombre: "Teclado", precio: "19.90" });
  expect(p.precio).toBe(19.9);
  expect(typeof p.precio).toBe("number");
});

test("devuelve un objeto nuevo y descarta campos extra", () => {
  const entrada = { id: 1, nombre: "Ratón", precio: 5, secreto: "x" };
  const p = parseProducto(entrada);
  expect(p).toEqual({ id: 1, nombre: "Ratón", precio: 5 });
  expect(p).not.toBe(entrada);
});

test("rechaza lo que no es un objeto", () => {
  for (const malo of [null, undefined, 5, "texto", [1, 2], true]) {
    expect(() => parseProducto(malo)).toThrow(/objeto/);
  }
});

test("el mensaje nombra el campo inválido", () => {
  expect(() => parseProducto({ nombre: "A", precio: 1 })).toThrow(/id/);
  expect(() => parseProducto({ id: 1.5, nombre: "A", precio: 1 })).toThrow(/id/);
  expect(() => parseProducto({ id: 1, nombre: "", precio: 1 })).toThrow(/nombre/);
  expect(() => parseProducto({ id: 1, nombre: 3, precio: 1 })).toThrow(/nombre/);
  expect(() => parseProducto({ id: 1, nombre: "A" })).toThrow(/precio/);
  expect(() => parseProducto({ id: 1, nombre: "A", precio: "abc" })).toThrow(/precio/);
  expect(() => parseProducto({ id: 1, nombre: "A", precio: "" })).toThrow(/precio/);
  expect(() => parseProducto({ id: 1, nombre: "A", precio: NaN })).toThrow(/precio/);
  expect(() => parseProducto({ id: 1, nombre: "A", precio: null })).toThrow(/precio/);
});

test("compila con strict y no usa atajos", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/producto.ts"]).not.toMatch(${atajos});
});
`,
  },
  solution: {
    "/producto.ts": `export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function leerPrecio(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor === "string" && valor.trim() !== "") {
    const n = Number(valor);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function parseProducto(json: unknown): Producto {
  if (!esObjeto(json)) throw new Error("Producto inválido: se esperaba un objeto");
  const { id, nombre, precio } = json;
  if (typeof id !== "number" || !Number.isInteger(id)) throw new Error("Producto inválido: id");
  if (typeof nombre !== "string" || nombre === "") throw new Error("Producto inválido: nombre");
  const precioNumerico = leerPrecio(precio);
  if (precioNumerico === null) throw new Error("Producto inválido: precio");
  return { id, nombre, precio: precioNumerico };
}
`,
  },
  hints: [
    "Empieza con una función `esObjeto(valor: unknown): valor is Record<string, unknown>` (un type guard) que descarte null y arrays.",
    "Después de estrechar `json`, lee cada campo y comprueba su `typeof` antes de devolverlo.",
    "Para el precio, `Number(\"19.90\")` da 19.9 y `Number(\"abc\")` da NaN: `Number.isFinite` descarta los dos casos malos (y `\"\"` hay que descartarlo aparte, porque `Number(\"\")` es 0).",
  ],
};

const tipos: ExerciseDef = {
  id: "ts-declarar-tipos-basicos",
  title: "Escribe los tipos",
  language: "ts",
  concepts: ["ts.tipos-basicos"],
  instructions:
    "Completa `tipos.ts` con tres tipos exportados, sin `any`: `Punto` es una tupla de exactamente dos números (`x`, `y`); `Ruta` es una lista de solo lectura de puntos (no se puede hacer `push`); `Celda` es un string, un número o null (pero no undefined). Los tests comprueban con el compilador qué asignaciones deben compilar y cuáles deben dar el error TS2322 o TS2339.",
  starter: {
    "/tipos.ts": `export type Punto = number[];
export type Ruta = Punto[];
export type Celda = any;
`,
  },
  tests: {
    "/tipos.test.ts": `const IMPORTS = 'import type { Punto, Ruta, Celda } from "' + "." + '/tipos";\\n';
const uso = (cuerpo: string) => ({ "/tipos.ts": studentFiles()["/tipos.ts"], "/uso.ts": IMPORTS + cuerpo });

test("los usos correctos compilan", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "export const p: Punto = [1, 2];",
        "export const ruta: Ruta = [p, [3, 4]];",
        "export const a: Celda = 'A1';",
        "export const b: Celda = 5;",
        "export const c: Celda = null;",
        "export const x: number = p[0];",
        "export const n: number = ruta.length;",
      ].join("\\n"),
    ),
  );
});

test("Punto tiene exactamente dos elementos", async () => {
  await expectTypeError(uso("export const p: Punto = [1, 2, 3];"), 2322);
  await expectTypeError(uso("export const p: Punto = [1];"), 2322);
  await expectTypeError(uso("export const p: Punto = [1, 'dos'];"), 2322);
});

test("Ruta es de solo lectura", async () => {
  await expectTypeError(uso("export const r: Ruta = []; r.push([1, 2]);"), 2339);
});

test("Ruta contiene puntos, no cualquier cosa", async () => {
  await expectTypeError(uso("export const r: Ruta = [[1, 2, 3]];"), 2322);
});

test("Celda admite null pero no undefined ni booleanos", async () => {
  await expectTypeError(uso("export const c: Celda = undefined;"), 2322);
  await expectTypeError(uso("export const c: Celda = true;"), 2322);
});

test("no usa any", () => {
  expect(studentFiles()["/tipos.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/tipos.ts": `export type Punto = [x: number, y: number];
export type Ruta = readonly Punto[];
export type Celda = string | number | null;
`,
  },
  hints: [
    "Una tupla se escribe con corchetes y un tipo por posición: `[number, number]` (puedes nombrar los elementos).",
    "`readonly Punto[]` o `ReadonlyArray<Punto>` quitan los métodos que mutan el array.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [carrito, cantidad, producto, tipos];
