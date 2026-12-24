import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-infiere-const-let",
    kind: "opcion",
    concepts: ["ts.inferencia"],
    difficulty: "base",
    prompt: "Con `strict`, ¿qué tipos infiere TypeScript para `a`, `b`, la propiedad `o.k` y `l`?",
    code: code("ts", `
let a = "x";
const b = "x";
const o = { k: "x" };
const l = [1, "a"];
`),
    options: opts(
      "`a: string`, `b: string`, `o.k: string`, `l: (string | number)[]`",
      "`a: string`, `b: \"x\"`, `o.k: string`, `l: (string | number)[]`",
      "`a: \"x\"`, `b: \"x\"`, `o.k: \"x\"`, `l: [number, string]`",
      "`a: string`, `b: \"x\"`, `o.k: \"x\"`, `l: [number, string]`",
    ),
    correct: "b",
    explanation:
      "Una `const` no puede cambiar, así que su tipo es el literal `\"x\"`; un `let` sí, así que se *ensancha* (widening) a `string`. Las propiedades de un objeto son modificables, de modo que `o.k` también se ensancha a `string`: el manual lo explica porque los tipos sirven tanto para leer como para escribir. Un array con elementos de varios tipos infiere la unión `(string | number)[]` (no una tupla: eso solo ocurre si lo pides, por ejemplo con `as const` o con una anotación). Comprobado con el compilador.",
  },
  {
    id: "ts-widening-opciones-fetch",
    kind: "opcion",
    concepts: ["ts.inferencia"],
    difficulty: "trampa",
    prompt:
      "Al extraer las opciones a una constante, la llamada da error TS2345 (`string` no es asignable a `\"GET\" | \"POST\"`). ¿Cuál de estas correcciones **no** elimina el error?",
    code: code("ts", `
type Opciones = { method: "GET" | "POST" };
declare function pedir(url: string, opciones: Opciones): void;

const opciones = { method: "GET" };
pedir("/api", opciones);
`),
    options: opts(
      "`const opciones = { method: \"GET\" } as const;`",
      "`const opciones: Opciones = { method: \"GET\" };`",
      "`const opciones = { method: \"GET\" as const };`",
      "`const opciones = { method: \"GET\" } as { method: string };`",
    ),
    correct: "d",
    explanation:
      "`method` se infiere como `string` porque la propiedad podría reasignarse. Las tres primeras soluciones fijan el literal (`as const`, una anotación que da contexto o `as const` en el valor) y compilan. La cuarta *afirma* un tipo igual de ancho que el inferido: el error sigue ahí. Con la llamada en línea (`pedir(\"/api\", { method: \"GET\" })`) no hay problema, porque el parámetro da un tipo contextual al literal.",
  },
  {
    id: "ts-retorno-inferido-union",
    kind: "opcion",
    concepts: ["ts.inferencia", "ts.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué tipo de retorno infiere TypeScript (con `strict`) para esta función?",
    code: code("ts", `
function etiqueta(stock: number) {
  if (stock > 10) return "disponible";
  if (stock > 0) return "últimas unidades";
}
`),
    options: opts(
      "`\"disponible\" | \"últimas unidades\" | undefined`: la unión de lo que devuelve cada `return`, más `undefined` por el camino que llega al final sin devolver nada",
      "`string`: los literales se ensanchan siempre",
      "`void`, porque no todos los caminos devuelven",
      "Da error: falta un `return` al final",
    ),
    correct: "a",
    explanation:
      "El tipo de retorno se infiere de los `return`. Como hay un camino que termina sin devolver nada, `undefined` entra en la unión: el compilador no te obliga a escribir ese `return` final (solo lo haría la opción `noImplicitReturns`, que no está en `strict`, y daría TS7030), pero el tipo avisa de que el llamador puede recibir `undefined`. Es un ejemplo de por qué conviene mirar el tipo inferido: si querías un `string`, la anotación `: string` te habría señalado el hueco.",
  },
  {
    id: "ts-contexto-callbacks",
    kind: "opcion",
    concepts: ["ts.inferencia"],
    difficulty: "base",
    prompt: "Con `strict` (es decir, con `noImplicitAny`), ¿qué líneas dan error?",
    code: code("ts", `
const nums = [3, 1, 2];
const a = nums.map(n => n.toFixed(1));
const dbl = n => n * 2;
const triple: (n: number) => number = n => n * 3;
function aplicar(f, x: number) { return f(x); }
`),
    options: opts(
      "Solo la línea 3",
      "Las líneas 2, 3 y 5",
      "Las líneas 3 y 5: en esas dos, el parámetro no recibe tipo contextual y queda como `any` implícito (TS7006)",
      "Ninguna: TypeScript infiere los parámetros por el uso que se les da dentro de la función",
    ),
    correct: "c",
    explanation:
      "En la línea 2 el callback aparece donde TypeScript sabe cómo se llamará (`map` le pasa un `number`), así que `n` recibe tipo por *contextual typing*. En la 4, la anotación de la variable da el contexto. En la 3 y la 5 no hay contexto: el parámetro no se infiere del *uso* dentro del cuerpo, sino de dónde aparece la función. Sin contexto ni anotación es un `any` implícito, y `noImplicitAny` lo convierte en error TS7006.",
  },
  {
    id: "ts-parametros-opcionales",
    kind: "opcion",
    concepts: ["ts.funciones"],
    difficulty: "base",
    prompt: "Con esta firma, ¿cuál de las llamadas da error de tipos?",
    code: code("ts", `
function f(a: number, b?: number, c = 5, ...rest: string[]) {}

f(1);
f(1, undefined, undefined, "a", "b");
f(1, 2, 3, 4);
f(1, 2);
`),
    options: opts(
      "`f(1)`: faltan argumentos",
      "`f(1, 2, 3, 4)`: lo que va después del tercer argumento debe ser string; `4` es un number",
      "`f(1, undefined, undefined, \"a\", \"b\")`: no se puede pasar `undefined` explícito",
      "`f(1, 2)`: `c` no tiene valor",
    ),
    correct: "b",
    explanation:
      "`b?: number` es opcional (su tipo es `number | undefined`) y `c = 5` también es opcional: con un valor por defecto, el parámetro se infiere como `number` y se puede omitir o pasar `undefined`. `...rest: string[]` recoge todos los argumentos restantes y todos deben ser string. Por eso `f(1)`, `f(1, 2)` y la llamada con `undefined` explícito compilan, y `f(1, 2, 3, 4)` da TS2345 en el `4`.",
  },
  {
    id: "ts-sobrecarga-union",
    kind: "opcion",
    concepts: ["ts.funciones"],
    difficulty: "trampa",
    prompt: "¿Cuál de estas llamadas da error y por qué?",
    code: code("ts", `
function len(x: string): number;
function len(x: unknown[]): number;
function len(x: string | unknown[]): number {
  return x.length;
}

declare const valor: string | unknown[];
len("hola");
len([1, 2]);
len(valor);
`),
    options: opts(
      "`len(\"hola\")`: la implementación pide una unión y no un string",
      "`len([1, 2])`: los arrays no coinciden con ninguna firma",
      "Las tres, porque la firma de la implementación no es visible desde fuera",
      "Solo `len(valor)` (TS2769): cada llamada debe encajar con **una** de las firmas visibles y una unión no encaja con ninguna por separado",
    ),
    correct: "d",
    explanation:
      "Las firmas visibles son las dos de arriba; la de la implementación no cuenta desde fuera. Una llamada se resuelve contra cada firma por orden, y `string | unknown[]` no es asignable ni a `string` ni a `unknown[]`: error TS2769 \"No overload matches this call\". El manual lo recomienda así: si puedes usar un parámetro con unión en lugar de sobrecargas, hazlo. Con una sola firma `len(x: string | unknown[]): number` las tres llamadas compilan.",
  },
  {
    id: "ts-this-parametro",
    kind: "opcion",
    concepts: ["ts.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué línea da error de tipos?",
    code: code("ts", `
function saludar(this: { nombre: string }, saludo: string) {
  return saludo + ", " + this.nombre;
}

const ana = { nombre: "Ana", saludar };
ana.saludar("Hola");
const suelta = ana.saludar;
suelta("Hola");
saludar.call({ nombre: "Luis" }, "Buenas");
`),
    options: opts(
      "Solo la 8: `suelta(\"Hola\")` se llama sin objeto, y el `this` declarado exige `{ nombre: string }` (TS2684)",
      "La 6: no puedes llamar a un método con un parámetro `this`",
      "La 6 y la 8",
      "Ninguna: `this` es un parámetro más y se puede omitir",
    ),
    correct: "a",
    explanation:
      "`this: { nombre: string }` no es un parámetro real: JavaScript no permite un parámetro llamado `this`, así que TypeScript usa esa posición para declarar el tipo del `this` y lo borra al compilar. `ana.saludar(\"Hola\")` cumple, porque se llama como método de un objeto con `nombre`; `saludar.call(...)` también. `suelta(\"Hola\")` pierde el objeto y da TS2684. Es el mismo bug que en JavaScript (`this` depende de cómo se llama), pero ahora lo detecta el compilador.",
  },
  {
    id: "ts-predecir-this-borrado",
    kind: "predecir",
    concepts: ["ts.funciones"],
    difficulty: "trampa",
    prompt:
      "Este es el JavaScript que queda de la pregunta anterior tras borrar los tipos (en un módulo ES). ¿Qué imprime?",
    code: code("js", `
function saludar(saludo) {
  return saludo + ", " + this.nombre;
}
const ana = { nombre: "Ana", saludar };
const suelta = ana.saludar;
console.log(ana.saludar("Hola"));
console.log(saludar.call({ nombre: "Luis" }, "Buenas"));
try {
  suelta("Hey");
} catch (e) {
  console.log(e.constructor.name);
}
`),
    options: opts(
      "Hola, Ana\nBuenas, Luis\nHey, undefined",
      "Hola, Ana\nBuenas, Luis\nReferenceError",
      "Hola, Ana\nBuenas, Luis\nTypeError",
      "Hola, Ana\nBuenas, Luis",
    ),
    correct: "c",
    explanation:
      "Sin tipos, `this` depende de cómo se llame la función. `ana.saludar(...)` usa `ana`; `call` fija el objeto; y `suelta(\"Hey\")` se llama sin objeto: en un módulo ES (modo estricto) `this` es `undefined` y leer `this.nombre` lanza un `TypeError`. El compilador te habría avisado con TS2684 en la pregunta anterior, pero solo porque tú declaraste el `this`.",
  },
  {
    id: "ts-void-callbacks",
    kind: "opcion",
    concepts: ["ts.funciones"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿qué líneas dan error?",
    code: code("ts", `
const ids: number[] = [];
const f: () => void = () => ids.push(1);
[1, 2, 3].forEach(n => n * 2);
function g(): void { return ids.push(1); }
const r = f();
r.toFixed();
`),
    options: opts(
      "Solo la 2: un callback `void` no puede devolver un number",
      "Las líneas 2, 3 y 4",
      "Las líneas 2 y 4",
      "Solo las líneas 4 y 6: un *tipo función* con retorno `void` acepta funciones que devuelven otra cosa (la 2 y la 3 compilan), pero una función declarada con `: void` no puede devolver un valor, y el resultado `void` no se puede usar como number",
    ),
    correct: "d",
    explanation:
      "Según el manual, un tipo función contextual con retorno `void` puede implementarse con una función que devuelva cualquier valor, que simplemente se ignora: por eso `forEach` acepta `n => n * 2` y `f` acepta `() => ids.push(1)`. La excepción es una función con la anotación `: void` escrita en su propia definición (línea 4): no debe devolver nada (TS2322). Y el valor de `f()` sigue siendo `void`: `r.toFixed()` da TS2339.",
  },
  {
    id: "ts-predecir-foreach-map",
    kind: "predecir",
    concepts: ["ts.funciones"],
    difficulty: "trampa",
    prompt:
      "En TypeScript, `a` es `void`, `b` es `void[]` y `c` es `number[]`. Es decir, el compilador distingue lo que el callback devuelve. ¿Qué imprime el JavaScript resultante?",
    code: code("js", `
const a = [1, 2, 3].forEach(n => n * 2);
const b = [1, 2, 3].map(n => { n * 2; });
const c = [1, 2, 3].map(n => n * 2);
console.log(a, b.join("|"), c.join("|"));
`),
    options: opts(
      "undefined || 2|4|6",
      "2,4,6 2|4|6 2|4|6",
      "undefined 2|4|6 2|4|6",
      "undefined undefined|undefined|undefined 2|4|6",
    ),
    correct: "a",
    explanation:
      "`forEach` devuelve `undefined` siempre y descarta lo que devuelva el callback. En `b`, las llaves convierten la flecha en un cuerpo de bloque sin `return`: cada llamada devuelve `undefined`, y `join` convierte `undefined` en cadena vacía (por eso quedan solo los dos separadores: `||`). Este es justo el descuido que el tipo `void[]` delata.",
  },
  {
    id: "ts-recursion-retorno",
    kind: "opcion",
    concepts: ["ts.inferencia", "ts.funciones"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿qué ocurre con esta función?",
    code: code("ts", `
function fib(n: number) {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
`),
    options: opts(
      "Compila: infiere `number`",
      "Error TS7006: el parámetro `n` no tiene tipo",
      "Error TS7023: la función tiene tipo de retorno `any` implícito porque se llama a sí misma en un `return`; hay que anotar `: number`",
      "Compila y el tipo de retorno es `any`, sin avisar",
    ),
    correct: "c",
    explanation:
      "Para inferir el retorno hay que mirar el tipo de `fib(n - 1) + fib(n - 2)`, que depende del retorno de `fib`: una definición circular. TypeScript no la resuelve y, con `noImplicitAny`, da TS7023 (la función \"implicitly has return type 'any' because it does not have a return type annotation and is referenced directly or indirectly in one of its return expressions\"). Es una de las excepciones a \"deja que el retorno se infiera\": en funciones recursivas, anota el retorno.",
  },
];
