import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

const STORE = `
function crearStore(inicial) {
  let estado = inicial;
  const oyentes = new Set();
  return {
    getState: () => estado,
    setState(siguiente) {
      estado = siguiente;
      oyentes.forEach((fn) => fn(estado));
    },
    subscribe(fn) {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
  };
}
`;

export const preguntas: readonly Question[] = [
  {
    id: "observer-orden-y-desuscripcion",
    kind: "predecir",
    concepts: ["patrones.observer", "js.closures"],
    difficulty: "base",
    prompt:
      "Un store mínimo avisa a sus suscriptores en el orden en que se suscribieron y subscribe devuelve la función para darse de baja. ¿Qué imprime?",
    code: code("js", `${STORE}
const log = [];
const store = crearStore(0);
const salirA = store.subscribe((n) => log.push("A" + n));
store.subscribe((n) => log.push("B" + n));

store.setState(1);
salirA();
store.setState(2);
salirA();
store.setState(3);
console.log(log.join(","));
`),
    options: opts("A1,B1,A2,B2,B3", "A1,B1,B2", "A1,B1,B2,B3", "B1,A1,B2,B3"),
    correct: "c",
    explanation:
      "Los oyentes se avisan en orden de suscripción (A y luego B). Tras llamar a salirA(), A deja de recibir avisos y solo suena B. Llamar otra vez a la función de baja es inocuo: Set.prototype.delete devuelve false y no lanza nada. B recibe los tres cambios: B1, B2 y B3.",
  },
  {
    id: "observer-duplicados",
    kind: "predecir",
    concepts: ["patrones.observer", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Se registra dos veces la misma función en un Set y en un EventTarget, y dos funciones anónimas \"iguales\" en el mismo EventTarget. ¿Qué imprime?",
    code: code("js", `
const oyentes = new Set();
let porSet = 0;
const f = () => porSet++;
oyentes.add(f);
oyentes.add(f);
oyentes.forEach((fn) => fn());

const objetivo = new EventTarget();
let porTarget = 0;
const g = () => porTarget++;
objetivo.addEventListener("x", g);
objetivo.addEventListener("x", g);
objetivo.dispatchEvent(new Event("x"));

let anonimas = 0;
for (let i = 0; i < 2; i++) objetivo.addEventListener("y", () => anonimas++);
objetivo.dispatchEvent(new Event("y"));

console.log(porSet + "|" + porTarget + "|" + anonimas);
`),
    options: opts("2|2|2", "1|1|2", "1|1|1", "2|1|2"),
    correct: "b",
    explanation:
      "Un Set no guarda el mismo valor dos veces, y addEventListener ignora una segunda suscripción con la misma función (y los mismos parámetros). Pero dos funciones anónimas escritas con el mismo código son dos funciones distintas, aunque se creen en un bucle, así que las dos se registran y las dos se ejecutan. Es también la razón por la que una función anónima no se puede quitar luego con removeEventListener: no guardaste la referencia.",
  },
  {
    id: "observer-suscribir-durante-emision",
    kind: "predecir",
    concepts: ["patrones.observer", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Un oyente se suscribe a otro mientras el store está avisando. Primero se recorre el Set directamente y luego una copia del Set. ¿Qué imprime?",
    code: code("js", `
const oyentes = new Set();
const log = [];
const b = () => log.push("B");
const a = () => {
  log.push("A");
  oyentes.add(b);
};

oyentes.add(a);
oyentes.forEach((fn) => fn());
const directo = log.join("");

oyentes.clear();
log.length = 0;
oyentes.add(a);
[...oyentes].forEach((fn) => fn());

console.log(directo + "|" + log.join(""));
`),
    options: opts("A|A", "AB|AB", "A|AB", "AB|A"),
    correct: "d",
    explanation:
      "Según MDN, Set.prototype.forEach visita también los valores añadidos antes de que termine: b se añade durante el recorrido y se ejecuta en el mismo aviso. Con una copia ([...oyentes]) el recorrido es sobre una instantánea hecha antes de empezar, y b solo se avisará en el siguiente. Es la misma semántica que documenta Redux: las suscripciones se capturan justo antes de cada dispatch y los cambios durante el aviso afectan al siguiente.",
  },
  {
    id: "observer-eventtarget-durante-dispatch",
    kind: "predecir",
    concepts: ["patrones.observer"],
    difficulty: "trampa",
    prompt:
      "Un escucha de EventTarget añade otro escucha mientras se está despachando el evento. ¿Qué imprime?",
    code: code("js", `
const objetivo = new EventTarget();
const log = [];
const b = () => log.push("B");

objetivo.addEventListener("x", () => {
  log.push("A");
  objetivo.addEventListener("x", b);
});

objetivo.dispatchEvent(new Event("x"));
objetivo.dispatchEvent(new Event("x"));
console.log(log.join(""));
`),
    options: opts("AAB", "ABAB", "AB", "AAAB"),
    correct: "a",
    explanation:
      "Un escucha añadido durante el procesamiento del evento no se dispara para ese mismo evento (MDN lo documenta así). En el primer dispatch solo suena A, que registra b. En el segundo, suena A otra vez (su segundo registro de b se ignora por duplicado) y después b. Resultado: A, A, B. Nota la diferencia con recorrer un Set directamente, que sí visita lo añadido.",
  },
  {
    id: "observer-once-y-signal",
    kind: "predecir",
    concepts: ["patrones.observer"],
    difficulty: "base",
    prompt:
      "Dos formas de darse de baja sin guardar la referencia a la función: la opción once y un AbortSignal. ¿Qué imprime?",
    code: code("js", `
const objetivo = new EventTarget();
const control = new AbortController();
let vecesOnce = 0;
let vecesSignal = 0;

objetivo.addEventListener("x", () => vecesOnce++, { once: true });
objetivo.addEventListener("x", () => vecesSignal++, { signal: control.signal });

objetivo.dispatchEvent(new Event("x"));
objetivo.dispatchEvent(new Event("x"));
control.abort();
objetivo.dispatchEvent(new Event("x"));

console.log(vecesOnce + "|" + vecesSignal);
`),
    options: opts("1|3", "3|2", "1|2", "1|1"),
    correct: "c",
    explanation:
      "Con once: true el escucha se ejecuta como mucho una vez y se elimina solo: 1. Con signal, el escucha sigue activo hasta que se llama a abort() en el AbortController: sonó en los dos primeros eventos (2) y ya no en el tercero. Un solo AbortController puede dar de baja muchos escuchas a la vez, lo que lo hace cómodo para limpiar todo lo que registró un componente.",
  },
  {
    id: "factory-this-perdido",
    kind: "predecir",
    concepts: ["patrones.modulo-factory", "js.closures"],
    difficulty: "trampa",
    prompt:
      "Se extrae el método inc de una instancia de clase y de un objeto creado por una factory, y se llama suelto (como pasa al pasarlo como callback). ¿Qué imprime?",
    code: code("js", `
class ContadorClase {
  n = 0;
  inc() {
    this.n++;
    return this.n;
  }
}

function crearContador() {
  let n = 0;
  return {
    inc() {
      n++;
      return n;
    },
  };
}

const { inc: incA } = new ContadorClase();
const { inc: incB } = crearContador();

let a;
try {
  a = incA();
} catch (e) {
  a = e.constructor.name;
}
console.log(a + "|" + incB() + "|" + incB());
`),
    options: opts("1|1|2", "TypeError|1|2", "NaN|1|2", "undefined|1|2"),
    correct: "b",
    explanation:
      "Un método de clase extraído pierde su this: el código de una clase es siempre estricto, así que this es undefined y this.n lanza un TypeError. La factory no usa this: el estado vive en una variable de la closure que el método recuerda donde quiera que se llame, y por eso incB funciona suelto y cuenta 1 y 2. Es una de las razones prácticas por las que las librerías de stores prefieren funciones y closures.",
  },
  {
    id: "factory-copia-vs-getter",
    kind: "predecir",
    concepts: ["patrones.modulo-factory", "js.valor-referencia"],
    difficulty: "trampa",
    prompt:
      "Una factory expone el contador de dos maneras: copiando el valor al devolver el objeto y con un getter. ¿Qué imprime?",
    code: code("js", `
function crear() {
  let count = 0;
  return {
    count,
    inc() {
      count++;
    },
    get actual() {
      return count;
    },
  };
}

const c = crear();
c.inc();
c.inc();
console.log(c.count + "|" + c.actual);
`),
    options: opts("2|2", "0|0", "2|0", "0|2"),
    correct: "d",
    explanation:
      "En { count, ... } la propiedad count es una copia del número en el momento de crear el objeto (0); no está ligada a la variable. inc modifica la variable de la closure, y el getter, que la lee cada vez que se pide, devuelve 2. Para exponer un valor que cambia hay que devolver una función o un getter, no una copia: es el mismo motivo por el que un store ofrece getState() en lugar de una propiedad con el estado.",
  },
  {
    id: "observer-instantanea-y-mutacion",
    kind: "predecir",
    concepts: ["patrones.observer", "js.inmutabilidad"],
    difficulty: "trampa",
    prompt:
      "Un store entrega su estado con getState(). Quien lo observa compara con Object.is para saber si hubo un cambio. Se actualiza dos veces: mutando el objeto y reemplazándolo. ¿Qué imprime?",
    code: code("js", `
function crearStore(inicial) {
  let estado = inicial;
  return {
    getState: () => estado,
    setState(fn) {
      estado = fn(estado);
    },
  };
}

const store = crearStore({ n: 0 });
const antes = store.getState();

store.setState((s) => {
  s.n++;
  return s;
});
const trasMutar = Object.is(antes, store.getState());

store.setState((s) => ({ ...s, n: s.n + 1 }));
const trasReemplazar = Object.is(antes, store.getState());

console.log(trasMutar + "|" + trasReemplazar + "|" + store.getState().n);
`),
    options: opts("false|false|2", "true|true|2", "true|false|2", "false|true|2"),
    correct: "c",
    explanation:
      "Al mutar, el estado cambió pero sigue siendo el mismo objeto: Object.is(antes, ahora) es true y quien compare por identidad concluirá que no hay novedades. Al reemplazar con un objeto nuevo, la comparación da false y el cambio se detecta. Es la razón por la que useSyncExternalStore exige que getSnapshot devuelva el mismo valor mientras nada cambie y que la instantánea sea inmutable, y por la que los stores crean un objeto nuevo en cada actualización.",
  },
  {
    id: "observer-fuga-en-effect",
    kind: "opcion",
    concepts: ["patrones.observer", "js.closures"],
    difficulty: "trampa",
    prompt:
      "Un componente se suscribe a un store dentro de un useEffect con `store.subscribe(() => setValor(store.getState()))` y no devuelve nada. El usuario navega varias veces entre la pantalla del componente y otra. ¿Qué ocurre?",
    options: opts(
      "React quita automáticamente cualquier suscripción creada en un efecto cuando el componente se desmonta.",
      "Cada montaje añade una suscripción que nadie quita: se acumulan oyentes que siguen vivos (con sus closures) y que reaccionan a cada cambio, aunque el componente ya no exista. Hay que devolver la función de baja desde el efecto.",
      "No pasa nada: el recolector de basura elimina los oyentes del store cuando el componente deja de renderizarse.",
      "Solo pasa en modo desarrollo con el Modo Estricto; en producción cada suscripción se limpia sola.",
    ),
    correct: "b",
    explanation:
      "React solo ejecuta la función de limpieza que tú devuelves: sin ella, nada da de baja la suscripción. El store guarda una referencia al oyente (y por tanto a todo lo que su closure captura), así que no se recoge mientras siga suscrito, y cada cambio llama a todos los acumulados. En desarrollo, el Modo Estricto vuelve a montar el componente una vez para ayudarte a descubrir justo esta clase de efecto sin limpieza, pero el problema existe también en producción.",
  },
  {
    id: "factory-vs-clase-privado",
    kind: "opcion",
    concepts: ["patrones.modulo-factory"],
    difficulty: "trampa",
    prompt:
      "¿Qué afirmación sobre encapsular estado privado con una factory frente a una clase es correcta?",
    options: opts(
      "Las variables de la closure de una factory se pueden leer con Object.keys(instancia), así que no son realmente privadas.",
      "Un campo #privado se puede leer desde fuera con instancia['#campo'], pero es de mala educación.",
      "Una factory y una clase son idénticas en memoria: no hay ninguna diferencia entre crear 10 000 instancias de una u otra.",
      "En una clase, un campo #privado solo es accesible dentro de la clase y referirse a él desde fuera es un error de sintaxis; en una factory, el estado privado son variables de la closure que solo ven las funciones definidas dentro. Pero cada llamada a la factory crea sus propias funciones, mientras que los métodos de una clase se comparten en el prototipo.",
    ),
    correct: "d",
    explanation:
      "Los elementos privados de una clase los hace cumplir el propio lenguaje, y MDN indica que referirse a un nombre # desde fuera de la clase es un error de sintaxis. Con closures, la privacidad viene del alcance léxico (MDN lo llama el patrón módulo). La diferencia práctica que menciona MDN: las funciones definidas dentro de otra se crean para cada instancia, mientras que los métodos del prototipo se comparten, así que para miles de instancias la clase es más ligera. Ninguna es mejor en general; elige según el caso.",
  },
  {
    id: "observer-usesyncexternalstore",
    kind: "opcion",
    concepts: ["patrones.observer"],
    difficulty: "trampa",
    prompt:
      "Quieres conectar un store propio a React con useSyncExternalStore(subscribe, getSnapshot). ¿Qué tiene que cumplir tu store?",
    options: opts(
      "getSnapshot puede devolver un objeto nuevo en cada llamada: React lo compara por contenido para decidir si renderiza.",
      "subscribe no necesita devolver nada: React encuentra los oyentes y los quita al desmontar.",
      "subscribe debe devolver una función que cancele la suscripción, y getSnapshot debe devolver el mismo valor (comparado con Object.is) mientras el store no cambie; la instantánea debe tratarse como inmutable.",
      "El store puede mutar su estado en el sitio, siempre que llame a los oyentes después de cada cambio.",
    ),
    correct: "c",
    explanation:
      "Según la documentación de React, la función subscribe debe devolver una función que limpie la suscripción; las llamadas repetidas a getSnapshot deben devolver el mismo valor mientras el store no cambie, y la instantánea debe ser inmutable (se compara con Object.is). Un objeto nuevo en cada llamada hace que React piense que el store cambia continuamente, y mutar en sitio impide que React note el cambio.",
  },
];
