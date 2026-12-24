import type { ExerciseDef } from "@/content/types";

/** Atajos que los tests rechazan: `any`, cualquier `as` (salvo `as const` si se permite), `!` y `@ts-`. */
const sinAtajos = String.raw`/\bany\b|\bas\s|@ts-|\w!(?!=)/`;
const sinAtajosSalvoAsConst = String.raw`/\bany\b|\bas\s+(?!const\b)|@ts-|\w!(?!=)/`;

const callbacks: ExerciseDef = {
  id: "ts-tipar-callbacks",
  title: "Tipa los callbacks",
  language: "ts",
  concepts: ["ts.funciones", "ts.inferencia"],
  instructions:
    "Estas tres utilidades funcionan, pero sus parámetros no tienen tipo y `strict` protesta. Anótalas, sin `any`: `transformar(valores, fn)` recibe una lista de solo lectura de números y una función `(valor: number, indice: number) => string`, y devuelve `string[]`; `cadaUno(valores, fn)` recibe números y una función `(valor: number) => void` (que debe aceptar callbacks que devuelven un valor), y no devuelve nada; `contarSi(textos, predicado)` recibe una lista de solo lectura de strings y una función `(texto: string) => boolean`, y devuelve un number. Anota los parámetros y el retorno de cada una; el cuerpo no cambia.",
  starter: {
    "/lista.ts": `export function transformar(valores, fn) {
  return valores.map((valor, indice) => fn(valor, indice));
}

export function cadaUno(valores, fn) {
  for (const valor of valores) fn(valor);
}

export function contarSi(textos, predicado) {
  let total = 0;
  for (const texto of textos) if (predicado(texto)) total++;
  return total;
}
`,
  },
  tests: {
    "/lista.test.ts": `import { transformar, cadaUno, contarSi } from "./lista";

const MOD = "." + "/lista";
const uso = (cuerpo: string) => ({
  "/lista.ts": studentFiles()["/lista.ts"],
  "/uso.ts": 'import { transformar, cadaUno, contarSi } from "' + MOD + '";\\n' + cuerpo,
});

test("compila con strict y no usa atajos", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/lista.ts"]).not.toMatch(${sinAtajos});
});

test("los callbacks reciben su contexto y los tipos se infieren", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "export const a: string[] = transformar([1, 2], (n, i) => n.toFixed(1) + i);",
        "export const b: void = cadaUno([1, 2], (n) => n.toFixed(2));",
        "const veces: number[] = [];",
        "cadaUno([1, 2], (n) => veces.push(n));",
        "export const c: number = contarSi(['a', 'bb'], (t) => t.length > 1);",
        "export const d: number = contarSi(Object.freeze(['a']), (t) => t === 'a');",
      ].join("\\n"),
    ),
  );
});

test("rechaza usos incorrectos", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "// @ts-expect-error el callback devuelve un number, no un string",
        "transformar([1], (n) => n);",
        "// @ts-expect-error los valores son strings, no numbers",
        "cadaUno(['a'], (n) => n);",
        "// @ts-expect-error el predicado recibe un string",
        "contarSi(['a'], (t: number) => t > 1);",
        "// @ts-expect-error el predicado debe devolver boolean",
        "contarSi(['a'], (t) => t.length);",
      ].join("\\n"),
    ),
  );
});

test("el comportamiento no cambia", () => {
  expect(transformar([1, 2, 3], (n, i) => n + ":" + i)).toEqual(["1:0", "2:1", "3:2"]);
  const vistos: number[] = [];
  cadaUno([4, 5], (n) => vistos.push(n));
  expect(vistos).toEqual([4, 5]);
  expect(contarSi(["a", "bb", "cc"], (t) => t.length === 2)).toBe(2);
});
`,
  },
  solution: {
    "/lista.ts": `export function transformar(
  valores: readonly number[],
  fn: (valor: number, indice: number) => string,
): string[] {
  return valores.map((valor, indice) => fn(valor, indice));
}

export function cadaUno(valores: readonly number[], fn: (valor: number) => void): void {
  for (const valor of valores) fn(valor);
}

export function contarSi(textos: readonly string[], predicado: (texto: string) => boolean): number {
  let total = 0;
  for (const texto of textos) if (predicado(texto)) total++;
  return total;
}
`,
  },
  hints: [
    "Un tipo función se escribe `(parametro: Tipo) => Retorno`; para una lista de solo lectura, `readonly number[]`.",
    "Un callback que ignoras se tipa con retorno `void`: aceptará funciones que devuelvan cualquier cosa.",
  ],
};

