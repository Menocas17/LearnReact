import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "closures-cuenta-independiente",
    kind: "predecir",
    concepts: ["js.closures"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
function makeGreeter(greeting) {
  return (name) => greeting + ", " + name;
}
const hola = makeGreeter("Hola");
const hello = makeGreeter("Hello");
console.log(hola("Ana"));
console.log(hello("Ana"));
`),
    options: opts("Hola, Ana\nHello, Ana", "Hello, Ana\nHello, Ana", "Hola, Ana\nHola, Ana", "undefined, Ana\nundefined, Ana"),
    correct: "a",
    explanation:
      "Cada llamada a makeGreeter crea un entorno nuevo con su propio greeting. La función devuelta recuerda el entorno donde nació, aunque makeGreeter ya haya terminado.",
  },
  {
    id: "closures-variable-no-valor",
    kind: "predecir",
    concepts: ["js.closures", "js.scope"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
let fns = [];
let i = 0;
while (i < 3) {
  fns.push(() => i);
  i++;
}
console.log(fns.map((f) => f()).join(","));
`),
    options: opts("0,1,2", "3,3,3", "2,2,2", "undefined,undefined,undefined"),
    correct: "b",
    explanation:
      "Las tres funciones cierran sobre la misma variable i (declarada fuera del bucle). Cuando se ejecutan, i ya vale 3. Un closure guarda la variable, no una foto de su valor. En un for (let i…) cada iteración tendría su propia i.",
  },
  {
    id: "closures-render-snapshot",
    kind: "opcion",
    concepts: ["js.closures", "react.stale-closures"],
    difficulty: "trampa",
    prompt: "Haces click en \"Enviar\" y, antes de 3 segundos, cambias el destinatario de \"Ana\" a \"Luis\". ¿Qué muestra el alert?",
    code: code("jsx", `
function Chat() {
  const [to, setTo] = useState("Ana");
  function handleSend() {
    setTimeout(() => alert("Enviado a " + to), 3000);
  }
  // <select value={to} onChange={(e) => setTo(e.target.value)}>…
  // <button onClick={handleSend}>Enviar</button>
}
`),
    options: opts(
      "Enviado a Luis",
      "Enviado a Ana",
      "Enviado a undefined",
      "Depende de la velocidad del ordenador",
    ),
    correct: "b",
    explanation:
      "handleSend se creó en el render en que to valía \"Ana\" y su closure ve esa constante. Cambiar el estado produce un render nuevo con un to nuevo, pero no modifica la variable que ya capturó el timeout. Es el comportamiento deseado aquí: el mensaje se envió a Ana.",
  },
  {
    id: "closures-fix-interval",
    kind: "opcion",
    concepts: ["react.stale-closures", "js.closures"],
    difficulty: "base",
    prompt: "¿Cuál de estos cambios hace que el contador del inicio de la lección funcione?",
    code: code("jsx", `
useEffect(() => {
  const id = setInterval(() => {
    setCount(count + 1);
  }, 1000);
  return () => clearInterval(id);
}, []);
`),
    options: opts(
      "Cambiar setInterval por setTimeout",
      "Usar setCount((c) => c + 1), que recibe el valor actual en vez de leer el count capturado",
      "Declarar count con let en vez de const",
      "Mover el useEffect antes del useState",
    ),
    correct: "b",
    explanation:
      "La función de actualización no depende de la variable capturada: React le pasa el estado más reciente. Otra opción válida es añadir count a las dependencias (el intervalo se recrea en cada cambio), pero el updater es más simple.",
  },
  {
    id: "closures-comparten-entorno",
    kind: "predecir",
    concepts: ["js.closures"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
function crearCaja() {
  let valor = 0;
  return {
    subir: () => ++valor,
    leer: () => valor,
  };
}
const caja = crearCaja();
caja.subir();
caja.subir();
const otra = crearCaja();
otra.subir();
console.log(caja.leer(), otra.leer());
`),
    options: opts("2 1", "1 1", "2 3", "0 0"),
    correct: "a",
    explanation:
      "Las dos funciones de un mismo objeto se crearon en la misma llamada a crearCaja, así que comparten la misma habitación y la misma variable valor: subir cambia lo que leer ve. Otra llamada a crearCaja construye una habitación distinta, por eso otra.leer() devuelve 1.",
  },
  {
    id: "closures-timeout-argumento",
    kind: "predecir",
    concepts: ["js.closures", "js.scope"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const visto = [];
for (var i = 0; i < 3; i++) {
  setTimeout(() => visto.push(i), 0);
}
for (var j = 0; j < 3; j++) {
  setTimeout((valor) => visto.push(valor), 0, j);
}
setTimeout(() => console.log(visto.join(",")), 0);
`),
    options: opts("3,3,3,0,1,2", "0,1,2,0,1,2", "3,3,3,3,3,3", "0,1,2,3,3,3"),
    correct: "a",
    explanation:
      "Las tres primeras callbacks leen i cuando se ejecutan, y para entonces el bucle ya terminó con i = 3. En las tres siguientes, setTimeout recibe j como argumento: el valor se copia en el momento de programar el timeout, así que cada callback tiene el suyo. Es un segundo camino para evitar el problema, además de usar let.",
  },
  {
    id: "closures-parametro-reasignado",
    kind: "predecir",
    concepts: ["js.closures"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function crear(precio) {
  const mostrar = () => "Precio: " + precio;
  precio = precio * 2;
  return mostrar;
}
console.log(crear(10)());
`),
    options: opts("Precio: 10", "Precio: 20", "Precio: undefined", "ReferenceError"),
    correct: "b",
    explanation:
      "Los parámetros son variables de la habitación, igual que las que declaras dentro. mostrar guarda la llave de esa variable, no una copia de 10: cuando precio se reasigna, el closure ve el valor nuevo aunque la reasignación ocurra después de crearlo.",
  },
  {
    id: "closures-memoize-llamadas",
    kind: "predecir",
    concepts: ["js.closures", "js.scope"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
let llamadas = 0;

function memo(fn) {
  const cache = new Map();
  return (n) => {
    if (!cache.has(n)) cache.set(n, fn(n));
    return cache.get(n);
  };
}

const doble = memo((n) => {
  llamadas++;
  return n * 2;
});

doble(2);
doble(2);
doble(3);
console.log(llamadas, doble(2));
`),
    options: opts("2 4", "3 4", "2 2", "1 4"),
    correct: "a",
    explanation:
      "cache vive en la habitación de memo y sobrevive entre llamadas. doble(2) ejecuta la función una vez y guarda el resultado; la segunda vez sale de la caché. doble(3) la ejecuta de nuevo: dos llamadas reales en total. El último doble(2) vuelve a salir de la caché y devuelve 4.",
  },
  {
    id: "closures-privado-vs-propiedad",
    kind: "predecir",
    concepts: ["js.closures", "patrones.modulo-factory"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function contadorA() {
  let n = 0;
  return {
    inc() {
      n++;
      return n;
    },
  };
}
const contadorB = {
  n: 0,
  inc() {
    this.n++;
    return this.n;
  },
};

const a = contadorA();
a.n = 99;
contadorB.n = 99;
console.log(a.inc(), contadorB.inc());
`),
    options: opts("1 100", "100 100", "1 1", "100 1"),
    correct: "a",
    explanation:
      "En contadorA, n es una variable de la habitación: asignar a.n = 99 crea una propiedad nueva en el objeto, pero inc sigue usando la variable cerrada, que vale 1 tras incrementar. En contadorB, n es una propiedad pública y this.n sí se modifica desde fuera: 99 + 1 = 100. Eso es lo que significa estado privado.",
  },
  {
    id: "closures-iife-bucle",
    kind: "predecir",
    concepts: ["js.closures", "js.scope"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const fns = [];
for (var i = 0; i < 3; i++) {
  fns.push(((n) => () => n * 10)(i));
}
console.log(fns.map((f) => f()).join(","));
`),
    options: opts("0,10,20", "30,30,30", "0,0,0", "NaN,NaN,NaN"),
    correct: "a",
    explanation:
      "Antes de let, la solución habitual era una función que se llama al instante (IIFE): recibe i como parámetro n, y cada llamada construye una habitación nueva con su propio n. La función interna cierra sobre ese n, no sobre la i compartida del bucle.",
  },
  {
    id: "closures-efecto-dependencias",
    kind: "opcion",
    concepts: ["react.stale-closures", "js.closures"],
    difficulty: "base",
    prompt:
      "Para arreglar el contador del inicio, un compañero añade count a las dependencias del efecto. ¿Qué pasa?",
    code: code("jsx", `
useEffect(() => {
  const id = setInterval(() => {
    setCount(count + 1);
  }, 1000);
  return () => clearInterval(id);
}, [count]);
`),
    options: opts(
      "Funciona: cada vez que cambia count se limpia el intervalo y se crea uno nuevo cuyo callback ve el count de ese render",
      "No funciona: las dependencias no influyen en lo que ve el callback",
      "Funciona, pero el intervalo se crea una sola vez y se actualiza solo",
      "Lanza un error porque un efecto no puede depender del estado que modifica",
    ),
    correct: "a",
    explanation:
      "Con [count] el efecto se vuelve a ejecutar tras cada cambio: la limpieza detiene el intervalo anterior y se crea uno nuevo con un callback que cierra sobre el count de ese render. Es correcto, solo menos eficiente que setCount((c) => c + 1), que permite dejar las dependencias vacías.",
  },
  {
    id: "closures-fuga-listener",
    kind: "opcion",
    concepts: ["js.closures"],
    difficulty: "trampa",
    prompt:
      "Un componente registra un listener global dentro de un efecto y no lo elimina al desmontarse. El callback usa un array grande que se creó durante el render. ¿Qué pasa con ese array?",
    code: code("jsx", `
useEffect(() => {
  const datos = calcularArrayGrande();
  window.addEventListener("resize", () => console.log(datos.length));
}, []);
`),
    options: opts(
      "Se libera al desmontar el componente, porque React destruye sus variables",
      "No se libera: el listener sigue registrado, su closure mantiene alcanzable a datos y el recolector no puede borrarlo",
      "Se libera en cuanto termina el efecto, porque datos es local",
      "Se copia dentro del listener, así que el original sí se libera",
    ),
    correct: "b",
    explanation:
      "El recolector de basura solo libera lo que ya nadie puede alcanzar. Mientras window tenga el listener, el closure sigue vivo y con él todo lo que referencia. Por eso un efecto debe devolver una función de limpieza que llame a removeEventListener.",
  },
];
