import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "fp-puras-sort-por-defecto",
    kind: "predecir",
    concepts: ["fp.funciones-puras"],
    difficulty: "trampa",
    prompt: "Alguien ordena los precios de un carrito sin pasar comparador. ¿Qué imprime?",
    code: code("js", `
const precios = [10, 9, 80, 1];
const ordenados = precios.sort();
console.log(ordenados.join(","));
console.log(precios.join(","));
console.log(ordenados === precios);
`),
    options: opts(
      "1,9,10,80\n10,9,80,1\nfalse",
      "1,9,10,80\n1,9,10,80\ntrue",
      "1,10,80,9\n10,9,80,1\nfalse",
      "1,10,80,9\n1,10,80,9\ntrue",
    ),
    correct: "d",
    explanation:
      "Sin comparador, sort convierte los elementos a cadenas y los compara por unidades de código UTF-16, así que \"80\" va antes que \"9\". Además ordena en el sitio y devuelve la referencia al mismo array: precios y ordenados son el mismo objeto. Un sort sobre un array que vive en el estado de React es, por tanto, una mutación.",
  },
  {
    id: "fp-puras-estado-externo",
    kind: "predecir",
    concepts: ["fp.funciones-puras"],
    difficulty: "base",
    prompt: "La función `total` lee una variable que vive fuera de ella. ¿Qué imprime?",
    code: code("js", `
let tasa = 10;
const total = (precio) => precio + (precio * tasa) / 100;

console.log(total(100));
tasa = 20;
console.log(total(100));
`),
    options: opts("110\n110", "100\n100", "110\n120", "110\n130"),
    correct: "c",
    explanation:
      "Mismo argumento, resultado distinto: total depende de `tasa`, que no es un parámetro. Eso la hace impura aunque no modifique nada. Para que sea pura, la tasa tiene que entrar como argumento.",
  },
  {
    id: "fp-puras-reducer-doble-llamada",
    kind: "predecir",
    concepts: ["fp.funciones-puras"],
    difficulty: "trampa",
    prompt:
      "Este reducer muta su estado. En desarrollo, React en Strict Mode lo llama dos veces con la misma acción; aquí lo simulamos a mano. ¿Qué imprime?",
    code: code("js", `
function reducer(state, action) {
  state.items.push(action.item);
  return state;
}

const state = { items: [] };
const a = reducer(state, { item: "pan" });
const b = reducer(state, { item: "pan" });
console.log(state.items.length + " " + (a === state) + " " + (a === b));
`),
    options: opts("2 true true", "1 true true", "2 false false", "1 false false"),
    correct: "a",
    explanation:
      "Cada llamada empuja \"pan\" al mismo array y devuelve el mismo objeto de estado: dos elementos y la misma referencia en todos los casos. Un reducer puro daría el mismo resultado al llamarlo dos veces con los mismos argumentos; por eso Strict Mode lo llama dos veces: para que una impureza como esta se note.",
  },
  {
    id: "fp-puras-parseint-map",
    kind: "predecir",
    concepts: ["fp.orden-superior"],
    difficulty: "trampa",
    prompt: "Convertir cadenas a número pasando `parseInt` directamente a `map`. ¿Qué imprime?",
    code: code("js", `
console.log(["1", "2", "3"].map(parseInt).join(","));
console.log(["1", "2", "3"].map((s) => parseInt(s, 10)).join(","));
`),
    options: opts("1,2,3\n1,2,3", "1,NaN,NaN\n1,2,3", "1,NaN,NaN\n1,NaN,NaN", "NaN,NaN,NaN\n1,2,3"),
    correct: "b",
    explanation:
      "map llama al callback con tres argumentos: elemento, índice y array. parseInt usa el segundo como base (radix): parseInt(\"2\", 1) y parseInt(\"3\", 2) dan NaN. Cuando pasas una función a un orden superior, tienes que saber con cuántos argumentos la va a llamar.",
  },
  {
    id: "fp-puras-contador-cierre",
    kind: "predecir",
    concepts: ["fp.orden-superior"],
    difficulty: "base",
    prompt: "Una función que devuelve funciones. ¿Qué imprime?",
    code: code("js", `
function crearContador() {
  let n = 0;
  return () => ++n;
}

const a = crearContador();
const b = crearContador();
a();
a();
console.log(a() + " " + b());
`),
    options: opts("3 1", "3 3", "1 1", "3 4"),
    correct: "a",
    explanation:
      "Cada llamada a crearContador crea su propia variable n y una función que la recuerda (cierre). a y b no comparten estado: a lleva tres llamadas y b una. Ojo: precisamente por llevar estado, estas funciones devueltas no son puras aunque crearContador sí lo sea.",
  },
  {
    id: "fp-puras-freeze-superficial",
    kind: "predecir",
    concepts: ["fp.funciones-puras"],
    difficulty: "trampa",
    prompt: "Congelar el estado para detectar mutaciones. El código se ejecuta como módulo ES. ¿Qué imprime?",
    code: code("js", `
const estado = Object.freeze({ usuario: { nombre: "Ana" }, version: 1 });

estado.usuario.nombre = "Eva";
try {
  estado.version = 2;
} catch (e) {
  console.log(e.name);
}
console.log(estado.usuario.nombre + " " + estado.version);
`),
    options: opts("Eva 1", "TypeError\nAna 1", "TypeError\nEva 1", "Eva 2"),
    correct: "c",
    explanation:
      "Object.freeze es superficial: solo protege las propiedades propias del objeto, no las de los objetos anidados, así que cambiar usuario.nombre funciona. Y como los módulos ES siempre se ejecutan en modo estricto, escribir en una propiedad congelada lanza TypeError en lugar de fallar en silencio.",
  },
  {
    id: "fp-puras-filter-map-orden",
    kind: "predecir",
    concepts: ["fp.orden-superior"],
    difficulty: "trampa",
    prompt: "Dos pasos encadenados con efectos secundarios (anotan en un registro). ¿Qué imprime?",
    code: code("js", `
const registro = [];
const resultado = [1, 2, 3, 4]
  .filter((n) => {
    registro.push("f" + n);
    return n % 2 === 0;
  })
  .map((n) => {
    registro.push("m" + n);
    return n * 10;
  });
console.log(registro.join(" "));
console.log(resultado.join(","));
`),
    options: opts(
      "f1 f2 m2 f3 f4 m4\n20,40",
      "f1 f2 f3 f4 m1 m2 m3 m4\n10,20,30,40",
      "f1 f2 f3 f4 m2 m4\n2,4",
      "f1 f2 f3 f4 m2 m4\n20,40",
    ),
    correct: "d",
    explanation:
      "filter recorre todo el array y devuelve uno nuevo antes de que map empiece; no hay evaluación perezosa. Cada paso de la cadena es una pasada completa que produce un array nuevo.",
  },
  {
    id: "fp-puras-reduce-vacio",
    kind: "predecir",
    concepts: ["fp.orden-superior"],
    difficulty: "base",
    prompt: "Sumar los precios de un carrito que puede estar vacío. ¿Qué imprime?",
    code: code("js", `
const sumar = (a, b) => a + b;
try {
  console.log([].reduce(sumar));
} catch (e) {
  console.log(e.name);
}
console.log([].reduce(sumar, 0));
console.log([5].reduce(sumar));
`),
    options: opts("undefined\n0\n5", "TypeError\nTypeError\n5", "TypeError\n0\n5", "0\n0\n5"),
    correct: "c",
    explanation:
      "Sin valor inicial, reduce sobre un array vacío lanza TypeError sin llamar al callback. Con valor inicial devuelve ese valor. Con un solo elemento y sin valor inicial devuelve el elemento sin llamar al callback. Por eso un total siempre debería llevar su valor inicial.",
  },
  {
    id: "fp-puras-mutacion-local",
    kind: "opcion",
    concepts: ["fp.funciones-puras"],
    difficulty: "trampa",
    prompt: "¿Cuál de estas funciones es pura?",
    options: opts(
      "function ordenar(lista) { return lista.sort(); }",
      "function ordenar(lista) { const copia = [...lista]; copia.sort(); return copia; }",
      "function ordenar(lista) { console.log(\"ordenando\"); return [...lista].sort(); }",
      "function ordenar(lista) { return [...lista].sort(() => Math.random() - 0.5); }",
    ),
    correct: "b",
    explanation:
      "La opción b solo cambia un array que ella misma acaba de crear (mutación local) y devuelve siempre lo mismo para la misma entrada. a muta su argumento, c escribe en la consola (un efecto observable desde fuera) y d depende de un valor aleatorio. React lo explica así: cambiar variables u objetos creados durante la propia ejecución es correcto; cambiar lo que existía antes, no.",
  },
  {
    id: "fp-puras-object-is-sin-render",
    kind: "opcion",
    concepts: ["fp.funciones-puras"],
    difficulty: "trampa",
    prompt:
      "Un reducer hace `state.items.push(x); return state;`. En el navegador, al despachar la acción no se actualiza la lista. ¿Por qué?",
    options: opts(
      "Porque push es asíncrono y el render ocurre antes de que termine.",
      "Porque los arrays no pueden formar parte del estado de un reducer.",
      "Porque useReducer solo vuelve a renderizar cuando cambia la longitud del array.",
      "Porque el reducer devuelve el mismo objeto de estado, y React ignora la actualización si el estado siguiente es igual al anterior según Object.is.",
    ),
    correct: "d",
    explanation:
      "React compara el estado nuevo con el anterior con Object.is, y si son el mismo objeto descarta la actualización. Mutar y devolver la misma referencia produce un estado \"igual\" para React aunque su contenido haya cambiado. push es síncrono, los arrays son un estado válido y React no mira la longitud.",
  },
  {
    id: "fp-orden-superior-cual-es",
    kind: "opcion",
    concepts: ["fp.orden-superior"],
    difficulty: "trampa",
    prompt: "¿Cuál de estas funciones es de orden superior?",
    options: opts(
      "const nombres = (xs) => xs.map(String);",
      "const cuantos = (xs) => xs.length;",
      "const sumador = (n) => (x) => x + n;",
      "const limpio = (s) => s.trim();",
    ),
    correct: "c",
    explanation:
      "Una función de orden superior recibe funciones como argumento o devuelve una función. sumador devuelve una función. `nombres` usa un orden superior (map) por dentro, pero ni recibe ni devuelve ninguna función: es una función corriente.",
  },
];
