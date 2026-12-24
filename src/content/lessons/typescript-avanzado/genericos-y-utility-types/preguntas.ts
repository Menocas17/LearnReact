import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "genericos-inferencia-argumento",
    kind: "opcion",
    concepts: ["ts.genericos"],
    difficulty: "base",
    prompt: "Con `strict` activado, ¿qué tipos infiere TypeScript para `a` y para `b`?",
    code: code("ts", `
function primero<T>(items: T[]) {
  return items[0];
}

const a = primero([1, 2, 3]);
const b = primero(["x", 1]);
`),
    options: opts(
      "`a` es `number` y `b` es `string`",
      "`a` es `number` y `b` es `any`",
      "`a` es `number` y `b` es `string | number`",
      "`a` es `number[]` y `b` es `(string | number)[]`",
    ),
    correct: "c",
    explanation:
      "`T` no se escribe: se infiere de los argumentos. En la primera llamada, el array solo contiene números y `T` es `number`. En la segunda, el array tiene un `string` y un `number`, así que su tipo es `(string | number)[]` y `T` se infiere como `string | number`. La función devuelve `items[0]`, que es de tipo `T`, no `T[]`, y no aparece ningún `any`.",
  },
  {
    id: "genericos-restriccion-extends",
    kind: "opcion",
    concepts: ["ts.genericos"],
    difficulty: "base",
    prompt: "¿Qué ocurre al compilar este código con `strict`?",
    code: code("ts", `
function masLargo<T extends { length: number }>(a: T, b: T) {
  return a.length >= b.length ? a : b;
}

const x = masLargo([1, 2], [1, 2, 3]);
const y = masLargo("hola", "adiós");
const z = masLargo(10, 100);
`),
    options: opts(
      "Solo `z` da error (TS2345, `number` no tiene `length`) y el tipo de `y` es `\"hola\" | \"adiós\"`",
      "Solo `z` da error (TS2345) y el tipo de `y` es `string`",
      "`x` y `z` dan error: un array no cumple `{ length: number }`",
      "No hay errores: `T` se infiere como `any` en `z`",
    ),
    correct: "a",
    explanation:
      "La restricción `extends { length: number }` acepta cualquier tipo con una propiedad `length` numérica: arrays y strings sí, `number` no, así que `masLargo(10, 100)` da TS2345. Como la función devuelve directamente `a` o `b`, es decir, `T`, el compilador conserva los literales de los argumentos: `y` es `\"hola\" | \"adiós\"`, no `string` (con un retorno como `T[]` se ensancharían a `string`; se comprobó con TypeScript 5.9.3). Y `T` nunca se infiere como `any` por sí solo.",
  },
  {
    id: "genericos-dos-apariciones",
    kind: "opcion",
    concepts: ["ts.genericos"],
    difficulty: "trampa",
    prompt:
      "Según la regla «un parámetro de tipo debería aparecer dos veces» (si solo aparece una, no relaciona nada), ¿cuál de estas firmas tiene un parámetro de tipo que sobra?",
    options: opts(
      "`function par<T>(a: T, b: T): T[]`",
      "`function envolver<T>(valor: T): { valor: T }`",
      "`function primero<T>(items: T[]): T`",
      "`function registrar<T extends string>(items: T[]): void`",
    ),
    correct: "d",
    explanation:
      "En las tres primeras, `T` relaciona valores: los dos argumentos entre sí (`par`), la entrada con la salida (`envolver`, `primero`). En `registrar`, `T` solo aparece en un sitio y el tipo de retorno es `void`: no relaciona nada, y la firma `registrar(items: string[]): void` acepta exactamente los mismos argumentos. Es el caso que el manual señala como «replantéate si de verdad necesitas el parámetro de tipo».",
  },
  {
    id: "genericos-parametro-por-defecto",
    kind: "opcion",
    concepts: ["ts.genericos"],
    difficulty: "base",
    prompt: "¿Qué hace el compilador con este código (con `strict`)?",
    code: code("ts", `
interface Respuesta<T = unknown> {
  data: T;
  status: number;
}

const r: Respuesta = { data: 42, status: 200 };
const texto = r.data.toFixed(2);
`),
    options: opts(
      "Compila: `T` se infiere como `number` a partir de `data: 42`",
      "Error TS18046: `r.data` es de tipo `unknown`",
      "Error TS2314: `Respuesta<T>` exige un argumento de tipo",
      "Compila, pero en ejecución falla porque `toFixed` no existe",
    ),
    correct: "b",
    explanation:
      "Una anotación `const r: Respuesta` no infiere nada del valor: sin argumento de tipo se usa el valor por defecto, `unknown`. Por eso `r.data` es `unknown` y llamar a un método sobre él da TS18046. No es un error de «falta el argumento» (TS2314) precisamente porque `T` tiene un valor por defecto, y en ejecución `42` sí tiene `toFixed`; el problema es solo de tipos. Se arreglaría con `Respuesta<number>`.",
  },
  {
    id: "utility-partial-llamadas",
    kind: "opcion",
    concepts: ["ts.utility-types"],
    difficulty: "base",
    prompt: "Con `strict`, ¿cuál de estas llamadas NO compila?",
    code: code("ts", `
interface Usuario {
  id: number;
  nombre: string;
  email?: string;
}

declare function actualizar(id: number, cambios: Partial<Usuario>): void;

actualizar(1, { nombre: "Ana" });
actualizar(1, {});
actualizar(1, { id: 1, nmae: "Ana" });
actualizar(1, { email: undefined });
`),
    options: opts(
      "La de `{ id: 1, nmae: \"Ana\" }`",
      "La de `{ nombre: \"Ana\" }`",
      "La de `{}`",
      "La de `{ email: undefined }`",
    ),
    correct: "a",
    explanation:
      "`Partial<Usuario>` hace opcionales todas las propiedades, así que un objeto vacío es válido y también lo es pasar solo `nombre`. `{ email: undefined }` compila porque, sin `exactOptionalPropertyTypes`, una propiedad opcional admite `undefined`. Lo que sigue prohibido son las propiedades que no existen: `nmae` es un error tipográfico y el objeto literal da TS2353 (propiedad desconocida). `Partial` relaja qué propiedades son obligatorias, no cuáles existen.",
  },
  {
    id: "utility-omit-union",
    kind: "opcion",
    concepts: ["ts.utility-types"],
    difficulty: "trampa",
    prompt: "¿Qué tipo es `SinTipo`?",
    code: code("ts", `
type Evento =
  | { tipo: "click"; x: number; y: number }
  | { tipo: "tecla"; codigo: string };

type SinTipo = Omit<Evento, "tipo">;
`),
    options: opts(
      "`{ x: number; y: number } | { codigo: string }`",
      "`{}`",
      "`never`",
      "Un error: `\"tipo\"` no es clave de `Evento`",
    ),
    correct: "b",
    explanation:
      "`Omit<T, K>` se define como `Pick<T, Exclude<keyof T, K>>`. Y `keyof` de una unión es la intersección de las claves de sus miembros: aquí solo `\"tipo\"` es común. `Exclude<\"tipo\", \"tipo\">` es `never`, y `Pick<Evento, never>` es `{}`. `Omit` no se distribuye sobre la unión, así que pierde las propiedades de cada miembro. Para conservarlas hay que distribuir a mano: `T extends unknown ? Omit<T, K> : never`.",
  },
  {
    id: "utility-nonnullable-definicion",
    kind: "opcion",
    concepts: ["ts.utility-types"],
    difficulty: "trampa",
    prompt: "En `lib.es5.d.ts` de TypeScript 5.9.3, ¿cómo está definido `NonNullable<T>`?",
    options: opts(
      "`T extends null | undefined ? never : T`",
      "`Exclude<T, null | undefined>`",
      "`T & {}`",
      "`Exclude<T, null> & Exclude<T, undefined>`",
    ),
    correct: "c",
    explanation:
      "Desde TypeScript 4.8 se define como la intersección `T & {}`: `{}` intersectado con `null` o con `undefined` se reduce a `never`, de modo que quedan fuera, y además `NonNullable<NonNullable<T>>` se simplifica. La definición condicional de la opción a) era la anterior. Es una buena razón para leer `lib.es5.d.ts` en lugar de fiarse de lo que recuerdes de versiones viejas.",
  },
  {
    id: "utility-returntype-awaited",
    kind: "opcion",
    concepts: ["ts.utility-types", "ts.genericos"],
    difficulty: "base",
    prompt: "¿Qué tipo es `Cargado`?",
    code: code("ts", `
async function cargarUsuario(id: number) {
  return { id, nombre: "Ana" };
}

type Cargado = Awaited<ReturnType<typeof cargarUsuario>>;
`),
    options: opts(
      "`Promise<{ id: number; nombre: string }>`",
      "`[id: number]`",
      "`typeof cargarUsuario`",
      "`{ id: number; nombre: string }`",
    ),
    correct: "d",
    explanation:
      "`typeof cargarUsuario` es el tipo de la función (un valor, convertido a tipo); `ReturnType` extrae su retorno, que en una función `async` es `Promise<{ id: number; nombre: string }>`; y `Awaited` desenvuelve la promesa como lo haría `await`. La opción b) sería el resultado de `Parameters<typeof cargarUsuario>`.",
  },
  {
    id: "utility-record-clave-faltante",
    kind: "opcion",
    concepts: ["ts.utility-types"],
    difficulty: "base",
    prompt: "¿Qué error da este código con `strict`?",
    code: code("ts", `
type Rol = "admin" | "editor" | "lector";

const etiquetas: Record<Rol, string> = {
  admin: "Administrador",
  lector: "Lector",
};
`),
    options: opts(
      "TS2741: falta la propiedad `editor`",
      "TS2353: `lector` no existe en `Record<Rol, string>`",
      "Ninguno: las claves de un `Record` son opcionales",
      "TS2322: `string` no es asignable a `Rol`",
    ),
    correct: "a",
    explanation:
      "`Record<Rol, string>` es un tipo mapeado `{ [P in Rol]: string }`: exige una propiedad por cada miembro de la unión. Es justo su utilidad: si mañana añades `\"invitado\"` a `Rol`, todos los `Record<Rol, …>` dejan de compilar hasta que los completes. Con `editor` ausente, el error es TS2741 («la propiedad falta»). Para claves opcionales habría que usar `Partial<Record<Rol, string>>`.",
  },
  {
    id: "utility-readonly-superficial",
    kind: "opcion",
    concepts: ["ts.utility-types"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿qué líneas dan error?",
    code: code("ts", `
const cfg: Readonly<{ reintentos: number; etiquetas: string[] }> = {
  reintentos: 3,
  etiquetas: ["a"],
};

cfg.reintentos = 5; // (1)
cfg.etiquetas.push("b"); // (2)
cfg.etiquetas = []; // (3)
`),
    options: opts(
      "Solo la (1)",
      "La (1) y la (3)",
      "Las tres",
      "Ninguna: `Readonly` solo es una sugerencia",
    ),
    correct: "b",
    explanation:
      "`Readonly<T>` marca cada propiedad del primer nivel como `readonly`: reasignarlas es un error (TS2540 en (1) y en (3)). Pero no es profundo: `etiquetas` sigue siendo un `string[]` normal, así que `push` en (2) compila. Si quisieras un array inmutable, la propiedad tendría que declararse como `readonly string[]`. Y no es solo una sugerencia: las líneas (1) y (3) son errores de compilación, aunque no cambien nada en ejecución.",
  },
  {
    id: "utility-freeze-vs-readonly",
    kind: "predecir",
    concepts: ["ts.utility-types"],
    difficulty: "trampa",
    prompt:
      "`Readonly` desaparece al compilar. Lo que sí existe en ejecución es `Object.freeze`. En un módulo ES, ¿qué imprime este código?",
    code: code("js", `
const cfg = Object.freeze({ reintentos: 3, etiquetas: ["a"] });

try {
  cfg.reintentos = 5;
} catch (e) {
  console.log(e.name);
}

cfg.etiquetas.push("b");
console.log(cfg.reintentos, cfg.etiquetas.length);
`),
    options: opts(
      "3 1",
      "5 2",
      "TypeError\n3 2",
      "TypeError\n3 1",
    ),
    correct: "c",
    explanation:
      "Los módulos ES se ejecutan siempre en modo estricto, donde asignar a una propiedad de un objeto congelado lanza `TypeError`; el valor sigue siendo 3. Pero `Object.freeze` también es superficial: congela el objeto, no el array al que apunta `etiquetas`, así que el `push` funciona y la longitud es 2. Es el mismo límite que tiene `Readonly<T>` en tipos, solo que aquí lo impone el motor y no el compilador.",
  },
];
