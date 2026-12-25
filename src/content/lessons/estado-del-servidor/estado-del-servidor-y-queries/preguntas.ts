import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "query-tres-componentes",
    kind: "opcion",
    concepts: ["query.por-que"],
    difficulty: "base",
    prompt:
      "`Header`, `Sidebar` y `Ajustes` se montan a la vez y los tres necesitan el usuario actual. En el navegador, ¿cuántas peticiones a `/api/me` salen si cada uno hace `useEffect` + `fetch`, y cuántas si cada uno llama a `useQuery` con la misma `queryKey`?",
    options: opts(
      "Tres y tres: `useQuery` también lanza una petición por componente",
      "Tres con `useEffect` y una con `useQuery`: las consultas con la misma clave comparten la petición en curso",
      "Una y una: React deduplica los `fetch` lanzados desde efectos",
      "Una con `useEffect` y tres con `useQuery`",
    ),
    correct: "b",
    explanation:
      "Cada efecto es independiente y no sabe de los demás: tres componentes, tres `fetch`. TanStack Query guarda las consultas en una caché indexada por la clave: si ya hay una petición en curso para esa clave, los demás componentes se suscriben a ella (se comprobó ejecutando tres componentes con la misma clave: una sola llamada a la `queryFn`). React no deduplica los `fetch` que haces tú en un efecto.",
  },
  {
    id: "query-estado-servidor",
    kind: "opcion",
    concepts: ["query.por-que"],
    difficulty: "base",
    prompt: "¿Cuál de estos datos es estado del servidor (y no estado de la interfaz)?",
    options: opts(
      "Si el menú lateral está desplegado",
      "El texto a medio escribir en un buscador",
      "La lista de pedidos de un cliente, guardada en una base de datos remota",
      "La pestaña seleccionada dentro de un componente de pestañas",
    ),
    correct: "c",
    explanation:
      "El estado del servidor vive en otro sitio: lo posee el servidor, tu navegador solo tiene una copia que puede quedarse desfasada porque otra persona (u otro dispositivo) puede cambiarla sin avisarte, y llegar a él es asíncrono y puede fallar. El resto son estado de la interfaz: nacen y mueren en el navegador y nadie más los cambia.",
  },
  {
    id: "query-predecir-comparte-promesa",
    kind: "predecir",
    concepts: ["query.por-que"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de la idea que hay detrás de la deduplicación: un mapa de peticiones en curso indexado por clave. ¿Qué imprime?",
    code: code("js", `
let peticiones = 0;
const enCurso = new Map();

function cargar(clave) {
  if (!enCurso.has(clave)) {
    peticiones++;
    enCurso.set(clave, new Promise((ok) => setTimeout(() => ok("datos de " + clave), 10)));
  }
  return enCurso.get(clave);
}

const a = cargar("yo");
const b = cargar("yo");
const c = cargar("otro");
console.log(a === b, a === c);
Promise.all([a, b, c]).then((r) => console.log(peticiones + "|" + r.join(",")));
`),
    options: opts(
      "false false\n3|datos de yo,datos de yo,datos de otro",
      "true true\n1|datos de yo,datos de yo,datos de yo",
      "true false\n3|datos de yo,datos de yo,datos de otro",
      "true false\n2|datos de yo,datos de yo,datos de otro",
    ),
    correct: "d",
    explanation:
      "La segunda llamada con la clave `yo` encuentra la promesa en el mapa y devuelve la MISMA (`a === b`), así que solo se crean dos peticiones: `yo` y `otro`. La clave distinta tiene su propia promesa (`a === c` es false). Es la idea de fondo de la caché de una librería de datos: la clave identifica el dato y la petición en curso es compartible.",
  },
  {
    id: "query-clave-sin-variable",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "El componente se renderiza primero con `id = 1` y luego con `id = 2`. ¿Qué ocurre con esta consulta?",
    code: code("tsx", `
function Perfil({ id }: { id: number }) {
  const { data } = useQuery({
    queryKey: ["usuario"],
    queryFn: () => pedirUsuario(id),
  });
  return <p>{data?.nombre}</p>;
}
`),
    options: opts(
      "No se vuelve a pedir: la clave no cambió, así que sigue mostrando el usuario 1",
      "Pide el usuario 2 y lo muestra, porque `queryFn` se vuelve a crear en cada render",
      "Lanza un error en desarrollo porque `id` falta en la clave",
      "Pide el usuario 2, pero la pantalla sigue mostrando el 1 hasta recargar la página",
    ),
    correct: "a",
    explanation:
      "La clave es la identidad de la consulta y funciona como dependencia: solo cuando cambia se lanza otra petición. Con `[\"usuario\"]` fija, el segundo render es la misma consulta y no se pide nada (se comprobó: la `queryFn` se llamó una vez con `id = 1` y los datos siguieron siendo los del usuario 1). La regla de la documentación: toda variable que use `queryFn` debe estar en la clave, aquí `[\"usuario\", id]`.",
  },
  {
    id: "query-enabled-false",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "base",
    prompt:
      "Una consulta de TanStack Query v5 con `enabled: false`, sin datos en caché y sin llamar a `refetch`. ¿Qué valores devuelve el hook?",
    options: opts(
      "`status: \"success\"` y `fetchStatus: \"idle\"`",
      "`status: \"pending\"`, `fetchStatus: \"idle\"` e `isLoading: false`",
      "`status: \"pending\"`, `fetchStatus: \"fetching\"` e `isLoading: true`",
      "`status: \"error\"` y `fetchStatus: \"idle\"`",
    ),
    correct: "b",
    explanation:
      "`status` describe los datos (aún no hay: `pending`) y `fetchStatus` describe la `queryFn` (no se está ejecutando: `idle`). En v5 `isLoading` es `isFetching && isPending`, y aquí no hay fetch: es false. Por eso un spinner basado en `isPending` se quedaría girando para siempre en una consulta deshabilitada, mientras que `isLoading` no (se comprobó ejecutando el hook).",
  },
  {
    id: "query-volver-a-clave",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "Con las opciones por defecto, miras el usuario 1, cambias al 2 y vuelves al 1. ¿Qué devuelve `useQuery` en el primer render de vuelta al 1?",
    options: opts(
      "`isPending: true` y sin datos, porque la clave cambió y hay que volver a empezar",
      "Los datos del usuario 2 hasta que llegue la respuesta",
      "Los datos guardados del usuario 1 con `isPending: false`, e `isFetching: true` mientras se revalidan",
      "Los datos del usuario 1 sin volver a pedir nunca más",
    ),
    correct: "c",
    explanation:
      "La caché guarda un resultado por clave. Al volver a `[\"usuario\", 1]` los datos están ahí (no han pasado 5 minutos sin observadores) y se muestran al instante; como el `staleTime` por defecto es 0, se consideran viejos y se revalidan en segundo plano. Se comprobó: render con `1:u1:false:true` (dato, no pendiente, pidiendo). Es la diferencia clave con `useState` + `useEffect`, que empezaría de cero.",
  },
  {
    id: "query-fetch-no-lanza",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "El servidor responde 500 con un JSON `{ \"mensaje\": \"fallo\" }`. ¿En qué `status` queda esta consulta?",
    code: code("ts", `
useQuery({
  queryKey: ["ajustes"],
  queryFn: async () => {
    const res = await fetch("/api/ajustes");
    return res.json();
  },
});
`),
    options: opts(
      "`error`, porque la respuesta tiene código 500",
      "`pending`, hasta que se agoten los reintentos",
      "`error`, pero solo después de tres reintentos",
      "`success`, con `{ mensaje: \"fallo\" }` como `data`: `fetch` no rechaza con 4xx/5xx",
    ),
    correct: "d",
    explanation:
      "Una consulta solo falla si su función lanza o devuelve una promesa rechazada. `fetch` rechaza solo ante errores de red, no ante respuestas HTTP 4xx/5xx: hay que comprobar `res.ok` y lanzar tú el error (`if (!res.ok) throw new Error(...)`). Sin eso, TanStack Query ve un resultado normal y lo guarda como éxito (se comprobó con una `queryFn` que devuelve en vez de lanzar: `status` success y una sola llamada).",
  },
  {
    id: "query-reintentos-por-defecto",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "Una `queryFn` que siempre lanza un error, sin tocar `retry` ni ninguna opción global (en el cliente, TanStack Query v5). ¿Cuántas veces se llama a la función antes de que `status` pase a `error`?",
    options: opts("4: la llamada inicial y 3 reintentos", "1", "3", "Infinitas, hasta que el usuario recargue"),
    correct: "a",
    explanation:
      "Por defecto una consulta fallida se reintenta 3 veces con espera exponencial antes de mostrarse como error, así que la función se ejecuta 4 veces (se comprobó con `retryDelay` mínimo para no esperar). Por eso un 404 que sabes que es definitivo conviene tratarlo con `retry: false` o una función `retry`, y por eso el error tarda en aparecer.",
  },
  {
    id: "query-isloading-segundo-plano",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "base",
    prompt:
      "La consulta ya tiene datos y, al volver el usuario a la pestaña, se revalida en segundo plano. Durante esa petición, ¿qué valen `isLoading` e `isFetching` en TanStack Query v5?",
    options: opts(
      "`isLoading: true` e `isFetching: true`",
      "`isLoading: true` e `isFetching: false`",
      "`isLoading: false` e `isFetching: true`",
      "Ambos false hasta que termine la petición",
    ),
    correct: "c",
    explanation:
      "`isLoading` es `isFetching && isPending`: solo es true durante la primera carga, cuando aún no hay datos. Con datos ya presentes `isPending` es false, así que `isLoading` también; `isFetching` es true siempre que la `queryFn` se esté ejecutando, incluidas las revalidaciones. Se comprobó: la secuencia fue `isLoading` true/`isFetching` true en la carga inicial y false/true en el refetch.",
  },
  {
    id: "query-predecir-hash",
    kind: "predecir",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro del hash determinista de claves (ordena las propiedades de los objetos y deja los arrays tal cual). ¿Qué imprime?",
    code: code("js", `
const ordenar = (_, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
    : v;
const hash = (clave) => JSON.stringify(clave, ordenar);

const p1 = hash(["todos", { estado: "hechas", pagina: 1 }]);
const p2 = hash(["todos", { pagina: 1, estado: "hechas" }]);
const p3 = hash(["todos", "hechas", 1]);
const p4 = hash(["todos", 1, "hechas"]);
const p5 = hash(["t", { a: 1, b: undefined }]);
const p6 = hash(["t", { a: 1 }]);
console.log(p1 === p2, p3 === p4, p5 === p6);
`),
    options: opts("true true true", "true false true", "false false true", "true false false"),
    correct: "b",
    explanation:
      "El orden de las propiedades de un objeto no afecta a la clave (`p1 === p2`), pero el orden de los elementos de un array sí (`p3 !== p4`), y una propiedad `undefined` desaparece al serializar (`p5 === p6`). Es el comportamiento que documenta TanStack Query para las claves, y que se comprobó con su `hashKey`: `[\"todos\", { estado, pagina }]` y `[\"todos\", { pagina, estado }]` son la misma consulta, `[\"todos\", estado, pagina]` y `[\"todos\", pagina, estado]` no.",
  },
  {
    id: "query-tipo-no-valida",
    kind: "opcion",
    concepts: ["query.queries"],
    difficulty: "trampa",
    prompt:
      "`useQuery<Usuario>({ queryKey: [\"yo\"], queryFn: () => fetch(\"/api/me\").then((r) => r.json()) })`. El servidor cambia y ahora devuelve `{ \"fullName\": \"Ana\" }` en vez de `{ \"nombre\": \"Ana\" }`. ¿Qué hace la librería?",
    options: opts(
      "Guarda y entrega esos datos como `data` sin quejarse: el tipo `Usuario` solo existe en compilación y `res.json()` devuelve `any`",
      "Marca la consulta como `error` porque el JSON no cumple `Usuario`",
      "TypeScript avisa en compilación de que el servidor devuelve otra forma",
      "Reintenta la petición hasta que la forma coincida",
    ),
    correct: "a",
    explanation:
      "Los tipos se borran al compilar: ni TypeScript ni la librería comprueban en ejecución la forma de la respuesta, y `Response.json()` está tipado como `Promise<any>`, así que el compilador tampoco protesta. Si quieres garantías, hay que validar la respuesta en la `queryFn` (por ejemplo con un esquema) y lanzar si no cuadra.",
  },
];
