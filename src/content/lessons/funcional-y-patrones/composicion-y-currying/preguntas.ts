import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "fp-composicion-pipe-vs-compose",
    kind: "predecir",
    concepts: ["fp.composicion"],
    difficulty: "trampa",
    prompt: "Las dos formas de encadenar las mismas funciones. ¿Qué imprime?",
    code: code("js", `
const pipe = (...fns) => (x) => fns.reduce((acc, f) => f(acc), x);
const compose = (...fns) => (x) => fns.reduceRight((acc, f) => f(acc), x);

const masUno = (n) => n + 1;
const doble = (n) => n * 2;

console.log(pipe(masUno, doble)(5));
console.log(compose(masUno, doble)(5));
`),
    options: opts(
      "12\n12",
      "11\n12",
      "12\n11",
      "11\n11",
    ),
    correct: "c",
    explanation:
      "pipe aplica las funciones de izquierda a derecha: (5 + 1) * 2 = 12. compose lo hace de derecha a izquierda, como en matemáticas f(g(x)): primero doble (10) y luego masUno (11). Misma lista de funciones, orden contrario, resultado distinto.",
  },
  {
    id: "fp-composicion-longitud-curry",
    kind: "predecir",
    concepts: ["fp.currying"],
    difficulty: "trampa",
    prompt:
      "Un `curry` genérico decide cuántos argumentos esperar mirando `fn.length`. ¿Qué imprime con una función con parámetro por defecto?",
    code: code("js", `
const curry = (fn) =>
  function curried(...args) {
    return args.length >= fn.length
      ? fn(...args)
      : (...more) => curried(...args, ...more);
  };

const f = (a, b = 2, c) => [a, b, c].join("-");
console.log(f.length);
console.log(curry(f)(1));
`),
    options: opts(
      "1\n1-2-",
      "3\n1-2-",
      "1\nfunction",
      "3\nfunction",
    ),
    correct: "a",
    explanation:
      "Function.length cuenta solo los parámetros anteriores al primero con valor por defecto: aquí 1. Con ese número, curry cree que f ya tiene todos sus argumentos tras recibir `1` y la ejecuta: [1, 2, undefined].join(\"-\") da \"1-2-\". Un curry basado en length no sirve con parámetros por defecto ni con parámetros rest.",
  },
  {
    id: "fp-currying-bind-parcial",
    kind: "predecir",
    concepts: ["fp.currying"],
    difficulty: "base",
    prompt: "La aplicación parcial que ya trae el lenguaje. ¿Qué imprime?",
    code: code("js", `
function saludar(saludo, nombre, signo) {
  return saludo + ", " + nombre + signo;
}

const hola = saludar.bind(null, "Hola");
console.log(hola("Ana", "!"));
console.log(hola.length + " " + hola.name);
`),
    options: opts(
      "Hola, Ana!\n3 saludar",
      "Hola, Ana!\n2 saludar",
      "Hola, Ana!\n3 bound saludar",
      "Hola, Ana!\n2 bound saludar",
    ),
    correct: "d",
    explanation:
      "bind fija los primeros argumentos (aquí \"Hola\") y devuelve una función nueva que espera el resto. Su length es la de la función original menos los argumentos fijados (3 - 1 = 2) y su name lleva el prefijo \"bound \".",
  },
  {
    id: "fp-currying-map-extra-args",
    kind: "predecir",
    concepts: ["fp.currying", "fp.orden-superior"],
    difficulty: "trampa",
    prompt:
      "Un `curry` basado en `length` pasado a `map`, que llama a su callback con (elemento, índice, array). ¿Qué imprime?",
    code: code("js", `
const curry = (fn) =>
  function curried(...args) {
    return args.length >= fn.length
      ? fn(...args)
      : (...more) => curried(...args, ...more);
  };

const suma3 = curry((a, b, c) => a + b + c);
console.log([1, 2, 3].map(suma3(10)).join(","));
`),
    options: opts(
      "12,13,14",
      "11,13,15",
      "11,12,13",
      "10,10,10",
    ),
    correct: "b",
    explanation:
      "suma3(10) es una función que espera dos argumentos más. map la llama con tres (elemento, índice, array): con los argumentos acumulados son 4 >= 3, así que ejecuta la función original con (10, elemento, índice): 10 + 1 + 0, 10 + 2 + 1 y 10 + 3 + 2. Un callback que cambia de comportamiento según cuántos argumentos recibe es peligroso dentro de un orden superior.",
  },
  {
    id: "fp-composicion-olvido-return",
    kind: "predecir",
    concepts: ["fp.composicion"],
    difficulty: "trampa",
    prompt: "Un paso de la tubería se olvida de devolver el resultado. ¿Qué imprime?",
    code: code("js", `
const pipe = (...fns) => (x) => fns.reduce((acc, f) => f(acc), x);

const limpiar = (s) => {
  s.trim();
};
const mayusculas = (s) => s.toUpperCase();

try {
  console.log(pipe(limpiar, mayusculas)("  hola "));
} catch (e) {
  console.log(e.name);
}
console.log(pipe(mayusculas, limpiar)("  hola ") === undefined);
`),
    options: opts(
      "HOLA\ntrue",
      "TypeError\nfalse",
      "undefined\ntrue",
      "TypeError\ntrue",
    ),
    correct: "d",
    explanation:
      "limpiar no tiene return, así que devuelve undefined, y mayusculas(undefined) lanza TypeError. En la segunda tubería, el último paso (limpiar) es el que devuelve undefined, y esa es la salida de toda la tubería. Una tubería solo es tan fiable como cada una de sus piezas: todas deben devolver el valor que pasa a la siguiente.",
  },
  {
    id: "fp-composicion-un-solo-argumento",
    kind: "predecir",
    concepts: ["fp.composicion"],
    difficulty: "trampa",
    prompt: "Esta `pipe` recibe un único valor. ¿Qué imprime?",
    code: code("js", `
const pipe = (...fns) => (x) => fns.reduce((acc, f) => f(acc), x);

const resultado = pipe(Math.max, (n) => n * 2)(1, 5);
console.log(resultado);
`),
    options: opts(
      "10",
      "NaN",
      "2",
      "12",
    ),
    correct: "c",
    explanation:
      "La función que devuelve pipe solo declara un parámetro (x), así que el 5 se descarta: Math.max(1) = 1 y 1 * 2 = 2. Las funciones de una tubería comunican un único valor: lo que devuelve una es lo único que recibe la siguiente. Por eso se prefieren las funciones de un argumento (o curriadas para dejarlas en uno).",
  },
  {
    id: "fp-currying-aplicacion-temprana",
    kind: "predecir",
    concepts: ["fp.currying"],
    difficulty: "trampa",
    prompt: "Una función curriada fija un argumento al aplicarse, no al usarse. ¿Qué imprime?",
    code: code("js", `
let tasa = 10;
const conTasa = (t) => (p) => p + (p * t) / 100;

const aplicar = conTasa(tasa);
tasa = 50;
console.log(aplicar(100));

const perezoso = (p) => conTasa(tasa)(p);
console.log(perezoso(100));
`),
    options: opts(
      "110\n150",
      "150\n150",
      "110\n110",
      "150\n110",
    ),
    correct: "a",
    explanation:
      "conTasa(tasa) evalúa la expresión tasa en ese instante (10) y la fija en el cierre: cambiar la variable después no afecta a `aplicar`. En `perezoso`, conTasa(tasa) se vuelve a evaluar en cada llamada, con el valor actual (50). Aplicar parcialmente congela los argumentos que pasas, no las variables de las que salen.",
  },
  {
    id: "fp-currying-curry-vs-parcial",
    kind: "opcion",
    concepts: ["fp.currying"],
    difficulty: "trampa",
    prompt: "¿Cuál es la diferencia correcta entre currying y aplicación parcial?",
    options: opts(
      "Son dos nombres para lo mismo.",
      "Aplicación parcial solo funciona con bind y currying solo con funciones flecha.",
      "Currying ejecuta la función en cuanto recibe el primer argumento; la aplicación parcial espera a tenerlos todos.",
      "Currying convierte una función de varios parámetros en una cadena de funciones de un parámetro, f(a, b, c) en f(a)(b)(c); aplicación parcial fija algunos argumentos de una función y devuelve otra que espera el resto.",
    ),
    correct: "d",
    explanation:
      "Son ideas distintas que se usan juntas: el currying es una transformación de la forma de la función (de f(a, b, c) a f(a)(b)(c)), y la aplicación parcial es fijar ya algunos argumentos para obtener una función más sencilla (por ejemplo con bind). Una función curriada hace trivial la aplicación parcial, pero no son sinónimos.",
  },
  {
    id: "fp-currying-handler-react",
    kind: "opcion",
    concepts: ["fp.currying", "fp.orden-superior"],
    difficulty: "trampa",
    prompt:
      "En un formulario de React tienes `const handleChange = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));`. ¿Qué forma de usarlo en JSX es la correcta?",
    options: opts(
      "<input onChange={handleChange} />",
      "<input onChange={handleChange(\"nombre\")} />",
      "<input onChange={handleChange(\"nombre\")()} />",
      "<input onChange={handleChange(\"nombre\", e)} />",
    ),
    correct: "b",
    explanation:
      "handleChange(\"nombre\") se ejecuta durante el renderizado y devuelve la función (e) => … que React llamará cuando se escriba: eso es lo que hay que pasar. React lo resume en la regla \"las funciones se pasan, no se llaman\". La opción a pasaría el evento como campo, la c llamaría al handler interno durante el render (con e sin definir) y la d usa una e que no existe en ese ámbito.",
  },
  {
    id: "fp-composicion-orden-compose",
    kind: "opcion",
    concepts: ["fp.composicion"],
    difficulty: "base",
    prompt: "Con `compose(f, g, h)(x)`, ¿en qué orden se ejecutan las funciones?",
    options: opts(
      "f, luego g, luego h: f(g(h(x))) se evalúa de izquierda a derecha.",
      "Depende de qué función tarde menos.",
      "h, luego g, luego f: equivale a f(g(h(x))).",
      "Todas a la vez, con el mismo x, y devuelve el último resultado.",
    ),
    correct: "c",
    explanation:
      "compose sigue la notación matemática f(g(h(x))): la última función de la lista se aplica primero. pipe es la versión que lee de izquierda a derecha. En la opción a, f(g(h(x))) se ejecuta empezando por h aunque se escriba a la izquierda.",
  },
];
