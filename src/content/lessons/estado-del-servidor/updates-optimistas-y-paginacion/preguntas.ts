import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "optimista-snapshot-despues-del-update",
    kind: "predecir",
    concepts: ["query.optimistic"],
    difficulty: "trampa",
    prompt:
      "Un modelo en JS puro de la caché de tareas. El servidor responde 500 y se hace rollback con el \"snapshot\". ¿Qué imprime?",
    code: code(
      "js",
      `
const cache = { todos: ["leer", "escribir"] };

function completarOptimista(nombre) {
  cache.todos = cache.todos.filter((t) => t !== nombre);
  const previo = cache.todos; // "copia de seguridad"
  return { previo };
}

const ctx = completarOptimista("leer");
console.log("optimista: " + cache.todos.join(","));

// el servidor responde 500
cache.todos = ctx.previo;
console.log("rollback: " + cache.todos.join(","));
`,
    ),
    options: opts(
      "optimista: escribir\nrollback: leer,escribir",
      "optimista: leer,escribir\nrollback: leer,escribir",
      "optimista: escribir\nrollback: leer",
      "optimista: escribir\nrollback: escribir",
    ),
    correct: "d",
    explanation:
      "La copia se toma DESPUÉS de aplicar el cambio optimista, así que `previo` ya es la lista sin \"leer\". El rollback restaura el valor optimista y el fallo queda sin deshacer. La copia hay que tomarla antes de tocar la caché (en TanStack Query: `getQueryData` antes de `setQueryData`, dentro de `onMutate`).",
  },
  {
    id: "optimista-orden-de-callbacks",
    kind: "opcion",
    concepts: ["query.optimistic"],
    difficulty: "base",
    prompt:
      "Esta mutación de TanStack Query v5 falla (el servidor responde 500). ¿En qué orden se ejecutan los callbacks?",
    code: code(
      "ts",
      `
useMutation({
  mutationFn: guardar,
  onMutate: async (vars) => { /* A */ return { previo }; },
  onSuccess: () => { /* B */ },
  onError: (error, vars, onMutateResult) => { /* C */ },
  onSettled: () => { /* D */ },
});
`,
    ),
    options: opts(
      "onMutate (A), mutationFn, onError (C), onSettled (D)",
      "mutationFn, onMutate (A), onError (C), onSettled (D)",
      "onMutate (A), mutationFn, onError (C); onSettled (D) solo se ejecuta cuando hay éxito",
      "onMutate (A), mutationFn, onSuccess (B), onError (C), onSettled (D)",
    ),
    correct: "a",
    explanation:
      "Comprobado ejecutando @tanstack/query-core 5.108: con fallo el orden es onMutate → mutationFn → onError → onSettled; con éxito, onMutate → mutationFn → onSuccess → onSettled. onSettled corre siempre (éxito o error) y onMutate corre ANTES de la petición, por eso sirve para pintar el valor optimista.",
  },
  {
    id: "optimista-cancelar-queries",
    kind: "opcion",
    concepts: ["query.optimistic"],
    difficulty: "trampa",
    prompt:
      "Mientras el usuario marca la tarea hay un refetch en curso (por ejemplo, el que dispara volver a la pestaña). `onMutate` aplica el cambio con `setQueryData` pero se ha olvidado `cancelQueries`. El refetch salió ANTES del cambio (trae datos anteriores) y su respuesta llega antes de que termine la mutación. ¿Qué ve el usuario en el checkbox?",
    code: code(
      "ts",
      `
onMutate: async () => {
  // falta: await queryClient.cancelQueries({ queryKey: ["todos"] });
  const previo = queryClient.getQueryData(["todos"]);
  queryClient.setQueryData(["todos"], (old) => marcarHecha(old));
  return { previo };
},
onSettled: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
`,
    ),
    options: opts(
      "Nada raro: setQueryData cancela por sí mismo los refetches en curso de esa clave.",
      "La mutación falla con un error de concurrencia y se hace rollback.",
      "Se marca (hecha), vuelve a aparecer sin marcar cuando llega el refetch viejo y, al terminar, se marca de nuevo.",
      "Se queda sin marcar para siempre, porque la respuesta vieja gana siempre.",
    ),
    correct: "c",
    explanation:
      "Comprobado con React 19 + @tanstack/react-query 5.108: sin cancelQueries la secuencia renderizada fue hecho → pendiente → hecho (parpadeo): la respuesta vieja pisa la caché optimista y el invalidateQueries final la corrige. (Si la respuesta vieja llegara después de terminar la mutación, ese invalidateQueries cancelaría el refetch en curso y no habría parpadeo: por eso el enunciado fija el orden.) Con `await cancelQueries` no hay parpadeo. setQueryData no cancela nada, y no hay error de concurrencia.",
  },
  {
    id: "optimista-rollback-con-el-resultado-de-onmutate",
    kind: "opcion",
    concepts: ["query.optimistic"],
    difficulty: "base",
    prompt:
      "En `onError` hay que devolver la caché a como estaba antes del cambio optimista. `onMutate` devolvió `{ previo }`. ¿Qué opción lo hace bien? (TypeScript en modo estricto)",
    code: code(
      "ts",
      `
const clave = ["todos"];
useMutation({
  mutationFn: guardar,
  onMutate: async () => {
    await queryClient.cancelQueries({ queryKey: clave });
    const previo = queryClient.getQueryData<Todo[]>(clave);
    queryClient.setQueryData<Todo[]>(clave, (old) => marcarHecha(old));
    return { previo };
  },
  onError: (_error, _vars, onMutateResult) => {
    // ¿qué va aquí?
  },
});
`,
    ),
    options: opts(
      "queryClient.setQueryData(clave, queryClient.getQueryData(clave));",
      "if (onMutateResult) queryClient.setQueryData(clave, onMutateResult.previo);",
      "queryClient.removeQueries({ queryKey: clave });",
      "return onMutateResult?.previo;",
    ),
    correct: "b",
    explanation:
      "La copia que devolvió onMutate es lo único que recuerda el valor anterior; en onError llega como tercer argumento y los tipos de v5.108 lo declaran `TOnMutateResult | undefined`, de ahí el `if` (sin él, `onMutateResult.previo` da TS18048 en modo estricto, comprobado con el compilador). (a) escribe en la caché lo que ya hay: el valor optimista. (c) borra la caché: el usuario vería una carga, no el estado anterior. (d) el valor de retorno de onError no se escribe en ninguna parte.",
  },
  {
    id: "optimista-variables-tras-fallo",
    kind: "opcion",
    concepts: ["query.optimistic"],
    difficulty: "trampa",
    prompt:
      "Con el enfoque \"por la UI\" (sin tocar la caché) pintas una fila temporal usando `mutation.variables`. La mutación `mutate(\"comprar leche\")` falla. Justo después del fallo, ¿qué valen `status` y `variables`?",
    code: code(
      "tsx",
      `
const m = useMutation({ mutationFn: crearTarea, onSettled: () => queryClient.invalidateQueries({ queryKey: ["todos"] }) });
// ...
{m.isPending && <li style={{ opacity: 0.5 }}>{m.variables}</li>}
`,
    ),
    options: opts(
      "status \"idle\" y variables undefined: un fallo reinicia la mutación.",
      "status \"error\" y variables \"comprar leche\": se conservan, así puedes mostrar un botón de reintento con mutate(m.variables).",
      "status \"pending\" y variables \"comprar leche\" hasta que se llame a reset().",
      "status \"error\" y variables undefined: solo se guardan mientras está pendiente.",
    ),
    correct: "b",
    explanation:
      "Comprobado con la librería: la secuencia fue idle → pending (variables \"mal\") → error (variables \"mal\"). La doc de updates optimistas lo usa a propósito: `variables` no se borra al fallar, de modo que la fila temporal puede seguir visible con un botón de reintento. Con `isPending` como condición, como en el código, la fila temporal desaparece sola.",
  },
  {
    id: "paginacion-ultima-pagina-vacia",
    kind: "predecir",
    concepts: ["query.paginacion-infinita"],
    difficulty: "trampa",
    prompt:
      "Un modelo en JS puro del bucle de `useInfiniteQuery`: el servidor devuelve 6 filas en páginas de 3 y `getNextPageParam` solo corta si la página llega incompleta. ¿Qué imprime?",
    code: code(
      "js",
      `
const filas = [1, 2, 3, 4, 5, 6];
const TAM = 3;

async function pedir(cursor) {
  return { filas: filas.slice(cursor, cursor + TAM), siguiente: cursor + TAM };
}
const getNextPageParam = (ultima) => (ultima.filas.length < TAM ? undefined : ultima.siguiente);

const peticiones = [];
let param = 0;
while (param !== undefined) {
  const pagina = await pedir(param);
  peticiones.push(param + ":" + pagina.filas.length);
  param = getNextPageParam(pagina);
}
console.log(peticiones.join(" "));
`,
    ),
    options: opts(
      "0:3 3:3 6:0",
      "0:3 3:3",
      "0:3 3:3 6:3",
      "0:3 3:3 6:0 9:0",
    ),
    correct: "a",
    explanation:
      "Con 6 filas exactas, la segunda página llega completa (3 filas) y la regla no puede saber que no hay más: pide el cursor 6 y recibe una página vacía, que sí corta. Esa petición de más es la razón de que las APIs bien hechas devuelvan el cursor siguiente (o `null` al final) en la propia respuesta. Con la librería real el resultado es el mismo: pageParams [0, 3, 6].",
  },
  {
    id: "paginacion-forma-de-data",
    kind: "opcion",
    concepts: ["query.paginacion-infinita"],
    difficulty: "base",
    prompt:
      "Migras una lista de `useQuery` a `useInfiniteQuery` y dejas el render igual. ¿Qué dice el compilador (TypeScript estricto, @tanstack/react-query 5.108)?",
    code: code(
      "tsx",
      `
type Pagina = { items: string[]; nextCursor: number | null };

const q = useInfiniteQuery({
  queryKey: ["actividad"],
  queryFn: ({ pageParam }) => pedirPagina(pageParam),
  initialPageParam: 0,
  getNextPageParam: (ultima) => ultima.nextCursor,
});

const filas = q.data?.map((p) => p.items);
`,
    ),
    options: opts(
      "Compila: data es un array de páginas, y map devuelve string[][].",
      "Compila, pero pageParams se mezcla con los datos en cada fila.",
      "Error: data es undefined mientras carga y TypeScript exige `q.data!`.",
      "Error TS2339: la propiedad 'map' no existe en 'InfiniteData<Pagina, number>'; hay que usar q.data?.pages.",
    ),
    correct: "d",
    explanation:
      "`data` de un infinite query es un objeto `{ pages, pageParams }`, no un array. El compilador real da `TS2339: Property 'map' does not exist on type 'InfiniteData<Pagina, number>'`. Lo correcto es `q.data?.pages.flatMap((p) => p.items)` para aplanar las filas.",
  },
  {
    id: "paginacion-refetch-secuencial",
    kind: "opcion",
    concepts: ["query.paginacion-infinita"],
    difficulty: "trampa",
    prompt:
      "Tienes cargadas 3 páginas de un infinite query (cursores 0, 3 y 6) y la query se queda obsoleta y se refresca (p. ej., `refetch()`). ¿Qué peticiones hace?",
    options: opts(
      "Solo la primera página; las demás se descartan de la caché.",
      "Las 3 a la vez, con los cursores 0, 3 y 6 guardados, para ir más rápido.",
      "Las 3, una tras otra desde la primera, recalculando cada cursor con la respuesta anterior.",
      "Solo la última, porque es la que el usuario está viendo.",
    ),
    correct: "c",
    explanation:
      "La documentación indica que al refrescar un infinite query las páginas se piden de forma secuencial empezando por la primera, para no usar cursores obsoletos (que provocarían duplicados u omisiones). Comprobado con la librería: las llamadas fueron 0, 3, 6 en ese orden.",
  },
  {
    id: "paginacion-has-next-page-false",
    kind: "opcion",
    concepts: ["query.paginacion-infinita"],
    difficulty: "trampa",
    prompt:
      "Tu API devuelve `{ items, next: false }` en la última página. Escribes `getNextPageParam: (ultima) => ultima.next`. ¿Qué vale `hasNextPage` al llegar a esa página?",
    code: code(
      "ts",
      `
useInfiniteQuery({
  queryKey: ["actividad"],
  queryFn: ({ pageParam }) => pedirPagina(pageParam),
  initialPageParam: 0,
  getNextPageParam: (ultima) => ultima.next, // en la última página: false
});
`,
    ),
    options: opts(
      "true: solo null y undefined significan \"no hay más\"; false se toma como un parámetro de página más.",
      "false: cualquier valor falsy corta la paginación.",
      "false, pero solo porque el tipo declarado de next es boolean.",
      "Lanza un error: getNextPageParam debe devolver number o string.",
    ),
    correct: "a",
    explanation:
      "Comprobado con la librería: devolver null o undefined da hasNextPage false; devolver 0, false o \"\" da hasNextPage true (y fetchNextPage pediría la página con ese parámetro). Convierte el final a `undefined`: `ultima.next === false ? undefined : ultima.next`.",
  },
  {
    id: "paginacion-keep-previous-data",
    kind: "opcion",
    concepts: ["query.paginacion-infinita"],
    difficulty: "base",
    prompt:
      "Una tabla paginada usa `queryKey: [\"proyectos\", page]`. El usuario pulsa «Siguiente» y la página 2 aún no ha llegado. Con `placeholderData: keepPreviousData`, ¿qué devuelve `useQuery` durante esa espera?",
    code: code(
      "tsx",
      `
const { data, status, isPlaceholderData } = useQuery({
  queryKey: ["proyectos", page],
  queryFn: () => pedirProyectos(page),
  placeholderData: keepPreviousData,
});
`,
    ),
    options: opts(
      "status \"pending\" y data undefined, igual que sin placeholderData.",
      "status \"pending\" y data con la página 1, a la espera de la 2.",
      "status \"error\", porque la clave cambió y no hay datos para ella.",
      "status \"success\", data con las filas de la página 1 e isPlaceholderData true.",
    ),
    correct: "d",
    explanation:
      "Comprobado con la librería: sin placeholderData la secuencia fue `pending`, data undefined; con keepPreviousData fue `success`, data de la página anterior e isPlaceholderData true, y al llegar la 2 pasa a isPlaceholderData false. Por eso se deshabilita «Siguiente» mientras isPlaceholderData sea true: aún no se sabe si la página mostrada es la actual.",
  },
  {
    id: "paginacion-is-fetching-next-page",
    kind: "opcion",
    concepts: ["query.paginacion-infinita"],
    difficulty: "base",
    prompt:
      "El spinner de la parte inferior del scroll infinito debe verse SOLO cuando se está cargando una página nueva, no durante un refetch en segundo plano. ¿Qué flag usas?",
    code: code(
      "tsx",
      `
const q = useInfiniteQuery({ /* ... */ });

{ /* ¿qué condición? */ && <Spinner />}
`,
    ),
    options: opts(
      "q.isFetching: es true siempre que hay una petición.",
      "q.isPending: es true mientras se cargan páginas.",
      "q.isFetchingNextPage: es true solo mientras fetchNextPage está en curso.",
      "q.hasNextPage: es true mientras queden páginas por cargar.",
    ),
    correct: "c",
    explanation:
      "Comprobado con la librería: durante fetchNextPage, isFetching e isFetchingNextPage son true; durante un refetch en segundo plano, isFetching es true pero isFetchingNextPage es false (así lo distingue la doc). isPending solo es true cuando no hay datos todavía, y hasNextPage indica si hay más páginas, no si se está cargando una.",
  },
];
