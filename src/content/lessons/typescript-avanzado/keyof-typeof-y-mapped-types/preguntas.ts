import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "keyof-claves-de-un-tipo",
    kind: "opcion",
    concepts: ["ts.keyof-typeof"],
    difficulty: "base",
    prompt: "¿Qué tipo es `Campo`?",
    code: code("ts", `
interface Pedido {
  id: number;
  cliente: string;
  importe: number;
}

type Campo = keyof Pedido;
`),
    options: opts(
      "`string`",
      "`\"id\" | \"cliente\" | \"importe\"`",
      "`number | string`",
      "`[\"id\", \"cliente\", \"importe\"]`",
    ),
    correct: "b",
    explanation:
      "`keyof` toma un tipo de objeto y produce la unión de los nombres de sus propiedades, como tipos literales de string. No es `string` (perdería la información de qué claves existen), no son los tipos de los valores (eso sería `Pedido[keyof Pedido]`) y no es una tupla: una unión no tiene orden ni longitud.",
  },
  {
    id: "typeof-as-const-derivar-union",
    kind: "opcion",
    concepts: ["ts.keyof-typeof"],
    difficulty: "base",
    prompt: "¿Qué tipo es `Ruta`?",
    code: code("ts", `
const rutas = {
  inicio: "/",
  precios: "/precios",
} as const;

type Ruta = (typeof rutas)[keyof typeof rutas];
`),
    options: opts(
      "`string`",
      "`\"inicio\" | \"precios\"`",
      "`\"/\" | \"/precios\"`",
      "`{ readonly inicio: \"/\"; readonly precios: \"/precios\" }`",
    ),
    correct: "c",
    explanation:
      "Se lee de dentro hacia fuera: `typeof rutas` es el tipo del objeto (con `as const`, propiedades `readonly` de tipo literal); `keyof typeof rutas` son sus claves, `\"inicio\" | \"precios\"`; y `T[K]` con esa unión busca el tipo de cada una de esas propiedades: `\"/\" | \"/precios\"`. Si faltara `as const`, los valores se ensancharían a `string` y `Ruta` sería `string`.",
  },
  {
    id: "typeof-array-number-sin-as-const",
    kind: "opcion",
    concepts: ["ts.keyof-typeof"],
    difficulty: "trampa",
    prompt: "Alguien «olvida» el `as const`. ¿Qué tipo es `Rol` ahora?",
    code: code("ts", `
const ROLES = ["admin", "editor"];

type Rol = (typeof ROLES)[number];
`),
    options: opts(
      "`\"admin\" | \"editor\"`",
      "`string`",
      "`string[]`",
      "`readonly [\"admin\", \"editor\"]`",
    ),
    correct: "b",
    explanation:
      "Sin `as const`, un array literal se tipa como `string[]` (los literales se ensanchan). `T[number]` es el tipo de los elementos de un array, o sea `string`. Es el fallo clásico de este patrón: el código compila y `Rol` acepta cualquier string. Con `as const`, el array es una tupla `readonly [\"admin\", \"editor\"]` y `(typeof ROLES)[number]` es `\"admin\" | \"editor\"`.",
  },
  {
    id: "indexado-valor-no-es-tipo",
    kind: "opcion",
    concepts: ["ts.keyof-typeof"],
    difficulty: "trampa",
    prompt: "¿Qué dice el compilador de las dos últimas líneas?",
    code: code("ts", `
type Persona = { edad: number; nombre: string };

const clave = "edad";

type A = Persona["edda"];
type B = Persona[clave];
`),
    options: opts(
      "`A` da TS2339 (la propiedad no existe) y `B` da TS2749 (`clave` es un valor, se esperaba un tipo)",
      "`A` da TS2339 y `B` compila: `clave` es una constante con valor `\"edad\"`",
      "`A` compila y es `unknown`; `B` da TS2749",
      "Las dos compilan: TypeScript busca los nombres tanto en valores como en tipos",
    ),
    correct: "a",
    explanation:
      "Un tipo indexado `T[K]` exige que `K` sea un **tipo**. `\"edda\"` es un literal válido como tipo, pero `Persona` no tiene esa propiedad: TS2339. `clave` es una variable (un valor), y los valores y los tipos viven en espacios distintos: el compilador te sugiere `typeof clave`, que sí convierte el valor en su tipo (`Persona[typeof clave]` es `number`). Que la constante valga `\"edad\"` no la convierte en tipo.",
  },
  {
    id: "keyof-getprop-union",
    kind: "opcion",
    concepts: ["ts.keyof-typeof", "ts.genericos"],
    difficulty: "trampa",
    prompt: "¿Qué tipo tiene `valor`?",
    code: code("ts", `
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const usuario = { id: 1, nombre: "Ana", admin: false };
const campo = Math.random() > 0.5 ? "id" : "nombre";

const valor = getProp(usuario, campo);
`),
    options: opts(
      "`string`",
      "`number`",
      "`any`",
      "`string | number`",
    ),
    correct: "d",
    explanation:
      "`campo` es `\"id\" | \"nombre\"` (una unión de literales, porque es una constante con dos posibles valores). `K` se infiere como esa unión y `T[K]` es entonces `T[\"id\"] | T[\"nombre\"]`, es decir `number | string`. Nada es `any`: la firma relaciona el objeto con la clave (`K extends keyof T`) y el resultado con las dos. Si pasaras un `string` cualquiera, daría error, porque `string` no es una clave de `usuario`.",
  },
  {
    id: "mapped-quitar-opcional",
    kind: "opcion",
    concepts: ["ts.mapped-types"],
    difficulty: "base",
    prompt: "¿Qué tipo es `Resuelto`?",
    code: code("ts", `
type Origen = { readonly id: number; nombre?: string };

type Concreto<T> = { [K in keyof T]-?: T[K] };

type Resuelto = Concreto<Origen>;
`),
    options: opts(
      "`{ id: number; nombre: string }`",
      "`{ readonly id: number; nombre?: string }`",
      "`{ readonly id: number; nombre: string }`",
      "`{ id?: number; nombre?: string }`",
    ),
    correct: "c",
    explanation:
      "`-?` quita el modificador de opcional y solo ese. Como `[K in keyof T]` es un mapeo sobre `keyof T` (homomórfico), conserva el resto de modificadores del original: `id` sigue siendo `readonly`. Para quitar también `readonly` habría que escribir `-readonly [K in keyof T]-?: T[K]`.",
  },
  {
    id: "mapped-as-filtrar-claves",
    kind: "opcion",
    concepts: ["ts.mapped-types"],
    difficulty: "base",
    prompt: "¿Qué tipo es `SinId`?",
    code: code("ts", `
type OmitKey<T, K extends keyof any> = {
  [P in keyof T as Exclude<P, K>]: T[P];
};

type Usuario = { readonly id: number; nombre: string; email?: string };

type SinId = OmitKey<Usuario, "id">;
`),
    options: opts(
      "`{ nombre: string; email?: string }`",
      "`{ nombre: string; email: string }`",
      "`{ readonly id: number }`",
      "`never`",
    ),
    correct: "a",
    explanation:
      "La cláusula `as` renombra (o filtra) cada clave: aquí cada `P` pasa a ser `Exclude<P, \"id\">`, que es `never` para `\"id\"` y el propio `P` para las demás. Las claves que se mapean a `never` desaparecen. Como el mapeo sigue siendo sobre `keyof T`, las demás propiedades conservan sus modificadores (`email` sigue siendo opcional).",
  },
  {
    id: "mapped-homomorfico-tuplas",
    kind: "opcion",
    concepts: ["ts.mapped-types"],
    difficulty: "trampa",
    prompt: "¿Qué tipo es `Fijo`?",
    code: code("ts", `
type Fijo = Readonly<[number, string]>;
`),
    options: opts(
      "`{ readonly 0: number; readonly 1: string }`",
      "`readonly (number | string)[]`",
      "`[number, string]`",
      "`readonly [number, string]`",
    ),
    correct: "d",
    explanation:
      "Un tipo mapeado homomórfico (de la forma `{ [P in keyof T]: … }` con `T` un parámetro de tipo) aplicado a un array o a una tupla produce un array o una tupla, no un objeto con claves numéricas. Con `Readonly` el resultado es una tupla de solo lectura que conserva la longitud y el tipo de cada posición. Por eso `Partial<[number, string]>` es una tupla con elementos opcionales y no un objeto.",
  },
  {
    id: "mapped-pick-mal-escrito",
    kind: "opcion",
    concepts: ["ts.mapped-types", "ts.keyof-typeof"],
    difficulty: "trampa",
    prompt: "Cuatro intentos de reescribir `Pick`. ¿Cuál NO compila?",
    code: code("ts", `
type Pick1<T, K extends keyof T> = { [P in K]: T[P] };

type Pick2<T, K> = { [P in K]: T[P] };

type Pick3<T, K extends keyof any> = { [P in K & keyof T]: T[P] };

type Pick4<T, K extends keyof T> = { [P in Extract<keyof T, K>]: T[P] };
`),
    options: opts(
      "`Pick2`: `K` no está restringido a `keyof T`",
      "`Pick1`: un tipo mapeado no puede iterar sobre un parámetro `K`",
      "`Pick3`: no se puede intersectar un parámetro de tipo con `keyof T`",
      "`Pick4`: `Extract` no se puede usar dentro de un tipo mapeado",
    ),
    correct: "a",
    explanation:
      "Para escribir `[P in K]: T[P]`, el compilador tiene que saber que `P` es una clave válida de `T`. En `Pick2` `K` no tiene restricción: ni siquiera se sabe que `K` sea un tipo de clave, así que hay errores en `[P in K]` y en `T[P]` (TS2322 y TS2536). `Pick1` es la definición real de `lib.es5.d.ts`; `Pick3` y `Pick4` también compilan, porque `K & keyof T` y `Extract<keyof T, K>` son claves de `T` por construcción.",
  },
  {
    id: "mapped-record-vs-homomorfico",
    kind: "opcion",
    concepts: ["ts.mapped-types"],
    difficulty: "trampa",
    prompt: "¿Qué son `Rec` y `Hom`?",
    code: code("ts", `
type Origen = { readonly a: number; b?: string };

type Rec = Record<keyof Origen, boolean>;
type Hom = { [P in keyof Origen]: boolean };
`),
    options: opts(
      "Los dos son `{ a: boolean; b: boolean }`",
      "`Rec` es `{ a: boolean; b: boolean }` y `Hom` es `{ readonly a: boolean; b?: boolean }`",
      "Los dos son `{ readonly a: boolean; b?: boolean }`",
      "`Rec` es `{ readonly a: boolean; b?: boolean }` y `Hom` es `{ a: boolean; b: boolean }`",
    ),
    correct: "b",
    explanation:
      "Un tipo mapeado es **homomórfico** cuando itera sobre `keyof` de un tipo concreto (`[P in keyof T]`): entonces copia los modificadores `readonly` y `?` de cada propiedad original. `Record<K, V>` es `{ [P in K]: V }`: itera sobre una unión de claves cualquiera, sin ningún tipo del que copiar, así que no hereda modificadores. Aunque aquí `K` valga `keyof Origen`, se evalúa ya como unión `\"a\" | \"b\"`.",
  },
  {
    id: "typeof-runtime-vs-tipos",
    kind: "predecir",
    concepts: ["ts.keyof-typeof"],
    difficulty: "trampa",
    prompt:
      "En JavaScript, `typeof` es un operador que se evalúa en ejecución (el `typeof` de tipos de TypeScript desaparece al compilar). ¿Qué imprime este código?",
    code: code("js", `
const valores = [null, [], () => 1, 10n, undefined, "x"];

console.log(valores.map((v) => typeof v).join(","));
`),
    options: opts(
      "null,array,function,bigint,undefined,string",
      "object,array,function,number,undefined,string",
      "object,object,function,bigint,undefined,string",
      "object,object,object,bigint,undefined,string",
    ),
    correct: "c",
    explanation:
      "`typeof null` es `\"object\"` (un error histórico que se conserva por compatibilidad), un array también es `\"object\"`, una función es `\"function\"`, un `BigInt` es `\"bigint\"` y `undefined` es `\"undefined\"`. Este operador devuelve **un string** en ejecución; el `typeof` que usas dentro de un tipo (`type T = typeof valor`) solo existe para el compilador y se borra.",
  },
];
