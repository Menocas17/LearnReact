import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "eventos-listener-duplicado",
    kind: "predecir",
    concepts: ["dom.eventos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
const saludar = () => console.log("hola");
t.addEventListener("x", saludar);
t.addEventListener("x", saludar);
t.addEventListener("x", () => console.log("otro"));
t.addEventListener("x", () => console.log("otro"));
t.dispatchEvent(new Event("x"));
`),
    options: opts("hola\notro\notro", "hola\nhola\notro\notro", "hola\notro", "hola\nhola\notro"),
    correct: "a",
    explanation:
      "Registrar la misma función (misma referencia) con las mismas opciones dos veces no la duplica: el segundo registro se ignora. Las dos flechas, en cambio, son funciones distintas aunque tengan el mismo código, así que se registran las dos y salen dos \"otro\".",
  },
  {
    id: "eventos-remove-funcion-nueva",
    kind: "predecir",
    concepts: ["dom.eventos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
t.addEventListener("x", () => console.log("A"));
t.removeEventListener("x", () => console.log("A"));
t.dispatchEvent(new Event("x"));
console.log("fin");
`),
    options: opts("A\nfin", "fin", "Uncaught TypeError", "A\nA\nfin"),
    correct: "a",
    explanation:
      "removeEventListener busca la misma referencia de función que se añadió. La flecha del remove es otro objeto función distinto, así que no encuentra nada que quitar y el escucha original sigue activo. Para poder quitar un escucha hay que guardar la función en una variable.",
  },
  {
    id: "eventos-once",
    kind: "predecir",
    concepts: ["dom.eventos"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
t.addEventListener("x", () => console.log("una vez"), { once: true });
t.addEventListener("x", () => console.log("siempre"));
t.dispatchEvent(new Event("x"));
t.dispatchEvent(new Event("x"));
`),
    options: opts("una vez\nsiempre\nsiempre", "una vez\nsiempre\nuna vez\nsiempre", "una vez\nsiempre", "siempre\nsiempre"),
    correct: "a",
    explanation:
      "{ once: true } quita el escucha automáticamente justo antes de ejecutarlo la primera vez. Así, la primera dispatch ejecuta los dos escuchas y la segunda solo el que no tenía once.",
  },
  {
    id: "eventos-signal-abort",
    kind: "predecir",
    concepts: ["dom.eventos"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
const control = new AbortController();
t.addEventListener("x", () => console.log("ping"), { signal: control.signal });
t.dispatchEvent(new Event("x"));
control.abort();
t.dispatchEvent(new Event("x"));
console.log("fin");
`),
    options: opts("ping\nfin", "ping\nping\nfin", "fin", "ping\nping"),
    correct: "a",
    explanation:
      "Cuando el signal se aborta, el escucha asociado se elimina. La primera dispatch ejecuta el escucha, abort() lo quita y la segunda no hace nada. Un mismo signal puede pasarse a muchos escuchas para quitarlos todos con una sola llamada.",
  },
  {
    id: "eventos-this-en-escucha",
    kind: "predecir",
    concepts: ["dom.eventos", "js.this"],
    difficulty: "trampa",
    prompt: "Este código es un módulo ES. ¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
t.addEventListener("x", function () {
  console.log(this === t);
});
t.addEventListener("x", () => {
  console.log(this === t);
});
t.dispatchEvent(new Event("x"));
`),
    options: opts("true\nfalse", "true\ntrue", "false\nfalse", "false\ntrue"),
    correct: "a",
    explanation:
      "En una function normal, this es el objeto al que pertenece el escucha (currentTarget), aquí t. Una flecha no tiene this propio: usa el del código que la rodea, que en el nivel superior de un módulo es undefined, así que la comparación da false.",
  },
  {
    id: "eventos-prevent-default-cancelable",
    kind: "predecir",
    concepts: ["dom.eventos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const t = new EventTarget();
t.addEventListener("x", (e) => e.preventDefault());
console.log(t.dispatchEvent(new Event("x")));
console.log(t.dispatchEvent(new Event("x", { cancelable: true })));
`),
    options: opts("true\nfalse", "false\nfalse", "true\ntrue", "false\ntrue"),
    correct: "a",
    explanation:
      "dispatchEvent devuelve false si algún escucha canceló el evento. Pero un evento solo se puede cancelar si es cancelable, y por defecto new Event(...) no lo es: preventDefault() no hace nada y el resultado es true. Con cancelable: true, la cancelación sí cuenta y devuelve false. Los eventos de usuario como click o submit ya son cancelables.",
  },
  {
    id: "eventos-orden-fases",
    kind: "opcion",
    concepts: ["dom.propagacion"],
    difficulty: "trampa",
    prompt: "Hay una estructura abuelo > padre > hijo. Se registran los escuchas indicados y se hace clic en hijo. ¿En qué orden se ejecutan?",
    code: code("js", `
abuelo.addEventListener("click", () => log("A baja"), true);
abuelo.addEventListener("click", () => log("A sube"));
padre.addEventListener("click", () => log("P baja"), true);
padre.addEventListener("click", () => log("P sube"));
hijo.addEventListener("click", () => log("H"));
`),
    options: opts(
      "H, P sube, A sube, A baja, P baja",
      "A baja, A sube, P baja, P sube, H",
      "A baja, P baja, H, P sube, A sube",
      "H, P baja, A baja, P sube, A sube",
    ),
    correct: "c",
    explanation:
      "Primero la captura, de fuera hacia dentro: A baja y P baja. Después el objetivo: H. Por último el burbujeo, de dentro hacia fuera: P sube y A sube. El tercer orden es el único que respeta las tres fases.",
  },
  {
    id: "eventos-no-burbujean",
    kind: "opcion",
    concepts: ["dom.propagacion"],
    difficulty: "trampa",
    prompt: "Un formulario tiene varios inputs y quieres detectar con un solo escucha en el form cuándo uno de ellos recibe el foco. ¿Cuál funciona?",
    options: opts(
      "form.addEventListener(\"focus\", fn): focus burbujea desde el input",
      "form.addEventListener(\"focusin\", fn): focusin es la versión que sí burbujea",
      "form.addEventListener(\"focusout\", fn): focusout se dispara al recibir el foco",
      "Ninguno: es imposible escuchar el foco de los hijos desde el padre",
    ),
    correct: "b",
    explanation:
      "focus y blur no burbujean (solo se disparan en el elemento que recibe o pierde el foco). Sus equivalentes que sí burbujean son focusin y focusout. focusout se dispara al perder el foco, no al recibirlo. (focus también se puede escuchar con captura, con { capture: true }, pero la opción pedida es la versión que burbujea.)",
  },
  {
    id: "eventos-target-vs-currenttarget",
    kind: "opcion",
    concepts: ["dom.propagacion"],
    difficulty: "base",
    prompt: "Un escucha de click está registrado en un ul. El usuario hace clic en un span que está dentro de un li del ul. Dentro del escucha, ¿qué valen evento.target y evento.currentTarget?",
    options: opts(
      "target es el ul y currentTarget es el span",
      "target es el span y currentTarget es el ul",
      "Los dos son el span",
      "Los dos son el ul",
    ),
    correct: "b",
    explanation:
      "target es el elemento donde nació el evento (el más profundo bajo el cursor: el span). currentTarget es el elemento al que pertenece el escucha que se está ejecutando (el ul). Son iguales solo cuando el clic ocurre directamente en el elemento que escucha.",
  },
  {
    id: "eventos-analitica-stoppropagation",
    kind: "opcion",
    concepts: ["dom.propagacion"],
    difficulty: "trampa",
    prompt: "Un componente llama a evento.stopPropagation() en su click. ¿Qué efecto secundario es el más probable?",
    options: opts(
      "Otro escucha del mismo elemento deja de ejecutarse",
      "Los escuchas de click que estén en elementos ancestros, como un cierre de menú o la analítica en document, dejan de enterarse de ese clic",
      "El navegador deja de seguir los enlaces dentro del componente",
      "El evento se vuelve a disparar en la fase de captura",
    ),
    correct: "b",
    explanation:
      "stopPropagation corta el viaje hacia los ancestros (burbujeo), así que cualquier escucha de más arriba deja de recibir el clic. No afecta a otros escuchas del mismo elemento (para eso existe stopImmediatePropagation) ni cancela la acción por defecto, como seguir un enlace (eso es preventDefault).",
  },
];
