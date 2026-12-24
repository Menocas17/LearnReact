import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-json-cast-no-valida",
    kind: "opcion",
    concepts: ["ts.por-que"],
    difficulty: "base",
    prompt:
      "El servidor responde `{\"id\":7,\"precio\":\"19.90\"}` (el precio llega como string). ¿Qué ocurre con este código, compilado con `strict`?",
    code: code("ts", `
interface Producto {
  id: number;
  precio: number;
}

const res = await fetch("/api/productos/7");
const p = (await res.json()) as Producto;
console.log(p.precio * 2);
`),
    options: opts(
      "Error de compilación: el JSON recibido no coincide con `Producto`",
      "Error en ejecución: al hacer el `as`, TypeScript comprueba que `precio` sea un number",
      "Compila y no hay error de TypeScript: `json()` devuelve `Promise<any>` y `as` no comprueba nada en ejecución. `p.precio` sigue siendo el string `\"19.90\"`",
      "Compila, y el `as` convierte `precio` en el número 19.9 al leer el JSON",
    ),
    correct: "c",
    explanation:
      "`Response.json()` está tipado como `Promise<any>`, y `any` desactiva la comprobación. El `as Producto` es una afirmación tuya: el compilador la acepta y la borra al generar el JavaScript, así que no hay comprobación ni conversión en ejecución. Los tipos describen lo que *tú dices* que llega, no lo que llega. Aquí además el `*` convierte el string a número por coerción y el bug pasa desapercibido; con `+` habría concatenado.",
  },
  {
    id: "ts-codigo-emitido",
    kind: "opcion",
    concepts: ["ts.por-que"],
    difficulty: "base",
    prompt: "¿Qué JavaScript genera el compilador para este archivo TypeScript?",
    code: code("ts", `
interface Item {
  id: number;
}
const total: number = 0;

function mostrar(item: Item, etiqueta?: string): void {
  console.log(item.id, etiqueta!);
}
`),
    options: opts(
      "`const total = 0;` y `function mostrar(item, etiqueta) { console.log(item.id, etiqueta); }`: se borran la interfaz, las anotaciones, el `?` y el `!`",
      "Lo mismo, pero `mostrar` empieza con una comprobación `if (etiqueta === undefined) throw new TypeError(...)` por el `!`",
      "Lo mismo, y además un objeto `Item` vacío en tiempo de ejecución, porque la interfaz hay que conservarla",
      "Nada: los archivos que contienen una `interface` no se emiten",
    ),
    correct: "a",
    explanation:
      "Todo lo que es sintaxis de tipos se borra: `interface`, `: number`, `?`, `: void` y también el `!` (una afirmación de no-nulo, que no comprueba nada). Comprobado con el compilador: el resultado es `const total = 0;` y `function mostrar(item, etiqueta) { console.log(item.id, etiqueta); }`. Por eso no puedes hacer `x instanceof Item` con una interfaz: en ejecución no existe.",
  },
  {
    id: "ts-predecir-tras-borrado",
    kind: "predecir",
    concepts: ["ts.por-que", "ts.tipos-basicos"],
    difficulty: "trampa",
    prompt:
      "Este es el JavaScript que queda tras borrar los tipos de `const p = JSON.parse(texto) as Producto`. ¿Qué imprime?",
    code: code("js", `
const texto = '{"id":7,"precio":"19.90","stock":null}';
const p = JSON.parse(texto);
console.log(p.precio * 2);
console.log(p.precio + 2);
console.log(typeof p.stock, p.stock?.length);
`),
    options: opts(
      "39.8\n19.902\nobject undefined",
      "39.8\n21.9\nobject 0",
      "NaN\nNaN\nnull undefined",
      "39.8\n19.902\nnull undefined",
    ),
    correct: "a",
    explanation:
      "Sin tipos, es JavaScript puro. `*` convierte el string a número (39.8), pero `+` con un string concatena (\"19.90\" + 2 es \"19.902\"). `typeof null` es `\"object\"`, un error histórico del lenguaje, y `null?.length` da `undefined`.",
  },
  {
    id: "ts-error-pero-emite",
    kind: "opcion",
    concepts: ["ts.por-que"],
    difficulty: "base",
    prompt:
      "Ejecutas `tsc app.ts` sin ninguna opción y el compilador informa de un error TS2322 en `app.ts`. ¿Qué pasa con `app.js`?",
    options: opts(
      "No se genera: `tsc` solo emite JavaScript cuando el código no tiene errores",
      "Se genera igualmente, con el JavaScript de siempre: el error se informa pero no bloquea la salida, salvo que actives `noEmitOnError`",
      "Se genera, pero con un `throw` en cada línea con error",
      "Se genera vacío",
    ),
    correct: "b",
    explanation:
      "Por defecto `noEmitOnError` es `false`: `tsc` informa de los errores y aun así emite. Lo hemos comprobado con la API del compilador (`emitSkipped` es `false` por defecto y `true` con `noEmitOnError`). Cada herramienta decide aparte: `next build` falla si hay errores de tipos, mientras que Vite solo transpila y no comprueba tipos (la propia documentación recomienda añadir `tsc --noEmit`).",
  },
  {
    id: "ts-string-mayuscula",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "trampa",
    prompt: "¿Qué líneas dan error de tipos con `strict`?",
    code: code("ts", `
let a: String = "hola";
let b: number = new Number(1);
let c: string = new String("hola");
let d: boolean = true;
`),
    options: opts(
      "Solo la línea 1: `String` no admite literales",
      "Las líneas 1, 2 y 3",
      "Las líneas 2 y 3: los objetos envoltorio no son asignables a las primitivas",
      "Ninguna",
    ),
    correct: "c",
    explanation:
      "Un literal `\"hola\"` sí es asignable a `String` (el tipo del envoltorio), pero un objeto `new Number(1)` o `new String(\"hola\")` no es asignable a `number` ni a `string`: TS2322 en las líneas 2 y 3. Por eso el manual indica usar siempre `string`, `number` y `boolean`; `String`, `Number` o `Boolean` casi nunca son lo que quieres.",
  },
  {
    id: "ts-tupla-push",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿qué líneas de este código dan error de tipos?",
    code: code("ts", `
const par: [string, number] = ["edad", 30];
par.push(31);
console.log(par[2]);
console.log(par.length);
`),
    options: opts(
      "Solo la línea 3 (TS2493, la tupla no tiene un elemento en el índice 2): `push` compila, aunque en ejecución sí añade el elemento",
      "Solo la línea 2: `push` está prohibido en tuplas porque tienen longitud fija",
      "Las líneas 2 y 3",
      "Ninguna: una tupla es un array y admite cualquier índice",
    ),
    correct: "a",
    explanation:
      "Un tipo tupla fija la longitud y el tipo por posición al *leer* (`par[2]` es error TS2493), pero sus métodos son los de `Array`, y `push(31)` es válido porque 31 es un number. Es una limitación conocida: usa `readonly [string, number]` si quieres impedirlo (con `readonly` el método `push` ni existe). `par.push(true)` sí daría error, porque `true` no es `string | number`.",
  },
  {
    id: "ts-unknown-vs-any",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "base",
    prompt: "Con `strict`, ¿qué líneas dan error?",
    code: code("ts", `
declare const a: any;
declare const u: unknown;
a.foo();
u.foo();
const s1: string = a;
const s2: string = u;
`),
    options: opts(
      "Ninguna",
      "Las líneas 3 y 4",
      "Las líneas 4, 5 y 6",
      "Solo la 4 y la 6: `any` se deja usar como cualquier cosa; `unknown` no, hasta que lo compruebes",
    ),
    correct: "d",
    explanation:
      "`any` desactiva la comprobación: se puede llamar, leer y asignar a cualquier tipo. `unknown` es el tipo seguro de \"no sé qué es\": acepta cualquier valor, pero no puedes hacer nada con él hasta estrecharlo (por ejemplo con `typeof`). Da `u.foo()` → TS18046 y `const s2: string = u` → TS2322.",
  },
  {
    id: "ts-never-exhaustivo",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "trampa",
    prompt:
      "Tu `area` ya cubría `circulo` y `cuadrado`. Alguien añade `{ kind: \"triangulo\"; base: number; altura: number }` a `Forma` y no toca la función. ¿Qué ocurre?",
    code: code("ts", `
type Forma =
  | { kind: "circulo"; radio: number }
  | { kind: "cuadrado"; lado: number };

function area(forma: Forma): number {
  switch (forma.kind) {
    case "circulo":
      return Math.PI * forma.radio ** 2;
    case "cuadrado":
      return forma.lado ** 2;
    default: {
      const _exhaustivo: never = forma;
      return _exhaustivo;
    }
  }
}
`),
    options: opts(
      "Nada: `never` acepta cualquier valor",
      "Error TS2322 en la línea de `_exhaustivo`: en `default` la forma restante (el triángulo) ya no es `never`. El compilador te señala el caso que falta",
      "Nada en compilación; al llegar un triángulo, el programa lanza un error en ejecución",
      "Error en el `switch`: TypeScript exige un `case` por cada miembro de la unión",
    ),
    correct: "b",
    explanation:
      "`never` es el tipo vacío: ningún valor es asignable a él. Mientras todos los casos estén cubiertos, en `default` la forma tiene tipo `never` y la asignación compila; al añadir un miembro, el valor restante ya no es `never` y aparece TS2322 justo donde falta tratarlo. Es la forma de convertir \"se me olvidó un caso\" en un error de compilación. (El `switch` por sí mismo no exige casos.)",
  },
  {
    id: "ts-void-retorno",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿cuál de estas declaraciones da error de tipos?",
    code: code("ts", `
function a(): void { return undefined; }
function b(): void { }
function c(): void { return 42; }
const d: () => void = () => 42;
`),
    options: opts(
      "Solo la `a`: `void` y `undefined` son tipos distintos",
      "Solo la `c`: una función declarada con retorno `void` no puede devolver un valor. La `d` sí compila (lo veremos en la siguiente lección)",
      "La `a` y la `c`",
      "La `c` y la `d`",
    ),
    correct: "b",
    explanation:
      "`return undefined` es válido en una función `void`; `return 42` en una declaración con `: void` es TS2322. La `d` compila porque un *tipo función* con retorno `void` acepta funciones que devuelven otra cosa (el valor se ignora): lo veremos en detalle en la lección de funciones.",
  },
  {
    id: "ts-strict-null-checks",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "base",
    prompt: "¿Qué pasa con este código con `strictNullChecks` activado, y con él desactivado?",
    code: code("ts", `
const campo = document.querySelector("input");
campo.value = "";
`),
    options: opts(
      "Con `strictNullChecks`: error TS18047 (`campo` es posiblemente `null`). Sin él: compila, y en ejecución falla si la página no tiene ningún `input`",
      "Compila en ambos casos: `querySelector` devuelve siempre un `HTMLInputElement`",
      "Da error en ambos casos: `querySelector` devuelve `Element`, que no tiene `value`",
      "Da error solo sin `strictNullChecks`",
    ),
    correct: "a",
    explanation:
      "`querySelector(\"input\")` devuelve `HTMLInputElement | null`. Con `strictNullChecks`, `null` y `undefined` tienen su propio tipo y no puedes usar el valor sin comprobar (`if (campo) …` o `campo?.…`). Sin la opción, el compilador ignora el `null`, compila y el fallo ocurre en ejecución. Por eso `strict` activa `strictNullChecks`.",
  },
  {
    id: "ts-object-llaves",
    kind: "opcion",
    concepts: ["ts.tipos-basicos"],
    difficulty: "trampa",
    prompt: "Con `strict`, ¿qué líneas dan error?",
    code: code("ts", `
const a: object = 1;
const b: {} = 1;
const c: {} = null;
const d: Object = "hola";
const e: object = [1, 2];
`),
    options: opts(
      "Solo la 1",
      "Las líneas 1, 2, 3 y 4",
      "Las líneas 3 y 5",
      "Solo las líneas 1 y 3: `object` excluye las primitivas; `{}` y `Object` aceptan cualquier valor que no sea `null` ni `undefined`, incluidas las primitivas",
    ),
    correct: "d",
    explanation:
      "`object` significa \"no primitivo\" (objetos, arrays, funciones): 1 no lo cumple. `{}` y `Object` aceptan cualquier valor no nulo, incluidos números y strings, porque las primitivas tienen esos métodos; pero no `null` ni `undefined` con `strictNullChecks`. Por eso `{}` y `Object` casi nunca expresan lo que quien los escribe quiere decir (\"un objeto\"): el manual recomienda `object` en lugar de `Object`.",
  },
];
