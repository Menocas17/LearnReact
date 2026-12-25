import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rr-loader-antes-de-render",
    kind: "opcion",
    concepts: ["routing.loaders-actions"],
    difficulty: "base",
    prompt:
      "Una app con `createBrowserRouter` define `{ path: \"informes/:id\", loader, Component: Informe }`. El usuario está en `/inicio` y hace clic en un enlace a `/informes/7`, cuyo loader tarda 2 segundos. ¿Qué ocurre durante esos 2 segundos?",
    options: opts(
      "Se monta `Informe` enseguida con `useLoaderData()` a `undefined` y un efecto del router pide los datos",
      "Sigue visible la pantalla anterior (`/inicio`) mientras `useNavigation().state` vale `\"loading\"`; `Informe` se renderiza cuando el loader termina",
      "Se muestra una pantalla en blanco: el router desmonta la ruta actual en cuanto empieza la navegación",
      "El loader solo se ejecuta la primera vez que se entra en `/informes/7`; después la ruta usa la caché del router",
    ),
    correct: "b",
    explanation:
      "La documentación lo dice así (traducción nuestra): «a medida que el usuario navega, los loaders se llaman antes de que se renderice el componente de la ruta». Mientras tanto, el router sigue mostrando la ubicación anterior y `useNavigation()` informa del estado `loading` (comprobado ejecutando `createMemoryRouter` con `RouterProvider`: a mitad de la navegación el HTML seguía siendo el de la página anterior). No hay `undefined` que gestionar en el componente, y el router no guarda en caché los datos entre visitas: vuelve a pedirlos cuando hay que revalidar.",
  },
  {
    id: "rr-loaders-en-paralelo-sim",
    kind: "predecir",
    concepts: ["routing.proteccion"],
    difficulty: "trampa",
    prompt:
      "Simulación en JavaScript puro de lo que ocurre cuando el loader de un layout lanza una redirección y el de su ruta hija ya está pidiendo datos. ¿Qué imprime?",
    code: code("js", `
const log = (m) => console.log(m);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function loaderLayout() {
  log("layout: compruebo la sesión");
  await espera(1);
  throw { redirect: "/login" };
}
async function loaderInforme() {
  log("informe: pido datos privados");
  await espera(10);
  log("informe: datos recibidos");
  return ["factura-1"];
}

try {
  await Promise.all([loaderLayout(), loaderInforme()]);
} catch (e) {
  log("router: redirige a " + e.redirect);
}
await espera(20);
log("fin");
`),
    options: opts(
      "layout: compruebo la sesión\ninforme: pido datos privados\nrouter: redirige a /login\nfin",
      "layout: compruebo la sesión\nrouter: redirige a /login\nfin",
      "layout: compruebo la sesión\ninforme: pido datos privados\nrouter: redirige a /login\ninforme: datos recibidos\nfin",
      "layout: compruebo la sesión\ninforme: pido datos privados\ninforme: datos recibidos\nrouter: redirige a /login\nfin",
    ),
    correct: "c",
    explanation:
      "Los dos loaders arrancan a la vez (`Promise.all` los llama antes de esperar a ninguno), así que el segundo ya ha pedido sus datos cuando el primero rechaza. `Promise.all` rechaza en cuanto falla uno, pero no cancela al otro: `informe` termina 10 ms después. Es la maqueta de lo que dice la documentación de React Router: los loaders se ejecutan en paralelo, por lo que un loader padre no puede «proteger» a los hijos.",
  },
  {
    id: "rr-action-400-sin-revalidar",
    kind: "opcion",
    concepts: ["routing.loaders-actions"],
    difficulty: "trampa",
    prompt:
      "Una ruta tiene `loader` (lista de tareas) y `action` (crear tarea). La action valida el formulario y, si falta el título, hace `return data({ errores: { titulo: \"Falta el título\" } }, { status: 400 })`. El usuario envía el formulario vacío. ¿Qué pasa?",
    options: opts(
      "El loader no se vuelve a ejecutar y `useActionData()` devuelve `{ errores: … }` para pintar el mensaje en el formulario",
      "El loader se vuelve a ejecutar siempre tras una action, así que la lista se recarga con normalidad; `useActionData()` queda en `undefined`",
      "El router muestra el `ErrorBoundary` de la ruta, porque un estado 400 se trata como una excepción",
      "La navegación se cancela y `useActionData()` conserva el valor de la última action que tuvo éxito",
    ),
    correct: "a",
    explanation:
      "Según la documentación (traducción nuestra), la revalidación automática ocurre cuando la action «devuelve un código de estado que no es de error». Con un `data(…, { status: 400 })` devuelto (no lanzado), el router no vuelve a ejecutar los loaders y deja el valor en `useActionData()`, que es justo lo que quieres para mostrar errores de validación (comprobado con `createMemoryRouter`: 0 llamadas al loader y `actionData` con el objeto). Con un `return` de éxito, en cambio, el loader se ejecutó una vez más.",
  },
  {
    id: "rr-request-formdata",
    kind: "predecir",
    concepts: ["routing.loaders-actions"],
    difficulty: "base",
    prompt:
      "Una `action` recibe un `Request` estándar y lee el formulario con `request.formData()`. Con este código de simulación, ¿qué imprime?",
    code: code("js", `
const formData = new FormData();
formData.set("titulo", "  Pagar la factura ");

const request = new Request("https://app.test/tareas", { method: "POST", body: formData });
const datos = await request.formData();

console.log(typeof datos.get("titulo"));
console.log(datos.get("titulo").trim());
console.log(datos.get("prioridad"));
console.log(datos.has("titulo"));
`),
    options: opts(
      "string\nPagar la factura\nundefined\ntrue",
      "object\nPagar la factura\nnull\ntrue",
      "string\n  Pagar la factura \nnull\ntrue",
      "string\nPagar la factura\nnull\ntrue",
    ),
    correct: "d",
    explanation:
      "`FormData.get` devuelve un string (o un `File`) o `null` si el campo no existe, nunca `undefined`; por eso una action debe tratar el resultado como no confiable: puede ser `null`, un archivo o texto sin recortar. `.trim()` quita los espacios de los extremos. Los loaders y actions de React Router reciben un `Request` de la plataforma web, así que lo que sabes de `Request`, `FormData` y `URL` vale aquí tal cual.",
  },
  {
    id: "rr-estados-navegacion-submit",
    kind: "opcion",
    concepts: ["routing.loaders-actions"],
    difficulty: "base",
    prompt:
      "Un `<Form method=\"post\">` envía a una action que termina con `return redirect(\"/tareas/9\")`. ¿Qué secuencia de `navigation.state` observa un componente con `useNavigation()` hasta que termina todo?",
    options: opts(
      "`idle` → `loading` → `idle`",
      "`idle` → `submitting` → `idle`, sin pasar por `loading` porque la redirección es instantánea",
      "`submitting` → `loading` → `idle`",
      "`loading` → `submitting` → `idle`",
    ),
    correct: "c",
    explanation:
      "Mientras la action se ejecuta el estado es `submitting`; cuando devuelve y el router carga los loaders de la ubicación destino (o revalida), pasa a `loading`; al terminar vuelve a `idle`. Comprobado con un router en memoria suscrito a su estado: `submitting` → `loading` → `idle`. Por eso la interfaz puede deshabilitar el botón durante el envío y mostrar otro indicador durante la carga, sin `useState` propio.",
  },
  {
    id: "rr-loader-padre-no-protege-hijo",
    kind: "opcion",
    concepts: ["routing.proteccion", "routing.loaders-actions"],
    difficulty: "trampa",
    prompt:
      "El layout `/admin` tiene un loader que hace `throw redirect(\"/login\")` si no hay sesión. Su ruta hija `/admin/informes` tiene otro loader que consulta datos privados sin comprobar nada. Un usuario sin sesión hace clic en un enlace a `/admin/informes`. ¿Cuál es la descripción correcta?",
    options: opts(
      "El loader hijo no llega a ejecutarse: el router espera al loader del padre y, si este redirige, descarta a los demás",
      "El router ejecuta primero el del padre y, solo si no redirige, el del hijo, por orden de anidamiento",
      "El usuario acaba en `/login` y el loader hijo no devuelve nada porque la redirección lo cancela por completo",
      "El usuario acaba en `/login`, pero el loader hijo también se ha ejecutado (los loaders van en paralelo), así que cada loader y action debe comprobar el acceso por sí mismo o depender de un middleware",
    ),
    correct: "d",
    explanation:
      "La documentación de React Router es explícita (traducción nuestra): «los loaders se ejecutan en paralelo y se pueden solicitar de forma independiente, así que los loaders padre no pueden proteger a los loaders y actions hijos». Lo comprobé con `createMemoryRouter`: el loader de `/admin/secret` arrancó y terminó aunque el del padre había redirigido a `/login`. La salida correcta es poner la comprobación en cada loader/action que toque datos privados o en un `middleware` de la ruta (que sí se ejecuta antes que los loaders).",
  },
  {
    id: "rr-middleware-evita-loaders",
    kind: "opcion",
    concepts: ["routing.proteccion"],
    difficulty: "base",
    prompt:
      "Quieres que ningún loader de las rutas bajo `/admin` se ejecute si no hay sesión, y en React Router (data mode) lo expresas en la propia definición de la ruta. ¿Qué mecanismo documentado lo hace?",
    options: opts(
      "Un `useEffect` en el layout que llame a `navigate(\"/login\")` si no hay usuario",
      "Un `middleware` en la ruta `/admin` que haga `throw redirect(\"/login\")`: se ejecuta de forma secuencial antes de los loaders y actions de sus hijas",
      "Un loader en el layout `/admin`: el router lo termina antes de empezar con los loaders hijos",
      "Renderizar `<Navigate to=\"/login\" />` desde el componente del layout",
    ),
    correct: "b",
    explanation:
      "Según la documentación (paráfrasis), el middleware de ruta se ejecuta en cadena, de las rutas padre a las hijas, antes de los loaders y actions que corresponden a la ruta, y después puede actuar al volver con `next()`. Si un middleware lanza `redirect`, no se llega a los loaders: lo comprobé con un router en memoria (el loader de la hija no se ejecutó). Las otras opciones actúan demasiado tarde: un efecto o `<Navigate>` corren después de renderizar, y un loader padre corre en paralelo con los hijos. Y recuerda: un middleware del cliente sigue siendo código del cliente.",
  },
  {
    id: "rr-guardia-cliente-es-ux",
    kind: "opcion",
    concepts: ["routing.proteccion"],
    difficulty: "trampa",
    prompt:
      "Una SPA redirige a `/login` cuando no encuentra el token en el cliente. Alguien abre las herramientas de desarrollo, crea el valor que la app espera en `localStorage` y entra en el panel de administración. ¿Qué ha conseguido realmente?",
    options: opts(
      "Ver la interfaz del panel; los datos solo los obtiene si la API comprueba la sesión en el servidor en cada petición: si no lo hace, el fallo está ahí, no en la redirección",
      "Nada: la redirección del cliente se ejecuta en un sandbox del navegador que no admite manipular `localStorage`",
      "Acceso completo, porque una ruta protegida en el router lo está igual que una protegida en el servidor",
      "Solo puede ver la interfaz si la ruta usa `<Navigate>`; si usa un loader con `redirect`, el navegador la bloquea",
    ),
    correct: "a",
    explanation:
      "Todo el código que se ejecuta en el navegador está bajo control de quien lo usa: puede modificar el almacenamiento, las variables, la red y el propio JavaScript. Una redirección en el cliente decide qué pantalla se pinta (es experiencia de usuario); la autorización real la hace el servidor al responder cada petición. La guía de autenticación de TanStack Router lo dice sin rodeos (traducción nuestra): «una guarda de ruta no es una frontera de autorización de datos». Da igual que uses `<Navigate>`, un loader o un middleware del cliente.",
  },
  {
    id: "rr-redireccion-abierta",
    kind: "predecir",
    concepts: ["routing.proteccion"],
    difficulty: "trampa",
    prompt:
      "Tras el login, la app lleva al usuario a la ruta que viene en `?volverA=`. Para decidir si un destino es interno, alguien compara el origen con el de la app. ¿Qué imprime este código?",
    code: code("js", `
const base = "https://app.test";
const destinos = ["/facturas?pagina=2", "//evil.test/x", "https://evil.test", "/\\\\evil.test", "facturas"];
for (const destino of destinos) {
  const mismoOrigen = new URL(destino, base).origin === base;
  console.log(destino + " -> " + mismoOrigen);
}
`),
    options: opts(
      "/facturas?pagina=2 -> true\n//evil.test/x -> true\nhttps://evil.test -> false\n/\\evil.test -> true\nfacturas -> true",
      "/facturas?pagina=2 -> true\n//evil.test/x -> false\nhttps://evil.test -> false\n/\\evil.test -> false\nfacturas -> true",
      "/facturas?pagina=2 -> true\n//evil.test/x -> false\nhttps://evil.test -> false\n/\\evil.test -> true\nfacturas -> false",
      "/facturas?pagina=2 -> true\n//evil.test/x -> false\nhttps://evil.test -> false\n/\\evil.test -> false\nfacturas -> false",
    ),
    correct: "b",
    explanation:
      "`//evil.test/x` (ruta relativa al esquema) y `/\\evil.test` (el analizador de URL trata la barra invertida como una barra en esquemas como https) apuntan a otro host, y `https://evil.test` es absoluta: las tres dan un origen distinto y quedan descartadas por la comparación. En cambio `facturas` se resuelve contra la base y mantiene el origen, así que esta comprobación sola la daría por buena: por eso además se exige que el destino empiece por una única `/`. El patrón de «volver a donde ibas» es un clásico de las redirecciones abiertas (OWASP).",
  },
  {
    id: "rr-redirect-sin-throw",
    kind: "opcion",
    concepts: ["routing.proteccion", "routing.loaders-actions"],
    difficulty: "trampa",
    prompt:
      "Este loader está en la ruta `/privado`. Un usuario sin sesión navega a ella. ¿Qué ocurre?",
    code: code("js", `
export async function loader({ request }) {
  const usuario = await leerUsuario(request);
  if (!usuario) {
    redirect("/login");
  }
  return { facturas: await leerFacturas(usuario) };
}
`),
    options: opts(
      "`redirect(\"/login\")` solo crea un objeto `Response`; al no devolverlo ni lanzarlo, la ejecución sigue y el loader acaba con un fallo al usar `usuario` (o entregando datos)",
      "El router intercepta la llamada a `redirect` en cualquier parte del loader y navega a `/login`",
      "`redirect` lanza internamente una excepción, así que el `return` posterior nunca se alcanza",
      "Navega a `/login` solo si el loader es `async`; en uno síncrono hay que lanzarlo",
    ),
    correct: "a",
    explanation:
      "`redirect()` es una función normal que construye una `Response` con estado 302 (por defecto) y la cabecera `Location`; el router actúa cuando esa respuesta sale del loader, porque la lanzas (`throw redirect(…)`) o la devuelves (`return redirect(…)`). Comprobado con un router en memoria: tanto `throw` como `return` navegan a `/login`; con la llamada suelta, el usuario se queda en `/privado` y se ejecuta el resto del loader. `throw` tiene la ventaja de cortar la ejecución, como un `return` temprano.",
  },
  {
    id: "rr-fetcher-sin-navegacion",
    kind: "opcion",
    concepts: ["routing.loaders-actions"],
    difficulty: "base",
    prompt:
      "Una fila de la lista tiene un botón «Marcar como hecha» que debe llamar a la action de la ruta sin cambiar de pantalla. ¿Qué herramienta de React Router encaja y qué ves en `useNavigation().state` mientras se envía?",
    options: opts(
      "`<Form method=\"post\">`; `navigation.state` pasa a `submitting` porque es una navegación más",
      "`useFetcher()` con `fetcher.submit` o `<fetcher.Form>`; `navigation.state` se queda en `idle` y el estado del envío está en `fetcher.state`",
      "`useNavigate()`; la navegación a la misma URL con `replace` equivale a enviar el formulario",
      "`useActionData()`; el hook por sí mismo lanza la action",
    ),
    correct: "b",
    explanation:
      "La documentación presenta los fetchers como la forma de interactuar con loaders y actions sin causar una navegación (paráfrasis), mientras que `<Form>` y `useSubmit` provocan una navegación. Comprobado con un router en memoria y `router.fetch`: `navigation.state` se mantuvo en `idle` y el estado del fetcher fue `submitting` → `loading` → `idle`. `useActionData` solo lee el resultado de la última action de la ruta; no la dispara. Tras la action del fetcher se revalidan los loaders, como siempre.",
  },
];
