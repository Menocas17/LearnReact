import type { ExerciseDef } from "@/content/types";

/** A + B) Clase genérica con pruebas de ejecución y de tipos. */
export const stackGenerico: ExerciseDef = {
  id: "genericos-stack",
  title: "Una pila genérica",
  language: "ts",
  concepts: ["ts.genericos"],
  instructions:
    "En el ticket, `useHistorial` guardaba pantallas visitadas en un `any[]`. Escribe la clase genérica `Stack<T>` (sin usar `any`) con: `push(item: T): void`, `pop(): T | undefined` (saca y devuelve el último; `undefined` si está vacía), `peek(): T | undefined` (devuelve el último sin sacarlo) y la propiedad de solo lectura `size: number` (como getter). Los tests comprueban el comportamiento en ejecución y que el compilador rechace `push` con un tipo equivocado.",
  starter: {
    "/stack.ts": `// Completa la clase genérica. No uses \`any\`.
export class Stack<T> {
  // Guarda los elementos y expón push, pop, peek y size.
}
`,
  },
  tests: {
    "/stack.test.ts": `import { Stack } from "./stack";
const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("Stack en ejecución", () => {
  test("push, pop y size (LIFO)", () => {
    const s = new Stack<number>();
    expect(s.size).toBe(0);
    s.push(1);
    s.push(2);
    s.push(3);
    expect(s.size).toBe(3);
    expect(s.pop()).toBe(3);
    expect(s.pop()).toBe(2);
    expect(s.size).toBe(1);
  });

  test("peek no saca el elemento", () => {
    const s = new Stack<string>();
    s.push("a");
    s.push("b");
    expect(s.peek()).toBe("b");
    expect(s.size).toBe(2);
  });

  test("pila vacía: pop y peek devuelven undefined", () => {
    const s = new Stack<string>();
    expect(s.pop()).toBeUndefined();
    expect(s.peek()).toBeUndefined();
    expect(s.size).toBe(0);
  });

  test("cada instancia tiene sus propios elementos", () => {
    const a = new Stack<number>();
    const b = new Stack<number>();
    a.push(1);
    expect(b.size).toBe(0);
  });
});

describe("Stack en tipos", () => {
  test("no usa any", () => {
    expect(studentFiles()["/stack.ts"]).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("push exige T y pop devuelve T | undefined", async () => {
    const uso = [
      imp("{ Stack }", "./stack"),
      "const s = new Stack<number>();",
      "s.push(1);",
      "// @ts-expect-error: un string no es number",
      's.push("x");',
      "const cima: number | undefined = s.pop();",
      "// @ts-expect-error: pop puede devolver undefined",
      "const n: number = s.pop();",
      "const t = new Stack<string>();",
      "const m: string | undefined = t.peek();",
      "export { cima, n, m };",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
  });

  test("size es de solo lectura", async () => {
    const uso = [
      imp("{ Stack }", "./stack"),
      "const s = new Stack<number>();",
      "s.size = 3;",
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2540);
  });
});
`,
  },
  solution: {
    "/stack.ts": `export class Stack<T> {
  private items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  pop(): T | undefined {
    return this.items.pop();
  }

  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  get size(): number {
    return this.items.length;
  }
}
`,
  },
  hints: [
    "Un campo privado `items: T[]` y cada método usa `T` en su firma.",
    "`pop` y `peek` devuelven `T | undefined`: el array puede estar vacío.",
    "Un getter sin setter (`get size()`) es de solo lectura para el compilador.",
  ],
};

