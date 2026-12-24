import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "react-inmutable-misma-referencia",
    kind: "opcion",
    concepts: ["react.estado-inmutable"],
    difficulty: "base",
    prompt:
      "En DevBoard, tras pulsar «Marcar» el contador de tareas hechas del mismo componente no cambia; sí cambia más tarde, al escribir algo en otro campo de ese componente. El handler es este. ¿Qué explica el síntoma?",
    code: code("tsx", `
function marcarHecha(id: number) {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea) return;
  tarea.hecha = true;
  setTareas(tareas);
}
`),
    options: opts(
      "setTareas es asíncrona: el cambio se aplica cuando acaba el ciclo de eventos y hay que esperar un poco",
      "setTareas recibe el mismo array que ya tiene el estado: Object.is(anterior, nuevo) es true, React no ve un cambio y no re-renderiza; el objeto sí se modificó, y por eso el cambio aparece en el siguiente render que provoque otra cosa",
      "React compara el contenido en profundidad y las dos listas le parecen iguales",
      "Falta una dependencia en un useEffect que sincronice el contador",
    ),
    correct: "b",
    explanation:
      "Mutar `tarea.hecha` cambia el objeto, pero React solo se entera de lo que le pasas a `set`: si el valor es idéntico al actual según `Object.is`, se salta el re-render (react.dev, useState). Ejecutado con React 19.3: tras el clic, el texto del componente seguía mostrando `false` sin renderizado extra; al copiar el array con otro botón, apareció `true`, porque el objeto ya estaba mutado. Ni setTareas es asíncrona en ese sentido ni React compara en profundidad.",
  },
  {
    id: "react-inmutable-referencias",
    kind: "predecir",
    concepts: ["react.estado-inmutable"],
    difficulty: "base",
    prompt:
      "Esto es JavaScript puro, sin React: es exactamente la comparación que React hace con el valor que le pasas a `set`. ¿Qué imprime?",
    code: code("js", `
const tareas = [{ id: 1, hecha: false }];

const mismas = tareas;
mismas.push({ id: 2, hecha: false });
console.log(Object.is(tareas, mismas));

const nuevas = [...tareas, { id: 3, hecha: false }];
console.log(Object.is(tareas, nuevas));
console.log(tareas.length + " " + nuevas.length);
`),
    options: opts(
      "true\ntrue\n2 3",
      "false\nfalse\n1 3",
      "true\nfalse\n2 3",
      "false\ntrue\n2 2",
    ),
    correct: "c",
    explanation:
      "`mismas` y `tareas` son el mismo array: el `push` lo modifica (ahora tiene 2 elementos) y `Object.is` da true. El spread crea un array distinto con los dos elementos más el nuevo: `Object.is` da false y mide 3. Para React, el segundo es un valor nuevo y el primero es 'lo mismo que ya tenía'.",
  },
  {
    id: "react-inmutable-copia-superficial",
    kind: "predecir",
    concepts: ["react.estado-inmutable"],
    difficulty: "trampa",
    prompt: "Copiar un array con spread no copia sus objetos. ¿Qué imprime este código?",
    code: code("js", `
const antes = [{ id: 1, hecha: false }, { id: 2, hecha: false }];

const copia = [...antes];
copia[0].hecha = true;
console.log(copia === antes);
console.log(antes[0].hecha);

const bien = antes.map((t) => (t.id === 2 ? { ...t, hecha: true } : t));
console.log(bien[0] === antes[0]);
console.log(bien[1] === antes[1]);
console.log(antes[1].hecha);
`),
    options: opts(
      "false\ntrue\ntrue\nfalse\nfalse",
      "false\nfalse\ntrue\nfalse\nfalse",
      "true\ntrue\ntrue\ntrue\ntrue",
      "false\ntrue\nfalse\nfalse\ntrue",
    ),
    correct: "a",
    explanation:
      "El spread es una copia superficial: `copia` es otro array, pero contiene los mismos objetos, así que `copia[0].hecha = true` también cambia `antes[0]`. Con `map`, la tarea 1 se devuelve tal cual (misma referencia: true) y la tarea 2 se sustituye por una copia con el cambio (referencia distinta: false), y la original queda intacta (`antes[1].hecha` sigue en false). Es el patrón de react.dev: copiar desde el punto que cambia hasta la raíz, y compartir el resto.",
  },
  {
    id: "react-inmutable-anidado",
    kind: "opcion",
    concepts: ["react.estado-inmutable"],
    difficulty: "base",
    prompt:
      "El estado de un perfil es `{ nombre: \"Ana\", direccion: { ciudad: \"Lima\", cp: \"15001\" } }`. ¿Qué llamada cambia la ciudad a Quito sin mutar nada y sin perder los demás datos?",
    options: opts(
      "setPerfil({ ...perfil, ciudad: \"Quito\" })",
      "perfil.direccion.ciudad = \"Quito\"; setPerfil({ ...perfil })",
      "setPerfil({ direccion: { ciudad: \"Quito\" } })",
      "setPerfil({ ...perfil, direccion: { ...perfil.direccion, ciudad: \"Quito\" } })",
    ),
    correct: "d",
    explanation:
      "Hay que copiar cada nivel desde el que cambia hasta la raíz: un `direccion` nuevo (con `cp` copiado) dentro de un perfil nuevo (con `nombre` copiado). La a añade una propiedad `ciudad` en la raíz y deja la dirección como estaba. La b crea un perfil nuevo pero muta el objeto `direccion`, que sigue compartido con el estado anterior. La c pierde `nombre` y `cp`: `set` reemplaza el estado, no lo fusiona.",
  },
  {
    id: "react-inmutable-sort-muta",
    kind: "predecir",
    concepts: ["react.estado-inmutable"],
    difficulty: "trampa",
    prompt: "Ordenar el estado es una trampa clásica. ¿Qué imprime este código en Node 22?",
    code: code("js", `
const original = [3, 1, 2];

const a = original.toSorted();
console.log(original.join());

const b = [...original].sort();
console.log(original.join() + " " + b.join());

const c = original.sort();
console.log(c === original);
console.log(original.join());
`),
    options: opts(
      "1,2,3\n1,2,3 1,2,3\nfalse\n1,2,3",
      "3,1,2\n3,1,2 1,2,3\ntrue\n1,2,3",
      "3,1,2\n1,2,3 1,2,3\ntrue\n3,1,2",
      "3,1,2\n3,1,2 1,2,3\nfalse\n3,1,2",
    ),
    correct: "b",
    explanation:
      "`toSorted` (ES2023) devuelve una copia ordenada y no toca el original; `[...original].sort()` ordena la copia. Pero `sort()` sobre el propio array lo ordena en el sitio y devuelve ese mismo array: `c === original` es true y `original` queda en 1,2,3. En React, `setLista(lista.sort())` pasa la misma referencia (no hay re-render) y además muta el estado.",
  },
  {
    id: "react-inmutable-memo-mutado",
    kind: "opcion",
    concepts: ["react.estado-inmutable"],
    difficulty: "trampa",
    prompt:
      "`Fila` está envuelto en `memo` y recibe `tarea` como prop. Este handler copia el array antes de cambiar la tarea. Tras pulsar el botón, ¿qué muestra la fila de la primera tarea?",
    code: code("tsx", `
const Fila = memo(function Fila({ tarea }: { tarea: Tarea }) {
  return <li>{tarea.titulo}: {tarea.hecha ? "Hecha" : "Pendiente"}</li>;
});

function marcarPrimera() {
  const nuevas = [...tareas];
  nuevas[0].hecha = true;
  setTareas(nuevas);
}
`),
    options: opts(
      "Hecha: el array es nuevo, así que React vuelve a renderizar todas las filas",
      "Un error en la consola: no se pueden mutar objetos que están en un array copiado",
      "Pendiente: `memo` compara `tarea` con Object.is, es el mismo objeto de antes (mutado), y se salta esa fila aunque el padre sí se haya renderizado",
      "Hecha, pero solo en el siguiente render del padre; el primero muestra Pendiente",
    ),
    correct: "c",
    explanation:
      "El padre sí se renderiza (el array es nuevo), pero `memo` solo vuelve a renderizar `Fila` si alguna prop cambia según `Object.is`; la prop `tarea` es el mismo objeto de siempre, mutado por dentro. Ejecutado con React 19.3, la fila siguió mostrando Pendiente. La corrección es crear una tarea nueva para la fila que cambia: `map` con `{ ...t, hecha: true }`. (El detalle de `memo` es de la lección de memoización; aquí basta ver por qué la mutación lo rompe.)",
  },
  {
    id: "react-inmutable-set-reemplaza",
    kind: "opcion",
    concepts: ["react.estado-inmutable"],
    difficulty: "base",
    prompt:
      "El estado es `{ nombre: \"Ana\", edad: 30 }` y un botón ejecuta `setUsuario({ edad: 31 })`. ¿Cuál es el estado después?",
    options: opts(
      "`{ edad: 31 }`: el set reemplaza el valor, no lo fusiona con el anterior",
      "`{ nombre: \"Ana\", edad: 31 }`: React fusiona las propiedades nuevas con las anteriores",
      "`{ nombre: \"Ana\", edad: 30 }`: React ignora el valor porque falta `nombre`",
      "Un error de ejecución: el objeto pasado debe tener las mismas propiedades",
    ),
    correct: "a",
    explanation:
      "Con `useState`, `set` reemplaza el estado por lo que le pases; por eso se copia el resto con spread (`{ ...usuario, edad: 31 }`). Ejecutado con React 19.3, el componente mostró `{\"edad\":31}` tras el clic. No hay fusión ni error: tampoco las comprobaciones de tipos de TypeScript, que son aparte, cambian lo que pasa en ejecución.",
  },
  {
    id: "react-pureza-cual-es-pura",
    kind: "opcion",
    concepts: ["react.pureza"],
    difficulty: "base",
    prompt: "¿Cuál de estos componentes es puro, es decir, devuelve lo mismo para las mismas props y no cambia nada de fuera?",
    options: opts(
      "`let vistas = 0; function Contador() { vistas++; return <p>{vistas}</p>; }`",
      "`function Saludo({ nombre }) { return <p>{nombre} {Math.random()}</p>; }`",
      "`function Lista({ items }) { items.sort(); return <ul>{items.map(i => <li key={i}>{i}</li>)}</ul>; }`",
      "`function Lista({ items }) { const filas = []; for (const i of items) filas.push(<li key={i}>{i}</li>); return <ul>{filas}</ul>; }`",
    ),
    correct: "d",
    explanation:
      "La d crea el array `filas` durante el render y lo rellena: es mutación local, un objeto recién creado que nadie más conoce, y react.dev la considera perfectamente válida. La a modifica una variable que existía antes (y el resultado depende de cuántas veces se renderizó), la b da un resultado distinto con las mismas props (`Math.random`) y la c muta el array de props con `sort`.",
  },
  {
    id: "react-pureza-doble-render",
    kind: "predecir",
    concepts: ["react.pureza"],
    difficulty: "trampa",
    prompt:
      "En desarrollo, dentro de StrictMode, React llama dos veces a cada componente. Este código simula esa regla de forma muy simplificada (no es React). ¿Qué imprime?",
    code: code("js", `
let contador = 0;
function TarjetaImpura() {
  contador++;
  return "Tarjeta #" + contador;
}
function TarjetaPura({ numero }) {
  return "Tarjeta #" + numero;
}

// Simulación: llama dos veces y se queda con la última
function renderEnDesarrollo(componente, props) {
  componente(props);
  return componente(props);
}

console.log(renderEnDesarrollo(TarjetaImpura, {}));
console.log(renderEnDesarrollo(TarjetaImpura, {}));
console.log(renderEnDesarrollo(TarjetaPura, { numero: 1 }));
console.log(renderEnDesarrollo(TarjetaPura, { numero: 2 }));
`),
    options: opts(
      "Tarjeta #1\nTarjeta #2\nTarjeta #1\nTarjeta #2",
      "Tarjeta #1\nTarjeta #3\nTarjeta #1\nTarjeta #2",
      "Tarjeta #2\nTarjeta #4\nTarjeta #1\nTarjeta #2",
      "Tarjeta #2\nTarjeta #3\nTarjeta #1\nTarjeta #2",
    ),
    correct: "c",
    explanation:
      "La tarjeta impura avanza el contador en cada llamada: dos por render, así que muestra #2 y luego #4. Las puras dan lo mismo las veces que se las llame. Con React 19.3 y tres tarjetas impuras dentro de StrictMode se vio #2, #4 y #6 y, al re-renderizar, #8, #10 y #12; sin StrictMode, #1, #2, #3 y luego #4, #5, #6 (el número cambia en cada render aunque no haya doble llamada). StrictMode no crea el bug: lo hace visible.",
  },
  {
    id: "react-pureza-mutar-props",
    kind: "predecir",
    concepts: ["react.pureza", "react.estado-inmutable"],
    difficulty: "trampa",
    prompt:
      "Las props son de solo lectura por convención; aquí se simula con un array congelado. ¿Qué imprime este código?",
    code: code("js", `
const entrada = Object.freeze(["b", "a"]);

function ordenadaImpura(lista) {
  return lista.sort();
}
function ordenadaPura(lista) {
  const copia = [...lista];
  copia.sort();
  return copia;
}

try {
  ordenadaImpura(entrada);
} catch (e) {
  console.log(e.constructor.name);
}
console.log(ordenadaPura(entrada).join() + " " + entrada.join());
`),
    options: opts(
      "TypeError\na,b a,b",
      "TypeError\na,b b,a",
      "a,b\na,b a,b",
      "Error\nb,a b,a",
    ),
    correct: "b",
    explanation:
      "`sort` muta el array en el sitio, y un array congelado lo rechaza con un TypeError. `ordenadaPura` ordena una copia que ella misma ha creado (mutación local, válida) y devuelve el resultado sin tocar la entrada: `a,b` frente al original `b,a`.",
  },
  {
    id: "react-pureza-donde-efectos",
    kind: "opcion",
    concepts: ["react.pureza"],
    difficulty: "base",
    prompt:
      "Al pulsar «Guardar» hay que enviar un POST al servidor. ¿Dónde pone React ese efecto secundario en primer lugar?",
    options: opts(
      "En una variable de módulo que se comprueba en cada render",
      "En el cuerpo del componente, para que se ejecute siempre que se pinte",
      "Dentro de la función updater de `setEstado(prev => …)`, que es donde React ejecuta código de forma segura",
      "En el handler del clic o del envío del formulario: los handlers no necesitan ser puros y React no los llama dos veces",
    ),
    correct: "d",
    explanation:
      "Según react.dev, los efectos secundarios suelen ir en los event handlers; `useEffect` es el último recurso. El cuerpo del componente y los updaters tienen que ser puros porque React puede ejecutarlos más de una vez (y en StrictMode lo hace). Ejecutado con React 19.3 dentro de StrictMode, un handler de clic se llamó una sola vez y un updater, dos.",
  },
];
