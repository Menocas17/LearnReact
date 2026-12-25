import type { ExerciseDef } from "@/content/types";

const miniStore: ExerciseDef = {
  id: "rtk-mini-store",
  title: "Un store de Redux en 25 líneas",
  language: "ts",
  concepts: ["state.redux-toolkit"],
  instructions:
    "Implementa `crearStore(reducer)`, una versión mínima del store de Redux (simplificación didáctica, no Redux real). Debe devolver `{ getState, dispatch, subscribe }`. (1) Al crearse, el estado inicial es `reducer(undefined, { type: \"@@INIT\" })`. (2) `dispatch(action)` lanza un `Error` si `action` no es un objeto o su `type` no es un string; si es válida, calcula `state = reducer(state, action)`, avisa a TODOS los listeners (aunque el estado no haya cambiado) y devuelve la propia acción. (3) `subscribe(listener)` registra un listener y devuelve una función que lo da de baja (llamarla dos veces no rompe nada). Los listeners leen el estado nuevo con `getState()`.",
  starter: {
    "/store.ts": `export type Action = { type: string; [extra: string]: unknown };
export type Reducer<S> = (state: S | undefined, action: Action) => S;

export function crearStore<S>(reducer: Reducer<S>) {
  // TODO: estado inicial, dispatch, subscribe
  return {
    getState: () => undefined as S,
    dispatch: (action: Action) => action,
    subscribe: (_listener: () => void) => () => {},
  };
}
`,
  },
  tests: {
    "/store.test.ts": `import { crearStore } from "./store";

type Estado = { n: number; otro: string };
function reducer(state: Estado = { n: 0, otro: "x" }, action: any): Estado {
  if (action.type === "sumar") return { ...state, n: state.n + (action.by ?? 1) };
  return state;
}

describe("crearStore", () => {
  test("el estado inicial sale de llamar al reducer con undefined", () => {
    const store = crearStore(reducer);
    expect(store.getState()).toEqual({ n: 0, otro: "x" });
  });

  test("dispatch aplica el reducer y devuelve la acción", () => {
    const store = crearStore(reducer);
    const accion = { type: "sumar", by: 5 };
    expect(store.dispatch(accion)).toBe(accion);
    expect(store.getState().n).toBe(5);
  });

  test("una acción desconocida conserva la misma referencia de estado", () => {
    const store = crearStore(reducer);
    const antes = store.getState();
    store.dispatch({ type: "nada" });
    expect(store.getState()).toBe(antes);
  });

  test("los listeners se avisan tras CADA dispatch, aunque el estado no cambie", () => {
    const store = crearStore(reducer);
    const vistos: number[] = [];
    store.subscribe(() => vistos.push(store.getState().n));
    store.dispatch({ type: "sumar" });
    store.dispatch({ type: "nada" });
    store.dispatch({ type: "sumar", by: 2 });
    expect(vistos).toEqual([1, 1, 3]);
  });

  test("subscribe devuelve una baja idempotente", () => {
    const store = crearStore(reducer);
    let avisos = 0;
    let otros = 0;
    const baja = store.subscribe(() => avisos++);
    const otra = store.subscribe(() => otros++);
    store.dispatch({ type: "sumar" });
    baja();
    baja();
    store.dispatch({ type: "sumar" });
    expect(avisos).toBe(1);
    expect(otros).toBe(2);
    otra();
    store.dispatch({ type: "sumar" });
    expect(otros).toBe(2);
  });

  test("rechaza acciones que no son objetos con type string", () => {
    const store = crearStore(reducer);
    expect(() => store.dispatch(undefined as any)).toThrow();
    expect(() => store.dispatch("sumar" as any)).toThrow();
    expect(() => store.dispatch({} as any)).toThrow();
    expect(() => store.dispatch({ type: 3 } as any)).toThrow();
    expect(store.getState().n).toBe(0);
  });
});
`,
  },
  solution: {
    "/store.ts": `export type Action = { type: string; [extra: string]: unknown };
export type Reducer<S> = (state: S | undefined, action: Action) => S;

export function crearStore<S>(reducer: Reducer<S>) {
  let state = reducer(undefined, { type: "@@INIT" });
  let listeners: Array<() => void> = [];

  return {
    getState: () => state,
    dispatch(action: Action) {
      if (typeof action !== "object" || action === null || typeof action.type !== "string") {
        throw new Error("Las acciones deben ser objetos con un type string");
      }
      state = reducer(state, action);
      for (const listener of [...listeners]) listener();
      return action;
    },
    subscribe(listener: () => void) {
      listeners.push(listener);
      return () => {
        listeners = listeners.filter((l) => l !== listener);
      };
    },
  };
}
`,
  },
  hints: [
    "El estado vive en una variable dentro de la función: una clausura.",
    "Valida la acción ANTES de llamar al reducer, para que el estado no cambie si lanza.",
    "Baja del listener: filtra el array, así llamarla dos veces no hace nada raro.",
  ],
};