/** A + B) Función genérica con inferencia comprobada por el compilador. */
export const groupByGenerico: ExerciseDef = {
  id: "genericos-group-by",
  title: "groupBy con tipos de verdad",
  language: "ts",
  concepts: ["ts.genericos", "ts.utility-types"],
  instructions:
    "Implementa `groupBy` para agrupar los pedidos del panel por estado. Recibe una lista (`readonly T[]`) y una función `getKey(item: T): K` con `K extends PropertyKey`, y devuelve un objeto de tipo `Partial<Record<K, T[]>>` con los elementos agrupados por clave, en orden. Sin `any`: el tipo de `K` debe inferirse del callback, de modo que agrupar por un campo `\"nuevo\" | \"enviado\"` dé un resultado con exactamente esas dos claves opcionales.",
  starter: {
    "/group-by.ts": `// Sustituye los \`any\` por parámetros de tipo.
export function groupBy(items: readonly any[], getKey: (item: any) => any): any {
  return {};
}
`,
  },
  tests: {
    "/group-by.test.ts": `import { groupBy } from "./group-by";
const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("groupBy en ejecución", () => {
  test("agrupa por la clave y conserva el orden", () => {
    const out = groupBy([1, 2, 3, 4, 5], (n) => (n % 2 === 0 ? "par" : "impar"));
    expect(out).toEqual({ impar: [1, 3, 5], par: [2, 4] });
  });

  test("claves numéricas y lista vacía", () => {
    expect(groupBy(["a", "bb", "cc", "d"], (s) => s.length)).toEqual({ 1: ["a", "d"], 2: ["bb", "cc"] });
    expect(groupBy([], () => "x")).toEqual({});
  });

  test("las claves sin elementos no existen", () => {
    const out = groupBy([{ e: "nuevo" }], (p) => p.e);
    expect(out.enviado).toBeUndefined();
    expect(Object.keys(out)).toEqual(["nuevo"]);
  });
});

describe("groupBy en tipos", () => {
  test("no usa any", () => {
    expect(studentFiles()["/group-by.ts"]).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("K se infiere del callback y el resultado es Partial<Record<K, T[]>>", async () => {
    const uso = [
      imp("{ groupBy }", "./group-by"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      'type Estado = "nuevo" | "enviado";',
      "interface Pedido { id: number; estado: Estado }",
      "declare const pedidos: readonly Pedido[];",
      "const porEstado = groupBy(pedidos, (p) => p.estado);",
      "export type T1 = Expect<Equal<typeof porEstado, Partial<Record<Estado, Pedido[]>>>>;",
      "const nuevos: Pedido[] | undefined = porEstado.nuevo;",
      "// @ts-expect-error: puede ser undefined",
      "porEstado.nuevo.length;",
      "// @ts-expect-error: 'otro' no es un estado",
      "porEstado.otro;",
      "const porLongitud = groupBy(['a', 'bb'], (s) => s.length);",
      "export type T2 = Expect<Equal<typeof porLongitud, Partial<Record<number, string[]>>>>;",
      "export { nuevos };",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
  });

  test("K debe ser una clave de objeto válida", async () => {
    const uso = [
      imp("{ groupBy }", "./group-by"),
      "groupBy([1, 2], () => ({ a: 1 }));",
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322);
  });
});
`,
  },
  solution: {
    "/group-by.ts": `export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  getKey: (item: T) => K,
): Partial<Record<K, T[]>> {
  const out: Partial<Record<K, T[]>> = {};
  for (const item of items) {
    const key = getKey(item);
    (out[key] ??= []).push(item);
  }
  return out;
}
`,
  },
  hints: [
    "Dos parámetros de tipo: `T` para los elementos y `K extends PropertyKey` para la clave.",
    "`T` aparece en `items` y en `getKey`; `K` aparece en `getKey` y en el retorno: los dos relacionan tipos.",
    "`(out[key] ??= []).push(item)` crea el array la primera vez.",
  ],
};

