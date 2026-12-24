import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

/** Clase que repiten varios enunciados (React 19.3). */
const BOUNDARY = `
class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
`;

export const preguntas: readonly Question[] = [
  {
    id: "eb-handler-no-captura",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "trampa",
    prompt:
      "Con la clase `Boundary` de arriba bien escrita, el usuario pulsa «Guardar». ¿Qué ocurre?",
    code: code("tsx", `
${BOUNDARY}
<Boundary fallback={<p>Algo falló</p>}>
  <button onClick={() => { throw new Error("handler"); }}>Guardar</button>
</Boundary>
`),
    options: opts(
      "Aparece «Algo falló»: el boundary captura cualquier error de sus descendientes",
      "El botón sigue en pantalla: un error en un manejador de eventos no activa el boundary y queda como error no capturado",
      "Toda la app se desmonta, porque el error no lo atrapó nadie",
      "React vuelve a ejecutar el manejador y, si falla otra vez, muestra «Algo falló»",
    ),
    correct: "b",
    explanation:
      "Los error boundaries solo atrapan errores lanzados mientras React renderiza (el cuerpo de los componentes de su subárbol, y sus hijos lejanos). La documentación de react.dev lista expresamente lo que NO atrapan: manejadores de eventos, renderizado en el servidor, errores del propio boundary y código asíncrono como `setTimeout`. Un manejador de eventos se ejecuta fuera del render, así que React no tiene nada que desmontar: la UI queda igual y el error se notifica como no capturado (en el navegador, a la consola). Si necesitas mostrar algo, usa un `try/catch` en el manejador y guarda el error en el estado. Comprobado con React 19.3: el manejador se ejecutó y el DOM no cambió.",
  },
  {
    id: "eb-raiz-vacia",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "base",
    prompt:
      "Este árbol se monta en un `createRoot` y no hay ningún error boundary por encima. `Perfil` lanza una excepción al renderizar. ¿Qué queda en el contenedor?",
    code: code("tsx", `
root.render(
  <div>
    <p>Cabecera</p>
    <Perfil />   {/* lanza un TypeError al renderizar */}
  </div>
);
`),
    options: opts(
      "Se ve «Cabecera» y solo desaparece `Perfil`",
      "Se ve «Cabecera» más un mensaje de error genérico que pone React",
      "Nada: el contenedor queda vacío, React desmonta todo el árbol",
      "Se conserva la última pantalla que se pintó bien",
    ),
    correct: "c",
    explanation:
      "Si un error de renderizado no lo atrapa ningún error boundary, React desmonta el árbol completo desde la raíz: es la pantalla en blanco del ticket. El anuncio de React 16 lo dice así: por defecto, si se lanza un error al renderizar, \"the whole component tree is unmounted from the root\". Elegir qué parte de la pantalla se sacrifica es, justamente, la función de los boundaries. Comprobado con React 19.3: `container.innerHTML` quedó vacío, también el `<p>Cabecera</p>`.",
  },
  {
    id: "eb-mas-cercano",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "base",
    prompt: "`Boundary` es la clase de arriba (muestra `fallback` si hay error). ¿Qué HTML produce este árbol?",
    code: code("tsx", `
${BOUNDARY}
function Bomba() {
  throw new Error("boom");
}

<Boundary fallback={<p>fallback externo</p>}>
  <p>hola</p>
  <Boundary fallback={<p>fallback interno</p>}>
    <Bomba />
  </Boundary>
</Boundary>
`),
    options: opts(
      "<p>hola</p><p>fallback interno</p>",
      "<p>fallback externo</p>",
      "<p>fallback interno</p>",
      "<p>hola</p><p>fallback interno</p><p>fallback externo</p>",
    ),
    correct: "a",
    explanation:
      "El error sube por el árbol de React hasta el boundary ancestro más cercano, el interno, que reemplaza solo su propio contenido. El externo no se entera y `<p>hola</p>` se conserva. Así se diseña la granularidad: un boundary por widget independiente (un panel, una tarjeta) limita el daño a ese widget. Comprobado con React 19.3.",
  },
  {
    id: "eb-fallback-lanza",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "trampa",
    prompt:
      "Con la misma clase `Boundary`, el fallback del boundary interno también lanza un error al renderizar. ¿Qué se muestra?",
    code: code("tsx", `
${BOUNDARY}
function Bomba({ mensaje }) {
  throw new Error(mensaje);
}

<Boundary fallback={<p>fallback externo</p>}>
  <Boundary fallback={<Bomba mensaje="fallback roto" />}>
    <Bomba mensaje="boom" />
  </Boundary>
</Boundary>
`),
    options: opts(
      "Un bucle: el boundary interno intenta mostrar su fallback una y otra vez",
      "El contenedor queda vacío porque el error del fallback ya no se puede capturar",
      "<p>fallback roto</p>",
      "<p>fallback externo</p>",
    ),
    correct: "d",
    explanation:
      "Un boundary no captura los errores que lanza él mismo (su `render`, su fallback): esos buscan el siguiente boundary por encima, aquí el externo, que muestra `<p>fallback externo</p>`. Por eso se suele poner un boundary fino cerca de cada widget y otro muy genérico y muy simple cerca de la raíz, con un fallback que no pueda fallar. Comprobado con React 19.3.",
  },
  {
    id: "eb-reset",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "trampa",
    prompt:
      "`Bomba` lanza solo mientras `roto` es `true`. Tras fallar, el usuario pulsa «Arreglar», que pone `roto` en `false`. El boundary no tiene botón de reintento ni cambia de `key`. ¿Qué se ve?",
    code: code("tsx", `
${BOUNDARY}
function Bomba({ roto }) {
  if (roto) throw new Error("boom");
  return <p>todo bien</p>;
}

function App() {
  const [roto, setRoto] = React.useState(true);
  return (
    <div>
      <button onClick={() => setRoto(false)}>Arreglar</button>
      <Boundary fallback={<p>fallback</p>}>
        <Bomba roto={roto} />
      </Boundary>
    </div>
  );
}
`),
    options: opts(
      "<p>todo bien</p>: al cambiar el estado, React vuelve a renderizar Bomba",
      "Se desmonta toda la app",
      "<p>fallback</p> sigue visible: el boundary guarda su estado de error hasta que alguien lo reinicie",
      "Un error nuevo, porque el boundary no puede volver a renderizar a sus hijos",
    ),
    correct: "c",
    explanation:
      "El estado `error` vive en el boundary, y nada lo borra: `App` se vuelve a renderizar, pero el boundary sigue renderizando su fallback y ni siquiera intenta de nuevo `Bomba`. Para reintentar hay que reiniciar el boundary: o bien un método que haga `setState({ error: null })` (un botón «Reintentar» en el fallback), o bien cambiar su `key`, que lo desmonta y monta uno nuevo con el estado inicial. Comprobado con React 19.3 en las dos variantes.",
  },
  {
    id: "eb-gdsfe-cdc",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "base",
    prompt:
      "Quieres que tu boundary muestre un fallback Y envíe el error a un servicio de monitorización. ¿Dónde pones cada cosa?",
    options: opts(
      "El estado con el error se devuelve en `static getDerivedStateFromError` (debe ser pura) y el envío al servicio va en `componentDidCatch(error, info)`, que recibe `info.componentStack`",
      "Todo en `getDerivedStateFromError`, que es el único método que se ejecuta cuando hay un error",
      "El envío en `getDerivedStateFromError` y el estado en `componentDidCatch`, que es la forma recomendada de llamar a `setState`",
      "En un `useEffect` dentro del propio boundary, porque los boundaries pueden escribirse como componentes de función",
    ),
    correct: "a",
    explanation:
      "Según react.dev, `getDerivedStateFromError` debe ser una función pura que devuelve el estado para mostrar el fallback (se llama durante el renderizado); para efectos secundarios como llamar a un servicio de analítica hay que implementar `componentDidCatch`, que recibe el error y `info.componentStack`. Llamar a `setState` dentro de `componentDidCatch` está desaconsejado a favor de `getDerivedStateFromError`. Y no hay forma de escribir un boundary como componente de función: la documentación lo dice tal cual y propone una clase reutilizable o el paquete `react-error-boundary`. (`getDerivedStateFromError` se añadió en React 16.6.) Comprobado con React 19.3: se llamaron las dos, y `info.componentStack` era una cadena.",
  },
  {
    id: "eb-try-catch-asincrono",
    kind: "predecir",
    concepts: ["react.error-boundaries"],
    difficulty: "trampa",
    prompt:
      "Un error boundary actúa como un `try/catch` alrededor del renderizado: solo cubre lo que ocurre mientras el código está dentro. Este fragmento modela el límite con un `try/catch` normal. ¿Qué imprime?",
    code: code("js", `
try {
  setTimeout(() => {
    throw new Error("tarde");
  }, 0);
} catch (error) {
  console.log("capturado");
}
console.log("fin del bloque");
`),
    options: opts(
      "capturado\nfin del bloque",
      "fin del bloque",
      "capturado\nfin del bloque\nUncaught Error",
      "fin del bloque\nUncaught Error",
    ),
    correct: "d",
    explanation:
      "El `try` termina enseguida (solo programó el temporizador) y no lanzó nada, así que el `catch` no se ejecuta. El callback corre más tarde, en otra tarea del event loop, cuando el bloque ya no está en la pila: el error queda sin capturar. Es la misma razón por la que react.dev lista el código asíncrono (`setTimeout`, `requestAnimationFrame`) entre lo que un error boundary no captura: en el momento del error, React ya no está renderizando. La excepción documentada es `startTransition` de `useTransition`: los errores lanzados dentro de la función de la transición sí los capturan los boundaries.",
  },
  {
    id: "eb-callbacks-raiz",
    kind: "opcion",
    concepts: ["react.error-boundaries"],
    difficulty: "base",
    prompt:
      "Monitorizas errores con las opciones de `createRoot` de React 19. Un boundary de tu app atrapa un error de renderizado. ¿Qué callback se invoca y con qué?",
    code: code("tsx", `
const root = createRoot(container, {
  onCaughtError: (error, errorInfo) => reportarCapturado(error, errorInfo),
  onUncaughtError: (error, errorInfo) => reportarNoCapturado(error, errorInfo),
});
`),
    options: opts(
      "`onUncaughtError`: todo error de renderizado es no capturado hasta que el boundary termina",
      "`onCaughtError(error, errorInfo)`, con el error y `errorInfo.componentStack`; `onUncaughtError` solo se usa si ningún boundary atrapa el error",
      "Ninguno: si un boundary atrapa el error, React ya no lo notifica a la raíz",
      "`onRecoverableError`, que es el que cubre los errores de los boundaries",
    ),
    correct: "b",
    explanation:
      "React 19 añadió dos opciones de raíz para complementar `onRecoverableError`: `onCaughtError` (un boundary atrapó el error) y `onUncaughtError` (se lanzó un error y ningún boundary lo atrapó); ambas reciben `(error, errorInfo)` con `errorInfo.componentStack`. También redujo el ruido: antes de React 19, un error atrapado por un boundary se lanzaba dos veces y se registraba con `console.error`, tres mensajes en total; ahora se registra uno solo. Comprobado con React 19.3: con boundary se llamó a `onCaughtError` con el mensaje y una cadena de `componentStack`; sin boundary, a `onUncaughtError`.",
  },
  {
    id: "portal-eventos-react",
    kind: "opcion",
    concepts: ["react.portals"],
    difficulty: "trampa",
    prompt:
      "`Modal` pinta su contenido en `document.body` con `createPortal`. El usuario hace clic en el botón del modal. ¿Qué manejadores de React se ejecutan?",
    code: code("tsx", `
function Modal({ children }) {
  return createPortal(
    <div onClick={() => console.log("modal")}>{children}</div>,
    document.body,
  );
}

function Tarjeta() {
  return (
    <section onClick={() => console.log("tarjeta")}>
      <Modal><button>Invitar</button></Modal>
    </section>
  );
}
`),
    options: opts(
      "El del modal y después el de la tarjeta: los eventos de un portal se propagan por el árbol de React, no por el del DOM",
      "Solo el del modal: su DOM cuelga de `document.body`, fuera de la tarjeta",
      "Solo el de la tarjeta, porque `createPortal` mueve el contenido a un nivel superior y lo registra ahí",
      "Ninguno: React no delega eventos en nodos creados con `createPortal`",
    ),
    correct: "a",
    explanation:
      "React lo documenta como advertencia de `createPortal`: los eventos de un portal se propagan según el árbol de React, no el del DOM; un `onClick` de un ancestro envuelve también los clics dentro del portal. El portal solo cambia dónde se coloca el nodo físico. Si molesta, se detiene la propagación dentro del portal o se sube el portal en el árbol. Comprobado con React 19.3: el registro fue «modal», «tarjeta».",
  },
  {
    id: "portal-dom-nativo",
    kind: "opcion",
    concepts: ["react.portals"],
    difficulty: "trampa",
    prompt:
      "Mismo `Modal` con portal a `document.body`. Además de los `onClick` de React de la tarjeta, añades oyentes nativos con `addEventListener(\"click\", …)`: uno en el elemento DOM de la tarjeta y otro en `document.body`. El usuario hace clic en el botón del modal. ¿Cuáles se ejecutan?",
    options: opts(
      "Los dos oyentes nativos y el `onClick` de React de la tarjeta",
      "Solo los nativos: React no delega nada en portales",
      "El `onClick` de React de la tarjeta y el oyente nativo de `document.body`; el del elemento DOM de la tarjeta no",
      "Solo el `onClick` de React de la tarjeta: los oyentes nativos nunca ven eventos de React",
    ),
    correct: "c",
    explanation:
      "Son dos árboles distintos. React sigue el suyo (el `onClick` de la tarjeta se ejecuta), mientras que los oyentes nativos siguen el DOM real: el botón vive bajo `document.body`, así que un oyente en `body` lo ve y un oyente en el elemento DOM de la tarjeta, no, porque ese elemento no es ancestro del botón en el DOM. Es el consejo práctico para un modal: si tu app tiene oyentes nativos \"de fuera\" (cerrar al pulsar fuera, por ejemplo), razona con el DOM; si usas handlers de React, razona con el árbol de React. Comprobado con React 19.3 sobre linkedom.",
  },
  {
    id: "portal-ruta-modelo",
    kind: "predecir",
    concepts: ["react.portals"],
    difficulty: "base",
    prompt:
      "Modelo (no es React, solo la idea): cada nodo conoce a su padre en el árbol de React y su padre en el DOM; el contenido de un portal tiene un padre DOM distinto. ¿Qué imprime?",
    code: code("js", `
const nodos = {
  body:    { react: null,      dom: null },
  app:     { react: null,      dom: "body" },
  tarjeta: { react: "app",     dom: "app" },
  modal:   { react: "tarjeta", dom: "body" }, // createPortal(…, document.body)
  boton:   { react: "modal",   dom: "modal" },
};

function ruta(id, arbol) {
  const pasos = [];
  for (let actual = id; actual; actual = nodos[actual][arbol]) pasos.push(actual);
  return pasos.join(" > ");
}

console.log("React: " + ruta("boton", "react"));
console.log("DOM: " + ruta("boton", "dom"));
`),
    options: opts(
      "React: boton > modal > tarjeta > app\nDOM: boton > modal > tarjeta > app > body",
      "React: boton > modal > tarjeta > app\nDOM: boton > modal > body",
      "React: boton > modal > body\nDOM: boton > modal > tarjeta > app",
      "React: boton > modal > body\nDOM: boton > modal > body",
    ),
    correct: "b",
    explanation:
      "Hay dos caminos hacia arriba. Por el árbol de React, el botón sube por el modal hasta la tarjeta y la app (ahí se propagan los eventos de React y se lee el contexto). Por el DOM, el contenido del portal cuelga de `body`, así que su camino pasa por `modal` y termina en `body`, sin tocar la tarjeta ni la app. El resultado de un portal: mismo padre lógico, otro padre físico.",
  },
];
