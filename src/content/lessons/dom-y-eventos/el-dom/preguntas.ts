import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "dom-children-vs-childnodes",
    kind: "opcion",
    concepts: ["dom.arbol"],
    difficulty: "trampa",
    prompt: "Dado este HTML (con sus saltos de línea y sangría), ¿cuánto valen ul.children.length y ul.childNodes.length?",
    code: code("js", `
// <ul id="lista">
//   <li>A</li>
//   <li>B</li>
// </ul>
const ul = document.querySelector("#lista");
`),
    options: opts("2 y 2", "2 y 5", "5 y 5", "2 y 3"),
    correct: "b",
    explanation:
      "children solo cuenta elementos: los dos <li>. childNodes cuenta todos los nodos, y el parser conserva los saltos de línea y espacios entre etiquetas como nodos de texto: texto, li, texto, li, texto, es decir, 5.",
  },
  {
    id: "dom-nodelist-no-es-array",
    kind: "opcion",
    concepts: ["dom.arbol"],
    difficulty: "base",
    prompt: "¿Qué ocurre con esta línea?",
    code: code("js", `
const textos = document.querySelectorAll("li").map((li) => li.textContent);
`),
    options: opts(
      "Devuelve un array con el texto de cada li",
      "Lanza un TypeError: map no es una función de NodeList",
      "Devuelve una NodeList con los textos",
      "Devuelve undefined porque querySelectorAll es asíncrono",
    ),
    correct: "b",
    explanation:
      "querySelectorAll devuelve una NodeList, que tiene length, índices, forEach y es iterable, pero no tiene map, filter ni reduce. Hay que convertirla antes: [...document.querySelectorAll(\"li\")].map(...) o Array.from(...).",
  },
  {
    id: "dom-coleccion-viva-vs-foto",
    kind: "opcion",
    concepts: ["dom.arbol", "dom.manipulacion"],
    difficulty: "trampa",
    prompt: "Hay 3 elementos con clase \"item\". Después de añadir un cuarto, ¿cuánto valen vivos.length y foto.length?",
    code: code("js", `
const vivos = document.getElementsByClassName("item");
const foto = document.querySelectorAll(".item");
document.body.append(Object.assign(document.createElement("div"), { className: "item" }));
console.log(vivos.length, foto.length);
`),
    options: opts("3 3", "4 4", "4 3", "3 4"),
    correct: "c",
    explanation:
      "getElementsByClassName devuelve una HTMLCollection viva: se recalcula cada vez que se lee, así que ve el nuevo elemento (4). querySelectorAll devuelve una NodeList estática: es una foto del momento de la llamada y sigue teniendo 3.",
  },
  {
    id: "dom-mover-no-copia",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "base",
    prompt: "¿Cuántos hijos tiene cada lista al final?",
    code: code("js", `
const a = document.createElement("ul");
const b = document.createElement("ul");
const li = document.createElement("li");
a.append(li);
b.append(li);
console.log(a.children.length, b.children.length);
`),
    options: opts("1 1", "0 1", "1 0", "0 0"),
    correct: "b",
    explanation:
      "Un nodo solo puede tener un padre. Al colgar li de b se descuelga automáticamente de a, así que a se queda sin hijos y b tiene uno. Para tener el elemento en los dos sitios haría falta una copia con li.cloneNode(true).",
  },
  {
    id: "dom-textcontent-vs-innerhtml",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "base",
    prompt: "Un elemento p recibe la cadena <b>hola</b> de dos maneras. ¿Qué se ve en cada caso?",
    code: code("js", `
a.textContent = "<b>hola</b>";
b.innerHTML = "<b>hola</b>";
`),
    options: opts(
      "a muestra: hola en negrita; b muestra: hola en negrita",
      "a muestra el texto literal <b>hola</b>; b muestra: hola en negrita",
      "a muestra: hola en negrita; b muestra el texto literal <b>hola</b>",
      "Las dos muestran el texto literal <b>hola</b>",
    ),
    correct: "b",
    explanation:
      "textContent trata el valor como texto puro: los signos < y > se ven tal cual. innerHTML lo parsea como HTML y construye un elemento <b> de verdad.",
  },
  {
    id: "dom-innerhtml-xss",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "trampa",
    prompt: "Un comentario de un usuario se asigna con comentarioEl.innerHTML = texto. ¿Cuál de estos valores de texto ejecuta código del atacante?",
    options: opts(
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "alert(1)",
      "&lt;script&gt;alert(1)&lt;/script&gt;",
    ),
    correct: "b",
    explanation:
      "Los <script> insertados mediante innerHTML no se ejecutan (el navegador los inserta, pero no los ejecuta), pero un manejador de evento como onerror en un <img> sí: la imagen falla al cargar y se ejecuta el código. Por eso no basta con \"quitar los script\": hay que usar textContent con datos que no son tuyos.",
  },
  {
    id: "dom-jsx-escapa",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "base",
    prompt: "En React, ¿qué se ve con <p>{comentario.texto}</p> si el texto es <img src=x onerror=alert(1)>?",
    options: opts(
      "Se ejecuta el onerror, como con innerHTML",
      "El texto literal <img src=x onerror=alert(1)>, sin ejecutar nada",
      "Nada: React elimina las etiquetas",
      "Un error de React por contenido peligroso",
    ),
    correct: "b",
    explanation:
      "JSX escapa los valores que insertas entre llaves: los trata como texto, igual que textContent. El agujero equivalente a innerHTML es dangerouslySetInnerHTML, que sí interpreta el valor como HTML.",
  },
  {
    id: "dom-innerhtml-pierde-estado",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "trampa",
    prompt: "lista contiene un <textarea> con texto a medio escribir y un botón con un listener. ¿Qué pasa con lista.innerHTML += \"<li>nuevo</li>\"?",
    options: opts(
      "Solo se añade el li nuevo: lo demás se queda como estaba",
      "Se reconstruye todo el contenido: el textarea y el botón son nodos nuevos, sin el texto escrito ni el listener",
      "El navegador lanza un error porque no se puede leer y escribir innerHTML a la vez",
      "Se conserva el textarea, pero se pierde el listener",
    ),
    correct: "b",
    explanation:
      "innerHTML += x equivale a innerHTML = innerHTML + x: se serializa todo a texto, se añade lo nuevo y se vuelve a parsear entero, creando nodos nuevos. Los antiguos, con su estado interno y sus listeners, se descartan. lista.append(nodoNuevo) añade sin tocar el resto.",
  },
  {
    id: "dom-atributo-vs-propiedad",
    kind: "opcion",
    concepts: ["dom.manipulacion"],
    difficulty: "trampa",
    prompt: "El HTML es <input id=\"nombre\" value=\"Ana\">. El usuario borra el texto y escribe Luis. ¿Qué devuelven input.value e input.getAttribute(\"value\")?",
    options: opts(
      "Luis y Luis",
      "Ana y Ana",
      "Luis y Ana",
      "Ana y Luis",
    ),
    correct: "c",
    explanation:
      "La propiedad value es el valor vivo del campo (lo que escribió el usuario). El atributo value solo es el valor inicial escrito en el HTML y no se actualiza al teclear.",
  },
];