/** B) Derivar tipos con utility types en lugar de copiarlos. */
export const derivarTipos: ExerciseDef = {
  id: "utility-derivar-tipos",
  title: "Deriva los tipos del formulario",
  language: "ts",
  concepts: ["ts.utility-types"],
  instructions:
    "El formulario de usuarios tenía copiados a mano los campos de `Usuario` y se desincronizó. Edita `/tipos.ts` (no `/api.ts`) y sustituye cada `never` por un tipo derivado con utility types, sin repetir nombres de campos: `NuevoUsuario` (un `Usuario` sin `id` ni `creadoEn`), `CambiosUsuario` (lo mismo, pero con todos los campos opcionales), `ResumenUsuario` (solo `id` y `nombre`), `UsuarioCargado` (lo que devuelve `cargarUsuario` una vez resuelta la promesa y sin `null`) y `ArgsCarga` (la tupla de parámetros de `cargarUsuario`).",
  starter: {
    "/api.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  creadoEn: Date;
}

export async function cargarUsuario(id: number, incluirBajas = false): Promise<Usuario | null> {
  return id > 0 && incluirBajas !== undefined ? { id, nombre: "Ana", email: "ana@example.com", creadoEn: new Date(0) } : null;
}
`,
    "/tipos.ts": `import type { Usuario, cargarUsuario } from "./api";

export type NuevoUsuario = never;
export type CambiosUsuario = never;
export type ResumenUsuario = never;
export type UsuarioCargado = never;
export type ArgsCarga = never;
`,
  },
  tests: {
    "/tipos.test.ts": `const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("tipos derivados", () => {
  const origen = () => studentFiles()["/tipos.ts"];

  test("no usa any ni repite nombres de campo", () => {
    expect(origen()).not.toMatch(/(:|<|as)\\s*any\\b/);
    expect(origen()).not.toMatch(/\\b(nombre|email|creadoEn|id)\\s*[?]?:/);
  });

  test("usa utility types", () => {
    expect(origen()).toMatch(/\\b(Omit|Pick)</);
    expect(origen()).toMatch(/\\bPartial</);
    expect(origen()).toMatch(/\\b(Awaited|ReturnType)</);
    expect(origen()).toMatch(/\\bParameters</);
  });

  test("los tipos coinciden con lo esperado", async () => {
    const casos = [
      imp("type { NuevoUsuario, CambiosUsuario, ResumenUsuario, UsuarioCargado, ArgsCarga }", "./tipos"),
      imp("type { Usuario }", "./api"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      "export type T1 = Expect<Equal<NuevoUsuario, { nombre: string; email: string }>>;",
      "export type T2 = Expect<Equal<CambiosUsuario, { nombre?: string; email?: string }>>;",
      "export type T3 = Expect<Equal<ResumenUsuario, { id: number; nombre: string }>>;",
      "export type T4 = Expect<Equal<UsuarioCargado, Usuario>>;",
      "export type T5 = Expect<Equal<ArgsCarga, [id: number, incluirBajas?: boolean]>>;",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/casos.ts": casos });
  });

  test("NuevoUsuario no admite id y CambiosUsuario admite un objeto vacío", async () => {
    const malo = [
      imp("type { NuevoUsuario, CambiosUsuario }", "./tipos"),
      'export const a: NuevoUsuario = { nombre: "x", email: "y", id: 1 };',
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/malo.ts": malo }, 2353);
    const bueno = [
      imp("type { CambiosUsuario }", "./tipos"),
      "export const c: CambiosUsuario = {};",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/bueno.ts": bueno });
  });
});
`,
  },
  solution: {
    "/api.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  creadoEn: Date;
}

export async function cargarUsuario(id: number, incluirBajas = false): Promise<Usuario | null> {
  return id > 0 && incluirBajas !== undefined ? { id, nombre: "Ana", email: "ana@example.com", creadoEn: new Date(0) } : null;
}
`,
    "/tipos.ts": `import type { Usuario, cargarUsuario } from "./api";

export type NuevoUsuario = Omit<Usuario, "id" | "creadoEn">;
export type CambiosUsuario = Partial<NuevoUsuario>;
export type ResumenUsuario = Pick<Usuario, "id" | "nombre">;
export type UsuarioCargado = NonNullable<Awaited<ReturnType<typeof cargarUsuario>>>;
export type ArgsCarga = Parameters<typeof cargarUsuario>;
`,
  },
  hints: [
    "`Omit<Usuario, \"id\" | \"creadoEn\">` quita campos; `Pick` elige campos.",
    "`CambiosUsuario` puede construirse sobre `NuevoUsuario` con `Partial`.",
    "Para el retorno de una función asíncrona: `Awaited<ReturnType<typeof f>>`, y `NonNullable` quita `null`.",
  ],
};

/** B) Endurecer tipos: los @ts-expect-error deben convertirse en errores reales. */
export const endurecerTipos: ExerciseDef = {
  id: "utility-endurecer-tipos",
  title: "Que los errores esperados sean errores",
  language: "ts",
  concepts: ["ts.utility-types"],
  instructions:
    "Cada `// @ts-expect-error` de este archivo afirma que la línea siguiente es un error de tipos, y si no lo es, TypeScript protesta (TS2578, «directiva sin usar»). Ahora mismo los tres tipos son demasiado laxos y los tres errores esperados no se producen. Cambia SOLO las definiciones de `Permisos`, `OpcionesFinales` y `AjustesBloqueados` (usa `Record`, `Required` y `Readonly`) para que el archivo compile sin errores y cada directiva siga siendo necesaria. No borres los comentarios.",
  starter: {
    "/permisos.ts": `export type Rol = "admin" | "editor" | "lector";

// 1) Debe exigir una entrada por cada rol (y rechazar claves que no son roles).
export type Permisos = Record<string, boolean>;
export const permisos: Permisos = { admin: true, editor: true, lector: false };
// @ts-expect-error falta la clave "lector"
export const incompleto: Permisos = { admin: true, editor: true };

// 2) Una vez resueltas las opciones, ninguna puede faltar.
export interface Opciones {
  tema?: "claro" | "oscuro";
  paginas?: number;
}
export type OpcionesFinales = Opciones;
export const finales: OpcionesFinales = { tema: "claro", paginas: 10 };
// @ts-expect-error falta "paginas"
export const sinPaginas: OpcionesFinales = { tema: "claro" };

// 3) Los ajustes bloqueados no se pueden reasignar.
export type Ajustes = { idioma: string; zona: string };
export type AjustesBloqueados = Ajustes;
export const bloqueados: AjustesBloqueados = { idioma: "es", zona: "UTC" };
// @ts-expect-error propiedad de solo lectura
bloqueados.idioma = "en";
`,
  },
  tests: {
    "/permisos.test.ts": `const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("tipos más estrictos", () => {
  const origen = () => studentFiles()["/permisos.ts"];

  test("el archivo compila: cada @ts-expect-error es un error real", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("las tres directivas y las definiciones siguen en su sitio", () => {
    expect(origen().match(/@ts-expect-error/g)?.length).toBe(3);
    expect(origen()).toMatch(/interface Opciones\\s*\\{[^}]*tema\\?:[^}]*paginas\\?:/);
    expect(origen()).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("Permisos solo admite los roles", async () => {
    const uso = [
      imp("{ permisos }", "./permisos"),
      "export const x = permisos.root;",
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2339);
  });

  test("con OpcionesFinales, paginas es number sin undefined", async () => {
    const uso = [
      imp("{ finales }", "./permisos"),
      "export const n: number = finales.paginas;",
      "export const t: 'claro' | 'oscuro' = finales.tema;",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
  });
});
`,
  },
  solution: {
    "/permisos.ts": `export type Rol = "admin" | "editor" | "lector";

// 1) Debe exigir una entrada por cada rol (y rechazar claves que no son roles).
export type Permisos = Record<Rol, boolean>;
export const permisos: Permisos = { admin: true, editor: true, lector: false };
// @ts-expect-error falta la clave "lector"
export const incompleto: Permisos = { admin: true, editor: true };

// 2) Una vez resueltas las opciones, ninguna puede faltar.
export interface Opciones {
  tema?: "claro" | "oscuro";
  paginas?: number;
}
export type OpcionesFinales = Required<Opciones>;
export const finales: OpcionesFinales = { tema: "claro", paginas: 10 };
// @ts-expect-error falta "paginas"
export const sinPaginas: OpcionesFinales = { tema: "claro" };

// 3) Los ajustes bloqueados no se pueden reasignar.
export type Ajustes = { idioma: string; zona: string };
export type AjustesBloqueados = Readonly<Ajustes>;
export const bloqueados: AjustesBloqueados = { idioma: "es", zona: "UTC" };
// @ts-expect-error propiedad de solo lectura
bloqueados.idioma = "en";
`,
  },
  hints: [
    "`Record<Rol, boolean>` exige todas las claves de la unión; `Record<string, boolean>` acepta cualquiera.",
    "`Required<Opciones>` quita los `?` de todas las propiedades.",
    "`Readonly<Ajustes>` marca las propiedades como `readonly`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [stackGenerico, groupByGenerico, derivarTipos, endurecerTipos];
