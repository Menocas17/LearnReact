import type { ExerciseDef } from "@/content/types";

const deshidratar: ExerciseDef = {
  id: "deshidratar-e-hidratar-una-cache",
  title: "Deshidratar e hidratar una caché",
  language: "ts",
  concepts: ["query.prefetch-suspense"],
  instructions: `Ticket #1203: la ficha de proyecto llega vacía en el HTML y luego, en el navegador, vuelve a pedirlo todo. Modela con una **mini caché propia** (una **simplificación** de QueryClient, no es TanStack Query) el viaje servidor → cliente. \`crearCliente(staleTime)\` ya está hecha; implementa estas cuatro funciones:

- \`esFresca(cliente, key, ahora)\`: \`true\` solo si hay una entrada con \`status: "success"\` y \`ahora - dataUpdatedAt < staleTime\`. Con \`staleTime\` 0 nunca es fresca.
- \`query(cliente, key, fn, ahora = () => Date.now())\` (el "prefetch"): si la entrada es fresca no hace nada; si no, llama a \`fn\` y guarda \`{ status: "success", data, dataUpdatedAt: ahora() }\`. Si \`fn\` falla, guarda \`{ status: "error", dataUpdatedAt: 0 }\` y **relanza** el error.
- \`dehydrate(cliente)\`: devuelve \`{ queries: [{ queryKey, state: { data, status, dataUpdatedAt } }] }\` **solo con las entradas con éxito** y apto para \`JSON.stringify\`.
- \`hydrate(cliente, estado)\`: copia cada query del estado a la caché, conservando su \`dataUpdatedAt\`, salvo que el cliente ya tenga una entrada **más reciente** (no la pisa).`,
  starter: {
    "/cliente.ts": `export type Entrada = { status: "success" | "error"; data?: unknown; dataUpdatedAt: number };
export type Cliente = { staleTime: number; entradas: Map<string, Entrada> };
export type Estado = {
  queries: { queryKey: string; state: { data: unknown; status: "success"; dataUpdatedAt: number } }[];
};

export function crearCliente(staleTime = 0): Cliente {
  return { staleTime, entradas: new Map() };
}

export function esFresca(cliente: Cliente, key: string, ahora: number): boolean {
  // TODO
  return false;
}

export async function query(
  cliente: Cliente,
  key: string,
  fn: () => Promise<unknown>,
  ahora: () => number = () => Date.now(),
): Promise<void> {
  // TODO: ahora siempre vuelve a pedir y no guarda errores
  const data = await fn();
  cliente.entradas.set(key, { status: "success", data, dataUpdatedAt: ahora() });
}

export function dehydrate(cliente: Cliente): Estado {
  // TODO
  return { queries: [] };
}

export function hydrate(cliente: Cliente, estado: Estado): void {
  // TODO
}
`,
  },
  tests: {
    "/cliente.test.ts": `import { crearCliente, dehydrate, esFresca, hydrate, query } from "./cliente";

const ok = (valor: unknown) => async () => valor;
const mal = async () => {
  throw new Error("500");
};

test("esFresca: solo con éxito y dentro de staleTime", async () => {
  const c = crearCliente(1000);
  expect(esFresca(c, "a", 0)).toBe(false);
  await query(c, "a", ok(1), () => 100);
  expect(esFresca(c, "a", 1099)).toBe(true);
  expect(esFresca(c, "a", 1100)).toBe(false);
  expect(esFresca(crearCliente(0), "a", 0)).toBe(false);
});

test("query guarda el dato con la hora del servidor y no repite si está fresca", async () => {
  const c = crearCliente(1000);
  let llamadas = 0;
  const fn = async () => ++llamadas;
  await query(c, "a", fn, () => 100);
  await query(c, "a", fn, () => 500);
  expect(llamadas).toBe(1);
  expect(c.entradas.get("a")).toEqual({ status: "success", data: 1, dataUpdatedAt: 100 });
  await query(c, "a", fn, () => 2000);
  expect(llamadas).toBe(2);
});

test("query relanza el error y guarda status error", async () => {
  const c = crearCliente(1000);
  await expect(query(c, "x", mal, () => 5)).rejects.toThrow("500");
  expect(c.entradas.get("x")?.status).toBe("error");
});

test("dehydrate solo incluye las queries con éxito y sobrevive a JSON", async () => {
  const c = crearCliente(0);
  await query(c, "posts", ok(["a", "b"]), () => 10);
  await query(c, "comentarios", ok([]), () => 20);
  await query(c, "roto", mal, () => 30).catch(() => {});
  const estado = dehydrate(c);
  expect(estado.queries.map((q) => q.queryKey)).toEqual(["posts", "comentarios"]);
  expect(estado.queries[0].state).toEqual({ data: ["a", "b"], status: "success", dataUpdatedAt: 10 });
  expect(JSON.parse(JSON.stringify(estado))).toEqual(estado);
});

test("hydrate rellena un cliente vacío conservando dataUpdatedAt", async () => {
  const servidor = crearCliente(0);
  await query(servidor, "posts", ok(["a"]), () => 10);
  const cliente = crearCliente(60_000);
  hydrate(cliente, JSON.parse(JSON.stringify(dehydrate(servidor))));
  expect(cliente.entradas.get("posts")).toEqual({ status: "success", data: ["a"], dataUpdatedAt: 10 });
});

test("hydrate no pisa una entrada más reciente del cliente", async () => {
  const servidor = crearCliente(0);
  await query(servidor, "posts", ok("viejo"), () => 10);
  const cliente = crearCliente(0);
  await query(cliente, "posts", ok("nuevo"), () => 50);
  hydrate(cliente, dehydrate(servidor));
  expect(cliente.entradas.get("posts")?.data).toBe("nuevo");
});

test("con staleTime 0 el cliente vuelve a pedir lo hidratado", async () => {
  const servidor = crearCliente(0);
  await query(servidor, "posts", ok("srv"), () => 10);
  const cliente = crearCliente(0);
  hydrate(cliente, dehydrate(servidor));
  let llamadas = 0;
  await query(cliente, "posts", async () => (llamadas++, "cli"), () => 11);
  expect(llamadas).toBe(1);
});

test("con staleTime de 60 s el cliente no repite la petición hasta que caduca (hora del servidor)", async () => {
  const servidor = crearCliente(0);
  await query(servidor, "posts", ok("srv"), () => 1000);
  const cliente = crearCliente(60_000);
  hydrate(cliente, dehydrate(servidor));
  let llamadas = 0;
  const fn = async () => (llamadas++, "cli");
  await query(cliente, "posts", fn, () => 1000 + 59_999);
  expect(llamadas).toBe(0);
  await query(cliente, "posts", fn, () => 1000 + 60_000);
  expect(llamadas).toBe(1);
});
`,
  },
  solution: {
    "/cliente.ts": `export type Entrada = { status: "success" | "error"; data?: unknown; dataUpdatedAt: number };
export type Cliente = { staleTime: number; entradas: Map<string, Entrada> };
export type Estado = {
  queries: { queryKey: string; state: { data: unknown; status: "success"; dataUpdatedAt: number } }[];
};

export function crearCliente(staleTime = 0): Cliente {
  return { staleTime, entradas: new Map() };
}

export function esFresca(cliente: Cliente, key: string, ahora: number): boolean {
  const entrada = cliente.entradas.get(key);
  return entrada !== undefined && entrada.status === "success" && ahora - entrada.dataUpdatedAt < cliente.staleTime;
}

export async function query(
  cliente: Cliente,
  key: string,
  fn: () => Promise<unknown>,
  ahora: () => number = () => Date.now(),
): Promise<void> {
  if (esFresca(cliente, key, ahora())) return;
  try {
    const data = await fn();
    cliente.entradas.set(key, { status: "success", data, dataUpdatedAt: ahora() });
  } catch (error) {
    cliente.entradas.set(key, { status: "error", dataUpdatedAt: 0 });
    throw error;
  }
}

export function dehydrate(cliente: Cliente): Estado {
  const queries: Estado["queries"] = [];
  for (const [queryKey, entrada] of cliente.entradas) {
    if (entrada.status !== "success") continue;
    queries.push({ queryKey, state: { data: entrada.data, status: "success", dataUpdatedAt: entrada.dataUpdatedAt } });
  }
  return { queries };
}

export function hydrate(cliente: Cliente, estado: Estado): void {
  for (const { queryKey, state } of estado.queries) {
    const actual = cliente.entradas.get(queryKey);
    if (actual && actual.dataUpdatedAt > state.dataUpdatedAt) continue;
    cliente.entradas.set(queryKey, { status: "success", data: state.data, dataUpdatedAt: state.dataUpdatedAt });
  }
}
`,
  },
  hints: [
    "esFresca: existe, status success y ahora - dataUpdatedAt < staleTime (con 0 nunca se cumple).",
    "query: if (esFresca(...)) return; después try/catch alrededor de await fn().",
    "hydrate: salta la entrada si la del cliente tiene dataUpdatedAt MAYOR que la del estado.",
  ],
};