const opciones: ExerciseDef = {
  id: "ts-arreglar-widening",
  title: "El objeto de opciones que ya no compila",
  language: "ts",
  concepts: ["ts.inferencia"],
  instructions:
    "Al extraer las opciones a una constante y a una variable, la llamada a `pedir` ha dejado de compilar: los literales se han ensanchado a `string`. Corrige `opcionesPorDefecto` y `ejecutar` **sin tocar** `Metodo`, `Opciones` ni `pedir`, y sin `any`, sin `!`, sin `@ts-` y sin más aserciones que `as const` (puedes usar anotaciones de tipo). El comportamiento no cambia: `resultado` sigue siendo `\"GET /api/productos\"` y `ejecutar(true)` usa POST.",
  starter: {
    "/http.ts": `export type Metodo = "GET" | "POST";

export interface Opciones {
  method: Metodo;
  cache?: "no-store" | "default";
}

export function pedir(url: string, opciones: Opciones): string {
  return opciones.method + " " + url;
}

export const opcionesPorDefecto = { method: "GET", cache: "no-store" };

export const resultado = pedir("/api/productos", opcionesPorDefecto);

export function ejecutar(esAlta: boolean): string {
  let metodo = "GET";
  if (esAlta) metodo = "POST";
  return pedir("/api/ejecutar", { method: metodo });
}
`,
  },
  tests: {
    "/http.test.ts": `import { opcionesPorDefecto, resultado, ejecutar, pedir } from "./http";

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("no usa atajos (solo se permite as const)", () => {
  expect(studentFiles()["/http.ts"]).not.toMatch(${sinAtajosSalvoAsConst});
});

test("Metodo, Opciones y pedir siguen igual", () => {
  const texto = studentFiles()["/http.ts"];
  expect(texto).toContain('export type Metodo = "GET" | "POST";');
  expect(texto).toContain('cache?: "no-store" | "default";');
  expect(texto).toContain("export function pedir(url: string, opciones: Opciones): string {");
});

test("opcionesPorDefecto.method ya no es un string cualquiera", async () => {
  await expectNoTypeErrors({
    "/http.ts": studentFiles()["/http.ts"],
    "/uso.ts": 'import { opcionesPorDefecto, type Metodo } from "' + "." + '/http";\\nexport const m: Metodo = opcionesPorDefecto.method;',
  });
});

test("el comportamiento no cambia", () => {
  expect(opcionesPorDefecto).toEqual({ method: "GET", cache: "no-store" });
  expect(resultado).toBe("GET /api/productos");
  expect(ejecutar(true)).toBe("POST /api/ejecutar");
  expect(ejecutar(false)).toBe("GET /api/ejecutar");
  expect(pedir("/x", { method: "POST" })).toBe("POST /x");
});
`,
  },
  solution: {
    "/http.ts": `export type Metodo = "GET" | "POST";

export interface Opciones {
  method: Metodo;
  cache?: "no-store" | "default";
}

export function pedir(url: string, opciones: Opciones): string {
  return opciones.method + " " + url;
}

export const opcionesPorDefecto = { method: "GET", cache: "no-store" } as const;

export const resultado = pedir("/api/productos", opcionesPorDefecto);

export function ejecutar(esAlta: boolean): string {
  let metodo: Metodo = "GET";
  if (esAlta) metodo = "POST";
  return pedir("/api/ejecutar", { method: metodo });
}
`,
  },
  hints: [
    "Una `const` con un objeto ensancha sus propiedades a `string`. Puedes fijar los literales con `as const` o dar un tipo a la constante.",
    "Para la variable `let`, anota su tipo con `Metodo`: el literal inicial `\"GET\"` ya encaja y las reasignaciones también.",
  ],
};

const sobrecargas: ExerciseDef = {
  id: "ts-sobrecargas-convertir",
  title: "Sobrecargas con retorno exacto",
  language: "ts",
  concepts: ["ts.funciones"],
  instructions:
    "`convertir` convierte un string en number y una lista de strings en una lista de numbers (con `Number`). Ahora su tipo de retorno es la unión `number | number[]` y obliga a quien llama a comprobarlo. Declara **dos sobrecargas** (más la implementación): `convertir(valor: string): number` y `convertir(valor: string[]): number[]`, de modo que `const n: number = convertir(\"1\")` y `const l: number[] = convertir([\"1\"])` compilen. Sin `any` ni aserciones. Llamar con un number, o con un valor `string | string[]`, tiene que seguir siendo un error (solo hay dos sobrecargas).",
  starter: {
    "/convertir.ts": `export function convertir(valor: string | string[]): number | number[] {
  return Array.isArray(valor) ? valor.map(Number) : Number(valor);
}
`,
  },
  tests: {
    "/convertir.test.ts": `import { convertir } from "./convertir";

const MOD = "." + "/convertir";
const uso = (cuerpo: string) => ({
  "/convertir.ts": studentFiles()["/convertir.ts"],
  "/uso.ts": 'import { convertir } from "' + MOD + '";\\n' + cuerpo,
});

test("hay dos sobrecargas y una implementación, sin atajos", () => {
  const texto = studentFiles()["/convertir.ts"];
  expect((texto.match(/function convertir\\(/g) ?? []).length).toBe(3);
  expect(texto).not.toMatch(${sinAtajos});
});

test("cada llamada obtiene el tipo exacto", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "export const n: number = convertir('1');",
        "export const l: number[] = convertir(['1', '2']);",
      ].join("\\n"),
    ),
  );
});

test("solo existen esas dos sobrecargas", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "// @ts-expect-error un number no es string ni string[]",
        "convertir(1);",
        "declare const v: string | string[];",
        "// @ts-expect-error una unión no encaja con ninguna sobrecarga",
        "convertir(v);",
      ].join("\\n"),
    ),
  );
});

test("la implementación sigue convirtiendo", () => {
  expect(convertir("42")).toBe(42);
  expect(convertir(["1", "2.5"])).toEqual([1, 2.5]);
  expect(convertir([])).toEqual([]);
});
`,
  },
  solution: {
    "/convertir.ts": `export function convertir(valor: string): number;
export function convertir(valor: string[]): number[];
export function convertir(valor: string | string[]): number | number[] {
  return Array.isArray(valor) ? valor.map(Number) : Number(valor);
}
`,
  },
  hints: [
    "Las firmas de sobrecarga van una detrás de otra, con `;` y sin cuerpo, justo encima de la implementación.",
    "La firma de la implementación no es visible desde fuera: debe ser compatible con las dos sobrecargas (aquí, una unión).",
  ],
};

