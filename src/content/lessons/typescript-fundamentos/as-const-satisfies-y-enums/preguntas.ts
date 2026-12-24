import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-asenum-as-incompleto",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "base",
    prompt: "Con `strict` activado, ¿qué ocurre con este código?",
    code: code(
      "ts",
      `
interface Config {
  host: string;
  retries: number;
}

const cfg = { host: "api.local" } as Config;
console.log(cfg.retries.toFixed(0));
`,
    ),
    options: opts(
      "El compilador da TS2741: falta la propiedad `retries`",
      "Compila sin errores; al ejecutarlo, `cfg.retries` es `undefined` y `toFixed` lanza un TypeError",
      "El compilador da TS2352: los tipos no se solapan lo suficiente",
      "Compila y TypeScript rellena `retries` con `0` al emitir el JavaScript",
    ),
    correct: "b",
    explanation:
      "Una aserción `as` no comprueba que el valor cumpla el tipo: solo exige que los dos tipos se solapen (aquí `{ host: string }` es un supertipo de `Config`, así que se permite). El compilador da por buena tu palabra y `retries` pasa a ser `number` en el papel, pero en ejecución sigue sin existir. El TS2741 es lo que daría una anotación (`const cfg: Config = …`) y el TS2352 aparece cuando los tipos no se parecen en nada (`{ host: 5 } as Config`). Las aserciones se borran al emitir: nunca añaden valores.",
  },
  {
    id: "ts-asenum-as-sin-solape",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "trampa",
    prompt: "¿Qué hace el compilador con esta línea?",
    code: code("ts", `const edad = "42" as number;`),
    options: opts(
      "Compila: la aserción convierte la cadena en número con `Number`",
      "Da TS2322: `string` no es asignable a `number`",
      "Da TS2352: la conversión puede ser un error porque los tipos no se solapan lo suficiente",
      "Compila, pero `edad` vale `NaN` en ejecución",
    ),
    correct: "c",
    explanation:
      "`as` solo permite pasar de un tipo a otro más específico o más general (que se solapen). `string` y `number` no se solapan, así que el compilador se niega con TS2352. Y aunque la aserción se aceptara, jamás convertiría nada: se borra al emitir. Para forzar una conversión absurda hay que pasar por `unknown` (`\"42\" as unknown as number`), que es precisamente la señal de que estás mintiendo al compilador.",
  },
  {
    id: "ts-asenum-const-tipo",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "base",
    prompt: "¿Qué tipo infiere TypeScript para `req`?",
    code: code("ts", `const req = { url: "/api", method: "GET" } as const;`),
    options: opts(
      '`{ readonly url: "/api"; readonly method: "GET" }`',
      "`{ url: string; method: string }`",
      '`{ url: "/api"; method: "GET" }` (sin `readonly`)',
      "`Readonly<{ url: string; method: string }>`",
    ),
    correct: "a",
    explanation:
      "`as const` evita el ensanchamiento (los literales conservan su tipo exacto: `\"/api\"`, no `string`) y marca todas las propiedades como `readonly`. Sin `as const`, el tipo sería `{ url: string; method: string }`, y por eso `req.method` no cabe en un parámetro de tipo `\"GET\" | \"POST\"`.",
  },
  {
    id: "ts-asenum-const-readonly",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "trampa",
    prompt: "¿Qué error da la segunda línea?",
    code: code(
      "ts",
      `
const dias = ["lun", "mar"] as const;
dias.push("mie");
`,
    ),
    options: opts(
      "Ninguno: compila y `dias` pasa a tener tres elementos",
      "TS2540: no se puede asignar a una propiedad de solo lectura",
      "TS2322: `\"mie\"` no es asignable al tipo del elemento",
      "TS2339: la propiedad `push` no existe en el tipo `readonly [\"lun\", \"mar\"]`",
    ),
    correct: "d",
    explanation:
      "`as const` convierte el array en una tupla `readonly [\"lun\", \"mar\"]`, y los arrays de solo lectura no tienen `push` en su tipo: por eso el error es TS2339 (propiedad inexistente) y no TS2540 (ese lo da una asignación como `objeto.x = 1` sobre una propiedad `readonly`). Ojo: es una protección del tipo; en ejecución el array sigue siendo un array normal.",
  },
  {
    id: "ts-asenum-satisfies-keyof",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "base",
    prompt: "¿Qué tipo es `NombreRuta`?",
    code: code(
      "ts",
      `
const rutas = {
  inicio: "/",
  perfil: "/perfil",
} satisfies Record<string, string>;

type NombreRuta = keyof typeof rutas;
`,
    ),
    options: opts(
      "`string`",
      '`"inicio" | "perfil"`',
      '`"inicio"`',
      "`Record<string, string>`",
    ),
    correct: "b",
    explanation:
      "`satisfies` comprueba que el valor cumple `Record<string, string>` pero NO cambia el tipo de la variable: sigue siendo el tipo inferido `{ inicio: string; perfil: string }`, así que `keyof` devuelve las dos claves reales. Con una anotación (`const rutas: Record<string, string> = …`) el tipo de la variable sería el del registro y se perderían los nombres de las claves (y `rutas.otra` dejaría de ser un error).",
  },
  {
    id: "ts-asenum-satisfies-literal",
    kind: "opcion",
    concepts: ["ts.as-const-satisfies"],
    difficulty: "trampa",
    prompt: "¿Qué tipo tiene `cfg.modo`?",
    code: code(
      "ts",
      `
const cfg = { modo: "dev" } satisfies { modo: "dev" | "prod" };
const m = cfg.modo;
`,
    ),
    options: opts("`string`", '`"dev" | "prod"`', '`"dev"`', "`never`"),
    correct: "c",
    explanation:
      "Con `satisfies`, el tipo declarado actúa como contexto: como incluye literales, el literal `\"dev\"` no se ensancha a `string` y se conserva tal cual. Es distinto de una anotación (`const cfg: { modo: \"dev\" | \"prod\" } = …` daría `\"dev\" | \"prod\"`) y de `as` (también `\"dev\" | \"prod\"`). Si el tipo de `satisfies` fuera `{ modo: string }`, el contexto no pide literales y `cfg.modo` sería `string`.",
  },
  {
    id: "ts-asenum-enum-99",
    kind: "opcion",
    concepts: ["ts.enums-alternativas"],
    difficulty: "trampa",
    prompt: "Con TypeScript 5.9.3 y `strict`, ¿qué ocurre con la última línea?",
    code: code(
      "ts",
      `
enum Estado {
  Pendiente,
  Pagado,
  Enviado,
}

const s: Estado = 99;
`,
    ),
    options: opts(
      "Error TS2322: `99` no es asignable a `Estado`",
      "Compila: un enum numérico acepta cualquier número",
      "Error TS2345: argumento no asignable",
      "Error TS2552: no se encuentra el nombre `Estado`",
    ),
    correct: "a",
    explanation:
      "En la versión instalada los enums numéricos son uniones de sus miembros, y un literal numérico fuera de ellos se rechaza (TS2322). Eso sí: un valor de tipo `number` no literal (`declare const n: number; const s: Estado = n;`) sigue compilando, así que el enum no garantiza nada sobre datos que llegan en ejecución.",
  },
  {
    id: "ts-asenum-enum-runtime",
    kind: "predecir",
    concepts: ["ts.enums-alternativas"],
    difficulty: "trampa",
    prompt:
      "Este es el JavaScript que emite TypeScript para `enum Estado { Pendiente, Pagado, Enviado }`. ¿Qué imprime?",
    code: code(
      "js",
      `
var Estado;
(function (Estado) {
    Estado[Estado["Pendiente"] = 0] = "Pendiente";
    Estado[Estado["Pagado"] = 1] = "Pagado";
    Estado[Estado["Enviado"] = 2] = "Enviado";
})(Estado || (Estado = {}));

console.log(Object.keys(Estado).length);
console.log(Estado[1]);
console.log(Estado.Enviado);
`,
    ),
    options: opts(
      "3\nPagado\n2",
      "3\n1\n2",
      "6\n1\n2",
      "6\nPagado\n2",
    ),
    correct: "d",
    explanation:
      "Un enum numérico es un objeto con asignaciones en las dos direcciones: `Estado[\"Pagado\"] = 1` y `Estado[1] = \"Pagado\"` (el mapeo inverso). Por eso `Object.keys` devuelve seis claves (`\"0\"`, `\"1\"`, `\"2\"` y los tres nombres), `Estado[1]` es `\"Pagado\"` y `Estado.Enviado` es `2`. Es la causa de los «seis opciones» del desplegable del caso.",
  },
  {
    id: "ts-asenum-const-enum-isolated",
    kind: "opcion",
    concepts: ["ts.enums-alternativas"],
    difficulty: "trampa",
    prompt:
      "Compilas este archivo con `isolatedModules: true` (y sin `noEmit`). ¿Qué JavaScript emite TypeScript 5.9.3?",
    code: code(
      "ts",
      `
const enum E {
  A,
  B,
}
export const x = E.B;
`,
    ),
    options: opts(
      "`export const x = 1 /* E.B */;` y ninguna declaración de `E`",
      "El objeto `E` (con su función autoejecutada) y `export const x = E.B;`",
      "Nada de `E` ni de `x`: un `const enum` siempre se borra por completo",
      "No emite nada: da el error TS2748 al declarar un `const enum`",
    ),
    correct: "b",
    explanation:
      "Sin `isolatedModules`, `tsc` sustituye cada uso de un `const enum` por su valor (`1 /* E.B */`) y borra el enum. Pero un transpilador que procesa cada archivo por separado (SWC, esbuild, Babel…) no conoce los valores de otro archivo, así que con `isolatedModules` TypeScript emite el objeto como un enum normal y deja `E.B`. Lo que sí rechaza `isolatedModules` es acceder a un `const enum` ambiental (TS2748).",
  },
  {
    id: "ts-asenum-derivar-tipo",
    kind: "opcion",
    concepts: ["ts.enums-alternativas"],
    difficulty: "base",
    prompt: 'Dado el objeto, ¿qué declaración da `type Estado = "pendiente" | "pagado"`?',
    code: code(
      "ts",
      `const ESTADO = { Pendiente: "pendiente", Pagado: "pagado" } as const;`,
    ),
    options: opts(
      "`type Estado = keyof typeof ESTADO;`",
      "`type Estado = typeof ESTADO;`",
      "`type Estado = (typeof ESTADO)[keyof typeof ESTADO];`",
      "`type Estado = (typeof ESTADO)[number];`",
    ),
    correct: "c",
    explanation:
      "`typeof ESTADO` es el tipo del objeto entero; `keyof typeof ESTADO` son sus claves (`\"Pendiente\" | \"Pagado\"`); indexar el objeto por sus claves (`T[keyof T]`) da la unión de sus valores. La última opción es un error (TS2537): un objeto no tiene firma de índice numérica. `(typeof LISTA)[number]` solo sirve para arrays o tuplas `as const`.",
  },
  {
    id: "ts-asenum-erasable",
    kind: "opcion",
    concepts: ["ts.enums-alternativas"],
    difficulty: "base",
    prompt: "Con `erasableSyntaxOnly: true`, ¿cuál de estas líneas da el error TS1294?",
    options: opts(
      "`enum Estado { A, B }`",
      "`const x = { a: 1 } as const;`",
      "`const y = { a: 1 } satisfies Record<string, number>;`",
      "`type Id = string;`",
    ),
    correct: "a",
    explanation:
      "`erasableSyntaxOnly` prohíbe la sintaxis de TypeScript que tiene efecto en ejecución y no se resuelve solo borrándola: enums, namespaces con código, propiedades de parámetro en constructores y `import x = require()`/`export =`. Los alias de tipo, `as const` y `satisfies` se borran sin dejar rastro, y por eso siguen permitidos. Es la condición para que Node.js ejecute TypeScript solo borrando los tipos.",
  },
];
