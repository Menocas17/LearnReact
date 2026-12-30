import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ui-dos-fuentes-de-verdad",
    kind: "predecir",
    concepts: ["dom.render-desde-estado"],
    difficulty: "base",
    prompt: "Un \"DOM\" simulado con un objeto y tres manejadores que lo tocan directamente. ¿Qué imprime?",
    code: code("js", `
const pantalla = { contador: "0", filas: [] };
const tareas = [];

function agregar(texto) {
  tareas.push(texto);
  pantalla.filas.push(texto);
  pantalla.contador = String(tareas.length);
}

function quitarPrimera() {
  tareas.shift();
  pantalla.filas.shift();
}

agregar("a");
agregar("b");
agregar("c");
quitarPrimera();
console.log(pantalla.contador + " " + pantalla.filas.length + " " + tareas.length);
`),
    options: opts("2 2 2", "3 2 2", "3 3 2", "2 3 3"),
    correct: "b",
    explanation:
      "Tras tres altas el contador vale \"3\". quitarPrimera actualiza el array y las filas, pero se olvida del contador, que sigue en \"3\" mientras filas y tareas valen 2. Cada manejador tiene que acordarse de todos los sitios que dependen del dato: justo lo que falla cuando hay varios manejadores y varias piezas de pantalla.",
  },
  {
    id: "ui-render-es-funcion-pura",
    kind: "predecir",
    concepts: ["dom.render-desde-estado"],
    difficulty: "base",
    prompt: "Render a texto: una función que describe la pantalla entera a partir del estado. ¿Qué imprime?",
    code: code("js", `
const render = (estado) =>
  "<p>" + estado.tareas.length + "</p><ul>" +
  estado.tareas.map((t) => "<li>" + t + "</li>").join("") + "</ul>";

const estado = { tareas: ["a", "b"] };
const primera = render(estado);
const segunda = render(estado);
console.log(primera === segunda);
console.log(render({ tareas: [] }));
`),
    options: opts(
      "true\n<p>0</p><ul></ul>",
      "false\n<p>0</p><ul></ul>",
      "true\n<p>0</p><ul><li></li></ul>",
      "true\n<p></p><ul></ul>",
    ),
    correct: "a",
    explanation:
      "render solo depende de su argumento: con el mismo estado produce siempre el mismo texto (las cadenas se comparan por valor, así que === da true), y con una lista vacía el map no genera ningún <li>, pero el contador sigue siendo 0. Esa es la idea de UI = f(estado): la pantalla sale entera del estado, no de la historia de manejadores que pasaron antes.",
  },
  {
    id: "ui-reconstruir-pierde-nodos",
    kind: "predecir",
    concepts: ["dom.render-desde-estado", "dom.manipulacion"],
    difficulty: "trampa",
    prompt: "Un nodo se modela como un objeto. El usuario escribe en el campo y luego se \"re-renderiza\" de dos maneras. ¿Qué imprime?",
    code: code("js", `
const crearCampo = () => ({ tipo: "input", valor: "" });

const campo = crearCampo();
campo.valor = "hola";

const reconstruido = crearCampo();
const reutilizado = campo;
reutilizado.tipo = "input";

console.log(campo.valor, reconstruido.valor === "", reutilizado === campo, reconstruido === campo);
`),
    options: opts(
      "hola true true false",
      "hola false true false",
      "hola true false false",
      " true true true",
    ),
    correct: "a",
    explanation:
      "Reconstruir crea un objeto nuevo: arranca con valor \"\" y no es el mismo que campo. Reutilizar el nodo existente conserva su identidad y lo que el usuario escribió (\"hola\"), aunque le actualices otra propiedad. Con nodos reales pasa lo mismo: un <input> nuevo no tiene el texto, el foco ni el cursor del anterior.",
  },
  {
    id: "ui-object-is-mutacion-vs-copia",
    kind: "predecir",
    concepts: ["js.inmutabilidad", "js.valor-referencia", "dom.render-desde-estado"],
    difficulty: "trampa",
    prompt: "Dos formas de \"cambiar\" el estado. ¿Qué imprime?",
    code: code("js", `
const a = { items: [1, 2] };

const b = a;
b.items.push(3);

const c = { ...a, items: [...a.items, 4] };

console.log(Object.is(a, b), Object.is(a, c), a.items.length, c.items.length);
`),
    options: opts("true false 3 4", "false false 3 4", "true false 2 4", "true true 3 3"),
    correct: "a",
    explanation:
      "b es otra variable para el mismo objeto: push lo muta (a.items pasa a tener 3) y Object.is(a, b) es true, así que comparar antes y después no detecta el cambio. c es un objeto nuevo con un array nuevo de 4 elementos: Object.is(a, c) es false y a no se ha tocado. Detectar cambios por referencia solo funciona si cada cambio produce una referencia nueva.",
  },
  {
    id: "ui-spread-comparte-lo-intacto",
    kind: "predecir",
    concepts: ["js.inmutabilidad", "js.valor-referencia"],
    difficulty: "trampa",
    prompt: "Un estado siguiente construido con spread. ¿Qué imprime?",
    code: code("js", `
const s1 = { usuario: { nombre: "Ana" }, items: [1] };
const s2 = { ...s1, items: [...s1.items, 2] };

console.log(
  s1 === s2,
  s1.usuario === s2.usuario,
  s1.items === s2.items,
  s1.items.length,
);
`),
    options: opts("false true false 1", "false false false 1", "false true false 2", "true true true 2"),
    correct: "a",
    explanation:
      "El spread es una copia superficial: s2 es un objeto nuevo (s1 === s2 es false), pero las propiedades que no reemplazas apuntan al mismo objeto (usuario es la misma referencia). items sí es un array nuevo y s1.items no se tocó (sigue con 1 elemento). Esa reutilización de lo que no cambió es la que permite a React.memo y a las comparaciones por referencia saltarse trabajo.",
  },
  {
    id: "ui-filter-siempre-copia",
    kind: "predecir",
    concepts: ["js.inmutabilidad", "dom.render-desde-estado"],
    difficulty: "trampa",
    prompt: "Un reductor que no comprueba si algo cambió. ¿Qué imprime?",
    code: code("js", `
const quitar = (tareas, id) => tareas.filter((t) => t.id !== id);

const tareas = [{ id: 1 }, { id: 2 }];
const r1 = quitar(tareas, 9);
const r2 = quitar(tareas, 1);

console.log(r1 === tareas, r1.length, r2 === tareas, r2.length);
`),
    options: opts("true 2 false 1", "false 2 false 1", "false 2 true 1", "false 1 false 1"),
    correct: "b",
    explanation:
      "filter devuelve siempre un array nuevo, aunque no quite nada: r1 tiene los mismos 2 elementos pero no es la misma referencia que tareas. Si quitas un id inexistente y devuelves ese array nuevo, quien compare con Object.is creerá que hubo un cambio y volverá a renderizar sin motivo. Para evitarlo hay que devolver el estado original cuando nada cambia.",
  },
  {
    id: "ui-una-fuente-de-verdad",
    kind: "opcion",
    concepts: ["dom.render-desde-estado"],
    difficulty: "base",
    prompt: "Un contador de tareas desincronizado de la lista es el síntoma de un problema de diseño. ¿Cuál es la corrección de fondo?",
    options: opts(
      "Actualizar el contador en todos los manejadores que se te ocurran y añadir un comentario para no olvidarlo",
      "Guardar el dato en un único estado y derivar de él, con una función de render, todo lo que se muestra (lista, contador, mensaje de lista vacía)",
      "Leer el número de tareas del DOM (contando los <li>) cada vez que haga falta y guardarlo en otra variable",
      "Usar setTimeout para volver a calcular el contador unos milisegundos después de cada cambio",
    ),
    correct: "b",
    explanation:
      "El bug nace de tener la misma información en varios sitios (variable, contador, lista) que cada manejador debe mantener a mano. La corrección es que el estado sea la única fuente de la verdad y que la pantalla se derive de él. Las otras opciones solo añaden más lugares donde pueden divergir los datos o esconden el síntoma sin quitar la causa.",
  },
  {
    id: "ui-por-que-keys",
    kind: "opcion",
    concepts: ["dom.render-desde-estado"],
    difficulty: "trampa",
    prompt: "Una lista de React renderiza cada elemento con <li key={indice}><input /></li> y los elementos se pueden borrar. Si el usuario escribe algo en el primer input y se borra el primer elemento, ¿qué ocurre?",
    options: opts(
      "Nada raro: el texto escrito se va con el elemento borrado, que es lo que se esperaba",
      "React empareja los nodos por posición: el input de la posición 0 se reutiliza para el elemento que ahora está primero, con el texto del anterior",
      "React lanza un error porque las keys son inválidas",
      "React destruye y recrea todos los inputs, así que ninguno conserva su texto",
    ),
    correct: "b",
    explanation:
      "La key es lo que React usa para decidir qué elemento de la lista nueva es \"el mismo\" que uno de la lista anterior. Con el índice como key, el elemento que ocupa la posición 0 conserva la identidad aunque ahora represente otros datos, y el nodo (con su texto escrito) se reutiliza para él. Con una key estable, como el id del dato, el nodo se asocia al dato y desaparece con él. Es el mismo problema que resuelve el data-id en un render a mano.",
  },
  {
    id: "ui-react-no-es-magia",
    kind: "opcion",
    concepts: ["dom.render-desde-estado"],
    difficulty: "base",
    prompt: "Cuando se actualiza el estado de un componente de React y toca re-renderizar, ¿qué hace React respecto del DOM?",
    options: opts(
      "Reemplaza el innerHTML del contenedor con el HTML nuevo, entero",
      "Vuelve a ejecutar el componente para obtener la descripción nueva de la interfaz, la compara con la anterior y aplica al DOM solo las diferencias",
      "Observa los cambios de las variables y modifica directamente el nodo que las muestra, sin volver a ejecutar el componente",
      "Cambia el DOM en el mismo instante en que se llama a la función que actualiza el estado",
    ),
    correct: "b",
    explanation:
      "React vuelve a llamar a tu componente (render), compara el resultado con el anterior y en la fase de commit aplica al DOM únicamente lo que cambió, reutilizando los nodos que siguen siendo los mismos. Es el \"render a mano con claves\" automatizado: sigue siendo el mismo DOM. No reemplaza todo el innerHTML, no observa variables sueltas y no actúa en el instante de la llamada: la actualización se programa.",
  },
  {
    id: "ui-setstate-misma-referencia",
    kind: "opcion",
    concepts: ["js.inmutabilidad", "dom.render-desde-estado"],
    difficulty: "trampa",
    prompt: "const [items, setItems] = useState([1]); y un manejador hace items.push(2); setItems(items);. ¿Qué ocurre?",
    options: opts(
      "React vuelve a renderizar y muestra los dos elementos",
      "React compara con Object.is, ve la misma referencia y se salta el re-render: la pantalla sigue mostrando un elemento",
      "React lanza un error porque el estado es de solo lectura",
      "React clona el array por ti y siempre re-renderiza",
    ),
    correct: "b",
    explanation:
      "Si el valor nuevo es idéntico al actual según Object.is, React se salta el re-render del componente. Como mutaste el array y le pasaste la misma referencia, no hay \"cambio\" que detectar y la pantalla no se actualiza (el array en memoria ya tiene dos elementos, lo que además deja un estado inconsistente con lo que se ve). Hay que pasar un array nuevo: setItems([...items, 2]).",
  },
];