const primero: ExerciseDef = {
  id: "ts-first-sin-any",
  title: "first y firstOr sin any",
  language: "ts",
  concepts: ["ts.funciones", "ts.inferencia"],
  instructions:
    "`first` y `firstOr` devuelven `any` y no protegen a nadie. Tipa sin `any`: `first(items)` devuelve el primer elemento o `undefined` si la lista está vacía, y `firstOr(items, fallback)` devuelve el primer elemento o el valor de respaldo. Ambas aceptan listas de solo lectura de **cualquier** tipo de elemento, y el tipo del resultado debe seguir al de los elementos: `first([1, 2])` es `number | undefined` y `firstOr([\"a\"], \"b\")` es `string`. Pista de sintaxis: `function nombre<T>(parametro: T[]): T` declara un *parámetro de tipo* `T`, que TypeScript infiere en cada llamada a partir de los argumentos (los genéricos se estudian a fondo más adelante).",
  starter: {
    "/utiles.ts": `export function first(items: any[]): any {
  return items[0];
}

export function firstOr(items: any[], fallback: any): any {
  return items.length > 0 ? items[0] : fallback;
}
`,
  },
  tests: {
    "/utiles.test.ts": `import { first, firstOr } from "./utiles";

const MOD = "." + "/utiles";
const uso = (cuerpo: string) => ({
  "/utiles.ts": studentFiles()["/utiles.ts"],
  "/uso.ts": 'import { first, firstOr } from "' + MOD + '";\\n' + cuerpo,
});

test("compila con strict y no usa atajos", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/utiles.ts"]).not.toMatch(${sinAtajos});
});

test("el tipo del resultado sigue al de los elementos", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "export const a: number | undefined = first([1, 2]);",
        "export const b: string = firstOr(['x'], 'y');",
        "declare const fijo: readonly { id: number }[];",
        "export const c: { id: number } | undefined = first(fijo);",
        "export const d: boolean = firstOr([] as boolean[], false);",
      ].join("\\n"),
    ),
  );
});

test("first devuelve T | undefined, no T ni any", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "// @ts-expect-error puede ser undefined",
        "export const c: number = first([1, 2]);",
        "// @ts-expect-error es number | undefined, no string",
        "export const d: string | undefined = first([1, 2]);",
      ].join("\\n"),
    ),
  );
});

test("firstOr exige un respaldo del mismo tipo", async () => {
  await expectNoTypeErrors(
    uso(
      [
        "// @ts-expect-error el respaldo es un string y los elementos son numbers",
        "firstOr([1, 2], 'x');",
        "// @ts-expect-error el resultado es number",
        "export const s: string = firstOr([1, 2], 0);",
      ].join("\\n"),
    ),
  );
});

test("el comportamiento no cambia", () => {
  expect(first([7, 8])).toBe(7);
  expect(first([])).toBeUndefined();
  expect(firstOr([], "z")).toBe("z");
  expect(firstOr([0, 1], 9)).toBe(0);
});
`,
  },
  solution: {
    "/utiles.ts": `export function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

export function firstOr<T>(items: readonly T[], fallback: T): T {
  return items.length > 0 ? items[0] : fallback;
}
`,
  },
  hints: [
    "Con `<T>` el compilador deduce T de los argumentos: en `first([1, 2])`, T es number.",
    "`first` puede devolver `undefined` (lista vacía): refléjalo en el tipo de retorno, `T | undefined`.",
    "Para aceptar también listas de solo lectura, el parámetro es `readonly T[]`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [callbacks, opciones, sobrecargas, primero];
