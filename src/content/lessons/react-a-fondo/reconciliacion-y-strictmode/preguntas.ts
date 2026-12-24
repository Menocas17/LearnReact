import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rec-misma-posicion",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "base",
    prompt:
      "`Bandeja` renderiza `<Chat contacto={contacto} />` en el mismo sitio del árbol (sin `key`). `Chat` guarda un borrador en `useState`. El usuario escribe un borrador a Ana y el padre pasa a renderizar el mismo `Chat` con `contacto` = Luis. ¿Qué pasa con el borrador?",
    options: opts(
      "Se borra: al cambiar las props, React crea el componente de nuevo",
      "Se borra: React compara el contacto nuevo con el anterior y, como no son iguales, descarta el estado",
      "Se conserva: es el mismo tipo en la misma posición, así que es la misma instancia y solo recibe props nuevas",
      "Depende de si `Chat` tiene un `useEffect` que lea `contacto`",
    ),
    correct: "c",
    explanation:
      "React asocia el estado a la posición del componente en el árbol de render, y lo conserva mientras en esa posición se siga renderizando el mismo tipo de componente. Cambiar las props no reinicia nada. Por eso el borrador de Ana aparece en el chat de Luis. Lo comprobamos ejecutando React: con `contacto` pasando de Ana a Luis, el estado seguía intacto. Para que sea otra conversación hay que cambiar su identidad (con `key`).",
  },
  {
    id: "rec-tipo-distinto",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "base",
    prompt:
      "Un `<Counter />` con estado (3 clics) está dentro de un `<div>`. Tras una actualización del padre, ese mismo `<Counter />` pasa a estar dentro de un `<section>` (en el mismo sitio, con las mismas props). ¿Qué cuenta muestra?",
    options: opts(
      "0: un elemento de otro tipo en esa posición descarta todo el subárbol, incluido el estado de `Counter`",
      "3: `Counter` sigue siendo el mismo componente, así que conserva su estado",
      "3: React solo cambia el nombre de la etiqueta del DOM y reutiliza todo lo demás",
      "0, pero solo si `Counter` tiene una `key`",
    ),
    correct: "a",
    explanation:
      "Cuando en una posición se renderiza algo de otro tipo, React descarta lo que había y todo su subárbol. Cambiar `div` por `section` sobre `Counter` reinicia el estado de `Counter`, aunque `Counter` en sí no haya cambiado. Lo comprobamos ejecutando React: el contador vuelve a 0.",
  },
  {
    id: "rec-predecir-identidad",
    kind: "predecir",
    concepts: ["react.reconciliacion"],
    difficulty: "trampa",
    prompt:
      "Este código es un modelo mínimo (no es React) de cómo se decide si un hijo conserva su estado: su identidad es su `key` si la tiene y, si no, su posición, junto con su tipo. ¿Qué imprime?",
    code: code("js", `
function identidad(hijo, indice) {
  return (hijo.key ?? indice) + ":" + hijo.tipo;
}

let anterior = new Set();
function renderizar(hijos) {
  const actual = hijos.map(identidad);
  console.log(actual.map((id) => (anterior.has(id) ? "conserva" : "nuevo")).join(" "));
  anterior = new Set(actual);
}

renderizar([{ tipo: "Contador" }, { tipo: "Contador" }]);
renderizar([{ tipo: "p" }, { tipo: "Contador" }]);
renderizar([{ tipo: "Contador", key: "a" }, { tipo: "Contador" }]);
`),
    options: opts(
      "nuevo nuevo\nnuevo conserva\nconserva conserva",
      "nuevo nuevo\nnuevo conserva\nnuevo conserva",
      "nuevo nuevo\nconserva conserva\nconserva conserva",
      "nuevo nuevo\nnuevo nuevo\nnuevo nuevo",
    ),
    correct: "b",
    explanation:
      "En la primera pasada todo es nuevo. En la segunda, la posición 0 pasa de `Contador` a `p` (otro tipo: nuevo) y la posición 1 sigue siendo `Contador` (se conserva). En la tercera, el primer hijo estrena una key (`a:Contador` no existía: nuevo) y el segundo sigue en la posición 1 con el mismo tipo (se conserva). React real funciona así de forma más sofisticada, pero estas son las tres reglas que importan: posición, tipo y key.",
  },
  {
    id: "rec-false-ocupa-hueco",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "trampa",
    prompt:
      "Un `<Contador />` con estado va justo después de `{hayAviso && <Aviso />}` dentro de un `<div>`. El usuario suma 5 y `hayAviso` pasa de `false` a `true`. ¿Qué pasa con el contador?",
    code: code("tsx", `
<div>
  {hayAviso && <Aviso />}
  <Contador />
</div>
`),
    options: opts(
      "Se reinicia: su posición pasa de 0 a 1 porque aparece un hermano delante",
      "Se reinicia: el hermano de delante cambia de `false` a un elemento y React vuelve a montar todo lo que sigue",
      "Se conserva solo si `Contador` tiene una `key`",
      "Se conserva: `false` también ocupa su hueco en los hijos, así que `Contador` estaba y sigue en la posición 1",
    ),
    correct: "d",
    explanation:
      "Los valores `false`, `null` y `undefined` no pintan nada, pero siguen ocupando su sitio en la lista de hijos. `{hayAviso && <Aviso />}` es siempre el hijo 0 y `<Contador />` es siempre el hijo 1, haya aviso o no, así que Contador conserva su estado. Lo comprobamos ejecutando React: el contador mantiene el 1 tras mostrar el aviso. Un `if` que devuelva JSX distinto en ramas con estructura diferente sí cambia posiciones.",
  },
  {
    id: "rec-key-reset",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "base",
    prompt:
      "`<Formulario key={usuario.id} usuario={usuario} />` pasa de renderizarse con el usuario 1 al usuario 2. ¿Qué hace React?",
    options: opts(
      "Reutiliza la misma instancia y los mismos nodos del DOM, y solo actualiza las props",
      "Desmonta la instancia anterior (se ejecuta la limpieza de sus efectos y se descarta su estado) y monta otra nueva con estado inicial, con nodos del DOM nuevos",
      "Conserva el estado, pero vuelve a ejecutar sus efectos",
      "Reinicia el estado, pero reutiliza los nodos del DOM del formulario anterior",
    ),
    correct: "b",
    explanation:
      "Cambiar la `key` cambia la identidad del componente: para React es otro, no el mismo con otras props. Desmonta el anterior (estado descartado, limpieza de efectos) y monta uno nuevo desde cero, incluido su DOM. Es la forma recomendada de «reiniciar» un componente al cambiar el registro que muestra, en lugar de sincronizar estado con efectos. Lo comprobamos ejecutando React: el nodo del DOM era otro y la limpieza del efecto se ejecutó.",
  },
  {
    id: "rec-key-indice-reordenar",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "trampa",
    prompt:
      "Una lista de filas `['A', 'B', 'C']` usa `key={indice}`. Cada fila guarda en su estado si está abierta. El usuario abre la fila A y a continuación se invierte el orden de los datos (`['C', 'B', 'A']`). ¿Qué fila aparece abierta?",
    options: opts(
      "La primera, que ahora es C: con índices como key, el estado se queda en la posición, no en los datos",
      "La última, que ahora es A: React sigue al dato que se movió",
      "Ninguna: al reordenar, React vuelve a montar todas las filas",
      "Las tres: el estado se comparte entre los hijos del mismo padre",
    ),
    correct: "a",
    explanation:
      "Con `key={indice}`, el elemento con key 0 sigue siendo «el mismo» aunque ahora le lleguen los datos de C: React solo ve props nuevas, así que el estado `abierta` se queda en la posición 0. Con `key={dato.id}` el estado y el nodo seguirían a A. Lo comprobamos ejecutando React con ambas variantes. El índice solo es seguro en listas estáticas que nunca se reordenan ni cambian por delante.",
  },
  {
    id: "rec-componente-anidado",
    kind: "opcion",
    concepts: ["react.reconciliacion"],
    difficulty: "trampa",
    prompt:
      "El usuario pulsa dos veces el botón de `Contador` (muestra 2) y luego pulsa «Pestaña», que cambia el estado de `Panel`. ¿Qué muestra `Contador` después?",
    code: code("tsx", `
function Panel() {
  const [pestana, setPestana] = useState("a");

  function Contador() {
    const [n, setN] = useState(0);
    return <button onClick={() => setN(n + 1)}>{n}</button>;
  }

  return (
    <div>
      <button onClick={() => setPestana(pestana === "a" ? "b" : "a")}>Pestaña {pestana}</button>
      <Contador />
    </div>
  );
}
`),
    options: opts(
      "2: está en la misma posición y se llama igual",
      "2, a no ser que `Contador` se envuelva en `React.memo`",
      "0: `Contador` es una función nueva en cada render de `Panel`, y para React es un tipo de componente distinto cada vez",
      "0, pero solo en desarrollo por StrictMode",
    ),
    correct: "c",
    explanation:
      "El tipo de un componente es la propia función. Si la declaras dentro de otro componente, cada render de `Panel` crea una función nueva: para React, en esa posición hay un tipo distinto, así que descarta el `Contador` anterior (y su estado) y monta otro. Pasa también sin StrictMode; lo comprobamos ejecutando React. La regla de la documentación: declara siempre los componentes en el nivel superior del módulo.",
  },
  {
    id: "strict-doble-montaje",
    kind: "opcion",
    concepts: ["react.strictmode"],
    difficulty: "trampa",
    prompt:
      "Este componente se monta por primera vez dentro de `<StrictMode>` en desarrollo. ¿Cuántas veces aparece cada mensaje en la consola?",
    code: code("tsx", `
function Contador() {
  console.log("render");
  const [n, setN] = useState(() => {
    console.log("init");
    return 0;
  });
  useEffect(() => {
    console.log("setup");
    return () => console.log("cleanup");
  }, []);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`),
    options: opts(
      "render: 1, init: 1, setup: 1, cleanup: 0",
      "render: 2, init: 1, setup: 1, cleanup: 0",
      "render: 2, init: 2, setup: 1, cleanup: 0",
      "render: 2, init: 2, setup: 2, cleanup: 1",
    ),
    correct: "d",
    explanation:
      "StrictMode en desarrollo llama dos veces a las funciones que deberían ser puras (el cuerpo del componente y la función inicializadora de `useState`) y añade un ciclo extra de efecto al montar: setup, cleanup y setup otra vez. Lo comprobamos ejecutando React 19: render 2, init 2, setup 2, cleanup 1. En producción no ocurre nada de esto. En las actualizaciones posteriores se duplica el render, pero no se repiten los efectos.",
  },
  {
    id: "strict-predecir-fuga",
    kind: "predecir",
    concepts: ["react.strictmode"],
    difficulty: "base",
    prompt:
      "Este código es un modelo (no es React) del ciclo extra que StrictMode añade a los efectos en desarrollo: setup, cleanup y setup. ¿Qué imprime?",
    code: code("js", `
const oyentes = new Set();

function montarEnDesarrollo(efecto) {
  const limpieza = efecto();
  if (limpieza) limpieza();
  efecto();
}

function conFuga() {
  const oyente = () => {};
  oyentes.add(oyente);
}

function conLimpieza() {
  const oyente = () => {};
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

montarEnDesarrollo(conFuga);
console.log("con fuga:", oyentes.size);
oyentes.clear();

montarEnDesarrollo(conLimpieza);
console.log("con limpieza:", oyentes.size);
`),
    options: opts(
      "con fuga: 2\ncon limpieza: 1",
      "con fuga: 1\ncon limpieza: 1",
      "con fuga: 2\ncon limpieza: 2",
      "con fuga: 1\ncon limpieza: 0",
    ),
    correct: "a",
    explanation:
      "Sin limpieza, el primer setup deja su oyente registrado y el segundo añade otro: dos. Con limpieza, el cleanup retira el primero antes del segundo setup y queda uno, como en producción. Así StrictMode convierte una fuga que en producción sería silenciosa en algo visible (un contador que sale 2 en lugar de 1).",
  },
  {
    id: "strict-guard-con-ref",
    kind: "opcion",
    concepts: ["react.strictmode"],
    difficulty: "trampa",
    prompt:
      "Para quitar la «doble conexión» en desarrollo, alguien protege el efecto con un `useRef`. Con `<StrictMode>` en desarrollo, ¿cuál es el resultado al montar?",
    code: code("tsx", `
function Sala({ sala }) {
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    const conexion = conectar(sala);
    return () => conexion.cerrar();
  }, [sala]);

  return <p>{sala}</p>;
}
`),
    options: opts(
      "Se conecta una vez y el bug queda resuelto",
      "Se conecta dos veces igualmente: el `useRef` se reinicia en el ciclo extra",
      "Se conecta, el ciclo extra cierra la conexión y no vuelve a conectar: el componente queda montado y desconectado",
      "React lanza un error por leer una ref dentro de un efecto",
    ),
    correct: "c",
    explanation:
      "El ciclo extra de StrictMode ejecuta el cleanup y vuelve a llamar al efecto, pero conserva las refs y el estado. El guard impide el segundo setup y la conexión que cerró el cleanup no se reabre: queda un componente montado sin conexión. Lo comprobamos ejecutando React. La documentación avisa de que esto no arregla nada: la pregunta correcta no es «cómo ejecuto el efecto una vez», sino «cómo hago que mi efecto funcione tras volver a montarse».",
  },
  {
    id: "strict-render-impuro",
    kind: "opcion",
    concepts: ["react.strictmode"],
    difficulty: "base",
    prompt:
      "`ResumenPedido` recibe `lineas` (2 elementos) y añade el envío con `lineas.push(...)` en el cuerpo del componente. Bajo `<StrictMode>` en desarrollo aparecen dos líneas de «Envío». ¿Cuál es el diagnóstico correcto?",
    code: code("tsx", `
function ResumenPedido({ lineas }) {
  lineas.push({ concepto: "Envío", importe: 5 });
  return (
    <ul>
      {lineas.map((l, i) => <li key={i}>{l.concepto}</li>)}
    </ul>
  );
}
`),
    options: opts(
      "StrictMode tiene un bug y hay que quitarlo: en producción solo se ve un envío",
      "El render muta su prop, y eso es un fallo de pureza que existe con o sin StrictMode; el doble render solo lo hace visible",
      "El render es correcto, pero `lineas` tendría que ser estado de React para poder modificarlo",
      "Se arregla envolviendo el `push` en un `useEffect`",
    ),
    correct: "b",
    explanation:
      "React puede llamar a tu componente más de una vez, por eso el render debe ser puro: mismo resultado para las mismas entradas y sin cambiar nada de lo que existía antes. `push` sobre una prop cambia los datos del padre en cada llamada. StrictMode llama dos veces al render en desarrollo precisamente para que ese fallo salte a la vista (comprobado: aparecen dos envíos). La solución es construir un array nuevo (`[...lineas, envio]`) y no tocar la prop.",
  },
];
