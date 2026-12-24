import type { ExerciseDef } from "@/content/types";

const migrarAStrict: ExerciseDef = {
  id: "ts-cfg-migrar-a-strict",
  title: "Hacer que el módulo compile con strict",
  language: "ts",
  concepts: ["ts.tsconfig"],
  instructions:
    "El PR de `strict` llenó `/usuarios.ts` de errores. Haz que compile con `strict` (el modo por defecto del comprobador de estos ejercicios) SIN usar `any`, aserciones `as`, el operador `!` ni comentarios `@ts-ignore`/`@ts-expect-error`, cambiando la firma o el cuerpo donde haga falta. Comportamiento exigido: `nombreCorto(u)` devuelve la primera palabra de `u.nombre`; `buscar` devuelve el usuario o `undefined` (el tipo de retorno debe decirlo); `dominio(u)` devuelve lo que hay tras la `@` del correo, o `\"\"` si no tiene correo; `Sesion.usuario` empieza sin valor (`undefined`) y `iniciar` lo asigna; `leerNombre(texto)` devuelve el campo `nombre` del JSON si es una cadena y `\"\"` en cualquier otro caso (JSON inválido o sin `nombre`).",
  starter: {
    "/usuarios.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
}

export function nombreCorto(u) {
  return u.nombre.split(" ")[0];
}

export function buscar(usuarios: Usuario[], id: number): Usuario {
  return usuarios.find((u) => u.id === id);
}

export function dominio(u: Usuario): string {
  return u.email.split("@")[1];
}

export class Sesion {
  usuario: Usuario;
  iniciar(u: Usuario) {
    this.usuario = u;
  }
}

export function leerNombre(texto: string): string {
  try {
    return JSON.parse(texto).nombre;
  } catch (e) {
    return e.message;
  }
}
`,
  },
  tests: {
    "/usuarios.test.ts": `import { nombreCorto, buscar, dominio, Sesion, leerNombre } from "./usuarios";

const DESDE = "fr" + "om";
const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": "import { buscar, Sesion } " + DESDE + ' "./usuarios";\\n' + cuerpo,
});

const ana = { id: 1, nombre: "Ana María", email: "ana@tienda.es" };
const luis = { id: 2, nombre: "Luis" };

test("nombreCorto devuelve la primera palabra", () => {
  expect(nombreCorto(ana)).toBe("Ana");
  expect(nombreCorto(luis)).toBe("Luis");
});

test("buscar devuelve el usuario o undefined", () => {
  expect(buscar([ana, luis], 2)).toBe(luis);
  expect(buscar([ana, luis], 99)).toBeUndefined();
});

test("dominio con y sin correo", () => {
  expect(dominio(ana)).toBe("tienda.es");
  expect(dominio(luis)).toBe("");
});

test("Sesion empieza sin usuario", () => {
  const s = new Sesion();
  expect(s.usuario).toBeUndefined();
  s.iniciar(ana);
  expect(s.usuario).toBe(ana);
});

test("leerNombre", () => {
  expect(leerNombre('{"nombre":"Ana"}')).toBe("Ana");
  expect(leerNombre("no es json")).toBe("");
  expect(leerNombre("{}")).toBe("");
  expect(leerNombre('{"nombre":5}')).toBe("");
});

test("el tipo de buscar admite undefined (usar el resultado sin comprobar da error)", async () => {
  const d = await diagnostics(uso("export const n = buscar([], 1).nombre;\\n"));
  expect(d.some((x) => x.code === 18048 || x.code === 2532)).toBe(true);
});

test("Sesion.usuario puede ser undefined (leerlo sin comprobar da error)", async () => {
  const d = await diagnostics(uso("export const n = new Sesion().usuario.nombre;\\n"));
  expect(d.some((x) => x.code === 18048 || x.code === 2532)).toBe(true);
});

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("no usa any, as, ! ni directivas ts-", () => {
  const src = studentFiles()["/usuarios.ts"].replace(/\\/\\*[\\s\\S]*?\\*\\//g, "").split("\\n").filter((l) => !l.trim().startsWith("//") || /@ts-/.test(l)).join("\\n");
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\bas\\s+(?!const\\b)/);
  expect(src).not.toMatch(/@ts-/);
  expect(src).not.toMatch(/[\\w)\\]]!(?!=)[.\\[)]/);
});
`,
  },
  solution: {
    "/usuarios.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
}

export function nombreCorto(u: Usuario): string {
  return u.nombre.split(" ")[0] ?? "";
}

export function buscar(usuarios: Usuario[], id: number): Usuario | undefined {
  return usuarios.find((u) => u.id === id);
}

export function dominio(u: Usuario): string {
  return u.email?.split("@")[1] ?? "";
}

export class Sesion {
  usuario: Usuario | undefined;
  iniciar(u: Usuario) {
    this.usuario = u;
  }
}

export function leerNombre(texto: string): string {
  try {
    const dato: unknown = JSON.parse(texto);
    if (typeof dato === "object" && dato !== null && "nombre" in dato && typeof dato.nombre === "string") {
      return dato.nombre;
    }
    return "";
  } catch {
    return "";
  }
}
`,
  },
  hints: [
    "Anota el parámetro de `nombreCorto` con `Usuario`.",
    "`Usuario | undefined` y `email?.split(...)` con `?? \"\"`.",
    "`JSON.parse` devuelve `any`: guárdalo en una variable `unknown` y estréchalo con `typeof` e `in`.",
  ],
};

