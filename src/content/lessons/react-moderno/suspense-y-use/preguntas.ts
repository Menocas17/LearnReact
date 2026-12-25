import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "susp-limite-mas-cercano",
    kind: "opcion",
    concepts: ["react.suspense"],
    difficulty: "base",
    prompt:
      "`Resumen` es un componente normal con sus datos ya disponibles. `Actividad` llama a `use(promesa)` con una promesa que sigue pendiente. Montas `Ficha` (React 19). ¿Qué se ve en pantalla mientras la promesa está pendiente?",
    code: code("tsx", `
function Ficha() {
  return (
    <main>
      <h1>Proyecto</h1>
      <Suspense fallback={<p>Cargando todo...</p>}>
        <Resumen />
        <Suspense fallback={<p>Cargando actividad...</p>}>
          <Actividad />
        </Suspense>
      </Suspense>
    </main>
  );
}
`),
    options: opts(
      "Solo «Cargando todo...»: el límite externo es el que controla la página y sustituye todo lo que hay dentro",
      "«Proyecto», el contenido de `Resumen` y «Cargando actividad...»: muestra su fallback el límite `Suspense` más cercano por encima del componente que suspende",
      "«Proyecto» y «Cargando todo...»: `Resumen` se oculta porque comparte el límite externo con `Actividad`",
      "Nada: React no muestra nada hasta que todas las promesas de la página se resuelven",
    ),
    correct: "b",
    explanation:
      "Cuando un componente suspende, React busca hacia arriba el límite `Suspense` más cercano y enseña su `fallback` en lugar de los hijos de ese límite. Aquí el más cercano a `Actividad` es el interno, así que solo se sustituye `Actividad`; el `<h1>` queda fuera de cualquier límite y `Resumen` pertenece al externo, que no está suspendido. Comprobado ejecutando React 19.3 con un DOM simulado: el resultado es `Proyecto`, el resumen y el fallback interno. Si quitas el límite interno, `Resumen` y `Actividad` comparten límite y se sustituyen juntos por «Cargando todo...».",
  },
  {
    id: "susp-hermanos-aparecen-juntos",
    kind: "opcion",
    concepts: ["react.suspense"],
    difficulty: "trampa",
    prompt:
      "Dentro de un único `<Suspense fallback={<i>Cargando</i>}>` hay `Perfil` (lee la promesa A), `Pedidos` (lee la promesa B) y un `<p>Pie</p>`. La promesa A ya se resolvió; la B sigue pendiente. ¿Qué ve el usuario?",
    code: code("tsx", `
<Suspense fallback={<i>Cargando</i>}>
  <Perfil promesa={promesaA} />
  <Pedidos promesa={promesaB} />
  <p>Pie</p>
</Suspense>
`),
    options: opts(
      "`Perfil` y el pie, y «Cargando» solo donde irá `Pedidos`",
      "`Perfil` ya visible y «Cargando» sustituyendo únicamente a `Pedidos`",
      "Todo el contenido salvo `Pedidos`, porque el `<p>` no depende de ninguna promesa",
      "Solo «Cargando»: el límite trata a sus hijos como una unidad y todo aparece junto cuando A y B están resueltas",
    ),
    correct: "d",
    explanation:
      "Un límite `Suspense` revela su contenido como una unidad: mientras cualquiera de sus hijos suspende, se muestra el fallback en lugar de todos ellos, y cuando todo está listo aparecen a la vez. La documentación lo llama «revealing content together at once». Lo comprobamos con React 19.3: con A resuelta y B pendiente el texto es solo el fallback; al resolver B aparecen `Perfil`, `Pedidos` y el pie a la vez. Para que `Perfil` aparezca antes, cada uno necesita su propio límite.",
  },
  {
    id: "use-identidad-de-promesas",
    kind: "predecir",
    concepts: ["react.use"],
    difficulty: "trampa",
    prompt:
      "`use` exige que, entre dos renders, le llegue la MISMA promesa. Esta función hace de caché y las cuatro comparaciones son las que haría React (Object.is) entre renders. ¿Qué imprime?",
    code: code("js", `
const cache = new Map();
function cargar(id) {
  if (!cache.has(id)) cache.set(id, Promise.resolve("proyecto " + id));
  return cache.get(id);
}

console.log(cargar(1) === cargar(1));
console.log(cargar(1) === cargar(2));
console.log(cargar(1).then((p) => p) === cargar(1));
console.log(Promise.resolve(cargar(1)) === cargar(1));
`),
    options: opts(
      "true\nfalse\nfalse\ntrue",
      "true\nfalse\ntrue\ntrue",
      "true\nfalse\nfalse\nfalse",
      "true\ntrue\nfalse\ntrue",
    ),
    correct: "a",
    explanation:
      "La caché devuelve la misma instancia para el mismo `id` (true) y otra distinta para otro `id` (false). `.then(...)` siempre devuelve una promesa NUEVA, aunque la original esté en caché: por eso la documentación de `use` avisa de que `use(fetchData(url).then(...))` crea una promesa distinta en cada render (false). Por último, `Promise.resolve(p)` devuelve `p` misma cuando `p` ya es una promesa nativa (MDN), así que ahí sí hay identidad (true).",
  },
  {
    id: "use-simulacion-reintentos",
    kind: "predecir",
    concepts: ["react.use", "react.suspense"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro (no es React) del mecanismo: el «componente» lanza la promesa si está pendiente; el «límite» espera y reintenta, con un máximo de 5 intentos. `usar` hace de `use`. El componente A crea la promesa dentro de su cuerpo; el B la guarda en una caché. ¿Qué imprime?",
    code: code("js", `
function usar(p) {
  if (p.estado === "listo") return p.valor;
  if (!p.estado) {
    p.estado = "pendiente";
    p.then((v) => { p.estado = "listo"; p.valor = v; });
  }
  throw p;
}

async function montar(componente) {
  for (let intento = 1; intento <= 5; intento++) {
    try {
      return componente();
    } catch (e) {
      if (!(e instanceof Promise)) throw e;
      await e;
    }
  }
  return "sigue en el fallback";
}

let pedidos = 0;
const pedir = () => { pedidos++; return new Promise((ok) => setTimeout(() => ok("datos"), 1)); };

const A = () => usar(pedir());
console.log("A:", await montar(A), "pedidos =", pedidos);

pedidos = 0;
const guardada = {};
const B = () => usar((guardada.p ??= pedir()));
console.log("B:", await montar(B), "pedidos =", pedidos);
`),
    options: opts(
      "A: datos pedidos = 2\nB: datos pedidos = 1",
      "A: datos pedidos = 5\nB: datos pedidos = 5",
      "A: sigue en el fallback pedidos = 5\nB: datos pedidos = 1",
      "A: sigue en el fallback pedidos = 1\nB: datos pedidos = 1",
    ),
    correct: "c",
    explanation:
      "En A cada reintento ejecuta el cuerpo de nuevo, que llama a `pedir()` y crea una promesa nueva y pendiente: tras 5 intentos nunca vio una promesa ya resuelta (5 pedidos, sigue en el fallback). En B la primera ejecución guarda la promesa; el segundo intento recibe la misma instancia, ya marcada como lista, y lee el valor sin volver a suspender (1 pedido). Es una simulación del mecanismo, no React: React reintenta cuando la promesa se resuelve y los contadores exactos pueden variar, pero el efecto de crear una promesa por intento es el mismo que comprobamos con React 19.3 en la pregunta siguiente.",
  },
  {
    id: "use-promesa-nueva-en-cada-render",
    kind: "opcion",
    concepts: ["react.use"],
    difficulty: "trampa",
    prompt:
      "En React 19, `Ficha` está dentro de un `<Suspense fallback={<p>Cargando...</p>}>` y se monta sin más cambios. La promesa se resuelve a los 5 ms. ¿Qué verá el usuario pasados 200 ms?",
    code: code("tsx", `
function Ficha() {
  const nombre = use(new Promise((ok) => setTimeout(() => ok("Ana"), 5)));
  return <h1>{nombre}</h1>;
}
`),
    options: opts(
      "«Ana»: a los 5 ms la promesa se resuelve y React la lee, como con cualquier promesa",
      "Seguirá en «Cargando...»: cada reintento ejecuta `Ficha` otra vez, que crea una promesa nueva y pendiente, así que nunca llega a leer una resuelta",
      "Un error de React que sustituye la pantalla, porque `use` no acepta promesas creadas en el render",
      "«Ana», pero el fallback parpadeará en cada render posterior",
    ),
    correct: "b",
    explanation:
      "React no guarda nada de un componente que suspende antes de montarse: cuando la promesa se resuelve, vuelve a ejecutar `Ficha` desde cero, y ese render crea OTRA promesa pendiente. Comprobado con React 19.3: tras 1,5 s y varios reintentos el DOM sigue mostrando el fallback y no se lanza ningún error. La documentación de `use` exige promesas estables entre renders: de una caché, de un framework, o creadas fuera del render (en un manejador, en un loader o en un Server Component).",
  },
  {
    id: "use-dentro-de-try-catch",
    kind: "opcion",
    concepts: ["react.use", "react.suspense"],
    difficulty: "trampa",
    prompt:
      "Alguien envuelve `use` en un `try/catch` para «manejar errores». La promesa es válida, estable, está pendiente y acabará resolviéndose bien. El componente está dentro de un `<Suspense fallback={<p>Cargando...</p>}>`. ¿Qué ve el usuario, primero y después de que la promesa se resuelva?",
    code: code("tsx", `
function Ficha({ promesa }) {
  try {
    const proyecto = use(promesa);
    return <h1>{proyecto.nombre}</h1>;
  } catch {
    return <p>No se pudo cargar</p>;
  }
}
`),
    options: opts(
      "Primero «Cargando...» y después el nombre del proyecto: el `catch` solo se ejecuta si la promesa se rechaza",
      "Primero «Cargando...» y después «No se pudo cargar», porque React vuelve a renderizar y entonces falla",
      "Un error de compilación: `use` está prohibido dentro de un `try`",
      "«No se pudo cargar» desde el primer momento, y sigue así aunque la promesa se resuelva",
    ),
    correct: "d",
    explanation:
      "Cuando la promesa está pendiente, `use` interrumpe el render lanzando una excepción interna; el `catch` la captura, el componente devuelve su propio resultado y React nunca se entera de que hay algo que esperar: ni fallback ni reintento. Comprobado con React 19.3: el texto es «No se pudo cargar» desde el principio y no cambia al resolverse la promesa. El mensaje de la propia excepción lo dice: «Suspense Exception: This is not a real error!… You must either rethrow it immediately, or move the `use` call outside of the `try/catch` block». Los errores de una promesa rechazada se manejan con un error boundary por encima del componente.",
  },
  {
    id: "use-promesa-rechazada",
    kind: "opcion",
    concepts: ["react.use"],
    difficulty: "base",
    prompt:
      "`Caja` es un error boundary (clase con `getDerivedStateFromError` que muestra «Error: » y el mensaje). La promesa pendiente que lee `Ficha` con `use` termina rechazada con `new Error(\"fallo\")`. ¿Qué se ve después?",
    code: code("tsx", `
<Caja>
  <Suspense fallback={<i>Cargando</i>}>
    <Ficha promesa={promesa} />
  </Suspense>
</Caja>
`),
    options: opts(
      "«Error: fallo»: el rechazo se propaga como un error de render hasta el error boundary más cercano, no hasta el `Suspense`",
      "Se queda «Cargando»: `Suspense` espera sin límite a que la promesa se cumpla",
      "Aparece un error no capturado en la consola y la pantalla queda en blanco, porque un error boundary no atrapa rechazos de promesas",
      "El `Suspense` muestra su fallback un instante y después vuelve a pedir la promesa",
    ),
    correct: "a",
    explanation:
      "Si la promesa que lee `use` se rechaza, React lanza el motivo durante el render del componente y el error se propaga al error boundary más cercano, como cualquier otro error de render. `Suspense` solo gestiona la espera; los fallos los gestiona el error boundary. Comprobado con React 19.3: antes del rechazo se ve el fallback y después «Error: fallo». Por eso el patrón completo es error boundary por fuera, `Suspense` por dentro.",
  },
  {
    id: "use-contexto-condicional",
    kind: "opcion",
    concepts: ["react.use"],
    difficulty: "base",
    prompt:
      "El contexto `Tema` tiene el valor por defecto «claro». Renderizas con `renderToStaticMarkup` estos tres árboles (React 19). ¿Cuál es el HTML de cada uno, en orden?",
    code: code("tsx", `
const Tema = createContext("claro");

function Etiqueta({ mostrar }) {
  if (!mostrar) return <p>oculta</p>;
  const tema = use(Tema);
  return <p>{tema}</p>;
}

// 1: <Tema value="oscuro"><Etiqueta mostrar /></Tema>
// 2: <Etiqueta mostrar />
// 3: <Tema value="oscuro"><Etiqueta mostrar={false} /></Tema>
`),
    options: opts(
      "<p>oscuro</p>, <p>oscuro</p>, <p>oculta</p>",
      "Un error en el 1 y el 3: `use` no puede ir después de un `return` condicional, igual que los Hooks",
      "<p>oscuro</p>, <p>claro</p>, <p>oculta</p>",
      "<p>claro</p>, <p>claro</p>, <p>oculta</p>",
    ),
    correct: "c",
    explanation:
      "`use(Contexto)` lee el valor del proveedor más cercano por encima y, si no hay ninguno, el valor por defecto de `createContext` («claro» en el árbol 2). A diferencia de `useContext` y del resto de Hooks, `use` puede llamarse tras un `return` anticipado y dentro de `if` o bucles (la documentación lo dice expresamente). En el árbol 3 el `return` ocurre antes de llegar a `use`. Comprobado ejecutando React 19.3.",
  },
  {
    id: "susp-estado-al-volver-a-suspender",
    kind: "opcion",
    concepts: ["react.suspense"],
    difficulty: "trampa",
    prompt:
      "`Contenido` ya se mostró y el usuario escribió «borrador» en su `<input>` (estado local con `useState`). Después `id` cambia a un valor cuya promesa no está en la caché y `Contenido` suspende otra vez, sin usar transiciones. Cuando la promesa por fin se resuelve, ¿qué contiene el `<input>`?",
    code: code("tsx", `
function Contenido({ id }) {
  const [texto, setTexto] = useState("");
  const datos = use(cargar(id));
  return (
    <div>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} />
      <b>{datos}</b>
    </div>
  );
}
`),
    options: opts(
      "Vacío: al volver a suspender React desmonta el componente y lo monta de nuevo",
      "«borrador»: mientras esperaba, React ocultó el contenido ya montado y mostró el fallback, pero conservó su estado",
      "«borrador» solo si usas `useDeferredValue`; sin él el estado se reinicia",
      "Depende de si el `<input>` tiene `key`: sin `key`, React descarta el estado",
    ),
    correct: "b",
    explanation:
      "Si el contenido ya estaba montado, React lo oculta (el DOM sigue ahí, con `display: none`), enseña el fallback y, cuando está listo, lo vuelve a mostrar con su estado intacto. Comprobado con React 19.3: el `<input>` vuelve con «borrador», y los efectos de layout se limpian al ocultar y se vuelven a ejecutar al mostrar (lo documenta la referencia de `Suspense`). La excepción es el primer montaje: un componente que suspende antes de haberse montado no conserva estado.",
  },
  {
    id: "use-promesa-en-estado-del-que-suspende",
    kind: "opcion",
    concepts: ["react.use", "react.suspense"],
    difficulty: "trampa",
    prompt:
      "Un compañero evita la caché guardando la promesa en el estado del PROPIO componente que la lee con `use`, y lo monta por primera vez dentro de un `Suspense`. La petición responde a los 2 ms. ¿Funciona?",
    code: code("tsx", `
function Ficha() {
  const [promesa] = useState(() => pedirProyecto());
  return <h1>{use(promesa).nombre}</h1>;
}
`),
    options: opts(
      "Sí: `useState` ejecuta el inicializador una sola vez y la promesa se conserva entre reintentos",
      "Sí, pero solo si `pedirProyecto` devuelve una promesa ya resuelta",
      "No de forma fiable: React no conserva el estado de un componente que suspende antes de montarse, así que cada reintento vuelve a ejecutar el inicializador y crea otra promesa pendiente",
      "No: `useState` no puede contener promesas porque no son serializables",
    ),
    correct: "c",
    explanation:
      "La referencia de `Suspense` lo advierte: React no conserva ningún estado de los renders que suspendieron antes de poder montarse por primera vez. Comprobado con React 19.3: con la promesa en el estado del propio hijo, tras 180 ms el DOM seguía en el fallback y el inicializador se había ejecutado varias veces (3 en la prueba). Con la promesa creada en un componente ya montado (el padre, fuera del `Suspense`) se vio el dato y el inicializador se ejecutó una sola vez. Serializar no tiene nada que ver aquí: ese requisito es de los Server Components.",
  },
  {
    id: "susp-que-activa-un-limite",
    kind: "opcion",
    concepts: ["react.suspense", "react.use"],
    difficulty: "base",
    prompt:
      "Cada componente está dentro de su propio `<Suspense fallback>`. ¿Cuáles muestran su fallback durante la carga inicial (React 19)?",
    code: code("tsx", `
// A: pide los datos en un efecto
function A() {
  const [d, setD] = useState(null);
  useEffect(() => { pedir().then(setD); }, []);
  return <p>{d ?? "sin datos"}</p>;
}
// B: lee una promesa estable
function B({ promesa }) { return <p>{use(promesa)}</p>; }
// C: carga el código del componente
const C = lazy(() => import("./C"));
`),
    options: opts(
      "Solo B y C: `use` con una promesa pendiente y `lazy` activan el límite; un efecto no",
      "Solo B",
      "A, B y C: cualquier carga asíncrona activa el límite más cercano",
      "Solo A y B: `lazy` carga código, no datos, y Suspense solo espera datos",
    ),
    correct: "a",
    explanation:
      "Según la referencia, un límite se activa al cargar código con `lazy` o al leer una promesa con `use` (o mediante un framework compatible con Suspense). Suspense no detecta datos pedidos en un efecto o en un manejador: A renderiza «sin datos» y no activa nada. Comprobado con React 19.3: A muestra «sin datos», B su fallback y un `lazy` pendiente también el suyo.",
  },
];
