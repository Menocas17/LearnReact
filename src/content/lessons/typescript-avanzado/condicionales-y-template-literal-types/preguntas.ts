import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cond-distribuye-union",
    kind: "opcion",
    concepts: ["ts.conditional-types"],
    difficulty: "base",
    prompt: "Con este tipo condicional, ¿qué tipo es `R`?",
    code: code("ts", `
type ToArray<T> = T extends any ? T[] : never;

type R = ToArray<string | number>;
`),
    options: opts(
      "`(string | number)[]`",
      "`string[] | number[]`",
      "`never`",
      "`string[] | number[] | (string | number)[]`",
    ),
    correct: "b",
    explanation:
      "`T` es un parámetro de tipo \"desnudo\" a la izquierda de `extends`, así que el condicional es distributivo: se evalúa por separado para cada miembro de la unión (`ToArray<string> | ToArray<number>`) y se unen los resultados. Es el ejemplo del manual de TypeScript. Para obtener `(string | number)[]` hay que escribir `[T] extends [any] ? T[] : never`.",
  },
  {
    id: "cond-esstring-boolean",
    kind: "opcion",
    concepts: ["ts.conditional-types"],
    difficulty: "base",
    prompt: "¿Qué tipo es `R`?",
    code: code("ts", `
type EsString<T> = T extends string ? true : false;

type R = EsString<string | number>;
`),
    options: opts("`true`", "`false`", "`boolean`", "`never`"),
    correct: "c",
    explanation:
      "Se distribuye: `EsString<string>` es `true` y `EsString<number>` es `false`; la unión `true | false` es `boolean`. Si quisieras preguntar \"¿la unión entera es un string?\", tendrías que evitar la distribución con `[T] extends [string]`, que daría `false`.",
  },
  {
    id: "cond-never-trampa",
    kind: "opcion",
    concepts: ["ts.conditional-types"],
    difficulty: "trampa",
    prompt: "Un compañero escribe `EsNever` para detectar `never`. ¿Qué tipo es `R`?",
    code: code("ts", `
type EsNever<T> = T extends never ? true : false;

type R = EsNever<never>;
`),
    options: opts("`true`", "`false`", "`boolean`", "`never`"),
    correct: "d",
    explanation:
      "`never` es la unión vacía: al distribuir el condicional sobre cero miembros no queda nada que evaluar, y el resultado es `never` (no `true`). La versión correcta desactiva la distribución envolviendo ambos lados: `[T] extends [never] ? true : false`, que sí da `true` para `never` y `false` para cualquier otro tipo.",
  },
  {
    id: "cond-infer-sobrecargas",
    kind: "opcion",
    concepts: ["ts.conditional-types"],
    difficulty: "trampa",
    prompt: "`leer` tiene dos sobrecargas. ¿Qué tipo es `R`?",
    code: code("ts", `
declare function leer(id: string): string;
declare function leer(id: number): number;

type R = ReturnType<typeof leer>;
`),
    options: opts("`number`", "`string`", "`string | number`", "`never`"),
    correct: "a",
    explanation:
      "Al inferir desde un tipo con varias firmas de llamada, TypeScript usa la **última** (según el manual, la más permisiva por convención): `ReturnType` de una función sobrecargada es el tipo de retorno de su última firma. No hace resolución de sobrecargas ni combina las firmas en una unión.",
  },
  {
    id: "tpl-producto-cartesiano",
    kind: "opcion",
    concepts: ["ts.template-literal-types"],
    difficulty: "base",
    prompt: "¿Cuántos literales de cadena distintos tiene la unión `Clave`?",
    code: code("ts", `
type Clave = \`\${"get" | "set"}_\${"user" | "post"}_\${"id" | "name" | "date"}\`;
`),
    options: opts("7", "8", "12", "3"),
    correct: "c",
    explanation:
      "En un template literal type, las uniones de cada posición interpolada se multiplican entre sí (producto cartesiano): 2 × 2 × 3 = 12 literales, desde `\"get_user_id\"` hasta `\"set_post_date\"`. Por eso conviene vigilar el tamaño: tres posiciones de diez opciones ya son mil miembros.",
  },
  {
    id: "tpl-capitalize-handlers",
    kind: "opcion",
    concepts: ["ts.template-literal-types"],
    difficulty: "base",
    prompt: "¿Qué tipo es `R`?",
    code: code("ts", `
type Handlers<E extends string> = {
  [K in E as \`on\${Capitalize<K>}\`]: () => void;
};

type R = keyof Handlers<"click" | "focus">;
`),
    options: opts(
      "`\"click\" | \"focus\"`",
      "`\"onClick\" | \"onFocus\"`",
      "`\"onclick\" | \"onfocus\"`",
      "`on${string}`",
    ),
    correct: "b",
    explanation:
      "La cláusula `as` renombra cada clave: para `\"click\"` produce `` `on${Capitalize<\"click\">}` `` = `\"onClick\"`. `Capitalize` pone en mayúscula solo el primer carácter; la unión se mapea miembro a miembro, así que las claves son exactamente `\"onClick\" | \"onFocus\"`, no un patrón abierto `on${string}`.",
  },
  {
    id: "tpl-infer-cadena",
    kind: "opcion",
    concepts: ["ts.template-literal-types", "ts.conditional-types"],
    difficulty: "trampa",
    prompt: "¿Qué tipo es `R`?",
    code: code("ts", `
type Cortar<S extends string> = S extends \`\${infer H}.\${infer R}\` ? [H, R] : never;

type R = Cortar<"a.b.c">;
`),
    options: opts(
      "`[\"a\", \"b\", \"c\"]`",
      "`[\"a.b\", \"c\"]`",
      "`never`",
      "`[\"a\", \"b.c\"]`",
    ),
    correct: "d",
    explanation:
      "Con `infer` entre delimitadores, cada variable captura la parte más corta posible hasta el primer separador y la última toma el resto: `H` es `\"a\"` y `R` es `\"b.c\"`. El tipo no se aplica recursivamente por sí solo: para partir por todos los puntos hay que llamar de nuevo al tipo sobre el resto.",
  },
  {
    id: "tpl-string-and-keyof",
    kind: "opcion",
    concepts: ["ts.template-literal-types"],
    difficulty: "base",
    prompt: "Copias el tipo `Getters` del manual pero te olvidas del `string &`. ¿Qué dice el compilador?",
    code: code("ts", `
type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<K>}\`]: () => T[K];
};
`),
    options: opts(
      "Error TS2344: `K` puede ser `string | number | symbol` y `Capitalize` solo acepta `string`",
      "Nada: compila y da `getName`, `getAge`…",
      "Error TS2589: la instanciación es demasiado profunda",
      "Error TS2322: `() => T[K]` no es asignable a `T[K]`",
    ),
    correct: "a",
    explanation:
      "`keyof T` es `string | number | symbol` para un `T` genérico, y `Capitalize<S extends string>` exige un `string`. El manual lo resuelve con `Capitalize<string & K>`: la intersección deja solo las claves que son cadenas. Se comprobó con TypeScript 5.9.3: `Type 'K' does not satisfy the constraint 'string'`.",
  },
  {
    id: "cond-limite-union",
    kind: "opcion",
    concepts: ["ts.template-literal-types"],
    difficulty: "trampa",
    prompt: "Quieres tipar un PIN de 5 dígitos con un template literal type. ¿Qué ocurre al compilar?",
    code: code("ts", `
type D = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
type Pin = \`\${D}\${D}\${D}\${D}\${D}\`;

const clave: Pin = "00000";
`),
    options: opts(
      "Compila: `Pin` es una unión de 100 000 literales sin problema",
      "Error TS2590: \"Expression produces a union type that is too complex to represent\"",
      "Error TS2589: \"Type instantiation is excessively deep and possibly infinite\"",
      "Error TS2344: `D` no cumple la restricción de `Pin`",
    ),
    correct: "b",
    explanation:
      "Diez opciones en cinco posiciones son 100 000 combinaciones, y el compilador (comprobado en TypeScript 5.9.3) se niega a representar una unión tan grande: TS2590. Con cuatro dígitos (10 000) sí compila. El manual avisa de que, para uniones grandes, conviene generarlas con antelación o usar `string`. Una alternativa es `` `${number}` `` o validar en ejecución.",
  },
  {
    id: "cond-retorno-condicional",
    kind: "opcion",
    concepts: ["ts.conditional-types"],
    difficulty: "trampa",
    prompt: "Declaras el tipo de retorno con un condicional y devuelves el valor correcto en cada rama. ¿Qué ocurre?",
    code: code("ts", `
function etiqueta<T extends string | number>(x: T): T extends string ? string : number {
  return typeof x === "string" ? "texto" : 1;
}
`),
    options: opts(
      "Compila: `typeof x` estrecha `T` y el compilador elige la rama correcta",
      "Error TS2589: el condicional es recursivo",
      "Dos errores TS2322: dentro del cuerpo el condicional sigue sin resolver y ni `\"texto\"` ni `1` son asignables a él",
      "Un único error TS2322, solo en `1`",
    ),
    correct: "c",
    explanation:
      "Mientras `T` es genérico, el tipo `T extends string ? string : number` está diferido: el estrechamiento de `x` no lo resuelve y ninguno de los dos valores le es asignable (se comprobó: dos TS2322). Las salidas habituales son una aserción (`as`) en el `return` o declarar sobrecargas públicas y una implementación con tipos amplios. Es una de las razones para no abusar de los tipos condicionales en firmas.",
  },
  {
    id: "tpl-nombres-en-ejecucion",
    kind: "predecir",
    concepts: ["ts.template-literal-types"],
    difficulty: "base",
    prompt:
      "El tipo `Handlers` solo existe al compilar. En ejecución, alguien construye los nombres a mano. ¿Qué imprime este código?",
    code: code("js", `
const eventos = ["click", "focus"];

const handlers = Object.fromEntries(
  eventos.map((e) => [\`on\${e[0].toUpperCase()}\${e.slice(1)}\`, () => e]),
);

console.log(Object.keys(handlers).join(","));
console.log(handlers.onFocus());
`),
    options: opts(
      "click,focus\nfocus",
      "onClick,onFocus\nonFocus",
      "onClick,onFocus\nclick",
      "onClick,onFocus\nfocus",
    ),
    correct: "d",
    explanation:
      "Las claves se construyen con la primera letra en mayúscula (`onClick`, `onFocus`); el valor de cada una es una función que devuelve su propio `e` (cada vuelta del `map` tiene su parámetro), así que `handlers.onFocus()` devuelve `\"focus\"`. Los tipos no hacen nada en ejecución: el template literal type solo garantiza que el código y el tipo describan los mismos nombres.",
  },
];
