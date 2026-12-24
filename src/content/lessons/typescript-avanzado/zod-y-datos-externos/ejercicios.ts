import type { ExerciseDef } from "@/content/types";

/**
 * Mini validador de esquemas: un modelo SIMPLIFICADO de Zod (el sandbox de ejercicios no incluye
 * `zod`). Imita la forma de la API (`safeParse`, `parse`, issues con `path` y `message`), no la
 * implementa entera.
 */
const SCHEMA_HEAD = `export type Path = (string | number)[];
export type Issue = { path: Path; message: string };
export type SafeParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: Issue[] } };

export interface Schema<T> {
  safeParse(input: unknown): SafeParseResult<T>;
  parse(input: unknown): T;
}

export class ValidationError extends Error {
  constructor(public issues: Issue[]) {
    super(issues.map((i) => i.path.join(".") + ": " + i.message).join("; "));
    this.name = "ValidationError";
  }
}

type Check<T> = (input: unknown, path: Path) => { ok: true; value: T } | { ok: false; issues: Issue[] };

function make<T>(check: Check<T>): Schema<T> {
  return {
    safeParse(input) {
      const r = check(input, []);
      return r.ok ? { success: true, data: r.value } : { success: false, error: { issues: r.issues } };
    },
    parse(input) {
      const r = check(input, []);
      if (r.ok) return r.value;
      throw new ValidationError(r.issues);
    },
  };
}

export function tipoDe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isNaN(value)) return "NaN";
  return typeof value;
}

function invalido(esperado: string, input: unknown, path: Path) {
  return {
    ok: false as const,
    issues: [{ path, message: "Invalid input: expected " + esperado + ", received " + tipoDe(input) }],
  };
}
`;

const SCHEMA_SOLUTION_BODY = `
export function string(): Schema<string> {
  return make((input, path) => (typeof input === "string" ? { ok: true, value: input } : invalido("string", input, path)));
}

export function number(): Schema<number> {
  return make((input, path) =>
    typeof input === "number" && !Number.isNaN(input) ? { ok: true, value: input } : invalido("number", input, path),
  );
}

export function array<T>(item: Schema<T>): Schema<T[]> {
  return make((input, path) => {
    if (!Array.isArray(input)) return invalido("array", input, path);
    const value: T[] = [];
    const issues: Issue[] = [];
    input.forEach((el, i) => {
      const r = item.safeParse(el);
      if (r.success) value.push(r.data);
      else for (const issue of r.error.issues) issues.push({ path: [...path, i, ...issue.path], message: issue.message });
    });
    return issues.length > 0 ? { ok: false, issues } : { ok: true, value };
  });
}

export function object<S extends Record<string, Schema<unknown>>>(
  shape: S,
): Schema<{ [K in keyof S]: S[K] extends Schema<infer T> ? T : never }> {
  type Out = { [K in keyof S]: S[K] extends Schema<infer T> ? T : never };
  return make<Out>((input, path) => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) return invalido("object", input, path);
    const value: Record<string, unknown> = {};
    const issues: Issue[] = [];
    for (const key of Object.keys(shape)) {
      const r = shape[key].safeParse((input as Record<string, unknown>)[key]);
      if (r.success) value[key] = r.data;
      else for (const issue of r.error.issues) issues.push({ path: [...path, key, ...issue.path], message: issue.message });
    }
    return issues.length > 0 ? { ok: false, issues } : { ok: true, value: value as Out };
  });
}
`;

const SCHEMA_LIB = SCHEMA_HEAD + SCHEMA_SOLUTION_BODY;

// ---------------------------------------------------------------------------
// 1. El mini validador, por dentro
// ---------------------------------------------------------------------------

