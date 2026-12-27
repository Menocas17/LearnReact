import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

// Comprobado con un proyecto mínimo de Next.js 16.4.6 (cacheComponents y partialPrefetching activados):
// `next build` + `next start`, peticiones HTTP y Chromium con Playwright.

export const preguntas: readonly Question[] = [
  {
    id: "ar-pred-url",
    kind: "predecir",
    concepts: ["next.app-router"],
    difficulty: "base",
    prompt:
      "Este código modela (de forma simplificada) cómo el App Router decide qué archivos publican una URL. En un proyecto real con estos mismos archivos, `next build` listó justo estas rutas. ¿Qué imprime el modelo?",
    code: code("js", `
const archivos = [
  "app/page.tsx",
  "app/(marketing)/precios/page.tsx",
  "app/blog/layout.tsx",
  "app/blog/_components/post.tsx",
  "app/blog/[slug]/page.tsx",
  "app/carpeta-vacia/interna/page.tsx",
];

function url(archivo) {
  const partes = archivo.split("/").slice(1);
  const nombre = partes.pop();
  if (!nombre.startsWith("page.")) return null;
  const segmentos = partes.filter((p) => !p.startsWith("("));
  return "/" + segmentos.join("/");
}

console.log(archivos.map(url).filter(Boolean).join(" "));
`),
    options: opts(
      "/ /precios /blog /blog/[slug] /carpeta-vacia /carpeta-vacia/interna",
      "/ /(marketing)/precios /blog/[slug] /carpeta-vacia/interna",
      "/ /precios /blog/[slug] /carpeta-vacia/interna",
      "/ /precios /blog /blog/_components /blog/[slug] /carpeta-vacia/interna",
    ),
    correct: "c",
    explanation:
      "Solo los archivos `page` publican una URL: `layout.tsx` y `post.tsx` devuelven `null`. El grupo `(marketing)` no añade segmento, así que `precios` cuelga de la raíz. Las carpetas `blog` y `carpeta-vacia` existen pero no tienen `page` (el código de `blog/` solo tiene un layout), así que `/blog` y `/carpeta-vacia` no son rutas. En un proyecto de prueba con Next 16.4.6, `next build` listó `/`, `/precios`, `/blog/[slug]` y la ruta anidada, y una petición a la carpeta sin `page` devolvió 404.",
  },
  {
    id: "ar-sin-page",
    kind: "opcion",
    concepts: ["next.app-router"],
    difficulty: "base",
    prompt:
      "Un proyecto solo tiene `app/ayuda/faq/page.tsx` y `app/ayuda/_componentes/tarjeta.tsx` (nada más dentro de `app/ayuda/`). ¿Qué responde el servidor a `/ayuda` y a `/ayuda/faq`?",
    options: opts(
      "`/ayuda` muestra la página `faq`, porque es la única que hay dentro de esa carpeta; `/ayuda/faq` también",
      "`/ayuda` da 404, porque la carpeta no tiene `page` ni `route`; `/ayuda/faq` muestra la página",
      "`/ayuda` redirige a `/ayuda/faq`; `/ayuda/faq` muestra la página",
      "`/ayuda` da 404 y `/ayuda/faq` también: una ruta anidada necesita un `page` en cada carpeta del camino",
    ),
    correct: "b",
    explanation:
      "Una carpeta define un segmento de URL, pero no se puede visitar hasta que tiene un `page` o un `route`. Que exista `app/ayuda/faq/page.tsx` no obliga a que `app/ayuda` tenga el suyo. Comprobado en un proyecto de prueba con Next 16.4.6: una carpeta sin `page` respondió 404 mientras que su subcarpeta con `page` respondió 200. (La documentación lo resume como: una ruta no es pública hasta que añades `page.js` o `route.js`.)",
  },
  {
    id: "ar-privada-dinamica",
    kind: "opcion",
    concepts: ["next.app-router"],
    difficulty: "trampa",
    prompt:
      "Hay dos carpetas hermanas: `app/blog/[slug]/page.tsx` (muestra «Post: {slug}») y `app/blog/_components/page.tsx` (alguien dejó ahí una página de prueba que muestra «PRIVADA»). ¿Qué muestra la URL `/blog/_components`?",
    options: opts(
      "«PRIVADA»: la carpeta existe y tiene `page`, y las rutas estáticas se resuelven antes que nada",
      "Un 404, porque el prefijo `_` convierte `_components` en una carpeta no accesible desde la URL",
      "Un error de build por conflicto entre `[slug]` y `_components`",
      "«Post: _components»: la carpeta privada queda fuera del enrutado, así que `_components` solo es un valor más para `[slug]`",
    ),
    correct: "d",
    explanation:
      "Las carpetas con prefijo `_` (privadas) se excluyen del enrutado junto con todo su subárbol: su `page.tsx` no publica nada. Eso no hace que la URL `/blog/_components` sea inválida: sigue siendo una URL como cualquier otra y encaja con `app/blog/[slug]`, con `slug = \"_components\"`. Comprobado en un proyecto de prueba con Next 16.4.6: la respuesta fue la página dinámica y el texto «PRIVADA» no aparece.",
  },
  {
    id: "ar-link-vs-a",
    kind: "opcion",
    concepts: ["next.app-router"],
    difficulty: "base",
    prompt:
      "El layout raíz tiene un menú con dos enlaces: `<Link href=\"/blog\">` y `<a href=\"/blog\">`, y un Client Component con un contador (`useState`). Pulsas el contador dos veces y luego sigues un enlace. ¿Qué pasa con el contador?",
    options: opts(
      "Con `<Link>` sigue en 2 y la página no se recarga; con `<a>` la página se recarga entera y el contador vuelve a 0",
      "En los dos casos sigue en 2: Next intercepta todos los clics en enlaces del documento",
      "En los dos casos vuelve a 0: el layout se vuelve a renderizar en cada navegación",
      "Con `<Link>` vuelve a 0 porque se carga la página nueva; con `<a>` sigue en 2 porque el navegador guarda el estado",
    ),
    correct: "a",
    explanation:
      "`<Link>` hace una transición en el cliente: mantiene los layouts compartidos y sustituye solo la página. `<a>` es un enlace normal del navegador y recarga el documento, así que el estado de React se pierde. Comprobado en Chromium contra `next start`: con `<Link>` el contador siguió en 2 y una marca puesta en `window` sobrevivió (no hubo recarga); con `<a>` la marca desapareció y el contador volvió a 0. `<Link>` además precarga las rutas visibles; `<a>` no.",
  },
  {
    id: "ar-layout-pathname",
    kind: "opcion",
    concepts: ["next.app-router", "next.server-client"],
    difficulty: "base",
    prompt:
      "Quieres resaltar en el menú del layout la sección actual. ¿Por qué un layout no puede saber la ruta, y cómo se resuelve?",
    options: opts(
      "Sí puede: recibe `pathname` entre sus props, junto a `children`",
      "Se lee `window.location.pathname` directamente en el cuerpo del layout",
      "Porque un layout no se vuelve a renderizar al navegar entre las páginas que envuelve y quedaría obsoleto; se lee `usePathname()` en un Client Component pequeño que se coloca dentro del layout",
      "Marcar el layout con `\"use client\"` es la única forma de que lea la ruta",
    ),
    correct: "c",
    explanation:
      "La documentación de Next.js explica que los layouts no se vuelven a renderizar al navegar (se cachean y reutilizan), por lo que no acceden a la ruta ni a los search params: se quedarían desactualizados. Un Client Component sí se vuelve a renderizar al navegar y puede usar `usePathname()`. `window` no existe cuando el layout se ejecuta en el servidor (daría `ReferenceError`), un layout no recibe `pathname` entre sus props (`children`, `params` y los slots) y envolver todo el layout en `\"use client\"` funcionaría pero no es la única forma ni la recomendada: aísla solo el trozo interactivo.",
  },
  {
    id: "ar-layouts-conservados",
    kind: "opcion",
    concepts: ["next.app-router"],
    difficulty: "trampa",
    prompt:
      "Hay `app/layout.tsx`, `app/dashboard/layout.tsx`, `app/dashboard/a/page.tsx` y `app/perfil/page.tsx`; ambos layouts tienen un contador de cliente. Pulsas ambos contadores en `/dashboard/a` y sigues un `<Link>` a `/perfil`. ¿Qué ves?",
    options: opts(
      "Los dos contadores conservan su valor y se ven: los layouts nunca se desmontan",
      "El contador del layout raíz conserva su valor; el del layout de `dashboard` ya no se ve, porque `/perfil` no está dentro de ese layout",
      "Los dos contadores vuelven a 0: cambiar de página reinicia todo el árbol",
      "Se ven los dos, pero ambos vuelven a 0",
    ),
    correct: "b",
    explanation:
      "El layout raíz envuelve las dos páginas, así que se conserva con su estado y sin volver a renderizarse. El de `dashboard` no envuelve a `/perfil`: deja de mostrarse. Medido en Chromium contra `next build` + `next start` con Cache Components activado: el contador raíz siguió en 1 y el contenedor del layout de `dashboard` quedó con `display: none` (seguía en el DOM, oculto, y no visible). No afirmes más que eso sobre su estado interno: lo observado es que ya no se muestra. Entre `/dashboard/a` y `/dashboard/b` los dos layouts se conservan.",
  },
  {
    id: "ar-params-suspense",
    kind: "opcion",
    concepts: ["next.app-router"],
    difficulty: "trampa",
    prompt:
      "En un proyecto con Cache Components (`cacheComponents: true`), `app/blog/[slug]/page.tsx` hace `const { slug } = await params` en el cuerpo de la página, sin `<Suspense>` por encima en el layout, y `next build` falla diciendo que se accedió a datos de runtime «outside of `<Suspense>`». ¿Cuál es la solución que sigue la convención del proyecto?",
    options: opts(
      "Pasar la promesa `params` a un componente hijo y hacer el `await` dentro de él, envuelto en `<Suspense fallback=...>`",
      "Envolver el `await params` en un `try/catch`",
      "Leer el slug con `window.location` en el cuerpo de la página",
      "Mover el `await params` a un `useEffect` de la página",
    ),
    correct: "a",
    explanation:
      "Con Cache Components, `params` en una ruta dinámica sin `generateStaticParams` es un dato de runtime: acceder a él fuera de un `<Suspense>` impide generar el caparazón estático. Se arregla dejando el caparazón fuera del boundary y leyendo los `params` en un hijo dentro de `<Suspense>` (la doc de `dynamic-routes` lo recomienda así). Reproducido con Next 16.4.6: con un `<Suspense>` en el layout el build pasaba y quitándolo fallaba con ese error. Un `try/catch` no cambia dónde se accede al dato; `window` no existe en el servidor y un Server Component no puede usar `useEffect`.",
  },
  {
    id: "ar-pred-window",
    kind: "predecir",
    concepts: ["next.server-client"],
    difficulty: "trampa",
    prompt:
      "Un Client Component lee `window.innerWidth` en el cuerpo de su render. En el build, Next lo renderiza en el servidor para generar el HTML inicial. Este código lo simula en Node (que no tiene `window`). ¿Qué imprime?",
    code: code("js", `
function Ancho() {
  return window.innerWidth;
}

try {
  console.log(Ancho());
} catch (e) {
  console.log(e.name + ": " + e.message);
}
`),
    options: opts(
      "1280",
      "undefined",
      "TypeError: Cannot read properties of undefined (reading 'innerWidth')",
      "ReferenceError: window is not defined",
    ),
    correct: "d",
    explanation:
      "`window` no es una variable que valga `undefined`: no está declarada en Node, así que leerla lanza `ReferenceError`. Es el error real de los Client Components con acceso a `window` en el render: se renderizan también en el servidor. En un proyecto de prueba con Next 16.4.6, `next build` abortó con `ReferenceError: window is not defined` en el prerender. Se arregla leyendo `window` dentro de un efecto o de un manejador de eventos, que solo se ejecutan en el navegador.",
  },
  {
    id: "ar-use-state-servidor",
    kind: "opcion",
    concepts: ["next.server-client"],
    difficulty: "base",
    prompt:
      "Marta añade `import { useState } from \"react\"` y un `useState` a `app/post/page.tsx`, que no tiene ninguna directiva. ¿Qué pasa y cuál es la solución idiomática?",
    options: opts(
      "Funciona: `useState` es de React y React también se ejecuta en el servidor",
      "Falla al compilar con un error que pide marcar el archivo con `\"use client\"`; lo idiomático es mover el estado a un componente propio en otro archivo con la directiva y dejar la página en servidor",
      "Compila, pero el estado no se actualiza al hacer clic",
      "Falla al compilar; la solución es añadir `\"use server\"` a la página",
    ),
    correct: "b",
    explanation:
      "`page.tsx` es un Server Component por defecto y los Server Components no pueden usar `useState`. Next.js lo detecta al compilar: «You're importing a module that depends on `useState` into a React Server Component module… mark the file (or its parent) with the `\"use client\"` directive». Comprobado en Next 16.4.6. Poner la directiva en la página entera arrastraría sus imports al cliente; lo recomendado es aislar la parte interactiva en una isla. `\"use server\"` marca Server Functions, no componentes.",
  },
  {
    id: "ar-layout-isla",
    kind: "opcion",
    concepts: ["next.server-client"],
    difficulty: "trampa",
    prompt:
      "El layout raíz es de servidor y contiene `<Logo />` (estático, importa datos de la configuración) y `<Search />` (un buscador con `useState`). ¿Dónde pones `\"use client\"` para enviar lo mínimo al navegador?",
    options: opts(
      "Solo en `search.tsx`; el layout y `Logo` siguen siendo Server Components",
      "En `layout.tsx`, porque el layout contiene un componente interactivo",
      "En `layout.tsx` y en `logo.tsx`, para que todo el árbol sea coherente",
      "`\"use server\"` en `search.tsx`, para que el buscador se ejecute en el servidor",
    ),
    correct: "a",
    explanation:
      "La directiva marca un módulo como punto de entrada del cliente y **todo lo que ese módulo importa** viaja con él. Si se pone en el layout, sus imports (por ejemplo `Logo` y lo que `Logo` importe) pasan al bundle del cliente. La guía de Next.js lo ilustra con este mismo ejemplo: `<Search />` es de cliente y el resto del layout puede seguir en servidor. `\"use server\"` no convierte nada en Server Component: marca Server Functions.",
  },
  {
    id: "ar-log-cliente",
    kind: "opcion",
    concepts: ["next.server-client"],
    difficulty: "trampa",
    prompt:
      "Un Client Component hace `console.log(\"render\")` en su cuerpo. Entras directamente a la página que lo contiene y después sigues un `<Link>` hacia otra página que también lo usa. ¿Dónde aparece el log, según la documentación de Next.js?",
    options: opts(
      "Solo en la terminal del servidor: «Client» solo significa que se importa desde el cliente",
      "Solo en la consola del navegador: los Client Components no se ejecutan en el servidor",
      "En ambos sitios en la visita directa y también en ambos en la navegación con `<Link>`",
      "En la visita directa, en la terminal del servidor y en la consola del navegador (al hidratar); en la navegación con `<Link>`, solo en el navegador",
    ),
    correct: "d",
    explanation:
      "La guía de frontera de Next.js lo describe así: un Client Component se renderiza en el servidor (HTML inicial) y de nuevo en el navegador al hidratar; en una navegación en el cliente, el servidor envía el payload RSC y el componente se renderiza en el navegador sin HTML del servidor. Se comprobó la parte del navegador (el log apareció en la consola de Chromium tras la carga directa) y el render en el servidor (la salida de `next build` mostró el log durante el prerender); el comportamiento en la navegación se cita de la guía oficial.",
  },
];
