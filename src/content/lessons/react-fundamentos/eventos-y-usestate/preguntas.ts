import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "eus-foto-por-render",
    kind: "predecir",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "Modelo simplificado, en JavaScript puro, de cómo cada render recibe una «foto» del estado y su handler la usa (`guardado` hace de estado guardado por React). ¿Qué imprime?",
    code: code("js", `
let guardado = 0;

function renderizar() {
  const count = guardado; // la foto de este render
  return {
    count,
    sumarTres() {
      guardado = count + 1;
      guardado = count + 1;
      guardado = count + 1;
    },
  };
}

const foto1 = renderizar();
foto1.sumarTres();
const foto2 = renderizar();
console.log(foto1.count, foto2.count);
foto2.sumarTres();
console.log(renderizar().count);
`),
    options: opts(
      "0 3\n6",
      "0 3\n3",
      "0 1\n2",
      "3 3\n6",
    ),
    correct: "c",
    explanation:
      "Cada `renderizar()` captura el valor guardado en ese momento en una constante, y el handler de esa foto siempre parte de ella: `count + 1` vale 1 las tres veces, así que `foto1.sumarTres()` deja el guardado en 1 (no en 3). `foto1.count` sigue siendo 0 para siempre; `foto2.count` es 1 y su handler deja el guardado en 2. Es el comportamiento de `setCount(count + 1)` repetido en React, que se comprueba más adelante en la lección con React real.",
  },
  {
    id: "eus-llamar-vs-pasar",
    kind: "predecir",
    concepts: ["react.eventos"],
    difficulty: "trampa",
    prompt:
      "Modelo de lo que ocurre al escribir `onClick={saludar(\"Ana\")}` frente a `onClick={() => saludar(\"Luis\")}`: la expresión entre llaves se evalúa al construir las props. ¿Qué imprime?",
    code: code("js", `
function saludar(nombre) {
  console.log("hola " + nombre);
  return () => console.log("adiós " + nombre);
}

const a = { onClick: saludar("Ana") };
const b = { onClick: () => saludar("Luis") };
console.log("props creadas");
b.onClick();
a.onClick();
`),
    options: opts(
      "hola Ana\nprops creadas\nhola Luis\nadiós Ana",
      "props creadas\nhola Ana\nhola Luis\nadiós Ana",
      "props creadas\nhola Luis\nadiós Luis\nadiós Ana",
      "hola Ana\nhola Luis\nprops creadas\nadiós Ana",
    ),
    correct: "a",
    explanation:
      "`saludar(\"Ana\")` es una llamada: se ejecuta ya, al construir el objeto, e imprime «hola Ana» antes de «props creadas». Lo que guarda `a.onClick` es lo que devolvió (la función del adiós). En cambio `b.onClick` es una flecha que todavía no ha llamado a nada: solo imprime «hola Luis» cuando alguien la invoca (y la función de adiós que devuelve se descarta). En JSX pasa lo mismo: las llaves se evalúan al renderizar, no al hacer clic.",
  },
  {
    id: "eus-comprar-al-renderizar",
    kind: "opcion",
    concepts: ["react.eventos"],
    difficulty: "trampa",
    prompt:
      "`comprar(n)` apunta «compra n» en un registro y no devuelve nada. El componente se monta (sin StrictMode) y el usuario pulsa el botón dos veces. ¿Cuántas veces se ha ejecutado `comprar`?",
    code: code("tsx", `
function Tienda() {
  const [carrito] = useState(0);
  return <button onClick={comprar(5)}>Comprar</button>;
}
`),
    options: opts(
      "Dos veces, una por clic",
      "Tres veces: una al montar y una por clic",
      "Ninguna: React ignora las llamadas dentro de las props",
      "Una sola vez, al renderizar; los clics no hacen nada porque `onClick` recibió `undefined`",
    ),
    correct: "d",
    explanation:
      "Las llaves de JSX se evalúan al renderizar: `comprar(5)` se ejecuta en ese momento y `onClick` recibe lo que devuelve, que aquí es `undefined`. Los clics no llaman a nada. Comprobado con React 19: el registro tiene un único «comprar5» tras montar y dos clics. La doc de react.dev lo resume: pasa la función, no la llames (`onClick={handleClick}` o `onClick={() => comprar(5)}`).",
  },
  {
    id: "eus-tres-setcount",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "El contador empieza en 0. El usuario pulsa «+3» una vez y luego otra. ¿Qué muestra la pantalla tras cada clic?",
    code: code("tsx", `
function Contador() {
  const [count, setCount] = useState(0);
  return (
    <button
      onClick={() => {
        setCount(count + 1);
        setCount(count + 1);
        setCount(count + 1);
      }}
    >
      {count}
    </button>
  );
}
`),
    options: opts(
      "3 y luego 6",
      "1 y luego 2",
      "1 y luego 1",
      "3 y luego 3",
    ),
    correct: "b",
    explanation:
      "En el render donde `count` vale 0, el handler es en la práctica `setCount(0 + 1)` tres veces: el resultado es 1. En el siguiente render `count` vale 1 y el handler pide `1 + 1` tres veces: 2. La variable `count` no cambia dentro del handler. Es el ejemplo de la doc («state as a snapshot») y se comprobó con React 19: «1» y luego «2».",
  },
  {
    id: "eus-log-tras-set",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "`n` vale 4 al pulsar el botón. ¿Qué registra el handler, y qué muestra el botón cuando todo ha terminado?",
    code: code("tsx", `
function Boton() {
  const [n, setN] = useState(4);
  return (
    <button
      onClick={() => {
        setN(n + 5);
        console.log("inmediato", n);
        setTimeout(() => console.log("timer", n), 10);
      }}
    >
      {n}
    </button>
  );
}
`),
    options: opts(
      "Registra «inmediato 4» y «timer 4»; el botón muestra 9",
      "Registra «inmediato 4» y «timer 9»; el botón muestra 9",
      "Registra «inmediato 9» y «timer 9»; el botón muestra 9",
      "Registra «inmediato 9» y «timer 4»; el botón muestra 4",
    ),
    correct: "a",
    explanation:
      "`n` es una constante de ese render: vale 4 en todo el handler, incluido el callback del timer, que se crea en ese mismo render. `setN(n + 5)` solo pide un render nuevo, que mostrará 9. Comprobado con React 19: registros `inmediato 4` y `timer 4` y botón con 9. Es el ejemplo del `alert` con `setTimeout` de la doc: el valor visto es el de la foto en que se programó.",
  },
  {
    id: "eus-foto-vieja-timer",
    kind: "predecir",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "Mismo modelo de fotos: el timer lo programa el handler de la primera foto, pero se ejecuta cuando ya existe una segunda foto. ¿Qué imprime?",
    code: code("js", `
let guardado = 0;

function renderizar() {
  const n = guardado;
  return {
    n,
    alClic() {
      guardado = n + 5;
      console.log("inmediato", n);
      setTimeout(() => console.log("timer", n, "guardado", guardado), 0);
    },
  };
}

const foto1 = renderizar();
foto1.alClic();
const foto2 = renderizar();
console.log("foto2", foto2.n);
`),
    options: opts(
      "inmediato 0\nfoto2 0\ntimer 0 guardado 5",
      "inmediato 0\ntimer 5 guardado 5\nfoto2 5",
      "inmediato 0\nfoto2 5\ntimer 5 guardado 5",
      "inmediato 0\nfoto2 5\ntimer 0 guardado 5",
    ),
    correct: "d",
    explanation:
      "El orden es el del código síncrono primero (`inmediato 0`, luego `foto2 5`) y el timer después. El timer se creó en el handler de `foto1`, que cerró sobre su `n` (0): lo que el timer ve de `n` no cambia aunque el valor guardado ya sea 5. Es la misma idea del ejemplo del `alert` con `setTimeout` de la doc de react.dev: cada handler vive en la foto (el render) en la que nació.",
  },
  {
    id: "eus-variable-local",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "base",
    prompt:
      "Alguien escribe un contador con una variable local en vez de estado. El usuario pulsa el botón dos veces. ¿Qué ve?",
    code: code("tsx", `
function Contador() {
  let count = 0;
  return <button onClick={() => { count++; }}>{count}</button>;
}
`),
    options: opts(
      "1 y luego 2: React detecta que `count` cambia",
      "Solo 2 al final, con un render por clic",
      "Siempre 0: cambiar una variable local no provoca un render y, aunque lo provocara, `count` se volvería a crear en 0",
      "Un error: React no permite variables `let` en componentes",
    ),
    correct: "c",
    explanation:
      "La doc da dos razones: las variables locales no persisten entre renders (cada render ejecuta la función desde cero) y modificarlas no avisa a React de que hay que renderizar. `useState` aporta las dos cosas: conserva el valor y pide el render. Comprobado con React 19: tras dos clics el botón sigue mostrando 0 y el componente se renderizó una sola vez.",
  },
  {
    id: "eus-dos-instancias",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "base",
    prompt:
      "Dos contadores independientes en la misma pantalla. El usuario pulsa dos veces el primero. ¿Qué muestran, de izquierda a derecha?",
    code: code("tsx", `
function Contador() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}

<div>
  <Contador />
  <Contador />
</div>
`),
    options: opts(
      "2 y 2: comparten el estado porque es el mismo componente",
      "2 y 0: cada copia en pantalla tiene su propio estado",
      "0 y 2",
      "1 y 1",
    ),
    correct: "b",
    explanation:
      "El estado es local a cada instancia del componente en pantalla, no a la función ni al sitio del código. La doc lo dice: si renderizas el mismo componente dos veces, cada copia tiene su estado aislado. Comprobado con React 19: «2» y «0». Para que dos componentes compartan un valor, hay que subir el estado al padre común (tema de una lección posterior).",
  },
  {
    id: "eus-inicial-solo-una-vez",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "El padre renderiza `<Marcador inicial={5} />` y después, sin desmontarlo, lo vuelve a renderizar con `inicial={9}`. ¿Qué muestra el marcador?",
    code: code("tsx", `
function Marcador({ inicial }) {
  const [n] = useState(inicial);
  return <p>n={n} prop={inicial}</p>;
}
`),
    options: opts(
      "n=5 prop=9: el valor inicial solo se usa en el primer render",
      "n=9 prop=9: `useState` se actualiza con cada prop nueva",
      "n=0 prop=9: el estado se reinicia al cambiar las props",
      "Un error de React por cambiar el valor inicial",
    ),
    correct: "a",
    explanation:
      "Según la referencia de `useState`, `initialState` se ignora tras el primer render. El estado ya existe (5) y la prop nueva solo afecta a la parte del render que la lee directamente (`prop=9`). Comprobado con React 19: `n=5 prop=9`. Para reiniciar un componente cuando cambia algo se le da otra `key`, no una prop distinta.",
  },
  {
    id: "eus-inicializador-perezoso",
    kind: "opcion",
    concepts: ["react.usestate"],
    difficulty: "trampa",
    prompt:
      "`calcular` es una función cara que devuelve 10. El componente se monta (sin StrictMode) y el usuario pulsa el botón dos veces, así que hay tres renders. ¿Cuántas veces se ejecuta `calcular` con `useState(calcular())` y con `useState(calcular)`?",
    code: code("tsx", `
function A() {
  const [n, setN] = useState(calcular());
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}

function B() {
  const [n, setN] = useState(calcular);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`),
    options: opts(
      "1 y 1",
      "3 y 3",
      "1 y 3",
      "3 y 1",
    ),
    correct: "d",
    explanation:
      "En `A`, `calcular()` se evalúa en cada render (el resultado se ignora salvo en el primero): tres veces. En `B` se pasa la función misma como inicializador y React solo la llama al inicializar: una vez. Comprobado con React 19: 3 llamadas frente a 1, y ambos botones acaban en 12. La doc añade que en StrictMode (solo desarrollo) React llama al inicializador dos veces para detectar impurezas.",
  },
  {
    id: "eus-propagacion",
    kind: "opcion",
    concepts: ["react.eventos"],
    difficulty: "base",
    prompt:
      "El `<button>` está dentro de un `<div>` que también tiene `onClick`, y cada handler registra su nombre. ¿En qué orden se registran con un clic en el botón, y qué cambia si el handler del botón llama a `e.stopPropagation()`?",
    code: code("tsx", `
<div onClick={() => log("div")}>
  <button onClick={(e) => { log("button"); /* e.stopPropagation(); */ }}>
    Guardar
  </button>
</div>
`),
    options: opts(
      "div, button; con stopPropagation solo se registra button",
      "Solo button; el div nunca se entera",
      "button, div; con stopPropagation solo se registra button",
      "button, div, tanto con como sin stopPropagation",
    ),
    correct: "c",
    explanation:
      "Los eventos de clic burbujean: se ejecuta primero el handler del elemento pulsado y después los de sus ancestros. `e.stopPropagation()` impide que lleguen a los ancestros. Comprobado con React 19: `button>div` sin parar y `button` con `stopPropagation`. Es distinto de `e.preventDefault()`, que evita la acción por defecto del navegador (como enviar un formulario) y no frena la propagación.",
  },
];