const miniValidador: ExerciseDef = {
  id: "ts-zod-mini-validador",
  title: "El inspector de aduanas: un mini validador",
  language: "ts",
  concepts: ["ts.zod"],
  instructions:
    "Modelo simplificado de Zod (el sandbox no incluye `zod`): `/schema.ts` ya tiene `make`, `tipoDe` y `invalido`. Implementa `string()`, `number()`, `array(item)` y `object(shape)` para que `safeParse` y `parse` validen de verdad. Reglas: (1) un valor incorrecto da un issue `{ path, message }` con el mensaje `Invalid input: expected <esperado>, received <tipoDe(valor)>` (usa `invalido`); `number()` rechaza también NaN. (2) `array` valida cada elemento y el `path` de un error empieza por el índice (`[1]`). (3) `object` valida TODAS las claves del esquema y acumula todos los issues (no se detiene en el primero), anteponiendo la clave al `path`; una clave ausente se trata como `undefined`. (4) `object` devuelve un objeto nuevo solo con las claves del esquema: las desconocidas se descartan. (5) `safeParse` no lanza nunca; `parse` lanza `ValidationError` con los mismos issues. El `as` del código inicial hace que todo «valide»: es la mentira que hay que sustituir.",
  starter: {
    "/schema.ts":
      SCHEMA_HEAD +
      `
// Código inicial: acepta cualquier cosa y finge que es del tipo pedido (la mentira del \`as\`).
export function string(): Schema<string> {
  return make((input) => ({ ok: true, value: input as string }));
}

export function number(): Schema<number> {
  return make((input) => ({ ok: true, value: input as number }));
}

export function array<T>(item: Schema<T>): Schema<T[]> {
  return make((input) => ({ ok: true, value: input as T[] }));
}

export function object<S extends Record<string, Schema<unknown>>>(
  shape: S,
): Schema<{ [K in keyof S]: S[K] extends Schema<infer T> ? T : never }> {
  type Out = { [K in keyof S]: S[K] extends Schema<infer T> ? T : never };
  return make<Out>((input) => ({ ok: true, value: input as Out }));
}
`,
  },
  tests: {
    "/schema.test.ts": `import { string, number, array, object, ValidationError } from "./schema";

describe("primitivos", () => {
  test("string acepta strings y rechaza lo demás con el mensaje esperado", () => {
    expect(string().safeParse("hola")).toEqual({ success: true, data: "hola" });
    expect(string().safeParse(42)).toEqual({
      success: false,
      error: { issues: [{ path: [], message: "Invalid input: expected string, received number" }] },
    });
    const nulo = string().safeParse(null);
    expect(nulo.success ? "" : nulo.error.issues[0].message).toBe("Invalid input: expected string, received null");
    const indef = string().safeParse(undefined);
    expect(indef.success ? "" : indef.error.issues[0].message).toBe("Invalid input: expected string, received undefined");
  });

  test("number rechaza strings y NaN", () => {
    expect(number().safeParse(3.5)).toEqual({ success: true, data: 3.5 });
    const s = number().safeParse("5");
    expect(s.success ? "" : s.error.issues[0].message).toBe("Invalid input: expected number, received string");
    const nan = number().safeParse(NaN);
    expect(nan.success ? "" : nan.error.issues[0].message).toBe("Invalid input: expected number, received NaN");
  });
});

describe("array", () => {
  test("valida cada elemento y el path empieza por el índice", () => {
    expect(array(number()).safeParse([1, 2, 3])).toEqual({ success: true, data: [1, 2, 3] });
    const r = array(number()).safeParse([1, "x", 3, "y"]);
    expect(r.success).toBe(false);
    expect(r.success ? [] : r.error.issues).toEqual([
      { path: [1], message: "Invalid input: expected number, received string" },
      { path: [3], message: "Invalid input: expected number, received string" },
    ]);
  });

  test("un valor que no es array da 'received <tipo>'", () => {
    const r = array(string()).safeParse("abc");
    expect(r.success ? "" : r.error.issues[0].message).toBe("Invalid input: expected array, received string");
  });
});

describe("object", () => {
  const Usuario = object({ id: number(), nombre: string(), tags: array(string()) });

  test("acepta un objeto válido y devuelve una copia sin las claves desconocidas", () => {
    const entrada = { id: 1, nombre: "Ana", tags: ["a"], admin: true };
    const r = Usuario.safeParse(entrada);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toEqual({ id: 1, nombre: "Ana", tags: ["a"] });
      expect(r.data).not.toBe(entrada);
      expect("admin" in r.data).toBe(false);
    }
  });

  test("acumula todos los errores, con el path completo", () => {
    const r = Usuario.safeParse({ id: "1", tags: ["a", 2] });
    expect(r.success ? [] : r.error.issues).toEqual([
      { path: ["id"], message: "Invalid input: expected number, received string" },
      { path: ["nombre"], message: "Invalid input: expected string, received undefined" },
      { path: ["tags", 1], message: "Invalid input: expected string, received number" },
    ]);
  });

  test("anidados: el path es la ruta completa", () => {
    const Pedido = object({ cliente: object({ edad: number() }), lineas: array(object({ qty: number() })) });
    const r = Pedido.safeParse({ cliente: { edad: "x" }, lineas: [{ qty: 1 }, { qty: null }] });
    expect(r.success ? [] : r.error.issues.map((i) => i.path)).toEqual([["cliente", "edad"], ["lineas", 1, "qty"]]);
  });

  test("null, arrays y primitivos no son objetos", () => {
    const msg = (v: unknown) => {
      const r = Usuario.safeParse(v);
      return r.success ? "" : r.error.issues[0].message;
    };
    expect(msg(null)).toBe("Invalid input: expected object, received null");
    expect(msg([])).toBe("Invalid input: expected object, received array");
    expect(msg("x")).toBe("Invalid input: expected object, received string");
  });
});

describe("parse", () => {
  test("devuelve el dato válido", () => {
    expect(number().parse(7)).toBe(7);
  });

  test("lanza ValidationError con los issues, y safeParse nunca lanza", () => {
    const esquema = object({ precio: number() });
    expect(() => esquema.parse({ precio: "19.99" })).toThrow(ValidationError);
    try {
      esquema.parse({ precio: "19.99" });
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect((e as ValidationError).issues).toEqual([
        { path: ["precio"], message: "Invalid input: expected number, received string" },
      ]);
    }
    expect(() => esquema.safeParse(undefined)).not.toThrow();
  });
});
`,
  },
  solution: { "/schema.ts": SCHEMA_LIB },
  hints: [
    "Para un primitivo: si typeof coincide devuelve { ok: true, value: input }; si no, devuelve invalido('string', input, path).",
    "En array y object, llama a item.safeParse / shape[key].safeParse y, si falla, copia sus issues anteponiendo el índice o la clave al path.",
    "No hagas return en el primer error de object: recorre todas las claves y devuelve los issues acumulados al final.",
  ],
};

