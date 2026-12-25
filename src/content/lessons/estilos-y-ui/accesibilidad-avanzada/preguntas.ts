import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "a11yav-foco-desmontado",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "base",
    prompt:
      "Una persona navega con el teclado: pone el foco en «Ver detalle» y pulsa Enter. El componente cambia de pantalla y el botón desaparece (se desmonta). Nadie llama a `focus()`. ¿Qué elemento tiene el foco justo después?",
    code: code("tsx", `
function App() {
  const [pagina, setPagina] = useState<"lista" | "detalle">("lista");
  return pagina === "lista" ? (
    <section>
      <h1>Lista</h1>
      <button onClick={() => setPagina("detalle")}>Ver detalle</button>
    </section>
  ) : (
    <section>
      <h1>Detalle</h1>
    </section>
  );
}
`),
    options: opts(
      "El `<h1>` «Detalle»: React mueve el foco al primer encabezado de la nueva pantalla",
      "Ninguno: `document.activeElement` pasa a ser `<body>`, porque el elemento enfocado ya no existe",
      "El botón sigue enfocado hasta que la persona pulse Tab",
      "El primer elemento enfocable de la página, que el navegador elige solo",
    ),
    correct: "b",
    explanation:
      "El foco es una propiedad del documento, no de React: cuando el elemento que lo tiene sale del DOM, el navegador lo suelta y `document.activeElement` vuelve a ser `<body>`. React no mueve el foco por ti al cambiar de pantalla, y el navegador tampoco lo lleva al nuevo contenido. Comprobado en Chrome con React 19.3: sin ninguna llamada a `focus()`, `document.activeElement` era `BODY` tras pulsar Enter. Para una persona que usa teclado o lector de pantalla, eso significa que la pantalla cambió sin que nada se lo indique: hay que decidir dónde queda el foco (por ejemplo, el encabezado de la nueva vista).",
  },
  {
    id: "a11yav-orden-tab",
    kind: "predecir",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Esta función modela el orden en que la tecla Tab recorre los elementos de una página (lista en orden del DOM). ¿Qué imprime?",
    code: code("js", `
const elementos = [
  { id: "buscar", tabindex: 0 },
  { id: "ayuda", tabindex: 2 },
  { id: "menu", tabindex: -1 },
  { id: "perfil", tabindex: 1 },
  { id: "logo", tabindex: 0 },
];

function ordenTab(lista) {
  const positivos = lista
    .filter((e) => e.tabindex > 0)
    .sort((a, b) => a.tabindex - b.tabindex);
  const naturales = lista.filter((e) => e.tabindex === 0);
  return [...positivos, ...naturales].map((e) => e.id);
}

console.log(ordenTab(elementos).join(" > "));
`),
    options: opts(
      "buscar > ayuda > perfil > logo",
      "buscar > ayuda > menu > perfil > logo",
      "perfil > ayuda > buscar > logo",
      "perfil > ayuda > buscar > menu > logo",
    ),
    correct: "c",
    explanation:
      "Los `tabindex` positivos se recorren primero, de menor a mayor valor, y después los de `0` en el orden del DOM; el `-1` queda fuera de la secuencia (se puede enfocar con `focus()` pero no con Tab). La función reproduce ese orden, que se comprobó en Chrome con botones de `tabindex` 3, 1, 2 y 0 y uno de -1: el recorrido fue 1, 2, 3 y luego los de 0. Por eso un `tabindex` mayor que 0 casi siempre es un error: rompe el orden natural y cada nuevo elemento obliga a renumerar. React lo desaconseja en su documentación (usa solo `0` y `-1`).",
  },
  {
    id: "a11yav-div-boton",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Un compañero «arregló» el botón de eliminar para el teclado así. Una persona llega con Tab hasta ahí. ¿Qué puede hacer?",
    code: code("html", `
<div role="button" tabindex="0" onclick="eliminar()">Eliminar</div>
`),
    options: opts(
      "Enfocarlo con Tab y hacer clic con el ratón, pero Enter y la barra espaciadora no ejecutan `eliminar()`",
      "Enfocarlo y activarlo con Enter, pero no con la barra espaciadora",
      "Enfocarlo y activarlo con Enter y con la barra espaciadora: `role=\"button\"` añade ese comportamiento",
      "Nada: sin `<button>`, un elemento con `tabindex` no entra en la secuencia del Tab",
    ),
    correct: "a",
    explanation:
      "`tabindex=\"0\"` mete el `div` en la secuencia del Tab y `role=\"button\"` cambia lo que anuncia el lector de pantalla, pero ninguno de los dos añade comportamiento: el `div` no convierte Enter ni la barra espaciadora en un clic. Comprobado en Chrome: con el foco en ese `div`, ni Enter ni Espacio llamaron a `onclick`; en un `<button>` real, las dos teclas sí. Es la primera regla de ARIA en acción: si hay un elemento nativo con la semántica y el comportamiento que necesitas, úsalo, porque «ARIA cambia la etiqueta, no el edificio».",
  },
  {
    id: "a11yav-nombre-accesible",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "¿Cuál es el nombre accesible del botón (el que anuncia un lector de pantalla)?",
    code: code("html", `
<span id="titulo">Eliminar proyecto</span>

<button aria-labelledby="titulo" aria-label="Cerrar">X</button>
`),
    options: opts(
      "«X», el contenido del botón",
      "«Cerrar», porque `aria-label` es más específico",
      "«Cerrar X», se concatenan",
      "«Eliminar proyecto»: `aria-labelledby` tiene prioridad sobre `aria-label` y sobre el contenido",
    ),
    correct: "d",
    explanation:
      "El cálculo del nombre accesible da prioridad a `aria-labelledby` (el nombre sale del texto de los elementos a los que apunta), luego a `aria-label` y después al contenido del elemento; `title` queda como último recurso. Comprobado en Chrome con un snapshot del árbol de accesibilidad (`ariaSnapshot`): el botón aparece como `button \"Eliminar proyecto\"`. Con solo `aria-label=\"Cerrar\"` el nombre es «Cerrar» y sin atributos, «X». Un `aria-label=\"\"` vacío se ignora y se usa el contenido.",
  },
  {
    id: "a11yav-roving",
    kind: "predecir",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Esta función gestiona las flechas de un grupo de 4 pestañas con roving tabindex (empieza con la primera activa). ¿Qué imprime?",
    code: code("js", `
function mover(tecla, i, total) {
  if (tecla === "ArrowRight") return (i + 1) % total;
  if (tecla === "ArrowLeft") return (i - 1 + total) % total;
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  return i;
}

let i = 0;
const pasos = [];
for (const tecla of ["ArrowLeft", "ArrowLeft", "End", "ArrowRight", "Tab", "ArrowRight"]) {
  i = mover(tecla, i, 4);
  pasos.push(i);
}
console.log(pasos.join(","));
`),
    options: opts(
      "3,2,3,0,1,2",
      "3,2,3,0,0,1",
      "-1,-2,3,0,0,1",
      "0,0,3,0,0,1",
    ),
    correct: "b",
    explanation:
      "Desde la pestaña 0, ArrowLeft da la vuelta a la 3 y otra vez ArrowLeft a la 2; End va a la última (3) y ArrowRight vuelve a la 0. Tab no lo gestiona el grupo y el índice no cambia (0), y la última ArrowRight pasa a 1. La secuencia es 3,2,3,0,0,1. La suma de `total` antes del resto es necesaria: en JavaScript `-1 % 4` vale `-1`, no 3. En el patrón de pestañas de la guía APG, además, Tab no recorre las pestañas: entra en el grupo por la activa (`tabindex=\"0\"`, las demás `-1`) y sale del grupo con la siguiente pulsación.",
  },
  {
    id: "a11yav-axe-div-onclick",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Tu CI ejecuta axe-core sobre la página del ticket y no reporta ninguna violación. La página contiene este «botón». ¿Qué conclusión es correcta?",
    code: code("html", `
<div class="boton-rojo" onclick="eliminar()">Eliminar proyecto</div>
`),
    options: opts(
      "axe lo habría marcado como violación `button-name`: si no sale, el elemento es correcto",
      "El elemento es accesible: tiene texto visible y responde al clic",
      "No es accesible, pero axe no lo detecta: no puede saber que ese `div` pretende ser un botón, porque un manejador de eventos no aparece en el DOM que analiza",
      "axe solo analiza elementos `<button>` y `<a>`; los `div` los ignora siempre, incluso con `role`",
    ),
    correct: "c",
    explanation:
      "Un `div` con `onclick` no se puede enfocar con Tab ni activar con el teclado, y para un lector de pantalla es solo texto. axe-core 4.14.1 no lo marcó (en jsdom y en Chrome real: sin violaciones), porque trabaja con el DOM y los atributos ARIA: un manejador de clic no es visible ahí, y la regla `button-name` solo se aplica a botones. La última opción es falsa: axe sí analiza otros elementos (marca `aria-roles`, `aria-hidden-focus`, `label`, `image-alt`…). Que axe no encuentre nada nunca prueba que algo sea accesible; solo que no se encontraron los problemas que sabe buscar.",
  },
  {
    id: "a11yav-axe-jsdom-contraste",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Escribes una prueba con Vitest y jsdom que renderiza este párrafo y ejecuta `axe.run(contenedor)`. ¿Qué devuelve axe-core 4.14.1 para la regla `color-contrast`?",
    code: code("html", `
<p style="color: #ccc; background: #fff">Texto gris claro</p>
`),
    options: opts(
      "Ninguna violación: el contraste no se pudo evaluar y la regla aparece como incompleta (`incomplete`, necesita revisión), no como violación",
      "Una violación `color-contrast`: #ccc sobre #fff no cumple el contraste mínimo",
      "Un fallo con una excepción: axe no se puede ejecutar en jsdom",
      "La regla se marca como `inapplicable`, porque en jsdom no hay estilos",
    ),
    correct: "a",
    explanation:
      "En jsdom no hay motor de maquetación ni de pintado, y el README de axe-core avisa de que `color-contrast` no funciona con jsdom. Resultado medido con axe-core 4.14.1: `violations` vacío y `color-contrast` en `incomplete`. En Chrome real, el mismo HTML sí produce la violación `color-contrast`. Por eso, en pruebas con jsdom, el contraste se desactiva o se revisa aparte, y las comprobaciones de color, foco visible o `aria-hidden-focus` se hacen en un navegador real (por ejemplo, en las pruebas E2E).",
  },
  {
    id: "a11yav-aria-hidden-focus",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "base",
    prompt:
      "Para ocultar un panel lateral cerrado, un componente le pone `aria-hidden=\"true\"` pero sigue en el DOM con sus controles. ¿Cuál es el problema que axe detecta (en un navegador real) como `aria-hidden-focus`?",
    code: code("html", `
<aside aria-hidden="true">
  <button>Configuración</button>
  <a href="/ayuda">Ayuda</a>
</aside>
`),
    options: opts(
      "Los lectores de pantalla leen el panel dos veces",
      "`aria-hidden` solo se permite en `<div>` y `<span>`",
      "Los elementos con `aria-hidden` no pueden tener hijos",
      "Quien navega con teclado puede enfocar el botón y el enlace, pero el lector de pantalla no los anuncia: el foco entra en algo «invisible» para la tecnología asistiva",
    ),
    correct: "d",
    explanation:
      "`aria-hidden=\"true\"` quita el elemento y sus descendientes del árbol de accesibilidad, pero no los quita de la secuencia del Tab. El foco entra entonces en un control que el lector de pantalla no puede anunciar. En la práctica: o se oculta de verdad (con `hidden`, `display: none` o el atributo `inert`, que también los saca del Tab) o los enfocables llevan `tabindex=\"-1\"` o `disabled`. Medido con axe-core 4.14.1: Chrome real da la violación `aria-hidden-focus`; en jsdom la deja en `incomplete`. Con `tabindex=\"-1\"` o `disabled` en los controles no hay violación.",
  },
  {
    id: "a11yav-dialog-nativo",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "trampa",
    prompt:
      "Abres un `<dialog>` con `dialog.showModal()` (sin librerías). ¿Qué te da el navegador y qué sigues teniendo que hacer tú?",
    options: opts(
      "Todo, incluidos el nombre accesible, un botón de cierre y la elección del mejor foco inicial",
      "Solo pinta el recuadro: el bloqueo del resto de la página, el Escape y el movimiento del foco son cosa tuya",
      "Hace inerte el resto de la página, cierra con Escape, mueve el foco dentro y, al cerrar, lo devuelve a quien lo abrió; tú das el nombre y el botón de cierre",
      "Cierra con Escape, pero no bloquea el resto de la página: hay que añadir `inert` a mano al resto",
    ),
    correct: "c",
    explanation:
      "Según MDN, un diálogo modal bloquea la interacción con el resto de la página y se cierra con Escape (tras un evento `cancel`); al abrir, el foco va al primer elemento enfocable o al que lleve `autofocus`. Comprobado en Chrome: con `autofocus` el foco cayó en ese botón y sin él, en el primero; Escape cerró el diálogo y el foco volvió al botón que lo abrió. Lo que sigue siendo tuyo: dar un nombre al diálogo (`aria-labelledby` al título), ofrecer un botón de cierre y elegir bien el foco inicial. Cuidado: axe-core 4.14.1 marcó un `<div role=\"dialog\">` sin nombre pero no un `<dialog>` nativo sin nombre, así que no esperes que lo detecte por ti.",
  },
  {
    id: "a11yav-flushsync-foco",
    kind: "opcion",
    concepts: ["a11y.avanzada", "react.useref"],
    difficulty: "trampa",
    prompt:
      "Al pulsar «Editar» quieres que el campo, que solo existe cuando `editando` es `true`, reciba el foco. ¿Qué pasa con este manejador?",
    code: code("tsx", `
function Titulo() {
  const [editando, setEditando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  function empezar() {
    setEditando(true);
    campo.current?.focus();
  }

  return (
    <>
      <button onClick={empezar}>Editar</button>
      {editando && <input ref={campo} aria-label="Título" />}
    </>
  );
}
`),
    options: opts(
      "El campo recibe el foco: `setEditando` actualiza el DOM antes de la siguiente línea",
      "No pasa nada: `campo.current` sigue siendo `null` cuando se ejecuta `focus()`, porque React aún no ha confirmado el cambio en el DOM; el foco queda en el botón",
      "Lanza `TypeError: Cannot read properties of null`: el operador `?.` no protege en este caso",
      "El campo recibe el foco después de dos renderizados, gracias al modo estricto",
    ),
    correct: "b",
    explanation:
      "Las actualizaciones de estado se encolan: `setEditando(true)` no toca el DOM de inmediato, así que en la línea siguiente el campo todavía no existe y `campo.current` es `null`; con `?.` no hay error, pero tampoco foco. Comprobado en Chrome con React 19.3: el foco se quedó en el botón. La doc oficial de React indica `flushSync` para forzar la actualización del DOM antes de seguir (`flushSync(() => setEditando(true)); campo.current.focus()`), que en la prueba sí dio el foco al campo; la alternativa es un efecto que reaccione a `editando` o el atributo `autoFocus`.",
  },
  {
    id: "a11yav-axe-limites",
    kind: "opcion",
    concepts: ["a11y.avanzada"],
    difficulty: "base",
    prompt:
      "Con axe-core 4.14.1 sobre HTML de ejemplo, ¿cuál de estos problemas NO produce ninguna violación?",
    options: opts(
      "`<img src=\"a.png\">` sin atributo `alt`",
      "`<button></button>` sin texto ni nombre",
      "`<input type=\"text\">` sin etiqueta asociada",
      "Un `<div role=\"dialog\" aria-label=\"Aviso\">` con nombre, pero sin gestión del foco ni Escape",
    ),
    correct: "d",
    explanation:
      "Las tres primeras sí dieron violación (`image-alt`, `button-name` y `label`, las tres de impacto crítico). El diálogo con nombre y rol correctos no dio ninguna: axe revisa atributos y estructura del DOM, no comprueba cómo se mueve el foco al abrir, cerrar o con Tab. Eso se prueba con el teclado (a mano o en E2E): abrir, comprobar dónde está el foco, recorrer con Tab, pulsar Escape y mirar adónde vuelve el foco.",
  },
];
