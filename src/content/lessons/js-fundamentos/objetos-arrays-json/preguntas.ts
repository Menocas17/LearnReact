import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "objetos-corchetes-variable",
    kind: "predecir",
    concepts: ["js.objetos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const field = "name";
const user = { name: "Ana", field: "rol" };
const patch = { [field]: "Luis" };
console.log(user.field, user[field], patch.name);
`),
    options: opts("rol Ana Luis", "Ana Ana Luis", "rol Ana undefined", "Ana rol Luis"),
    correct: "a",
    explanation:
      "Con punto, lo que escribes es el nombre literal de la propiedad: user.field lee la clave \"field\". Con corchetes se evalúa la expresión: user[field] lee user[\"name\"]. En el literal, [field] es una clave computada, así que patch queda como { name: \"Luis\" }.",
  },
  {
    id: "objetos-inexistente-in-delete",
    kind: "predecir",
    concepts: ["js.objetos"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const settings = { theme: undefined };
console.log(settings.theme, settings.lang);
console.log("theme" in settings, "lang" in settings);
delete settings.theme;
console.log("theme" in settings);
console.log(settings.lang.toUpperCase());
`),
    options: opts(
      "undefined undefined\ntrue false\nfalse\nUncaught TypeError",
      "undefined Uncaught ReferenceError",
      "undefined undefined\nfalse false\nfalse\nundefined",
      "undefined undefined\ntrue false\ntrue\nUncaught TypeError",
    ),
    correct: "a",
    explanation:
      "Leer una propiedad que no existe no es un error: da undefined. Por eso settings.theme y settings.lang se ven iguales, y solo in distingue \"existe con valor undefined\" de \"no existe\". delete elimina la propiedad (no la pone a undefined). El error llega al ir un nivel más: settings.lang es undefined y undefined.toUpperCase() lanza TypeError.",
  },
  {
    id: "arrays-length-vaciar",
    kind: "predecir",
    concepts: ["js.arrays"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const original = [1, 2, 3];
const alias = original;
const copy = original.slice();
alias.length = 0;
console.log(original.length, copy.length, alias === original);
copy.length = 5;
console.log(copy[4], copy.join("-"));
`),
    options: opts(
      "0 3 true\nundefined 1-2-3--",
      "3 3 true\nundefined 1-2-3",
      "0 0 true\nundefined ",
      "0 3 false\nnull 1-2-3-null-null",
    ),
    correct: "a",
    explanation:
      "length se puede asignar: ponerlo a 0 vacía el array en sitio, y como alias y original son el mismo array, ambos quedan vacíos. slice creó un array distinto, así que copy no se entera. Subir length añade huecos (no elementos): leerlos da undefined y join los trata como cadenas vacías.",
  },
  {
    id: "arrays-splice-retorno",
    kind: "predecir",
    concepts: ["js.arrays"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const todos = ["a", "b", "c", "d"];
const removed = todos.splice(1, 2);
const rest = todos.toSpliced(0, 1);
console.log(removed.join(","));
console.log(todos.join(","));
console.log(rest.join(","), todos.at(-1));
`),
    options: opts(
      "b,c\na,d\nd d",
      "a,d\na,d\nd d",
      "b,c\na,b,c,d\nb,c,d d",
      "a,d\na,b,c,d\nb,c,d undefined",
    ),
    correct: "a",
    explanation:
      "splice muta el array y devuelve los elementos eliminados (no el array resultante): removed es [\"b\", \"c\"] y todos queda [\"a\", \"d\"]. toSpliced hace lo mismo sobre una copia y devuelve esa copia, sin tocar todos. at(-1) cuenta desde el final.",
  },
  {
    id: "arrays-nan-includes",
    kind: "predecir",
    concepts: ["js.arrays"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const values = [1, NaN, 3];
console.log(values.indexOf(NaN), values.includes(NaN));
console.log([, 1].includes(undefined), [, 1].indexOf(undefined));
`),
    options: opts("-1 true\ntrue -1", "1 true\ntrue 0", "-1 false\nfalse -1", "1 true\nfalse -1"),
    correct: "a",
    explanation:
      "indexOf compara con === y NaN === NaN es false, así que nunca lo encuentra. includes usa SameValueZero, que sí considera NaN igual a NaN. Con huecos pasa algo parecido: includes trata el hueco como undefined, pero indexOf se salta los huecos.",
  },
  {
    id: "json-roundtrip-fecha-map",
    kind: "predecir",
    concepts: ["js.json"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const order = {
  createdAt: new Date(0),
  tags: new Map([["vip", true]]),
  total: Infinity,
};
const copy = JSON.parse(JSON.stringify(order));
console.log(typeof copy.createdAt, JSON.stringify(copy.tags), copy.total);
console.log(copy.createdAt.getTime());
`),
    options: opts(
      "string {} null\nUncaught TypeError",
      "object {\"vip\":true} Infinity\n0",
      "string [[\"vip\",true]] null\nUncaught TypeError",
      "object {} null\n0",
    ),
    correct: "a",
    explanation:
      "JSON solo conoce strings, números finitos, booleanos, null, arrays y objetos planos. La fecha se convierte en un string ISO (vía toJSON) y vuelve como string; el Map no tiene propiedades propias enumerables y queda como {}; Infinity se convierte en null. Los strings no tienen getTime, así que la última línea lanza TypeError.",
  },
  {
    id: "json-stringify-que-se-pierde",
    kind: "predecir",
    concepts: ["js.json"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const datos = {
  a: undefined,
  b: () => 1,
  c: NaN,
  d: [undefined, () => 1],
  e: new Date(0),
  f: new Map([[1, 2]]),
  g: Symbol("s"),
};
console.log(JSON.stringify(datos));
`),
    options: opts(
      "{\"c\":null,\"d\":[null,null],\"e\":\"1970-01-01T00:00:00.000Z\",\"f\":{}}",
      "{\"a\":null,\"b\":null,\"c\":null,\"d\":[null,null],\"e\":\"1970-01-01T00:00:00.000Z\",\"f\":{}}",
      "{\"c\":null,\"d\":[],\"e\":0,\"f\":{\"1\":2}}",
      "Uncaught TypeError",
    ),
    correct: "a",
    explanation:
      "En propiedades de un objeto, undefined, las funciones y los Symbol se omiten por completo (a, b y g desaparecen). NaN se serializa como null. En un array no se pueden omitir sin cambiar las posiciones, así que undefined y las funciones se convierten en null. El Date usa su método toJSON, que devuelve el string ISO. Un Map no tiene propiedades propias enumerables, así que sale como {}. Nada de esto lanza error: JSON.stringify pierde información en silencio (solo lanza con BigInt o referencias circulares).",
  },
  {
    id: "arrays-huecos-iteracion",
    kind: "predecir",
    concepts: ["js.arrays"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (en un array, join muestra los huecos y los undefined como cadena vacía).",
    code: code("js", `
const huecos = new Array(3).map((_, i) => i);
const real = Array.from({ length: 3 }, (_, i) => i);

let visitados = 0;
[1, , 3].forEach(() => visitados++);

console.log(huecos.join("-"), real.join("-"), [1, , 3].join("-"), visitados);
`),
    options: opts(
      "-- 0-1-2 1--3 2",
      "0-1-2 0-1-2 1--3 3",
      "-- 0-1-2 1-undefined-3 3",
      "-- 0-1-2 1--3 3",
    ),
    correct: "a",
    explanation:
      "new Array(3) crea un array con 3 huecos (posiciones que no existen), no con 3 undefined, y map se salta los huecos: devuelve otro array de 3 huecos, que join muestra como \"--\". Array.from({ length: 3 }, fn) sí crea las 3 posiciones. [1, , 3] tiene un hueco en el índice 1: join lo trata como cadena vacía (\"1--3\") y forEach no lo visita, por eso visitados es 2 y no 3.",
  },
  {
    id: "arrays-fill-compartido",
    kind: "predecir",
    concepts: ["js.arrays", "js.objetos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const grid = new Array(2).fill([]);
grid[0].push("x");

const grid2 = Array.from({ length: 2 }, () => []);
grid2[0].push("x");

console.log(
  grid.map((fila) => fila.length).join(),
  grid2.map((fila) => fila.length).join(),
  grid[0] === grid[1],
);
`),
    options: opts(
      "1,1 1,0 true",
      "1,0 1,0 false",
      "1,1 1,1 true",
      "1,0 1,1 false",
    ),
    correct: "a",
    explanation:
      "fill([]) evalúa el [] una sola vez y pone ESA misma referencia en las dos posiciones: grid[0] y grid[1] son el mismo array, así que el push se ve en ambas filas. Array.from con una función ejecuta el callback una vez por posición, creando un array nuevo cada vez. Regla general: fill con un objeto o array comparte la referencia; úsalo solo con primitivos o genera cada valor con Array.from.",
  },
  {
    id: "objetos-in-heredado",
    kind: "predecir",
    concepts: ["js.objetos", "js.arrays"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
console.log(
  "toString" in {},
  Object.hasOwn({}, "toString"),
  "length" in [],
  0 in ["a"],
  1 in ["a"],
);
`),
    options: opts(
      "true false true true false",
      "false false true true false",
      "true true true true false",
      "true false true false false",
    ),
    correct: "a",
    explanation:
      "in busca la propiedad en el objeto y en toda su cadena de prototipos: toString existe en Object.prototype, así que \"toString\" in {} es true aunque el objeto esté vacío; Object.hasOwn solo mira propiedades propias y da false. \"length\" in [] es true (es una propiedad propia de los arrays). En los arrays, el operador in trabaja con índices como claves: 0 in [\"a\"] es true porque existe el índice 0 y 1 in [\"a\"] es false (no confundir con \"a\" in array, que busca una clave, no un valor).",
  },
];
