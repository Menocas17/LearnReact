import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "formularios-formdata-repetidos",
    kind: "predecir",
    concepts: ["dom.formularios"],
    difficulty: "trampa",
    prompt: "FormData existe también en Node 22. ¿Qué imprime?",
    code: code("js", `
const fd = new FormData();
fd.append("tag", "js");
fd.append("tag", "react");
console.log(JSON.stringify(Object.fromEntries(fd)));
console.log(JSON.stringify(fd.getAll("tag")));
console.log(String(fd.get("otro")));
`),
    options: opts(
      '{"tag":"js"}\n["js","react"]\nnull',
      '{"tag":"react"}\n["js","react"]\nnull',
      '{"tag":["js","react"]}\n["js","react"]\nundefined',
      '{"tag":"react"}\n["react"]\nnull',
    ),
    correct: "b",
    explanation:
      "FormData admite varias entradas con el mismo nombre. Object.fromEntries las recorre en orden y cada clave repetida sobrescribe a la anterior, así que se queda la última (\"react\"): los valores de un grupo de checkboxes se pierden. getAll devuelve todos. get de un nombre que no existe devuelve null, no undefined.",
  },
  {
    id: "formularios-formdata-set-append",
    kind: "predecir",
    concepts: ["dom.formularios"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const fd = new FormData();
fd.append("a", "1");
fd.set("a", "2");
fd.append("a", "3");
console.log(JSON.stringify(fd.getAll("a")));
`),
    options: opts('["1","2","3"]', '["2","3"]', '["3"]', '["1","3"]'),
    correct: "b",
    explanation:
      "set reemplaza todas las entradas existentes con ese nombre por una sola (deja \"2\" y elimina \"1\"); append después añade \"3\" al final. Por eso queda [\"2\",\"3\"].",
  },
  {
    id: "formularios-storage-solo-strings",
    kind: "predecir",
    concepts: ["dom.storage"],
    difficulty: "trampa",
    prompt:
      "No hay localStorage en Node, pero la interfaz Storage convierte los valores a string. Esta clase imita ese comportamiento. ¿Qué imprime?",
    code: code("js", `
class Almacen {
  constructor() { this.datos = new Map(); }
  setItem(clave, valor) { this.datos.set(clave, String(valor)); }
  getItem(clave) { return this.datos.has(clave) ? this.datos.get(clave) : null; }
}

const almacen = new Almacen();
almacen.setItem("usuario", { nombre: "Ana" });
console.log(almacen.getItem("usuario"));
console.log(almacen.getItem("otro"));
console.log(typeof almacen.getItem("usuario"));
`),
    options: opts(
      '{"nombre":"Ana"}\nnull\nstring',
      "[object Object]\nundefined\nobject",
      "[object Object]\nnull\nstring",
      "[object Object]\nnull\nobject",
    ),
    correct: "c",
    explanation:
      "Storage solo guarda strings: lo que no lo es se convierte con String(). Un objeto se convierte en \"[object Object]\", y ese texto ya no se puede recuperar. Para guardar objetos hay que serializarlos antes con JSON.stringify. Una clave inexistente devuelve null (no undefined) y lo guardado siempre sale como string.",
  },
  {
    id: "formularios-json-parse-null-y-corrupto",
    kind: "predecir",
    concepts: ["dom.storage", "js.json"],
    difficulty: "trampa",
    prompt:
      "getItem devuelve null cuando la clave no existe. Este código lee dos valores guardados: uno que falta y uno corrupto. ¿Qué imprime?",
    code: code("js", `
const faltante = null; // lo que devolvería getItem de una clave inexistente
console.log(String(JSON.parse(faltante)));

try {
  JSON.parse("{tema:'oscuro'}");
} catch (error) {
  console.log(error.name);
}
`),
    options: opts("SyntaxError\nSyntaxError", "null\nSyntaxError", "Uncaught SyntaxError", "undefined\nSyntaxError"),
    correct: "b",
    explanation:
      "JSON.parse convierte su argumento a string, y null se convierte en \"null\", que es JSON válido y da null: leer una clave inexistente no lanza error, devuelve null. En cambio, un JSON con claves sin comillas o con comillas simples es inválido y lanza SyntaxError, por eso la lectura necesita try/catch además de comprobar la forma.",
  },
  {
    id: "formularios-json-pierde-tipos",
    kind: "predecir",
    concepts: ["dom.storage", "js.json"],
    difficulty: "trampa",
    prompt: "Se guarda y se vuelve a leer un objeto con JSON. ¿Qué imprime?",
    code: code("js", `
const original = { fecha: new Date(0), nota: undefined, tags: new Set([1]) };
const texto = JSON.stringify(original);
console.log(texto);
console.log(typeof JSON.parse(texto).fecha);
`),
    options: opts(
      '{"fecha":"1970-01-01T00:00:00.000Z","tags":{}}\nstring',
      '{"fecha":"1970-01-01T00:00:00.000Z","nota":null,"tags":[1]}\nstring',
      '{"fecha":"1970-01-01T00:00:00.000Z","tags":{}}\nobject',
      '{"fecha":0,"tags":{}}\nnumber',
    ),
    correct: "a",
    explanation:
      "JSON.stringify omite las propiedades con valor undefined, convierte la fecha en su texto ISO (toJSON) y serializa un Set como un objeto vacío. Al leer, la fecha vuelve como string, no como Date. Lo que guardas en localStorage no es lo que recuperas: hay que reconstruir los tipos al leer.",
  },
  {
    id: "formularios-submit-vs-click",
    kind: "opcion",
    concepts: ["dom.formularios", "dom.eventos"],
    difficulty: "base",
    prompt:
      "Quieres interceptar el envío de un formulario de contacto, tanto cuando se pulsa el botón Enviar como cuando se pulsa Enter dentro de un campo. ¿Dónde registras el escucha?",
    options: opts(
      "En el click del botón, porque Enter dentro de un campo nunca envía un formulario",
      "En el evento submit del form: se dispara al enviar por cualquiera de las dos vías",
      "En el keydown de cada campo, comprobando la tecla Enter",
      "En el evento change del form, que se dispara al enviar",
    ),
    correct: "b",
    explanation:
      "submit se dispara en el form cuando el usuario lo envía, ya sea con el botón o con Enter, y solo si la validación nativa pasa. Escuchar el click del botón es una vía parcial (el clic ocurre antes de la validación y no cubre otras formas de enviar), Enter sí envía el formulario, y change tiene otro significado. Dentro del escucha de submit se llama a preventDefault para evitar la recarga.",
  },
  {
    id: "formularios-input-vs-change",
    kind: "opcion",
    concepts: ["dom.formularios", "dom.eventos"],
    difficulty: "base",
    prompt:
      "Un campo de texto (input type=\"text\") tiene un escucha de input y otro de change. El usuario escribe \"hola\" y después pulsa Tab para salir del campo. ¿Qué ocurre?",
    options: opts(
      "input se dispara una vez por cada cambio del valor (cuatro veces) y change una sola vez, al confirmar el valor (normalmente al perder el foco)",
      "Los dos se disparan cuatro veces, una por cada letra",
      "input se dispara una vez al perder el foco y change cuatro veces, una por letra",
      "Los dos se disparan solo cuando el usuario pulsa Enter",
    ),
    correct: "a",
    explanation:
      "input se dispara cada vez que cambia el valor (cada letra escrita, pegada o borrada). En un campo de texto, change solo se dispara cuando el usuario confirma el valor, normalmente al perder el foco, y solo si el valor es distinto del que tenía al recibir el foco. En un checkbox o un select, en cambio, change se dispara al instante. Por eso el onChange de React se comporta como el input nativo.",
  },
  {
    id: "formularios-disabled-readonly-formdata",
    kind: "opcion",
    concepts: ["dom.formularios"],
    difficulty: "trampa",
    prompt:
      "Un formulario tiene tres campos con valor: A con name y readonly, B con name y disabled, C sin name. ¿Cuáles aparecen en new FormData(form)?",
    options: opts(
      "A, B y C",
      "Solo A: los campos disabled y los que no tienen name no se incluyen, pero los readonly sí",
      "Solo A y C",
      "Ninguno: FormData solo incluye los campos que el usuario ha modificado",
    ),
    correct: "b",
    explanation:
      "Un campo solo entra en los datos del formulario si tiene name y no está disabled. readonly no lo excluye: el usuario no puede editarlo, pero se envía. Es la razón por la que a veces conviene readonly en vez de disabled cuando se quiere mostrar un valor fijo y enviarlo. Los campos intactos también se incluyen: FormData no mira si cambiaron.",
  },
  {
    id: "formularios-validacion-required-espacios",
    kind: "opcion",
    concepts: ["dom.formularios"],
    difficulty: "trampa",
    prompt:
      "Un input tiene el atributo required. El usuario escribe solo tres espacios. ¿Qué devuelve input.checkValidity()?",
    options: opts(
      "false: required rechaza los valores que solo tienen espacios",
      "true: para required basta con que el valor no esté vacío, y \"   \" no lo está; por eso conviene usar trim al leerlo",
      "Lanza un error, porque un input no tiene checkValidity",
      "false, pero solo si el input además tiene minlength",
    ),
    correct: "b",
    explanation:
      "La restricción required solo comprueba que el valor no sea la cadena vacía; tres espacios son un valor no vacío, así que el campo es válido. La validación nativa no sustituye a la tuya: al leer el campo hay que recortar con trim() y decidir si lo que queda es aceptable.",
  },
  {
    id: "formularios-ssr-localstorage",
    kind: "opcion",
    concepts: ["dom.storage"],
    difficulty: "trampa",
    prompt:
      "Un Client Component de Next.js lee localStorage directamente durante el render (const tema = localStorage.getItem(\"tema\")). ¿Qué ocurre?",
    options: opts(
      "Funciona: Next añade un localStorage vacío en el servidor",
      "Falla al pre-renderizar en el servidor, porque allí no existe localStorage (típicamente un ReferenceError) o no es utilizable; hay que leerlo en el navegador, por ejemplo dentro de un useEffect",
      "Solo falla en producción; en desarrollo todo funciona",
      "Funciona en el servidor, pero el valor siempre es null",
    ),
    correct: "b",
    explanation:
      "Los Client Components también se renderizan una vez en el servidor para generar el HTML inicial, y ahí no hay window ni localStorage: acceder a ellos falla (típicamente con un ReferenceError, o porque no son utilizables). Además, aunque se protegiera con typeof window, el servidor y el navegador renderizarían cosas distintas y habría un desajuste de hidratación. Por eso la lectura se hace tras montar (useEffect) o con un mecanismo pensado para ello, como useSyncExternalStore con getServerSnapshot.",
  },
  {
    id: "formularios-token-en-localstorage",
    kind: "opcion",
    concepts: ["dom.storage"],
    difficulty: "base",
    prompt: "¿Cuál es el motivo principal para no guardar un token de sesión en localStorage?",
    options: opts(
      "localStorage se borra al cerrar la pestaña, así que el usuario perdería la sesión",
      "Cualquier script que se ejecute en la página, incluido uno inyectado por un ataque XSS, puede leerlo con JavaScript; una cookie HttpOnly no es legible desde JS",
      "localStorage tiene un límite de un solo valor por origen",
      "El navegador envía localStorage en cada petición, y así lo ve cualquiera en la red",
    ),
    correct: "b",
    explanation:
      "localStorage es accesible desde JavaScript por cualquier código del mismo origen, así que un XSS puede leer y exfiltrar el token. Una cookie con HttpOnly no la puede leer el JavaScript de la página. Las otras opciones son falsas: localStorage persiste tras cerrar la pestaña (es sessionStorage el que se limita a ella), admite muchas claves, y no se envía automáticamente en las peticiones (las cookies sí).",
  },
];
