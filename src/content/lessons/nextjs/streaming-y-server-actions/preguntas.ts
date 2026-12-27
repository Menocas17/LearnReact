import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "next-streaming-hermanos",
    kind: "opcion",
    concepts: ["next.streaming"],
    difficulty: "base",
    prompt:
      "Una página de panel renderiza esto. `Ingresos` tarda 200 ms en tener sus datos, `Pedidos` 1 s y `Recomendaciones` 3 s. Con Cache Components, ¿cuándo ve el usuario la sección de pedidos?",
    code: code("tsx", `
export default function Panel() {
  return (
    <main>
      <h1>Panel</h1>
      <Suspense fallback={<p>Cargando ingresos…</p>}><Ingresos /></Suspense>
      <Suspense fallback={<p>Cargando pedidos…</p>}><Pedidos /></Suspense>
      <Suspense fallback={<p>Cargando recomendaciones…</p>}><Recomendaciones /></Suspense>
    </main>
  );
}
`),
    options: opts(
      "A los 3 s, junto con las otras dos: la página no se muestra hasta que todo está listo",
      "Hacia 1 s: el shell con los tres fallbacks sale de inmediato y cada sección sustituye a su fallback cuando su dato está listo, sin esperar a las demás",
      "A los 200 ms: los límites de Suspense se resuelven siempre en orden de declaración y en bloque",
      "Nunca en esa petición: un `<Suspense>` solo funciona en navegaciones del lado del cliente",
    ),
    correct: "b",
    explanation:
      "Cada `<Suspense>` es un punto de streaming independiente. El shell (título y fallbacks) se envía primero y cada límite completa su HTML cuando su dato está listo, en el orden en que se resuelvan, no en el de declaración. Lo comprobé con `next build` + `next start` en un proyecto mínimo: con dos hermanos de 300 ms y 1500 ms, los dos fallbacks llegaron a los ~0 ms y el contenido a los ~320 ms y ~1520 ms, y React real (`renderToReadableStream`) emite el shell y luego un trozo por límite en ese mismo orden. Con un único `<Suspense>` alrededor de las tres secciones sí tardarías 3 s.",
  },
  {
    id: "next-streaming-serie-o-paralelo",
    kind: "predecir",
    concepts: ["next.streaming"],
    difficulty: "trampa",
    prompt:
      "Un Server Component que hace `await` de una sección y luego de la siguiente genera una cascada (*waterfall*); con límites hermanos cada sección arranca a la vez. Esta simulación en JS puro (no es Next ni React) compara ambas formas con tiempos de 60 ms y 20 ms. ¿Qué imprime?",
    code: code("js", `
const espera = (ms, nombre) =>
  new Promise((resolve) => {
    setTimeout(() => {
      console.log("listo " + nombre);
      resolve(nombre);
    }, ms);
  });

async function Ingresos() {
  console.log("empieza Ingresos");
  return espera(60, "Ingresos");
}
async function Pedidos() {
  console.log("empieza Pedidos");
  return espera(20, "Pedidos");
}

async function enSerie() {
  await Ingresos();
  await Pedidos();
}
async function enParalelo() {
  await Promise.all([Ingresos(), Pedidos()]);
}

await enSerie();
console.log("---");
await enParalelo();
`),
    options: opts(
      "empieza Ingresos\nlisto Ingresos\nempieza Pedidos\nlisto Pedidos\n---\nempieza Ingresos\nlisto Ingresos\nempieza Pedidos\nlisto Pedidos",
      "empieza Ingresos\nempieza Pedidos\nlisto Pedidos\nlisto Ingresos\n---\nempieza Ingresos\nempieza Pedidos\nlisto Pedidos\nlisto Ingresos",
      "empieza Ingresos\nlisto Ingresos\nempieza Pedidos\nlisto Pedidos\n---\nempieza Ingresos\nempieza Pedidos\nlisto Ingresos\nlisto Pedidos",
      "empieza Ingresos\nlisto Ingresos\nempieza Pedidos\nlisto Pedidos\n---\nempieza Ingresos\nempieza Pedidos\nlisto Pedidos\nlisto Ingresos",
    ),
    correct: "d",
    explanation:
      "En serie, `Pedidos` ni siquiera empieza hasta que `Ingresos` termina: el tiempo total es la suma (80 ms). En paralelo, las dos arrancan en el mismo turno y terminan por orden de duración: primero la de 20 ms. Es la diferencia entre `await` uno tras otro y secciones independientes (cada una en su `<Suspense>`, o el trabajo lanzado a la vez): la lenta no retrasa el inicio de la rápida.",
  },
  {
    id: "next-streaming-loading-no-cubre-layout",
    kind: "opcion",
    concepts: ["next.streaming"],
    difficulty: "trampa",
    prompt:
      "Proyecto con Cache Components. En `app/panel/` hay un `loading.tsx` y este `layout.tsx` (la página no lee datos de petición). ¿Qué pasa al ejecutar `next build`?",
    code: code("tsx", `
// app/panel/layout.tsx
import { cookies } from "next/headers";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const tema = (await cookies()).get("tema")?.value ?? "claro";
  return <section data-tema={tema}>{children}</section>;
}
`),
    options: opts(
      "Falla con un error de ruta bloqueante (blocking route): `loading.tsx` envuelve la página y lo que cuelga del segmento, pero no el layout de su propio segmento",
      "Compila: `loading.tsx` es un `<Suspense>` que envuelve todo el segmento, layout incluido",
      "Compila, y la ruta se genera como estática porque `cookies()` se sustituye por su valor por defecto durante el build",
      "Falla porque `cookies()` está prohibido en un layout",
    ),
    correct: "a",
    explanation:
      "La referencia de `loading.js` dice que envuelve `page.js`, `not-found.js` y los layouts anidados, pero no el `layout.js` del mismo segmento. Con Cache Components, un acceso a `cookies()` fuera de `<Suspense>` bloquea el prerender y el build falla con el aviso `blocking-prerender-dynamic`. Lo reproduje con `next build` (Next 16.4.6). Arreglos: leer las cookies dentro de un componente hijo envuelto en `<Suspense>` en el propio layout, o mover el acceso a la página, que sí está cubierta por `loading.tsx`. `cookies()` en un layout está permitido.",
  },
  {
    id: "next-streaming-params-abajo",
    kind: "opcion",
    concepts: ["next.streaming"],
    difficulty: "trampa",
    prompt:
      "Ruta dinámica `app/tienda/[slug]/page.tsx` sin `generateStaticParams`. La versión A hace `const { slug } = await params` en la página, antes de devolver su JSX con un `<Suspense>`. La versión B pasa la promesa `params` a un hijo que la lee dentro del `<Suspense>`. Con Cache Components, ¿qué ocurre?",
    code: code("tsx", `
// Versión A
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <main><h1>Tienda</h1><Suspense fallback={<p>…</p>}><Productos slug={slug} /></Suspense></main>;
}

// Versión B
export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <main><h1>Tienda</h1><Suspense fallback={<p>…</p>}><Productos paramsPromise={params} /></Suspense></main>;
}
`),
    options: opts(
      "Ambas compilan igual: `params` siempre está disponible en el build",
      "A falla en `next build` por leer `params` (dato de petición) fuera de `<Suspense>`; B compila y el título entra en el static shell",
      "B falla porque una página síncrona no puede recibir `params`",
      "A compila, pero B no, porque pasar promesas como props rompe la serialización",
    ),
    correct: "b",
    explanation:
      "Sin `generateStaticParams`, `params` es un dato de petición. Esperarlo en la raíz de la página hace que todo lo que hay debajo dependa de él y no se pueda prerenderizar: el build falla con `blocking-prerender-dynamic`. Pasar la promesa hacia abajo y esperarla dentro del `<Suspense>` deja `<h1>` y el fallback en el shell. Lo comprobé con `next build` en Next 16.4.6: A dio error y B generó la ruta como parcialmente prerenderizada. Es la regla «empuja el acceso dinámico hacia abajo» de la guía de streaming.",
  },
  {
    id: "next-actions-sin-js",
    kind: "opcion",
    concepts: ["next.server-actions"],
    difficulty: "base",
    prompt:
      "Un formulario de un Server Component usa `<form action={crearPost}>` con una Server Action. Un usuario con una conexión mala lo envía antes de que cargue el JavaScript de la página (o con JavaScript desactivado). ¿Qué pasa?",
    options: opts(
      "El envío se pierde: sin hidratar no hay ninguna forma de invocar una Server Action",
      "El navegador recarga la página y nunca llega a ejecutarse la acción",
      "El formulario se envía como un POST normal y la acción se ejecuta en el servidor: los Server Components admiten mejora progresiva por defecto",
      "Hay que escribir un `onSubmit` aparte para el caso sin JavaScript",
    ),
    correct: "c",
    explanation:
      "Según la guía de mutación de datos, los formularios de Server Components que llaman a Server Actions se envían aunque el JavaScript no haya cargado o esté desactivado (mejora progresiva); en Client Components los envíos se encolan hasta hidratar. Lo comprobé a mano: un POST `multipart/form-data` con el campo `$ACTION_ID_…` que Next pone en el formulario ejecutó la acción sin ningún JavaScript.",
  },
  {
    id: "next-actions-form-datos",
    kind: "predecir",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "Una Server Action recibe un `FormData` (el mismo `FormData` de Node que ejecuta este código). Todo lo que llega del cliente es no confiable. ¿Qué imprime?",
    code: code("js", `
const datos = new FormData();
datos.set("titulo", "  Hola ");
datos.set("cantidad", "3");

console.log(typeof datos.get("cantidad"));
console.log(datos.get("cantidad") + 1);
console.log(String(datos.get("autor")));
console.log(datos.get("autor") === null);
console.log(datos.get("titulo").trim().length);
`),
    options: opts(
      "string\n31\nnull\ntrue\n4",
      "number\n4\nundefined\nfalse\n4",
      "string\n4\nnull\ntrue\n6",
      "string\n31\nundefined\ntrue\n4",
    ),
    correct: "a",
    explanation:
      "`FormData.get` devuelve siempre un `string` (o un `File`) o `null` si el campo no existe: `\"3\" + 1` es `\"31\"`, `String(null)` es `\"null\"` (un título «null» sin querer) y `trim()` sobre un valor ausente lanzaría un TypeError. Por eso una acción nunca debe usar `formData.get(...)` tal cual: hay que comprobar que existe, convertir (`Number`) y validar rango y longitud.",
  },
  {
    id: "next-actions-puerta-lateral",
    kind: "opcion",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "En una revisión de código, alguien dice: «`borrarPedido` solo se renderiza dentro de `/admin`, que ya exige sesión de administrador, así que dentro de la acción no hace falta comprobar nada». ¿Qué es cierto?",
    code: code("ts", `
"use server";

export async function borrarPedido(formData: FormData) {
  const id = String(formData.get("id"));
  await db.pedido.delete({ where: { id } });
}
`),
    options: opts(
      "Es seguro: Next cifra el ID de la acción, así que solo puede invocarla quien haya visto el formulario",
      "Es seguro: Next rechaza las peticiones a una acción que no vengan de la página que la renderiza",
      "Solo falta validar `id` con un esquema: la autenticación ya la hace `/admin`",
      "No es seguro: la acción es un endpoint POST alcanzable sin pasar por la interfaz; hay que autenticar y autorizar dentro de la acción (y comprobar que el pedido es del usuario)",
    ),
    correct: "d",
    explanation:
      "Una Server Action se ejecuta como una petición POST y la guía de seguridad de Next la trata como un punto de entrada no confiable: renderizar el formulario solo en una página protegida no es una frontera de seguridad, porque las peticiones pueden enviarse sin pasar por la interfaz. Next añade protecciones (comprobación de `Origin` contra `Host`, límite de cuerpo, IDs cifrados), pero «no sustituyen las comprobaciones de la aplicación». En mi prueba con `next start`, una petición con `Origin` ajeno fue rechazada (`Invalid Server Actions request`), pero una con el origen correcto y sin sesión llegó a la acción: solo la comprobación interna la frenó.",
  },
  {
    id: "next-actions-solo-el-cambio",
    kind: "opcion",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "Este código valida la forma de la entrada con un esquema y comprueba la sesión. Un usuario autenticado puede, aun así, marcar como completada una tarea de otra persona. ¿Por qué y cómo se corrige?",
    code: code("ts", `
"use server";

export async function completarTarea(tarea: Tarea) {
  const sesion = await auth();
  if (!sesion?.user) return;
  const valida = esquemaTarea.parse(tarea); // forma correcta: id, titulo, propietarioId...
  await db.tarea.update({ where: { id: valida.id }, data: { completada: true } });
}
`),
    options: opts(
      "El esquema también debería comprobar que `propietarioId` coincide con el usuario: así sí se valida la propiedad",
      "Porque la acción recibe el objeto entero del cliente: un esquema solo comprueba la forma. Hay que recibir solo el id (el cambio), y volver a leer la tarea con el usuario de la sesión: `findFirst({ id, propietarioId: sesion.user.id })`",
      "Porque falta `revalidatePath`: el cambio de otro usuario se ve por una caché sin invalidar",
      "Porque `auth()` no debe llamarse dentro de una Server Action, sino en el componente que la renderiza",
    ),
    correct: "b",
    explanation:
      "La guía de Server Actions lo explica con este caso: el cliente puede decir *sobre qué* elemento actuar y *cuál* es el cambio, pero no debe aportar el contenido ni la propiedad de la fila. La validación de esquema solo comprueba la forma: un objeto bien formado puede referirse a una fila ajena, y confiar en un `propietarioId` enviado por el cliente es confiar en el atacante. La opción A parece cerca, pero valida un dato que el propio cliente controla.",
  },
  {
    id: "next-actions-redirect-lanza",
    kind: "predecir",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "En Next, `redirect()` dentro de una Server Action lanza una excepción de control de flujo que el framework captura (no devuelve nada). Esta simulación en JS puro lo imita para ver qué código se ejecuta. ¿Qué imprime?",
    code: code("js", `
class Redireccion extends Error {}
function redirect(ruta) {
  throw new Redireccion(ruta);
}

const log = [];
async function crearPost() {
  log.push("guardado");
  redirect("/posts");
  log.push("revalidado");
}

try {
  await crearPost();
} catch (e) {
  if (e instanceof Redireccion) log.push("navega a " + e.message);
  else throw e;
}
console.log(log.join(" > "));
`),
    options: opts(
      "guardado > navega a /posts",
      "guardado > revalidado > navega a /posts",
      "navega a /posts",
      "Uncaught Redireccion",
    ),
    correct: "a",
    explanation:
      "`redirect` lanza, así que nada de lo que esté después se ejecuta: la guía de mutación de datos avisa de que, si el destino necesita datos frescos, `revalidatePath`/`updateTag` deben ir **antes** de `redirect`. El `try/catch` del «framework» recoge la excepción y navega.",
  },
  {
    id: "next-actions-sin-rerender",
    kind: "opcion",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "Una Server Action crea un post y termina con `revalidateTag(\"posts\", \"max\")`. El usuario acaba en la misma página, que lista los posts de una función cacheada con `cacheTag(\"posts\")`. ¿Qué ve justo al terminar la acción?",
    options: opts(
      "La lista con el post nuevo, seguro: toda Server Action devuelve la UI re-renderizada",
      "Un error: `revalidateTag` solo puede llamarse desde Route Handlers",
      "Probablemente todavía la lista antigua: con un perfil stale-while-revalidate la acción no incluye un re-render inmediato y la página refleja el cambio en una lectura posterior. Para ver el post al instante, `updateTag(\"posts\")`",
      "Una página en blanco hasta que se llame a `refresh()`",
    ),
    correct: "c",
    explanation:
      "La guía de Server Actions lo dice así: `updateTag`, `revalidatePath` o `refresh` incluyen en la misma respuesta un re-render de la ruta actual; `revalidateTag` con perfil stale-while-revalidate es la excepción: marca la etiqueta para refrescar en segundo plano y no incluye re-render. `updateTag` está pensado para *read-your-own-writes*. Comprobé el mecanismo con `next start`: tras `revalidateTag(\"products\", \"max\")` la primera petición recibió la versión antigua y la siguiente la nueva.",
  },
  {
    id: "next-actions-orden-secuencial",
    kind: "predecir",
    concepts: ["next.server-actions"],
    difficulty: "trampa",
    prompt:
      "Según la guía de Server Actions, el cliente de Next despacha las acciones de una en una: la segunda espera a que termine la primera, y `Promise.all` no las paraleliza. Esta simulación en JS puro (no es Next) imita ese despachador. ¿Qué imprime?",
    code: code("js", `
function crearDespachador() {
  let cola = Promise.resolve();
  return (accion) => {
    const resultado = cola.then(accion);
    cola = resultado.catch(() => {});
    return resultado;
  };
}
const despachar = crearDespachador();

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const accion = (n, ms) => async () => {
  console.log("empieza " + n);
  await dormir(ms);
  console.log("termina " + n);
  return n;
};

const resultados = await Promise.all([
  despachar(accion(1, 40)),
  despachar(accion(2, 5)),
  despachar(accion(3, 5)),
]);
console.log(resultados.join(","));
`),
    options: opts(
      "empieza 1\nempieza 2\nempieza 3\ntermina 2\ntermina 3\ntermina 1\n1,2,3",
      "empieza 1\nempieza 2\nempieza 3\ntermina 1\ntermina 2\ntermina 3\n1,2,3",
      "empieza 1\ntermina 1\nempieza 2\ntermina 2\nempieza 3\ntermina 3\n1,2,3",
      "empieza 1\ntermina 1\nempieza 2\ntermina 2\nempieza 3\ntermina 3\n3,2,1",
    ),
    correct: "c",
    explanation:
      "Cada acción se encadena a la anterior, así que la 2 no empieza hasta que la 1 termina, por mucho que la 1 sea la lenta. `Promise.all` solo espera a todas; devuelve los resultados en el orden del array. Si necesitas trabajo en paralelo, la guía recomienda hacerlo dentro de una sola Server Action, en Server Components, o con un Route Handler para lo que no sea una mutación. La guía aclara que es una propiedad del despachador del cliente: el servidor no encola nada.",
  },
];
