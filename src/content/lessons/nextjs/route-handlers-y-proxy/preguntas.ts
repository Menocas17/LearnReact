import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rh-body-una-vez",
    kind: "predecir",
    concepts: ["next.route-handlers"],
    difficulty: "trampa",
    prompt:
      "Un webhook de pagos necesita leer el cuerpo dos veces: una para comprobar la firma y otra para interpretarlo. El handler clona la petición antes de leer. ¿Qué imprime este código (el mismo `Request` que recibe un Route Handler, creado a mano)?",
    code: code("js", `
const request = new Request("https://app.test/api/webhook", { method: "POST", body: '{"evento":"pago"}' });
const copia = request.clone();
console.log(await request.text());
console.log(await copia.text());
try {
  await request.text();
} catch (error) {
  console.log(error instanceof TypeError ? "TypeError" : "otro");
}
console.log(request.bodyUsed, copia.bodyUsed);
`),
    options: opts(
      '{"evento":"pago"}\n{"evento":"pago"}\n{"evento":"pago"}\ntrue true',
      '{"evento":"pago"}\n{"evento":"pago"}\nTypeError\ntrue true',
      '{"evento":"pago"}\nTypeError\nTypeError\ntrue false',
      '{"evento":"pago"}\n{"evento":"pago"}\nTypeError\ntrue false',
    ),
    correct: "b",
    explanation:
      "El cuerpo de un `Request` es un flujo que se consume una sola vez. `clone()` lo bifurca antes de leer, así que cada copia tiene su propio cuerpo: las dos primeras lecturas funcionan. Leer de nuevo el original lanza `TypeError` (la guía de Next.js muestra exactamente este patrón: `request.clone()`, leer, y la tercera lectura lanza). Al final `bodyUsed` es `true` en las dos, porque ya se leyeron las dos.",
  },
  {
    id: "rh-response-json",
    kind: "predecir",
    concepts: ["next.route-handlers"],
    difficulty: "base",
    prompt:
      "Los Route Handlers devuelven la `Response` estándar de la web. ¿Qué imprime este código?",
    code: code("js", `
const respuesta = Response.json({ id: 7 }, { status: 201 });
console.log(respuesta.status);
console.log(respuesta.headers.get("Content-Type"));
console.log(await respuesta.text());
const vacia = new Response(null, { status: 204 });
console.log(vacia.status, vacia.body === null);
`),
    options: opts(
      "201\ntext/plain\n[object Object]\n204 true",
      "200\napplication/json\n{\"id\":7}\n204 false",
      "201\nnull\n{\"id\":7}\n204 true",
      "201\napplication/json\n{\"id\":7}\n204 true",
    ),
    correct: "d",
    explanation:
      "`Response.json(datos, init)` serializa con `JSON.stringify`, pone `Content-Type: application/json` y respeta el `status` de `init`. Una respuesta 204 se crea con cuerpo `null` (con un cuerpo de texto lanzaría un `TypeError`), y entonces `body` es `null`. Es la API que la doc de Next.js usa en sus ejemplos (`Response.json(...)`, `new Response(null, { status: 204 })`).",
  },
  {
    id: "rh-params-promesa",
    kind: "predecir",
    concepts: ["next.route-handlers"],
    difficulty: "trampa",
    prompt:
      "En Next.js 16, el segundo argumento de un Route Handler dinámico es `{ params }`, y `params` es una `Promise`. Simulamos las dos formas de usarlo. ¿Qué imprime?",
    code: code("js", `
async function GET(request, { params }) {
  const { id } = await params;
  return Response.json({ id });
}
async function GetMal(request, { params }) {
  return Response.json({ id: params.id ?? "sin id" });
}
const ctx = { params: Promise.resolve({ id: "42" }) };
const req = new Request("https://app.test/api/items/42");
console.log(await (await GET(req, ctx)).text());
console.log(await (await GetMal(req, ctx)).text());
`),
    options: opts(
      '{"id":"42"}\n{"id":"sin id"}',
      '{"id":"42"}\n{"id":"42"}',
      '{"id":"sin id"}\n{"id":"sin id"}',
      '{"id":"42"}\nUncaught TypeError',
    ),
    correct: "a",
    explanation:
      "Una `Promise` no tiene propiedad `id`: `params.id` es `undefined` y el `??` cae al valor por defecto, sin error. Hay que hacer `await params`. La doc de Next.js indica que `context.params` es una promesa desde la v15 y que `RouteContext<'/users/[id]'>` tipa el contexto, de modo que TypeScript te avisa del olvido (lo comprobarás en un ejercicio).",
  },
  {
    id: "rh-searchparams",
    kind: "predecir",
    concepts: ["next.route-handlers"],
    difficulty: "trampa",
    prompt:
      "Un handler `GET /api/items` lee su query con `request.nextUrl.searchParams` (que es un `URLSearchParams` estándar). Con esta URL, ¿qué imprime?",
    code: code("js", `
const url = new URL("https://app.test/api/items?q=react&q=next&limite=");
console.log(url.searchParams.get("q"));
console.log(url.searchParams.getAll("q").join("|"));
console.log(JSON.stringify(url.searchParams.get("limite")));
console.log(url.searchParams.get("orden"));
console.log(Number(url.searchParams.get("limite")));
`),
    options: opts(
      'next\nreact|next\n""\nnull\n0',
      'react\nreact|next\nnull\nnull\nNaN',
      'react\nreact|next\n""\nnull\n0',
      'react\nreact\n""\nundefined\n0',
    ),
    correct: "c",
    explanation:
      "`get` devuelve el primer valor (`react`); `getAll` devuelve todos. `?limite=` existe pero vacío: `get` da la cadena vacía (no `null`), y `Number(\"\")` es `0`, no `NaN`. Un parámetro ausente da `null`. Por eso validar un número de la query exige comprobar la cadena (`/^\\d+$/`) antes de convertirla, como harás en el ejercicio.",
  },
  {
    id: "rh-headers-proxy",
    kind: "predecir",
    concepts: ["next.proxy"],
    difficulty: "base",
    prompt:
      "El patrón de la doc de Proxy para pasar información a tu aplicación es clonar las cabeceras de la petición, modificarlas y reenviarlas con `NextResponse.next({ request: { headers } })`. Con la API estándar `Headers`, ¿qué imprime?",
    code: code("js", `
const original = new Headers({ "X-Usuario": "ana", Cookie: "sesion=abc" });
const reenviadas = new Headers(original);
reenviadas.set("x-usuario", "bea");
reenviadas.append("X-Traza", "1");
reenviadas.append("x-traza", "2");
console.log(original.get("X-USUARIO"));
console.log(reenviadas.get("X-Usuario"));
console.log(reenviadas.get("x-traza"));
console.log(reenviadas.has("cookie"));
`),
    options: opts(
      "bea\nbea\n1, 2\ntrue",
      "ana\nbea\n1, 2\ntrue",
      "ana\nbea\n2\ntrue",
      "ana\nbea\n1, 2\nfalse",
    ),
    correct: "b",
    explanation:
      "Los nombres de cabecera no distinguen mayúsculas. `new Headers(original)` crea una copia independiente: `set` en la copia no toca el original (`ana`). `append` no sustituye: junta los valores con `, `. Y la copia conserva `Cookie` (por eso la doc de Next.js avisa de que copiar todas las cabeceras de entrada hacia otro servidor reenvía también la cookie y el `Authorization` del usuario).",
  },
  {
    id: "rh-cookie-optimista",
    kind: "predecir",
    concepts: ["next.proxy"],
    difficulty: "trampa",
    prompt:
      "Un proxy hace la comprobación \"optimista\" que recomienda la doc: solo mira si existe la cookie de sesión, sin consultar la base de datos. Modelamos su decisión. ¿Qué imprime?",
    code: code("js", `
function proxyDecide(cookieHeader) {
  const tieneSesion = /(?:^|;\\s*)sesion=/.test(cookieHeader ?? "");
  return tieneSesion ? "dejar pasar" : "redirigir a /login";
}
console.log(proxyDecide("sesion=eyJhbGciOiJub25lIn0"));
console.log(proxyDecide("sesion=basura"));
console.log(proxyDecide("tema=oscuro"));
console.log(proxyDecide(undefined));
`),
    options: opts(
      "dejar pasar\nredirigir a /login\nredirigir a /login\nredirigir a /login",
      "dejar pasar\nredirigir a /login\ndejar pasar\nredirigir a /login",
      "dejar pasar\ndejar pasar\ndejar pasar\nredirigir a /login",
      "dejar pasar\ndejar pasar\nredirigir a /login\nredirigir a /login",
    ),
    correct: "d",
    explanation:
      "Una comprobación de existencia no valida el contenido: cualquier valor de `sesion`, incluso uno inventado, deja pasar. Es lo que la doc llama chequeo optimista: sirve para ahorrar un viaje a quien claramente no ha iniciado sesión, pero no demuestra que la sesión sea auténtica. La validación real (firma, caducidad, base de datos) tiene que ocurrir cerca de los datos.",
  },
  {
    id: "rh-page-y-route",
    kind: "opcion",
    concepts: ["next.route-handlers"],
    difficulty: "base",
    prompt:
      "Quieres que `/dashboard` muestre una página HTML y que exista un endpoint JSON con los mismos datos. ¿Qué estructura de archivos es válida en el App Router?",
    options: opts(
      "`app/dashboard/page.tsx` y `app/dashboard/route.ts` (con un `GET`), cada uno atendiendo según la cabecera `Accept`",
      "`app/page.tsx` y `app/route.ts` en la raíz, porque la raíz admite las dos cosas",
      "`app/dashboard/page.tsx` y `app/api/dashboard/route.ts`: son rutas distintas",
      "`app/dashboard/route.ts` que exporte `default` para la página y `GET` para el JSON",
    ),
    correct: "c",
    explanation:
      "La doc es explícita: no puede haber un `route.js` en el mismo segmento que un `page.js` (cada uno toma todos los verbos HTTP de esa ruta), tampoco en la raíz. `app/page.js` junto a `app/api/route.js` es válido porque son rutas distintas. Un `route` no participa en layouts ni en navegaciones del cliente y no exporta un componente por defecto.",
  },
  {
    id: "rh-metodos-no-soportados",
    kind: "opcion",
    concepts: ["next.route-handlers"],
    difficulty: "base",
    prompt:
      "Este `app/api/items/route.ts` solo exporta `GET` y `POST`. Se ha probado en un build de producción con Next.js 16.4.6. ¿Qué responde a un `DELETE` y a un `OPTIONS`?",
    code: code("ts", `
export async function GET(request: Request) {
  return Response.json({ ok: true });
}
export async function POST(request: Request) {
  return Response.json({ ok: true }, { status: 201 });
}
`),
    options: opts(
      "DELETE: 405 Method Not Allowed. OPTIONS: lo implementa Next.js automáticamente y devuelve 204 con la cabecera `Allow` según los métodos exportados",
      "DELETE: 404, porque la ruta no tiene ese método. OPTIONS: también 404",
      "DELETE: 500, porque falta la función. OPTIONS: 405",
      "DELETE: 405. OPTIONS: 405 también, hay que exportar `OPTIONS` a mano siempre",
    ),
    correct: "a",
    explanation:
      "La doc dice que un método no soportado devuelve 405 y que, si no defines `OPTIONS`, Next.js lo implementa y rellena `Allow` con los otros métodos. Lo medimos: `DELETE` dio 405 y `OPTIONS` dio 204 con `allow: GET, HEAD, OPTIONS, POST` (Next.js también implementa `HEAD` a partir de `GET`).",
  },
  {
    id: "rh-cache-components-get",
    kind: "opcion",
    concepts: ["next.route-handlers"],
    difficulty: "trampa",
    prompt:
      "El proyecto usa Cache Components (como este curso). Tres Route Handlers `GET`, sin ninguna opción de configuración. ¿Cuáles se prerrenderizan en `next build` y cuáles se ejecutan en cada petición?",
    code: code("ts", `
// app/api/proyecto/route.ts
export async function GET() {
  return Response.json({ nombre: "LearnReact" });
}

// app/api/azar/route.ts
export async function GET() {
  return Response.json({ n: Math.random() });
}

// app/api/productos/route.ts
import { cacheLife } from "next/cache";
export async function GET() {
  return Response.json(await productos());
}
async function productos() {
  "use cache";
  cacheLife("hours");
  return await db.query("SELECT * FROM products");
}
`),
    options: opts(
      "Los tres son estáticos: un `GET` se cachea por defecto",
      "Ninguno: los Route Handlers nunca se cachean, ni con Cache Components",
      "`proyecto` es dinámico porque nadie lo ha marcado con `dynamic = 'force-static'`; los otros dos, estáticos",
      "`proyecto` y `productos` se prerrenderizan (`productos` se refresca según `cacheLife`); `azar` se ejecuta en cada petición porque `Math.random()` no es determinista",
    ),
    correct: "d",
    explanation:
      "Con Cache Components, un `GET` sigue el modelo de las rutas de UI: se ejecuta al recibir la petición, salvo que no use datos de petición ni operaciones no deterministas, en cuyo caso se prerrenderiza. `Math.random()` detiene el prerender. `use cache` (en una función auxiliar, no en el cuerpo del handler) permite incluir datos no cacheados en la respuesta estática. En una prueba real con 16.4.6, `next build` marcó `proyecto` y `productos` como estáticos (este con revalidación de 1 h) y `azar` como dinámico. Sin Cache Components, la regla vieja era distinta: `GET` no se cachea por defecto y hay que optar con `dynamic = 'force-static'`.",
  },
  {
    id: "rh-matcher-no-cubre",
    kind: "opcion",
    concepts: ["next.proxy"],
    difficulty: "trampa",
    prompt:
      "Un `proxy.ts` redirige a `/login` cuando falta la cookie de sesión y declara `matcher: ['/panel/:path*']`. Un compañero descubre que `GET /api/export` (un Route Handler) devuelve el CSV sin sesión. ¿Cuál es la explicación correcta?",
    options: opts(
      "El proxy se ejecuta en todas las peticiones, así que el fallo es de la cookie",
      "El proxy no se ejecuta para `/api/export`: el matcher no lo incluye. Nadie más comprueba la sesión en ese handler",
      "Next.js protege automáticamente los Route Handlers cuando hay un proxy en el proyecto",
      "El proxy solo protege páginas; los Route Handlers quedan fuera por diseño del framework",
    ),
    correct: "b",
    explanation:
      "Con un `matcher`, el proxy solo corre en las rutas que coinciden; sin matcher correría en todas las peticiones. Lo comprobamos: en un build real, una ruta fuera del matcher no recibió la cabecera que el proxy añade, y un handler en `/api/secreto` solo quedó protegido porque el matcher lo listaba. No hay herencia ni protección automática, y los Route Handlers sí pueden estar cubiertos por el proxy si el matcher los incluye. La doc lo resume así: no confíes solo en el proxy para autenticar y autorizar.",
  },
  {
    id: "rh-donde-autorizar",
    kind: "opcion",
    concepts: ["next.proxy", "next.route-handlers"],
    difficulty: "base",
    prompt:
      "Tu app tiene un proxy con chequeo optimista de cookie, un Route Handler `POST /api/facturas` y una Server Action que borra facturas. Según la documentación de Next.js, ¿dónde debe comprobarse de verdad que el usuario existe y tiene permiso?",
    options: opts(
      "Solo en el proxy, que se ejecuta antes que todo y es el sitio más centralizado",
      "En el componente de cliente, ocultando el botón si el usuario no es administrador",
      "Cerca de los datos: en cada Route Handler y Server Action (o en la capa de acceso a datos que usan), dejando el proxy como filtro optimista opcional",
      "En el `layout.tsx` raíz, porque se renderiza antes que cualquier página",
    ),
    correct: "c",
    explanation:
      "La guía de autenticación indica que Proxy puede hacer chequeos optimistas (solo leer la cookie, sin base de datos), pero no debe ser tu única defensa: las comprobaciones de seguridad deben hacerse lo más cerca posible de la fuente de datos. La doc de proxy añade que las Server Functions son peticiones POST a la ruta donde se usan, de modo que un matcher que excluya esa ruta las deja sin proxy, y pide verificar autenticación y autorización dentro de cada una. Ocultar un botón es presentación, no seguridad.",
  },
];
