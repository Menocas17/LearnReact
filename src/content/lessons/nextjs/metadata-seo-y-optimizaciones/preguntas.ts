import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ms-fusion-superficial",
    kind: "predecir",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "La doc de Next.js dice que la metadata de varios segmentos se fusiona de forma superficial (shallow): cada clave de nivel superior de un segmento posterior reemplaza la clave entera del anterior. El spread de objetos tiene exactamente esa semántica, así que sirve de modelo. ¿Qué imprime?",
    code: code("js", `
const layout = {
  title: "Acme",
  openGraph: { title: "Acme", description: "Tienda de cursos", siteName: "Acme" },
};
const pagina = {
  title: "React básico",
  openGraph: { title: "React básico" },
};
const resultado = { ...layout, ...pagina };
console.log(resultado.title);
console.log(Object.keys(resultado.openGraph).join(","));
console.log(resultado.openGraph.siteName);
const sinOg = { ...layout, ...{ title: "Sobre nosotros" } };
console.log(Object.keys(sinOg.openGraph).join(","));
`),
    options: opts(
      "React básico\ntitle,description,siteName\nAcme\ntitle,description,siteName",
      "Acme\ntitle\nundefined\ntitle,description,siteName",
      "React básico\ntitle\nundefined\ntitle,description,siteName",
      "React básico\ntitle\nundefined\ntitle",
    ),
    correct: "c",
    explanation:
      "Con `{ ...layout, ...pagina }`, `openGraph` de la página sustituye al objeto `openGraph` completo del layout: solo queda `title`, y `siteName` se pierde. Si la página no define `openGraph`, hereda el del layout entero. Next.js 16.4.6 se comporta así: en una prueba con un build real, una página que declaraba `openGraph: { title }` perdió el `og:site_name` del layout, y otra página sin `openGraph` conservó `og:title`, `og:description` y `og:site_name` del layout. La doc sugiere sacar lo compartido a una variable y esparcirla (`...openGraphImage`) en cada segmento.",
  },
  {
    id: "ms-url-metadatabase",
    kind: "predecir",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "Next.js usa `metadataBase` para convertir las rutas relativas de la metadata (canonical, imágenes OG) en URLs absolutas. La doc dice que una ruta que empieza por `/` se trata como relativa al final del `metadataBase`, es decir, se compone con su ruta. La resolución estándar de URLs del navegador y de Node no hace eso. ¿Qué imprime `URL` con una base que tiene ruta?",
    code: code("js", `
const base = "https://acme.test/start/from";
console.log(new URL("/cursos/react", base).href);
console.log(new URL("cursos/react", base + "/").href);
console.log(new URL("https://cdn.acme.test/og.png", base).href);
`),
    options: opts(
      "https://acme.test/cursos/react\nhttps://acme.test/start/from/cursos/react\nhttps://cdn.acme.test/og.png",
      "https://acme.test/start/from/cursos/react\nhttps://acme.test/start/from/cursos/react\nhttps://cdn.acme.test/og.png",
      "https://acme.test/cursos/react\nhttps://acme.test/start/cursos/react\nhttps://acme.test/start/from/https://cdn.acme.test/og.png",
      "https://acme.test/start/from/cursos/react\nhttps://acme.test/cursos/react\nhttps://cdn.acme.test/og.png",
    ),
    correct: "a",
    explanation:
      "En la resolución estándar, una ruta que empieza por `/` reemplaza toda la ruta de la base (primera línea) y una relativa se resuelve contra el \"directorio\" de la base, de ahí que añadir la barra final cambie el resultado (segunda línea). Una URL absoluta ignora la base (tercera). Next.js NO usa esta resolución para `metadataBase`: con `metadataBase: new URL(\"https://acme.test/start/from\")` y `canonical: \"/x/y\"`, un build real generó `https://acme.test/start/from/x/y`. Lo que sí coincide es la última regla: si das una URL absoluta, `metadataBase` se ignora.",
  },
  {
    id: "ms-jsonld-escapar",
    kind: "predecir",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "La guía de JSON-LD de Next.js incrusta los datos estructurados en un `<script type=\"application/ld+json\">` con `JSON.stringify` y avisa de que no sanea cadenas maliciosas: recomienda sustituir `<` por `\\u003c`. Un curso cuyo nombre viene de un formulario trae esto. ¿Qué imprime?",
    code: code("js", `
const curso = { nombre: "React </script><script>alert(1)</script>", precio: 20 };
const crudo = JSON.stringify(curso);
const seguro = JSON.stringify(curso).replace(/</g, "\\\\u003c");
console.log(crudo.includes("</script>"));
console.log(seguro.includes("</script>"));
console.log(seguro);
console.log(JSON.parse(seguro).nombre === curso.nombre);
`),
    options: opts(
      'false\nfalse\n{"nombre":"React \\u003c/script>\\u003cscript>alert(1)\\u003c/script>","precio":20}\ntrue',
      'true\nfalse\n{"nombre":"React </script><script>alert(1)</script>","precio":20}\ntrue',
      'true\ntrue\n{"nombre":"React \\u003c/script>\\u003cscript>alert(1)\\u003c/script>","precio":20}\nfalse',
      'true\nfalse\n{"nombre":"React \\u003c/script>\\u003cscript>alert(1)\\u003c/script>","precio":20}\ntrue',
    ),
    correct: "d",
    explanation:
      "`JSON.stringify` no escapa `<`, así que la cadena cruda contiene `</script>` y, dentro de un `<script>` en HTML, ese texto cerraría la etiqueta y dejaría ejecutar lo que venga detrás (un XSS). Con `\\u003c` el texto ya no contiene `</script>`, pero para JSON sigue siendo el mismo carácter: `JSON.parse` devuelve el nombre original. Por eso la sustitución es segura y reversible.",
  },
  {
    id: "ms-escapar-xml",
    kind: "predecir",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "Un sitemap es XML y el protocolo exige escapar con entidades los caracteres especiales de cualquier valor, URLs incluidas (`&` por `&amp;`, `<` por `&lt;`, `>` por `&gt;`). Dos intentos de escapar una cadena y la URL de una búsqueda. ¿Qué imprime?",
    code: code("js", `
const mal = (s) => s.replace(/</g, "&lt;").replace(/&/g, "&amp;");
const bien = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const url = "https://acme.test/buscar?q=a&page=2";
console.log(mal("a<b"));
console.log(bien("a<b"));
console.log(bien(url));
console.log(bien(bien(url)));
`),
    options: opts(
      "a&lt;b\na&lt;b\nhttps://acme.test/buscar?q=a&amp;page=2\nhttps://acme.test/buscar?q=a&amp;page=2",
      "a&amp;lt;b\na&lt;b\nhttps://acme.test/buscar?q=a&amp;page=2\nhttps://acme.test/buscar?q=a&amp;amp;page=2",
      "a&amp;lt;b\na&lt;b\nhttps://acme.test/buscar?q=a&page=2\nhttps://acme.test/buscar?q=a&amp;page=2",
      "a&lt;b\na&lt;b\nhttps://acme.test/buscar?q=a&amp;page=2\nhttps://acme.test/buscar?q=a&amp;amp;page=2",
    ),
    correct: "b",
    explanation:
      "El orden importa: `&` tiene que escaparse primero. En `mal`, `<` pasa a `&lt;` y luego el `&` de esa entidad se vuelve `&amp;lt;` (doble escape). Y escapar dos veces la URL da `&amp;amp;`: un sitemap con eso apunta a otra URL. Esto no es teoría: con Next.js 16.4.6, un `sitemap.ts` con `https://acme.test/buscar?q=a&page=2` produjo el `<loc>` con el `&` SIN escapar, así que si metes URLs con `&` tienes que cuidar tú el XML, o mejor, no pongas parámetros de consulta en un sitemap (usa URLs canónicas limpias).",
  },
  {
    id: "ms-plantilla-titulo",
    kind: "opcion",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "El layout raíz define una plantilla de título. ¿Qué `<title>` se genera en `/` (cuya `page.tsx` declara `title: \"Inicio\"`, en el mismo segmento que el layout raíz) y en `/blog/hola`?",
    code: code("tsx", `
// app/layout.tsx
export const metadata = {
  title: { default: "Acme", template: "%s | Acme" },
};

// app/page.tsx
export const metadata = { title: "Inicio" };

// app/blog/[slug]/page.tsx
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: \`Post \${slug}\` };
}
`),
    options: opts(
      "`/`: \"Inicio | Acme\". `/blog/hola`: \"Post hola | Acme\"",
      "`/`: \"Inicio\". `/blog/hola`: \"Post hola\", porque la plantilla solo se aplica con `title.absolute`",
      "`/`: \"Acme\". `/blog/hola`: \"Post hola | Acme\"",
      "`/`: \"Inicio\". `/blog/hola`: \"Post hola | Acme\", porque `title.template` solo afecta a segmentos hijos del que la define",
    ),
    correct: "d",
    explanation:
      "La doc lo dice así: `title.template` se aplica a los títulos de los segmentos **hijos**, no al segmento donde se define; por eso un `title` en la `page.js` del mismo segmento que el `layout.js` que declara la plantilla no se envuelve. Lo medimos en un build de 16.4.6: `/` dio `<title>Inicio</title>` y `/blog/hola`, `<title>Post hola | Acme</title>`. Y sin `title` en la página, sale `title.default` (`Acme`), que tampoco pasa por la plantilla. `title.default` es obligatorio cuando defines `template`.",
  },
  {
    id: "ms-noindex-vs-robots",
    kind: "opcion",
    concepts: ["next.metadata-seo"],
    difficulty: "trampa",
    prompt:
      "La página `/blog/borrador` no debe salir en Google. ¿Qué es lo correcto según la documentación de Google y la API de metadata de Next.js?",
    options: opts(
      "Dejar la página rastreable y declarar `robots: { index: false }` en su metadata, que Next.js convierte en una etiqueta `meta` con `noindex`",
      "Añadir `Disallow: /blog/borrador` en `robots.ts`: es la forma estándar de sacar una página de Google",
      "Hacer las dos cosas, `Disallow` y `noindex`: así hay doble protección",
      "Quitar la URL del sitemap: Google solo indexa lo que aparece en él",
    ),
    correct: "a",
    explanation:
      "Google dice, en esencia, que robots.txt no es un mecanismo para mantener una página fuera de Google (sirve sobre todo para no saturar tu sitio) y que una URL bloqueada puede indexarse igualmente si otros sitios la enlazan. Para excluirla recomienda `noindex` (o proteger con contraseña), y para que Google vea el `noindex` la página **no puede** estar bloqueada en robots.txt: por eso la combinación de la opción c anula el `noindex`. Un sitemap sugiere URLs, no limita lo que se indexa. En Next.js, `robots: { index: false, follow: true }` generó `<meta name=\"robots\" content=\"noindex, follow\"/>` en una prueba real.",
  },
  {
    id: "ms-sitemap-limites",
    kind: "opcion",
    concepts: ["next.metadata-seo"],
    difficulty: "base",
    prompt:
      "Tu tienda tiene 80 000 URLs. ¿Qué afirmación sobre sitemaps es correcta?",
    options: opts(
      "No hay límite por archivo, así que un único `sitemap.ts` con las 80 000 URLs es lo recomendado",
      "El protocolo limita cada sitemap a 50 000 URLs, y Next.js los divide automáticamente al pasar de ese número",
      "El protocolo limita cada archivo a 50 000 URLs y 50 MB sin comprimir; con `generateSitemaps` devuelves una lista de ids y Next.js sirve cada trozo en `/sitemap/[id].xml`, pero el reparto de URLs lo escribes tú",
      "El límite es de 1000 URLs por archivo y todas deben ser relativas para que Next.js las complete",
    ),
    correct: "c",
    explanation:
      "sitemaps.org fija un máximo de 50 000 URLs y 50 MB (52 428 800 bytes, sin comprimir) por archivo, URLs absolutas del mismo host y archivo en UTF-8. La doc de Next.js muestra `generateSitemaps` devolviendo `[{ id: 0 }, { id: 1 }, ...]`, con cada sitemap disponible en `/.../sitemap/[id].xml`, y calcula el rango (`id * 50000`) dentro de la función `sitemap`: el reparto es cosa tuya. Las URLs de un sitemap deben ser completas (con protocolo y host).",
  },
  {
    id: "ms-image-sin-dimensiones",
    kind: "opcion",
    concepts: ["next.optimizaciones"],
    difficulty: "trampa",
    prompt:
      "La doc de `next/image` exige `width` y `height` salvo con `fill` o con una imagen importada estáticamente. Un compañero escribe `<Image src=\"/foto.png\" alt=\"Foto\" />` en una página y despliega a producción (Next.js 16.4.6). ¿Qué ocurre?",
    options: opts(
      "`next build` falla con un error que dice qué props faltan",
      "El build pasa y la página se sirve: esas comprobaciones se hacen solo en desarrollo, y el `<img>` sale sin `width` ni `height`, así que el navegador no reserva su hueco",
      "Next.js lee las dimensiones del archivo de `public/` y las pone solo",
      "La página responde con un 500 en tiempo de ejecución",
    ),
    correct: "b",
    explanation:
      "El código de `get-img-props` hace sus validaciones dentro de `if (process.env.NODE_ENV !== 'production')`, y en un build real el `<img>` salió sin `width`/`height` (con un `srcset` por defecto y `sizes=\"100vw\"`). Resultado silencioso: sin dimensiones el navegador no conoce la proporción hasta que llega la imagen, y el contenido se desplaza (CLS; la lección de Core Web Vitals explica por qué). Por eso importa que el aviso de desarrollo no se ignore. Solo las imágenes importadas estáticamente (o `fill`) quedan exentas.",
  },
  {
    id: "ms-script-estrategia",
    kind: "opcion",
    concepts: ["next.optimizaciones"],
    difficulty: "trampa",
    prompt:
      "Un SDK de terceros tarda 4 s en responder (en una prueba controlada, un servidor local con ese retardo). Lo cargas con `next/script` en el layout raíz y mides cuándo funciona el primer clic en un botón de React de tu página. ¿Qué mediste y qué enseña?",
    options: opts(
      "Con `beforeInteractive` la página es interactiva antes, porque el script llega primero",
      "Con `lazyOnload` el botón tarda 4 s, porque el script se pide al final",
      "Con `beforeInteractive` el primer clic efectivo esperó a que terminara el script lento (más de 4 s); con `afterInteractive` (el valor por defecto) y con `lazyOnload` el botón respondió enseguida, sin esperar al script: reserva `beforeInteractive` para lo que de verdad debe ejecutarse antes de hidratar",
      "Las tres estrategias tardan lo mismo, porque `next/script` siempre espera a que todos los scripts terminen",
    ),
    correct: "c",
    explanation:
      "La doc define `beforeInteractive` como cargar antes de cualquier código de Next.js y antes de la hidratación (solo en el layout raíz, e inyectado en el `head`), `afterInteractive` (el valor por defecto) después de algo de hidratación, y `lazyOnload` en el tiempo ocioso del navegador. En una prueba local con Chromium y un retardo artificial de 4 s, el HTML se veía enseguida en los tres casos, pero el primer clic efectivo solo esperó al script con `beforeInteractive`. Es un experimento de orden: no mide rendimiento real, solo muestra qué bloquea qué. Además, en esa misma prueba el orden de ejecución con tres scripts fue `beforeInteractive`, `afterInteractive`, `lazyOnload`, sea cual sea el orden en el JSX.",
  },
  {
    id: "ms-link-prefetch",
    kind: "opcion",
    concepts: ["next.optimizaciones"],
    difficulty: "base",
    prompt:
      "La home tiene un footer con muchos `<Link>` a páginas legales que casi nadie visita. En producción, ¿qué hace Next.js 16 con ellos por defecto y qué puedes hacer?",
    options: opts(
      "Prefetchea cada ruta cuando su `<Link>` entra en el viewport (no antes), y `prefetch={false}` lo evita; en desarrollo no hay prefetch automático",
      "Prefetchea todos los enlaces de la página nada más cargarla, estén visibles o no",
      "Solo prefetchea cuando el usuario pasa el ratón por encima; `prefetch` no cambia nada",
      "`prefetch={false}` impide el prefetch al entrar en el viewport, pero sigue haciéndolo al pasar el ratón",
    ),
    correct: "a",
    explanation:
      "La doc: el prefetch ocurre cuando el `<Link>` entra en el viewport (al cargar o al hacer scroll), solo en producción, y con `prefetch={false}` no ocurre ni en el viewport ni al pasar el ratón. Lo comprobamos con Chromium sobre `next start`: tras hacer scroll hasta el enlace `/blog/hola` se pidieron sus datos RSC (cabeceras `rsc` y `next-router-prefetch`), y para el enlace con `prefetch={false}` no hubo ninguna petición. Con `partialPrefetching` activado (como en este proyecto) el valor por defecto trae el \"App Shell\" de la ruta en lugar de la página completa.",
  },
  {
    id: "ms-font-autoalojada",
    kind: "opcion",
    concepts: ["next.optimizaciones"],
    difficulty: "base",
    prompt:
      "Importas `Geist` de `next/font/google` en el layout raíz y aplicas `geist.className` al `<html>`. ¿Qué hace Next.js?",
    options: opts(
      "Añade un `<link>` a `fonts.googleapis.com` en el `<head>` para que el navegador la descargue de Google",
      "Solo precarga la fuente de Google; el CSS lo sigues escribiendo tú",
      "Funciona únicamente con fuentes locales: `next/font/google` no existe",
      "Descarga la fuente en el build y la sirve como un recurso estático de tu propio dominio, de modo que el navegador no hace peticiones a Google; aplicarla en el layout raíz la extiende a toda la aplicación",
    ),
    correct: "d",
    explanation:
      "La doc de `next/font` explica que las fuentes de Google se alojan automáticamente como recursos estáticos del mismo dominio y que no se envían peticiones a Google cuando el usuario visita la página; además elimina peticiones externas (mejora de privacidad y de rendimiento). Una fuente queda acotada al componente donde se usa; para toda la app, se añade en el layout raíz. En nuestra prueba con `next/font/local`, el navegador pidió el `.woff2` a `/_next/static/media/...`, es decir, al propio servidor. (La lección de Core Web Vitals trata cuándo una fuente mueve LCP y CLS y qué hacen `font-display` y el preload.)",
  },
];
