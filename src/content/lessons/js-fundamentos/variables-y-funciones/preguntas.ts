import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "funciones-arrow-objeto",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const ids = [1, 2];
const a = ids.map((id) => { id });
const b = ids.map((id) => ({ id }));
const c = ids.map((id) => {
  return { id };
});
console.log(a[0]);
console.log(b[0].id, c[1].id);
`),
    options: opts("undefined\n1 2", "1\n1 2", "[object Object]\n1 2", "Uncaught SyntaxError"),
    correct: "a",
    explanation:
      "Tras => una llave abre el cuerpo de la función, no un objeto. En a, { id } es un bloque que evalúa id y lo descarta: no hay return, así que cada callback devuelve undefined. Para devolver un objeto con return implícito hay que envolverlo en paréntesis, como en b; c usa cuerpo de bloque con return explícito.",
  },
  {
    id: "funciones-default-null",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function label(name = "anónimo") {
  return "[" + name + "]";
}
console.log(label());
console.log(label(undefined));
console.log(label(null));
console.log(label(""));
`),
    options: opts(
      "[anónimo]\n[anónimo]\n[null]\n[]",
      "[anónimo]\n[anónimo]\n[anónimo]\n[anónimo]",
      "[anónimo]\n[undefined]\n[null]\n[]",
      "[anónimo]\n[anónimo]\n[anónimo]\n[]",
    ),
    correct: "a",
    explanation:
      "El valor por defecto solo se usa cuando el argumento es undefined (omitirlo equivale a pasar undefined). null y \"\" son valores reales y se respetan. Si quieres cubrir también null, usa name ?? \"anónimo\" dentro de la función.",
  },
  {
    id: "funciones-default-por-llamada",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
let calls = 0;
function nextId() {
  calls++;
  return calls;
}
function addItem(item, list = [], id = nextId()) {
  list.push(item);
  return id + ":" + list.length;
}
console.log(addItem("a"));
console.log(addItem("b"));
console.log(addItem("c", undefined, 99));
console.log(calls);
`),
    options: opts(
      "1:1\n2:1\n99:1\n2",
      "1:1\n1:2\n99:3\n1",
      "1:1\n2:2\n99:3\n2",
      "1:1\n2:1\n99:1\n3",
    ),
    correct: "a",
    explanation:
      "Los valores por defecto se evalúan en cada llamada en la que hacen falta: cada llamada sin list recibe un array nuevo (no se comparte como en Python) y nextId() se ejecuta solo cuando id llega como undefined. En la tercera llamada id vale 99, así que nextId no se llama y calls se queda en 2.",
  },
  {
    id: "variables-const-mutar",
    kind: "predecir",
    concepts: ["js.variables"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const items = ["a"];
items.push("b");
console.log(items.join(","));
try {
  items = ["c"];
} catch (e) {
  console.log(e.name);
}
console.log(items.length);
`),
    options: opts("a,b\nTypeError\n2", "Uncaught TypeError", "a,b\n1", "a,b\nSyntaxError\n2"),
    correct: "a",
    explanation:
      "const impide reasignar la variable, no modificar el objeto al que apunta: push funciona. La reasignación lanza un TypeError en tiempo de ejecución (\"Assignment to constant variable\"), que aquí se captura; items sigue apuntando al mismo array con 2 elementos.",
  },
  {
    id: "funciones-handler-referencia",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "base",
    prompt:
      "button() imita lo que hace React con onClick: guarda la prop y la llama cuando hay un click. ¿Qué imprime?",
    code: code("js", `
const log = [];
function handleDelete(id) {
  log.push("borrar " + id);
}
function button(props) {
  return { click: () => props.onClick?.() };
}
const a = button({ onClick: handleDelete(1) });
const b = button({ onClick: () => handleDelete(2) });
log.push("--- click ---");
a.click();
b.click();
console.log(log.join("\\n"));
`),
    options: opts(
      "borrar 1\n--- click ---\nborrar 2",
      "--- click ---\nborrar 1\nborrar 2",
      "borrar 1\nborrar 2\n--- click ---",
      "--- click ---\nborrar 2",
    ),
    correct: "a",
    explanation:
      "handleDelete(1) se ejecuta al construir las props (en React, durante el render) y lo que se guarda como onClick es su resultado, undefined; por eso el click de a no hace nada. En b se pasa una función que todavía no se ha llamado: se ejecuta solo con el click.",
  },
  {
    id: "funciones-rest-arguments",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
function sum(...nums) {
  return nums.reduce((acc, n) => acc + n, 0);
}
function legacy() {
  return Array.isArray(arguments) + " " + arguments.length;
}
function outer() {
  const inner = () => arguments.length;
  return inner(1, 2, 3);
}
console.log(sum(1, 2, 3));
console.log(legacy(1, 2));
console.log(outer("x"));
`),
    options: opts("6\nfalse 2\n1", "6\ntrue 2\n3", "6\nfalse 2\n3", "6\ntrue 2\nUncaught ReferenceError"),
    correct: "a",
    explanation:
      "Los rest params son un array de verdad. arguments es un objeto parecido a un array (no tiene map ni reduce). Las arrow functions no tienen arguments propio: inner ve el de outer, que recibió un solo argumento.",
  },
  {
    id: "funciones-arrow-bloque-map",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (join sin argumentos separa con comas).",
    code: code("js", `
const a = [1, 2, 3].map((n) => { n * 2 });
const b = [1, 2, 3].map((n) => n * 2);
const c = [1].map((n) => ({ n }));
console.log(a.join(), b.join(), JSON.stringify(c));
`),
    options: opts(
      ",, 2,4,6 [{\"n\":1}]",
      "2,4,6 2,4,6 [{\"n\":1}]",
      "undefined,undefined,undefined 2,4,6 [{\"n\":1}]",
      ",, 2,4,6 [null]",
    ),
    correct: "a",
    explanation:
      "En la primera arrow, las llaves abren un bloque: n * 2 se evalúa y se descarta, y como no hay return cada llamada devuelve undefined. El array es [undefined, undefined, undefined] y join convierte undefined en cadena vacía, de ahí \",,\" (y no \"undefined,…\"). En la segunda, sin llaves, el valor de la expresión es el return implícito. En la tercera, los paréntesis hacen que {} sea un objeto literal y no un bloque.",
  },
  {
    id: "variables-alcance-bloque",
    kind: "predecir",
    concepts: ["js.variables"],
    difficulty: "trampa",
    prompt: "El código se ejecuta como módulo ES. ¿Qué imprime?",
    code: code("js", `
{
  let x = 1;
  {
    let x = 2;
  }
  var y = x;
}
console.log(y, typeof x);
`),
    options: opts(
      "1 undefined",
      "2 undefined",
      "1 number",
      "Uncaught ReferenceError",
    ),
    correct: "a",
    explanation:
      "let tiene alcance de bloque: el x = 2 del bloque interior es otra variable que desaparece al cerrarse, así que y recibe el x exterior (1). var, en cambio, se declara en el alcance de la función (aquí, el módulo), por eso y sigue existiendo fuera del bloque. Y x, declarada con let dentro del primer bloque, no existe fuera: typeof sobre un identificador no declarado devuelve \"undefined\" en lugar de lanzar ReferenceError (a diferencia de leerlo directamente).",
  },
  {
    id: "funciones-pura-muta-argumento",
    kind: "predecir",
    concepts: ["js.funciones", "js.variables"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const original = [3, 1, 2];

function ordenar(lista) {
  return lista.sort();
}
function ordenarPuro(lista) {
  return [...lista].sort();
}

const copia = ordenarPuro(original);
console.log(original.join(), copia.join());
ordenar(original);
console.log(original.join());
`),
    options: opts(
      "3,1,2 1,2,3\n1,2,3",
      "1,2,3 1,2,3\n1,2,3",
      "3,1,2 1,2,3\n3,1,2",
      "3,1,2 1,2,3\nUncaught TypeError",
    ),
    correct: "a",
    explanation:
      "ordenarPuro trabaja sobre una copia ([...lista]), así que original sigue siendo [3, 1, 2]. ordenar, en cambio, llama a sort directamente sobre el array que recibe: sort ordena EN SITIO, y como los arrays se pasan por referencia, original queda ordenado aunque la función 'solo' haga un return. const no lo impide: protege la variable, no el contenido. Esa es la diferencia entre una función pura y una que tiene efectos laterales sobre sus argumentos.",
  },
  {
    id: "funciones-default-parametros-previos",
    kind: "predecir",
    concepts: ["js.funciones"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (join sin argumentos separa con comas y deja vacíos los null).",
    code: code("js", `
function f(a, b = a * 2, c = b + 1) {
  return [a, b, c];
}
console.log(f(1).join(), f(1, undefined, 10).join(), f(1, null).join());
`),
    options: opts(
      "1,2,3 1,2,10 1,,1",
      "1,2,3 1,2,10 1,0,1",
      "1,2,3 1,2,10 1,2,3",
      "1,2,3 1,2,3 1,,1",
    ),
    correct: "a",
    explanation:
      "Los valores por defecto se evalúan en cada llamada, de izquierda a derecha, y pueden usar los parámetros anteriores. f(1): b = 1 * 2 = 2 y c = 2 + 1 = 3. f(1, undefined, 10): undefined activa el valor por defecto de b (2); c recibe 10. f(1, null): null NO activa el valor por defecto, así que b es null; c = null + 1 = 1 (null se convierte a 0). join muestra null como cadena vacía, de ahí \"1,,1\".",
  },
];
