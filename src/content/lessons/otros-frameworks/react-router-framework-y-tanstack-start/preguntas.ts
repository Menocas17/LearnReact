import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "fw-rr-que-anade-framework",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "base",
    prompt:
      "Tu equipo ya usa React Router en modo datos (`createBrowserRouter` con `loader` y `action`). Pasan a modo framework. ¿Qué cambia de verdad?",
    options: opts(
      "Los `loader` y `action` solo existen en modo framework: en modo datos no se pueden declarar.",
      "Hay que reescribir las rutas con otra API sin relación con la del modo datos, porque el modo framework es otro router.",
      "El modo framework envuelve el modo datos con un plugin de Vite: las rutas pasan a declararse en `app/routes.ts`, se generan tipos por ruta y se puede renderizar en servidor, de forma estática o como SPA.",
      "El modo framework obliga a usar React Server Components en todas las rutas.",
    ),
    correct: "c",
    explanation:
      "La documentación de React Router describe los tres modos como capas: el modo datos añade `loader`, `action` y `useFetcher` al declarativo, y el modo framework «envuelve el modo datos con un plugin de Vite» para añadir tipos seguros, división de código inteligente y estrategias de renderizado SPA, SSR y estático. Los `loader` y `action` ya existen en modo datos (opción a, falsa), el modelo de rutas es el mismo con otra forma de declararlas (b) y los Server Components no son un requisito del modo framework (d). En el proyecto de comprobación (react-router 8.5.5) las rutas se declaran en `app/routes.ts` y `react-router typegen` genera los tipos `Route.*`.",
  },
  {
    id: "fw-rr-loader-donde-corre",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "trampa",
    prompt:
      "En modo framework con `ssr: true`, la ruta `productos/:id` exporta `loader` (sin `clientLoader`). El usuario abre `/` (primera carga), hace clic en un `<Link to=\"/productos/7\">` y la navegación se completa sin recargar el documento. ¿Dónde se ejecuta ese `loader` en la navegación?",
    options: opts(
      "En el servidor: el navegador pide a React Router los datos con un `fetch` (una petición `GET /productos/7.data`) y el servidor ejecuta el loader.",
      "En el navegador: tras la primera carga, el código del loader viaja en el bundle del cliente.",
      "En el navegador, y el servidor solo lo ejecuta en la primera carga.",
      "En ninguna parte: el loader solo se ejecuta en la carga del documento y la navegación reutiliza esos datos.",
    ),
    correct: "a",
    explanation:
      "La documentación lo dice así: con renderizado en servidor, el `loader` se usa tanto en la carga inicial como en las navegaciones, y estas llaman al loader mediante un `fetch` automático del navegador al servidor. Lo comprobamos con react-router 8.5.5 y Chromium: al hacer clic en el enlace, la única petición fue `GET /productos/7.data`, y en el bundle del cliente no está el texto del loader (sí en el del servidor). Si quieres que corra en el navegador, defines un `clientLoader`.",
  },
  {
    id: "fw-rr-action-formdata",
    kind: "predecir",
    concepts: ["fw.react-router-framework"],
    difficulty: "trampa",
    prompt:
      "Un `action` de React Router recibe un `request` estándar. Aquí lo ejecutamos a mano, con un envío al que le falta el campo `precio`. ¿Qué imprime?",
    code: code("js", `
const request = new Request("http://app.test/productos/7", {
  method: "POST",
  body: new URLSearchParams({ titulo: "Hola" }),
});

async function action({ request }) {
  const formData = await request.formData();
  return {
    guardado: String(formData.get("titulo")),
    precio: String(formData.get("precio")),
  };
}

const r = await action({ request });
console.log(r.guardado + "|" + r.precio);
`),
    options: opts(
      "Hola|undefined",
      "Hola|",
      "Hola|0",
      "Hola|null",
    ),
    correct: "d",
    explanation:
      "`FormData.get` devuelve `null` cuando el campo no existe (MDN), y `String(null)` es `\"null\"`: sin validar, ese texto acabaría guardado. Es el error clásico de las actions: el `request` es un `Request` estándar, `formData()` lo lee igual que en cualquier servidor y todo lo que llega es entrada no confiable (strings o `null`, nunca números). Valida cada campo antes de usarlo.",
  },
  {
    id: "fw-rr-action-revalidacion",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "base",
    prompt:
      "En modo framework con JavaScript ya cargado, la ruta `/productos/7` tiene `loader` y `action`, y su componente pinta `<Form method=\"post\">`. El usuario envía el formulario. ¿Qué peticiones hace el navegador?",
    options: opts(
      "Una sola: `POST /productos/7`, que devuelve un documento HTML completo y recarga la página.",
      "`POST /productos/7.data` (la action) y, cuando termina, `GET /productos/7.data` para volver a ejecutar el loader (revalidación).",
      "Solo `POST /productos/7.data`: el loader no se vuelve a ejecutar hasta que el usuario recarga.",
      "Primero `GET /productos/7.data` y después `POST /productos/7.data`, para tener los datos listos antes de mutar.",
    ),
    correct: "b",
    explanation:
      "Tras una action, React Router revalida los loaders de la página: según la documentación, cuando una action termina, todos los datos de loaders de la página se vuelven a pedir. En nuestra prueba (react-router 8.5.5 + Chromium) las peticiones fueron exactamente `POST /productos/7.data` y `GET /productos/7.data`, y el `<p>` con el `actionData` apareció sin recargar el documento. El envío sin JavaScript sí hace un `POST` al documento (opción a), pero no es el caso planteado. La revalidación y sus optimizaciones se explican en la lección de loaders y actions.",
  },
  {
    id: "fw-rr-bundle-cliente",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "base",
    prompt:
      "Una ruta de React Router (modo framework) tiene un `loader` que consulta la base de datos con una librería solo de Node y una constante interna del servidor. ¿Qué llega al navegador al compilar con `react-router build`?",
    options: opts(
      "Todo el módulo de la ruta, incluido el loader: para ocultarlo hay que moverlo a un archivo `.server.ts`.",
      "El `loader` y el `action` se eliminan de los bundles del cliente; al navegador llegan solo sus resultados, serializados.",
      "El loader llega al navegador pero cifrado, y solo el servidor tiene la clave para ejecutarlo.",
      "Nada de la ruta: en modo framework todo el código de una ruta con `loader` se queda en el servidor, también el componente.",
    ),
    correct: "b",
    explanation:
      "La documentación indica que la función `loader` se elimina de los bundles del cliente para poder usar APIs solo de servidor sin que lleguen al navegador. Lo comprobamos: una cadena literal del loader aparece en `build/server/index.js` y no aparece en ningún archivo de `build/client`. No hace falta un archivo `.server.ts` para eso (opción a), no hay cifrado (c) y el componente sí se envía al navegador porque se hidrata (d). Los resultados viajan serializados: además de primitivos, los loaders pueden devolver `Date`, `Map`, `Set` y promesas; en nuestra prueba, un `Date` y un `Map` devueltos por el loader seguían siendo `Date` y `Map` en el componente tras una navegación.",
  },
  {
    id: "fw-rr-prerender",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "trampa",
    prompt:
      "`react-router.config.ts` declara `ssr: true` y `async prerender() { return [\"/\", \"/productos/7\"]; }`. El loader de `/productos/7` lee el precio de una base de datos. Tras desplegar, alguien cambia el precio en la base de datos. ¿Qué ve un visitante de `/productos/7`?",
    options: opts(
      "El precio nuevo: el servidor ejecuta el loader en cada petición aunque la URL esté prerenderizada.",
      "El precio nuevo después de la primera visita, porque el prerender solo guarda la primera respuesta.",
      "El precio nuevo, porque el navegador revalida el loader al hidratar.",
      "El precio del momento del build: el HTML y los datos de esa URL se generaron en `react-router build`; hasta el siguiente build solo cambian si dejas de prerenderizar esa URL.",
    ),
    correct: "d",
    explanation:
      "La documentación define el prerender como una operación de build que genera HTML estático y los datos de navegación para una lista de URLs, usando los loaders en el build. Lo comprobamos: el build imprimió `Prerender (html): /productos/7 -> build/client/productos/7/index.html` y `Prerender (data): /productos/7 -> build/client/productos/7.data`, y el `<h1>` ya estaba dentro del HTML estático. Las URLs que no están en la lista se renderizan en servidor como de costumbre. Es perfecto para páginas que cambian poco y una trampa para las que cambian a diario.",
  },
  {
    id: "fw-rr-spa-sin-loader",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "trampa",
    prompt:
      "Decides desplegar el catálogo como SPA estática con `ssr: false` en `react-router.config.ts`. La ruta `productos/:id`, que no es la raíz, sigue exportando `export async function loader` y `export async function action`. ¿Qué pasa al ejecutar `react-router build`?",
    options: opts(
      "El build falla con un error de «SPA Mode» que nombra los exports no válidos `loader` y `action` de esa ruta; en modo SPA se usan `clientLoader` y `clientAction`.",
      "El build termina bien y el loader se ejecuta en el navegador en cada navegación, como si fuera un `clientLoader`.",
      "El build termina bien y el loader se ignora en silencio: el componente recibe `loaderData` como `undefined`.",
      "El build termina bien y un servidor Node, que hay que desplegar aparte, ejecuta el loader en cada petición.",
    ),
    correct: "a",
    explanation:
      "Con `ssr: false` no hay servidor en tiempo de ejecución que ejecute loaders y actions. Lo comprobamos con react-router 8.5.5: el build falló con `SPA Mode: 2 invalid route export(s) in routes/producto.tsx: loader, action`. Al renombrarlos a `clientLoader` y `clientAction`, el build terminó y escribió `build/client/index.html` («SPA Mode: Generated»). La documentación del modo SPA añade que solo la ruta raíz puede tener un `loader`, que se ejecuta en el build.",
  },
  {
    id: "fw-ts-loader-isomorfico",
    kind: "opcion",
    concepts: ["fw.tanstack-start"],
    difficulty: "trampa",
    prompt:
      "En TanStack Start, una ruta tiene `loader: async () => db.query(process.env.DATABASE_URL!, ...)` y, al abrir la página, funciona bien con SSR. Luego el usuario navega a ella con un `<Link>` desde otra ruta. ¿Qué ocurre?",
    options: opts(
      "Nada especial: los loaders de TanStack Start se ejecutan siempre en el servidor, en la carga y en las navegaciones.",
      "Start elimina el loader del bundle del cliente igual que React Router, y la navegación pide los datos al servidor por red.",
      "El loader se ejecuta en el navegador durante la navegación (los loaders son isomórficos: servidor en el SSR, cliente al navegar), así que ese acceso directo a la base de datos va en el bundle del cliente y no puede funcionar allí.",
      "La navegación con `<Link>` recarga el documento completo, así que el loader vuelve a ejecutarse en el servidor.",
    ),
    correct: "c",
    explanation:
      "La documentación del modelo de ejecución de Start dice que los `loader` son isomórficos: corren en el servidor durante el SSR y en el cliente durante la navegación, y recomienda no poner secretos en ellos y llamar a una server function. Lo comprobamos con @tanstack/react-start 1.170.3 y Chromium: un loader que anota `typeof window` devolvió `servidor` en la carga y `navegador` tras hacer clic en el enlace, sin recargar el documento. La diferencia con React Router es la más importante de esta lección: allí el `loader` es solo de servidor; aquí, lo que es solo de servidor es una `createServerFn`.",
  },
  {
    id: "fw-ts-server-fn-red",
    kind: "opcion",
    concepts: ["fw.tanstack-start"],
    difficulty: "base",
    prompt:
      "Un loader de TanStack Start llama a `getInfo({ data: { id: \"z\" } })`, donde `getInfo = createServerFn({ method: \"GET\" })...handler(...)`. La llamada ocurre en una navegación en el navegador. ¿Qué pasa?",
    options: opts(
      "El `handler` se ejecuta en el navegador, porque el bundle del cliente incluye su código.",
      "En el cliente la función es un resguardo (stub) que hace un `fetch` `GET` a `/_serverFn/<id>`; el `handler` se ejecuta en el servidor y su resultado vuelve por la red.",
      "La llamada falla: las server functions solo se pueden invocar durante el SSR, nunca desde el navegador.",
      "Siempre se envía con `POST`, aunque la declares con `method: \"GET\"`.",
    ),
    correct: "b",
    explanation:
      "Según la documentación, el proceso de build sustituye la implementación de las server functions por resguardos RPC en el bundle del cliente («el código real del servidor nunca llega al navegador»), y por defecto una `createServerFn` usa `GET` (con `{ method: \"POST\" }` se cambia). Lo comprobamos: tras hacer clic en el enlace, Chromium hizo una única petición a la URL `GET /_serverFn/<id>?payload=…` (el payload va serializado en la query) y el resultado indicaba `where: \"servidor\"`; además, la cadena secreta definida junto al handler no aparecía en `dist/client` (sí en `dist/server`).",
  },
  {
    id: "fw-ts-validator-tipos",
    kind: "opcion",
    concepts: ["fw.tanstack-start"],
    difficulty: "base",
    prompt:
      "Dada esta server function, ¿cuál de estas líneas compila sin errores con `strict`?",
    code: code("ts", `
import { createServerFn } from "@tanstack/react-start";

export const getInfo = createServerFn({ method: "GET" })
  .validator((d: { id: string }) => d)
  .handler(async ({ data }) => ({ id: data.id, n: data.id.length }));
`),
    options: opts(
      "`await getInfo({ data: { id: 1 } })`",
      "`await getInfo()`",
      "`const n: number = (await getInfo({ data: { id: \"x\" } })).n`",
      "`const s: string = (await getInfo({ data: { id: \"x\" } })).n`",
    ),
    correct: "c",
    explanation:
      "El tipo del parámetro del validador (`{ id: string }`) pasa a ser el tipo de `data` en la llamada, y el tipo de retorno del `handler` se infiere (`{ id: string; n: number }`). Comprobado con TypeScript 5.9.3 y @tanstack/react-start 1.170.3: la opción a da TS2322 (`number` no se asigna a `string`), la b da TS2554 (se esperaba 1 argumento), la d da TS2322 (`number` no se asigna a `string`) y la c compila. Ojo: estos tipos solo vigilan lo que escribes tú; lo que llega por la red es entrada no confiable y el validador (aquí una función; la documentación admite también un esquema de una librería) debe comprobarlo en tiempo de ejecución.",
  },
  {
    id: "fw-rr-tipos-generados",
    kind: "opcion",
    concepts: ["fw.react-router-framework"],
    difficulty: "base",
    prompt:
      "Con los tipos generados por `react-router typegen`, esta ruta devuelve `{ id: params.id, nombre, largo: 21 }` desde su `loader` y su `action` devuelve `{ guardado: String(...) }`. ¿Qué línea compila con `strict`?",
    code: code("tsx", `
import type { Route } from "./+types/producto";

export default function Producto({ loaderData, actionData }: Route.ComponentProps) {
  // ¿Cuál de estas líneas compila?
  // (1) const n: number = loaderData.largo;
  // (2) const s: string = loaderData.largo;
  // (3) const x = loaderData.noExiste;
  // (4) const g: number = actionData?.guardado;
  return null;
}
`),
    options: opts(
      "La (1)",
      "La (2)",
      "La (3)",
      "La (4)",
    ),
    correct: "a",
    explanation:
      "`loaderData` se infiere del retorno del `loader` de esa ruta: `{ id: string; nombre: string; largo: number }`, así que `largo` es `number` (1 compila). Comprobado con TypeScript 5.9.3 sobre los tipos generados por react-router 8.5.5: la (2) da TS2322, la (3) da TS2339 (la propiedad no existe) y la (4) da TS2322, porque `actionData` es `undefined` hasta que hay un envío y `guardado` es `string`. Los tipos se generan a partir del código de cada ruta, no se escriben a mano.",
  },
];
