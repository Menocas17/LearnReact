import type { ExerciseDef } from "@/content/types";

const condicionalesUtilidades: ExerciseDef = {
  id: "ts-condicionales-utilidades",
  title: "Tus propias ReturnType, Awaited y Exclude",
  language: "ts",
  concepts: ["ts.conditional-types"],
  instructions: "Vuelves al ticket: el hook `useAsync(fetchMe)` necesita saber qué entrega `fetchMe` sin que lo repitas a mano. En `/tipos.ts` escribe, SIN usar `any`, `Awaited`, `ReturnType` ni `Exclude`, cuatro tipos con tipos condicionales:\n\n1. `ElementType<T>`: el tipo de los elementos de un array o tupla (también `readonly`). Si `T` no es un array, `never`. `ElementType<string[] | number>` debe ser `string` (se distribuye sobre la unión).\n2. `Resuelto<F>`: lo que entrega una función tras `await`, sea síncrona o `async`, aunque devuelva promesas anidadas. `Resuelto<() => Promise<Promise<boolean>>>` es `boolean`; si `F` no es una función, `never`. Pista de diseño: necesitarás `infer` y recursión.\n3. `EsNever<T>`: `true` si `T` es exactamente `never` y `false` en cualquier otro caso (`EsNever<string | number>` es `false`). Un `T extends never ? true : false` ingenuo devuelve `never` para `never`: tienes que desactivar la distributividad.\n4. `Quitar<T, U>`: tu propio `Exclude`: los miembros de la unión `T` que NO son asignables a `U`.\n\nQué se prueba: la distribución de los tipos condicionales sobre uniones, `infer`, los tipos condicionales recursivos y cómo se evita la distribución con `[T]`. Los tests comparan tus tipos con los esperados usando el compilador real de TypeScript (strict): ningún `any` y ningún error de tipos.",
  starter: {
      "/tipos.ts": `// Escribe aquí tus cuatro tipos. Ahora devuelven \`unknown\`, y los tests lo rechazan.
export type ElementType<T> = unknown;
export type Resuelto<F> = unknown;
export type EsNever<T> = unknown;
export type Quitar<T, U> = unknown;
`,
    },
  tests: {
      "/tipos.test.ts": `const MOD = "." + "/tipos";
const PRELUDIO = \`import type { ElementType, Resuelto, EsNever, Quitar } from "\${MOD}";
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
\`;

async function comprueba(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/check.ts": PRELUDIO + cuerpo });
}

test("no usas any ni los utility types que se piden reimplementar", () => {
  const src = studentFiles()["/tipos.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\b(Awaited|ReturnType|Exclude|Extract)\\b/);
});

test("ElementType: elementos de arrays, readonly y tuplas; never si no es array", async () => {
  await comprueba(\`
type A1 = Expect<Equal<ElementType<string[]>, string>>;
type A2 = Expect<Equal<ElementType<readonly number[]>, number>>;
type A3 = Expect<Equal<ElementType<(string | number)[]>, string | number>>;
type A4 = Expect<Equal<ElementType<[1, "a"]>, 1 | "a">>;
type A5 = Expect<Equal<ElementType<number>, never>>;
type A6 = Expect<Equal<ElementType<string[] | number>, string>>;
\`);
});

test("Resuelto: síncronas, async y promesas anidadas", async () => {
  await comprueba(\`
type B1 = Expect<Equal<Resuelto<() => number>, number>>;
type B2 = Expect<Equal<Resuelto<() => Promise<string>>, string>>;
type B3 = Expect<Equal<Resuelto<() => Promise<Promise<boolean>>>, boolean>>;
type B4 = Expect<Equal<Resuelto<(id: number) => Promise<{ id: number }>>, { id: number }>>;
type B5 = Expect<Equal<Resuelto<string>, never>>;
\`);
});

test("EsNever distingue never de todo lo demás", async () => {
  await comprueba(\`
type C1 = Expect<Equal<EsNever<never>, true>>;
type C2 = Expect<Equal<EsNever<string>, false>>;
type C3 = Expect<Equal<EsNever<string | number>, false>>;
type C4 = Expect<Equal<EsNever<undefined>, false>>;
type C5 = Expect<Equal<EsNever<unknown>, false>>;
\`);
});

test("Quitar se comporta como Exclude", async () => {
  await comprueba(\`
type D1 = Expect<Equal<Quitar<"a" | "b" | "c", "a">, "b" | "c">>;
type D2 = Expect<Equal<Quitar<string | number | (() => void), Function>, string | number>>;
type D3 = Expect<Equal<Quitar<"x", "x">, never>>;
\`);
});

test("el comparador Equal detecta los tipos incorrectos", async () => {
  await expectTypeError(\`type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
type X = Expect<Equal<unknown, string>>;\`, 2344);
});
`,
    },
  solution: {
      "/tipos.ts": `export type ElementType<T> = T extends readonly (infer E)[] ? E : never;

type Desenvolver<T> = T extends PromiseLike<infer U> ? Desenvolver<U> : T;

export type Resuelto<F> = F extends (...args: never[]) => infer R ? Desenvolver<R> : never;

export type EsNever<T> = [T] extends [never] ? true : false;

export type Quitar<T, U> = T extends U ? never : T;
`,
    },
  hints: [
    "`ElementType<T> = T extends readonly (infer E)[] ? E : never`: al ser `T` un parámetro de tipo \"desnudo\", se distribuye solo.",
    "Para `Resuelto`: `F extends (...args: never[]) => infer R ? Desenvolver<R> : never`, con un ayudante `Desenvolver<T> = T extends PromiseLike<infer U> ? Desenvolver<U> : T`.",
    "`EsNever<T> = [T] extends [never] ? true : false`: al envolver `T` en una tupla ya no es un parámetro desnudo y no se distribuye."
  ],
};

