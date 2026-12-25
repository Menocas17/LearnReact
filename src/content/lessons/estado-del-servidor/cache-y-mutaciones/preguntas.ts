import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cache-stale-time-por-defecto",
    kind: "opcion",
    concepts: ["query.cache"],
    difficulty: "base",
    prompt:
      "Con las opciones por defecto de TanStack Query v5, un componente que usa `useQuery({ queryKey: [\"lista\"], queryFn })` se desmonta, y medio minuto después se vuelve a montar uno igual. ¿Qué ve el usuario y qué hace la red?",
    options: opts(
      "Un spinner y una petición nueva: al desmontarse se pierden los datos",
      "Los datos guardados al instante y ninguna petición: la caché sigue vigente",
      "Los datos guardados al instante y una petición en segundo plano, porque `staleTime` es 0 y se consideran viejos",
      "Una petición nueva y los datos no aparecen hasta que llega",
    ),
    correct: "c",
    explanation:
      "Dos plazos distintos. Los datos siguen en la caché (el `gcTime` por defecto son 5 minutos desde que nadie los observa), así que se muestran al instante. Y el `staleTime` por defecto es 0: están viejos desde que llegan, por lo que al montar un componente nuevo se revalidan en segundo plano. Se comprobó: tras desmontar y volver a montar con las opciones por defecto, la `queryFn` se ejecutó dos veces y los datos se vieron desde el primer render.",
  },
  {
    id: "cache-predecir-stale-time",
    kind: "predecir",
    concepts: ["query.cache"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de la decisión \"fresco o viejo\" con un reloj `t` controlado a mano: una consulta se considera fresca mientras `t - en < staleTime`. ¿Qué imprime?",
    code: code("js", `
let t = 0;
let llamadas = 0;
const cache = new Map();

function consultar(clave, staleTime) {
  const e = cache.get(clave);
  if (e && t - e.en < staleTime) return "cache";
  llamadas++;
  cache.set(clave, { en: t });
  return e ? "cache+red" : "red";
}

const r = [];
r.push(consultar("a", 1000)); // t = 0
t = 999;
r.push(consultar("a", 1000));
t = 1000;
r.push(consultar("a", 1000));
t = 1500;
r.push(consultar("a", 0));
console.log(r.join(",") + "|" + llamadas);
`),
    options: opts(
      "red,cache,cache,cache+red|2",
      "red,cache,cache+red,cache+red|3",
      "red,cache,cache+red,cache|2",
      "red,cache+red,cache+red,cache+red|4",
    ),
    correct: "b",
    explanation:
      "Con `staleTime` 1000, a los 999 ms la entrada aún es fresca (999 < 1000), pero a los 1000 ya no (1000 < 1000 es falso) y hay que revalidar. La última llamada usa `staleTime` 0: ningún dato es fresco, así que siempre se pide. Son 3 peticiones: la primera, la de t = 1000 y la de t = 1500.",
  },
  {
    id: "cache-gc-time-cuenta",
    kind: "opcion",
    concepts: ["query.cache"],
    difficulty: "base",
    prompt: "¿Cuándo empieza a contar el `gcTime` de una consulta?",
    options: opts(
      "Cuando se queda sin observadores (el último componente que la usaba se desmonta)",
      "Cuando llegan los datos, aunque haya componentes mostrándolos",
      "Cuando los datos pasan a estar viejos (al cumplirse el `staleTime`)",
      "Cuando se llama a `invalidateQueries`",
    ),
    correct: "a",
    explanation:
      "`gcTime` (antes `cacheTime`) es cuánto tiempo se conservan en la caché los datos que NADIE usa: la cuenta empieza cuando no queda ningún componente observando la consulta y se cancela si alguien vuelve a observarla; por defecto son 5 minutos (infinito en servidor). Mientras hay un componente usándola nunca se recolecta, y no tiene relación con si los datos están frescos o viejos. Se comprobó: con `gcTime` de 60 ms, a los 20 ms de desmontar los datos seguían y a los 120 ms ya no.",
  },
  {
    id: "cache-predecir-gc",
    kind: "predecir",
    concepts: ["query.cache"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro del barrido de `gcTime`: una entrada se borra cuando no tiene observadores y lleva inactiva `gcTime` o más. ¿Qué imprime?",
    code: code("js", `
let t = 0;
const gcTime = 100;
const e = { observadores: 0, desde: 0 };
const log = [];
const barrer = () =>
  log.push(e.observadores === 0 && t - e.desde >= gcTime ? "borra" : "queda");

e.observadores = 1; // se monta un componente
t = 500;
barrer();
e.observadores = 0; // se desmonta en t = 500
e.desde = t;
t = 599;
barrer();
e.observadores = 1; // vuelve a montarse a tiempo
t = 700;
e.observadores = 0; // se desmonta otra vez en t = 700
e.desde = t;
t = 799;
barrer();
t = 800;
barrer();
console.log(log.join(","));
`),
    options: opts(
      "queda,queda,borra,borra",
      "queda,borra,borra,borra",
      "queda,queda,queda,borra",
      "queda,queda,queda,queda",
    ),
    correct: "c",
    explanation:
      "Con un observador no se borra (t = 500). Al desmontarse en 500 la cuenta empieza, y en 599 solo han pasado 99. Volver a montarse la cancela, y al desmontarse otra vez en 700 empieza de cero: en 799 han pasado 99 (queda) y en 800 se cumplen los 100 (borra). La cuenta no se acumula entre desmontajes.",
  },
  {
    id: "cache-stale-vs-gc",
    kind: "opcion",
    concepts: ["query.cache"],
    difficulty: "trampa",
    prompt:
      "Una consulta con `staleTime: 10 * 60 * 1000` (10 minutos) y `gcTime: 60 * 1000` (1 minuto). El usuario sale de la pantalla, vuelve a los 2 minutos. ¿Qué ve?",
    options: opts(
      "Los datos guardados al instante y ninguna petición, porque siguen frescos (2 < 10)",
      "Los datos guardados al instante y una revalidación en segundo plano",
      "Un error, porque `gcTime` no puede ser menor que `staleTime`",
      "Estado `pending` sin datos y una petición nueva: a los 60 s sin observadores la entrada se recolectó",
    ),
    correct: "d",
    explanation:
      "`staleTime` solo decide si unos datos que están en la caché son frescos; si ya no están, no hay nada que sea fresco. Con `gcTime` de 1 minuto la entrada se eliminó a los 60 s de quedar sin observadores, así que a los 2 minutos no hay datos: se empieza como una consulta nueva. Se comprobó con valores escalados (`staleTime` 10 s, `gcTime` 50 ms): al volver, `pending` sin datos y una segunda llamada a la función. Un `gcTime` menor que el `staleTime` es una combinación válida, aunque rara.",
  },
  {
    id: "cache-refetch-on-focus",
    kind: "opcion",
    concepts: ["query.cache"],
    difficulty: "trampa",
    prompt:
      "El usuario cambia de pestaña del navegador y vuelve a la tuya. Con `refetchOnWindowFocus` por defecto, ¿en cuál de estos casos se vuelve a pedir una consulta que está en pantalla?",
    options: opts(
      "Siempre: volver a la pestaña lanza una petición por cada consulta activa",
      "Solo si sus datos están viejos: con `staleTime: 0` sí y con `staleTime: 60000` (y menos de un minuto fuera) no",
      "Nunca: `refetchOnWindowFocus` está desactivado salvo que lo actives",
      "Solo si tiene `refetchInterval`",
    ),
    correct: "b",
    explanation:
      "Por defecto las consultas con datos viejos se revalidan en segundo plano al montarse un componente nuevo, al recuperar el foco la ventana y al volver la red (`refetchOnMount`, `refetchOnWindowFocus`, `refetchOnReconnect`); con `'always'` se salta la comprobación. Se comprobó cambiando el foco con `focusManager`: con `staleTime` 0 hubo una segunda petición y con `staleTime` de 60 s no.",
  },
  {
    id: "cache-dedup-vs-cache",
    kind: "opcion",
    concepts: ["query.cache"],
    difficulty: "trampa",
    prompt:
      "Con las opciones por defecto, tres componentes con la misma clave se montan a la vez y la petición tarda 10 ms. Más tarde se monta un cuarto, ya con los datos en caché. ¿Cuántas llamadas a la `queryFn` hay en total?",
    options: opts(
      "Cuatro: cada componente que se monta pide los suyos",
      "Una: los datos guardados son frescos para siempre",
      "Tres: los tres primeros no comparten petición pero el cuarto sí",
      "Dos: los tres primeros comparten una petición en curso, y el cuarto muestra los datos guardados pero los revalida, porque con `staleTime` 0 ya están viejos",
    ),
    correct: "d",
    explanation:
      "La deduplicación solo afecta a peticiones que están en vuelo a la vez: los tres primeros observadores comparten una sola llamada (se comprobó: 1 llamada con tres componentes). Eso no hace que los datos sean frescos: el cuarto componente, con `staleTime` 0, los enseña al instante pero lanza una revalidación. Son dos llamadas. Con un `staleTime` mayor que el tiempo transcurrido, el cuarto no pediría nada.",
  },
  {
    id: "cache-mutate-vs-mutate-async",
    kind: "opcion",
    concepts: ["query.mutations"],
    difficulty: "base",
    prompt:
      "Con `const mutacion = useMutation({ mutationFn: crearTarea })`, ¿qué devuelve `mutacion.mutate(datos)` y qué `mutacion.mutateAsync(datos)`?",
    options: opts(
      "`mutate` devuelve `undefined` y se sigue por estado o callbacks; `mutateAsync` devuelve una promesa que resuelve con los datos o rechaza con el error",
      "Ambos devuelven una promesa; `mutateAsync` solo difiere en que no reintenta",
      "`mutate` devuelve los datos de forma síncrona; `mutateAsync` devuelve una promesa",
      "`mutate` devuelve una promesa que nunca rechaza; `mutateAsync` devuelve `undefined`",
    ),
    correct: "a",
    explanation:
      "`mutate` dispara la mutación y no devuelve una promesa: el resultado se lee de `status`, `data` y `error` o con los callbacks (`onSuccess`, `onError`, `onSettled`). `mutateAsync` devuelve una promesa que resuelve con el resultado o rechaza con el error, útil para `try/catch` o para encadenar; si la usas, el rechazo es tu responsabilidad. Se comprobó: `mutate` devolvió `undefined` y `mutateAsync` una promesa.",
  },
  {
    id: "cache-mutacion-sin-invalidar",
    kind: "opcion",
    concepts: ["query.mutations"],
    difficulty: "trampa",
    prompt:
      "Una lista usa `useQuery({ queryKey: [\"items\"], queryFn, staleTime: 60000 })` y un formulario añade un elemento con `useMutation` SIN `onSuccess` ni invalidación. Tras terminar la mutación con éxito, ¿qué ve el usuario en la lista?",
    options: opts(
      "La lista con el nuevo elemento: la librería detecta el cambio",
      "Un error en la lista, porque quedó desincronizada",
      "La lista igual que antes: nada le dice a la caché que sus datos cambiaron, y siguen frescos hasta que pasen 60 s",
      "La lista vacía mientras se vuelve a pedir",
    ),
    correct: "c",
    explanation:
      "Una mutación escribe en el servidor, pero la copia que guarda la caché es una foto: la librería no sabe qué consultas dependen de lo que acabas de cambiar. Hay que decírselo, normalmente invalidando la clave afectada tras el éxito. Se comprobó: tras `mutate` sin invalidar, el servidor tenía un elemento más y la lista seguía mostrando los anteriores.",
  },
  {
    id: "cache-invalidar-prefijo",
    kind: "opcion",
    concepts: ["query.mutations"],
    difficulty: "trampa",
    prompt:
      "La caché tiene tres consultas: `[\"todos\"]` y `[\"todos\", { done: true }]`, ambas con un componente en pantalla, y `[\"todos\", { done: false }]`, sin ningún componente. Se llama a `queryClient.invalidateQueries({ queryKey: [\"todos\"] })`. ¿Qué ocurre?",
    options: opts(
      "Solo se vuelve a pedir `[\"todos\"]`, la que coincide exactamente",
      "Las tres se marcan como viejas y se vuelven a pedir las dos que están en pantalla; la inactiva solo se marca y se pedirá cuando vuelva a usarse",
      "Se pide solo la inactiva, porque las activas ya están actualizadas",
      "Las tres se marcan y se piden de inmediato, estén en pantalla o no",
    ),
    correct: "b",
    explanation:
      "`invalidateQueries` coincide por prefijo: `[\"todos\"]` alcanza a todas las consultas cuya clave empieza así. Las marca como viejas (aunque su `staleTime` no se haya cumplido) y refresca las que se están usando; las inactivas quedan marcadas para la próxima vez. Con `exact: true` solo coincidiría `[\"todos\"]`. Se comprobó con las tres consultas: las dos activas pasaron de 1 a 2 llamadas, la inactiva quedó `isInvalidated` con 1, y con `exact: true` solo se pidió `[\"todos\"]`.",
  },
  {
    id: "cache-on-success-await",
    kind: "opcion",
    concepts: ["query.mutations"],
    difficulty: "trampa",
    prompt:
      "`useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: [\"items\"] }) })`. El `onSuccess` DEVUELVE la promesa de `invalidateQueries`. Cuando la petición de la mutación ya terminó pero la revalidación de la lista sigue en curso, ¿qué `status` tiene la mutación?",
    options: opts(
      "`pending`: la mutación no pasa a `success` hasta que se resuelve la promesa que devuelve `onSuccess`",
      "`success`: la mutación acabó cuando respondió el servidor",
      "`idle`, porque la invalidación reinicia la mutación",
      "`error`, hasta que termine la revalidación",
    ),
    correct: "a",
    explanation:
      "Si un callback devuelve una promesa, la librería la espera antes de seguir. Por eso, devolver `invalidateQueries` hace que `isPending` siga siendo true hasta que la lista se haya refrescado (la documentación lo cuenta así y se comprobó con un `onSuccess` que devuelve una promesa pendiente: `pending`, y `success` al resolverla). Si no la devuelves, la mutación se da por terminada antes y el botón se habilita mientras la lista aún está vieja.",
  },
];