const miniSlice: ExerciseDef = {
  id: "rtk-mini-slice",
  title: "Un createSlice con reducers \"mutables\"",
  language: "ts",
  concepts: ["state.redux-toolkit"],
  instructions:
    "Implementa `crearSlice({ name, initialState, reducers })`, una simplificación de `createSlice`. Devuelve `{ name, actions, reducer, getInitialState }`. Para cada clave `k` de `reducers`, `actions[k](payload)` devuelve `{ type: name + \"/\" + k, payload }`. `reducer(state = initialState, action)`: si ninguna clave tiene ese `type`, devuelve el MISMO `state`. Si la hay, copia el estado con `structuredClone`, ejecuta el reducer \"mutable\" con `(borrador, action)` y: si devuelve algo distinto de `undefined`, ese es el nuevo estado; si no, devuelve el borrador cuando su contenido cambió (compáralo con `JSON.stringify`) y el estado original cuando no cambió. Nunca debe modificar el estado recibido. Simplificación: Immer real usa proxies y conserva la referencia de las ramas intactas; aquí el borrador es una copia profunda.",
  starter: {
    "/slice.ts": `export function crearSlice<S>(config: {
  name: string;
  initialState: S;
  reducers: Record<string, (state: S, action: { type: string; payload?: any }) => S | void>;
}) {
  const actions: Record<string, (payload?: any) => { type: string; payload?: any }> = {};
  // TODO: crea los action creators y el reducer
  return {
    name: config.name,
    actions,
    reducer: (state: S = config.initialState, _action: { type: string; payload?: any }) => state,
    getInitialState: () => config.initialState,
  };
}
`,
  },
  tests: {
    "/slice.test.ts": `import { crearSlice } from "./slice";

function crearTodos() {
  return crearSlice({
    name: "todos",
    initialState: { items: [{ id: 1, done: false }], filtro: "todos" },
    reducers: {
      toggle(state, action) {
        const t = state.items.find((t) => t.id === action.payload)!;
        t.done = !t.done;
      },
      setFiltro(state, action) {
        state.filtro = action.payload;
      },
      anadir(state, action) {
        state.items.push({ id: action.payload, done: false });
      },
      reset: () => ({ items: [], filtro: "todos" }),
      nada() {},
    },
  });
}

describe("crearSlice", () => {
  test("los action creators llevan el nombre del slice y el payload", () => {
    const slice = crearTodos();
    expect(slice.actions.toggle(1)).toEqual({ type: "todos/toggle", payload: 1 });
    expect(slice.actions.reset().type).toBe("todos/reset");
    expect(Object.keys(slice.actions).sort()).toEqual(["anadir", "nada", "reset", "setFiltro", "toggle"]);
  });

  test("getInitialState y estado por defecto", () => {
    const slice = crearTodos();
    expect(slice.getInitialState().filtro).toBe("todos");
    expect(slice.reducer(undefined, { type: "@@init" })).toBe(slice.getInitialState());
  });

  test("las \\"mutaciones\\" producen un estado nuevo y no tocan el original", () => {
    const slice = crearTodos();
    const s0 = slice.getInitialState();
    const s1 = slice.reducer(s0, slice.actions.toggle(1));
    expect(s1.items[0].done).toBe(true);
    expect(s0.items[0].done).toBe(false);
    expect(s1).not.toBe(s0);
    expect(s1.items).not.toBe(s0.items);
  });

  test("push dentro del borrador también es inmutable hacia fuera", () => {
    const slice = crearTodos();
    const s0 = slice.getInitialState();
    const s1 = slice.reducer(s0, slice.actions.anadir(7));
    expect(s1.items.map((i) => i.id)).toEqual([1, 7]);
    expect(s0.items).toHaveLength(1);
  });

  test("una acción desconocida devuelve la misma referencia", () => {
    const slice = crearTodos();
    const s0 = slice.getInitialState();
    expect(slice.reducer(s0, { type: "otro/toggle", payload: 1 })).toBe(s0);
  });

  test("un reducer que no cambia nada devuelve la misma referencia", () => {
    const slice = crearTodos();
    const s0 = slice.getInitialState();
    expect(slice.reducer(s0, slice.actions.nada())).toBe(s0);
    expect(slice.reducer(s0, slice.actions.setFiltro("todos"))).toBe(s0);
  });

  test("si el reducer devuelve un valor, reemplaza el estado", () => {
    const slice = crearTodos();
    const s1 = slice.reducer(slice.getInitialState(), slice.actions.reset());
    expect(s1).toEqual({ items: [], filtro: "todos" });
  });

  test("el estado inicial no se corrompe tras varias acciones", () => {
    const slice = crearTodos();
    let s = slice.getInitialState();
    s = slice.reducer(s, slice.actions.toggle(1));
    s = slice.reducer(s, slice.actions.setFiltro("hechas"));
    expect(slice.getInitialState()).toEqual({ items: [{ id: 1, done: false }], filtro: "todos" });
    expect(s.filtro).toBe("hechas");
  });
});
`,
  },
  solution: {
    "/slice.ts": `export function crearSlice<S>(config: {
  name: string;
  initialState: S;
  reducers: Record<string, (state: S, action: { type: string; payload?: any }) => S | void>;
}) {
  const actions: Record<string, (payload?: any) => { type: string; payload?: any }> = {};
  const handlers: Record<string, (state: S, action: { type: string; payload?: any }) => S | void> = {};

  for (const key of Object.keys(config.reducers)) {
    const type = config.name + "/" + key;
    actions[key] = (payload?: any) => ({ type, payload });
    handlers[type] = config.reducers[key];
  }

  function reducer(state: S = config.initialState, action: { type: string; payload?: any }): S {
    const handler = Object.hasOwn(handlers, action.type) ? handlers[action.type] : undefined;
    if (!handler) return state;
    const borrador = structuredClone(state);
    const resultado = handler(borrador, action);
    if (resultado !== undefined) return resultado as S;
    return JSON.stringify(borrador) === JSON.stringify(state) ? state : borrador;
  }

  return { name: config.name, actions, reducer, getInitialState: () => config.initialState };
}
`,
  },
  hints: [
    "Construye dos tablas a la vez: el action creator de cada clave y el handler indexado por el type completo.",
    "structuredClone te da el borrador; el reducer \"mutable\" trabaja sobre él.",
    "Comparar JSON.stringify(borrador) con JSON.stringify(state) detecta el caso sin cambios.",
  ],
};

