import type { ExerciseDef } from "@/content/types";

/** Mini caché compartida por el ejercicio de updates optimistas (simplificación de QueryClient). */
const cacheTs = `// Mini caché del ejercicio: una simplificación de lo que hace QueryClient. No la edites.
export type Cache = {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T): void;
  /** Lanza una carga; al terminar guarda su resultado, salvo que se haya cancelado antes. */
  fetch<T>(key: string, fn: () => Promise<T>): Promise<void>;
  /** Cancela las cargas en vuelo de esa clave: cuando terminen, su resultado se descarta. */
  cancel(key: string): void;
};

export function createCache(initial: Record<string, unknown> = {}): Cache {
  const data = new Map<string, unknown>(Object.entries(initial));
  const epoch = new Map<string, number>();
  return {
    get: <T>(key: string) => data.get(key) as T | undefined,
    set: <T>(key: string, value: T) => {
      data.set(key, value);
    },
    async fetch<T>(key: string, fn: () => Promise<T>) {
      const started = epoch.get(key) ?? 0;
      const value = await fn();
      if ((epoch.get(key) ?? 0) === started) data.set(key, value);
    },
    cancel: (key: string) => {
      epoch.set(key, (epoch.get(key) ?? 0) + 1);
    },
  };
}
`;

const optimista: ExerciseDef = {
  id: "mutacion-optimista-con-rollback",
  title: "Mutación optimista con rollback",
  language: "ts",
  concepts: ["query.optimistic"],
  instructions: `Sigues con el ticket de DevBoard: marcar una tarea como hecha tarda en reflejarse. Implementa \`mutateOptimista\` sobre una mini caché (\`/cache.ts\`, una **simplificación** de QueryClient: no es TanStack Query, solo modela su patrón).

Pasos, en este orden:

1. \`cache.cancel(key)\`: descarta las cargas en vuelo de esa clave para que no pisen el valor optimista.
2. Guarda una copia del valor **actual** (\`previo\`) ANTES de tocar nada. Si no hay valor en la caché, salta los pasos de update y rollback.
3. Escribe \`update(previo)\` en la caché: es lo que ve el usuario mientras espera.
4. Espera \`request()\`. Si **falla**, restaura \`previo\` en la caché y **relanza el error**.
5. Pase lo que pase (éxito o fallo), al terminar pide la verdad al servidor con \`cache.fetch(key, refetch)\` y espéralo.

\`update\` debe tratar el valor como inmutable (no lo modifiques).`,
  starter: {
    "/cache.ts": cacheTs,
    "/optimista.ts": `import type { Cache } from "./cache";

export type OptimistaOpts<T> = {
  cache: Cache;
  key: string;
  /** Función pura: devuelve el valor tal como quedaría si el servidor aceptase el cambio. */
  update: (previo: T) => T;
  /** La petición real al servidor. */
  request: () => Promise<void>;
  /** Vuelve a pedir el valor verdadero. */
  refetch: () => Promise<T>;
};

export async function mutateOptimista<T>({ cache, key, update, request, refetch }: OptimistaOpts<T>): Promise<void> {
  // TODO: ahora el usuario no ve nada hasta que responde el servidor.
  await request();
  await cache.fetch(key, refetch);
}
`,
  },
  tests: {
    "/optimista.test.ts": `import { createCache } from "./cache";
import { mutateOptimista } from "./optimista";

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

type Todo = { id: number; done: boolean };
const inicial: Todo[] = [
  { id: 1, done: false },
  { id: 2, done: false },
];
const marcar = (id: number) => (todos: Todo[]) => todos.map((t) => (t.id === id ? { ...t, done: true } : t));

test("muestra el valor optimista antes de que responda el servidor", async () => {
  const cache = createCache({ todos: inicial });
  const req = deferred();
  const p = mutateOptimista<Todo[]>({ cache, key: "todos", update: marcar(1), request: () => req.promise, refetch: async () => marcar(1)(inicial) });
  await flush();
  expect(cache.get<Todo[]>("todos")).toEqual([{ id: 1, done: true }, { id: 2, done: false }]);
  req.resolve();
  await p;
});

test("éxito: acaba con lo que devuelve el refetch (la verdad del servidor)", async () => {
  const cache = createCache({ todos: inicial });
  const servidor: Todo[] = [{ id: 1, done: true }, { id: 2, done: false }, { id: 3, done: false }];
  await mutateOptimista<Todo[]>({ cache, key: "todos", update: marcar(1), request: async () => {}, refetch: async () => servidor });
  expect(cache.get<Todo[]>("todos")).toEqual(servidor);
});

test("fallo: restaura la copia previa, relanza el error y aun así vuelve a pedir", async () => {
  const cache = createCache({ todos: inicial });
  const req = deferred();
  const gate = deferred<Todo[]>();
  let refetches = 0;
  const p = mutateOptimista<Todo[]>({
    cache,
    key: "todos",
    update: marcar(1),
    request: () => req.promise,
    refetch: () => {
      refetches++;
      return gate.promise;
    },
  });
  const resultado = p.then(
    () => "ok",
    (e: Error) => e.message,
  );
  await flush();
  expect(cache.get<Todo[]>("todos")![0].done).toBe(true);
  req.reject(new Error("500"));
  await flush();
  expect(cache.get<Todo[]>("todos")).toEqual(inicial);
  expect(refetches).toBe(1);
  gate.resolve(inicial);
  expect(await resultado).toBe("500");
  expect(inicial[0].done).toBe(false);
});

test("una carga lanzada antes no pisa el valor optimista cuando llega tarde", async () => {
  const cache = createCache({ todos: inicial });
  const viejo = deferred<Todo[]>();
  const enVuelo = cache.fetch("todos", () => viejo.promise);
  const req = deferred();
  const p = mutateOptimista<Todo[]>({ cache, key: "todos", update: marcar(1), request: () => req.promise, refetch: async () => marcar(1)(inicial) });
  await flush();
  viejo.resolve(inicial);
  await enVuelo;
  await flush();
  expect(cache.get<Todo[]>("todos")![0].done).toBe(true);
  req.resolve();
  await p;
});

test("sin valor en caché no inventa nada, pero hace la petición y el refetch", async () => {
  const cache = createCache();
  const llamadas: string[] = [];
  await mutateOptimista<Todo[]>({
    cache,
    key: "todos",
    update: marcar(1),
    request: async () => {
      llamadas.push("request");
    },
    refetch: async () => {
      llamadas.push("refetch");
      return inicial;
    },
  });
  expect(llamadas).toEqual(["request", "refetch"]);
  expect(cache.get<Todo[]>("todos")).toEqual(inicial);
});
`,
  },
  solution: {
    "/cache.ts": cacheTs,
    "/optimista.ts": `import type { Cache } from "./cache";

export type OptimistaOpts<T> = {
  cache: Cache;
  key: string;
  update: (previo: T) => T;
  request: () => Promise<void>;
  refetch: () => Promise<T>;
};

export async function mutateOptimista<T>({ cache, key, update, request, refetch }: OptimistaOpts<T>): Promise<void> {
  cache.cancel(key);
  const previo = cache.get<T>(key);
  if (previo !== undefined) cache.set(key, update(previo));
  try {
    await request();
  } catch (error) {
    if (previo !== undefined) cache.set(key, previo);
    throw error;
  } finally {
    await cache.fetch(key, refetch);
  }
}
`,
  },
  hints: [
    "El orden importa: cancelar → copiar el valor actual → aplicar update → pedir al servidor.",
    "Si copias el valor DESPUÉS de aplicar update, el rollback restaurará el valor optimista.",
    "try { await request() } catch (e) { restaurar; throw e } finally { await cache.fetch(key, refetch) }",
  ],
};

