import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

/**
 * Un observer hecho a mano, con la misma idea que los del navegador: acumula registros y
 * entrega un lote en una microtarea. Node no tiene IntersectionObserver ni MutationObserver,
 * pero esto sí se puede ejecutar.
 */
const OBSERVADOR = `class Observador {
  constructor(callback) {
    this.callback = callback;
    this.cola = [];
    this.programado = false;
    this.conectado = true;
  }
  notificar(registro) {
    if (!this.conectado) return;
    this.cola.push(registro);
    if (this.programado) return;
    this.programado = true;
    queueMicrotask(() => {
      this.programado = false;
      const lote = this.takeRecords();
      if (lote.length > 0) this.callback(lote);
    });
  }
  takeRecords() {
    const lote = this.cola;
    this.cola = [];
    return lote;
  }
  disconnect() {
    this.conectado = false;
    this.cola = [];
  }
}`;

export const preguntas: readonly Question[] = [
  {
    id: "observers-lote",
    kind: "predecir",
    concepts: ["dom.observadores", "async.event-loop"],
    difficulty: "base",
    prompt: "Este observer imita el reparto por lotes de los del navegador. ¿Qué imprime?",
    code: code("js", `
${OBSERVADOR}

const o = new Observador((lote) => console.log("lote de " + lote.length));
o.notificar("a");
o.notificar("b");
o.notificar("c");
console.log("sync");
`),
    options: opts(
      "sync\nlote de 3",
      "lote de 1\nlote de 1\nlote de 1\nsync",
      "lote de 3\nsync",
      "sync\nlote de 1\nlote de 1\nlote de 1",
    ),
    correct: "a",
    explanation:
      "Los tres registros se acumulan en la cola y solo el primero programa la microtarea. El código síncrono termina antes (sale \"sync\") y entonces la microtarea entrega los tres registros de golpe. Es el patrón de los observers: un callback por lote, no uno por cambio.",
  },
  {
    id: "observers-take-records",
    kind: "predecir",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (takeRecords vacía la cola pendiente y devuelve lo que había.)",
    code: code("js", `
${OBSERVADOR}

const o = new Observador((lote) => console.log("callback: " + lote.join(",")));
o.notificar("a");
o.notificar("b");
console.log(o.takeRecords().join(","));
o.notificar("c");
`),
    options: opts(
      "a,b\ncallback: c",
      "callback: a,b,c",
      "a,b\ncallback: a,b,c",
      "a,b\ncallback: a,b\ncallback: c",
    ),
    correct: "a",
    explanation:
      "takeRecords entrega a,b de forma síncrona y deja la cola vacía, así que esos registros ya no llegarán al callback. Después se notifica c y la microtarea ya programada entrega solo ese. Es lo que hace MutationObserver.takeRecords(): sacar lo pendiente antes de que el callback lo reciba.",
  },
  {
    id: "observers-disconnect",
    kind: "predecir",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
${OBSERVADOR}

const o = new Observador((lote) => console.log("lote: " + lote.join(",")));
o.notificar("a");
o.disconnect();
o.notificar("b");
console.log("fin");
`),
    options: opts("fin", "fin\nlote: a", "lote: a\nfin", "fin\nlote: b"),
    correct: "a",
    explanation:
      "disconnect descarta lo que había en cola (a) y hace que las notificaciones posteriores (b) se ignoren. Cuando llega la microtarea que ya estaba programada, la cola está vacía y el callback no se llama. Por eso, si no quieres perder registros pendientes, llamas a takeRecords antes de disconnect.",
  },
  {
    id: "observers-cleanup-efecto",
    kind: "predecir",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt:
      "En desarrollo, React con StrictMode monta el efecto, ejecuta su cleanup y lo monta otra vez. Simulamos esa secuencia con dos versiones del efecto. ¿Qué imprime?",
    code: code("js", `
const conCleanup = new Set();
const sinCleanup = new Set();

function efectoBien() {
  const observer = {};
  conCleanup.add(observer);
  return () => conCleanup.delete(observer);
}

function efectoMal() {
  const observer = {};
  sinCleanup.add(observer);
}

const limpiar = efectoBien();
limpiar();
efectoBien();

efectoMal();
efectoMal();

console.log(conCleanup.size + " " + sinCleanup.size);
`),
    options: opts("1 2", "2 2", "1 1", "0 2"),
    correct: "a",
    explanation:
      "Con cleanup, el primer observer se elimina antes de crear el segundo y queda solo uno. Sin cleanup, el primero sigue vivo cuando se crea el segundo y quedan dos observando lo mismo (y disparando dos veces cada aviso). Es justo el tipo de fuga que StrictMode hace visible en desarrollo.",
  },
  {
    id: "observers-estado-inicial",
    kind: "opcion",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt:
      "Creas un IntersectionObserver y llamas a observer.observe(imagen) sobre una imagen que ya está visible en pantalla y el usuario no hace scroll. ¿Cuándo se ejecuta el callback por primera vez?",
    options: opts(
      "Nunca: solo avisa cuando el usuario hace scroll y cambia el estado",
      "Poco después de observe, con una entrada que ya indica isIntersecting: true",
      "Dentro de la propia llamada a observe, de forma síncrona",
      "Solo cuando la imagen termina de descargarse",
    ),
    correct: "b",
    explanation:
      "Al empezar a observar un elemento, el navegador entrega una primera notificación con su estado actual, aunque no haya cambiado nada. Por eso un callback de carga perezosa también funciona con las imágenes que ya están a la vista al cargar la página. No es síncrono: nunca se ejecuta dentro de la llamada a observe.",
  },
  {
    id: "observers-root-margin",
    kind: "opcion",
    concepts: ["dom.observadores"],
    difficulty: "base",
    prompt:
      "Quieres que el callback de IntersectionObserver se dispare cuando la imagen está a 300 px de entrar en el viewport, para que ya esté cargada cuando llegue. ¿Qué opción usas?",
    options: opts(
      "threshold: 300",
      "rootMargin: \"300px\"",
      "root: 300",
      "threshold: [0, 300]",
    ),
    correct: "b",
    explanation:
      "rootMargin agranda (o encoge) la caja de la raíz con una sintaxis parecida a margin de CSS, así que los elementos cuentan como \"intersectando\" antes de entrar de verdad. threshold es una proporción entre 0 y 1 de lo que se ve del elemento (un valor fuera de ese rango lanza un error) y root es un elemento, no un número.",
  },
  {
    id: "observers-resize-transform",
    kind: "opcion",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt:
      "Un ResizeObserver vigila un panel. ¿Cuál de estos cambios NO dispara su callback?",
    options: opts(
      "Cambiar el width del panel de 300px a 400px",
      "Pasar el panel de display: none a display: block",
      "Aplicarle transform: scale(2)",
      "Cambiar el padding y reducir así el área de contenido",
    ),
    correct: "c",
    explanation:
      "ResizeObserver reacciona a cambios en el tamaño de la caja del elemento (por defecto, la del contenido), y las transformaciones de CSS como scale no cambian ese tamaño de layout. Pasar de display: none a block sí cambia el tamaño (de cero a algo), y un padding mayor reduce la caja de contenido, así que también avisa.",
  },
  {
    id: "observers-mutation-subtree",
    kind: "opcion",
    concepts: ["dom.observadores"],
    difficulty: "trampa",
    prompt:
      "Haces mutacion.observe(lista, { childList: true }) sobre un <ul>. Después se añade un <li> nuevo dentro de un <ul> anidado que ya estaba dentro de un <li> de la lista. ¿Recibes un registro?",
    options: opts(
      "Sí: childList incluye siempre a todos los descendientes",
      "No: sin subtree: true solo se observan los hijos directos de lista",
      "Sí, pero solo si además activas attributes: true",
      "No: MutationObserver no detecta nodos añadidos, solo atributos",
    ),
    correct: "b",
    explanation:
      "Sin subtree: true, MutationObserver solo vigila el nodo indicado, así que childList solo cubre sus hijos directos. El <li> añadido a un <ul> anidado es un cambio en otro nodo y no genera registro. Con subtree: true sí lo recibirías. Y detectar nodos añadidos o eliminados es justo para lo que sirve childList.",
  },
  {
    id: "observers-react-cleanup",
    kind: "opcion",
    concepts: ["dom.observadores"],
    difficulty: "base",
    prompt:
      "En un componente de React creas dentro de un useEffect un IntersectionObserver y llamas a observe sobre un elemento. ¿Qué debe devolver el efecto?",
    options: opts(
      "Nada: el navegador libera el observer al desmontar el componente",
      "observer.disconnect(), llamado dentro del efecto, para dejarlo listo",
      "Una función () => observer.disconnect()",
      "El propio observer, para que React lo desconecte",
    ),
    correct: "c",
    explanation:
      "React ejecuta la función que devuelve el efecto como cleanup antes de volver a ejecutarlo y al desmontar. Ahí hay que desconectar el observer para no dejarlo vivo observando un elemento que ya no te interesa. Escribir return observer.disconnect() lo desconectaría de inmediato y devolvería undefined; devolver el observer no es un cleanup válido.",
  },
  {
    id: "observers-scroll-vs-observer",
    kind: "opcion",
    concepts: ["dom.observadores", "dom.eventos"],
    difficulty: "base",
    prompt:
      "¿Cuál es la razón principal por la que IntersectionObserver suele funcionar mejor que un escucha de scroll que llama a getBoundingClientRect() en cada evento?",
    options: opts(
      "El escucha de scroll no puede leer posiciones de elementos",
      "IntersectionObserver ejecuta tu callback en un Web Worker, fuera del hilo principal",
      "El navegador calcula las intersecciones por su cuenta y solo te avisa de los cambios, en lugar de ejecutar tu código en cada scroll y forzar lecturas de layout",
      "El evento scroll solo se dispara una vez por cada scroll del usuario",
    ),
    correct: "c",
    explanation:
      "Con el escucha de scroll tu código corre en el hilo principal durante el desplazamiento y cada lectura de geometría puede obligar al navegador a recalcular el layout. Con IntersectionObserver declaras qué te interesa y el navegador te avisa cuando cambia, por lotes. Su callback sigue ejecutándose en el hilo principal (no hay Worker) y getBoundingClientRect sí funciona dentro de scroll: lo que cambia es el coste y la frecuencia.",
  },
];