// ---------------------------------------------------------------------------
// 2. Inferir el tipo desde el esquema
// ---------------------------------------------------------------------------

const MINI_TYPES_HEAD = `export interface Schema<T> {
  parse(input: unknown): T;
}

export declare function string(): Schema<string>;
export declare function number(): Schema<number>;
export declare function array<T>(item: Schema<T>): Schema<T[]>;
`;

const inferirTipos: ExerciseDef = {
  id: "ts-zod-inferir-tipos",
  title: "z.infer a mano: el tipo sale del esquema",
  language: "ts",
  concepts: ["ts.zod"],
  instructions:
    "Modelo simplificado de Zod: en `/mini.ts`, `Schema<T>` es lo que devuelve `parse`. Tienes dos huecos de tipos. (1) En `/infer.ts`, define `Infer<S>` para que dé el tipo T de un `Schema<T>` (como `z.infer`); pista: tipo condicional con `infer`. (2) En `/mini.ts`, `object(shape)` debe devolver un `Schema` cuyo tipo sea un objeto con cada clave de `shape` y el tipo que produce su esquema (hoy devuelve `Schema<unknown>`; pista: tipo mapeado). El cuerpo de las funciones no importa: son `declare`. No uses `any`.",
  starter: {
    "/mini.ts":
      MINI_TYPES_HEAD +
      `
// TODO: el tipo de retorno debe describir el objeto que produce el esquema
export declare function object<S extends Record<string, Schema<unknown>>>(shape: S): Schema<unknown>;
`,
    "/infer.ts": `import type { Schema } from "./mini";

// TODO: extrae T de un Schema<T>
export type Infer<S extends Schema<unknown>> = unknown;
`,
  },
  tests: {
    "/infer.test.ts": `const base = studentFiles();
// Los import van con \\x22 para que el enlazador del runner no los confunda con imports reales.
const imp = (nombres: string, mod: string) => "import " + nombres + " from \\x22" + mod + "\\x22;\\n";
const preludio =
  imp("{ string, number, array, object }", "./mini") +
  imp("type { Infer }", "./infer") +
  "const Usuario = object({ id: number(), nombre: string(), tags: array(string()) });\\n" +
  "type Usuario = Infer<typeof Usuario>;\\n";
const con = (uso: string) => ({ ...base, "/uso.ts": preludio + uso });

test("el tipo inferido acepta datos con la forma del esquema", async () => {
  await expectNoTypeErrors(
    con('const u: Usuario = { id: 1, nombre: "Ana", tags: ["a", "b"] };\\nconst n: number = u.id;\\nconst t: string[] = u.tags;\\nexport { u, n, t };'),
  );
});

test("un valor de tipo equivocado es TS2322", async () => {
  await expectTypeError(con('export const u: Usuario = { id: "1", nombre: "Ana", tags: [] };'), 2322);
});

test("falta una propiedad: TS2741", async () => {
  await expectTypeError(con('export const u: Usuario = { id: 1, nombre: "Ana" };'), 2741);
});

test("una propiedad que no existe en el esquema: TS2353", async () => {
  await expectTypeError(con('export const u: Usuario = { id: 1, nombre: "Ana", tags: [], admin: true };'), 2353);
});

test("Infer funciona con esquemas simples y con arrays", async () => {
  await expectNoTypeErrors(
    con('const a: Infer<typeof Usuario>["tags"] = ["x"];\\nconst b: Infer<ReturnType<typeof number>> = 5;\\nexport { a, b };'),
  );
  await expectTypeError(con('export const c: Infer<ReturnType<typeof number>> = "5";'), 2322);
});

test("no vale rendirse con any", () => {
  for (const [ruta, src] of Object.entries(base)) {
    if (ruta === "/uso.ts") continue;
    expect(src.replace(/\\/\\/.*$/gm, "")).not.toMatch(/\\bany\\b/);
  }
});
`,
  },
  solution: {
    "/mini.ts":
      MINI_TYPES_HEAD +
      `
export declare function object<S extends Record<string, Schema<unknown>>>(
  shape: S,
): Schema<{ [K in keyof S]: S[K] extends Schema<infer T> ? T : never }>;
`,
    "/infer.ts": `import type { Schema } from "./mini";

export type Infer<S extends Schema<unknown>> = S extends Schema<infer T> ? T : never;
`,
  },
  hints: [
    "Infer: S extends Schema<infer T> ? T : never.",
    "En object: un tipo mapeado { [K in keyof S]: ... } y, para cada S[K], vuelve a extraer su T con infer.",
  ],
};