const gettersYHandlers: ExerciseDef = {
  id: "ts-getters-y-handlers",
  title: "Getters, Setters y Handlers con template literals",
  language: "ts",
  concepts: ["ts.template-literal-types"],
  instructions: "Tu equipo quiere generar el \"boilerplate\" de un store a partir de su estado. En `/tipos.ts` escribe, SIN `any`:\n\n1. `Getters<T>`: por cada propiedad `x` de `T`, una función `getX: () => T[x]` (primera letra en mayúscula). Para `{ nombre: string }` da `{ getNombre: () => string }`.\n2. `Setters<T>`: por cada propiedad `x`, `setX: (valor: T[x]) => void`.\n3. `Handlers<E extends string>`: dada una unión de nombres de evento, un objeto con una propiedad `onNombre: () => void` por evento (`\"click\" | \"focus\"` da `onClick` y `onFocus`).\n4. `RutaApi`: el tipo de las cadenas `\"/api/users/12\"` o `\"/api/posts/7\"`, es decir, `/api/` seguido de `users` o `posts`, `/` y un número (`${number}`).\n\nQué se prueba: remapeo de claves con `as` y template literal types (`Capitalize`, uniones en posiciones interpoladas, `${number}`). Los tests usan el compilador real: comparan tus tipos con los esperados y comprueban que ciertas asignaciones dan error TS2322.",
  starter: {
      "/tipos.ts": `// Todos devuelven {} o string: los tests lo rechazan.
export type Getters<T> = {};
export type Setters<T> = {};
export type Handlers<E extends string> = {};
export type RutaApi = string;
`,
    },
  tests: {
      "/tipos.test.ts": `const MOD = "." + "/tipos";
const PRELUDIO = \`import type { Getters, Setters, Handlers, RutaApi } from "\${MOD}";
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
\`;

async function comprueba(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/check.ts": PRELUDIO + cuerpo });
}

async function falla(cuerpo: string, codigo: number) {
  await expectTypeError({ ...studentFiles(), "/check.ts": PRELUDIO + cuerpo }, codigo);
}

test("no usas any", () => {
  expect(studentFiles()["/tipos.ts"]).not.toMatch(/\\bany\\b/);
});

test("Getters deriva los nombres de las propiedades (con otro tipo también)", async () => {
  await comprueba(\`
interface Persona { nombre: string; edad: number }
type A1 = Expect<Equal<Getters<Persona>, { getNombre: () => string; getEdad: () => number }>>;
type A2 = Expect<Equal<Getters<{ activo: boolean }>, { getActivo: () => boolean }>>;
\`);
});

test("Setters recibe el valor del tipo de la propiedad", async () => {
  await comprueba(\`
interface Persona { nombre: string; edad: number }
type B1 = Expect<Equal<Setters<Persona>, { setNombre: (valor: string) => void; setEdad: (valor: number) => void }>>;
\`);
  await falla(\`
declare const s: Setters<{ edad: number }>;
s.setEdad("tres");
\`, 2345);
});

test("Handlers genera una propiedad onX por evento", async () => {
  await comprueba(\`
type C1 = Expect<Equal<keyof Handlers<"click" | "focus">, "onClick" | "onFocus">>;
type C2 = Expect<Equal<Handlers<"submit">, { onSubmit: () => void }>>;
\`);
});

test("RutaApi acepta rutas válidas", async () => {
  await comprueba(\`
const a: RutaApi = "/api/users/12";
const b: RutaApi = "/api/posts/7";
\`);
});

test("RutaApi rechaza recursos desconocidos y ids que no son números", async () => {
  await falla(\`const a: RutaApi = "/api/comments/1";\`, 2322);
  await falla(\`const b: RutaApi = "/api/users/abc";\`, 2322);
  await falla(\`const c: RutaApi = "/users/1";\`, 2322);
});
`,
    },
  solution: {
      "/tipos.ts": `export type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K];
};

export type Setters<T> = {
  [K in keyof T as \`set\${Capitalize<string & K>}\`]: (valor: T[K]) => void;
};

export type Handlers<E extends string> = {
  [K in E as \`on\${Capitalize<K>}\`]: () => void;
};

export type RutaApi = \`/api/\${"users" | "posts"}/\${number}\`;
`,
    },
  hints: [
    "`{ [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] }`. El `string &` hace falta porque `keyof T` también puede ser `number` o `symbol`.",
    "`Handlers` es un mapeado sobre la unión de eventos: `{ [K in E as `on${Capitalize<K>}`]: () => void }`.",
    "`type RutaApi = `/api/${\"users\" | \"posts\"}/${number}``"
  ],
};

