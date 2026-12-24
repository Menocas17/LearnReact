import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ref-identidad-simulada",
    kind: "predecir",
    concepts: ["react.useref"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro del mecanismo de `useRef`: React guarda un objeto `{ current }` por cada llamada y devuelve ese mismo objeto en los renders siguientes, ignorando el valor inicial. ¿Qué imprime?",
    code: code("js", `
const huecos = [];
function useRef(inicial) {
  if (huecos.length === 0) huecos.push({ current: inicial });
  return huecos[0];
}

function renderComponente(inicial) {
  return useRef(inicial);
}

const a = renderComponente(10);
a.current += 1;                 // como en un manejador de eventos
const b = renderComponente(99); // segundo render, otro valor inicial
console.log(a === b, b.current);
`),
    options: opts("false 99", "true 99", "true 11", "false 11"),
    correct: "c",
    explanation:
      "Es el mismo objeto en cada render (`a === b`), y el argumento de `useRef` solo se usa la primera vez: en el segundo render el `99` se ignora. Como la mutación se hizo sobre ese objeto, `b.current` vale `11`. En React, además, nadie se entera de la mutación: no hay re-render.",
  },
  {
    id: "ref-foto-vs-ref",
    kind: "predecir",
    concepts: ["react.useref"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de dos renders. Cada render captura una \"foto\" del estado en el momento de renderizar (como hace un componente de React), mientras que la ref es un único objeto compartido. Las funciones devueltas se llaman después, como haría un `setTimeout` o un manejador. ¿Qué imprime?",
    code: code("js", `
const ref = { current: 0 };
let estado = 0;

function render() {
  const foto = estado; // cada render tiene su propia foto del estado
  return { verFoto: () => foto, verRef: () => ref.current };
}

const render1 = render();
estado = 1;
ref.current = 1;
const render2 = render();

console.log(render1.verFoto(), render1.verRef(), render2.verFoto());
`),
    options: opts("0 0 1", "0 1 1", "1 1 1", "0 1 0"),
    correct: "b",
    explanation:
      "El render 1 capturó la foto `0` y esa foto no cambia nunca; la ref, en cambio, es un objeto compartido y mutable, así que el render 1 también ve el `1` si lo lee más tarde. El render 2 capturó la foto `1`. Por eso una ref sirve para leer \"lo último\" desde un manejador o un temporizador, pero no para pintar: lo que se pinta debe salir de la foto (el estado).",
  },
  {
    id: "ref-mutar-no-pinta",
    kind: "opcion",
    concepts: ["react.useref"],
    difficulty: "trampa",
    prompt:
      "Un componente cuenta en una ref y la pinta. Se pulsa \"Sumar\" dos veces y después \"Repintar\" (que solo cambia un estado sin relación). ¿Qué enseña el párrafo tras los dos clics en \"Sumar\" y qué enseña tras \"Repintar\"?",
    code: code("tsx", `
function Contador() {
  const n = useRef(0);
  const [, setVeces] = useState(0);
  return (
    <div>
      <button onClick={() => { n.current += 1; }}>Sumar</button>
      <button onClick={() => setVeces((v) => v + 1)}>Repintar</button>
      <p>{n.current}</p>
    </div>
  );
}
`),
    options: opts(
      "2 y después 2",
      "0 y después 0",
      "2 y después 0",
      "0 y después 2",
    ),
    correct: "d",
    explanation:
      "Mutar `ref.current` no provoca ningún render, así que el párrafo sigue en `0` tras los dos clics. El valor sí cambió (`2`), y se ve cuando algo distinto hace renderizar el componente, aquí \"Repintar\". Es justo lo que hace a las refs inadecuadas para guardar lo que se muestra, y por eso la documentación pide no leer `ref.current` durante el render: depende de cuándo se renderice.",
  },
  {
    id: "ref-null-en-render",
    kind: "opcion",
    concepts: ["react.useref"],
    difficulty: "base",
    prompt:
      "Un componente declara `const ref = useRef(null)` y renderiza `<input ref={ref} />`. ¿Qué vale `ref.current` en el cuerpo del componente durante el primer render y qué vale dentro de un `useEffect(() => {...}, [])` de montaje?",
    options: opts(
      "`null` en el render y el nodo `<input>` en el efecto",
      "`null` en ambos sitios: React solo lo asigna cuando el usuario interactúa con el elemento",
      "El nodo del DOM en ambos sitios",
      "`undefined` en el render y el nodo en el efecto",
    ),
    correct: "a",
    explanation:
      "En el primer render los nodos del DOM todavía no existen, así que `ref.current` conserva el valor inicial (`null`). React asigna la ref durante el commit, después de crear el DOM, y por eso en los efectos de montaje (también en los de layout) ya contiene el nodo. Se comprobó ejecutando React real.",
  },
  {
    id: "ref-init-perezosa",
    kind: "opcion",
    concepts: ["react.useref"],
    difficulty: "trampa",
    prompt:
      "Se monta este componente y el usuario pulsa dos veces el botón (cada clic cambia un estado y provoca un render). Sin StrictMode, ¿cuántas veces se ejecuta el constructor de `Reproductor`?",
    code: code("tsx", `
function Video() {
  const reproductor = useRef(new Reproductor());
  const [, setVeces] = useState(0);
  return <button onClick={() => setVeces((v) => v + 1)}>Pulsar</button>;
}
`),
    options: opts(
      "0: React crea el objeto fuera del render",
      "1: el argumento de `useRef` solo se evalúa en el primer render",
      "3: una vez por cada render, aunque solo se use el primer resultado",
      "2: una por cada clic",
    ),
    correct: "c",
    explanation:
      "El argumento de `useRef` es una expresión de JavaScript normal: `new Reproductor()` se evalúa en CADA render (montaje más los dos clics = 3) y React solo se queda con el resultado de la primera. Para crear un objeto caro una sola vez, la documentación propone inicializar de forma perezosa: `if (ref.current === null) ref.current = new Reproductor()`, que es la única escritura de una ref permitida durante el render (con ese patrón el constructor se ejecuta una vez).",
  },
  {
    id: "ref-callback-limpieza",
    kind: "opcion",
    concepts: ["react.useref"],
    difficulty: "trampa",
    prompt:
      "En React 19, una función pasada como `ref` puede devolver una función de limpieza. Con este componente (la función `registrar` es estable), se monta y después se desmonta. ¿Qué queda en `registro`?",
    code: code("tsx", `
const registro = [];

function registrar(nodo) {
  registro.push(nodo ? "nodo" : "null");
  return () => {
    registro.push("limpieza");
  };
}

function Campo() {
  return <input ref={registrar} />;
}
`),
    options: opts(
      "`nodo`, `null`, `limpieza`",
      "`nodo`, `limpieza`",
      "`nodo` y `null`",
      "`limpieza`, `nodo`",
    ),
    correct: "b",
    explanation:
      "Si la función de `ref` devuelve una limpieza, React llama a esa limpieza al desmontar y se salta la llamada antigua con `null`. Una función de `ref` que NO devuelve nada se comporta como antes: recibe el nodo al montar y `null` al desmontar (`nodo`, `null`). Se comprobó ejecutando React 19 real. El anuncio de React 19 también advierte de que, por esto, una función de ref ya no debería devolver otra cosa por accidente (por ejemplo con una flecha de una sola expresión).",
  },
  {
    id: "ref-orden-actualizacion",
    kind: "opcion",
    concepts: ["react.uselayouteffect", "react.useref"],
    difficulty: "trampa",
    prompt:
      "Un componente tiene un efecto de layout y un efecto normal, ambos con dependencia `[n]` y ambos con función de limpieza. `n` pasa de 1 a 2. Después del render con `n = 2`, ¿en qué orden se ejecutan limpiezas y efectos?",
    code: code("tsx", `
function C({ n }) {
  useLayoutEffect(() => {
    log("layout " + n);
    return () => log("limpia layout " + n);
  }, [n]);

  useEffect(() => {
    log("efecto " + n);
    return () => log("limpia efecto " + n);
  }, [n]);

  return null;
}
`),
    options: opts(
      "limpia layout 1, layout 2, limpia efecto 1, efecto 2",
      "limpia layout 1, limpia efecto 1, layout 2, efecto 2",
      "limpia efecto 1, efecto 2, limpia layout 1, layout 2",
      "layout 2, efecto 2, limpia layout 1, limpia efecto 1",
    ),
    correct: "a",
    explanation:
      "Los efectos de layout se resuelven primero (su limpieza y su nuevo setup) y los efectos normales después (su limpieza y su nuevo setup). Dentro de cada tipo, React ejecuta primero las limpiezas con los valores viejos y luego los nuevos efectos. Se comprobó ejecutando React real: render 2, limpia layout 1, layout 2, limpia efecto 1, efecto 2.",
  },
  {
    id: "ref-orden-arbol",
    kind: "opcion",
    concepts: ["react.uselayouteffect"],
    difficulty: "trampa",
    prompt:
      "Montaje de este árbol: `Padre` renderiza `<Hijo />` y después `<Hermano />`. Cada uno de los tres componentes tiene un `useLayoutEffect` y un `useEffect` que registran su nombre. ¿En qué orden se ejecutan los seis efectos?",
    code: code("tsx", `
function Hijo() {
  useLayoutEffect(() => log("layout Hijo"));
  useEffect(() => log("efecto Hijo"));
  return null;
}
function Hermano() {
  useLayoutEffect(() => log("layout Hermano"));
  useEffect(() => log("efecto Hermano"));
  return null;
}
function Padre() {
  useLayoutEffect(() => log("layout Padre"));
  useEffect(() => log("efecto Padre"));
  return (
    <div>
      <Hijo />
      <Hermano />
    </div>
  );
}
`),
    options: opts(
      "layout Padre, efecto Padre, layout Hijo, efecto Hijo, layout Hermano, efecto Hermano",
      "layout Hijo, efecto Hijo, layout Hermano, efecto Hermano, layout Padre, efecto Padre",
      "layout Padre, layout Hijo, layout Hermano, efecto Padre, efecto Hijo, efecto Hermano",
      "layout Hijo, layout Hermano, layout Padre, efecto Hijo, efecto Hermano, efecto Padre",
    ),
    correct: "d",
    explanation:
      "En un mismo commit, todos los efectos de layout van antes que cualquier efecto normal, y dentro de cada grupo se recorre el árbol de abajo arriba: hijos antes que padres, hermanos en orden. Se comprobó ejecutando React real. Por eso un efecto de layout de un hijo puede dejar algo hecho que el efecto de layout del padre ya encuentra.",
  },
  {
    id: "ref-garantia-layout",
    kind: "opcion",
    concepts: ["react.uselayouteffect"],
    difficulty: "base",
    prompt:
      "Un tooltip mide su altura con `getBoundingClientRect()` y guarda el resultado en estado para colocarse. Según la documentación de React, ¿qué garantiza usar `useLayoutEffect` para esa medición, frente a `useEffect`?",
    options: opts(
      "Que el efecto se ejecuta antes de que React actualice el DOM, así que el nodo todavía no existe",
      "Que el código del efecto y los `setState` que programa se procesan antes de que el navegador repinte, así que el usuario no llega a ver la posición provisional",
      "Que el componente se renderiza una sola vez en lugar de dos",
      "Que el efecto no bloquea el pintado, por lo que es siempre la opción más rápida",
    ),
    correct: "b",
    explanation:
      "La referencia de React lo dice así: `useLayoutEffect` se dispara antes de que el navegador repinte, y su código y los cambios de estado que programa se procesan antes del repintado. A cambio, bloquea el pintado mientras tanto: la doc pide preferir `useEffect` siempre que se pueda. Es una garantía de la documentación; en el sandbox de la plataforma no hay pintado real y no se puede medir.",
  },
  {
    id: "ref-temporizador-variable",
    kind: "predecir",
    concepts: ["react.useref"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de un cronómetro. `programar`/`cancelar` imitan `setInterval`/`clearInterval` y `activos` son los temporizadores vivos. Cada llamada a `render()` crea las variables locales de nuevo, mientras que `ref` persiste entre renders (como `useRef`). ¿Qué imprime?",
    code: code("js", `
const activos = new Set();
let siguiente = 1;
const programar = () => {
  const id = siguiente++;
  activos.add(id);
  return id;
};
const cancelar = (id) => activos.delete(id);

const ref = { current: null };

function render() {
  let idLocal = null; // se recrea en cada render
  return {
    iniciar() {
      idLocal = programar();
      ref.current = idLocal;
    },
    detenerConVariable() {
      cancelar(idLocal);
    },
    detenerConRef() {
      cancelar(ref.current);
    },
  };
}

const render1 = render();
render1.iniciar();        // clic en "Iniciar"
const render2 = render(); // el componente vuelve a renderizar
render2.detenerConVariable();
console.log(activos.size);
render2.detenerConRef();
console.log(activos.size);
`),
    options: opts("0\n0", "0\n1", "1\n0", "1\n1"),
    correct: "c",
    explanation:
      "La variable local del render 2 es `null`: `cancelar(null)` no cancela nada y el temporizador sigue vivo (`1`). La ref conserva el id entre renders, así que `detenerConRef` sí cancela (`0`). Es el bug del cronómetro \"Detener\" del ticket. Guardar el id de un temporizador es el ejemplo de uso de `useRef` que da la documentación.",
  },
  {
    id: "ref-layout-servidor",
    kind: "opcion",
    concepts: ["react.uselayouteffect"],
    difficulty: "trampa",
    prompt:
      "Este tooltip mide su alto en un `useLayoutEffect` y lo guarda en `data-alto`. ¿Qué HTML da `renderToStaticMarkup(<Tooltip />)`, es decir, el render en servidor?",
    code: code("tsx", `
function Tooltip() {
  const ref = useRef(null);
  const [alto, setAlto] = useState(0);

  useLayoutEffect(() => {
    setAlto(ref.current.getBoundingClientRect().height);
  }, []);

  return <div ref={ref} data-alto={alto}>ayuda</div>;
}
`),
    options: opts(
      "`<div data-alto=\"0\">ayuda</div>`: los efectos, también los de layout, no se ejecutan en el servidor",
      "Lanza un error porque en el servidor no existe `getBoundingClientRect`",
      "`<div data-alto=\"40\">ayuda</div>`: el servidor mide el elemento",
      "Una cadena vacía: el componente no se renderiza hasta que se pueda medir",
    ),
    correct: "a",
    explanation:
      "Los efectos solo se ejecutan en el cliente; en el servidor no hay layout que medir y el HTML sale con el primer render, con `alto = 0` (en React 19.3 no se emite ninguna advertencia). Esto importa: un componente cuyo aspecto inicial depende de una medición produce HTML de servidor \"provisional\" y la corrección llega al hidratar. La doc de `useLayoutEffect` lista alternativas para ese caso.",
  },
];