const leerConIndice: ExerciseDef = {
  id: "ts-cfg-leer-con-indice",
  title: "Leer por índice como con noUncheckedIndexedAccess",
  language: "ts",
  concepts: ["ts.tsconfig"],
  instructions:
    "SIMULACIÓN: el runner de ejercicios solo permite activar o desactivar `strict`, no `noUncheckedIndexedAccess`, así que aquí modelamos el comportamiento de la opción con un helper: `leer(xs, i)` devuelve `T | undefined`. Con la opción real activada, `xs[i]` ya tendría ese tipo y tendrías que gestionarlo igual. Reescribe `ultimo(nombres)` (devuelve el último nombre en mayúsculas, o `\"NADIE\"` si la lista está vacía) y `segundo(nombres)` (el segundo nombre tal cual, o `\"\"` si no hay) usando `leer` y sin acceder a `nombres[...]` con corchetes.",
  starter: {
    "/lista.ts": `export function leer<T>(xs: readonly T[], i: number): T | undefined {
  return xs[i];
}

export function ultimo(nombres: string[]): string {
  return nombres[nombres.length - 1].toUpperCase();
}

export function segundo(nombres: string[]): string {
  return nombres[1];
}
`,
  },
  tests: {
    "/lista.test.ts": `import { leer, ultimo, segundo } from "./lista";

test("ultimo", () => {
  expect(ultimo(["Ana", "Luis"])).toBe("LUIS");
  expect(ultimo([])).toBe("NADIE");
});

test("segundo", () => {
  expect(segundo(["Ana", "Luis", "Eva"])).toBe("Luis");
  expect(segundo(["Ana"])).toBe("");
  expect(segundo([])).toBe("");
});

test("leer sigue devolviendo undefined fuera de rango", () => {
  expect(leer(["a"], 3)).toBeUndefined();
  expect(leer(["a"], 0)).toBe("a");
});

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("el resultado de leer exige gestionar undefined", async () => {
  const d = await diagnostics({
    ...studentFiles(),
    "/uso.ts": "import { leer } " + "fr" + "om" + ' "./lista";\\nexport const s: string = leer(["a"], 0);\\n',
  });
  expect(d.some((x) => x.code === 2322)).toBe(true);
});

test("ultimo y segundo no leen con corchetes sobre nombres", () => {
  const src = studentFiles()["/lista.ts"];
  expect(src).not.toMatch(/\\bnombres\\s*\\[/);
});
`,
  },
  solution: {
    "/lista.ts": `export function leer<T>(xs: readonly T[], i: number): T | undefined {
  return xs[i];
}

export function ultimo(nombres: string[]): string {
  return leer(nombres, nombres.length - 1)?.toUpperCase() ?? "NADIE";
}

export function segundo(nombres: string[]): string {
  return leer(nombres, 1) ?? "";
}
`,
  },
  hints: ["`leer(nombres, nombres.length - 1)` puede ser `undefined`: usa `?.` y `??`."],
};

