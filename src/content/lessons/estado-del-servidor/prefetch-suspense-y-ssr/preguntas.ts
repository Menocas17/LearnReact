import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ssr-cliente-compartido-entre-peticiones",
    kind: "predecir",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "Un modelo en JS puro de un servidor: la caché se crea una vez, a nivel de módulo, y atiende dos peticiones de usuarios distintos. ¿Qué imprime?",
    code: code(
      "js",
      `
// módulo del servidor: vive mientras viva el proceso
const cache = new Map();

async function paginaPerfil(usuario) {
  if (!cache.has("perfil")) cache.set("perfil", "perfil de " + usuario);
  return "<h1>" + cache.get("perfil") + "</h1>";
}

console.log(await paginaPerfil("ana"));
console.log(await paginaPerfil("luis"));
`,
    ),
    options: opts(
      "<h1>perfil de ana</h1>\n<h1>perfil de luis</h1>",
      "<h1>perfil de ana</h1>\n<h1>perfil de ana</h1>",
      "<h1>perfil de luis</h1>\n<h1>perfil de luis</h1>",
      "<h1>perfil de luis</h1>\n<h1>perfil de ana</h1>",
    ),
    correct: "b",
    explanation:
      "La caché a nivel de módulo sobrevive entre peticiones: Luis recibe el perfil de Ana. Con `QueryClient` ocurre lo mismo si lo creas fuera del componente en el servidor, y por eso la documentación de TanStack Query manda crear uno nuevo por petición (dentro del estado del componente o con un helper que distinga servidor y navegador): de lo contrario se compartirían datos, quizá sensibles, entre usuarios.",
  },
  {
    id: "ssr-solo-json-viaja",
    kind: "predecir",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "El estado deshidratado viaja del servidor al navegador como JSON. Un modelo en JS puro de ese viaje: ¿qué imprime?",
    code: code(
      "js",
      `
const estado = { actualizado: new Date(0), borrador: undefined, total: NaN, id: 7 };
const viaje = JSON.parse(JSON.stringify(estado));

console.log(Object.keys(viaje).join(","));
console.log(typeof viaje.actualizado + " " + viaje.total);
`,
    ),
    options: opts(
      "actualizado,borrador,total,id\nobject NaN",
      "actualizado,total,id\nobject null",
      "actualizado,borrador,total,id\nstring null",
      "actualizado,total,id\nstring null",
    ),
    correct: "d",
    explanation:
      "JSON.stringify convierte la fecha en texto ISO, omite las propiedades `undefined` y convierte NaN en null; al leerlo, `actualizado` ya es un string. Por eso la doc de TanStack Query avisa de que solo los valores seguros para JSON sobreviven al viaje (para fechas, Map, etc., hay que usar un serializador propio o transformar los datos en la queryFn).",
  },
  {
    id: "prefetch-cascada-frente-a-paralelo",
    kind: "predecir",
    concepts: ["query.prefetch-suspense"],
    difficulty: "base",
    prompt:
      "Un modelo en JS puro de dos cargas: una tras otra (cascada) y las dos iniciadas a la vez. Cada \"petición\" apunta cuándo empieza y cuándo termina. ¿Qué imprime?",
    code: code(
      "js",
      `
const log = [];
const pedir = async (nombre) => {
  log.push(nombre + ":inicio");
  await null;
  log.push(nombre + ":fin");
};

async function cascada() {
  await pedir("padre");
  await pedir("hijo");
}
async function paralelo() {
  await Promise.all([pedir("padre"), pedir("hijo")]);
}

await cascada();
log.push("---");
await paralelo();
console.log(log.join(" "));
`,
    ),
    options: opts(
      "padre:inicio padre:fin hijo:inicio hijo:fin --- padre:inicio hijo:inicio padre:fin hijo:fin",
      "padre:inicio hijo:inicio padre:fin hijo:fin --- padre:inicio hijo:inicio padre:fin hijo:fin",
      "padre:inicio padre:fin hijo:inicio hijo:fin --- padre:inicio padre:fin hijo:inicio hijo:fin",
      "padre:inicio hijo:inicio padre:fin hijo:fin --- padre:inicio padre:fin hijo:inicio hijo:fin",
    ),
    correct: "a",
    explanation:
      "En la cascada, el hijo no empieza hasta que el padre termina. Con Promise.all las dos funciones se llaman antes de esperar, así que ambos \"inicio\" salen antes de ningún \"fin\". Es la diferencia entre un componente hijo que pide sus datos al montarse (cuando el padre ya cargó) y precargarlos a la vez.",
  },
  {
    id: "suspense-tipo-de-data",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "base",
    prompt:
      "Dos componentes leen la misma query, uno con `useQuery` y otro con `useSuspenseQuery`. En TypeScript estricto con @tanstack/react-query 5.108, ¿qué ocurre?",
    code: code(
      "tsx",
      `
const a = useQuery({ queryKey: ["nombre"], queryFn: async () => "Ana" });
const b = useSuspenseQuery({ queryKey: ["nombre"], queryFn: async () => "Ana" });

a.data.toUpperCase(); // (1)
b.data.toUpperCase(); // (2)
`,
    ),
    options: opts(
      "Compilan las dos: TypeScript sabe que la queryFn devuelve un string.",
      "No compila ninguna: data puede estar sin cargar en ambos casos.",
      "(1) da TS18048 (\"'a.data' is possibly 'undefined'\"); (2) compila.",
      "(2) da error, porque la query puede estar suspendida; (1) compila.",
    ),
    correct: "c",
    explanation:
      "Comprobado con el compilador: con `useQuery`, `data` es `string | undefined` hasta que se estrecha con `status`/`isSuccess`. Con `useSuspenseQuery`, el componente solo llega a ejecutar esa línea cuando hay datos (mientras no, se suspende), por lo que `data` se tipa como `string`: la doc lo dice así.",
  },
  {
    id: "suspense-sin-enabled",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "Quieres pedir el detalle solo cuando haya `id` y usas `enabled`, como hacías con `useQuery`. ¿Qué dice el compilador (TypeScript estricto, @tanstack/react-query 5.108)?",
    code: code(
      "tsx",
      `
function Detalle({ id }: { id: number | undefined }) {
  const q = useSuspenseQuery({
    queryKey: ["detalle", id],
    queryFn: () => getDetalle(id!),
    enabled: id !== undefined,
  });
  return <h1>{q.data.titulo}</h1>;
}
`,
    ),
    options: opts(
      "Compila: enabled funciona igual que en useQuery y evita la petición.",
      "Error TS2353: 'enabled' no existe en las opciones de useSuspenseQuery; el componente solo debe montarse cuando haya id.",
      "Compila, pero enabled se ignora en tiempo de ejecución.",
      "Error TS2322: id puede ser undefined y la queryKey no lo admite.",
    ),
    correct: "b",
    explanation:
      "Comprobado con el compilador: `Object literal may only specify known properties, and 'enabled' does not exist in type 'UseSuspenseQueryOptions'`. La doc lo explica: con suspense no puedes desactivar la query condicionalmente; para queries dependientes, o montas el componente cuando ya hay datos, o encadenas las queries (que se piden en serie). Tampoco admite `placeholderData` (TS2353 igual).",
  },
  {
    id: "suspense-cambio-de-key-con-transicion",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "Un selector cambia el `id` de un componente con `useSuspenseQuery` bajo un `<Suspense>`. El usuario 2 no está en la caché. ¿Qué ve el usuario?",
    code: code(
      "tsx",
      `
function Perfil({ id }: { id: number }) {
  const { data } = useSuspenseQuery({ queryKey: ["usuario", id], queryFn: () => getUsuario(id) });
  return <h1>{data.nombre}</h1>;
}

// en el padre:
<button onClick={() => setId(2)}>Siguiente</button>
<Suspense fallback={<Spinner />}>
  <Perfil id={id} />
</Suspense>
`,
    ),
    options: opts(
      "Sigue viendo el usuario 1 hasta que llega el 2, igual que con placeholderData.",
      "data es undefined un instante y el componente lanza un error.",
      "El spinner solo aparece la primera vez; después la caché lo evita.",
      "Aparece el spinner otra vez; para conservar el perfil anterior hasta que llegue el nuevo hay que cambiar el id dentro de startTransition.",
    ),
    correct: "d",
    explanation:
      "Comprobado con React 19 y la librería: sin transición, el contenido se sustituye por el fallback; con `startTransition(() => setId(2))` el usuario 1 se mantiene hasta que el 2 está listo. La doc de TanStack Query dice que `useSuspenseQuery` no admite `placeholderData` y recomienda `startTransition` para conservar la UI; es el comportamiento de Suspense en React (react.dev).",
  },
  {
    id: "suspense-reset-del-error-boundary",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "La query de un `useSuspenseQuery` falla con un 500 y un error boundary muestra «Reintentar». El botón solo limpia el estado del boundary, sin avisar a TanStack Query. El servidor ya funciona de nuevo. ¿Qué pasa al pulsar?",
    code: code(
      "tsx",
      `
<ErrorBoundary onReset={() => {}} fallbackRender={({ resetErrorBoundary }) => (
  <button onClick={resetErrorBoundary}>Reintentar</button>
)}>
  <Suspense fallback={<Spinner />}>
    <Ficha />
  </Suspense>
</ErrorBoundary>
`,
    ),
    options: opts(
      "El boundary vuelve a renderizar Ficha, pero la query sigue en error: se lanza el mismo error sin nueva petición. Hay que llamar a reset de QueryErrorResetBoundary/useQueryErrorResetBoundary.",
      "Vuelve a pedir los datos automáticamente porque el componente se remonta.",
      "Se muestran los datos cacheados de la última carga buena.",
      "Se queda en el spinner para siempre.",
    ),
    correct: "a",
    explanation:
      "Comprobado con React 19 y la librería: sin reset, tras el reintento sigue mostrando el error y la queryFn no se vuelve a llamar (1 llamada); llamando a `reset` de `useQueryErrorResetBoundary` en el `onReset` del boundary, se vuelve a pedir y se muestra el dato (2 llamadas). La doc: tras un error, las queries deben saber que han de reintentar cuando el boundary se vuelve a renderizar.",
  },
  {
    id: "prefetch-evitar-cascada-con-suspense",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "`Proyecto` carga el proyecto con `useSuspenseQuery` y dentro monta `Tareas`, que carga las tareas con otro `useSuspenseQuery` que solo necesita el `id`. Las tareas no empiezan a pedirse hasta que llega el proyecto. ¿Cómo lo arreglas?",
    code: code(
      "tsx",
      `
function Proyecto({ id }: { id: number }) {
  const { data } = useSuspenseQuery(proyectoOptions(id));
  return (
    <section>
      <h1>{data.nombre}</h1>
      <Tareas id={id} />
    </section>
  );
}
`,
    ),
    options: opts(
      "Pasar enabled: false a la query de Tareas hasta que Proyecto haya cargado.",
      "Cambiar el useSuspenseQuery de Tareas por un useQuery: así no bloquea el render.",
      "Empezar a pedir las tareas antes de que el padre se suspenda: usePrefetchQuery(tareasOptions(id)) por encima del Suspense, o pedir ambas con useSuspenseQueries.",
      "Subir el staleTime de las dos queries a Infinity.",
    ),
    correct: "c",
    explanation:
      "Comprobado ejecutando React 19 y la librería: con el hijo pidiendo sus datos al montarse, la petición de las tareas empieza después de que termine la del proyecto; con useSuspenseQueries (o con usePrefetchQuery en un componente superior al Suspense) las dos empiezan a la vez. (a) no es una opción en useSuspenseQuery; (b) un useQuery en el hijo tampoco se monta hasta que el padre cargue; (d) staleTime no adelanta nada la primera vez.",
  },
  {
    id: "ssr-que-entra-en-dehydrate",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "En un Server Component se hace prefetch de tres queries y se llama a `dehydrate` con la configuración por defecto. ¿Qué queries contiene el estado?",
    code: code(
      "ts",
      `
const queryClient = new QueryClient();
const noop = () => {};

await queryClient.query({ queryKey: ["posts"], queryFn: getPosts }).catch(noop); // responde bien
await queryClient.query({ queryKey: ["comentarios"], queryFn: getComentarios }).catch(noop); // 500
void queryClient.query({ queryKey: ["lento"], queryFn: getLento }).catch(noop); // sin esperar: sigue pendiente

const estado = dehydrate(queryClient);
`,
    ),
    options: opts(
      "posts, comentarios y lento: dehydrate vuelca todo lo que haya en la caché.",
      "Solo posts: por defecto se deshidratan únicamente las queries con éxito.",
      "posts y lento: las pendientes se envían para que el cliente las espere.",
      "posts y comentarios: los errores se envían para que el cliente los muestre.",
    ),
    correct: "b",
    explanation:
      "Comprobado con la librería: por defecto solo las queries con éxito. La doc lo confirma: las fallidas se reintentan en el cliente. Las pendientes solo se incluyen si configuras `dehydrate.shouldDehydrateQuery` para admitir `status === \"pending\"` (streaming, desde la 5.40), y entonces el cliente las espera con `useSuspenseQuery`.",
  },
  {
    id: "ssr-stale-time-tras-hidratar",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "trampa",
    prompt:
      "El servidor hizo prefetch de `[\"posts\"]` y el HTML ya trae la lista. En el navegador, el `QueryClient` se crea sin opciones y un `useQuery([\"posts\"])` se monta con los datos hidratados. ¿Qué se ve en la pestaña Network?",
    code: code(
      "tsx",
      `
const [queryClient] = useState(() => new QueryClient());
// ...
<QueryClientProvider client={queryClient}>
  <HydrationBoundary state={dehydratedState}>
    <Posts /> {/* useQuery({ queryKey: ["posts"], queryFn: getPosts }) */}
  </HydrationBoundary>
</QueryClientProvider>
`,
    ),
    options: opts(
      "Nada: los datos hidratados siempre se consideran frescos.",
      "Un error de hidratación, porque el cliente no conoce la queryFn.",
      "Una petición solo cuando el usuario cambia de pestaña y vuelve.",
      "Una petición extra nada más montar, porque staleTime vale 0 por defecto; con staleTime de 60 s no se repite.",
    ),
    correct: "d",
    explanation:
      "Comprobado con React 19 y la librería: con staleTime 0 el primer render ya muestra los datos (sin parpadeo) y se lanza un refetch inmediato; con staleTime 60 000, ninguno. La doc lo recomienda: fija un staleTime mayor que 0 en el cliente (la frescura se mide desde que el servidor obtuvo el dato). La queryFn la aporta el componente del cliente; solo viajan los datos.",
  },
  {
    id: "prefetch-query-con-stale-time",
    kind: "opcion",
    concepts: ["query.prefetch-suspense"],
    difficulty: "base",
    prompt:
      "Precargas el detalle al pasar el ratón por un enlace. El servidor responde bien la primera vez, y el usuario pasa el ratón varias veces en 20 s. ¿Cuántas peticiones se hacen?",
    code: code(
      "tsx",
      `
<Link
  href={"/proyectos/" + id}
  onMouseEnter={() => {
    void queryClient
      .query({ queryKey: ["detalle", id], queryFn: () => getDetalle(id), staleTime: 60_000 })
      .catch(noop);
  }}
>
  Ver proyecto
</Link>
`,
    ),
    options: opts(
      "Una sola: mientras el dato tenga menos de 60 s, query() lo devuelve de la caché sin pedirlo otra vez.",
      "Una por cada paso del ratón: cada query() vuelve a pedir.",
      "Ninguna: query() solo lee la caché y nunca pide nada.",
      "Dos: la primera y otra al navegar a la página.",
    ),
    correct: "a",
    explanation:
      "Comprobado con la librería: dos llamadas con `staleTime: 60000` hicieron una sola petición; con el staleTime por defecto (0) hicieron dos. `query()` rechaza si la petición falla (por eso el `.catch(noop)` en un prefetch no crítico). En 5.108, `prefetchQuery` aparece marcado como obsoleto en los tipos a favor de `query` y la doc usa esa forma; verás `prefetchQuery` en muchos tutoriales.",
  },
];
