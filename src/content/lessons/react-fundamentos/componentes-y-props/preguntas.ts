import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

const H = `function h(type, props, ...children) {
  const p = { ...props };
  if (children.length === 1) p.children = children[0];
  else if (children.length > 1) p.children = children;
  return { type, props: p };
}

function render(el) {
  if (el == null || el === false) return "";
  if (typeof el === "string") return el;
  if (Array.isArray(el)) return el.map(render).join("");
  if (typeof el.type === "function") return render(el.type(el.props));
  return "<" + el.type + ">" + render(el.props.children) + "</" + el.type + ">";
}
`;

export const preguntas: readonly Question[] = [
  {
    id: "cprops-valores-por-defecto",
    kind: "predecir",
    concepts: ["react.componentes-props"],
    difficulty: "trampa",
    prompt:
      "Un componente de React es una función que recibe el objeto de props. Aquí llamamos a la función directamente con distintos objetos. ¿Qué imprime?",
    code: code("js", `
function Avatar({ tam = 100 }) {
  return "tam=" + tam;
}

console.log(Avatar({}));
console.log(Avatar({ tam: undefined }));
console.log(Avatar({ tam: null }));
console.log(Avatar({ tam: 0 }));
`),
    options: opts(
      "tam=100\ntam=100\ntam=100\ntam=0",
      "tam=100\ntam=100\ntam=100\ntam=100",
      "tam=100\ntam=100\ntam=null\ntam=0",
      "tam=100\ntam=undefined\ntam=null\ntam=0",
    ),
    correct: "c",
    explanation:
      "El valor por defecto de la desestructuración solo se usa cuando la propiedad falta o vale `undefined`. `null` y `0` son valores y se respetan. React se comporta igual porque las props son un objeto normal (la documentación de React lo describe así: el valor por defecto no se usa si pasas `size={null}` o `size={0}`).",
  },
  {
    id: "cprops-props-impuras",
    kind: "predecir",
    concepts: ["react.componentes-props"],
    difficulty: "trampa",
    prompt:
      "Este componente modifica una prop. Lo llamamos dos veces con las mismas props, como podría hacer React (por ejemplo, en Strict Mode). ¿Qué imprime?",
    code: code("js", `
const pendientes = ["revisar PR"];

function Resumen({ items }) {
  items.push("(sin asignar)");
  return items.length + " tareas";
}

console.log(Resumen({ items: pendientes }));
console.log(Resumen({ items: pendientes }));
console.log(pendientes.length);
`),
    options: opts(
      "2 tareas\n3 tareas\n3",
      "2 tareas\n2 tareas\n1",
      "2 tareas\n2 tareas\n3",
      "1 tareas\n2 tareas\n3",
    ),
    correct: "a",
    explanation:
      "`items` es el mismo array del padre, y `push` lo modifica: la segunda llamada, con las mismas props, devuelve otro resultado y el array original ha crecido. Es lo que se ve en React con una prop mutada: React congela el objeto de props (no el array que cuelga de él), así que no lanza ningún error, pero el componente deja de ser una función de sus entradas. Con React 19.3 y `renderToStaticMarkup` las dos renderizaciones dan 2 y 3, y el array termina con 3 elementos.",
  },
  {
    id: "cprops-children-no-se-ejecuta",
    kind: "predecir",
    concepts: ["react.composicion"],
    difficulty: "trampa",
    prompt:
      "Versión de juguete del renderizado: `render` llama a las funciones de componente cuando las encuentra. ¿Qué imprime?",
    code: code("js", `
${H}
const log = [];

function Lista() {
  log.push("Lista");
  return h("ul", null);
}

function Panel({ abierto, children }) {
  log.push("Panel");
  return abierto ? h("div", null, children) : null;
}

function App({ abierto }) {
  log.push("App");
  return h(Panel, { abierto }, h(Lista));
}

render(h(App, { abierto: false }));
console.log(log.join(","));
log.length = 0;
render(h(App, { abierto: true }));
console.log(log.join(","));
`),
    options: opts(
      "App,Lista,Panel\nApp,Lista,Panel",
      "App,Panel\nApp,Panel",
      "App,Panel,Lista\nApp,Panel,Lista",
      "App,Panel\nApp,Panel,Lista",
    ),
    correct: "d",
    explanation:
      "`h(Lista)` solo crea el elemento (un objeto): es la descripción que `App` entrega a `Panel` como `children`. `Lista` se ejecuta únicamente si alguien la renderiza. Con `abierto: false`, `Panel` devuelve `null` y la lista nunca se llama; con `true`, `Panel` coloca `children` en su salida y entonces sí se ejecuta. En React ocurre lo mismo: los componentes dentro de `children` no se ejecutan hasta que el componente que los recibe los renderiza (comprobado con React 19.3 y los mismos componentes).",
  },
  {
    id: "cprops-minuscula",
    kind: "opcion",
    concepts: ["react.componentes-props"],
    difficulty: "trampa",
    prompt: "¿Qué HTML genera `<Pagina />` con React 19?",
    code: code("tsx", `
function tarjeta({ titulo }) {
  return <article><h3>{titulo}</h3></article>;
}

function Pagina() {
  return <tarjeta titulo="Plan Pro" />;
}
`),
    options: opts(
      "<article><h3>Plan Pro</h3></article>",
      "<tarjeta titulo=\"Plan Pro\"></tarjeta>",
      "Lanza un error: `tarjeta` no es un componente válido.",
      "Nada: el resultado es vacío.",
    ),
    correct: "b",
    explanation:
      "Una etiqueta que empieza en minúscula se compila a una cadena (`jsx(\"tarjeta\", …)`), no a una referencia a la función: React crea un elemento HTML desconocido llamado `tarjeta` y le pasa `titulo` como atributo. La función `tarjeta` no se llama. Para usar el componente, el nombre debe empezar por mayúscula (`Tarjeta`). Comprobado con `renderToStaticMarkup` en React 19.3.",
  },
  {
    id: "cprops-default-props",
    kind: "opcion",
    concepts: ["react.componentes-props"],
    difficulty: "base",
    prompt:
      "Código heredado de una versión antigua de React. Con React 19 y JSX moderno, ¿qué HTML genera `<Aviso />`?",
    code: code("tsx", `
function Aviso({ tipo }) {
  return <p className={tipo}>Guardado</p>;
}
Aviso.defaultProps = { tipo: "info" };
`),
    options: opts(
      "<p class=\"info\">Guardado</p>",
      "<p class=\"undefined\">Guardado</p>",
      "<p>Guardado</p>",
      "Lanza un error al encontrar `defaultProps`.",
    ),
    correct: "c",
    explanation:
      "React 19 elimina `defaultProps` de los componentes de función en favor de los parámetros por defecto de ES6 (`{ tipo = \"info\" }`), y se ignora. `tipo` vale `undefined` y React no escribe el atributo `class` cuando su valor es `undefined`; no lanza ningún error. Comprobado con el runtime de JSX de React 19.3.",
  },
  {
    id: "cprops-mutar-props",
    kind: "opcion",
    concepts: ["react.componentes-props"],
    difficulty: "trampa",
    prompt:
      "En desarrollo con React 19, ¿qué ocurre con cada una de estas dos líneas (probadas por separado) al renderizar `<Resumen titulo=\"Hola \" etiquetas={lista} />`?",
    code: code("tsx", `
function Resumen(props) {
  props.titulo = props.titulo.trim();      // línea A
  props.etiquetas.push("nuevo");           // línea B
  return <p>{props.titulo}</p>;
}
`),
    options: opts(
      "Las dos líneas funcionan: React no impide modificar las props.",
      "Las dos líneas lanzan un TypeError porque las props están congeladas.",
      "La línea A funciona y la B lanza un TypeError.",
      "La línea A lanza un TypeError; la B, por sí sola, no lanza nada, pero modifica el array del padre.",
    ),
    correct: "d",
    explanation:
      "En desarrollo React congela el elemento y su objeto `props` de forma superficial: asignar a `props.titulo` (en un módulo ES, que es estricto) lanza `TypeError: Cannot assign to read only property 'titulo'…`. El array `etiquetas` no está congelado (solo lo está la referencia), así que `push` funciona y modifica el array del padre, que es justo lo que rompe la pureza. Comprobado con React 19.3.",
  },
  {
    id: "cprops-children-valor",
    kind: "opcion",
    concepts: ["react.componentes-props"],
    difficulty: "base",
    prompt:
      "Dentro de `Panel`, ¿qué valor tiene `children` en cada uno de estos tres usos, respectivamente?",
    code: code("tsx", `
<Panel />
<Panel>Hola</Panel>
<Panel><b>a</b><i>b</i></Panel>
`),
    options: opts(
      "`undefined`, la cadena `\"Hola\"` y un array con los dos elementos.",
      "`null`, un array `[\"Hola\"]` y un array con los dos elementos.",
      "`undefined`, un array `[\"Hola\"]` y un solo elemento que contiene a los dos.",
      "La cadena vacía, la cadena `\"Hola\"` y un array con los dos elementos.",
    ),
    correct: "a",
    explanation:
      "Sin contenido la prop `children` no existe (se lee `undefined`); con un solo hijo, `children` es ese hijo (no un array de uno); con varios, es un array. Por eso hay que tratar `children` como \"cualquier nodo\" y no asumir que es un array. Comprobado con React 19.3.",
  },
  {
    id: "cprops-key-y-ref",
    kind: "opcion",
    concepts: ["react.componentes-props"],
    difficulty: "trampa",
    prompt:
      "En React 19, ¿qué recibe este componente de función como `props` cuando se usa como `<Fila key=\"a\" ref={miRef} id={1} />`?",
    code: code("tsx", `
function Fila(props) {
  // ¿qué hay en props.key y en props.ref?
  return <tr ref={props.ref}><td>{props.id}</td></tr>;
}
`),
    options: opts(
      "Ambas llegan en `props`: `props.key` es `\"a\"` y `props.ref` es `miRef`.",
      "`props.key` es `undefined` (y en desarrollo React avisa de que `key` no es una prop), pero `props.ref` sí es `miRef`.",
      "Ninguna llega: ambas son `undefined`, y el `ref` solo se puede recibir con `forwardRef`.",
      "`props.key` es `\"a\"`, pero `props.ref` es `undefined`.",
    ),
    correct: "b",
    explanation:
      "`key` es especial: no se pasa al componente, y leer `props.key` da `undefined` con un aviso en desarrollo. En cambio, desde React 19 `ref` es una prop normal de los componentes de función (el anuncio de React 19 dice que los componentes nuevos ya no necesitan `forwardRef`). Comprobado con React 19.3 montando el componente en un DOM simulado.",
  },
  {
    id: "cprops-componente-anidado",
    kind: "opcion",
    concepts: ["react.composicion"],
    difficulty: "trampa",
    prompt:
      "El usuario escribe `abc` en el input de una fila. Entonces el padre vuelve a renderizar `ListaTareas` con otro `titulo`. ¿Qué ocurre y por qué?",
    code: code("tsx", `
function ListaTareas({ titulo }) {
  function Fila() {
    return <input />;
  }

  return (
    <section>
      <h2>{titulo}</h2>
      <Fila />
    </section>
  );
}
`),
    options: opts(
      "El input conserva `abc`: React reconoce `Fila` por su nombre.",
      "Lanza un error: no se pueden declarar funciones dentro de un componente.",
      "El input se reemplaza por otro nuevo y queda vacío: cada ejecución de `ListaTareas` crea una función `Fila` distinta, y React ve otro tipo de componente en esa posición. Se arregla declarando `Fila` fuera.",
      "El input conserva `abc`, pero React avisa en la consola de que `Fila` se ha redefinido.",
    ),
    correct: "c",
    explanation:
      "React compara los tipos de componente por identidad. Como `Fila` es una función nueva en cada renderizado, en la misma posición hay un tipo distinto: se descarta el DOM anterior y se monta uno nuevo, de modo que el input es otro nodo y pierde lo escrito. Declarada en el nivel superior, `Fila` es siempre la misma función y el input es el mismo nodo, con `abc` dentro. La documentación de React lo resume: declara siempre los componentes en el nivel superior. Comprobado con React 19.3 y un DOM simulado: con `Fila` anidada el input es otro nodo y su valor queda vacío; con `Fila` fuera es el mismo nodo y conserva `abc`.",
  },
  {
    id: "cprops-slots-html",
    kind: "opcion",
    concepts: ["react.composicion", "react.componentes-props"],
    difficulty: "base",
    prompt: "¿Qué HTML se obtiene al renderizar `<Pantalla />`?",
    code: code("tsx", `
function Modal({ titulo, acciones, children }) {
  return (
    <div className="modal">
      <h2>{titulo}</h2>
      <div>{children}</div>
      <footer>{acciones}</footer>
    </div>
  );
}

function Pantalla() {
  return (
    <Modal titulo="Borrar" acciones={<button>Ok</button>}>
      <p>¿Seguro?</p>
    </Modal>
  );
}
`),
    options: opts(
      "<div class=\"modal\"><h2>Borrar</h2><div><p>¿Seguro?</p></div><footer><button>Ok</button></footer></div>",
      "<div class=\"modal\"><h2>Borrar</h2><div></div><footer></footer></div>",
      "<div class=\"modal\"><h2>Borrar</h2><div><p>¿Seguro?</p></div><footer>[object Object]</footer></div>",
      "Lanza un error: un elemento de React no se puede pasar como prop (`Objects are not valid as a React child`).",
    ),
    correct: "a",
    explanation:
      "Un elemento de React es un objeto, y como cualquier objeto se puede pasar por una prop; cuando el componente lo coloca en su JSX como hijo (`{acciones}`), es un nodo válido. El contenido escrito entre las etiquetas llega en `children`. El error \"Objects are not valid as a React child\" salta con objetos que no son elementos (como `{ nombre: \"Ana\" }`), y nada se pinta como `[object Object]`. Comprobado con `renderToStaticMarkup` en React 19.3.",
  },
  {
    id: "cprops-children-count",
    kind: "opcion",
    concepts: ["react.composicion"],
    difficulty: "trampa",
    prompt:
      "`Children.count(children)` cuenta los nodos de `children` que recibe el componente. ¿Qué número muestra este `<b>`?",
    code: code("tsx", `
import { Children } from "react";

function Mas() {
  return <><li>1</li><li>2</li><li>3</li></>;
}

function Lista({ children }) {
  return <ul>{children}<b>{Children.count(children)}</b></ul>;
}

// uso:
<Lista>
  <li>a</li>
  <Mas />
</Lista>
`),
    options: opts(
      "4 (la fila `a` y las tres de `Mas`)",
      "3",
      "5",
      "2",
    ),
    correct: "d",
    explanation:
      "`children` solo contiene lo que el padre escribió, no lo que esos elementos producirán al renderizarse: `<li>a</li>` y `<Mas />` son dos elementos, aunque `Mas` pinte tres filas. Desde `Lista` no se ven las entrañas de `Mas`. La documentación de `Children` avisa de que su uso es poco común y puede dar código frágil, y propone alternativas como componer explícitamente. Comprobado con React 19.3: el HTML resultante incluye `<b>2</b>`.",
  },
];
