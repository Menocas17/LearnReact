import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "efecto-html-servidor",
    kind: "opcion",
    concepts: ["react.no-necesitas-efecto"],
    difficulty: "base",
    prompt:
      "Este componente guarda en estado una lista que se puede calcular a partir de sus props. ¿Qué HTML devuelve `renderToStaticMarkup(<Lista items={[\"ab\", \"cd\"]} filtro=\"a\" />)`, es decir, el render que se hace en el servidor?",
    code: code("tsx", `
function Lista({ items, filtro }) {
  const [visibles, setVisibles] = useState([]);

  useEffect(() => {
    setVisibles(items.filter((i) => i.includes(filtro)));
  }, [items, filtro]);

  return (
    <ul>
      {visibles.map((i) => <li key={i}>{i}</li>)}
    </ul>
  );
}
`),
    options: opts(
      "`<ul><li>ab</li><li>cd</li></ul>`",
      "`<ul></ul>`",
      "`<ul><li>ab</li></ul>`",
      "Lanza un error: no se puede llamar a `setVisibles` desde un efecto",
    ),
    correct: "b",
    explanation:
      "Los efectos no se ejecutan durante el render en servidor, así que `visibles` sigue siendo `[]` (su valor inicial) y el HTML sale con la lista vacía. En el navegador pasa algo parecido a cámara lenta: el primer render pinta la lista vacía, el efecto llama a `setVisibles` y hace falta un segundo render para mostrar `ab`. Calcular `items.filter(...)` directamente en el cuerpo del componente da `<ul><li>ab</li></ul>` ya en el primer render.",
  },
  {
    id: "efecto-primer-render-viejo",
    kind: "predecir",
    concepts: ["react.no-necesitas-efecto"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro (sin React) de lo que ocurre cuando un valor derivado se copia a un estado desde un efecto: `render` es lo que se pinta y `efecto` es lo que React ejecuta después de pintar. Cada render empuja a `pantalla` lo que ve el usuario. ¿Qué imprime?",
    code: code("js", `
let completo = ""; // como useState("")
const pantalla = [];

function render() {
  pantalla.push(completo);
}
function efecto(nombre) {
  completo = nombre.toUpperCase(); // como setCompleto(...)
}

render();       // primer render
efecto("ana");  // el efecto corrige el estado...
render();       // ...y eso provoca un segundo render
console.log(pantalla.join("|"));
`),
    options: opts("ANA|ANA", "ANA", "|ANA", "ana|ANA"),
    correct: "c",
    explanation:
      "El primer render se pinta con el estado inicial (cadena vacía) y solo el segundo ve el valor corregido por el efecto. Es el coste de copiar a estado algo que se puede calcular: un render de más y un fotograma con un valor desfasado. Con `const completo = nombre.toUpperCase()` en el cuerpo del componente, el primer render ya sería `ANA`.",
  },
  {
    id: "efecto-aviso-al-montar",
    kind: "opcion",
    concepts: ["react.no-necesitas-efecto"],
    difficulty: "trampa",
    prompt:
      "Una ficha de producto muestra un aviso \"añadido al carrito\" cuando `producto.enCarrito` es verdadero. El usuario abre la ficha de un producto que ya estaba en el carrito y no pulsa nada. Sin StrictMode (producción), ¿cuántas veces se llama a `avisar`?",
    code: code("tsx", `
function Producto({ producto, avisar }) {
  useEffect(() => {
    if (producto.enCarrito) {
      avisar(\`\${producto.nombre} añadido al carrito\`);
    }
  }, [producto]);

  return <h2>{producto.nombre}</h2>;
}
`),
    options: opts(
      "Una vez, al mostrarse la ficha: el efecto corre porque el componente se mostró, no porque el usuario pulsara \"Añadir\"",
      "Ninguna: `avisar` solo se llama cuando `enCarrito` cambia de falso a verdadero",
      "Una vez por cada render, aunque `producto` no cambie",
      "Dos veces: React siempre ejecuta cada efecto dos veces al montar",
    ),
    correct: "a",
    explanation:
      "Un efecto corre cuando el componente aparece en pantalla y cuando cambian sus dependencias, no solo cuando \"cambia\" un valor: al montar, `enCarrito` ya es verdadero y el aviso sale sin que nadie haya pulsado nada (pasaría también al recargar o al volver con el botón Atrás). Un aviso causado por un clic es un evento y debe vivir en el manejador del botón. La doble ejecución al montar es solo de desarrollo con StrictMode.",
  },
  {
    id: "efecto-reset-con-key",
    kind: "opcion",
    concepts: ["react.no-necesitas-efecto"],
    difficulty: "trampa",
    prompt:
      "El usuario ha escrito el borrador `xx` en la ficha del usuario 1 y selecciona el usuario 2. Esta versión resetea el borrador con un efecto. ¿Qué pares `userId:borrador` ve el cuerpo de `Perfil` al renderizar, en orden, tras el cambio?",
    code: code("tsx", `
function Perfil({ userId }) {
  const [borrador, setBorrador] = useState("");
  // El cuerpo del componente registra: userId + ":" + borrador
  useEffect(() => {
    setBorrador("");
  }, [userId]);
  // ...
}

// <Perfil userId={1} />  ->  <Perfil userId={2} />
`),
    options: opts(
      "Solo `2:`",
      "`1:xx` y después `2:`",
      "`2:` y después `2:xx`",
      "`2:xx` y después `2:`",
    ),
    correct: "d",
    explanation:
      "Al cambiar la prop, el componente (que sigue en la misma posición del árbol, así que conserva su estado) renderiza primero con el userId nuevo y el borrador viejo (`2:xx`) y solo después de ese commit el efecto lo pone a vacío y provoca un segundo render (`2:`). Si `Perfil` recibe `key={userId}`, React lo trata como otro componente: no ve nunca `2:xx`, solo `2:`, y además crea un nodo DOM nuevo.",
  },
  {
    id: "efecto-carrera-sin-limpieza",
    kind: "predecir",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de un efecto SIN limpieza que se ejecuta con `id = 1` y luego con `id = 2`; la respuesta del primero tarda más. ¿Qué imprime?",
    code: code("js", `
let pantalla = "Cargando…";
const pedirPerfil = (id, ms) =>
  new Promise((ok) => setTimeout(() => ok("perfil " + id), ms));

function efecto(id, ms) {
  pedirPerfil(id, ms).then((p) => {
    pantalla = p;
  });
}

efecto(1, 40); // render con id = 1
efecto(2, 10); // el usuario cambia a id = 2
setTimeout(() => console.log(pantalla), 80);
`),
    options: opts("perfil 1", "perfil 2", "Cargando…", "perfil 1\nperfil 2"),
    correct: "a",
    explanation:
      "Las respuestas llegan en orden inverso al de las peticiones: primero la del 2 (10 ms) y después la del 1 (40 ms), que sobrescribe `pantalla`. Gana la última en llegar, no la última en pedirse: una condición de carrera. La pantalla muestra el perfil 1 aunque la selección actual sea el 2.",
  },
  {
    id: "efecto-ignore-orden",
    kind: "predecir",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro del patrón del flag `ignore`. Cada \"render\" lanza su efecto y, antes del siguiente, React llama a la limpieza del anterior. Las respuestas llegan en orden 3, 1, 2. ¿Qué imprime?",
    code: code("js", `
const pedir = (id, ms) =>
  new Promise((ok) => setTimeout(() => ok("perfil " + id), ms));

function efecto(id, ms) {
  let ignore = false;
  pedir(id, ms).then((p) => {
    console.log((ignore ? "ignora " : "aplica ") + p);
  });
  return () => {
    ignore = true;
  };
}

const limpiar1 = efecto(1, 30);
limpiar1();
const limpiar2 = efecto(2, 50);
limpiar2();
efecto(3, 10); // el efecto vigente
`),
    options: opts(
      "aplica perfil 3\naplica perfil 1\naplica perfil 2",
      "ignora perfil 1\nignora perfil 2\naplica perfil 3",
      "aplica perfil 3\nignora perfil 1\nignora perfil 2",
      "aplica perfil 1\naplica perfil 2\naplica perfil 3",
    ),
    correct: "c",
    explanation:
      "Cada efecto tiene su propia variable `ignore`, capturada por su closure. Las limpiezas de los efectos 1 y 2 la pusieron a `true`, así que cuando sus respuestas llegan (después de la del 3) se ignoran. Solo la respuesta del efecto vigente, el 3, se aplica, y sale primero porque es la más rápida. Fíjate en que la limpieza no cancela nada: solo evita que una respuesta obsoleta toque el estado.",
  },
  {
    id: "efecto-abort-error",
    kind: "predecir",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "base",
    prompt:
      "Se aborta una petición `fetch` con un `AbortController` justo después de lanzarla (en Node 22, como en el navegador). ¿Qué imprime?",
    code: code("js", `
const controlador = new AbortController();

fetch("http://127.0.0.1:9/lento", { signal: controlador.signal })
  .catch((error) => console.log("error:", error.name));

controlador.abort();
console.log("abortada:", controlador.signal.aborted);
`),
    options: opts(
      "error: AbortError\nabortada: true",
      "abortada: true\nerror: AbortError",
      "abortada: true",
      "abortada: false\nerror: AbortError",
    ),
    correct: "b",
    explanation:
      "`abort()` marca la señal como abortada de forma síncrona (`aborted` es `true` al instante) y la promesa de `fetch` se rechaza de forma asíncrona con un `DOMException` de nombre `AbortError`, así que el `catch` imprime después. Por eso, en una limpieza de efecto que aborta, el `catch` debe distinguir `AbortError` (esperado, no se muestra al usuario) de un fallo real.",
  },
  {
    id: "efecto-404-no-rechaza",
    kind: "predecir",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "trampa",
    prompt:
      "Un servidor local responde siempre con el estado 404. ¿Qué imprime este código (Node 22)?",
    code: code("js", `
import http from "node:http";

const servidor = http
  .createServer((req, res) => {
    res.statusCode = 404;
    res.end("no existe");
  })
  .listen(0, async () => {
    const { port } = servidor.address();
    try {
      const respuesta = await fetch("http://127.0.0.1:" + port + "/");
      console.log("resuelve", respuesta.status, respuesta.ok);
    } catch (e) {
      console.log("rechaza", e.name);
    }
    servidor.closeAllConnections();
    servidor.close();
  });
`),
    options: opts(
      "rechaza TypeError",
      "rechaza AbortError",
      "resuelve 404 true",
      "resuelve 404 false",
    ),
    correct: "d",
    explanation:
      "`fetch` solo rechaza cuando la petición falla (red caída, URL mal formada, aborto). Un 404 o un 500 son respuestas válidas y la promesa se resuelve con `ok === false`. Quien carga datos en un efecto debe comprobar `respuesta.ok` y lanzar el error él mismo; si no, un 404 acaba en `setDatos` como si fueran datos.",
  },
  {
    id: "efecto-strictmode-doble",
    kind: "opcion",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "base",
    prompt:
      "En desarrollo, con `<StrictMode>`, el panel de red muestra DOS peticiones al abrir una ficha cuyo efecto hace `fetch` con limpieza (flag `ignore`). ¿Qué está pasando?",
    options: opts(
      "Un bug de React: hay que quitar StrictMode para que el efecto corra una sola vez",
      "Es lo esperado en desarrollo: React monta, ejecuta la limpieza y vuelve a montar el efecto para comprobar que la limpieza funciona; la primera respuesta se ignora y en producción hay una sola petición",
      "Que al efecto le falta el array de dependencias",
      "React cancela automáticamente la primera petición de la red",
    ),
    correct: "b",
    explanation:
      "En desarrollo y con StrictMode, React ejecuta un ciclo extra de setup, limpieza y setup al montar para destapar efectos sin limpieza. Con el flag `ignore` la primera respuesta no llega al estado, y en producción solo hay una petición. React no cancela nada por ti: si quieres que la primera petición se corte en la red, la limpieza debe llamar a `abort()`.",
  },
  {
    id: "efecto-cual-si",
    kind: "opcion",
    concepts: ["react.no-necesitas-efecto"],
    difficulty: "base",
    prompt: "¿Cuál de estos casos SÍ es un buen uso de `useEffect`?",
    options: opts(
      "Guardar en estado `total` cada vez que cambian `precio` y `cantidad`",
      "Poner a vacío el comentario cada vez que cambia el `userId` de la ficha",
      "Mantener `document.title` igual que el nombre de la sala abierta, porque el título de la pestaña vive fuera de React",
      "Llamar a `onGuardado(datos)` del padre cuando el usuario pulsa el botón Guardar",
    ),
    correct: "c",
    explanation:
      "Un efecto sirve para sincronizar el componente con algo que está fuera de React (el título del documento, una conexión, un widget, la red). `total` se calcula al renderizar, el reseteo por `userId` se resuelve con `key` y avisar al padre tras un clic se hace en el manejador del clic.",
  },
  {
    id: "efecto-ignore-no-deduplica",
    kind: "opcion",
    concepts: ["react.fetch-en-efectos"],
    difficulty: "trampa",
    prompt:
      "Un componente carga datos en un efecto con el flag `ignore` en la limpieza. ¿Cuál de estos problemas NO resuelve por sí solo ese flag?",
    options: opts(
      "Que dos componentes de la misma pantalla pidan la misma URL y cada uno haga su propia petición",
      "Que la respuesta de un `id` anterior llegue tarde y se pinte sobre el `id` actual",
      "Que la respuesta llegue después de que el usuario haya cambiado de ficha",
      "Que se escriba en el estado con la respuesta de una petición ya obsoleta",
    ),
    correct: "a",
    explanation:
      "El flag descarta respuestas obsoletas de ese efecto, nada más. Dos componentes que montan el mismo efecto hacen dos peticiones, sin caché compartida, sin deduplicar y sin precarga. Esa es parte de la razón por la que existen mecanismos de datos con caché en los frameworks y en bibliotecas de cliente: la lista de problemas que la propia documentación de React da para el fetch en efectos.",
  },
];
