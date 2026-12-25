import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rtk-store-referencias",
    kind: "predecir",
    concepts: ["state.redux-toolkit"],
    difficulty: "base",
    prompt:
      "Un mini store al estilo Redux (reducer puro, `getState`, `dispatch`, `subscribe`). ¿Qué imprime este código?",
    code: code("js", `
function crearStore(reducer) {
  let state = reducer(undefined, { type: "@@init" });
  const listeners = [];
  return {
    getState: () => state,
    dispatch(action) {
      state = reducer(state, action);
      listeners.forEach((l) => l());
    },
    subscribe: (l) => listeners.push(l),
  };
}

function reducer(state = { items: [1, 2], filtro: "todos" }, action) {
  switch (action.type) {
    case "filtro":
      return { ...state, filtro: action.payload };
    default:
      return state;
  }
}

const store = crearStore(reducer);
let avisos = 0;
store.subscribe(() => avisos++);

const antes = store.getState();
store.dispatch({ type: "filtro", payload: "hechas" });
const medio = store.getState();
store.dispatch({ type: "no-existe" });
const despues = store.getState();

console.log(antes === medio);
console.log(antes.items === medio.items);
console.log(medio === despues);
console.log(avisos);
`),
    options: opts(
      "true\ntrue\ntrue\n2",
      "false\nfalse\ntrue\n1",
      "false\ntrue\ntrue\n2",
      "false\ntrue\nfalse\n2",
    ),
    correct: "c",
    explanation:
      "Un reducer puro devuelve un objeto nuevo solo para la parte que cambia (`antes !== medio`) y reutiliza lo que no tocó (`items` es la misma referencia). Con una acción desconocida devuelve el mismo `state` (`medio === despues`). Y los listeners se avisan tras CADA dispatch, haya cambiado el estado o no: la documentación de `store.subscribe` dice que se llama \"cada vez que se despacha una acción\" y que, para saber si algo cambió, compares referencias. Esas comparaciones por referencia son las que usan los selectores de react-redux. (Es un mini store propio, no Redux real.)",
  },
  {
    id: "rtk-createslice-inmutable",
    kind: "opcion",
    concepts: ["state.redux-toolkit"],
    difficulty: "trampa",
    prompt:
      "Con este slice, ¿qué afirmación es VERDADERA? (Los reducers de `createSlice` están escritos con sintaxis \"mutable\" y ejecutados con Redux Toolkit 2.)",
    code: code("ts", `
const todos = createSlice({
  name: "todos",
  initialState: { items: [{ id: 1, done: false }], filtro: "todos" },
  reducers: {
    toggle(state, action: PayloadAction<number>) {
      const t = state.items.find((t) => t.id === action.payload)!;
      t.done = !t.done;
    },
    setFiltro(state, action: PayloadAction<string>) {
      state.filtro = action.payload;
    },
  },
});

const s0 = todos.getInitialState();
const s1 = todos.reducer(s0, todos.actions.toggle(1));
const s2 = todos.reducer(s1, todos.actions.setFiltro("hechas"));
`),
    options: opts(
      "`s0` no se modifica (`s0.items[0].done` sigue en `false`), `s1.items !== s0.items` y `s2.items === s1.items`",
      "`s0.items[0].done` pasa a `true`: Immer escribe directamente sobre el estado original",
      "`s2.items !== s1.items`: cada acción copia todo el árbol de estado, aunque no lo toque",
      "`todos.actions.toggle(1)` ejecuta el cambio al instante; `todos.reducer` solo lee el estado",
    ),
    correct: "a",
    explanation:
      "`createSlice` usa Immer: el reducer recibe un borrador (draft), tus \"mutaciones\" se registran y Immer produce un estado nuevo inmutable. El original no se toca, las ramas modificadas son objetos nuevos (`items` en `toggle`) y las ramas intactas conservan su referencia (`items` en `setFiltro`). Las acciones (`toggle(1)`) son solo objetos `{ type: \"todos/toggle\", payload: 1 }`; el cambio ocurre en el reducer cuando se despachan. Comprobado ejecutando Redux Toolkit 2.17.",
  },
  {
    id: "rtk-mutar-sin-immer",
    kind: "predecir",
    concepts: ["state.redux-toolkit"],
    difficulty: "trampa",
    prompt:
      "Un reducer escrito a mano, sin Immer, con sintaxis \"mutable\". ¿Qué imprime este código?",
    code: code("js", `
function reducer(state = { n: 0 }, action) {
  if (action.type === "inc") {
    state.n++;
    return state;
  }
  return state;
}

let state = reducer(undefined, { type: "@@init" });
const previo = state;
state = reducer(state, { type: "inc" });

console.log(previo === state);
console.log(previo.n);
console.log(state.n);
`),
    options: opts(
      "false\n0\n1",
      "false\n1\n1",
      "true\n0\n1",
      "true\n1\n1",
    ),
    correct: "d",
    explanation:
      "Sin Immer, `state.n++` modifica el objeto original y se devuelve la misma referencia: `previo === state` y los dos muestran 1. Para react-redux (y para cualquier `useSelector`) \"no hay cambio\", porque compara por referencia, así que la UI no se actualiza aunque el valor sea otro. Por eso la sintaxis mutable solo es segura dentro de `createSlice`/`createReducer`, que la ejecutan sobre un borrador de Immer.",
  },
  {
    id: "rtk-selector-array-nuevo",
    kind: "opcion",
    concepts: ["state.redux-toolkit"],
    difficulty: "trampa",
    prompt:
      "Tres componentes dentro de un `<Provider>` de react-redux. Se despacha una acción del slice `c` (un contador) que NO toca `todos`. ¿Cuál se vuelve a renderizar?",
    code: code("tsx", `
const selHechas = createSelector([(s: RootState) => s.todos.items], (items) =>
  items.filter((i) => i.done),
);

function A() {
  useSelector((s: RootState) => s.todos.items.filter((i) => i.done));
  return null;
}
function B() {
  useSelector(selHechas);
  return null;
}
function C() {
  useSelector((s: RootState) => s.todos.items.length);
  return null;
}
`),
    options: opts(
      "A, B y C: toda acción despachada renderiza a todos los componentes conectados",
      "Solo A: su selector devuelve un array nuevo en cada ejecución y `useSelector` compara por `===`",
      "Solo C: es el único que no filtra",
      "Ninguno: `useSelector` compara en profundidad el contenido de los arrays",
    ),
    correct: "b",
    explanation:
      "`useSelector` ejecuta el selector tras cada dispatch y re-renderiza si el resultado cambia por `===`. `items.filter(...)` crea un array nuevo cada vez, así que A se renderiza aunque los datos sean iguales. B usa `createSelector`: si `s.todos.items` no cambió, devuelve el array cacheado. C devuelve un número. Comprobado con React 19 y react-redux 9: tras la acción de `c`, A pasó de 1 a 2 renders y B y C se quedaron en 1. En desarrollo, react-redux además avisa por consola de selectores que devuelven una referencia distinta con los mismos argumentos.",
  },
  {
    id: "rtk-mutacion-detectada",
    kind: "opcion",
    concepts: ["state.redux-toolkit"],
    difficulty: "base",
    prompt:
      "Alguien escribe a mano este reducer (sin `createSlice`) y lo pasa a `configureStore`. En desarrollo, ¿qué ocurre al despachar `{ type: \"bad\" }`?",
    code: code("ts", `
const store = configureStore({
  reducer: (state = { a: { n: 0 } }, action: { type: string }) => {
    if (action.type === "bad") {
      state.a.n++;
    }
    return state;
  },
});

store.dispatch({ type: "bad" });
`),
    options: opts(
      "No pasa nada: `configureStore` envuelve todos los reducers con Immer",
      "Solo un aviso en la consola; el dispatch termina bien",
      "El middleware de comprobación de mutaciones de `configureStore` lanza un error que indica la ruta mutada (`a.n`)",
      "El cambio se descarta en silencio y el estado queda como estaba",
    ),
    correct: "c",
    explanation:
      "`configureStore` añade, solo en desarrollo, un middleware que comprueba mutaciones accidentales del estado. Ejecutado con RTK 2.17 lanza `A state mutation was detected inside a dispatch, in the path: a.n`. Immer solo se aplica en `createSlice` y `createReducer`, no a un reducer escrito a mano. En producción esta comprobación no se ejecuta.",
  },
  {
    id: "rtk-asyncthunk-ciclo",
    kind: "opcion",
    concepts: ["state.redux-toolkit"],
    difficulty: "trampa",
    prompt:
      "Un `createAsyncThunk` con su slice. ¿Qué vale `status` justo después de `const p = store.dispatch(fetchU(1))` (sin esperar), y cuando `p` se resuelve?",
    code: code("ts", `
const fetchU = createAsyncThunk("users/fetch", async (id: number) => ({ id }));

const users = createSlice({
  name: "users",
  initialState: { status: "idle", data: null as { id: number } | null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchU.pending, (s) => { s.status = "loading"; })
      .addCase(fetchU.fulfilled, (s, a) => { s.status = "ok"; s.data = a.payload; })
      .addCase(fetchU.rejected, (s) => { s.status = "error"; });
  },
});
`),
    options: opts(
      "\"loading\" justo tras despachar, y \"ok\" cuando la promesa se resuelve",
      "\"idle\" hasta que la promesa se resuelve: `pending` se despacha al terminar",
      "\"ok\" enseguida: el thunk es síncrono",
      "\"loading\" y después siempre \"error\", porque `rejected` se despacha además de `fulfilled`",
    ),
    correct: "a",
    explanation:
      "`createAsyncThunk` despacha `users/fetch/pending` en cuanto se despacha el thunk (antes de resolver la promesa), y luego `fulfilled` si la función termina bien o `rejected` si lanza: una cosa o la otra, nunca las dos. Comprobado con RTK 2.17: tras el dispatch el estado ya era \"loading\", y con un error lanzado se vio `pending | rejected`. Lo importante: el thunk solo despacha las acciones; guardar estado de carga y datos es trabajo tuyo en `extraReducers`. Es la fontanería que RTK Query ya hace por ti.",
  },
  {
    id: "rtk-no-serializable",
    kind: "opcion",
    concepts: ["state.redux-toolkit"],
    difficulty: "trampa",
    prompt:
      "En desarrollo, un componente despacha `{ type: \"d/set\", payload: new Date() }` y el reducer guarda `payload` en el estado. ¿Qué ocurre?",
    options: opts(
      "Lanza una excepción y el estado no cambia",
      "Redux convierte la fecha en un string antes de guardarla",
      "Nada: Redux nunca revisa el contenido de las acciones ni del estado",
      "`configureStore` avisa con `console.error` de que hay un valor no serializable, pero el dispatch sigue y el estado guarda el `Date`",
    ),
    correct: "d",
    explanation:
      "`configureStore` incluye, en desarrollo, un middleware que avisa (con `console.error`) de valores no serializables en acciones y estado; no lanza excepción, a diferencia de la comprobación de mutaciones. Redux no transforma el valor. La guía de Redux Toolkit pide no poner valores no serializables en el estado ni en las acciones (con excepciones raras y justificadas): la fecha debería guardarse como string ISO o timestamp. Comprobado con RTK 2.17: dos avisos (acción y estado) y el `Date` quedó en el estado.",
  },
  {
    id: "rtkq-misma-clave",
    kind: "opcion",
    concepts: ["state.rtk-query"],
    difficulty: "base",
    prompt:
      "Dos componentes montados a la vez llaman a `useGetPostsQuery()` (mismo endpoint, mismo argumento). ¿Cuántas peticiones de red hace RTK Query?",
    options: opts(
      "Dos, una por componente",
      "Una: comparten la entrada de caché (endpoint + argumentos serializados) y la segunda petición se deduplica",
      "Dos, pero solo la primera guarda su respuesta en el store",
      "Ninguna hasta que alguien llame a `refetch()`",
    ),
    correct: "b",
    explanation:
      "La caché de RTK Query se indexa por endpoint más argumentos serializados. Una petición con la misma clave se deduplica contra la original y comparte sus datos; cada hook suscrito suma uno al contador de referencias de esa entrada. Comprobado con RTK 2.17 y dos componentes: una sola llamada al `baseQuery`. Con argumentos distintos (`useGetPostQuery(1)` y `useGetPostQuery(2)`) serían dos entradas y dos peticiones.",
  },
  {
    id: "rtkq-invalidar-refetch",
    kind: "opcion",
    concepts: ["state.rtk-query"],
    difficulty: "base",
    prompt:
      "`getPosts` proporciona la etiqueta `\"Post\"` y `addPost` (una mutación) la invalida. Un componente suscrito a `getPosts` está en pantalla. ¿Qué pasa cuando `addPost` termina?",
    code: code("ts", `
const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  tagTypes: ["Post"],
  endpoints: (build) => ({
    getPosts: build.query<Post[], void>({
      query: () => "posts",
      providesTags: ["Post"],
    }),
    addPost: build.mutation<Post, string>({
      query: (title) => ({ url: "posts", method: "POST", body: { title } }),
      invalidatesTags: ["Post"],
    }),
  }),
});
`),
    options: opts(
      "La lista no cambia hasta que el usuario recarga la página",
      "Hay que despachar `refetch` a mano desde el componente",
      "RTK Query vuelve a pedir `posts` por su cuenta (un GET tras el POST) y la lista se actualiza",
      "RTK Query inserta el post nuevo en la lista en caché sin hacer ninguna petición",
    ),
    correct: "c",
    explanation:
      "Cuando una mutación invalida etiquetas que una query proporcionó y esa query tiene una suscripción activa, RTK Query la vuelve a pedir. Comprobado con RTK 2.17: la secuencia de llamadas fue `posts`, `POST posts`, `posts`. Insertar a mano en la caché (actualización optimista) es otra técnica, que hay que escribir explícitamente.",
  },
  {
    id: "rtkq-etiqueta-con-id",
    kind: "opcion",
    concepts: ["state.rtk-query"],
    difficulty: "trampa",
    prompt:
      "Hay dos componentes montados, `getPost(1)` y `getPost(2)`, que proporcionan `{ type: \"Post\", id }`. Una mutación `edit(1)` invalida `[{ type: \"Post\", id: 1 }]`. ¿Qué peticiones GET se repiten?",
    code: code("ts", `
getPost: build.query<Post, number>({
  query: (id) => "posts/" + id,
  providesTags: (result, error, id) => [{ type: "Post", id }],
}),
edit: build.mutation<Post, number>({
  query: (id) => ({ url: "posts/" + id, method: "PUT" }),
  invalidatesTags: (result, error, id) => [{ type: "Post", id }],
}),
`),
    options: opts(
      "Solo `posts/1`",
      "`posts/1` y `posts/2`: invalidar un id invalida todo el tipo `Post`",
      "Ninguna: solo `invalidatesTags: [\"Post\"]` (sin id) provoca refetch",
      "Solo `posts/2`, la entrada que no se acaba de editar",
    ),
    correct: "a",
    explanation:
      "Una etiqueta con tipo e id invalida solo las etiquetas proporcionadas con ese tipo e id exactos; una etiqueta solo con tipo (`\"Post\"`) invalida todas las de ese tipo. Comprobado con RTK 2.17: `edit(1)` repitió solo `posts/1`; una mutación con `invalidatesTags: [\"Post\"]` repitió ambas. Los ids se comparan como strings: `edit(\"2\")` invalidó la entrada cuyo id era el número 2.",
  },
  {
    id: "rtkq-modelo-etiquetas",
    kind: "predecir",
    concepts: ["state.rtk-query"],
    difficulty: "trampa",
    prompt:
      "Un modelo simplificado de la regla de etiquetas de RTK Query (el tipo debe coincidir; si la etiqueta invalidante trae id, debe coincidir como string; sin id, vale cualquier id). ¿Qué imprime?",
    code: code("js", `
function coincide(invalidante, proporcionada) {
  const t = typeof invalidante === "string" ? { type: invalidante } : invalidante;
  const p = typeof proporcionada === "string" ? { type: proporcionada } : proporcionada;
  if (t.type !== p.type) return false;
  if (t.id === undefined) return true;
  return String(t.id) === String(p.id);
}

const cache = {
  "getPost(1)": [{ type: "Post", id: 1 }],
  "getPost(2)": [{ type: "Post", id: 2 }],
  "getUser(1)": [{ type: "User", id: 1 }],
  getPosts: ["Post"],
};

function invalidadas(tag) {
  const claves = Object.keys(cache).filter((k) => cache[k].some((p) => coincide(tag, p)));
  return claves.join(",") || "(ninguna)";
}

console.log(invalidadas({ type: "Post", id: "1" }));
console.log(invalidadas("Post"));
console.log(invalidadas({ type: "User" }));
console.log(invalidadas({ type: "Post", id: 3 }));
`),
    options: opts(
      "getPost(1),getPosts\ngetPost(1),getPost(2),getPosts\ngetUser(1)\n(ninguna)",
      "getPost(1)\ngetPost(1),getPost(2)\ngetUser(1)\n(ninguna)",
      "(ninguna)\ngetPost(1),getPost(2),getPosts\ngetUser(1)\ngetPost(1)",
      "getPost(1)\ngetPost(1),getPost(2),getPosts\ngetUser(1)\n(ninguna)",
    ),
    correct: "d",
    explanation:
      "`{ type: \"Post\", id: \"1\" }` coincide con `{ type: \"Post\", id: 1 }` (los ids se comparan como strings) pero no con la etiqueta `\"Post\"` sin id que proporciona `getPosts`. La etiqueta `\"Post\"` sola invalida todas las del tipo, con o sin id; `{ type: \"User\" }` invalida las de `User`; y el id 3 no existe. Es un modelo de la regla documentada, comprobado además con RTK Query real en las otras preguntas.",
  },
];