const tiposSuspense: ExerciseDef = {
  id: "tipos-de-usequery-y-usesuspensequery",
  title: "Tipos: useQuery frente a useSuspenseQuery",
  language: "ts",
  concepts: ["query.prefetch-suspense"],
  instructions: `Con \`useSuspenseQuery\`, \`data\` nunca es \`undefined\`: si el componente llega a pintarse, es que ya hay datos. Escribe los tipos de este **modelo simplificado** (propio, no los de TanStack Query):

- \`QueryResult<T>\`: unión discriminada por \`status\`. \`"pending"\`: \`data\` es \`undefined\`. \`"error"\`: \`data\` es \`undefined\` y hay \`error: Error\`. \`"success"\`: \`data\` es \`T\`.
- \`SuspenseResult<T>\`: \`{ status: "success"; data: T }\`.
- \`QueryOptions<T>\` tiene \`queryFn: () => Promise<T>\`, \`enabled?: boolean\` y \`placeholderData?: T\`. \`SuspenseQueryOptions<T>\` es lo mismo **sin** \`enabled\` ni \`placeholderData\` (derívalo de \`QueryOptions<T>\` con un tipo de utilidad, sin repetir campos).

Las dos funciones \`useQuery\` y \`useSuspenseQuery\` ya están declaradas con tus tipos. No uses \`any\`.`,
  starter: {
    "/tipos.ts": `export type QueryResult<T> = { status: string; data: T };
export type SuspenseResult<T> = { data: T | undefined };

export type QueryOptions<T> = {
  queryFn: () => Promise<T>;
  enabled?: boolean;
  placeholderData?: T;
};
export type SuspenseQueryOptions<T> = QueryOptions<T>;

export declare function useQuery<T>(options: QueryOptions<T>): QueryResult<T>;
export declare function useSuspenseQuery<T>(options: SuspenseQueryOptions<T>): SuspenseResult<T>;
`,
  },
  tests: {
    "/tipos.test.ts": `const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`
import { useQuery, useSuspenseQuery } from "./tipos";
const queryFn = async () => "hola";
\${cuerpo}
\`,
});

test("useQuery: hay que comprobar el estado antes de usar data", async () => {
  await expectNoTypeErrors(
    uso(\`
const r = useQuery({ queryFn });
if (r.status === "success") r.data.toUpperCase();
if (r.status === "error") r.error.message.toUpperCase();
if (r.status === "pending") { const u: undefined = r.data; void u; }
\`),
  );
});

test("useQuery: data.toUpperCase() sin comprobar da TS18048", async () => {
  await expectTypeError(uso(\`const r = useQuery({ queryFn }); r.data.toUpperCase();\`), 18048);
});

test("useQuery: error solo existe en el estado de error (TS2339 sin estrechar)", async () => {
  await expectTypeError(uso(\`const r = useQuery({ queryFn }); r.error;\`), 2339);
});

test("useSuspenseQuery: data es siempre T", async () => {
  await expectNoTypeErrors(
    uso(\`
const s = useSuspenseQuery({ queryFn });
const texto: string = s.data;
s.data.toUpperCase();
void texto;
\`),
  );
});

test("useSuspenseQuery no admite enabled (TS2353)", async () => {
  await expectTypeError(uso(\`useSuspenseQuery({ queryFn, enabled: false });\`), 2353);
});

test("useSuspenseQuery no admite placeholderData (TS2353)", async () => {
  await expectTypeError(uso(\`useSuspenseQuery({ queryFn, placeholderData: "x" });\`), 2353);
});

test("useQuery sí admite enabled y placeholderData", async () => {
  await expectNoTypeErrors(uso(\`useQuery({ queryFn, enabled: false, placeholderData: "x" });\`));
});

test("T se infiere de queryFn y no se puede asignar a otro tipo", async () => {
  await expectTypeError(uso(\`const s = useSuspenseQuery({ queryFn }); const n: number = s.data;\`), 2322);
});

test("sin any (ni explícito ni implícito)", async () => {
  expect(studentFiles()["/tipos.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles(), { noImplicitAny: true });
});
`,
  },
  solution: {
    "/tipos.ts": `export type QueryResult<T> =
  | { status: "pending"; data: undefined }
  | { status: "error"; data: undefined; error: Error }
  | { status: "success"; data: T };
export type SuspenseResult<T> = { status: "success"; data: T };

export type QueryOptions<T> = {
  queryFn: () => Promise<T>;
  enabled?: boolean;
  placeholderData?: T;
};
export type SuspenseQueryOptions<T> = Omit<QueryOptions<T>, "enabled" | "placeholderData">;

export declare function useQuery<T>(options: QueryOptions<T>): QueryResult<T>;
export declare function useSuspenseQuery<T>(options: SuspenseQueryOptions<T>): SuspenseResult<T>;
`,
  },
  hints: [
    "Una unión discriminada: tres objetos distintos unidos con |, cada uno con su literal en status.",
    "Omit<Tipo, \"a\" | \"b\"> quita propiedades de un tipo.",
    "Las propiedades que solo existen en un miembro de la unión no se pueden leer sin estrechar con status.",
  ],
};

