import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "react-render-que-dispara",
    kind: "opcion",
    concepts: ["react.render-commit"],
    difficulty: "base",
    prompt:
      "Montas `Padre`, que ya imprimió «Padre» y «Hijo» en su render inicial. Luego pulsas el botón del `Hijo` y después el del `Padre` (React 19, sin `memo` y sin `StrictMode`). ¿Qué se imprime en cada clic?",
    code: code("tsx", `
function Padre() {
  const [n, setN] = useState(0);
  console.log("Padre");
  return (
    <>
      <button onClick={() => setN(n + 1)}>Padre {n}</button>
      <Hijo />
    </>
  );
}

function Hijo() {
  const [m, setM] = useState(0);
  console.log("Hijo");
  return <button onClick={() => setM(m + 1)}>Hijo {m}</button>;
}
`),
    options: opts(
      "Clic en el Hijo: «Hijo». Clic en el Padre: solo «Padre», porque el Hijo no cambió",
      "En los dos clics: «Padre» y «Hijo», porque cualquier cambio de estado vuelve a renderizar toda la app",
      "Clic en el Hijo: «Hijo». Clic en el Padre: «Padre» y «Hijo», porque se renderiza el componente cuyo estado cambió y, por defecto, sus hijos",
      "Clic en el Hijo: «Padre» y «Hijo». Clic en el Padre: solo «Padre»",
    ),
    correct: "c",
    explanation:
      "Un render lo dispara el estado del componente que cambia: el clic del Hijo vuelve a ejecutar solo al Hijo. El clic del Padre vuelve a ejecutar al Padre y, como el Hijo es parte de lo que devuelve, también al Hijo (por defecto React no se salta a los hijos aunque sus props no hayan cambiado; para eso existe `memo`, más adelante en el curso). La documentación lo resume así: un componente se renderiza en el render inicial o cuando su estado, o el de uno de sus ancestros, se ha actualizado. Comprobado ejecutando React 19.3 con un DOM simulado.",
  },
  {
    id: "react-render-dom-en-cada-fase",
    kind: "opcion",
    concepts: ["react.render-commit"],
    difficulty: "trampa",
    prompt:
      "Este componente está instrumentado solo para depurar (en código real no se lee el DOM durante el render). Lo montas sin `StrictMode` y haces un clic en el `<h1>`. ¿Qué imprime, en orden?",
    code: code("tsx", `
function Contador() {
  const [n, setN] = useState(0);
  console.log("render", n, "h1 =", document.querySelector("h1")?.textContent ?? "(no existe)");
  useEffect(() => {
    console.log("efecto", n, "h1 =", document.querySelector("h1").textContent);
  });
  return <h1 onClick={() => setN(n + 1)}>Cuenta {n}</h1>;
}
`),
    options: opts(
      "render 0 h1 = (no existe) / efecto 0 h1 = Cuenta 0 / render 1 h1 = Cuenta 0 / efecto 1 h1 = Cuenta 1",
      "render 0 h1 = (no existe) / efecto 0 h1 = Cuenta 0 / render 1 h1 = Cuenta 1 / efecto 1 h1 = Cuenta 1",
      "render 0 h1 = Cuenta 0 / efecto 0 h1 = Cuenta 0 / render 1 h1 = Cuenta 0 / efecto 1 h1 = Cuenta 1",
      "render 0 h1 = (no existe) / render 1 h1 = Cuenta 0 / efecto 0 h1 = Cuenta 0 / efecto 1 h1 = Cuenta 1",
    ),
    correct: "a",
    explanation:
      "Durante el render React solo calcula lo que debería haber en pantalla: en el render inicial todavía no hay `<h1>` y en el segundo render el DOM sigue mostrando «Cuenta 0». El DOM se modifica en el commit, y los efectos corren después del commit, así que el efecto de cada render ya ve su `<h1>` actualizado. Por eso el orden es render, commit (invisible en los logs), efecto, y luego otra vez render, commit y efecto. Comprobado ejecutando React 19.3 con un DOM simulado.",
  },
  {
    id: "react-render-misma-salida-sin-dom",
    kind: "opcion",
    concepts: ["react.render-commit"],
    difficulty: "trampa",
    prompt:
      "Haces dos clics en el botón. El primero cambia el texto del `<p>` y el segundo no, porque el resultado de `clics >= 1` es el mismo. ¿Qué ocurre en el segundo clic?",
    code: code("tsx", `
function Insignia() {
  const [clics, setClics] = useState(0);
  console.log("render", clics);
  return (
    <>
      <button onClick={() => setClics(clics + 1)}>Clic</button>
      <p>{clics >= 1 ? "con clics" : "sin clics"}</p>
    </>
  );
}
`),
    options: opts(
      "No pasa nada: React detecta que el texto del `<p>` no cambia y ni siquiera ejecuta `Insignia`",
      "`Insignia` se ejecuta y React sustituye el `<p>` por un nodo nuevo, porque no sabe si el resultado cambió",
      "`Insignia` se ejecuta y React vuelve a escribir en el `<p>` el mismo texto, sin que se note",
      "`Insignia` se ejecuta («render 2» en consola), pero React compara el resultado con el anterior y no modifica el DOM",
    ),
    correct: "d",
    explanation:
      "Cambiar el estado vuelve a ejecutar el componente (renderizar es llamar a tu función), pero tocar el DOM es otro paso: en el commit React aplica solo las diferencias entre lo que devolvió ahora y lo que devolvió antes. Si no hay diferencia, no hay operaciones sobre el DOM. La documentación lo dice así: React no toca el DOM si el resultado del render es el mismo que la última vez. Comprobado ejecutando React 19.3 con un DOM simulado en el que se registraron las escrituras: el primer clic escribe el texto, el segundo no escribe nada y el `<p>` es el mismo nodo.",
  },
  {
    id: "react-batching-leer-tras-set",
    kind: "opcion",
    concepts: ["react.batching"],
    difficulty: "trampa",
    prompt:
      "Un manejador usa `flushSync` en la primera actualización y no en la segunda. ¿Qué imprime? (el botón muestra `n=` seguido del estado).",
    code: code("tsx", `
import { flushSync } from "react-dom";

function Boton() {
  const [n, setN] = useState(0);
  return (
    <button
      onClick={(e) => {
        flushSync(() => setN(1));
        console.log("A:", e.currentTarget.textContent);
        setN(2);
        console.log("B:", e.currentTarget.textContent);
      }}
    >
      n={n}
    </button>
  );
}
`),
    options: opts(
      "A: n=0 / B: n=0",
      "A: n=1 / B: n=1",
      "A: n=1 / B: n=2",
      "A: n=0 / B: n=1",
    ),
    correct: "b",
    explanation:
      "`flushSync` obliga a React a procesar y aplicar al DOM, de forma síncrona, las actualizaciones de su callback: por eso en «A» el botón ya muestra n=1. El `setN(2)` posterior se agrupa como siempre y no se procesa hasta que termina el manejador, así que en «B» el DOM sigue en n=1 y la pantalla pasa a n=2 después. La documentación advierte de que `flushSync` puede perjudicar el rendimiento y debe usarse como último recurso. Comprobado ejecutando React 19.3 con un DOM simulado.",
  },
  {
    id: "react-batching-timeout-un-render",
    kind: "opcion",
    concepts: ["react.batching"],
    difficulty: "trampa",
    prompt:
      "En React 19 con `createRoot`, ¿cuántos renders provoca este callback cuando se dispara el temporizador?",
    code: code("tsx", `
function Tarjeta() {
  const [likes, setLikes] = useState(0);
  const [visto, setVisto] = useState(false);

  function alCargar() {
    setTimeout(() => {
      setLikes((l) => l + 1);
      setVisto(true);
    }, 1000);
  }
  /* ... */
}
`),
    options: opts(
      "Dos: uno por cada setter, porque fuera de un manejador de eventos de React no se agrupa",
      "Ninguno hasta el siguiente evento del usuario",
      "Uno: desde React 18 las actualizaciones dentro de timeouts, promesas y manejadores nativos también se agrupan",
      "Depende del orden: uno si `setVisto` va primero y dos si va después",
    ),
    correct: "c",
    explanation:
      "Antes de React 18 solo se agrupaban las actualizaciones dentro de manejadores de eventos de React; las de promesas, `setTimeout` o manejadores nativos provocaban un render por cada setter. Con `createRoot`, React agrupa automáticamente todas (batching automático) y renderiza una sola vez al final. Comprobado ejecutando React 19.3 con un DOM simulado y contando renders en un `setTimeout`, en una promesa y en un manejador nativo: siempre uno.",
  },
  {
    id: "react-batching-actualizador-mutante",
    kind: "opcion",
    concepts: ["react.batching"],
    difficulty: "trampa",
    prompt:
      "Pulsas «Añadir» una vez. ¿Qué muestra el párrafo justo después?",
    code: code("tsx", `
function Tareas() {
  const [tareas, setTareas] = useState<string[]>([]);

  function anadir() {
    setTareas((prev) => {
      prev.push("Nueva");
      return prev;
    });
  }

  return (
    <>
      <button onClick={anadir}>Añadir</button>
      <p>Tareas: {tareas.length}</p>
    </>
  );
}
`),
    options: opts(
      "«Tareas: 0»: el actualizador devuelve la misma referencia, React no ve cambio (`Object.is`) y no vuelve a renderizar, aunque el array se haya mutado",
      "«Tareas: 1», porque el actualizador añadió un elemento y devolvió el array",
      "«Tareas: 2» si la app está en `StrictMode`, porque el actualizador se ejecuta dos veces",
      "Un error en desarrollo: React prohíbe mutar `prev` dentro de un actualizador",
    ),
    correct: "a",
    explanation:
      "Un actualizador debe ser puro y devolver un valor nuevo: aquí devuelve el mismo array que ya había. React compara el resultado con el estado actual con `Object.is`; al ser idéntico, no hay actualización visible y el párrafo sigue en «Tareas: 0», aunque el array interno ya tenga un elemento (ese elemento se ve en el siguiente render que ocurra por otro motivo, por ejemplo al cambiar otro estado: comprobado). No hay error de React y, medido en `StrictMode`, tampoco muestra 2. La forma correcta es `setTareas((prev) => [...prev, \"Nueva\"])`. Comprobado ejecutando React 19.3 con y sin `StrictMode`.",
  },
  {
    id: "react-batching-strictmode-actualizador",
    kind: "opcion",
    concepts: ["react.batching"],
    difficulty: "trampa",
    prompt:
      "La app está envuelta en `<StrictMode>` y la ejecutas en desarrollo. Haces un clic en el botón. ¿Cuánto vale `llamadas` y qué total muestra el botón?",
    code: code("tsx", `
let llamadas = 0;

function Total() {
  const [total, setTotal] = useState(0);
  function sumar() {
    setTotal((t) => {
      llamadas++; // efecto secundario dentro de un actualizador (no lo hagas)
      return t + 1;
    });
  }
  return <button onClick={sumar}>Total: {total}</button>;
}
`),
    options: opts(
      "`llamadas` vale 1 y el botón muestra «Total: 2»",
      "`llamadas` vale 2 y el botón muestra «Total: 1»",
      "`llamadas` vale 2 y el botón muestra «Total: 2»",
      "`llamadas` vale 1 y el botón muestra «Total: 1»: `StrictMode` no afecta a los actualizadores",
    ),
    correct: "b",
    explanation:
      "En `StrictMode` (solo en desarrollo) React llama dos veces a los actualizadores para ayudarte a detectar impurezas y descarta el resultado de una de las llamadas: el efecto secundario se ejecuta dos veces (`llamadas` = 2) pero el total sube una sola vez. Un actualizador puro no se ve afectado. En producción `StrictMode` no hace nada de esto y `llamadas` valdría 1. Comprobado ejecutando React 19.3 en desarrollo (2 llamadas) y en producción (1).",
  },
  {
    id: "react-render-efecto-despues-del-commit",
    kind: "opcion",
    concepts: ["react.render-commit", "react.batching"],
    difficulty: "base",
    prompt:
      "Sin `StrictMode`, ¿qué imprime este componente al montarse?",
    code: code("tsx", `
function Saludo() {
  const [n, setN] = useState(0);
  console.log("render", n);
  useEffect(() => {
    console.log("efecto", n);
    if (n === 0) setN(1);
  }, [n]);
  return <p>n={n}</p>;
}
`),
    options: opts(
      "render 0 / render 1 / efecto 0 / efecto 1",
      "render 0 / efecto 0 / efecto 1 / render 1",
      "render 0 / efecto 0 / render 1 / efecto 1",
      "efecto 0 / render 0 / render 1 / efecto 1",
    ),
    correct: "c",
    explanation:
      "El efecto se ejecuta después del commit de su render: primero «render 0», luego «efecto 0». Ese efecto pide un cambio de estado, y eso es un nuevo disparador: React vuelve a renderizar («render 1») y, tras ese commit, ejecuta el efecto de nuevo («efecto 1»; con `n === 1` ya no vuelve a cambiar nada). Los efectos no se ejecutan durante el render ni antes de él. Comprobado ejecutando React 19.3 con un DOM simulado.",
  },
  {
    id: "react-batching-cola-de-actualizaciones",
    kind: "predecir",
    concepts: ["react.batching"],
    difficulty: "trampa",
    prompt:
      "Este mini-React reproduce cómo procesa React la cola de un estado: un valor sustituye al estado y una función (actualizador) recibe el estado acumulado. La constante `n` es el valor de la variable de estado en el render actual. ¿Qué imprime?",
    code: code("js", `
function procesarCola(inicial, cola) {
  let estado = inicial;
  for (const accion of cola) {
    estado = typeof accion === "function" ? accion(estado) : accion;
  }
  return estado;
}

const n = 0;
console.log(procesarCola(0, [n + 1, n + 1, n + 1]));
console.log(procesarCola(0, [(x) => x + 1, (x) => x + 1, (x) => x + 1]));
console.log(procesarCola(0, [n + 5, (x) => x + 1]));
console.log(procesarCola(0, [n + 5, (x) => x + 1, 42]));
`),
    options: opts(
      "1\n3\n6\n6",
      "1\n3\n6\n42",
      "3\n3\n6\n42",
      "1\n3\n5\n42",
    ),
    correct: "b",
    explanation:
      "`setN(n + 1)` tres veces encola «sustituye por 1» tres veces: el resultado es 1. Tres actualizadores `x => x + 1` se encadenan sobre el estado acumulado: 3. Con `[5, x => x + 1]` el valor 5 sustituye al estado y el actualizador recibe 5: 6. Y si después llega el valor 42, sustituye todo lo anterior: 42. Son las mismas tablas de la documentación («queueing a series of state updates»), y las cuatro cifras se comprobaron con React 19.3 real.",
  },
  {
    id: "react-render-instantanea-handler-viejo",
    kind: "predecir",
    concepts: ["react.render-commit", "react.batching"],
    difficulty: "trampa",
    prompt:
      "Cada llamada a `renderizar` simula un render: fija una instantánea `n` del estado y crea un manejador que la usa. ¿Qué imprime el programa, donde un temporizador del primer render se dispara tarde?",
    code: code("js", `
let estado = 0;

function renderizar() {
  const n = estado; // la instantánea de ESTE render
  return {
    n,
    sumar: () => {
      estado = n + 1;
    },
  };
}

const render1 = renderizar();
render1.sumar(); // clic en el primer render
const render2 = renderizar(); // React vuelve a renderizar con estado = 1
render2.sumar();
render1.sumar(); // el temporizador del primer render se dispara ahora

console.log(render1.n, render2.n, estado);
`),
    options: opts(
      "0 1 2",
      "0 2 2",
      "1 1 2",
      "0 1 1",
    ),
    correct: "d",
    explanation:
      "Cada render tiene su propia instantánea: `render1.n` vale 0 para siempre y `render2.n`, 1. `render2.sumar()` deja el estado en 2, pero el manejador del primer render calcula `0 + 1` con su `n` viejo y lo vuelve a poner en 1. Es lo que le pasa a un `setTimeout(() => setN(n + 1))` creado en un render antiguo (y la razón de usar actualizadores, `setN(x => x + 1)`, cuando se necesita el valor más reciente). Comprobado con React 19.3: el manejador del primer render, invocado tarde, deja el estado en 1.",
  },
  {
    id: "react-batching-handler-antes-del-render",
    kind: "predecir",
    concepts: ["react.batching", "react.render-commit"],
    difficulty: "base",
    prompt:
      "Este mini-React encola las llamadas a `setEstado` y procesa la cola de una vez cuando termina el manejador de eventos, como hace React. ¿Qué imprime?",
    code: code("js", `
let estado = 0;
const cola = [];

function setEstado(accion) {
  cola.push(accion);
}

function renderizar() {
  for (const accion of cola.splice(0)) {
    estado = typeof accion === "function" ? accion(estado) : accion;
  }
  console.log("render con n =", estado);
}

function manejarClic() {
  setEstado((x) => x + 1);
  console.log("tras set, n =", estado);
  setEstado((x) => x + 1);
}

manejarClic();
renderizar();
`),
    options: opts(
      "tras set, n = 0\nrender con n = 2",
      "tras set, n = 1\nrender con n = 2",
      "tras set, n = 0\nrender con n = 1",
      "render con n = 2\ntras set, n = 0",
    ),
    correct: "a",
    explanation:
      "Llamar a un setter no cambia la variable de estado que ya tienes: solo encola una petición. El manejador sigue viendo el valor del render actual («n = 0») hasta que termina, y entonces se procesa la cola entera (+1 y +1) en un único render con n = 2. En React real ocurre igual: el log dentro del manejador imprime el valor viejo y solo hay un render al final (comprobado con React 19.3).",
  },
];