// ---------------------------------------------------------------------------
// 3. fetch + esquema en la frontera
// ---------------------------------------------------------------------------

const HTTP_TYPES = `import type { Issue, Schema } from "./schema";

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export type FetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "network"; message: string }
  | { ok: false; kind: "http"; status: number }
  | { ok: false; kind: "parse"; issues: Issue[] };
`;

const fetchFrontera: ExerciseDef = {
  id: "ts-zod-fetch-frontera",
  title: "fetchJson: validar en la frontera",
  language: "ts",
  concepts: ["ts.api-tipada", "ts.zod"],
  instructions:
    "Con el mini validador de `/schema.ts` (modelo simplificado de Zod; no lo edites), implementa en `/http.ts` `fetchJson(url, schema, fetchImpl)` que NUNCA lanza y devuelve un `FetchResult<T>`. Casos: (1) si `fetchImpl` rechaza: `{ ok: false, kind: \"network\", message }` con el `message` del error; (2) si la respuesta tiene `ok: false`: `{ ok: false, kind: \"http\", status }`; (3) si `json()` rechaza (cuerpo que no es JSON): `{ ok: false, kind: \"parse\", issues: [{ path: [], message: \"La respuesta no es JSON\" }] }`; (4) si el JSON no cumple el esquema: `kind: \"parse\"` con los issues del esquema; (5) si cumple: `{ ok: true, data }` con el dato validado (no el original). El código inicial usa `as T` y por eso «valida» todo; sustitúyelo. Los tipos deben permitir que `r.ok` estreche el resultado y que `r.data` tenga el tipo del esquema.",
  starter: {
    "/schema.ts": SCHEMA_LIB,
    "/http.ts":
      HTTP_TYPES +
      `
export async function fetchJson<T>(url: string, schema: Schema<T>, fetchImpl: FetchLike): Promise<FetchResult<T>> {
  const res = await fetchImpl(url);
  return { ok: true, data: (await res.json()) as T };
}
`,
  },
  tests: {
    "/http.test.ts": `import { fetchJson } from "./http";
import type { FetchLike } from "./http";
import { number, object, string } from "./schema";

const Producto = object({ id: number(), nombre: string(), precio: number() });
const respuesta = (body: unknown, init: { ok?: boolean; status?: number } = {}): FetchLike =>
  async () => ({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body });

test("respuesta válida: ok con el dato validado (sin claves extra)", async () => {
  const body = { id: 42, nombre: "Taza", precio: 19.99, interno: "x" };
  const r = await fetchJson("/api/productos/42", Producto, respuesta(body));
  expect(r).toEqual({ ok: true, data: { id: 42, nombre: "Taza", precio: 19.99 } });
});

test("el caso del ticket: precio como string es kind parse, no un TypeError más tarde", async () => {
  const r = await fetchJson("/api/productos/42", Producto, respuesta({ id: 42, nombre: "Taza", precio: "19.99" }));
  expect(r).toEqual({
    ok: false,
    kind: "parse",
    issues: [{ path: ["precio"], message: "Invalid input: expected number, received string" }],
  });
});

test("estado HTTP de error", async () => {
  const r = await fetchJson("/api/productos/9", Producto, respuesta({ error: "no existe" }, { ok: false, status: 404 }));
  expect(r).toEqual({ ok: false, kind: "http", status: 404 });
});

test("fallo de red: no lanza", async () => {
  const caido: FetchLike = async () => {
    throw new Error("Failed to fetch");
  };
  const r = await fetchJson("/api/x", Producto, caido);
  expect(r).toEqual({ ok: false, kind: "network", message: "Failed to fetch" });
});

test("cuerpo que no es JSON", async () => {
  const roto: FetchLike = async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError("Unexpected token <");
    },
  });
  const r = await fetchJson("/api/x", Producto, roto);
  expect(r).toEqual({ ok: false, kind: "parse", issues: [{ path: [], message: "La respuesta no es JSON" }] });
});

test("no se ejecuta json() si el estado HTTP es de error", async () => {
  let llamado = false;
  const f: FetchLike = async () => ({
    ok: false,
    status: 500,
    json: async () => {
      llamado = true;
      return {};
    },
  });
  await fetchJson("/api/x", Producto, f);
  expect(llamado).toBe(false);
});

test("los tipos: ok estrecha el resultado y data lleva el tipo del esquema", async () => {
  const base = studentFiles();
  const imp = (nombres: string, mod: string) => "import " + nombres + " from \\x22" + mod + "\\x22;\\n";
  const cabecera =
    imp("{ fetchJson }", "./http") + imp("type { FetchLike }", "./http") + imp("{ number, object, string }", "./schema") +
    "declare const f: FetchLike;\\ndeclare function usar(...v: unknown[]): void;\\n" +
    "const Producto = object({ id: number(), nombre: string() });\\n" +
    'const r = await fetchJson("/x", Producto, f);\\n';
  await expectNoTypeErrors({
    ...base,
    "/uso.ts": cabecera + "if (r.ok) { const n: number = r.data.id; const s: string = r.data.nombre.toUpperCase(); usar(n, s); }\\nexport {};",
  });
  await expectTypeError({ ...base, "/uso.ts": cabecera + "if (r.ok) { const m: string = r.data.id; usar(m); }\\nexport {};" }, 2322);
  await expectTypeError({ ...base, "/uso.ts": cabecera + "usar(r.data);\\nexport {};" }, 2339);
});

test("no vale as ni any", () => {
  const src = studentFiles()["/http.ts"].replace(/\\/\\/.*$/gm, "");
  expect(src).not.toMatch(/\\bas\\s+(?:any|T)\\b/);
  expect(src).not.toMatch(/:\\s*any\\b/);
});
`,
  },
  solution: {
    "/schema.ts": SCHEMA_LIB,
    "/http.ts":
      HTTP_TYPES +
      `
export async function fetchJson<T>(url: string, schema: Schema<T>, fetchImpl: FetchLike): Promise<FetchResult<T>> {
  let res;
  try {
    res = await fetchImpl(url);
  } catch (e) {
    return { ok: false, kind: "network", message: e instanceof Error ? e.message : String(e) };
  }
  if (!res.ok) return { ok: false, kind: "http", status: res.status };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, kind: "parse", issues: [{ path: [], message: "La respuesta no es JSON" }] };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false, kind: "parse", issues: parsed.error.issues };
  return { ok: true, data: parsed.data };
}
`,
  },
  hints: [
    "Envuelve cada paso que puede fallar (fetchImpl, json) en su propio try/catch y devuelve el kind correspondiente.",
    "Declara el cuerpo como unknown y pásalo por schema.safeParse; devuelve parsed.data, no el cuerpo original.",
  ],
};

