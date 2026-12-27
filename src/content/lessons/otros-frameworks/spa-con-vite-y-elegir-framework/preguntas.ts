import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "fw-vite-orden-env",
    kind: "predecir",
    concepts: ["fw.vite-spa"],
    difficulty: "trampa",
    prompt:
      "Modelo simplificado de cómo Vite combina sus archivos `.env` en `vite build` (modo `production`) y qué parte llega al código del cliente. Se ejecuta con las variables `VITE_A` y `VITE_D` ya definidas en el proceso. ¿Qué imprime?",
    code: code(
      "js",
      `
const archivos = {
  ".env": { VITE_A: "env", VITE_B: "env", VITE_C: "env", VITE_D: "env", DB_PASSWORD: "secreto" },
  ".env.local": { VITE_B: "local", VITE_C: "local", VITE_D: "local" },
  ".env.production": { VITE_C: "production", VITE_D: "production" },
  ".env.production.local": { VITE_D: "production-local" },
};

function cargar(modo, proceso) {
  const orden = [".env", ".env.local", ".env." + modo, ".env." + modo + ".local"];
  const fusion = {};
  for (const nombre of orden) Object.assign(fusion, archivos[nombre]);
  Object.assign(fusion, proceso); // lo que ya existe en el proceso tiene la máxima prioridad
  return fusion;
}

function paraElCliente(env) {
  return Object.fromEntries(Object.entries(env).filter(([nombre]) => nombre.startsWith("VITE_")));
}

const env = cargar("production", { VITE_A: "proceso", VITE_D: "proceso" });
const cliente = paraElCliente(env);
console.log(Object.keys(cliente).map((k) => k + "=" + cliente[k]).join(" "));
console.log(Object.keys(env).includes("DB_PASSWORD"), Object.keys(cliente).includes("DB_PASSWORD"));
`,
    ),
    options: opts(
      "VITE_A=env VITE_B=env VITE_C=env VITE_D=env\ntrue false",
      "VITE_A=proceso VITE_B=local VITE_C=production VITE_D=production-local\ntrue false",
      "VITE_A=proceso VITE_B=local VITE_C=production VITE_D=proceso\ntrue false",
      "VITE_A=proceso VITE_B=local VITE_C=production VITE_D=proceso\ntrue true",
    ),
    correct: "c",
    explanation:
      "Cada archivo posterior pisa al anterior (`.env`, `.env.local`, `.env.[modo]`, `.env.[modo].local`) y lo que ya existe en el entorno del proceso gana a todos, como dice la documentación de Vite. Solo las variables con prefijo `VITE_` se exponen al cliente; `DB_PASSWORD` está en el entorno pero no pasa el filtro. Se comprobó con `vite build` 8.4.6 usando estos mismos archivos: el bundle contenía `A=proceso B=local C=production D=proceso`.",
  },
  {
    id: "fw-vite-html-inicial",
    kind: "predecir",
    concepts: ["fw.vite-spa"],
    difficulty: "base",
    prompt:
      "Modelo simplificado: un rastreador (o una herramienta de vista previa de enlaces) que no ejecuta JavaScript lee solo el HTML que recibe. Se compara el `index.html` de una SPA con el HTML de una página prerrenderizada de la misma ruta. ¿Qué texto ve en cada caso?",
    code: code(
      "js",
      `
const rutas = { "/precios": { titulo: "Precios", cuerpo: "Plan Pro" } };

function htmlSPA() {
  return '<div id="root"></div>';
}
function htmlPrerender(ruta) {
  const p = rutas[ruta];
  return '<div id="root"><h1>' + p.titulo + "</h1><p>" + p.cuerpo + "</p></div>";
}
function textoSinJS(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/\\s+/g, " ").trim();
}

console.log("[" + textoSinJS(htmlSPA()) + "]");
console.log("[" + textoSinJS(htmlPrerender("/precios")) + "]");
`,
    ),
    options: opts(
      "[]\n[Precios Plan Pro]",
      "[Precios Plan Pro]\n[Precios Plan Pro]",
      "[]\n[]",
      "[Precios Plan Pro]\n[]",
    ),
    correct: "a",
    explanation:
      "Una SPA \"estricta\" se sirve con un único `index.html` cuyo contenido lo pinta JavaScript en el navegador: sin ejecutar JS el contenedor está vacío. Con `vite build` se comprobó que el `dist/index.html` de una app mínima solo trae `<div id=\"root\"></div>` y la referencia al script. Un prerender (en el build) o un renderizado en servidor ponen el contenido en el HTML. El modelo no mide cómo indexa un buscador concreto: la documentación de Next.js solo señala que las SPA estrictas necesitan mucho JavaScript antes de ser interactivas.",
  },
  {
    id: "fw-vite-que-incluye",
    kind: "opcion",
    concepts: ["fw.vite-spa"],
    difficulty: "base",
    prompt:
      "Creas un proyecto con `npm create vite@latest mi-app -- --template react-ts`. Según la documentación de React y la de Vite, ¿qué obtienes y qué te queda por decidir?",
    options: opts(
      "Un framework completo: enrutado, carga de datos y renderizado en servidor ya configurados",
      "Un servidor de desarrollo con recarga en caliente y un build de producción (Vite es una herramienta de build); el enrutado, la carga de datos y otras decisiones las eliges tú",
      "Solo React: ni servidor de desarrollo ni build, que se añaden aparte",
      "Server Components y Server Actions, igual que en Next.js",
    ),
    correct: "b",
    explanation:
      "La guía de Vite lo describe como una herramienta de build con un dev server con HMR y un comando de build que empaqueta el código. La página \"Build a React app from scratch\" de react.dev dice que las herramientas de build no incluyen, por sí solas, soluciones para funcionalidad común como el enrutado, la carga de datos o los estilos (paráfrasis), y avisa de que tendrás que resolver también la división de código y, si los necesitas, SSR, SSG o RSC. Por eso hablar de \"una SPA con Vite\" es decidir qué router y qué librería de datos añadir.",
  },
  {
    id: "fw-vite-fallback-spa",
    kind: "opcion",
    concepts: ["fw.vite-spa"],
    difficulty: "trampa",
    prompt:
      "Despliegas la carpeta `dist` de una SPA con rutas del navegador (React Router) en un hosting de ficheros estáticos. Navegando desde la home, `/clientes/42` funciona. Pulsas F5 estando en `/clientes/42` y ves un 404 del hosting. ¿Qué ocurre y cómo se arregla?",
    options: opts(
      "Es un fallo de React Router: hay que cambiarlo por hash routing en todos los casos",
      "El hosting ejecuta React en el servidor y falla; hay que activar SSR",
      "Vite sirve siempre `index.html` en producción, así que el 404 viene del navegador",
      "El hosting busca un archivo para esa URL, no lo encuentra y responde 404; hay que configurar un rewrite que sirva `index.html` para las rutas de la app (por ejemplo `/*  /index.html  200` en hosts con `_redirects`)",
    ),
    correct: "d",
    explanation:
      "En una navegación interna, React Router cambia la URL con la API de historial sin pedir nada al servidor; al recargar sí hay una petición real. La documentación de React Router para SPAs dice que el host debe servir `index.html` para cualquier URL y da la regla `/*    /index.html   200` como ejemplo (si ves 404 en rutas válidas, probablemente tengas que configurar tu host, en paráfrasis); la guía de despliegue estático de Vite muestra un rewrite equivalente para Firebase Hosting y avisa de que `vite preview` no es un servidor de producción. Se observó que `vite preview` responde con `index.html` a cualquier ruta, así que el problema puede no aparecer en local y sí en producción.",
  },
  {
    id: "fw-vite-secretos-vite",
    kind: "opcion",
    concepts: ["fw.vite-spa"],
    difficulty: "base",
    prompt:
      "Un compañero guarda en `.env` la línea `VITE_API_KEY=sk_live_abc123` para llamar a un servicio de pago desde el navegador y dice que \"no pasa nada porque `.env` no se sube al repositorio\". ¿Qué le respondes?",
    options: opts(
      "Cualquier `VITE_*` se incrusta en el JavaScript del cliente al construir, así que la clave queda visible para quien abra la app; los secretos van en un servidor o función serverless",
      "Está bien siempre que el bundle esté minificado",
      "Solo se incrusta en `vite dev`; el build de producción no la incluye",
      "Se incrusta, pero el navegador la cifra antes de enviarla",
    ),
    correct: "a",
    explanation:
      "La documentación de Vite lo dice sin matices: las variables con prefijo `VITE_` se exponen al código del cliente, se reemplazan estáticamente en el build y no deben contener información sensible como claves de API (traducción libre); recomienda un servidor o funciones serverless/edge para protegerlas. Se verificó: tras `vite build`, el valor de una `VITE_API_URL` aparecía en `dist/assets/*.js` y el de una variable sin prefijo no.",
  },
  {
    id: "fw-spa-modo-rr",
    kind: "opcion",
    concepts: ["fw.elegir"],
    difficulty: "trampa",
    prompt:
      "Configuras React Router en modo framework con `ssr: false` (modo SPA). Según su documentación, ¿qué genera `react-router build` y qué limitación tienen los loaders?",
    options: opts(
      "No genera ningún `index.html`: solo los bundles de JavaScript",
      "Prerrenderiza todas las rutas de la app en el build y permite `loader` en cualquiera",
      "Genera un `index.html` prerrenderizando solo la ruta raíz (que hidrata para cualquier ruta); solo la raíz puede tener `loader`, el resto usa `clientLoader` a menos que se prerrenderice",
      "Sigue ejecutando un servidor Node.js en producción para los loaders",
    ),
    correct: "c",
    explanation:
      "La guía \"Single Page Application\" de React Router explica que `ssr: false` desactiva el renderizado en servidor en tiempo de ejecución y genera un `index.html` en el build, prerrenderizando solo la ruta raíz; no se genera build de servidor, y los `loader` solo se admiten en la raíz (en el resto, `clientLoader`/`clientAction`) salvo que prerrenderices esas páginas. Además las rutas deben ser seguras para SSR, porque la raíz sí se renderiza en el servidor durante el build (no puedes usar `window` en el primer render).",
  },
  {
    id: "fw-elegir-requiere-servidor",
    kind: "opcion",
    concepts: ["fw.elegir"],
    difficulty: "trampa",
    prompt:
      "Para decidir si necesitas ejecutar un servidor en cada petición, un equipo repasa sus requisitos. ¿Cuál de ellos sí lo exige?",
    options: opts(
      "Las páginas de marketing deben poder ser leídas por buscadores",
      "La página de inicio debe llegar ya pintada con datos distintos para cada usuario autenticado (por ejemplo leídos de una cookie de sesión)",
      "Hay rutas con parámetros, como `/posts/mi-articulo`",
      "El enrutado se hace con React Router",
    ),
    correct: "b",
    explanation:
      "Un HTML distinto para cada petición según la cookie solo se puede producir en un servidor en tiempo de petición: la guía de exportación estática de Next.js lista las cookies entre las funciones que requieren un servidor. Las otras tres no lo exigen: las páginas públicas se pueden prerrenderizar en el build (React Router y Next.js ofrecen estrategias de renderizado estático o SSG), las rutas con parámetros se generan en el build con `generateStaticParams()` en Next.js, y usar React Router es compatible con SPA, estático y SSR.",
  },
  {
    id: "fw-elegir-react-dev",
    kind: "opcion",
    concepts: ["fw.elegir"],
    difficulty: "base",
    prompt:
      "Según la página \"Creating a React app\" y \"Build a React app from scratch\" de react.dev, ¿qué afirmación es correcta?",
    options: opts(
      "React recomienda no usar nunca un framework y construir siempre desde cero con Vite",
      "Vite es uno de los tres frameworks full-stack que recomienda React",
      "Los frameworks recomendados no pueden generar una SPA ni desplegarse sin servidor",
      "Recomienda frameworks (Next.js con App Router, React Router v7 en modo framework, Expo) cuyas funciones cubren el enrutado y la carga de datos; todos admiten CSR, SPA y SSG, y construir desde cero suele acabar equivaliendo a construir tu propio framework a medida",
    ),
    correct: "d",
    explanation:
      "react.dev recomienda esos frameworks por traer soluciones integradas para enrutado y datos, y precisa (paráfrasis) que todos admiten renderizado en cliente, SPA y generación estática y pueden desplegarse en una CDN sin servidor; así se puede empezar con una app solo de cliente y activar funciones de servidor ruta por ruta. De la opción de empezar de cero dice que da más flexibilidad pero obliga a elegir herramientas, y que suele equivaler a construir tu propio framework a medida, por lo que solo conviene si te sientes cómodo resolviéndolo o estás seguro de no necesitar esas funciones.",
  },
  {
    id: "fw-elegir-modos-rr",
    kind: "opcion",
    concepts: ["fw.elegir"],
    difficulty: "base",
    prompt:
      "La documentación de React Router distingue tres modos. ¿Cuál es el resumen correcto?",
    options: opts(
      "Declarativo (`BrowserRouter`: enrutado y navegación), de datos (añade `loader`, `action` y estados pendientes) y framework (un plugin de Vite que suma tipos, división de código y estrategias SPA, SSR y estática); cada paso añade funciones a costa de control arquitectónico",
      "Declarativo ya incluye `loader` y `action`; el modo de datos solo añade tipos",
      "El modo framework requiere Next.js y no puede usarse como SPA",
      "Los modos son excluyentes: elegir uno desactiva la posibilidad de hacer SPA",
    ),
    correct: "a",
    explanation:
      "La página de modos de React Router lo resume así: los modos son aditivos (pasar de declarativo a datos y a framework añade funciones a costa de control arquitectónico, en paráfrasis); el modo framework envuelve el modo de datos con un plugin de Vite para añadir tipos, división de código y estrategias SPA, SSR y estática. Añade, en paráfrasis, que todos los modos admiten cualquier arquitectura y destino de despliegue, así que la pregunta no es si quieres SSR o SPA, sino cuánto quieres hacer tú mismo.",
  },
  {
    id: "fw-elegir-tanstack-start",
    kind: "opcion",
    concepts: ["fw.elegir"],
    difficulty: "base",
    prompt:
      "Según la documentación de TanStack Start, ¿qué relación hay entre TanStack Start y TanStack Router?",
    options: opts(
      "Start es una librería de estado del servidor que sustituye a TanStack Query",
      "Start es una bifurcación de Next.js con otro nombre",
      "Start es un framework full-stack de React cuyo sistema de rutas es TanStack Router; añade SSR de documento completo, streaming y funciones de servidor tipadas, sobre Vite",
      "Start solo sirve para SPA sin servidor y no ofrece renderizado en servidor",
    ),
    correct: "c",
    explanation:
      "La página de resumen de TanStack Start lo define (traducción libre) como un framework full-stack de React impulsado por TanStack Router, afirma que depende al 100 % de TanStack Router para el enrutado y enumera SSR de documento completo, streaming, funciones de servidor (RPC tipadas entre cliente y servidor), rutas de servidor y middleware; se apoya en Vite (o Rsbuild) para el desarrollo y el build. Los estados de madurez de estos proyectos cambian con rapidez: react.dev lo lista entre los frameworks \"en ascenso\" (up-and-coming) con la etiqueta Beta, mientras que su propia documentación dice a la fecha de la revisión que es estable; consulta siempre la documentación vigente antes de decidir.",
  },
  {
    id: "fw-elegir-hosting-estatico",
    kind: "opcion",
    concepts: ["fw.elegir", "fw.vite-spa"],
    difficulty: "trampa",
    prompt:
      "El cliente solo puede alojar ficheros estáticos (sin Node.js). ¿Qué opciones respaldan las documentaciones oficiales?",
    options: opts(
      "Ninguna: React exige un servidor en producción",
      "Una SPA con Vite (carpeta `dist`), React Router en modo SPA o prerrenderizado y Next.js con `output: \"export\"` (sin las funciones de servidor que esa exportación no soporta)",
      "Cualquier framework tal cual, con SSR por petición activado",
      "Solo una SPA con Vite; los frameworks siempre necesitan servidor",
    ),
    correct: "b",
    explanation:
      "Vite genera `dist` para servir desde un host estático; React Router en modo framework admite `ssr: false` (SPA, se despliega `build/client`) y prerrenderizado; Next.js admite exportación estática, a costa de las funciones que requieren servidor (Server Actions, `proxy`, cookies, ISR…) y react.dev señala que los frameworks que recomienda pueden generar SPA o sitios estáticos desplegables en una CDN. El SSR por petición, en cambio, necesita un servidor, así que la tercera opción contradice el requisito.",
  },
];