const rutaParams: ExerciseDef = {
  id: "ts-ruta-params",
  title: "Extraer los parámetros de una ruta",
  language: "ts",
  concepts: ["ts.template-literal-types","ts.conditional-types"],
  instructions: "Segunda mitad del ticket: `navegar(\"/users/:id/posts/:postId\", { id, postId })` debe exigir exactamente los parámetros que aparecen en la ruta. En `/tipos.ts` escribe, SIN `any`:\n\n1. `NombresParams<R extends string>`: la unión de los nombres de parámetro de la ruta `R`. Un parámetro empieza con `:` y llega hasta la siguiente `/` o hasta el final. `NombresParams<\"/users/:id/posts/:postId\">` es `\"id\" | \"postId\"`; para `\"/about\"`, `never`.\n2. `ParamsDe<R extends string>`: un objeto con una propiedad `string` por cada nombre.\n3. Úsalos en la función ya declarada `navegar`.\n\nQué se prueba: `infer` dentro de template literal types, tipos condicionales recursivos sobre cadenas y la inferencia de un parámetro genérico a partir de un literal. Los tests comprueban con el compilador real los tipos resultantes y que una llamada con parámetros que faltan o sobran da error.",
  starter: {
      "/tipos.ts": `export type NombresParams<R extends string> = string;
export type ParamsDe<R extends string> = Record<string, string>;

export function navegar<R extends string>(ruta: R, params: ParamsDe<R>): void {
  void ruta;
  void params;
}
`,
    },
  tests: {
      "/tipos.test.ts": `const MOD = "." + "/tipos";
const PRELUDIO = \`import { navegar } from "\${MOD}";
import type { NombresParams, ParamsDe } from "\${MOD}";
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
\`;

async function comprueba(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/check.ts": PRELUDIO + cuerpo });
}

async function falla(cuerpo: string, codigo: number) {
  await expectTypeError({ ...studentFiles(), "/check.ts": PRELUDIO + cuerpo }, codigo);
}

test("no usas any", () => {
  expect(studentFiles()["/tipos.ts"]).not.toMatch(/\\bany\\b/);
});

test("NombresParams extrae los nombres tras ':' hasta la siguiente '/'", async () => {
  await comprueba(\`
type A1 = Expect<Equal<NombresParams<"/users/:id">, "id">>;
type A2 = Expect<Equal<NombresParams<"/users/:id/posts/:postId">, "id" | "postId">>;
type A3 = Expect<Equal<NombresParams<"/about">, never>>;
type A4 = Expect<Equal<NombresParams<"/a/:x/b/:y/c/:z">, "x" | "y" | "z">>;
type A5 = Expect<Equal<NombresParams<"/:id/editar">, "id">>;
\`);
});

test("ParamsDe es un objeto con un string por parámetro", async () => {
  await comprueba(\`
type B1 = Expect<Equal<ParamsDe<"/users/:id/posts/:postId">, { id: string; postId: string }>>;
type B2 = Expect<Equal<ParamsDe<"/about">, {}>>;
\`);
});

test("navegar acepta los parámetros exactos", async () => {
  await comprueba(\`
navegar("/users/:id", { id: "7" });
navegar("/users/:id/posts/:postId", { id: "7", postId: "9" });
navegar("/about", {});
\`);
});

test("navegar rechaza parámetros que faltan, sobran o están mal escritos", async () => {
  await falla(\`navegar("/users/:id/posts/:postId", { id: "7" });\`, 2345);
  await falla(\`navegar("/users/:id", { usrId: "7" });\`, 2353);
  await falla(\`navegar("/users/:id", { id: 7 });\`, 2322);
});
`,
    },
  solution: {
      "/tipos.ts": `export type NombresParams<R extends string> = R extends \`\${string}:\${infer P}/\${infer Resto}\`
  ? P | NombresParams<\`/\${Resto}\`>
  : R extends \`\${string}:\${infer P}\`
    ? P
    : never;

export type ParamsDe<R extends string> = { [K in NombresParams<R>]: string };

export function navegar<R extends string>(ruta: R, params: ParamsDe<R>): void {
  void ruta;
  void params;
}
`,
    },
  hints: [
    "Hay dos formas de parámetro: `:id/resto` (hay más ruta detrás) y `:id` al final. Un tipo condicional por cada una, la primera recursiva.",
    "`R extends `${string}:${infer P}/${infer Resto}` ? P | NombresParams<`/${Resto}`> : R extends `${string}:${infer P}` ? P : never`",
    "`ParamsDe<R> = { [K in NombresParams<R>]: string }`."
  ],
};