// ---------------------------------------------------------------------------
// 4. localStorage con esquema
// ---------------------------------------------------------------------------

const storage: ExerciseDef = {
  id: "ts-zod-storage-validado",
  title: "Leer localStorage sin fiarse de él",
  language: "ts",
  concepts: ["ts.api-tipada", "ts.zod"],
  instructions:
    "Con el mini validador de `/schema.ts` (modelo simplificado de Zod; no lo edites), implementa en `/storage.ts` `leerGuardado(storage, clave, schema, porDefecto)`: devuelve el valor guardado si existe, es JSON válido Y cumple el esquema; en cualquier otro caso devuelve `porDefecto` (clave ausente, JSON roto, datos con otra forma). Debe devolver el dato validado por el esquema (sin claves desconocidas) y no lanzar nunca. Después `guardar(storage, clave, schema, valor)`: comprueba `valor` con `schema.parse` (que lanza si no cumple) y solo entonces escribe `JSON.stringify(valor)`. Recuerda que `JSON.parse(null)` no falla: da `null`.",
  starter: {
    "/schema.ts": SCHEMA_LIB,
    "/storage.ts": `import type { Schema } from "./schema";

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function leerGuardado<T>(storage: StorageLike, clave: string, schema: Schema<T>, porDefecto: T): T {
  const texto = storage.getItem(clave);
  return JSON.parse(texto as string) as T;
}

export function guardar<T>(storage: StorageLike, clave: string, schema: Schema<T>, valor: T): void {
  storage.setItem(clave, JSON.stringify(valor));
}
`,
  },
  tests: {
    "/storage.test.ts": `import { guardar, leerGuardado } from "./storage";
import type { StorageLike } from "./storage";
import { array, number, object, string } from "./schema";

const Prefs = object({ tema: string(), tamano: number() });
const porDefecto = { tema: "claro", tamano: 14 };

function memoria(inicial: Record<string, string> = {}): StorageLike & { datos: Record<string, string> } {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => {
      datos[k] = v;
    },
  };
}

describe("leerGuardado", () => {
  test("devuelve lo guardado cuando es válido", () => {
    const s = memoria({ prefs: JSON.stringify({ tema: "oscuro", tamano: 16 }) });
    expect(leerGuardado(s, "prefs", Prefs, porDefecto)).toEqual({ tema: "oscuro", tamano: 16 });
  });

  test("clave ausente: porDefecto (JSON.parse(null) daría null, no error)", () => {
    expect(leerGuardado(memoria(), "prefs", Prefs, porDefecto)).toBe(porDefecto);
  });

  test("JSON roto: porDefecto, sin lanzar", () => {
    const s = memoria({ prefs: "{tema:" });
    expect(leerGuardado(s, "prefs", Prefs, porDefecto)).toBe(porDefecto);
  });

  test("JSON válido con otra forma (datos viejos): porDefecto", () => {
    const s = memoria({ prefs: JSON.stringify({ theme: "dark", size: "16" }) });
    expect(leerGuardado(s, "prefs", Prefs, porDefecto)).toBe(porDefecto);
    const n = memoria({ prefs: "null" });
    expect(leerGuardado(n, "prefs", Prefs, porDefecto)).toBe(porDefecto);
  });

  test("devuelve el dato validado: las claves desconocidas no pasan", () => {
    const s = memoria({ prefs: JSON.stringify({ tema: "oscuro", tamano: 16, admin: true }) });
    const r = leerGuardado(s, "prefs", Prefs, porDefecto);
    expect(r).toEqual({ tema: "oscuro", tamano: 16 });
    expect("admin" in r).toBe(false);
  });

  test("funciona con otros esquemas", () => {
    const s = memoria({ ids: "[1,2,3]" });
    expect(leerGuardado(s, "ids", array(number()), [])).toEqual([1, 2, 3]);
    const malo = memoria({ ids: '[1,"2"]' });
    expect(leerGuardado(malo, "ids", array(number()), [0])).toEqual([0]);
  });
});

describe("guardar", () => {
  test("escribe el JSON de un valor válido", () => {
    const s = memoria();
    guardar(s, "prefs", Prefs, { tema: "oscuro", tamano: 18 });
    expect(JSON.parse(s.datos.prefs)).toEqual({ tema: "oscuro", tamano: 18 });
  });

  test("un valor inválido lanza y no escribe nada", () => {
    const s = memoria();
    const malo = { tema: "oscuro", tamano: "grande" } as unknown as { tema: string; tamano: number };
    expect(() => guardar(s, "prefs", Prefs, malo)).toThrow();
    expect(s.datos).toEqual({});
  });
});
`,
  },
  solution: {
    "/schema.ts": SCHEMA_LIB,
    "/storage.ts": `import type { Schema } from "./schema";

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function leerGuardado<T>(storage: StorageLike, clave: string, schema: Schema<T>, porDefecto: T): T {
  const texto = storage.getItem(clave);
  if (texto === null) return porDefecto;
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    return porDefecto;
  }
  const r = schema.safeParse(valor);
  return r.success ? r.data : porDefecto;
}

export function guardar<T>(storage: StorageLike, clave: string, schema: Schema<T>, valor: T): void {
  schema.parse(valor);
  storage.setItem(clave, JSON.stringify(valor));
}
`,
  },
  hints: [
    "Comprueba primero texto === null y devuelve porDefecto antes de llamar a JSON.parse.",
    "En guardar, schema.parse(valor) ya lanza si no cumple: llámalo antes de setItem.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniValidador, inferirTipos, fetchFrontera, storage];
