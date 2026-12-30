import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "memo-comparaciones-find-en-map",
    kind: "predecir",
    concepts: ["algo.complejidad", "js.metodos-array"],
    difficulty: "base",
    prompt:
      "Cada pedido busca a su cliente con find, que recorre el array desde el principio y se detiene al encontrarlo. Contamos cuántas veces se compara un id. ¿Qué imprime?",
    code: code("js", `
const clientes = [1, 2, 3, 4, 5].map((id) => ({ id }));
const pedidos = [{ cliente: 5 }, { cliente: 5 }, { cliente: 1 }, { cliente: 3 }];

let comparaciones = 0;
for (const p of pedidos) {
  clientes.find((c) => {
    comparaciones++;
    return c.id === p.cliente;
  });
}
console.log(comparaciones);
`),
    options: opts("4", "9", "14", "20"),
    correct: "c",
    explanation:
      "find se detiene en cuanto el callback devuelve true. Para el cliente 5 hace 5 comparaciones (dos veces: 10), para el 1 hace 1 y para el 3 hace 3: 10 + 1 + 3 = 14. El coste depende de DÓNDE esté cada cliente, y en el peor caso es pedidos × clientes (20 aquí). Con muchos pedidos y muchos clientes ese producto es lo que duele; un Map por id convertiría cada búsqueda en un acceso directo.",
  },
  {
    id: "memo-sort-orden-por-defecto",
    kind: "predecir",
    concepts: ["algo.complejidad", "js.metodos-array"],
    difficulty: "trampa",
    prompt: "Ordenar una lista de precios. ¿Qué imprime?",
    code: code("js", `
const precios = [10, 9, 1, 100];
const sinComparador = precios.toSorted().join(",");
const conComparador = precios.toSorted((a, b) => a - b).join(",");
console.log(sinComparador + "|" + conComparador);
`),
    options: opts(
      "1,9,10,100|1,9,10,100",
      "1,10,100,9|1,9,10,100",
      "100,10,9,1|1,9,10,100",
      "1,10,100,9|100,10,9,1",
    ),
    correct: "b",
    explanation:
      "Sin comparador, sort (y toSorted) convierte los elementos a cadenas y las compara por unidades de código UTF-16: \"1\" < \"10\" < \"100\" < \"9\". Para ordenar números hay que pasar un comparador, y (a, b) => a - b los ordena de menor a mayor.",
  },
  {
    id: "memo-sort-muta-el-array",
    kind: "predecir",
    concepts: ["algo.complejidad", "js.metodos-array"],
    difficulty: "trampa",
    prompt:
      "Un componente \"ordena para mostrar\" la lista que recibió por props. ¿Qué imprime?",
    code: code("js", `
const lista = [3, 1, 2];
const copia = lista.sort((a, b) => a - b);
const otra = lista.toSorted((a, b) => b - a);
console.log((copia === lista) + "|" + lista.join("") + "|" + otra.join(""));
`),
    options: opts("false|312|321", "false|123|321", "true|312|321", "true|123|321"),
    correct: "d",
    explanation:
      "sort ordena el array original en su sitio y devuelve la MISMA referencia (copia === lista). Ordenar props o estado con sort es mutarlos. toSorted devuelve una copia ordenada y deja el original como está, así que otra es [3, 2, 1] y lista ya es [1, 2, 3] por el sort anterior.",
  },
  {
    id: "memo-claves-objeto",
    kind: "predecir",
    concepts: ["fp.memoizacion", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Una memoización ingenua usa el primer argumento como clave de un Map. ¿Qué imprime?",
    code: code("js", `
let llamadas = 0;
function memoizar(fn) {
  const cache = new Map();
  return (x) => {
    if (!cache.has(x)) cache.set(x, fn(x));
    return cache.get(x);
  };
}

const area = memoizar(({ w, h }) => {
  llamadas++;
  return w * h;
});

const medidas = { w: 2, h: 3 };
console.log(area({ w: 2, h: 3 }), area({ w: 2, h: 3 }), area(medidas), area(medidas), llamadas);
`),
    options: opts("6 6 6 6 1", "6 6 6 6 2", "6 6 6 6 3", "6 6 6 6 4"),
    correct: "c",
    explanation:
      "Un Map compara las claves de tipo objeto por identidad, no por contenido. Los dos literales { w: 2, h: 3 } son objetos distintos: dos fallos de caché. Luego medidas se calcula una vez y la segunda llamada con el mismo objeto acierta. Total: 3 cálculos. Si quieres que dos objetos \"iguales\" compartan caché necesitas construir una clave a partir del contenido (con sus propios riesgos).",
  },
  {
    id: "memo-funcion-impura",
    kind: "predecir",
    concepts: ["fp.memoizacion"],
    difficulty: "trampa",
    prompt:
      "Se memoiza una función que no es pura: depende de un contador externo. ¿Qué imprime?",
    code: code("js", `
function memoizar(fn) {
  const cache = new Map();
  return (x) => {
    if (!cache.has(x)) cache.set(x, fn(x));
    return cache.get(x);
  };
}

let contador = 0;
const siguiente = () => ++contador;
const memoizada = memoizar(siguiente);

console.log(memoizada("a") + " " + memoizada("a") + " " + siguiente() + " " + memoizada("a"));
`),
    options: opts("1 2 3 4", "1 1 2 1", "1 1 2 2", "1 1 1 1"),
    correct: "b",
    explanation:
      "La primera llamada con la clave \"a\" ejecuta siguiente (devuelve 1) y guarda ese 1; la segunda lo reutiliza. Luego siguiente() directo devuelve 2, y la memoizada sigue devolviendo el 1 guardado. Memoizar una función que no es pura congela el resultado de la primera llamada: la caché devuelve respuestas que ya no son ciertas.",
  },
  {
    id: "memo-lru-orden-insercion",
    kind: "predecir",
    concepts: ["fp.memoizacion", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Un Map recuerda el orden de inserción de sus claves. Una caché con límite de 2 entradas usa ese orden para decidir qué expulsar: la primera clave del Map es la \"menos reciente\". ¿Qué imprime?",
    code: code("js", `
const cache = new Map();
const MAX = 2;

function guardar(clave, valor) {
  cache.delete(clave);
  cache.set(clave, valor);
  if (cache.size > MAX) cache.delete(cache.keys().next().value);
}
function leer(clave) {
  if (!cache.has(clave)) return undefined;
  const valor = cache.get(clave);
  guardar(clave, valor);
  return valor;
}

guardar("a", 1);
guardar("b", 2);
leer("a");
guardar("c", 3);
console.log([...cache.keys()].join(","));
`),
    options: opts("b,c", "a,b", "c", "a,c"),
    correct: "d",
    explanation:
      "Tras guardar a y b, el orden es a,b. Leer a la \"refresca\": se borra y se vuelve a insertar, y el orden pasa a ser b,a. Al guardar c el tamaño llega a 3 y se expulsa la primera clave, b (la usada hace más tiempo). Quedan a y c. Sin la relectura de a habría salido b,c.",
  },
  {
    id: "memo-fibonacci-llamadas",
    kind: "predecir",
    concepts: ["fp.memoizacion", "algo.complejidad"],
    difficulty: "base",
    prompt:
      "Dos versiones de Fibonacci cuentan cuántas veces entran en la función. ¿Qué imprime?",
    code: code("js", `
let sinCache = 0;
function fibA(n) {
  sinCache++;
  return n < 2 ? n : fibA(n - 1) + fibA(n - 2);
}

let conCache = 0;
const memo = new Map();
function fibB(n) {
  conCache++;
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const valor = fibB(n - 1) + fibB(n - 2);
  memo.set(n, valor);
  return valor;
}

console.log(fibA(10) + " " + fibB(10) + " " + sinCache + " " + conCache);
`),
    options: opts("55 55 177 11", "55 55 55 10", "55 55 177 19", "55 55 89 19"),
    correct: "c",
    explanation:
      "Sin caché, las llamadas se repiten: fib(10) entra 177 veces en la función porque calcula una y otra vez los mismos subproblemas. Con caché, cada n entre 2 y 10 se calcula una sola vez; cada cálculo hace dos llamadas y las que acierta devuelven al instante. En total 19 entradas: el número de llamadas crece linealmente con n en lugar de explotar. Es memoización con una caché con clave n.",
  },
  {
    id: "memo-nan-claves",
    kind: "predecir",
    concepts: ["algo.complejidad", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Una función que busca un valor devuelve NaN con entradas inválidas, y se usa como clave de caché. ¿Qué imprime?",
    code: code("js", `
const valor = Number("no es un número");
const cache = new Map([[valor, "guardado"]]);

console.log(
  (valor === valor) + "|" +
  [valor].includes(valor) + "|" +
  new Set([valor, Number("x")]).size + "|" +
  cache.get(NaN),
);
`),
    options: opts(
      "false|false|2|undefined",
      "false|true|1|guardado",
      "true|true|1|guardado",
      "false|true|2|guardado",
    ),
    correct: "b",
    explanation:
      "NaN no es igual a sí mismo con ===, pero Map, Set e includes usan el algoritmo SameValueZero, que trata todos los NaN como iguales: includes devuelve true, el Set solo guarda un NaN y el Map encuentra la entrada. Es la única diferencia entre === y SameValueZero: +0 y -0 se consideran iguales en ambos.",
  },
  {
    id: "memo-includes-vs-set",
    kind: "opcion",
    concepts: ["algo.complejidad", "js.map-set"],
    difficulty: "base",
    prompt:
      "Tienes un array de 20 000 ids prohibidos y filtras con él una lista de 20 000 elementos: `items.filter((i) => prohibidos.includes(i.id))`. ¿Qué cambio es el que de verdad ataca el problema?",
    options: opts(
      "Cambiar filter por un bucle for: los bucles for siempre son más rápidos que los métodos de array.",
      "Envolver la llamada en useMemo: así la búsqueda deja de ser lineal.",
      "Crear `const set = new Set(prohibidos)` una vez, fuera del filter, y usar `set.has(i.id)`: sustituye un recorrido del array por búsqueda en un Set.",
      "Usar `prohibidos.indexOf(i.id) !== -1` en lugar de includes.",
    ),
    correct: "c",
    explanation:
      "includes recorre el array: con n elementos y n búsquedas el trabajo crece como n × n. La especificación exige que Set.has sea, de media, más rápido que mirar casi todos los elementos (sublineal), así que construir el Set una vez y consultarlo n veces deja el trabajo en torno a n. Cambiar filter por for o includes por indexOf no cambia el crecimiento, y useMemo solo evita repetir el cálculo entre renderizados: no hace que cada búsqueda sea mejor. Y como siempre: medir antes de afirmar cuánto se gana.",
  },
  {
    id: "memo-weakmap-cuando",
    kind: "opcion",
    concepts: ["fp.memoizacion", "js.map-set"],
    difficulty: "trampa",
    prompt:
      "Memoizas con una caché cuya clave es un objeto (por ejemplo, un nodo o un objeto de configuración que se crea y se descarta durante la sesión). ¿Qué afirmación sobre usar WeakMap en lugar de Map es correcta?",
    options: opts(
      "Con WeakMap la caché se vacía sola a los pocos segundos, sin importar si el objeto sigue en uso.",
      "Con WeakMap, las entradas dejan de impedir que el objeto clave sea recogido por el recolector de basura; a cambio no puedes recorrerlo ni preguntar su tamaño.",
      "WeakMap admite cualquier tipo de clave, incluidas cadenas y números, y solo se diferencia de Map en que es más rápido.",
      "WeakMap es la solución para limitar una caché a N entradas, porque expulsa las más antiguas.",
    ),
    correct: "b",
    explanation:
      "Las claves de un WeakMap tienen que ser objetos (o símbolos no registrados) y se mantienen \"débilmente\": que estén en el WeakMap no impide que se recojan, y entonces el valor asociado también puede liberarse. Por eso no se puede enumerar ni tiene size: el contenido dependería del estado del recolector. No tiene política de expulsión ni temporizador, y cuándo se libera algo lo decide el motor (no se debe depender de ello).",
  },
  {
    id: "memo-usememo-no-es-memoize",
    kind: "opcion",
    concepts: ["fp.memoizacion", "algo.complejidad"],
    difficulty: "trampa",
    prompt:
      "Un compañero dice: \"ya tenemos memoización: está todo envuelto en useMemo\". ¿Qué es cierto sobre useMemo en comparación con la función memoize que acabas de escribir?",
    options: opts(
      "useMemo es la misma caché con clave por argumentos, compartida por todos los componentes de la aplicación.",
      "useMemo garantiza que la función no se vuelva a ejecutar mientras el componente esté montado.",
      "useMemo acelera el primer renderizado del componente, porque calcula el valor antes de pintar.",
      "useMemo guarda el resultado para las dependencias del renderizado anterior de ese componente y React lo compara con Object.is; no es una caché general indexada por argumentos, y React puede descartar el valor, así que es solo una optimización.",
    ),
    correct: "d",
    explanation:
      "La documentación de React explica que useMemo compara cada dependencia con su valor del renderizado anterior usando Object.is, que solo debes apoyarte en él como optimización (React podría descartar el valor en caché) y que no hace más rápido el primer renderizado. No es una caché global por argumentos como la de la lección. Y como compara con Object.is, un objeto o array nuevo en cada render como dependencia anula el efecto.",
  },
];