const tiposMutacion: ExerciseDef = {
  id: "tipos-de-los-callbacks-de-mutacion",
  title: "Tipos de onMutate y onError",
  language: "ts",
  concepts: ["query.optimistic"],
  instructions: `En una mutación optimista, lo que devuelve \`onMutate\` (la copia previa) llega a \`onError\` y \`onSettled\`. Escribe los tipos de \`MutationOptions\` para que \`defineMutation\` los **infiera** sin anotaciones extra. (Es un modelo propio, **simplificado**, de los tipos de TanStack Query.)

- \`mutationFn: (vars: TVars) => Promise<TData>\`.
- \`onMutate\` recibe \`vars\` y puede ser síncrono o asíncrono: devuelve \`TContext\` o \`Promise<TContext>\`.
- \`onError(error, vars, context)\`: \`error\` es \`Error\` y \`context\` es \`TContext | undefined\` (si \`onMutate\` falló, no hay contexto).
- \`onSettled(data, error, vars, context)\`: \`data\` es \`TData | undefined\`, \`error\` es \`Error | null\` y \`context\` como en \`onError\`.

No uses \`any\`. El compilador debe aceptar el uso correcto y rechazar \`ctx.prev\` sin comprobar que \`ctx\` existe.`,
  starter: {
    "/mutacion.ts": `export type MutationOptions<TData, TVars, TContext> = {
  mutationFn: (vars: TVars) => Promise<TData>;
  onMutate?: (vars: TVars) => TContext;
  onError?: (error: Error, vars: TVars, context: TContext) => void;
  onSettled?: (data: TData, error: Error, vars: TVars, context: TContext) => void;
};

export function defineMutation<TData, TVars, TContext = undefined>(
  options: MutationOptions<TData, TVars, TContext>,
): MutationOptions<TData, TVars, TContext> {
  return options;
}
`,
  },
  tests: {
    "/mutacion.test.ts": `test("el uso correcto compila con tipos inferidos", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": \`
import { defineMutation } from "./mutacion";

export const marcar = defineMutation({
  mutationFn: async (id: number) => ({ id, ok: true }),
  onMutate: async (id) => ({ prev: [id] as number[] }),
  onError: (error, id, ctx) => {
    const m: string = error.message;
    const n: number = id;
    const previo: number[] | undefined = ctx?.prev;
    void [m, n, previo];
  },
  onSettled: (data, error, id, ctx) => {
    const ok: boolean | undefined = data?.ok;
    const e: Error | null = error;
    void [ok, e, id, ctx?.prev];
  },
});

export const sincrona = defineMutation({
  mutationFn: async (id: number) => id,
  onMutate: (id) => ({ prev: id }),
  onError: (_e, _id, ctx) => {
    void ctx?.prev;
  },
});
\`,
  });
});

test("ctx es posiblemente undefined en onError: ctx.prev sin comprobar da TS18048", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`
import { defineMutation } from "./mutacion";
defineMutation({
  mutationFn: async (id: number) => id,
  onMutate: async (id) => ({ prev: [id] }),
  onError: (_e, _id, ctx) => ctx.prev,
});
\`,
    },
    18048,
  );
});

test("data es posiblemente undefined en onSettled: data.ok sin comprobar da TS18048", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`
import { defineMutation } from "./mutacion";
defineMutation({
  mutationFn: async (id: number) => ({ ok: id > 0 }),
  onSettled: (data) => data.ok,
});
\`,
    },
    18048,
  );
});

test("vars se infiere de mutationFn y no admite otro tipo", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`
import { defineMutation } from "./mutacion";
defineMutation({
  mutationFn: async (id: number) => id,
  onMutate: async (id) => {
    const s: string = id;
    return s;
  },
});
\`,
    },
    2322,
  );
});

test("el contexto de onMutate asíncrono es el objeto, no la promesa", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`
import { defineMutation } from "./mutacion";
defineMutation({
  mutationFn: async (id: number) => id,
  onMutate: async (id) => ({ prev: id }),
  onError: (_e, _id, ctx) => {
    const equivocado: string | undefined = ctx?.prev;
    return equivocado;
  },
});
\`,
    },
    2322,
  );
});

test("sin any (ni explícito ni implícito)", async () => {
  const fuente = studentFiles()["/mutacion.ts"];
  expect(fuente).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles(), { noImplicitAny: true });
});
`,
  },
  solution: {
    "/mutacion.ts": `export type MutationOptions<TData, TVars, TContext> = {
  mutationFn: (vars: TVars) => Promise<TData>;
  onMutate?: (vars: TVars) => Promise<TContext> | TContext;
  onError?: (error: Error, vars: TVars, context: TContext | undefined) => void;
  onSettled?: (data: TData | undefined, error: Error | null, vars: TVars, context: TContext | undefined) => void;
};

export function defineMutation<TData, TVars, TContext = undefined>(
  options: MutationOptions<TData, TVars, TContext>,
): MutationOptions<TData, TVars, TContext> {
  return options;
}
`,
  },
  hints: [
    "onMutate puede devolver TContext o Promise<TContext>: escribe la unión.",
    "En onError y onSettled el contexto es TContext | undefined, y el error de onSettled es Error | null.",
    "TypeScript infiere TContext desde lo que devuelve onMutate; no hace falta un parámetro de tipo extra.",
  ],
};