const flagsActivas: ExerciseDef = {
  id: "ts-cfg-flags-activas",
  title: "Qué opciones de strict quedan activas",
  language: "ts",
  concepts: ["ts.tsconfig"],
  instructions:
    "MODELO SIMPLIFICADO de cómo el compilador (5.9.3) resuelve la familia `strict`; no lee ficheros ni `extends`. `FLAGS_STRICT` ya lista las nueve opciones. Implementa `flagsActivas(opciones)`, que recibe el objeto `compilerOptions` (con `strict` y, opcionalmente, cualquiera de las nueve) y devuelve un objeto con las nueve opciones y un booleano en cada una: si la opción viene explícita, su valor; si no, el valor de `strict` (`false` si `strict` tampoco viene). Las claves del resultado van en el orden de `FLAGS_STRICT`.",
  starter: {
    "/flags.ts": `export const FLAGS_STRICT = [
  "noImplicitAny",
  "strictNullChecks",
  "strictFunctionTypes",
  "strictBindCallApply",
  "strictPropertyInitialization",
  "strictBuiltinIteratorReturn",
  "noImplicitThis",
  "useUnknownInCatchVariables",
  "alwaysStrict",
] as const;

export type FlagStrict = (typeof FLAGS_STRICT)[number];

export type Opciones = { strict?: boolean } & Partial<Record<FlagStrict, boolean>>;

export function flagsActivas(opciones: Opciones): Record<FlagStrict, boolean> {
  // Por ahora ignora las opciones explícitas
  const out = {} as Record<FlagStrict, boolean>;
  for (const f of FLAGS_STRICT) out[f] = opciones.strict ?? false;
  return out;
}
`,
  },
  tests: {
    "/flags.test.ts": `import { FLAGS_STRICT, flagsActivas } from "./flags";

test("sin nada: todo apagado (strict es false por defecto en 5.9)", () => {
  const r = flagsActivas({});
  expect(Object.keys(r)).toEqual([...FLAGS_STRICT]);
  expect(Object.values(r).every((v) => v === false)).toBe(true);
});

test("strict true enciende las nueve", () => {
  expect(Object.values(flagsActivas({ strict: true })).every((v) => v === true)).toBe(true);
});

test("una opción explícita a false gana sobre strict", () => {
  const r = flagsActivas({ strict: true, strictNullChecks: false });
  expect(r.strictNullChecks).toBe(false);
  expect(r.noImplicitAny).toBe(true);
  expect(Object.values(r).filter((v) => v === false)).toHaveLength(1);
});

test("una opción explícita a true gana sobre strict false", () => {
  const r = flagsActivas({ strict: false, noImplicitThis: true });
  expect(r.noImplicitThis).toBe(true);
  expect(Object.values(r).filter((v) => v === true)).toHaveLength(1);
});

test("sin strict, solo las opciones explícitas", () => {
  const r = flagsActivas({ noImplicitAny: true, alwaysStrict: true });
  expect(Object.entries(r).filter(([, v]) => v).map(([k]) => k)).toEqual(["noImplicitAny", "alwaysStrict"]);
});

test("el resultado tiene un booleano por opción, nunca undefined", () => {
  const r = flagsActivas({ strict: true, useUnknownInCatchVariables: false });
  for (const f of FLAGS_STRICT) expect(typeof r[f]).toBe("boolean");
});
`,
  },
  solution: {
    "/flags.ts": `export const FLAGS_STRICT = [
  "noImplicitAny",
  "strictNullChecks",
  "strictFunctionTypes",
  "strictBindCallApply",
  "strictPropertyInitialization",
  "strictBuiltinIteratorReturn",
  "noImplicitThis",
  "useUnknownInCatchVariables",
  "alwaysStrict",
] as const;

export type FlagStrict = (typeof FLAGS_STRICT)[number];

export type Opciones = { strict?: boolean } & Partial<Record<FlagStrict, boolean>>;

export function flagsActivas(opciones: Opciones): Record<FlagStrict, boolean> {
  const base = opciones.strict ?? false;
  const out = {} as Record<FlagStrict, boolean>;
  for (const f of FLAGS_STRICT) out[f] = opciones[f] ?? base;
  return out;
}
`,
  },
  hints: ["Para cada opción: \`opciones[f] ?? base\`, donde \`base\` es \`strict\` (o \`false\`)."],
};

const soloEnStrict: ExerciseDef = {
  id: "ts-cfg-solo-en-strict",
  title: "Un código que solo falla con strict",
  language: "ts",
  concepts: ["ts.tsconfig"],
  instructions:
    "Implementa `largo(s: string | null): number`, que devuelve la longitud de `s` y se puede llamar con una cadena (`largo(\"hola\")` es `4`). Hazlo de forma que el código COMPILE sin errores con `strict: false` pero dé el error TS18047 (`s` puede ser `null`) con `strict: true`. Es decir, accede a `s.length` sin comprobar si es `null`: justo lo que `strictNullChecks` impide.",
  starter: {
    "/largo.ts": `export function largo(s: string | null): number {
  return s === null ? 0 : s.length;
}
`,
  },
  tests: {
    "/largo.test.ts": `import { largo } from "./largo";

test("largo de una cadena", () => {
  expect(largo("hola")).toBe(4);
  expect(largo("")).toBe(0);
});

test("compila sin strict", async () => {
  const d = await diagnostics(studentFiles(), { strict: false });
  expect(d).toEqual([]);
});

test("con strict da TS18047", async () => {
  await expectTypeError(studentFiles(), 18047);
});

test("la firma sigue aceptando null", async () => {
  const f = studentFiles()["/largo.ts"];
  expect(f).toMatch(/s:\\s*string\\s*\\|\\s*null/);
});
`,
  },
  solution: {
    "/largo.ts": `export function largo(s: string | null): number {
  return s.length;
}
`,
  },
  hints: ["Con `strictNullChecks` apagado, `string | null` se comporta como `string`."],
};

export const ejercicios: readonly ExerciseDef[] = [migrarAStrict, leerConIndice, flagsActivas, soloEnStrict];
