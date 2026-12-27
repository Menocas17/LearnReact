import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "back-baas-rls-predecir",
    kind: "predecir",
    concepts: ["back.baas"],
    difficulty: "trampa",
    prompt:
      "Un modelo en JavaScript puro del comportamiento de Row Level Security descrito en la documentación de Supabase (con rol `service` que se salta las reglas). ¿Qué imprime?",
    code: code("js", `
const notas = [
  { userId: "u1", texto: "a" },
  { userId: "u2", texto: "b" },
];
const propias = (fila, ctx) => ctx.uid === fila.userId;

function select({ rls, policies }, ctx) {
  const filas =
    ctx.role === "service" || !rls
      ? notas
      : notas.filter((f) => policies.some((p) => p(f, ctx)));
  return filas.map((f) => f.texto).join(",") || "(nada)";
}

console.log(select({ rls: false, policies: [] }, { role: "anon", uid: null }));
console.log(select({ rls: true, policies: [] }, { role: "authenticated", uid: "u1" }));
console.log(select({ rls: true, policies: [propias] }, { role: "authenticated", uid: "u1" }));
console.log(select({ rls: true, policies: [propias] }, { role: "anon", uid: null }));
console.log(select({ rls: true, policies: [propias] }, { role: "service", uid: null }));
`),
    options: opts(
      "a,b\na,b\na\n(nada)\na,b",
      "a,b\n(nada)\na\n(nada)\na,b",
      "a,b\n(nada)\na\na,b\na,b",
      "(nada)\n(nada)\na\n(nada)\na,b",
    ),
    correct: "b",
    explanation:
      "Sin RLS la tabla expuesta es legible por cualquier rol con permiso (a,b). Con RLS activado y sin políticas no sale nada (la doc de Supabase: ningún dato accesible con la clave pública hasta crear políticas). Con la política `uid = userId`, Ana ve solo su fila; una petición anónima tiene `uid` nulo, que no es igual a ningún `userId` (nada), y el rol de servicio se salta RLS y lo ve todo. Es un modelo: lo hemos contrastado con Postgres real (PGlite) y la doc de Supabase, pero en Postgres la política se escribe en SQL.",
  },
  {
    id: "back-hono-cebolla-predecir",
    kind: "predecir",
    concepts: ["back.hono"],
    difficulty: "trampa",
    prompt:
      "Una simulación en JavaScript puro del encadenado de middleware (`await next()`) que describe la documentación de Hono. Se hacen dos peticiones: la primera con token y la segunda sin él. ¿Qué imprime el registro completo?",
    code: code("js", `
function compose(middleware, handler) {
  return async function run(c) {
    const dispatch = async (i) => {
      if (i === middleware.length) return handler(c);
      return middleware[i](c, () => dispatch(i + 1));
    };
    await dispatch(0);
  };
}

const log = [];
const logger = async (c, next) => {
  log.push("logger >");
  await next();
  log.push("logger < " + c.res.status);
};
const auth = async (c, next) => {
  log.push("auth >");
  if (!c.token) {
    c.res = { status: 401 };
    return;
  }
  await next();
  log.push("auth <");
};
const handler = async (c) => {
  log.push("handler");
  c.res = { status: 200 };
};

const run = compose([logger, auth], handler);
await run({ token: "t" });
await run({});
console.log(log.join("\\n"));
`),
    options: opts(
      "logger >\nauth >\nhandler\nauth <\nlogger < 200\nlogger >\nauth >\nhandler\nlogger < 200",
      "logger >\nauth >\nhandler\nlogger < 200\nauth <\nlogger >\nauth >\nlogger < 401",
      "logger >\nauth >\nhandler\nauth <\nlogger < 200\nlogger >\nauth >\nauth <\nlogger < 401",
      "logger >\nauth >\nhandler\nauth <\nlogger < 200\nlogger >\nauth >\nlogger < 401",
    ),
    correct: "d",
    explanation:
      "Es la \"cebolla\": el código antes de `next()` corre en orden de registro y el posterior en orden inverso (logger >, auth >, handler, auth <, logger <). En la segunda petición `auth` responde 401 sin llamar a `next()`: el handler no se ejecuta, tampoco el `auth <` (está después del `next()` que no se llamó), pero `logger` sí ve la respuesta al volver. Es el mismo orden que muestra la guía de middleware de Hono, y que hemos comprobado con Hono real.",
  },
  {
    id: "back-hono-fetch-estandar-predecir",
    kind: "predecir",
    concepts: ["back.hono"],
    difficulty: "base",
    prompt:
      "Un manejador escrito solo con `Request` y `Response` (APIs estándar, presentes en Node 22) y sin ningún framework ni servidor HTTP. ¿Qué imprime?",
    code: code("js", `
const rutas = [["GET", /^\\/users\\/(\\w+)$/, (req, [id]) => Response.json({ id })]];

async function manejar(request) {
  const { pathname } = new URL(request.url);
  for (const [metodo, patron, handler] of rutas) {
    const m = pathname.match(patron);
    if (m && request.method === metodo) return handler(request, m.slice(1));
  }
  return new Response("No encontrado", { status: 404 });
}

for (const [metodo, url] of [
  ["GET", "http://x/users/7"],
  ["POST", "http://x/users/7"],
  ["GET", "http://x/nada"],
]) {
  const res = await manejar(new Request(url, { method: metodo }));
  console.log(res.status, res.headers.get("content-type"), await res.text());
}
`),
    options: opts(
      "200 application/json {\"id\":\"7\"}\n404 text/plain;charset=UTF-8 No encontrado\n404 text/plain;charset=UTF-8 No encontrado",
      "200 application/json {\"id\":\"7\"}\n405 text/plain;charset=UTF-8 No encontrado\n404 text/plain;charset=UTF-8 No encontrado",
      "200 text/plain {\"id\":\"7\"}\n404 null No encontrado\n404 null No encontrado",
      "200 application/json {\"id\":7}\n404 text/plain;charset=UTF-8 No encontrado\n404 text/plain;charset=UTF-8 No encontrado",
    ),
    correct: "a",
    explanation:
      "`Response.json` fija `content-type: application/json` y serializa `{id:\"7\"}` (el grupo capturado es una cadena, por eso \"7\" lleva comillas). El POST a la misma ruta no coincide por método y cae al 404 (nuestro `manejar` no inventa un 405). Un `new Response(\"texto\")` recibe `text/plain;charset=UTF-8`. Lo importante: una función `(Request) => Response` es la forma que Hono, Cloudflare Workers, Deno o Bun comparten; Hono se construye sobre estas APIs de Web Standards.",
  },
  {
    id: "back-baas-claves-navegador",
    kind: "opcion",
    concepts: ["back.baas"],
    difficulty: "trampa",
    prompt:
      "En un proyecto Supabase, un Client Component de Next.js crea el cliente con `createClient(url, process.env.NEXT_PUBLIC_SUPABASE_KEY)`. Hay dos claves posibles en el panel: la clave publishable (`sb_publishable_…`, antes `anon`) y la secret (`sb_secret_…`, antes `service_role`). ¿Qué es correcto según la documentación?",
    options: opts(
      "Cualquiera de las dos sirve en el navegador porque Supabase las valida por origen",
      "La secret es más segura porque está pensada para clientes que no confían en el usuario",
      "En el navegador va la publishable (queda limitada por las políticas RLS); la secret se salta RLS y solo se usa en código de servidor que controlas",
      "Da igual cuál se use, siempre que RLS esté desactivado",
    ),
    correct: "c",
    explanation:
      "La doc de claves de API de Supabase: la publishable es para código que llega al usuario (navegador, móvil) y las políticas RLS limitan lo que alcanza; la secret mapea al rol `service_role` con `BYPASSRLS` y es para backend (servidores, Edge Functions, cron): \"bypasses every Row Level Security policy you have\". Supabase bloquea las secret en navegadores comprobando el User-Agent, pero lo presenta como salvaguarda, no como permiso. Además, la doc avisa de que la publishable no protege contra XSS, CSRF ni ingeniería inversa: por eso hay que activar RLS en las tablas.",
  },
  {
    id: "back-baas-rls-sin-politicas",
    kind: "opcion",
    concepts: ["back.baas"],
    difficulty: "trampa",
    prompt:
      "Activaste RLS en la tabla `notas` de Supabase y ahora la app (con la clave publishable) recibe listas vacías aunque hay filas. ¿Cómo lo interpretas?",
    options: opts(
      "Es lo esperado: con RLS activado y sin políticas no es accesible ningún dato por la API con esa clave; hay que crear una política (p. ej. `to authenticated using ((select auth.uid()) = user_id)`)",
      "Es un fallo de Supabase: RLS solo filtra, nunca oculta todo",
      "Lo arreglas desactivando RLS: así las filas vuelven a aparecer",
      "Hay que cambiar a la clave secret para que las políticas se apliquen",
    ),
    correct: "a",
    explanation:
      "La doc de RLS de Supabase: una vez activado, no se puede acceder a ningún dato por la API con una clave publishable hasta que se crean políticas. Desactivar RLS devuelve las filas, pero deja la tabla expuesta a cualquier rol con permisos (la propia doc avisa del peligro), y usar la clave secret no \"aplica\" las políticas: las salta. Lo correcto es escribir la política mínima que describe quién puede ver qué y probarla con casos de permitido y denegado.",
  },
  {
    id: "back-baas-admin-sdk-reglas",
    kind: "opcion",
    concepts: ["back.baas"],
    difficulty: "trampa",
    prompt:
      "Un proyecto Firebase deja Cloud Firestore con reglas que deniegan todo acceso desde clientes. Un Route Handler de Next.js usa el Admin SDK en el servidor y devuelve cualquier documento que le pidas por id. ¿Qué es correcto?",
    options: opts(
      "Las reglas de seguridad también se aplican al Admin SDK, así que el handler recibirá errores de permisos",
      "Las reglas protegen al handler porque el SDK se ejecuta dentro del proyecto de Firebase",
      "El handler solo funciona si añades `request.auth != null` a las reglas",
      "Las bibliotecas de servidor se saltan las Security Rules y se protegen con IAM; la autorización de ese handler es responsabilidad de tu código",
    ),
    correct: "d",
    explanation:
      "La documentación de reglas de Firestore indica que las bibliotecas de cliente de servidor (Admin SDK) se saltan las reglas de seguridad y que el acceso desde servidor se protege con IAM. Entonces ese handler es una puerta sin cerradura de reglas: debe comprobar sesión y permiso por su cuenta (lo que viste en la lección anterior).",
  },
  {
    id: "back-baas-firestore-vs-rtdb",
    kind: "opcion",
    concepts: ["back.baas"],
    difficulty: "base",
    prompt:
      "Un equipo duda entre Realtime Database y Cloud Firestore para una app nueva con listas filtradas y ordenadas. ¿Qué dice la comparación oficial de Firebase?",
    options: opts(
      "Realtime Database escala automáticamente y Firestore requiere sharding",
      "Firestore guarda los datos como colecciones de documentos con consultas indexadas por defecto; Realtime Database es un árbol JSON y sus consultas ordenan o filtran por una propiedad, no ambas cosas; la doc recomienda Firestore a clientes nuevos",
      "Ambas tienen el mismo modelo de datos y solo se diferencian en el precio",
      "Firestore es un árbol JSON y Realtime Database, una colección de documentos",
    ),
    correct: "b",
    explanation:
      "Es la tabla de la comparación oficial entre Realtime Database y Firestore: Firestore almacena colecciones de documentos y sus consultas están indexadas por defecto (su rendimiento depende del tamaño del resultado, no del conjunto); Realtime Database es un gran árbol JSON, \"puede ordenar o filtrar por una propiedad, pero no ambas\" y su escalado requiere sharding. La página recomienda Firestore para clientes nuevos. Aquí solo hay lo que dice la doc; los costes se miden en operaciones de documento, almacenamiento y ancho de banda, con una cuota gratuita, y debes consultar la tabla de precios vigente.",
  },
  {
    id: "back-baas-metadata-rol",
    kind: "opcion",
    concepts: ["back.baas"],
    difficulty: "trampa",
    prompt:
      "En una política RLS de Supabase quieres permitir algo solo a administradores. Dos compañeros proponen leer el rol de `raw_user_meta_data` (los metadatos que la persona puede editar al actualizar su perfil) o de `raw_app_meta_data`. ¿Cuál es la opción defendible?",
    options: opts(
      "`raw_user_meta_data`, porque es donde la app guarda los datos del usuario",
      "Las dos son equivalentes: ambas las controla el servidor",
      "`raw_app_meta_data`: la doc dice que `raw_user_meta_data` puede ser modificado por los usuarios y no debe usarse para autorización",
      "Ninguna: los roles nunca pueden usarse en políticas",
    ),
    correct: "c",
    explanation:
      "La doc de RLS de Supabase lo advierte: `raw_user_meta_data` puede cambiarlo el propio usuario, así que no sirve para autorizar; `raw_app_meta_data` es el lugar adecuado para datos de autorización. También avisa de que un JWT puede estar desactualizado hasta que se refresque, así que los cambios de rol pueden tardar en reflejarse.",
  },
  {
    id: "back-hono-adaptador-node",
    kind: "opcion",
    concepts: ["back.hono"],
    difficulty: "base",
    prompt:
      "Copias a un proyecto Node un ejemplo pensado para Cloudflare Workers: `const app = new Hono(); app.get(\"/\", (c) => c.text(\"hola\")); export default app;`. Ejecutas `node app.js` y el proceso termina sin escuchar en ningún puerto. ¿Qué falta?",
    options: opts(
      "Cambiar Hono por Express, porque Hono solo funciona en el edge",
      "Instalar un polyfill de `fetch`, porque Node no tiene `Request` ni `Response`",
      "Añadir `app.listen(3000)`, como en Express",
      "Arrancar un servidor con el adaptador `@hono/node-server`: `serve({ fetch: app.fetch, port })` (el puerto por defecto es 3000); Hono no escucha por sí mismo, solo expone un manejador `fetch`",
    ),
    correct: "d",
    explanation:
      "La doc de Hono para Node: Hono no se diseñó primero para Node y se ejecuta allí con el adaptador `@hono/node-server`, cuyo `serve()` recibe `app` o `{ fetch: app.fetch, port }` (3000 por defecto) y devuelve el servidor de `node:http`. En el edge (Workers) el entorno recibe `export default app` y llama a su `fetch`. Hemos ejecutado ambas formas: `app.request()` sin red, `app.fetch(new Request(...))` y un `serve()` real consultado con `fetch`.",
  },
  {
    id: "back-hono-validator-content-type",
    kind: "opcion",
    concepts: ["back.hono"],
    difficulty: "trampa",
    prompt:
      "Una ruta `app.post(\"/posts\", validator(\"json\", …), handler)` valida el campo `title`. En un test, `await app.request(\"/posts\", { method: \"POST\", body: JSON.stringify({ title: \"Hola\" }) })` recibe un 400 por \"title inválido\". ¿Por qué?",
    options: opts(
      "La petición no lleva `Content-Type: application/json`: Hono no interpreta el cuerpo como JSON y el validador recibe `{}`; hay que enviar la cabecera, también en los tests",
      "`app.request` no admite cuerpos",
      "El método POST no se puede validar con `validator`",
      "`title` debe ir en la query string",
    ),
    correct: "a",
    explanation:
      "La guía de validación de Hono avisa de que para validar `json` (y `form`) la petición debe llevar la cabecera `content-type` correspondiente; si no, el cuerpo no se parsea y el callback recibe `{}`. Lo hemos reproducido con Hono real: sin la cabecera sale 400 con el mismo cuerpo; con `content-type: application/json` el handler recibe `{ title: \"Hola\" }`. Los tests con `app.request()` son útiles precisamente porque pasan por el mismo camino que una petición real.",
  },
  {
    id: "back-hono-orden-middleware",
    kind: "opcion",
    concepts: ["back.hono"],
    difficulty: "trampa",
    prompt:
      "En una app Hono se registra primero `app.get(\"/privado\", handler)` y después `app.use(\"*\", comprobarAuth)`. ¿Qué ocurre al pedir `/privado` sin credenciales?",
    options: opts(
      "Recibe 401: `app.use(\"*\")` protege todas las rutas, estén registradas antes o después",
      "Hono lanza un error al arrancar por registrar un middleware tras una ruta",
      "Se ejecuta el handler y devuelve 200: la ejecución sigue el orden de registro, así que el middleware declarado después no se aplica a esa ruta",
      "Se ejecuta primero `comprobarAuth` porque los middleware siempre van antes que los handlers",
    ),
    correct: "c",
    explanation:
      "La guía de middleware de Hono lo dice: la ejecución sigue el orden de las llamadas a `app.use()` y de registro de rutas. Con Hono 5.0.5 lo hemos medido: `/privado` (registrada antes) devolvió 200 y una ruta registrada después del middleware recibió 401. Es un error muy fácil de introducir y no avisa: declara los middleware de seguridad antes de las rutas que deben proteger, y comprueba cada ruta sensible con un test sin credenciales.",
  },
];