const rootState: ExerciseDef = {
  id: "rtk-root-state-tipos",
  title: "RootState derivado de los reducers",
  language: "ts",
  concepts: ["state.redux-toolkit"],
  instructions:
    "En `/store.ts` ya están dos reducers y el objeto `reducers`. Escribe el tipo `RootState` para que se DERIVE de `reducers` (como hace `ReturnType<typeof store.getState>` en Redux Toolkit): un objeto con una propiedad por clave de `reducers`, cuyo tipo sea lo que devuelve su reducer. Sin repetir a mano `Todo[]` ni los literales, y sin `any`. Con tu tipo, `{ todos: [], filtro: \"hechas\" }` debe compilar, `filtro: \"otro\"` debe dar TS2322 y omitir una clave debe dar error de propiedad ausente.",
  starter: {
    "/store.ts": `export type Todo = { id: number; texto: string; hecho: boolean };
type Filtro = "todos" | "hechas";

export function todosReducer(state: Todo[] = [], _action: { type: string }): Todo[] {
  return state;
}
export function filtroReducer(state: Filtro = "todos", _action: { type: string }): Filtro {
  return state;
}

export const reducers = { todos: todosReducer, filtro: filtroReducer };

// TODO: deriva RootState de \`reducers\`
export type RootState = unknown;
`,
  },
  tests: {
    "/store.test.ts": `const USO_OK = \`import type { RootState } from "./store";
export const ok: RootState = { todos: [{ id: 1, texto: "a", hecho: false }], filtro: "hechas" };
export const filtro: "todos" | "hechas" = ok.filtro;
export const primero: number = ok.todos[0].id;
\`;

describe("RootState", () => {
  test("el código del alumno compila y los usos correctos también", async () => {
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": USO_OK });
  });

  test("un valor de filtro no válido da TS2322", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/uso.ts": \`import type { RootState } from "./store";
export const mal: RootState = { todos: [], filtro: "otro" };\`,
      },
      2322,
    );
  });

  test("un tipo equivocado en todos da TS2322", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/uso.ts": \`import type { RootState } from "./store";
export const mal: RootState = { todos: 1, filtro: "todos" };\`,
      },
      2322,
    );
  });

  test("falta una clave: propiedad ausente (TS2741)", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/uso.ts": \`import type { RootState } from "./store";
export const falta: RootState = { todos: [] };\`,
      },
      2741,
    );
  });

  test("no se puede asignar un número a state.filtro", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/uso.ts": \`import type { RootState } from "./store";
declare const s: RootState;
export const n: number = s.filtro;\`,
      },
      2322,
    );
  });

  test("se deriva de reducers (typeof reducers) y no usa any", () => {
    const src = studentFiles()["/store.ts"];
    expect(src).toMatch(/typeof reducers/);
    expect(src).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/store.ts": `export type Todo = { id: number; texto: string; hecho: boolean };
type Filtro = "todos" | "hechas";

export function todosReducer(state: Todo[] = [], _action: { type: string }): Todo[] {
  return state;
}
export function filtroReducer(state: Filtro = "todos", _action: { type: string }): Filtro {
  return state;
}

export const reducers = { todos: todosReducer, filtro: filtroReducer };

export type RootState = { [K in keyof typeof reducers]: ReturnType<(typeof reducers)[K]> };
`,
  },
  hints: [
    "Un tipo mapeado recorre las claves: `{ [K in keyof X]: ... }`.",
    "Para cada reducer, `ReturnType<...>` te da el tipo de su estado; accede al reducer con `(typeof reducers)[K]`.",
  ],
};

const cacheEtiquetas: ExerciseDef = {
  id: "rtkq-cache-etiquetas",
  title: "Una caché con etiquetas e invalidación",
  language: "ts",
  concepts: ["state.rtk-query"],
  instructions:
    "Implementa `crearCache()`, un modelo simplificado de la caché de RTK Query (no es la librería real). Devuelve `{ consulta, suscribir, invalidar, tiene, datos, suscriptores }`. `consulta(clave, fetcher, tags = [])` es asíncrona: si ya existe una entrada con esa clave (cargada o en vuelo) devuelve sus datos SIN llamar al fetcher; si no, la crea, llama al fetcher una vez y guarda sus `tags`. Si el fetcher rechaza, la entrada se elimina y el error se propaga. `suscribir(clave)` suma una suscripción y devuelve la función que la quita. `invalidar(tags)` (asíncrona) mira cada entrada: si alguna de sus etiquetas coincide con alguna de las invalidantes, y tiene suscriptores, la vuelve a pedir con su fetcher y guarda los datos nuevos; si no tiene suscriptores, la elimina. Devuelve las claves repetidas, ordenadas. Una etiqueta es `string` (solo tipo) o `{ type, id? }`. Regla: el tipo debe coincidir; si la etiqueta invalidante lleva `id`, debe coincidir con el de la proporcionada comparando como strings; si no lleva `id`, vale cualquier id (con o sin él).",
  starter: {
    "/cache.ts": `export type Tag = string | { type: string; id?: string | number };

export function crearCache() {
  return {
    async consulta<T>(_clave: string, fetcher: () => Promise<T>, _tags: Tag[] = []): Promise<T> {
      return fetcher();
    },
    suscribir(_clave: string): () => void {
      return () => {};
    },
    async invalidar(_tags: Tag[]): Promise<string[]> {
      return [];
    },
    tiene: (_clave: string) => false,
    datos: (_clave: string): unknown => undefined,
    suscriptores: (_clave: string) => 0,
  };
}
`,
  },
  tests: {
    "/cache.test.ts": `import { crearCache } from "./cache";

function contador(valor: () => unknown) {
  let llamadas = 0;
  return {
    fetcher: async () => {
      llamadas++;
      await Promise.resolve();
      return valor();
    },
    get llamadas() {
      return llamadas;
    },
  };
}

describe("crearCache", () => {
  test("la misma clave se deduplica, incluso si la primera petición sigue en vuelo", async () => {
    const cache = crearCache();
    const f = contador(() => [1, 2]);
    const [a, b] = await Promise.all([cache.consulta("posts", f.fetcher), cache.consulta("posts", f.fetcher)]);
    expect(f.llamadas).toBe(1);
    expect(a).toEqual([1, 2]);
    expect(b).toEqual([1, 2]);
    await cache.consulta("posts", f.fetcher);
    expect(f.llamadas).toBe(1);
    expect(cache.tiene("posts")).toBe(true);
    expect(cache.datos("posts")).toEqual([1, 2]);
  });

  test("claves distintas son entradas distintas", async () => {
    const cache = crearCache();
    const f = contador(() => 0);
    await cache.consulta("post/1", f.fetcher);
    await cache.consulta("post/2", f.fetcher);
    expect(f.llamadas).toBe(2);
  });

  test("las suscripciones se cuentan y la baja es idempotente", async () => {
    const cache = crearCache();
    await cache.consulta("posts", async () => 1);
    const a = cache.suscribir("posts");
    const b = cache.suscribir("posts");
    expect(cache.suscriptores("posts")).toBe(2);
    a();
    a();
    expect(cache.suscriptores("posts")).toBe(1);
    b();
    expect(cache.suscriptores("posts")).toBe(0);
  });

  test("invalidar vuelve a pedir lo que tiene suscriptores", async () => {
    const cache = crearCache();
    let version = 1;
    const f = contador(() => version);
    await cache.consulta("posts", f.fetcher, ["Post"]);
    cache.suscribir("posts");
    version = 2;
    expect(await cache.invalidar(["Post"])).toEqual(["posts"]);
    expect(f.llamadas).toBe(2);
    expect(cache.datos("posts")).toBe(2);
  });

  test("invalidar elimina lo que nadie usa, sin pedirlo", async () => {
    const cache = crearCache();
    const f = contador(() => 1);
    await cache.consulta("posts", f.fetcher, ["Post"]);
    expect(await cache.invalidar(["Post"])).toEqual([]);
    expect(f.llamadas).toBe(1);
    expect(cache.tiene("posts")).toBe(false);
  });

  test("una etiqueta con id solo invalida ese id (ids comparados como string)", async () => {
    const cache = crearCache();
    const f1 = contador(() => "uno");
    const f2 = contador(() => "dos");
    await cache.consulta("post/1", f1.fetcher, [{ type: "Post", id: 1 }]);
    await cache.consulta("post/2", f2.fetcher, [{ type: "Post", id: 2 }]);
    cache.suscribir("post/1");
    cache.suscribir("post/2");
    expect(await cache.invalidar([{ type: "Post", id: "2" }])).toEqual(["post/2"]);
    expect(f1.llamadas).toBe(1);
    expect(f2.llamadas).toBe(2);
  });

  test("una etiqueta solo con tipo invalida todas las de ese tipo y no las de otro", async () => {
    const cache = crearCache();
    const fa = contador(() => 1);
    const fb = contador(() => 2);
    const fc = contador(() => 3);
    await cache.consulta("lista", fa.fetcher, ["Post"]);
    await cache.consulta("post/1", fb.fetcher, [{ type: "Post", id: 1 }]);
    await cache.consulta("user/1", fc.fetcher, [{ type: "User", id: 1 }]);
    for (const k of ["lista", "post/1", "user/1"]) cache.suscribir(k);
    expect(await cache.invalidar(["Post"])).toEqual(["lista", "post/1"]);
    expect(fc.llamadas).toBe(1);
  });

  test("una etiqueta con id no invalida la proporcionada solo con tipo", async () => {
    const cache = crearCache();
    const f = contador(() => 1);
    await cache.consulta("lista", f.fetcher, ["Post"]);
    cache.suscribir("lista");
    expect(await cache.invalidar([{ type: "Post", id: 1 }])).toEqual([]);
    expect(f.llamadas).toBe(1);
  });

  test("si el fetcher falla, la entrada no queda en caché y se puede reintentar", async () => {
    const cache = crearCache();
    let intento = 0;
    const fetcher = async () => {
      intento++;
      if (intento === 1) throw new Error("red");
      return "ok";
    };
    await expect(cache.consulta("x", fetcher)).rejects.toThrow("red");
    expect(cache.tiene("x")).toBe(false);
    expect(await cache.consulta("x", fetcher)).toBe("ok");
  });
});
`,
  },
  solution: {
    "/cache.ts": `export type Tag = string | { type: string; id?: string | number };

type Entrada = {
  promesa: Promise<unknown>;
  fetcher: () => Promise<unknown>;
  tags: { type: string; id?: string | number }[];
  datos: unknown;
  suscriptores: number;
};

const normalizar = (tag: Tag) => (typeof tag === "string" ? { type: tag } : tag);

function coincide(invalidante: Tag, proporcionada: Tag): boolean {
  const i = normalizar(invalidante);
  const p = normalizar(proporcionada);
  if (i.type !== p.type) return false;
  if (i.id === undefined) return true;
  return p.id !== undefined && String(i.id) === String(p.id);
}

export function crearCache() {
  const entradas = new Map<string, Entrada>();

  function pedir(clave: string, entrada: Entrada) {
    entrada.promesa = entrada.fetcher().then(
      (datos) => {
        entrada.datos = datos;
        return datos;
      },
      (error) => {
        if (entradas.get(clave) === entrada) entradas.delete(clave);
        throw error;
      },
    );
    return entrada.promesa;
  }

  return {
    async consulta<T>(clave: string, fetcher: () => Promise<T>, tags: Tag[] = []): Promise<T> {
      const existente = entradas.get(clave);
      if (existente) return existente.promesa as Promise<T>;
      const entrada: Entrada = {
        promesa: Promise.resolve(),
        fetcher,
        tags: tags.map(normalizar),
        datos: undefined,
        suscriptores: 0,
      };
      entradas.set(clave, entrada);
      return pedir(clave, entrada) as Promise<T>;
    },
    suscribir(clave: string): () => void {
      const entrada = entradas.get(clave);
      if (entrada) entrada.suscriptores++;
      let activa = true;
      return () => {
        if (!activa) return;
        activa = false;
        if (entrada) entrada.suscriptores--;
      };
    },
    async invalidar(tags: Tag[]): Promise<string[]> {
      const repetidas: string[] = [];
      const trabajos: Promise<unknown>[] = [];
      for (const [clave, entrada] of [...entradas]) {
        if (!entrada.tags.some((p) => tags.some((i) => coincide(i, p)))) continue;
        if (entrada.suscriptores > 0) {
          repetidas.push(clave);
          trabajos.push(pedir(clave, entrada));
        } else {
          entradas.delete(clave);
        }
      }
      await Promise.all(trabajos);
      return repetidas.sort();
    },
    tiene: (clave: string) => entradas.has(clave),
    datos: (clave: string): unknown => entradas.get(clave)?.datos,
    suscriptores: (clave: string) => entradas.get(clave)?.suscriptores ?? 0,
  };
}
`,
  },
  hints: [
    "Guarda en cada entrada la promesa, el fetcher, las etiquetas normalizadas, los datos y el contador de suscriptores.",
    "Normaliza cada etiqueta a { type, id? } antes de compararlas; String() en los ids.",
    "Al invalidar, recorre una copia de las entradas: vas a borrar mientras iteras.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniStore, miniSlice, rootState, cacheEtiquetas];