const infinite: ExerciseDef = {
  id: "mini-infinite-query-paginas",
  title: "Mini infinite query: páginas y cursores",
  language: "ts",
  concepts: ["query.paginacion-infinita"],
  instructions: `En la pantalla de actividad de DevBoard, "Cargar más" nunca se desactiva. Modela una **mini** \`useInfiniteQuery\` (una **simplificación** propia, sin React ni caché real) con \`createInfinite(options)\`:

- \`data()\`: \`undefined\` hasta la primera carga; después \`{ pages, pageParams }\`.
- \`fetchNextPage()\`: si aún no hay datos, pide la página con \`initialPageParam\`; si hay, calcula el siguiente parámetro con \`getNextPageParam(ultimaPagina, todasLasPaginas, ultimoPageParam)\` y pide esa página. Si el siguiente parámetro es \`null\` o \`undefined\`, **no hace ninguna petición**. Cualquier otro valor (\`0\`, \`false\`, \`""\`) es un parámetro válido.
- \`hasNextPage()\`: \`false\` sin datos; con datos, \`true\` si hay siguiente parámetro (con el mismo criterio de arriba).
- \`refetch()\`: vuelve a pedir **las mismas N páginas que hay, de una en una y empezando por la primera**: el parámetro de cada página se recalcula con \`getNextPageParam\` sobre la página **recién** descargada (los cursores antiguos pueden haber cambiado). Si el cursor se acaba antes, se queda con menos páginas.`,
  starter: {
    "/infinite.ts": `export type InfiniteData<TPage, TParam> = { pages: TPage[]; pageParams: TParam[] };

export type InfiniteOptions<TPage, TParam> = {
  queryFn: (ctx: { pageParam: TParam }) => Promise<TPage>;
  initialPageParam: TParam;
  getNextPageParam: (lastPage: TPage, allPages: TPage[], lastPageParam: TParam) => TParam | null | undefined;
};

export function createInfinite<TPage, TParam>(options: InfiniteOptions<TPage, TParam>) {
  let data: InfiniteData<TPage, TParam> | undefined;

  function nextParam(): TParam | null | undefined {
    if (!data) return undefined;
    const { pages, pageParams } = data;
    return options.getNextPageParam(pages[pages.length - 1], pages, pageParams[pageParams.length - 1]);
  }

  return {
    data: () => data,
    hasNextPage: () => Boolean(nextParam()),
    async fetchNextPage(): Promise<void> {
      // TODO: solo carga la primera página
      const pageParam = options.initialPageParam;
      const page = await options.queryFn({ pageParam });
      data = { pages: [page], pageParams: [pageParam] };
    },
    async refetch(): Promise<void> {
      // TODO
    },
  };
}
`,
  },
  tests: {
    "/infinite.test.ts": `import { createInfinite } from "./infinite";

type Pagina = { items: string[]; next: string | null };
const servidor: Record<string, Pagina> = {
  a: { items: ["1", "2"], next: "b" },
  b: { items: ["3", "4"], next: "c" },
  c: { items: ["5"], next: null },
};

function crear(tabla: Record<string, Pagina> = servidor) {
  const llamadas: string[] = [];
  let activas = 0;
  let maxActivas = 0;
  const q = createInfinite<Pagina, string>({
    initialPageParam: "a",
    getNextPageParam: (ultima) => ultima.next,
    queryFn: async ({ pageParam }) => {
      llamadas.push(pageParam);
      activas++;
      maxActivas = Math.max(maxActivas, activas);
      await new Promise((r) => setTimeout(r, 1));
      activas--;
      return tabla[pageParam];
    },
  });
  return { q, llamadas, maxActivas: () => maxActivas };
}

test("sin datos: data() es undefined y hasNextPage() es false", () => {
  const { q } = crear();
  expect(q.data()).toBeUndefined();
  expect(q.hasNextPage()).toBe(false);
});

test("la primera carga usa initialPageParam y deja { pages, pageParams }", async () => {
  const { q } = crear();
  await q.fetchNextPage();
  expect(q.data()).toEqual({ pages: [servidor.a], pageParams: ["a"] });
  expect(q.hasNextPage()).toBe(true);
});

test("fetchNextPage añade páginas con el parámetro que calcula getNextPageParam", async () => {
  const { q, llamadas } = crear();
  await q.fetchNextPage();
  await q.fetchNextPage();
  await q.fetchNextPage();
  expect(q.data()!.pageParams).toEqual(["a", "b", "c"]);
  expect(q.data()!.pages.map((p) => p.items.join())).toEqual(["1,2", "3,4", "5"]);
  expect(llamadas).toEqual(["a", "b", "c"]);
});

test("al llegar al final hasNextPage es false y fetchNextPage no hace peticiones", async () => {
  const { q, llamadas } = crear();
  await q.fetchNextPage();
  await q.fetchNextPage();
  await q.fetchNextPage();
  expect(q.hasNextPage()).toBe(false);
  await q.fetchNextPage();
  expect(llamadas.length).toBe(3);
  expect(q.data()!.pages.length).toBe(3);
});

test("0 es un parámetro de página válido: solo null/undefined significan 'no hay más'", async () => {
  const llamadas: number[] = [];
  const q = createInfinite<number, number>({
    initialPageParam: 2,
    getNextPageParam: (_ultima, _todas, param) => (param > 0 ? param - 1 : undefined),
    queryFn: async ({ pageParam }) => {
      llamadas.push(pageParam);
      return pageParam * 10;
    },
  });
  await q.fetchNextPage(); // param 2
  await q.fetchNextPage(); // param 1
  expect(q.hasNextPage()).toBe(true); // el siguiente es 0
  await q.fetchNextPage(); // param 0
  expect(llamadas).toEqual([2, 1, 0]);
  expect(q.hasNextPage()).toBe(false);
});

test("false también es un parámetro válido (no se confunde con 'no hay más')", async () => {
  const q = createInfinite<{ fin: boolean }, boolean | string>({
    initialPageParam: "inicio",
    getNextPageParam: (ultima) => (ultima.fin ? undefined : false),
    queryFn: async () => ({ fin: false }),
  });
  await q.fetchNextPage();
  expect(q.hasNextPage()).toBe(true);
});

test("refetch pide las mismas N páginas de una en una, empezando por la primera", async () => {
  const { q, llamadas, maxActivas } = crear();
  await q.fetchNextPage();
  await q.fetchNextPage();
  llamadas.length = 0;
  await q.refetch();
  expect(llamadas).toEqual(["a", "b"]);
  expect(maxActivas()).toBe(1);
  expect(q.data()!.pages.length).toBe(2);
});

test("refetch recalcula los cursores con las páginas nuevas", async () => {
  const tabla: Record<string, Pagina> = JSON.parse(JSON.stringify(servidor));
  const { q, llamadas } = crear(tabla);
  await q.fetchNextPage();
  await q.fetchNextPage();
  await q.fetchNextPage();
  // el servidor cambia: ahora a -> x -> y (fin)
  tabla.a = { items: ["9"], next: "x" };
  tabla.x = { items: ["8"], next: "y" };
  tabla.y = { items: ["7"], next: null };
  llamadas.length = 0;
  await q.refetch();
  expect(llamadas).toEqual(["a", "x", "y"]);
  expect(q.data()!.pageParams).toEqual(["a", "x", "y"]);
});

test("si el cursor se acaba antes de N páginas, se queda con las que hay", async () => {
  const tabla: Record<string, Pagina> = JSON.parse(JSON.stringify(servidor));
  const { q } = crear(tabla);
  await q.fetchNextPage();
  await q.fetchNextPage();
  await q.fetchNextPage();
  tabla.a = { items: ["solo"], next: null };
  await q.refetch();
  expect(q.data()!.pages.length).toBe(1);
  expect(q.data()!.pageParams).toEqual(["a"]);
  expect(q.hasNextPage()).toBe(false);
});
`,
  },
  solution: {
    "/infinite.ts": `export type InfiniteData<TPage, TParam> = { pages: TPage[]; pageParams: TParam[] };

export type InfiniteOptions<TPage, TParam> = {
  queryFn: (ctx: { pageParam: TParam }) => Promise<TPage>;
  initialPageParam: TParam;
  getNextPageParam: (lastPage: TPage, allPages: TPage[], lastPageParam: TParam) => TParam | null | undefined;
};

export function createInfinite<TPage, TParam>(options: InfiniteOptions<TPage, TParam>) {
  let data: InfiniteData<TPage, TParam> | undefined;

  function nextParam(): TParam | null | undefined {
    if (!data) return undefined;
    const { pages, pageParams } = data;
    return options.getNextPageParam(pages[pages.length - 1], pages, pageParams[pageParams.length - 1]);
  }

  return {
    data: () => data,
    hasNextPage(): boolean {
      const next = nextParam();
      return next !== null && next !== undefined;
    },
    async fetchNextPage(): Promise<void> {
      if (!data) {
        const pageParam = options.initialPageParam;
        const page = await options.queryFn({ pageParam });
        data = { pages: [page], pageParams: [pageParam] };
        return;
      }
      const next = nextParam();
      if (next === null || next === undefined) return;
      const page = await options.queryFn({ pageParam: next });
      data = { pages: [...data.pages, page], pageParams: [...data.pageParams, next] };
    },
    async refetch(): Promise<void> {
      if (!data) return;
      const count = data.pages.length;
      const pages: TPage[] = [];
      const pageParams: TParam[] = [];
      let param: TParam | null | undefined = options.initialPageParam;
      for (let i = 0; i < count && param !== null && param !== undefined; i++) {
        const page = await options.queryFn({ pageParam: param });
        pages.push(page);
        pageParams.push(param);
        param = options.getNextPageParam(page, pages, param);
      }
      data = { pages, pageParams };
    },
  };
}
`,
  },
  hints: [
    "Boolean(0) y Boolean(false) son false: compara con null y undefined, no con la veracidad.",
    "refetch es un bucle con await dentro: pide la página, guarda su param, calcula el siguiente con la página NUEVA.",
    "Recuerda cuántas páginas había (data.pages.length) antes de empezar a reemplazar nada.",
  ],
};

