import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "next-errores-mamparo-cercano",
    kind: "predecir",
    concepts: ["next.errores"],
    difficulty: "trampa",
    prompt:
      "Modelo simplificado (no es código de Next.js) de la regla de la documentación: un error al renderizar la página de un segmento lo captura el `error.tsx` más cercano hacia arriba, empezando por el propio segmento; un error en su `layout` empieza a buscar en el segmento padre. ¿Qué imprime?",
    code: code(
      "js",
      String.raw`
const hayError = { "": true, "panel": true, "panel/ventas": false };

function padre(segmento) {
  const i = segmento.lastIndexOf("/");
  return i === -1 ? "" : segmento.slice(0, i);
}

function quienCaptura(segmento, dondeFalla) {
  if (dondeFalla === "layout") {
    if (segmento === "") return "global-error";
    segmento = padre(segmento);
  }
  while (true) {
    if (hayError[segmento]) return segmento === "" ? "app" : "app/" + segmento;
    if (segmento === "") return "ninguno";
    segmento = padre(segmento);
  }
}

console.log(quienCaptura("panel/ventas", "page"));
console.log(quienCaptura("panel", "layout"));
console.log(quienCaptura("panel", "page"));
`,
    ),
    options: opts(
      "app/panel\napp/panel\napp/panel",
      "app/panel\napp\napp/panel",
      "app/panel/ventas\napp\napp/panel",
      "app\napp\napp",
    ),
    correct: "b",
    explanation:
      "`panel/ventas` no tiene `error.tsx`, así que el fallo de su página sube al de `panel`. Un fallo en el `layout` de `panel` no lo captura el `error.tsx` de `panel` (el boundary envuelve a la página y a los hijos, no al layout de su propio segmento): lo captura el del padre, `app`. Un fallo en la página de `panel` sí lo captura `app/panel`. Es la regla de la documentación de `error.js`; en un proyecto Next 16 se comprobó con un mini proyecto.",
  },
  {
    id: "next-errores-layout-mismo-segmento",
    kind: "opcion",
    concepts: ["next.errores"],
    difficulty: "trampa",
    prompt:
      "Un proyecto tiene `app/layout.tsx` (con una cabecera), `app/error.tsx` y `app/panel/error.tsx`. El componente `app/panel/layout.tsx` lanza una excepción al renderizar. ¿Qué ve la persona usuaria en `/panel`?",
    options: opts(
      "El `error.tsx` de `app/panel`, que envuelve a su propio layout",
      "El `error.tsx` de `app/panel`, y la cabecera del layout raíz desaparece",
      "El `error.tsx` de `app/`, dentro del layout raíz (la cabecera sigue visible)",
      "El `global-error.tsx`, porque cualquier error en un layout lo activa",
    ),
    correct: "c",
    explanation:
      "Según la documentación, `error.js` envuelve `page`, `loading`, `not-found` y los layouts anidados, pero no el `layout` ni el `template` de su mismo segmento. El error del layout de `panel` sube al boundary de `app/error.tsx`, que se pinta dentro del layout raíz (que no falló), así que la cabecera se conserva. `global-error` solo entra cuando falla el layout raíz. Comprobado ejecutando `next build` + `next start` con Next 16.4.6 y un navegador real.",
  },
  {
    id: "next-errores-notfound-trycatch",
    kind: "predecir",
    concepts: ["next.errores"],
    difficulty: "trampa",
    prompt:
      "`notFound()` funciona lanzando una excepción (la documentación avisa de que un `try/catch` alrededor lo suprime). Este modelo simplificado imita esa mecánica. ¿Qué imprime?",
    code: code(
      "js",
      `
class NotFoundError extends Error {
  digest = "NEXT_HTTP_ERROR_FALLBACK;404";
}
function notFound() {
  throw new NotFoundError("not found");
}
function cargarPost(slug) {
  if (slug !== "hola") notFound();
  return { titulo: "Hola" };
}

function paginaConTryCatch(slug) {
  try {
    return "articulo: " + cargarPost(slug).titulo;
  } catch (e) {
    return "capturado: " + e.digest;
  }
}
function paginaDirecta(slug) {
  return "articulo: " + cargarPost(slug).titulo;
}

// El "framework": si algo llega hasta aquí, decide qué UI mostrar
function render(pagina, slug) {
  try {
    return pagina(slug);
  } catch (e) {
    return e instanceof NotFoundError ? "UI not-found" : "UI error";
  }
}

console.log(render(paginaConTryCatch, "nada"));
console.log(render(paginaDirecta, "nada"));
console.log(render(paginaDirecta, "hola"));
`,
    ),
    options: opts(
      "capturado: NEXT_HTTP_ERROR_FALLBACK;404\nUI not-found\narticulo: Hola",
      "UI not-found\nUI not-found\narticulo: Hola",
      "UI error\nUI not-found\narticulo: Hola",
      "capturado: NEXT_HTTP_ERROR_FALLBACK;404\ncapturado: NEXT_HTTP_ERROR_FALLBACK;404\narticulo: Hola",
    ),
    correct: "a",
    explanation:
      "En `paginaConTryCatch` la excepción nunca sale de la función: el `catch` la convierte en un texto y el \"framework\" no se entera, así que no muestra la UI de not-found. En `paginaDirecta` la excepción sube hasta `render`, que la reconoce y elige la UI de not-found. Con un slug válido no se lanza nada. En Next, si necesitas un `try/catch` cerca de `notFound()`, la documentación recomienda `unstable_rethrow` para dejar pasar primero esas interrupciones.",
  },
  {
    id: "next-errores-handler-evento",
    kind: "opcion",
    concepts: ["next.errores"],
    difficulty: "base",
    prompt:
      "En un Client Component, un botón con `onClick` ejecuta código que lanza una excepción. El segmento tiene un `error.tsx`. ¿Qué pasa al hacer clic?",
    code: code(
      "tsx",
      `
"use client";

export function Exportar() {
  return (
    <button
      onClick={() => {
        throw new Error("fallo al exportar");
      }}
    >
      Exportar
    </button>
  );
}
`,
    ),
    options: opts(
      "Se muestra `error.tsx` en lugar del segmento, como con cualquier excepción",
      "Se muestra `global-error.tsx`, porque el fallo ocurre fuera del render",
      "Next.js reintenta el clic automáticamente con `retry()`",
      "`error.tsx` no se activa: los error boundaries cubren errores durante el render, no los de los manejadores de eventos; hay que capturarlos con `try/catch` y guardarlos en el estado",
    ),
    correct: "d",
    explanation:
      "Un error boundary (y `error.tsx` lo es) captura errores durante el render, no los de event handlers ni código asíncrono, que se ejecutan después de renderizar. Lo dicen la documentación de Next.js y la de React. Se comprobó con React 19 real: tras el clic en un botón cuyo handler lanza, el boundary no pasa a su fallback. Para mostrar el fallo hay que atraparlo y guardarlo en estado (o usar una transición: los errores no controlados dentro de `startTransition` sí suben al boundary más cercano).",
  },
  {
    id: "next-errores-digest",
    kind: "opcion",
    concepts: ["next.errores"],
    difficulty: "base",
    prompt:
      "En producción, un Server Component lanza `new Error(\"fallo de conexión con db-prod-3\")`. El `error.tsx` del segmento imprime `error.message` en pantalla. ¿Qué lee la persona usuaria y cómo localizas la causa real?",
    options: opts(
      "El mensaje original completo, para que pueda reportarlo",
      "Un mensaje genérico (no el original) y un `error.digest`; con el digest buscas la entrada correspondiente en los logs del servidor",
      "Nada: `error.message` siempre llega vacío y no hay forma de relacionarlo con los logs",
      "El mensaje original solo si `NEXT_PUBLIC_DEBUG` vale `true`",
    ),
    correct: "b",
    explanation:
      "La documentación de `error.js` dice que los errores que vienen de Server Components llegan con un mensaje genérico y un identificador en `error.digest`, precisamente para no filtrar detalles sensibles; el digest permite cruzarlo con los logs del servidor. Se comprobó: el navegador recibió un mensaje genérico de React y `digest=397200911`, y el log del servidor imprimió el mensaje real junto al mismo digest. En desarrollo el mensaje sí se envía para facilitar la depuración.",
  },
  {
    id: "next-errores-esperado-vs-excepcion",
    kind: "opcion",
    concepts: ["next.errores"],
    difficulty: "trampa",
    prompt:
      "Una Server Action recibe un título vacío al crear un post. ¿Cuál es el tratamiento que recomienda la documentación de Next.js para este error?",
    options: opts(
      "Devolver un valor (por ejemplo `{ message: \"...\" }`) y mostrarlo con el estado de `useActionState`: es un error esperado, no una excepción",
      "Lanzar `throw new Error(...)` para que lo recoja el `error.tsx` del segmento",
      "Llamar a `notFound()`, porque el título no existe",
      "Envolver la acción en `try/catch` y devolver siempre `undefined` para ocultar el problema",
    ),
    correct: "a",
    explanation:
      "La guía de manejo de errores separa los errores esperados (validación de formularios, peticiones fallidas) de las excepciones inesperadas. Para los primeros, la guía dice que evites `try`/`catch` y lanzar errores, y que modeles los errores esperados como valores de retorno, y se muestran con `useActionState`. Las excepciones (bugs) sí se lanzan y las recoge un error boundary. `notFound()` es para recursos que no existen, no para entradas inválidas.",
  },
  {
    id: "next-errores-status-streaming",
    kind: "opcion",
    concepts: ["next.errores"],
    difficulty: "trampa",
    prompt:
      "Con Cache Components activo, `app/posts/[slug]/page.tsx` renderiza `<Suspense><Articulo /></Suspense>` y `Articulo` llama a `notFound()` cuando el slug no existe. En producción, ¿qué responde el servidor a `GET /posts/no-existe` y qué ve el rastreador de un buscador?",
    options: opts(
      "Siempre `404`, porque `notFound()` fuerza el código de estado",
      "Estado `500`, porque la excepción escapa del boundary",
      "Estado `200`, la UI de not-found en el cuerpo y `<meta name=\"robots\" content=\"noindex\">` (el estado ya estaba fijado cuando se envió el shell)",
      "Estado `200` y nada que impida indexarlo: Next no añade ninguna etiqueta",
    ),
    correct: "c",
    explanation:
      "La documentación de `loading.js` y de `notFound` explica que, cuando la comprobación ocurre dentro de un `<Suspense>` ya empezado el streaming, el estado se queda en `200` y Next inyecta `<meta name=\"robots\" content=\"noindex\">`; para obtener un `404` real hay que hacer la comprobación antes de que empiece el stream. Se verificó con `next start`: `/posts/no-existe` respondió `200` con la meta `noindex` y la UI de `not-found`; en cambio, una URL que no coincide con ninguna ruta respondió `404`.",
  },
  {
    id: "next-deploy-inlinado-publico",
    kind: "predecir",
    concepts: ["next.deploy"],
    difficulty: "trampa",
    prompt:
      "Modelo simplificado (con una expresión regular, no el compilador real) de lo que documenta Next.js: en el build se sustituyen las referencias a `process.env.NEXT_PUBLIC_*` por el valor de ese momento. Se construye con el entorno de staging y la misma salida se ejecuta con el entorno de producción. ¿Qué imprime?",
    code: code(
      "js",
      String.raw`
function construir(fuente, env) {
  return fuente.replace(/process\.env\.(NEXT_PUBLIC_\w+)/g, (_, nombre) => JSON.stringify(env[nombre]));
}
function ejecutar(codigo, env) {
  return new Function("process", codigo)({ env });
}

const fuente = "return [process.env.NEXT_PUBLIC_API, process.env.API_KEY].join(' | ');";
const paquete = construir(fuente, { NEXT_PUBLIC_API: "https://staging.example", API_KEY: "k-staging" });
console.log(paquete);
console.log(ejecutar(paquete, { NEXT_PUBLIC_API: "https://prod.example", API_KEY: "k-prod" }));
`,
    ),
    options: opts(
      "return [\"https://staging.example\", \"k-staging\"].join(' | ');\nhttps://staging.example | k-staging",
      "return [process.env.NEXT_PUBLIC_API, process.env.API_KEY].join(' | ');\nhttps://prod.example | k-prod",
      "return [\"https://staging.example\", process.env.API_KEY].join(' | ');\nhttps://prod.example | k-prod",
      "return [\"https://staging.example\", process.env.API_KEY].join(' | ');\nhttps://staging.example | k-prod",
    ),
    correct: "d",
    explanation:
      "Solo la variable con prefijo `NEXT_PUBLIC_` se sustituye por su valor al construir; la otra se queda como lectura en tiempo de ejecución. Por eso, tras \"promover\" la misma imagen de staging a producción, la URL pública sigue siendo la de staging aunque el entorno de producción diga otra cosa, mientras que `API_KEY` sí toma el valor de producción. La documentación lo avisa expresamente para imágenes Docker o slugs promovidos entre entornos. Se comprobó con Next real: un `NEXT_PUBLIC_MARCA` cambiado al arrancar no alteró el valor ya incrustado en el JavaScript del navegador.",
  },
  {
    id: "next-deploy-build-vs-runtime",
    kind: "opcion",
    concepts: ["next.deploy"],
    difficulty: "trampa",
    prompt:
      "Una página de Server Component lee `process.env.MI_SECRETO` directamente en el cuerpo (sin `cookies()`, `headers()` ni `connection()`). La imagen se construye con `MI_SECRETO=A` y se arranca con `MI_SECRETO=B`. ¿Qué muestra la página, y qué cambia si antes de leerla se hace `await connection()`?",
    options: opts(
      "`A` en ambos casos: Next.js siempre congela las variables al construir",
      "`B` en ambos casos: `process.env` siempre se lee al servir cada petición",
      "`A` sin `connection()` (la página se prerenderizó al construir) y `B` con `connection()` (la lectura pasa a ocurrir en tiempo de petición)",
      "`B` sin `connection()` y `A` con `connection()`",
    ),
    correct: "c",
    explanation:
      "La documentación explica que las variables de entorno solo se leen en tiempo de ejecución cuando la renderización es dinámica: `await connection()` (o `cookies()`, `headers()`…) hace que esa parte se evalúe en la petición, lo que permite una única imagen Docker promovida entre entornos. Sin ello, el valor se evalúa durante el prerender del build. Verificado con Next 16.4.6: la página sin `connection()` mostró el valor de build y la que lo usaba mostró el de arranque.",
  },
  {
    id: "next-deploy-export-limites",
    kind: "opcion",
    concepts: ["next.deploy"],
    difficulty: "base",
    prompt:
      "Un equipo quiere publicar su app Next.js en un bucket de ficheros estáticos (sin servidor Node) con `output: \"export\"`. Tiene la ruta dinámica `app/posts/[slug]/page.tsx` sin `generateStaticParams()` y una Server Action. ¿Qué ocurre?",
    options: opts(
      "Funciona igual: el servidor de ficheros ejecuta la Server Action",
      "El build de la ruta dinámica falla (hay que listar los parámetros con `generateStaticParams`) y las Server Actions están en la lista de funciones no soportadas con exportación estática",
      "Solo falla en `next dev`; el build de producción lo ignora",
      "Next.js degrada la ruta dinámica a una SPA automáticamente sin avisar",
    ),
    correct: "b",
    explanation:
      "La guía de static exports lista como no soportadas, entre otras, las rutas dinámicas sin `generateStaticParams()`, las Server Actions, `proxy`, las cookies, ISR y la optimización de imágenes con el loader por defecto. Se verificó: `next build` con `output: \"export\"` terminó con el error `Page \"/posts/[slug]\" is missing \"generateStaticParams()\" so it cannot be used with \"output: export\" config`. Para tener todas las funciones hace falta un servidor Node.js o un contenedor, o una plataforma con adaptador.",
  },
  {
    id: "next-deploy-vercel-redeploy",
    kind: "opcion",
    concepts: ["next.deploy"],
    difficulty: "base",
    prompt:
      "En el panel de Vercel cambias el valor de una variable de entorno del entorno Production. El último despliegue de producción ya está activo. ¿Qué dice la documentación de Vercel que ocurre con ese despliegue?",
    options: opts(
      "Pasa a usar el valor nuevo al instante, porque las funciones leen la variable en cada petición",
      "Se invalida y Vercel lo vuelve a construir sola",
      "Solo cambia si la variable empieza por `NEXT_PUBLIC_`",
      "Conserva el valor original: hay que volver a desplegar el entorno afectado; los despliegues existentes mantienen sus valores aunque la función lea la variable en tiempo de ejecución",
    ),
    correct: "d",
    explanation:
      "La documentación de Vercel sobre variables de entorno dice, en resumen (paráfrasis): tras cambiar una variable hay que volver a desplegar el proyecto en el entorno afectado, y los despliegues existentes mantienen sus valores originales, incluso cuando una función lee la variable en tiempo de ejecución. Además, las variables se asocian a entornos (Production, Preview, Development y entornos personalizados). Consulta siempre esa página: son ajustes de plataforma que pueden evolucionar.",
  },
];
