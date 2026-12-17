import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "referencias-igualdad-objetos",
    kind: "predecir",
    concepts: ["js.valor-referencia"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const a = { id: 1 };
const b = { id: 1 };
const c = a;
console.log(a === b, a === c, Object.is(a, b));
console.log(JSON.stringify(a) === JSON.stringify(b));
`),
    options: opts(
      "false true false\ntrue",
      "true true true\ntrue",
      "false true true\ntrue",
      "false false false\nfalse",
    ),
    correct: "a",
    explanation:
      "Entre objetos, === y Object.is comparan identidad (si son el mismo objeto en memoria), no contenido. a y b son dos objetos distintos con el mismo contenido: false. c apunta al mismo objeto que a: true. Las dos cadenas JSON sí son primitivos iguales, por eso la última comparación da true.",
  },
  {
    id: "referencias-parametro-reasignado",
    kind: "predecir",
    concepts: ["js.valor-referencia"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function update(user) {
  user.name = "Luis";
  user = { name: "Eva" };
  user.name = "Sara";
}

const u = { name: "Ana" };
update(u);
console.log(u.name);
`),
    options: opts("Ana", "Luis", "Eva", "Sara"),
    correct: "b",
    explanation:
      "El parámetro user recibe una copia de la referencia: apunta al mismo objeto que u. La primera línea muta ese objeto compartido (name pasa a \"Luis\"). La segunda reasigna la variable local user a un objeto nuevo; u sigue apuntando al original, así que lo que se haga después con user ya no le afecta.",
  },
  {
    id: "referencias-react-push",
    kind: "opcion",
    concepts: ["js.valor-referencia", "js.inmutabilidad"],
    difficulty: "base",
    prompt: "Al hacer click, la tarea se añade al array pero la lista no se vuelve a pintar. ¿Por qué?",
    code: code("jsx", `
const [todos, setTodos] = useState([]);

function handleAdd(text) {
  todos.push({ id: Date.now(), text });
  setTodos(todos);
}
`),
    options: opts(
      "Porque push es asíncrono y setTodos se ejecuta antes de que termine",
      "Porque setTodos recibe el mismo array que ya tenía el estado; React lo compara con Object.is, ve que no cambió y no vuelve a renderizar",
      "Porque useState no admite arrays; hay que usar useReducer",
      "Porque falta un key en cada elemento de la lista",
    ),
    correct: "b",
    explanation:
      "push muta el array existente y devuelve su nueva longitud; todos sigue siendo la misma referencia. React decide si el estado cambió con Object.is(anterior, nuevo), que da true, así que omite el render. La solución es crear un array nuevo: setTodos([...todos, { id: Date.now(), text }]).",
  },
  {
    id: "inmutabilidad-spread-anidado",
    kind: "predecir",
    concepts: ["js.inmutabilidad", "js.valor-referencia"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const state = { user: { name: "Ana" }, tags: ["a"] };
const copy = { ...state };

copy.user.name = "Luis";
copy.tags = [...copy.tags, "b"];

console.log(state.user.name, state.tags.join(","));
console.log(copy.user === state.user, copy.tags === state.tags);
`),
    options: opts(
      "Luis a\ntrue false",
      "Ana a\nfalse false",
      "Luis a,b\ntrue true",
      "Ana a\ntrue false",
    ),
    correct: "a",
    explanation:
      "El spread hace una copia superficial: copy es un objeto nuevo, pero copy.user es la misma referencia que state.user, así que cambiar su name cambia también el de state. En cambio, copy.tags se reasignó a un array nuevo: state.tags no se toca y ya no son el mismo array.",
  },
  {
    id: "inmutabilidad-sort-muta",
    kind: "predecir",
    concepts: ["js.inmutabilidad"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const nums = [3, 1, 2];
const sorted = nums.sort();
const reversed = nums.toReversed();

console.log(nums.join(","), sorted === nums);
console.log(reversed.join(","), reversed === nums);
`),
    options: opts(
      "1,2,3 true\n3,2,1 false",
      "3,1,2 false\n2,1,3 false",
      "1,2,3 false\n3,2,1 false",
      "1,2,3 true\n3,2,1 true",
    ),
    correct: "a",
    explanation:
      "sort ordena el array en el sitio y devuelve ese mismo array: nums queda ordenado y sorted === nums. toReversed (ES2023) no muta: devuelve un array nuevo invertido a partir del nums ya ordenado. Si no quieres tocar el original, usa toSorted en lugar de sort.",
  },
  {
    id: "inmutabilidad-freeze-superficial",
    kind: "predecir",
    concepts: ["js.inmutabilidad"],
    difficulty: "trampa",
    prompt: "El código se ejecuta como módulo ES (modo estricto). ¿Qué imprime?",
    code: code("js", `
const config = Object.freeze({ theme: { color: "azul" } });

try {
  config.theme = { color: "verde" };
} catch (e) {
  console.log(e.name);
}

config.theme.color = "rojo";
console.log(config.theme.color);
`),
    options: opts("TypeError\nrojo", "TypeError\nazul", "verde", "rojo"),
    correct: "a",
    explanation:
      "Object.freeze congela solo el primer nivel: reasignar config.theme lanza TypeError en modo estricto (fuera de él se ignoraría en silencio). Pero config.theme sigue siendo un objeto normal, no congelado, así que su color sí cambia a \"rojo\". Para congelar en profundidad hay que recorrer el objeto y congelar cada nivel.",
  },
  {
    id: "referencias-fill-compartido",
    kind: "predecir",
    concepts: ["js.valor-referencia"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const tablero = new Array(2).fill([]);
tablero[0].push("X");
console.log(JSON.stringify(tablero));
const bien = Array.from({ length: 2 }, () => []);
bien[0].push("X");
console.log(JSON.stringify(bien));
`),
    options: opts('[["X"],["X"]]\n[["X"],[]]', '[["X"],[]]\n[["X"],[]]', '[["X"],["X"]]\n[["X"],["X"]]', '[["X"],[]]\n[["X"],["X"]]'),
    correct: "a",
    explanation:
      "fill recibe una sola referencia y la copia en todas las posiciones: las dos casillas del tablero apuntan al mismo array, así que meter \"X\" por una lo muestra por las dos. Array.from con una función crea un array nuevo en cada posición.",
  },
  {
    id: "inmutabilidad-map-copia-superficial",
    kind: "predecir",
    concepts: ["js.valor-referencia", "js.inmutabilidad"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const a = [{ n: 1 }, { n: 2 }];
const b = a.map((x) => x);
b[0].n = 9;
console.log(a[0].n, a === b, a[0] === b[0]);
`),
    options: opts("9 false true", "1 false false", "9 true true", "1 false true"),
    correct: "a",
    explanation:
      "map crea un array nuevo (a !== b), pero cada elemento es la misma ficha que antes: x se devuelve tal cual, sin copiarla. Cambiar b[0].n modifica la caja que ambos arrays comparten. Para no mutar el original hay que devolver un objeto nuevo: a.map((x) => ({ ...x })).",
  },
  {
    id: "inmutabilidad-structuredclone-limites",
    kind: "predecir",
    concepts: ["js.inmutabilidad"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const orig = { fecha: new Date(0), tags: ["a"] };
const profunda = structuredClone(orig);
const viaJson = JSON.parse(JSON.stringify(orig));
console.log(profunda.fecha instanceof Date, typeof viaJson.fecha, profunda.tags === orig.tags);
`),
    options: opts("true string false", "true object false", "false string true", "true string true"),
    correct: "a",
    explanation:
      "structuredClone conserva los tipos como Date y crea copias nuevas en todos los niveles (tags ya no es el mismo array). Pasar por JSON convierte la fecha en un texto ISO: queda como string, y la reconstrucción nunca devuelve un Date.",
  },
  {
    id: "inmutabilidad-comparte-estructura",
    kind: "predecir",
    concepts: ["js.inmutabilidad", "js.valor-referencia"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const estado = { a: { x: 1 }, b: { y: 2 } };
const nuevo = { ...estado, a: { ...estado.a, x: 5 } };
console.log(nuevo.b === estado.b, nuevo.a === estado.a, estado.a.x);
`),
    options: opts("true false 1", "false false 1", "true false 5", "true true 5"),
    correct: "a",
    explanation:
      "Se copia solo el camino hacia lo que cambia: la raíz y a son cajas nuevas, pero b no se tocó y sigue siendo la misma ficha. Eso es compartir estructura: un componente memoizado que recibe b ve la misma referencia y se salta el render. El original conserva x = 1.",
  },
  {
    id: "referencias-object-is-casos",
    kind: "predecir",
    concepts: ["js.valor-referencia"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
console.log(NaN === NaN, Object.is(NaN, NaN));
console.log(0 === -0, Object.is(0, -0));
`),
    options: opts("false true\ntrue false", "true true\ntrue true", "false false\ntrue true", "false true\nfalse false"),
    correct: "a",
    explanation:
      "Object.is se diferencia de === en dos casos numéricos: NaN es igual a sí mismo (con === no lo es) y 0 y -0 son distintos (con === son iguales). React usa Object.is para comparar estado y dependencias.",
  },
  {
    id: "inmutabilidad-metodos-que-no-mutan",
    kind: "predecir",
    concepts: ["js.inmutabilidad"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const a = [3, 1, 2];
const b = a.toSorted();
const c = a.with(0, 9);
const d = a.toReversed();
console.log(a.join(), b.join(), c.join(), d.join());
`),
    options: opts("3,1,2 1,2,3 9,1,2 2,1,3", "1,2,3 1,2,3 9,1,2 3,2,1", "3,1,2 1,2,3 9,1,2 3,1,2", "9,1,2 1,2,3 9,1,2 2,1,9"),
    correct: "a",
    explanation:
      "toSorted, with y toReversed (ES2023) son las versiones no mutantes de sort, la asignación por índice y reverse: devuelven un array nuevo y dejan a intacto. toSpliced hace lo mismo con splice.",
  },
  {
    id: "referencias-const-no-congela",
    kind: "opcion",
    concepts: ["js.valor-referencia", "js.inmutabilidad"],
    difficulty: "base",
    prompt: "Declaras const usuario = { nombre: \"Ana\" }. ¿Cuál de estas afirmaciones es cierta?",
    options: opts(
      "usuario.nombre = \"Luis\" lanza un error porque usuario es const",
      "const impide reasignar usuario, pero la caja a la que apunta se puede modificar",
      "const hace que el objeto sea inmutable en todos sus niveles",
      "usuario = { nombre: \"Luis\" } funciona porque crea una ficha nueva",
    ),
    correct: "b",
    explanation:
      "const fija el casillero (la ficha que guarda), no la caja a la que apunta. Reasignar usuario lanza TypeError; modificar usuario.nombre es perfectamente legal. Para impedir esa mutación se necesita Object.freeze (y sigue siendo superficial).",
  },
];
