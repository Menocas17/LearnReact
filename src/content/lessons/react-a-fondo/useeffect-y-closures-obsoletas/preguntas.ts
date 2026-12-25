import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "efecto-despues-del-commit",
    kind: "opcion",
    concepts: ["react.useeffect"],
    difficulty: "base",
    prompt:
      "El estado `n` pasa de 1 a 2 y el componente se re-renderiza. ¿Qué texto lee el efecto con `document.querySelector(\"i\")` cuando se ejecuta?",
    code: code("tsx", `
function Contador({ n }) {
  useEffect(() => {
    console.log(document.querySelector("i").textContent);
  }, [n]);

  return <i>n={n}</i>;
}
`),
    options: opts(
      "n=1: el efecto corre antes de que React actualice el DOM",
      "n=2: los efectos se ejecutan después del commit, cuando el DOM ya refleja este render",
      "n=1 o n=2 según el navegador, porque el orden no está definido",
      "Ninguno: los efectos solo se ejecutan en el servidor",
    ),
    correct: "b",
    explanation:
      "Según la documentación, React ejecuta el efecto cuando el componente se confirma en el DOM (commit) y las dependencias han cambiado: el render ya se hizo y el DOM ya está actualizado. Lo comprobamos ejecutando React: el efecto leyó `n=1` y luego `n=2`. Además, los efectos solo se ejecutan en el cliente: no corren al renderizar en el servidor.",
  },
  {
    id: "efecto-predecir-ciclo",
    kind: "predecir",
    concepts: ["react.useeffect"],
    difficulty: "trampa",
    prompt:
      "Este código es un modelo simplificado (no es React) de cuándo se ejecuta cada efecto y su limpieza. ¿Qué imprime?",
    code: code("js", `
function crearEfecto() {
  let anteriores;
  let limpieza;
  return function ejecutar(efecto, nuevas) {
    const cambia =
      anteriores === undefined ||
      nuevas === undefined ||
      nuevas.length !== anteriores.length ||
      nuevas.some((d, i) => !Object.is(d, anteriores[i]));
    anteriores = nuevas;
    if (!cambia) return;
    if (limpieza) limpieza();
    limpieza = efecto();
  };
}

function efectoDe(sala) {
  console.log("conecta " + sala);
  return () => console.log("desconecta " + sala);
}

const ejecutar = crearEfecto();
ejecutar(() => efectoDe("a"), ["a"]);
ejecutar(() => efectoDe("a"), ["a"]);
ejecutar(() => efectoDe("b"), ["b"]);
ejecutar(() => efectoDe("b"), undefined);
`),
    options: opts(
      "conecta a\nconecta a\nconecta b\nconecta b",
      "conecta a\nconecta b\ndesconecta b\nconecta b",
      "conecta a\ndesconecta a\nconecta a\nconecta b\nconecta b",
      "conecta a\ndesconecta a\nconecta b\ndesconecta b\nconecta b",
    ),
    correct: "d",
    explanation:
      "La segunda llamada tiene las mismas dependencias (`Object.is` en cada posición) y se salta el efecto. La tercera cambia `a` por `b`: primero la limpieza del efecto anterior (la «vieja», con sala a) y luego el setup nuevo. La cuarta no pasa array, y un efecto sin array de dependencias se ejecuta tras cada commit: limpieza de b y setup de b. Lo comprobamos con un componente real de React con el mismo ciclo.",
  },
  {
    id: "efecto-dependencia-objeto-nuevo",
    kind: "opcion",
    concepts: ["react.useeffect"],
    difficulty: "trampa",
    prompt:
      "El componente se re-renderiza tres veces con la misma `sala` (\"a\"). ¿Cuántas veces se ejecuta `conectar` en total, contando el montaje?",
    code: code("tsx", `
function Chat({ sala }) {
  const opciones = { sala, tono: "agudo" };

  useEffect(() => {
    conectar(opciones);
  }, [opciones]);

  return <p>{sala}</p>;
}
`),
    options: opts(
      "Tres: el objeto `opciones` es nuevo en cada render y `Object.is` lo ve distinto, así que el efecto corre tras cada render",
      "Una: React compara por contenido y `sala` no cambió",
      "Una: las dependencias solo se miran en el montaje",
      "Ninguna: React rechaza un objeto como dependencia",
    ),
    correct: "a",
    explanation:
      "React compara cada dependencia con su valor anterior usando `Object.is`, es decir, por identidad, no por contenido. Un objeto o una función declarados en el cuerpo del componente son nuevos en cada render, así que el efecto se vuelve a ejecutar siempre. Lo comprobamos ejecutando React: tres renders, tres ejecuciones. La documentación recomienda crear el objeto dentro del efecto y depender solo de los valores primitivos (`sala`).",
  },
  {
    id: "efecto-ref-no-es-dependencia",
    kind: "opcion",
    concepts: ["react.useeffect"],
    difficulty: "trampa",
    prompt:
      "Un botón hace `ref.current++` (sin ningún `setState`). El efecto declara `[ref.current]` como dependencia. ¿Qué pasa al pulsar el botón?",
    code: code("tsx", `
const ref = useRef(0);

useEffect(() => {
  console.log("efecto", ref.current);
}, [ref.current]);

<button onClick={() => { ref.current++; }}>sumar</button>
`),
    options: opts(
      "El efecto se ejecuta de inmediato: React observa los cambios de la ref",
      "El efecto se ejecuta en el siguiente render aunque `ref.current` no haya cambiado",
      "No se ejecuta en ese momento: mutar una ref no provoca un render y las dependencias solo se comprueban al renderizar, por eso `ref.current` no es una dependencia fiable",
      "React lanza un error en tiempo de ejecución porque una ref no puede ser dependencia",
    ),
    correct: "c",
    explanation:
      "La documentación explica que `ref.current` es mutable a propósito y cambiarlo no provoca render, así que no es un valor reactivo y React no sabe que debe re-sincronizar el efecto. Lo comprobamos ejecutando React: tras pulsar dos veces no hubo ejecución alguna, y el efecto solo corrió cuando otro `setState` provocó un render y la dependencia ya valía 2. No hay error en ejecución: el problema es que el efecto se entera tarde y por casualidad.",
  },
  {
    id: "efecto-limpieza-respuesta-vieja",
    kind: "opcion",
    concepts: ["react.useeffect"],
    difficulty: "trampa",
    prompt:
      "El usuario elige el perfil A y enseguida el B. La respuesta de B llega primero y la de A después. ¿Qué perfil queda en pantalla?",
    code: code("tsx", `
function Perfil({ id }) {
  const [perfil, setPerfil] = useState(null);

  useEffect(() => {
    cargarPerfil(id).then(setPerfil);
  }, [id]);

  return <p>{perfil?.nombre}</p>;
}
`),
    options: opts(
      "El de B: React cancela solo las peticiones del efecto anterior",
      "El de B: el efecto de A ya se limpió y su `then` no puede ejecutarse",
      "El de A: la limpieza solo sirve para el desmontaje, no para cambios de dependencias",
      "El de A: nada impide que el `then` del efecto antiguo llame a `setPerfil`; hace falta una limpieza que marque esa petición como ignorada",
    ),
    correct: "d",
    explanation:
      "Cuando cambia `id`, React ejecuta la limpieza del efecto anterior, pero si no devuelves ninguna, esa promesa sigue viva y su `then` actualiza el estado cuando llega. Lo comprobamos ejecutando React: queda el dato de A. La solución que muestra la documentación es una variable local `ignore`, que la limpieza pone a `true`, y comprobarla antes de `setPerfil`. Con ella queda el de B.",
  },
  {
    id: "efecto-vs-evento",
    kind: "opcion",
    concepts: ["react.useeffect"],
    difficulty: "base",
    prompt:
      "Una pantalla tiene un botón «Comprar» que debe enviar el pedido al servidor (POST). ¿Dónde va esa llamada?",
    options: opts(
      "En un `useEffect` con `[]`, porque una petición es un efecto secundario",
      "En el manejador del clic: la compra la provoca una interacción concreta, no el hecho de mostrar el componente",
      "En un `useEffect` que dependa del carrito, para que se envíe cuando cambie",
      "En el cuerpo del componente, para que se envíe en cada render",
    ),
    correct: "b",
    explanation:
      "La documentación lo resume así: usa efectos para código que debe ejecutarse porque el componente se mostró, y manejadores de eventos para lo que ocurre por una interacción. Un POST de compra en un efecto se enviaría al visitar la pantalla (y dos veces en desarrollo por StrictMode), sin que nadie haya pulsado nada. Para sincronizar con sistemas externos (conexiones, suscripciones, el título del documento) sí se usan efectos.",
  },
  {
    id: "stale-predecir-foto",
    kind: "predecir",
    concepts: ["react.stale-closures"],
    difficulty: "trampa",
    prompt:
      "Este código modela (no es React) un estado `total` y dos callbacks creados en un mismo render: uno que usa el valor que tenía el render y otro que usa una función actualizadora. Los dos se llaman tres veces. ¿Qué imprime?",
    code: code("js", `
let total = 0;

function setTotal(valorOFuncion) {
  total = typeof valorOFuncion === "function" ? valorOFuncion(total) : valorOFuncion;
}

function renderizar() {
  const foto = total;
  return {
    conFoto: () => setTotal(foto + 1),
    conUpdater: () => setTotal((t) => t + 1),
  };
}

const render1 = renderizar();
for (let i = 0; i < 3; i++) render1.conFoto();
console.log("con foto:", total);

total = 0;
const render2 = renderizar();
for (let i = 0; i < 3; i++) render2.conUpdater();
console.log("con updater:", total);
`),
    options: opts(
      "con foto: 3\ncon updater: 3",
      "con foto: 0\ncon updater: 3",
      "con foto: 1\ncon updater: 3",
      "con foto: 1\ncon updater: 1",
    ),
    correct: "c",
    explanation:
      "`conFoto` guarda el valor de `total` del momento en que se creó (0) y cada llamada escribe `0 + 1`: se queda en 1 aunque la llamen tres veces. `conUpdater` no guarda nada: pide «el siguiente valor a partir del actual» y cada llamada lo recibe al día. En React, `setC(c + 1)` es el primero y `setC(c => c + 1)` el segundo.",
  },
  {
    id: "stale-intervalo-vacio",
    kind: "opcion",
    concepts: ["react.stale-closures"],
    difficulty: "base",
    prompt:
      "El intervalo dispara tres ticks seguidos. ¿Qué muestra el componente después?",
    code: code("tsx", `
function Contador() {
  const [c, setC] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setC(c + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return <p>c={c}</p>;
}
`),
    options: opts(
      "c=1: el callback se creó en el primer render, donde `c` valía 0, y cada tick escribe `0 + 1`",
      "c=3: `setC` siempre usa el valor actual",
      "c=2: el primer tick vale 1 y los siguientes suman sobre el valor mostrado",
      "c=0: React ignora los `setState` hechos desde un intervalo",
    ),
    correct: "a",
    explanation:
      "Con `[]`, el efecto solo se ejecuta tras el primer commit: el callback del intervalo es el del primer render y su `c` vale 0 para siempre. Cada tick llama a `setC(1)`; el primero cambia el estado y los demás no cambian nada. Lo comprobamos ejecutando React (también bajo StrictMode): `c=1`. Es una closure obsoleta: la función conserva los valores del render en que nació.",
  },
  {
    id: "stale-arreglo-updater",
    kind: "opcion",
    concepts: ["react.stale-closures"],
    difficulty: "trampa",
    prompt:
      "Para arreglar el contador anterior, ¿cuál de estas opciones lo deja contando correctamente con un único `setInterval` durante toda la vida del componente?",
    options: opts(
      "Poner `[c]` como dependencia (y mantener `setC(c + 1)`)",
      "Usar `setC((valorAnterior) => valorAnterior + 1)` y mantener `[]` como dependencias",
      "Quitar el array de dependencias del efecto",
      "Mantener el código y añadir `// eslint-disable-next-line react-hooks/exhaustive-deps`",
    ),
    correct: "b",
    explanation:
      "Con la función actualizadora, el efecto ya no lee `c`, así que `[]` es correcto y el intervalo vive siempre; es el arreglo que enseña la documentación de `useEffect`. Las otras opciones: `[c]` cuenta bien, pero recrea el intervalo en cada tick (lo medimos: 4 `setInterval` en 3 ticks); sin array también cuenta bien y recrea el intervalo en cada render; el comentario no cambia el código y deja el contador en 1. La documentación insiste en no silenciar el linter para esconder dependencias.",
  },
  {
    id: "stale-timeout-en-manejador",
    kind: "opcion",
    concepts: ["react.stale-closures"],
    difficulty: "trampa",
    prompt:
      "`n` vale 0. El usuario hace clic. Un momento después se ejecuta el callback del `setTimeout`. ¿Qué valor recibe `avisar` y qué ve el usuario en pantalla?",
    code: code("tsx", `
function Boton() {
  const [n, setN] = useState(0);

  return (
    <button
      onClick={() => {
        setN(n + 5);
        setTimeout(() => avisar(n), 3000);
      }}
    >
      n={n}
    </button>
  );
}
`),
    options: opts(
      "`avisar(5)`: el temporizador lee el estado más reciente de React",
      "`avisar(5)`: `setN` cambia la variable `n` en cuanto se llama",
      "`avisar(undefined)`: `n` deja de existir cuando se re-renderiza",
      "`avisar(0)`, aunque en pantalla se vea `n=5`: el callback capturó el `n` del render en el que se hizo clic",
    ),
    correct: "d",
    explanation:
      "Cada render es una fotografía: sus manejadores y callbacks ven el estado de ese render, que no cambia nunca, ni siquiera dentro de código asíncrono. `setN` no modifica la variable `n` que ya tienes; programa un render nuevo. Es el ejemplo de la documentación («State as a Snapshot»), y lo comprobamos ejecutando React: avisó con 0 y la pantalla mostraba `n=5`.",
  },
  {
    id: "stale-use-effect-event",
    kind: "opcion",
    concepts: ["react.stale-closures", "react.useeffect"],
    difficulty: "trampa",
    prompt:
      "El efecto conecta a `sala`, y al conectar muestra una notificación con el `tema` actual. Quieres que cambiar el `tema` NO reconecte, pero que la notificación use siempre el último tema. ¿Cuál es la solución que recomienda la documentación?",
    code: code("tsx", `
function Chat({ sala, tema }) {
  useEffect(() => {
    const conexion = crearConexion(sala);
    conexion.on("conectado", () => notificar("Conectado", tema));
    conexion.conectar();
    return () => conexion.desconectar();
  }, [sala]); // el linter se queja de \`tema\`
}
`),
    options: opts(
      "Añadir `tema` a las dependencias: `[sala, tema]`",
      "Mantener `[sala]` y silenciar el linter: `tema` se actualizará solo",
      "Extraer la notificación a un Effect Event con `useEffectEvent`, llamarlo desde dentro del efecto y no ponerlo en las dependencias",
      "Crear el Effect Event y pasárselo como prop a un componente hijo para que lo llame",
    ),
    correct: "c",
    explanation:
      "Un Effect Event es la parte «no reactiva» de un efecto: se comporta como un manejador de eventos y siempre ve los últimos valores de props y estado, sin volver a sincronizar el efecto. Reglas de la documentación: solo se llama dentro de efectos (u otros Effect Events), no se pasa a otros componentes o hooks y no va en las dependencias. Lo comprobamos ejecutando React 19.3: con `[sala, tema]` se reconecta al cambiar el tema; con `[sala]` y el linter silenciado la notificación mostraría el tema viejo; con `useEffectEvent` no reconecta y lee el último tema.",
  },
];