const placeholder: ExerciseDef = {
  id: "paginacion-con-keep-previous-data",
  title: "Tabla paginada sin parpadeo",
  language: "tsx",
  concepts: ["query.paginacion-infinita"],
  instructions: `En la tabla de proyectos, cada vez que cambias de página se ve "Cargando…" y la tabla desaparece. Escribe \`usePagina(fetchPage, page)\`, una **mini versión** (simplificación propia, sin TanStack Query) de \`useQuery\` con \`placeholderData: keepPreviousData\`. Devuelve \`{ data, isPending, isPlaceholderData }\`:

- Mientras no ha llegado **nunca** ningún dato: \`data\` es \`undefined\`, \`isPending\` es \`true\`.
- Cuando llega la página actual: \`data\` es esa página, \`isPlaceholderData\` es \`false\`.
- Si cambias de página y la nueva aún no ha llegado: \`data\` sigue siendo la **última página mostrada**, \`isPlaceholderData\` es \`true\` y \`isPending\` es \`false\`.
- Las páginas ya cargadas se recuerdan: volver a ellas no llama a \`fetchPage\` otra vez y se muestran al instante.
- Una respuesta que llega tarde de una página que ya no es la actual no debe mostrarse como si fuera la actual.`,
  starter: {
    "/use-pagina.ts": `import { useEffect, useState } from "react";

export function usePagina<T>(fetchPage: (page: number) => Promise<T>, page: number) {
  const [datos, setDatos] = useState<Record<number, T>>({});

  useEffect(() => {
    let cancelado = false;
    fetchPage(page).then((d) => {
      if (!cancelado) setDatos((prev) => ({ ...prev, [page]: d }));
    });
    return () => {
      cancelado = true;
    };
  }, [page, fetchPage]);

  const actual = datos[page];
  return { data: actual, isPending: actual === undefined, isPlaceholderData: false };
}
`,
  },
  tests: {
    "/use-pagina.test.tsx": `import { render, act } from "learnreact/dom";
import { usePagina } from "./use-pagina";

type Deferred = { resolve: (v: string) => void };
function crearFetch() {
  const llamadas: number[] = [];
  const pendientes = new Map<number, Deferred>();
  const fetchPage = (page: number) => {
    llamadas.push(page);
    return new Promise<string>((resolve) => {
      pendientes.set(page, { resolve });
    });
  };
  const responder = (page: number) => act(async () => pendientes.get(page)!.resolve("pag" + page));
  return { fetchPage, llamadas, responder };
}

function Tabla({ page, fetchPage }: { page: number; fetchPage: (p: number) => Promise<string> }) {
  const { data, isPending, isPlaceholderData } = usePagina(fetchPage, page);
  return <p>{isPending ? "pendiente" : data + "|" + isPlaceholderData}</p>;
}

test("al principio está pendiente y luego muestra la página", async () => {
  const f = crearFetch();
  const view = await render(<Tabla page={1} fetchPage={f.fetchPage} />);
  expect(view.text()).toBe("pendiente");
  await f.responder(1);
  expect(view.text()).toBe("pag1|false");
  await view.unmount();
});

test("al cambiar de página conserva la anterior como placeholder", async () => {
  const f = crearFetch();
  const view = await render(<Tabla page={1} fetchPage={f.fetchPage} />);
  await f.responder(1);
  await view.rerender(<Tabla page={2} fetchPage={f.fetchPage} />);
  expect(view.text()).toBe("pag1|true");
  await f.responder(2);
  expect(view.text()).toBe("pag2|false");
  await view.unmount();
});

test("las páginas ya cargadas se recuerdan: vuelves a ellas al instante y sin pedir otra vez", async () => {
  const f = crearFetch();
  const view = await render(<Tabla page={1} fetchPage={f.fetchPage} />);
  await f.responder(1);
  await view.rerender(<Tabla page={2} fetchPage={f.fetchPage} />);
  await f.responder(2);
  await view.rerender(<Tabla page={1} fetchPage={f.fetchPage} />);
  expect(view.text()).toBe("pag1|false");
  expect(f.llamadas).toEqual([1, 2]);
  await view.unmount();
});

test("una respuesta tardía de una página que ya no es la actual no se muestra como actual", async () => {
  const f = crearFetch();
  const view = await render(<Tabla page={1} fetchPage={f.fetchPage} />);
  await f.responder(1);
  await view.rerender(<Tabla page={2} fetchPage={f.fetchPage} />);
  await view.rerender(<Tabla page={3} fetchPage={f.fetchPage} />);
  await f.responder(2);
  expect(view.text()).toBe("pag1|true");
  await f.responder(3);
  expect(view.text()).toBe("pag3|false");
  await view.unmount();
});
`,
  },
  solution: {
    "/use-pagina.ts": `import { useEffect, useState } from "react";

export function usePagina<T>(fetchPage: (page: number) => Promise<T>, page: number) {
  const [datos, setDatos] = useState<Record<number, T>>({});
  const [ultimo, setUltimo] = useState<T | undefined>(undefined);
  const actual = datos[page];

  // Patrón de react.dev "guardar información de renders anteriores": se ajusta el estado durante el render.
  if (actual !== undefined && actual !== ultimo) setUltimo(actual);

  useEffect(() => {
    if (page in datos) return;
    let cancelado = false;
    fetchPage(page).then((d) => {
      if (!cancelado) setDatos((prev) => ({ ...prev, [page]: d }));
    });
    return () => {
      cancelado = true;
    };
  }, [page, fetchPage]);

  const data = actual ?? ultimo;
  return {
    data,
    isPending: data === undefined,
    isPlaceholderData: actual === undefined && ultimo !== undefined,
  };
}
`,
  },
  hints: [
    "Necesitas dos cosas en estado: las páginas cargadas por número y la última página que se mostró.",
    "data = la página actual si existe; si no, la última mostrada. isPlaceholderData = hay data pero no es la actual.",
    "No vuelvas a llamar a fetchPage si la página ya está en el estado.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [optimista, tiposMutacion, infinite, placeholder];
