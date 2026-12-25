import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cs-import-estatico-vs-dinamico",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "base",
    prompt:
      "Un router de una SPA importa sus páginas así, y `Informes` arrastra una librería de gráficos de 300 KB que ninguna otra página usa. ¿Qué cambia al sustituir el import estático de `Informes` por `lazy(() => import(\"./pages/Informes\"))`?",
    code: code("tsx", `
import { lazy } from "react";
import Home from "./pages/Home";
import Informes from "./pages/Informes"; // import estático

const rutas = [
  { path: "/", element: <Home /> },
  { path: "/informes", element: <Informes /> },
];
`),
    options: opts(
      "Nada en el build: `lazy` hace que React descargue el código de `Informes` en el navegador, pero el bundle sigue siendo uno solo",
      "El `import` estático ya se descargaba en diferido; `lazy` solo añade el estado de carga con Suspense",
      "El bundler ve un `import()` y parte el grafo ahí: `Informes` y la librería de gráficos que solo ella usa pasan a un chunk aparte que se pide cuando la ruta se renderiza por primera vez",
      "Solo se divide el código si, además de `lazy`, se declara cada ruta con su propio `Suspense` en tiempo de build",
    ),
    correct: "c",
    explanation:
      "Quien divide es el bundler, no React: un `import` estático mete el módulo y todo lo que importa en el chunk de quien lo importa, mientras que `import()` marca un punto de corte y el módulo (con sus dependencias exclusivas) va a un chunk aparte. `lazy` es la parte de React: decide cuándo se llama a esa función (la primera vez que se renderiza el componente) y hace que el árbol suspenda hasta que llegue. Comprobado construyendo un proyecto mínimo con Vite 8.4.6: con imports estáticos sale 1 fichero JS; con dos `lazy(() => import(...))`, 3 (entrada, `Informes` y `Ajustes`).",
  },
  {
    id: "cs-import-una-vez",
    kind: "predecir",
    concepts: ["routing.code-splitting"],
    difficulty: "base",
    prompt:
      "`import()` es JavaScript estándar, no de React. Este módulo ES carga dos veces el mismo módulo (como `data:` URL, solo para poder ejecutarlo aquí). ¿Qué imprime?",
    code: code("js", `
const url = "data:text/javascript,console.log('evaluado');export default 1;export const x = 2";

const a = await import(url);
const b = await import(url);

console.log(a === b);
console.log(a.default + a.x);
`),
    options: opts(
      "evaluado\ntrue\n3",
      "evaluado\nevaluado\ntrue\n3",
      "evaluado\nfalse\n3",
      "evaluado\ntrue\n12",
    ),
    correct: "a",
    explanation:
      "Cada especificador de módulo se resuelve a un único objeto de espacio de nombres y el módulo se evalúa una sola vez: la segunda llamada devuelve el mismo objeto (`a === b`) sin volver a ejecutar el código. La exportación por defecto está en la clave `default` y `1 + 2` es `3` (suma de números, no concatenación). Por eso precargar un chunk y luego pedirlo con `lazy` no ejecuta el módulo dos veces.",
  },
  {
    id: "cs-lazy-sin-default",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "base",
    prompt:
      "`Informes.tsx` exporta el componente con nombre: `export function Informes() {…}`, sin `export default`. Alguien escribe `const Informes = lazy(() => import(\"./Informes\"))` y envuelve la ruta en `Suspense` y en un error boundary. ¿Qué ocurre al visitar `/informes`?",
    options: opts(
      "Funciona: `lazy` busca en el módulo la exportación con el mismo nombre que la constante",
      "Se queda en el fallback de Suspense para siempre, porque la promesa nunca se resuelve",
      "Falla al compilar el bundle, porque `import()` exige una exportación por defecto",
      "El chunk se descarga bien, pero al renderizar React lanza un error («Element type is invalid… resolves to: undefined») que recoge el error boundary; se arregla devolviendo `{ default: m.Informes }` desde un `.then`",
    ),
    correct: "d",
    explanation:
      "`import()` resuelve a todo el espacio de nombres del módulo y `lazy` exige que el resultado tenga una propiedad `default` que sea un componente. Con una exportación con nombre, `default` es `undefined`: la promesa sí se resuelve (no hay fallback eterno ni error de build), pero React lanza al renderizar el error «Element type is invalid. Received a promise that resolves to: undefined. Lazy element type must resolve to a class or function» (medido con React 19.3.0). La solución es adaptar la forma: `lazy(() => import(\"./Informes\").then((m) => ({ default: m.Informes })))`, el mismo patrón que Next.js documenta para `next/dynamic` con exportaciones con nombre.",
  },
  {
    id: "cs-lazy-cuando-carga",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "En el módulo del router declaras `const Informes = lazy(() => import(\"./Informes\"))` y el usuario entra en la home sin visitar nunca `/informes`. Más tarde visita `/informes`, sale, y vuelve a entrar (el componente se monta dos veces). ¿Cuántas veces y cuándo llama React a la función `() => import(\"./Informes\")`?",
    options: opts(
      "Una vez, al evaluarse el módulo del router, para tenerlo listo por si acaso",
      "Una sola vez, la primera vez que React intenta renderizar `Informes`; el segundo montaje reutiliza el resultado cacheado",
      "Cada vez que `Informes` se monta, porque React no guarda el resultado de `lazy`",
      "Nunca: la llama el bundler en el build y React solo lee el chunk ya descargado",
    ),
    correct: "b",
    explanation:
      "La documentación de React lo dice así: `lazy` no llama a `load` hasta el primer intento de renderizar el componente, y la promesa devuelta y su valor se cachean, así que no se llama más de una vez. Comprobado con react-dom/client: tras declarar el `lazy` el contador de llamadas era 0; tras el primer render, 1; un segundo montaje del mismo `lazy` no lo aumentó. Que la página de inicio no pague el coste de `Informes` es justo el objetivo.",
  },
  {
    id: "cs-lazy-dentro-componente",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "Un compañero declara el `lazy` dentro del componente que lo usa. ¿Cuántas veces se ha llamado a `load` después de montar `Editor` y de provocar UN re-render posterior con `setN`?",
    code: code("tsx", `
function Editor() {
  const [n, setN] = useState(0);
  // 🔴 declarado dentro del componente
  const Vista = lazy(() => import("./Vista"));
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <Vista />
    </Suspense>
  );
}
`),
    options: opts(
      "Dos: cada render del padre crea un `lazy` nuevo, con su propia caché, y vuelve a llamar a `load`",
      "Una: React cachea el `lazy` por componente padre entre renders",
      "Una, pero solo si el navegador ya tenía el chunk en su caché HTTP",
      "Cero hasta que el usuario interactúe, porque `lazy` espera a un evento",
    ),
    correct: "a",
    explanation:
      "Cada ejecución de `Editor` crea un objeto `lazy` nuevo y la caché vive en ese objeto, así que `load` se llama otra vez en cada render del padre (medido: 1 llamada tras montar y 2 tras el re-render). La documentación de React lo prohíbe expresamente (paráfrasis: declara siempre los componentes lazy en el nivel superior del módulo) y avisa de que provoca el reinicio del estado en cada re-render. En mi prueba con linkedom y `act` el estado del hijo sobrevivió porque `import()` devolvía la misma función de componente, pero el patrón sigue siendo incorrecto: repite la carga y, con un chunk lento, puede volver a suspender.",
  },
  {
    id: "cs-un-suspense-o-varios",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "Dos paneles perezosos, `Resumen` (llega a los 10 ms) y `Detalle` (llega a los 60 ms), están como hermanos dentro de UN SOLO `<Suspense fallback={<Cargando />}>`. ¿Qué se ve a los 30 ms?",
    code: code("tsx", `
<Suspense fallback={<Cargando />}>
  <Resumen />
  <Detalle />
</Suspense>
`),
    options: opts(
      "`Resumen` y, en lugar de `Detalle`, el fallback `<Cargando />`",
      "Solo `Resumen`, sin ningún fallback",
      "Nada: ni `Resumen` ni el fallback, porque React espera a tener ambos",
      "Solo el fallback `<Cargando />`; `Resumen` y `Detalle` aparecen juntos cuando llega el último",
    ),
    correct: "d",
    explanation:
      "Un `Suspense` muestra su fallback hasta que todo el código y los datos de sus hijos están listos: si uno suspende, todos los hijos de esa frontera se sustituyen por el fallback (lo dice la documentación de Suspense). Medido: a los 30 ms el HTML era solo el fallback, y al terminar los 60 ms aparecían ambos. Con un `Suspense` por panel, `Resumen` aparece a los 10 ms mientras `Detalle` sigue con su propio fallback. Anidar o separar fronteras decide qué se revela de forma independiente.",
  },
  {
    id: "cs-transicion-ya-revelado",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "La página A ya está visible dentro de un `Suspense`. El usuario navega a la página B, que es un `lazy` aún no descargado. ¿Qué ve mientras B carga si el cambio de página es un `setPagina(\"b\")` normal, y qué ve si es `startTransition(() => setPagina(\"b\"))`?",
    options: opts(
      "En ambos casos el fallback, porque B todavía no existe",
      "En ambos casos sigue A, porque React nunca oculta contenido ya revelado",
      "Con `setPagina` normal, A se oculta y aparece el fallback; con `startTransition`, A sigue visible hasta que B está lista",
      "Con `setPagina` normal sigue A; con `startTransition` aparece el fallback",
    ),
    correct: "c",
    explanation:
      "Según la documentación de Suspense, si el árbol ya mostraba contenido y vuelve a suspender, el fallback se muestra de nuevo a menos que la actualización venga de `startTransition` o `useDeferredValue`: una transición solo espera lo necesario para no ocultar contenido ya revelado. Medido con React 19.3.0: tras el `setPagina` urgente, `A` pasó a `display:none` y apareció el fallback; con la transición el HTML siguió siendo `A` hasta que B terminó de cargar. Esto no se aplica a fronteras de Suspense recién creadas, que muestran su fallback de inmediato.",
  },
  {
    id: "cs-error-chunk-reintentar",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "El `import()` de `Informes` falló por un corte de red y tu error boundary mostró «Error al cargar» con un botón «Reintentar». Ese botón solo hace `setState({ error: null })` en el boundary y la red ya ha vuelto. ¿Qué pasa al pulsarlo?",
    options: opts(
      "React llama a `load` otra vez al volver a renderizar y la ruta carga",
      "Vuelve a aparecer el mismo error: React cachea la promesa rechazada del `lazy` y no llama a `load` de nuevo; hay que reintentar dentro de la función de carga o crear un `lazy` nuevo",
      "Aparece el fallback de Suspense y el navegador reintenta el `import()` en segundo plano",
      "La página se recarga sola, porque React detecta errores de red al cargar chunks",
    ),
    correct: "b",
    explanation:
      "La documentación dice que la promesa devuelta se cachea y que, si rechaza, React lanza el motivo hacia el error boundary más cercano. Medido: tras el rechazo, volver a renderizar (botón de reintentar o un segundo montaje) mostró el mismo error y `load` siguió con 1 llamada. Dos salidas que sí funcionaron: reintentar dentro de la propia función que recibe `lazy` (un bucle con `try/catch`), o crear un `lazy` nuevo y cambiar la `key` del boundary. La recarga de página no es automática; en Vite hay un evento propio, `vite:preloadError`, para decidirla tú.",
  },
  {
    id: "cs-next-que-es-de-quien",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "base",
    prompt:
      "Estás en una app con el App Router de Next.js 16 y piensas en code splitting. ¿Cuál de estas afirmaciones es la que documenta la guía de lazy loading de Next que viene con la versión instalada?",
    options: opts(
      "Para que cada ruta sea un chunk hay que envolver cada `page.tsx` en `React.lazy`",
      "`next/dynamic` con `ssr: false` se puede usar igual en Server Components y en Client Components",
      "El prefetch de `<Link>` funciona igual en `next dev` que en producción",
      "`next/dynamic` es una combinación de `React.lazy()` y Suspense para Client Components; los Server Components ya se dividen automáticamente por segmentos de ruta, y el prefetch de `<Link>` solo se activa en producción",
    ),
    correct: "d",
    explanation:
      "Está en la documentación de Next 16.4.6 incluida en `node_modules/next/dist/docs`: la guía de lazy loading define `next/dynamic` como «un compuesto de `React.lazy()` y Suspense» (traducción nuestra de «a composite of») y aclara que el lazy loading se aplica a Client Components porque los Server Components ya se dividen automáticamente (la lista de producción habla de división por segmentos de ruta); `ssr: false` no se admite en Server Components; y la referencia de `<Link>` dice que el prefetching solo está activado en producción. Aquí el reparto es: React pone `lazy` y Suspense; Next pone la división por rutas y el prefetch.",
  },
  {
    id: "cs-vite-despliegue-hash",
    kind: "opcion",
    concepts: ["routing.code-splitting"],
    difficulty: "base",
    prompt:
      "Tras un despliegue, un usuario con la pestaña abierta desde ayer pulsa «Informes» y obtiene una pantalla en blanco. Tu app usa Vite, el despliegue sustituye todos los ficheros de `dist/assets` y la consola muestra un fallo al cargar un módulo importado dinámicamente. ¿Cuál es la explicación correcta y la mitigación que documenta Vite?",
    options: opts(
      "La pestaña vieja pide `Informes-<hash>.js` con el nombre de la versión anterior (el hash cambia entre builds) y ese fichero ya no existe; Vite emite el evento `vite:preloadError` para reaccionar (por ejemplo recargando la página) y recomienda `Cache-Control: no-cache` en el HTML",
      "Es un fallo interno de Suspense; basta con actualizar React para que reintente solo",
      "Los chunks perezosos se descargan siempre del CDN de Vite y ese servicio estaba caído",
      "Se evita con `prefetch={false}` en cada enlace, porque el prefetch de Vite es lo que corrompe el chunk",
    ),
    correct: "a",
    explanation:
      "Los nombres de los chunks incluyen un hash del contenido: dos builds de mi proyecto de prueba con código distinto produjeron `Informes-CfzbzQhW.js` y `Informes-pQrx3uas.js`. La pestaña antigua sigue apuntando al nombre antiguo. La guía de build de Vite documenta el evento `vite:preloadError` (con `event.preventDefault()` no se lanza el error) y recomienda `Cache-Control: no-cache` en el HTML para que no referencie assets antiguos. `vite:preloadError` es de Vite, no de React ni del estándar; y `prefetch` es una prop de `<Link>` de Next, no de Vite.",
  },
  {
    id: "cs-precarga-orden",
    kind: "predecir",
    concepts: ["routing.code-splitting"],
    difficulty: "trampa",
    prompt:
      "Modelo en JavaScript puro (no es React) de lo que hace `lazy` con su caché, para entender la precarga: la función de carga se llama una vez por «lazy» y su promesa se reutiliza. El usuario pasa el ratón sobre el enlace y después hace clic. ¿Qué imprime?",
    code: code("js", `
const registro = [];
const load = () => {
  registro.push("red");
  return Promise.resolve({ default: "Informes" });
};

function crearLazy(load) {
  let promesa = null;
  return { cargar: () => (promesa ??= load()) };
}

const Informes = crearLazy(load);

// 1. el ratón pasa por el enlace: precarga
Informes.cargar();
registro.push("hover");

// 2. clic: la ruta se renderiza y pide el componente
const modulo = await Informes.cargar();
registro.push("render " + modulo.default);

console.log(registro.join(" > "));
`),
    options: opts(
      "hover > red > render Informes",
      "red > hover > red > render Informes",
      "red > hover > render Informes",
      "hover > render Informes > red",
    ),
    correct: "c",
    explanation:
      "La primera llamada a `cargar()` (en el hover) ejecuta `load` y registra «red» antes de que se registre «hover». La llamada del render reutiliza la promesa guardada, así que no hay una segunda «red». En el navegador la cadena real es esa: la precarga adelanta la descarga, y `lazy` (que cachea la promesa) y `import()` (que evalúa el módulo una sola vez) hacen que el render posterior no repita el trabajo. Es un modelo simplificado de la caché, no el código de React.",
  },
];
