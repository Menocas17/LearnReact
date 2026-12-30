import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "delegacion-dataset-camel",
    kind: "predecir",
    concepts: ["dom.delegacion"],
    difficulty: "base",
    prompt:
      "El navegador convierte los atributos data-* en claves de dataset quitando el prefijo data- y pasando los guiones a camelCase. Esta función imita esa conversión. ¿Qué imprime?",
    code: code("js", `
const aClave = (atributo) =>
  atributo.slice(5).replace(/-(\\w)/g, (_, letra) => letra.toUpperCase());

console.log(aClave("data-id-fila") + "|" + aClave("data-accion"));
`),
    options: opts("idFila|accion", "id-fila|accion", "IdFila|Accion", "data-idFila|data-accion"),
    correct: "a",
    explanation:
      "slice(5) quita \"data-\". Después, cada guion seguido de una letra se sustituye por esa letra en mayúscula: id-fila pasa a idFila, y accion no tiene guiones. Por eso data-id-fila se lee como fila.dataset.idFila.",
  },
  {
    id: "delegacion-closest-target",
    kind: "predecir",
    concepts: ["dom.delegacion"],
    difficulty: "base",
    prompt:
      "Un árbol de nodos sencillo (cada nodo conoce a su padre) y un closest escrito a mano que sube desde el nodo hasta encontrar la etiqueta pedida. ¿Qué imprime?",
    code: code("js", `
const nodo = (tag, padre = null, dataset = {}) => ({ tag, padre, dataset });
const closest = (n, tag) => {
  for (; n; n = n.padre) if (n.tag === tag) return n;
  return null;
};

const tabla = nodo("table");
const fila = nodo("tr", tabla, { id: "7" });
const boton = nodo("button", fila, { accion: "borrar" });
const icono = nodo("svg", boton);
const fuera = nodo("p");

const manejar = (target) => {
  const b = closest(target, "button");
  return b ? b.dataset.accion + ":" + closest(b, "tr").dataset.id : "nada";
};
console.log([icono, boton, fila, fuera].map(manejar).join(","));
`),
    options: opts(
      "borrar:7,borrar:7,nada,nada",
      "nada,borrar:7,nada,nada",
      "borrar:7,borrar:7,borrar:7,nada",
      "borrar:7,borrar:7,nada,Uncaught TypeError",
    ),
    correct: "a",
    explanation:
      "closest empieza en el propio nodo y sube. Desde el icono llega al botón (primer acierto); desde el botón, él mismo. La fila está por encima del botón, no por debajo, así que su closest(\"button\") no encuentra nada: \"nada\". El párrafo suelto tampoco tiene ancestro botón. Nadie llega a closest(b, \"tr\") con b nulo porque el operador ternario lo evita.",
  },
  {
    id: "delegacion-filas-nuevas",
    kind: "predecir",
    concepts: ["dom.delegacion", "dom.eventos"],
    difficulty: "trampa",
    prompt:
      "Dos filas se registran con un escucha cada una y existe un escucha \"del padre\". Después aparece una tercera fila (\"cargar más\"). Sobre cada fila se dispara un clic y sobre el padre se disparan tres, como haría el burbujeo con cada clic. ¿Qué imprime?",
    code: code("js", `
const filas = [new EventTarget(), new EventTarget()];
let porFila = 0;
let delegados = 0;

for (const fila of filas) fila.addEventListener("clic", () => porFila++);

const padre = new EventTarget();
padre.addEventListener("clic", () => delegados++);

filas.push(new EventTarget()); // llega después: nadie le registró nada

for (const fila of filas) fila.dispatchEvent(new Event("clic"));
for (let i = 0; i < filas.length; i++) padre.dispatchEvent(new Event("clic"));

console.log(porFila + " " + delegados);
`),
    options: opts("2 3", "3 3", "3 2", "2 2"),
    correct: "a",
    explanation:
      "Los escuchas por fila solo existen en las filas a las que se les registró uno: la tercera, creada después, no tiene ninguno, así que porFila cuenta 2. El escucha del padre sigue siendo uno y atiende cualquier clic que llegue a él, vengan de las filas de siempre o de las nuevas: se dispara las 3 veces. Esa es la razón de que delegar \"arregle\" los elementos añadidos después.",
  },
  {
    id: "delegacion-limite-contenedor",
    kind: "predecir",
    concepts: ["dom.delegacion"],
    difficulty: "trampa",
    prompt:
      "Una lista (ul) está dentro de otro li que también cumple el selector. Con closest a secas el escucha podría reaccionar a un elemento que está fuera de la lista; la segunda versión comprueba además que pertenezca al contenedor. ¿Qué imprime?",
    code: code("js", `
const nodo = (tag, padre = null) => ({ tag, padre });
const closest = (n, tag) => {
  for (; n; n = n.padre) if (n.tag === tag) return n;
  return null;
};
const contiene = (a, b) => {
  for (; b; b = b.padre) if (b === a) return true;
  return false;
};

const externo = nodo("li");
const lista = nodo("ul", externo);
const item = nodo("li", lista);
const texto = nodo("span", item);

const nombre = (n) => (n === externo ? "externo" : n === item ? "item" : String(n));
const sinComprobar = (t) => closest(t, "li");
const comprobando = (t) => {
  const el = closest(t, "li");
  return el && contiene(lista, el) ? el : null;
};

const a = [texto, lista].map((t) => nombre(sinComprobar(t))).join(",");
const b = [texto, lista].map((t) => nombre(comprobando(t))).join(",");
console.log(a + "|" + b);
`),
    options: opts("item,externo|item,null", "item,item|item,item", "item,null|item,null", "item,externo|item,externo"),
    correct: "a",
    explanation:
      "Un clic en el span encuentra el li interior en las dos versiones. Un clic en la propia lista, sin comprobar, sube hasta el li externo, que está FUERA del contenedor y no debería contar. Con la comprobación de pertenencia (contains en el DOM), ese resultado se descarta y devuelve null.",
  },
  {
    id: "delegacion-tabla-despacho",
    kind: "predecir",
    concepts: ["dom.delegacion", "js.objetos"],
    difficulty: "base",
    prompt:
      "Para no escribir un if por cada acción de la tabla, se despacha con un Map. ¿Qué imprime?",
    code: code("js", `
const acciones = new Map([
  ["editar", () => "E"],
  ["borrar", () => "B"],
]);

const resultado = ["editar", "compartir", "borrar"]
  .map((nombre) => acciones.get(nombre)?.() ?? "-")
  .join("");
console.log(resultado);
`),
    options: opts("E-B", "EB", "E-B-", "Uncaught TypeError"),
    correct: "a",
    explanation:
      "get(\"compartir\") devuelve undefined, y undefined?.() corta la cadena y vale undefined, que ?? sustituye por \"-\". Es el patrón natural de la delegación con data-accion: una acción desconocida se ignora sin romper nada.",
  },
  {
    id: "delegacion-target-svg",
    kind: "opcion",
    concepts: ["dom.delegacion", "dom.propagacion"],
    difficulty: "trampa",
    prompt:
      "Un contenedor tiene un único escucha de click. Dentro hay botones como <button data-accion=\"borrar\"><svg>…</svg> Borrar</button>. El usuario hace clic exactamente sobre el icono svg y el código lee evento.target.dataset.accion y obtiene undefined. ¿Cuál es el arreglo más robusto?",
    options: opts(
      "Leer evento.currentTarget.dataset.accion, porque currentTarget es el botón",
      "Registrar además un escucha en cada svg",
      "Usar evento.target.closest(\"[data-accion]\") y comprobar que no sea null",
      "Cambiar a un evento distinto de click, porque el svg no genera clics",
    ),
    correct: "c",
    explanation:
      "target es el elemento más profundo bajo el cursor, aquí el svg, que no lleva el atributo. closest sube desde el target hasta el primer ancestro que cumple el selector (incluido él mismo), así que funciona igual si el clic cae en el botón, en el svg o en el texto. currentTarget es el contenedor donde está el escucha, no el botón; y registrar escuchas extra anula la ventaja de delegar.",
  },
  {
    id: "delegacion-mouseover-mouseenter",
    kind: "opcion",
    concepts: ["dom.delegacion", "dom.propagacion"],
    difficulty: "trampa",
    prompt:
      "Quieres resaltar la fila bajo el cursor con un único escucha en la tabla (delegación). ¿Qué enunciado es correcto?",
    options: opts(
      "mouseenter y mouseover burbujean por igual, vale cualquiera",
      "mouseenter burbujea y mouseover no",
      "mouseover burbujea, así que la tabla puede escucharlo; mouseenter no burbujea y no sirve para delegar",
      "Ninguno de los dos se puede delegar: los eventos de ratón no burbujean",
    ),
    correct: "c",
    explanation:
      "mouseover sí burbujea y por eso llega al contenedor. mouseenter está definido para no burbujear: solo se dispara en el elemento al que entra el puntero. Para delegar se usa mouseover (y mouseout), teniendo en cuenta que se dispara también al pasar entre elementos hijos.",
  },
  {
    id: "delegacion-stoppropagation-hijo",
    kind: "opcion",
    concepts: ["dom.delegacion", "dom.propagacion"],
    difficulty: "trampa",
    prompt:
      "Un componente de terceros dentro de tu lista llama a evento.stopPropagation() en el click de su botón. Tu escucha delegado está en la lista. ¿Qué ocurre al hacer clic en ese botón?",
    options: opts(
      "Tu escucha delegado se ejecuta igualmente, porque está en la fase de captura",
      "Tu escucha delegado no se ejecuta: el clic no llega a burbujear hasta la lista",
      "Se ejecuta dos veces: una en el botón y otra en la lista",
      "Se ejecuta, pero evento.target pasa a ser la lista",
    ),
    correct: "b",
    explanation:
      "Un escucha delegado depende del burbujeo. Si un descendiente corta la propagación, el clic no sube a la lista y el escucha delegado no se entera. (Si hubiera registrado tu escucha con { capture: true } sí se ejecutaría, porque la captura va de fuera hacia dentro y ocurre antes; pero por defecto se registra para el burbujeo.)",
  },
  {
    id: "delegacion-rendimiento",
    kind: "opcion",
    concepts: ["dom.delegacion"],
    difficulty: "base",
    prompt:
      "Una lista tiene 500 filas con un escucha de click cada una. ¿Qué afirmación sobre pasar a un único escucha delegado en la lista es la más acertada?",
    options: opts(
      "Los 500 escuchas hacen inutilizable la página, así que delegar siempre es imprescindible",
      "Delegar hace que el código del escucha se ejecute siempre más rápido",
      "Delegar deja un solo escucha en lugar de 500 y cubre las filas que se añadan después; el ahorro de memoria existe, pero 500 escuchas por sí solos rara vez son el cuello de botella",
      "Delegar evita tener que consultar evento.target",
    ),
    correct: "c",
    explanation:
      "La ventaja es real pero honesta: menos registros y menos memoria, y sobre todo que no hay que volver a enganchar escuchas a las filas dinámicas ni quitarlos al eliminarlas. Que 500 escuchas sean un problema grave de rendimiento es raro; medir antes de culpar es sensato. Además, delegar añade trabajo en cada clic (buscar con closest), y obliga justo a consultar target.",
  },
  {
    id: "delegacion-react-onclick",
    kind: "opcion",
    concepts: ["dom.delegacion", "dom.eventos"],
    difficulty: "base",
    prompt:
      "En React 19 renderizas 500 elementos <li onClick={...}>. ¿Cómo se relaciona esto con la delegación de eventos?",
    options: opts(
      "React llama a addEventListener en cada uno de los 500 li",
      "React registra sus escuchas nativos una vez en el contenedor raíz y, al llegar un evento, reparte la llamada a tus onClick según tu árbol de componentes",
      "React desactiva el burbujeo del navegador y gestiona los eventos con su propio bucle",
      "React obliga a que escribas tú el escucha en el padre con useEffect",
    ),
    correct: "b",
    explanation:
      "Desde React 17 los escuchas nativos se adjuntan al contenedor raíz (donde llamas a createRoot). Cuando un evento llega allí, React determina qué componentes están en el camino y llama a sus manejadores. Por eso escribir onClick en cada fila no es un problema por el número de escuchas: ya es delegación, hecha por el framework.",
  },
];