const construirRuta: ExerciseDef = {
  id: "ts-construir-ruta",
  title: "Construir la ruta en ejecución",
  language: "ts",
  concepts: ["ts.template-literal-types"],
  instructions: "Los tipos ya están hechos (`ParamsDe`): ahora falta que `construirRuta` haga el trabajo en ejecución. Completa `construirRuta(ruta, params)` en `/ruta.ts`: sustituye cada `:nombre` de la ruta por `params[nombre]` pasado por `encodeURIComponent`, y devuelve la cadena resultante. `construirRuta(\"/users/:id/posts/:postId\", { id: \"7\", postId: \"a b\" })` devuelve `\"/users/7/posts/a%20b\"`; una ruta sin parámetros se devuelve igual. No cambies la firma genérica.\n\nQué se prueba: dos cosas a la vez. En ejecución (con los tipos ya borrados) el resultado de la función; y con el compilador real, que tu implementación compila en modo strict sin `any` y que sigue rechazando llamadas con parámetros que faltan (error TS2345).",
  starter: {
      "/ruta.ts": `type NombresParams<R extends string> = R extends \`\${string}:\${infer P}/\${infer Resto}\`
  ? P | NombresParams<\`/\${Resto}\`>
  : R extends \`\${string}:\${infer P}\`
    ? P
    : never;

export type ParamsDe<R extends string> = { [K in NombresParams<R>]: string };

export function construirRuta<R extends string>(ruta: R, params: ParamsDe<R>): string {
  void params;
  return ruta;
}
`,
    },
  tests: {
      "/ruta.test.ts": `import { construirRuta } from "./ruta";

test("sustituye un parámetro", () => {
  expect(construirRuta("/users/:id", { id: "7" })).toBe("/users/7");
});

test("sustituye varios y codifica el valor", () => {
  expect(construirRuta("/users/:id/posts/:postId", { id: "7", postId: "a b" })).toBe("/users/7/posts/a%20b");
  expect(construirRuta("/buscar/:q", { q: "x/y?" })).toBe("/buscar/x%2Fy%3F");
});

test("una ruta sin parámetros se devuelve igual", () => {
  expect(construirRuta("/about", {})).toBe("/about");
});

const MOD = "." + "/ruta";

test("compila en strict, sin any, y sigue exigiendo los parámetros", async () => {
  expect(studentFiles()["/ruta.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": \`import { construirRuta } from "\${MOD}";\\nexport const u = construirRuta("/users/:id", { id: "1" });\`,
  });
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import { construirRuta } from "\${MOD}";\\nexport const u = construirRuta("/users/:id/posts/:postId", { id: "1" });\`,
    },
    2345,
  );
});
`,
    },
  solution: {
      "/ruta.ts": `type NombresParams<R extends string> = R extends \`\${string}:\${infer P}/\${infer Resto}\`
  ? P | NombresParams<\`/\${Resto}\`>
  : R extends \`\${string}:\${infer P}\`
    ? P
    : never;

export type ParamsDe<R extends string> = { [K in NombresParams<R>]: string };

export function construirRuta<R extends string>(ruta: R, params: ParamsDe<R>): string {
  const valores = params as Record<string, string>;
  return ruta.replace(/:([^/]+)/g, (_, nombre: string) => encodeURIComponent(valores[nombre]));
}
`,
    },
  hints: [
    "`ruta.replace(/:([^/]+)/g, (_, nombre) => ...)`. El tipo de `params` es genérico y diferido: dentro de la función tendrás que verlo como `Record<string, string>` con una aserción de tipo.",
    "Un `encodeURIComponent(\"a b\")` da `\"a%20b\"`."
  ],
};

export const ejercicios: readonly ExerciseDef[] = [condicionalesUtilidades, gettersYHandlers, rutaParams, construirRuta];