const paralelo: ExerciseDef = {
  id: "cargar-la-ficha-sin-cascada",
  title: "Cargar la ficha sin cascada",
  language: "ts",
  concepts: ["query.prefetch-suspense"],
  instructions: `La ficha de proyecto pide cuatro cosas: el proyecto, sus tareas, sus comentarios y el perfil del responsable. El proyecto, las tareas y los comentarios solo necesitan el \`id\`; el perfil necesita \`proyecto.responsableId\`. Ahora se piden **una detrás de otra** (una cascada). Escribe \`cargarFicha(api, id)\` (un modelo del *loader* de una ruta, sin TanStack Query) para que:

1. Las tres peticiones independientes **empiecen a la vez**, antes de que ninguna termine.
2. El perfil se pida en cuanto llegue el proyecto, sin esperar a las tareas ni a los comentarios.
3. Devuelva \`{ proyecto, tareas, comentarios, responsable }\`.`,
  starter: {
    "/ficha.ts": `export type Proyecto = { id: number; nombre: string; responsableId: number };
export type Api = {
  proyecto(id: number): Promise<Proyecto>;
  tareas(id: number): Promise<string[]>;
  comentarios(id: number): Promise<string[]>;
  perfil(usuarioId: number): Promise<{ nombre: string }>;
};

export async function cargarFicha(api: Api, id: number) {
  const proyecto = await api.proyecto(id);
  const tareas = await api.tareas(id);
  const comentarios = await api.comentarios(id);
  const responsable = await api.perfil(proyecto.responsableId);
  return { proyecto, tareas, comentarios, responsable };
}
`,
  },
  tests: {
    "/ficha.test.ts": `import { cargarFicha } from "./ficha";
import type { Api } from "./ficha";

function crearApi() {
  const log: string[] = [];
  const paso = async <T>(nombre: string, valor: T): Promise<T> => {
    log.push(nombre + ":inicio");
    await null;
    log.push(nombre + ":fin");
    return valor;
  };
  const perfilesPedidos: number[] = [];
  const api: Api = {
    proyecto: (id) => paso("proyecto", { id, nombre: "DevBoard", responsableId: 7 }),
    tareas: () => paso("tareas", ["t1", "t2"]),
    comentarios: () => paso("comentarios", ["c1"]),
    perfil: (usuarioId) => {
      perfilesPedidos.push(usuarioId);
      return paso("perfil", { nombre: "Ana" });
    },
  };
  return { api, log, perfilesPedidos };
}

test("devuelve la ficha completa", async () => {
  const { api } = crearApi();
  expect(await cargarFicha(api, 1)).toEqual({
    proyecto: { id: 1, nombre: "DevBoard", responsableId: 7 },
    tareas: ["t1", "t2"],
    comentarios: ["c1"],
    responsable: { nombre: "Ana" },
  });
});

test("las tres peticiones independientes empiezan antes de que termine ninguna", async () => {
  const { api, log } = crearApi();
  await cargarFicha(api, 1);
  expect(log.slice(0, 3).sort()).toEqual(["comentarios:inicio", "proyecto:inicio", "tareas:inicio"]);
});

test("el perfil se pide con el responsable del proyecto y después de recibirlo", async () => {
  const { api, log, perfilesPedidos } = crearApi();
  await cargarFicha(api, 1);
  expect(perfilesPedidos).toEqual([7]);
  expect(log.indexOf("perfil:inicio")).toBeGreaterThan(log.indexOf("proyecto:fin"));
});

test("el perfil no espera a las tareas ni a los comentarios", async () => {
  const log: string[] = [];
  let soltarTareas!: () => void;
  const api: Api = {
    proyecto: async (id) => ({ id, nombre: "DevBoard", responsableId: 7 }),
    tareas: () =>
      new Promise((resolve) => {
        soltarTareas = () => resolve(["t1"]);
      }),
    comentarios: async () => [],
    perfil: async () => {
      log.push("perfil pedido");
      return { nombre: "Ana" };
    },
  };
  const promesa = cargarFicha(api, 1);
  for (let i = 0; i < 20; i++) await null;
  expect(log).toEqual(["perfil pedido"]);
  soltarTareas();
  await promesa;
});
`,
  },
  solution: {
    "/ficha.ts": `export type Proyecto = { id: number; nombre: string; responsableId: number };
export type Api = {
  proyecto(id: number): Promise<Proyecto>;
  tareas(id: number): Promise<string[]>;
  comentarios(id: number): Promise<string[]>;
  perfil(usuarioId: number): Promise<{ nombre: string }>;
};

export async function cargarFicha(api: Api, id: number) {
  const proyectoP = api.proyecto(id);
  const tareasP = api.tareas(id);
  const comentariosP = api.comentarios(id);
  const proyecto = await proyectoP;
  const responsableP = api.perfil(proyecto.responsableId);
  const [tareas, comentarios, responsable] = await Promise.all([tareasP, comentariosP, responsableP]);
  return { proyecto, tareas, comentarios, responsable };
}
`,
  },
  hints: [
    "Llama a las funciones de la api (sin await) y guarda las promesas; espera después.",
    "El perfil depende del proyecto: solo ese await es obligatorio antes de pedirlo.",
    "Promise.all espera a varias promesas ya iniciadas.",
  ],
};

const lector: ExerciseDef = {
  id: "recurso-que-se-suspende",
  title: "Un recurso que se suspende",
  language: "tsx",
  concepts: ["query.prefetch-suspense"],
  instructions: `\`useSuspenseQuery\` funciona porque, mientras no hay datos, **lanza la promesa de la carga durante el render** y React la usa para mostrar el \`fallback\` de \`<Suspense>\` hasta que se resuelve (lo hace TanStack Query en su código). Modela ese protocolo con \`crearLector()\` (un modelo **simplificado**, sin TanStack Query):

\`leer(key, fn)\`:

- La primera vez para una \`key\` llama a \`fn()\` (una sola vez) y **lanza** (\`throw\`) la promesa de esa carga.
- Mientras la carga siga pendiente, volver a leer la misma \`key\` lanza la **misma** promesa y no vuelve a llamar a \`fn\`.
- Cuando la carga termina bien, \`leer\` **devuelve** el valor.
- Si termina con error, \`leer\` **lanza ese error** (para que lo recoja un *error boundary*).
- Cada \`key\` es independiente.`,
  starter: {
    "/lector.ts": `export type Lector = { leer<T>(key: string, fn: () => Promise<T>): T };

export function crearLector(): Lector {
  return {
    leer<T>(_key: string, fn: () => Promise<T>): T {
      // TODO: ahora no suspende, devuelve la promesa como si fuera el valor
      return fn() as unknown as T;
    },
  };
}
`,
  },
  tests: {
    "/lector.test.tsx": `import { Suspense } from "react";
import { render, act } from "learnreact/dom";
import { crearLector } from "./lector";

function capturar(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

test("la primera lectura lanza una promesa y llama a fn una vez", async () => {
  const lector = crearLector();
  let llamadas = 0;
  const fn = async () => (llamadas++, "valor");
  const lanzado = capturar(() => lector.leer("a", fn));
  expect(lanzado).toBeInstanceOf(Promise);
  const otra = capturar(() => lector.leer("a", fn));
  expect(otra).toBe(lanzado);
  expect(llamadas).toBe(1);
  await lanzado;
});

test("cuando la carga termina, leer devuelve el valor sin volver a pedir", async () => {
  const lector = crearLector();
  let llamadas = 0;
  const fn = async () => (llamadas++, "valor");
  await (capturar(() => lector.leer("a", fn)) as Promise<unknown>);
  expect(lector.leer("a", fn)).toBe("valor");
  expect(lector.leer("a", fn)).toBe("valor");
  expect(llamadas).toBe(1);
});

test("si la carga falla, leer lanza el error", async () => {
  const lector = crearLector();
  const fn = async (): Promise<string> => {
    throw new Error("500");
  };
  await (capturar(() => lector.leer("x", fn)) as Promise<unknown>);
  const error = capturar(() => lector.leer("x", fn));
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe("500");
});

test("cada key es independiente", async () => {
  const lector = crearLector();
  const a = capturar(() => lector.leer("a", async () => 1));
  const b = capturar(() => lector.leer("b", async () => 2));
  expect(a).not.toBe(b);
  await a;
  await b;
  expect(lector.leer("a", async () => 99)).toBe(1);
  expect(lector.leer("b", async () => 99)).toBe(2);
});

test("con React: <Suspense> muestra el fallback y luego el dato", async () => {
  const lector = crearLector();
  let resolver!: (v: string) => void;
  const fn = () =>
    new Promise<string>((resolve) => {
      resolver = resolve;
    });
  function Ficha() {
    return <h1>{lector.leer("ficha", fn)}</h1>;
  }
  const view = await render(
    <Suspense fallback={<p>cargando</p>}>
      <Ficha />
    </Suspense>,
  );
  expect(view.text()).toBe("cargando");
  await act(async () => resolver("DevBoard"));
  await act(async () => {});
  expect(view.text()).toBe("DevBoard");
  await view.unmount();
});
`,
  },
  solution: {
    "/lector.ts": `export type Lector = { leer<T>(key: string, fn: () => Promise<T>): T };

type Casilla =
  | { estado: "pendiente"; promesa: Promise<void> }
  | { estado: "listo"; valor: unknown }
  | { estado: "error"; error: unknown };

export function crearLector(): Lector {
  const casillas = new Map<string, Casilla>();
  return {
    leer<T>(key: string, fn: () => Promise<T>): T {
      let casilla = casillas.get(key);
      if (!casilla) {
        const promesa = fn().then(
          (valor) => {
            casillas.set(key, { estado: "listo", valor });
          },
          (error: unknown) => {
            casillas.set(key, { estado: "error", error });
          },
        );
        casilla = { estado: "pendiente", promesa };
        casillas.set(key, casilla);
      }
      if (casilla.estado === "pendiente") throw casilla.promesa;
      if (casilla.estado === "error") throw casilla.error;
      return casilla.valor as T;
    },
  };
}
`,
  },
  hints: [
    "Guarda por key un estado: pendiente (con su promesa), listo (con el valor) o error.",
    "En la primera lectura crea la promesa con fn().then(guardarValor, guardarError) y lánzala.",
    "throw funciona con cualquier valor, también con una promesa.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [deshidratar, tiposSuspense, paralelo, lector];
