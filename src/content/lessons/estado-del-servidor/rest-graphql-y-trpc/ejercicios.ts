import type { ExerciseDef } from "@/content/types";

/**
 * 1) Tipos: el cliente se deduce del servidor (la idea de tRPC, sin tRPC).
 */
const clienteDeducido: ExerciseDef = {
  id: "rgt-cliente-deducido",
  title: "Un cliente cuyos tipos salen del servidor",
  language: "ts",
  concepts: ["api.rest-graphql-trpc", "ts.api-tipada"],
  instructions: `Volvamos al ticket: alguien escribió \`usuario.fullName\` y el campo se llama \`name\`. Con un cliente tipado a mano, ese error solo salta en producción. tRPC evita ese tipo de fallos deduciendo el tipo del cliente del propio servidor. Aquí lo modelas con TypeScript puro (es una simplificación: no hay red, ni validación ni la librería).

En \`/cliente.ts\` el servidor es un objeto de funciones (\`procedimientos\`) y \`crearCliente\` devuelve un objeto con **las mismas claves**, pero cuyas funciones son asíncronas: reciben los mismos argumentos y devuelven una \`Promise\` del mismo resultado.

Escribe el tipo \`ClienteDe<P>\` (un tipo mapeado sobre las claves de \`P\`) para que:

1. Cada método acepte exactamente los parámetros de la función del servidor y devuelva \`Promise\` de su resultado.
2. Una llamada con argumentos incorrectos dé TS2345 y leer una propiedad que no existe dé TS2339.
3. Funcione con **cualquier** objeto de procedimientos, no solo con el de ejemplo.

Sin \`any\` en ninguna parte del archivo (ni en comentarios): el tipo se calcula, no se escribe a mano. No cambies el cuerpo de \`crearCliente\`. Los tests comprueban los tipos con el compilador real de TypeScript (strict).`,
  starter: {
    "/cliente.ts": `// Procedimientos del "servidor".
export const procedimientos = {
  usuarioPorId: (id: number) => ({ id, name: "Ana", equipoId: 7 }),
  renombrar: (input: { id: number; name: string }) => ({ ...input, ok: true as const }),
};

// TODO: calcula el tipo a partir de P (tipo mapeado con Parameters y ReturnType).
export type ClienteDe<P> = { [K in keyof P]: unknown };

export function crearCliente<P extends Record<string, (...args: never[]) => unknown>>(
  servidor: P,
): ClienteDe<P> {
  const cliente: Record<string, unknown> = {};
  for (const nombre of Object.keys(servidor)) {
    cliente[nombre] = async (...args: unknown[]) =>
      (servidor[nombre] as (...a: unknown[]) => unknown)(...args);
  }
  return cliente as ClienteDe<P>;
}
`,
  },
  tests: {
    "/cliente.test.ts": `import { crearCliente, procedimientos } from "./cliente";

const uso = (linea: string, extra = "") => ({
  ...studentFiles(),
  "/uso.ts":
    'import { crearCliente, procedimientos } from "./cliente";\\n' +
    "const c = crearCliente(procedimientos);\\n" +
    extra +
    "async function f() {\\n" + linea + "\\n}\\nexport { f };\\n",
});
const errores = async (linea: string, extra = "") =>
  (await diagnostics(uso(linea, extra))).filter((d) => d.file === "/uso.ts");

describe("comportamiento", () => {
  test("el cliente llama al servidor y devuelve una promesa", async () => {
    const c = crearCliente(procedimientos);
    const p = c.usuarioPorId(3);
    expect(p).toBeInstanceOf(Promise);
    expect(await p).toEqual({ id: 3, name: "Ana", equipoId: 7 });
    expect(await c.renombrar({ id: 1, name: "B" })).toEqual({ id: 1, name: "B", ok: true });
  });
});

describe("tipos", () => {
  test("el archivo compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });
  test("llamadas correctas compilan y los resultados tienen su tipo", async () => {
    expect(
      await errores(
        "const u = await c.usuarioPorId(1);\\nconst n: number = u.id;\\nconst s: string = u.name;\\nconst r = await c.renombrar({ id: 1, name: 'x' });\\nconst ok: true = r.ok;\\nreturn [n, s, ok];",
      ),
    ).toEqual([]);
  });
  test("cada método devuelve una Promise, no el valor directo", async () => {
    expect(await errores("const p: Promise<{ id: number }> = c.usuarioPorId(1);\\nreturn p;")).toEqual([]);
    const d = await errores("return c.usuarioPorId(1).id;");
    expect(d.map((x) => x.code)).toContain(2339);
  });
  test("argumento del tipo equivocado: TS2345", async () => {
    const d = await errores("return c.usuarioPorId('1');");
    expect(d.map((x) => x.code)).toContain(2345);
  });
  test("falta un campo del objeto de entrada: TS2345", async () => {
    const d = await errores("return c.renombrar({ id: 1 });");
    expect(d.map((x) => x.code)).toContain(2345);
  });
  test("propiedad que no existe en el resultado: TS2339", async () => {
    const d = await errores("const u = await c.usuarioPorId(1);\\nreturn u.fullName;");
    expect(d.map((x) => x.code)).toContain(2339);
  });
  test("método que no existe en el cliente: TS2339", async () => {
    const d = await errores("return c.borrarTodo();");
    expect(d.map((x) => x.code)).toContain(2339);
  });
  test("el resultado no es asignable a un tipo equivocado: TS2322", async () => {
    const d = await errores("const u = await c.usuarioPorId(1);\\nconst n: string = u.id;\\nreturn n;");
    expect(d.map((x) => x.code)).toContain(2322);
  });
  test("funciona con otro conjunto de procedimientos", async () => {
    const extra = "const otro = crearCliente({ suma: (a: number, b: number) => a + b });\\n";
    expect(await errores("const n: number = await otro.suma(1, 2);\\nreturn n;", extra)).toEqual([]);
    const d = await errores("return otro.suma(1);", extra);
    expect(d.map((x) => x.code)).toContain(2554);
    const e = await errores("const s: string = await otro.suma(1, 2);\\nreturn s;", extra);
    expect(e.map((x) => x.code)).toContain(2322);
  });
  test("sin any en el archivo", () => {
    expect(studentFiles()["/cliente.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/cliente.ts": `// Procedimientos del "servidor".
export const procedimientos = {
  usuarioPorId: (id: number) => ({ id, name: "Ana", equipoId: 7 }),
  renombrar: (input: { id: number; name: string }) => ({ ...input, ok: true as const }),
};

// El cliente tiene las mismas claves; cada método acepta los mismos parámetros y devuelve una Promise.
export type ClienteDe<P> = {
  [K in keyof P]: P[K] extends (...args: infer A) => infer R ? (...args: A) => Promise<R> : never;
};

export function crearCliente<P extends Record<string, (...args: never[]) => unknown>>(
  servidor: P,
): ClienteDe<P> {
  const cliente: Record<string, unknown> = {};
  for (const nombre of Object.keys(servidor)) {
    cliente[nombre] = async (...args: unknown[]) =>
      (servidor[nombre] as (...a: unknown[]) => unknown)(...args);
  }
  return cliente as ClienteDe<P>;
}
`,
  },
  hints: [
    "Un tipo mapeado recorre las claves: `{ [K in keyof P]: … }`.",
    "`Parameters<P[K]>` y `ReturnType<P[K]>` exigen que `P[K]` sea una función; `infer` en un tipo condicional evita ese problema.",
    "El valor de cada clave es `(...args: A) => Promise<R>`.",
  ],
};

/**
 * 2) JS: la selección de campos de GraphQL.
 */
const seleccionDeCampos: ExerciseDef = {
  id: "rgt-seleccion-graphql",
  title: "Devuelve solo lo que se pide (mini GraphQL)",
  language: "js",
  concepts: ["api.rest-graphql-trpc"],
  instructions: `La pantalla del ticket pide \`name\` y el nombre del equipo, pero el endpoint REST devuelve el usuario entero. Modela en \`/seleccion.js\` la idea central de GraphQL (es una simplificación: sin esquema, sin variables ni red).

\`seleccionar(origen, forma)\` devuelve un objeto nuevo con **solo** los campos de \`forma\`:

- \`forma\` es un objeto: \`true\` pide un campo; un objeto anidado pide un subconjunto de un objeto relacionado (\`{ name: true, equipo: { name: true } }\`).
- Si el valor del origen es un **array**, la misma sub-forma se aplica a cada elemento.
- Si el valor del origen es una **función** (un "resolver"), se llama (sin argumentos) **solo si el campo se pide**, y su resultado se trata como el valor.
- Si \`forma\` pide un campo que el origen no tiene, lanza \`Error\` con el mensaje \`Cannot query field "<campo>"\` (graphql-js dice algo parecido al validar la consulta).
- Un valor \`null\` en el origen se devuelve como \`null\` aunque la forma sea un objeto.
- No modifica el origen.`,
  starter: {
    "/seleccion.js": `export function seleccionar(origen, forma) {
  // TODO: devuelve solo lo pedido en forma
  return origen;
}
`,
  },
  tests: {
    "/seleccion.test.js": `import { seleccionar } from "./seleccion";

const usuario = () => ({
  id: 1,
  name: "Ana",
  email: "a@x.com",
  bio: "larga",
  equipo: { id: 7, name: "Core", miembros: [{ name: "Ana", rol: "dev" }, { name: "Luis", rol: "qa" }] },
});

test("solo los campos pedidos", () => {
  expect(seleccionar(usuario(), { name: true })).toEqual({ name: "Ana" });
});

test("objetos anidados en una sola consulta", () => {
  expect(seleccionar(usuario(), { name: true, equipo: { name: true } })).toEqual({
    name: "Ana",
    equipo: { name: "Core" },
  });
});

test("arrays: la misma sub-forma para cada elemento", () => {
  expect(seleccionar(usuario(), { equipo: { miembros: { name: true } } })).toEqual({
    equipo: { miembros: [{ name: "Ana" }, { name: "Luis" }] },
  });
});

test("los resolvers solo se ejecutan si se piden", () => {
  let llamadas = 0;
  const origen = {
    name: "Ana",
    pedidos: () => {
      llamadas++;
      return [{ total: 10, nota: "x" }];
    },
  };
  expect(seleccionar(origen, { name: true })).toEqual({ name: "Ana" });
  expect(llamadas).toBe(0);
  expect(seleccionar(origen, { pedidos: { total: true } })).toEqual({ pedidos: [{ total: 10 }] });
  expect(llamadas).toBe(1);
});

test("un resolver puede devolver un valor simple", () => {
  expect(seleccionar({ hora: () => 5 }, { hora: true })).toEqual({ hora: 5 });
});

test("campo inexistente: error como en la validación de GraphQL", () => {
  expect(() => seleccionar(usuario(), { nombre: true })).toThrow('Cannot query field "nombre"');
  expect(() => seleccionar(usuario(), { equipo: { color: true } })).toThrow('Cannot query field "color"');
});

test("null se conserva y el origen no se modifica", () => {
  expect(seleccionar({ jefe: null, name: "Ana" }, { jefe: { name: true } })).toEqual({ jefe: null });
  const u = usuario();
  seleccionar(u, { name: true });
  expect(u).toEqual(usuario());
});
`,
  },
  solution: {
    "/seleccion.js": `export function seleccionar(origen, forma) {
  if (Array.isArray(origen)) return origen.map((item) => seleccionar(item, forma));
  if (origen === null || origen === undefined) return null;
  const salida = {};
  for (const [campo, pedido] of Object.entries(forma)) {
    if (!(campo in origen)) throw new Error('Cannot query field "' + campo + '"');
    let valor = origen[campo];
    if (typeof valor === "function") valor = valor();
    salida[campo] = pedido === true ? valor : seleccionar(valor, pedido);
  }
  return salida;
}
`,
  },
  hints: [
    "Recorre `Object.entries(forma)`, no las claves del origen.",
    "Si el valor es un array, aplica `seleccionar` a cada elemento con la misma forma.",
    "Un campo con forma `true` se copia tal cual; con un objeto, se llama recursivamente.",
  ],
};

/**
 * 3) JS: clientes que comprueban lo que fetch y GraphQL no comprueban por ti.
 */
const clienteHttp: ExerciseDef = {
  id: "rgt-cliente-http",
  title: "Un cliente REST y GraphQL que no se traga errores",
  language: "js",
  concepts: ["api.rest-graphql-trpc"],
  instructions: `Dos trampas del ticket: \`fetch\` no rechaza ante un 404, y GraphQL puede responder 200 con \`errors\`. Escribe en \`/cliente-http.js\` dos funciones que reciben \`fetchFn\` (compatible con \`fetch\`; en los tests es un doble) para poder probarlas:

**\`getJson(fetchFn, url)\`**
- Llama a \`fetchFn(url)\`. Si \`respuesta.ok\` es \`true\`, devuelve \`await respuesta.json()\`.
- Si no, lanza un \`HttpError\` (exportado, subclase de \`Error\`) con las propiedades \`status\` y \`body\` (el JSON de la respuesta; si no se puede leer, \`null\`) y el mensaje \`HTTP <status>\`.
- Si \`fetchFn\` se rechaza (fallo de red), deja pasar ese error sin envolverlo.

**\`graphql(fetchFn, url, query, variables)\`**
- Hace \`fetchFn(url, { method: "POST", headers: { "content-type": "application/json" }, body })\` con \`body = JSON.stringify({ query, variables })\`.
- Si la respuesta HTTP no es \`ok\`, lanza \`HttpError\` igual que \`getJson\`.
- Si el cuerpo trae \`errors\` (aunque el estado sea 200), lanza un \`GraphQLError\` (exportado, subclase de \`Error\`) con \`errors\` (el array), \`data\` (los datos parciales, o \`null\`) y el mensaje del **primer** error.
- Si no hay \`errors\`, devuelve \`data\`.`,
  starter: {
    "/cliente-http.js": `export class HttpError extends Error {}
export class GraphQLError extends Error {}

export async function getJson(fetchFn, url) {
  const respuesta = await fetchFn(url);
  return respuesta.json();
}

export async function graphql(fetchFn, url, query, variables) {
  const respuesta = await fetchFn(url, { method: "POST", body: JSON.stringify({ query, variables }) });
  const cuerpo = await respuesta.json();
  return cuerpo.data;
}
`,
  },
  tests: {
    "/cliente-http.test.js": `import { getJson, graphql, HttpError, GraphQLError } from "./cliente-http";

const respuesta = (status, cuerpo) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => {
    if (cuerpo === undefined) throw new SyntaxError("sin cuerpo");
    return cuerpo;
  },
});

describe("getJson", () => {
  test("devuelve el JSON si ok", async () => {
    const f = async (url) => {
      expect(url).toBe("/users/1");
      return respuesta(200, { id: 1 });
    };
    expect(await getJson(f, "/users/1")).toEqual({ id: 1 });
  });
  test("un 404 lanza HttpError con status y body", async () => {
    const f = async () => respuesta(404, { error: "no existe" });
    const e = await getJson(f, "/users/9").catch((x) => x);
    expect(e).toBeInstanceOf(HttpError);
    expect(e).toBeInstanceOf(Error);
    expect(e.status).toBe(404);
    expect(e.body).toEqual({ error: "no existe" });
    expect(e.message).toBe("HTTP 404");
  });
  test("si el cuerpo del error no es JSON, body es null", async () => {
    const f = async () => respuesta(502, undefined);
    const e = await getJson(f, "/x").catch((x) => x);
    expect(e).toBeInstanceOf(HttpError);
    expect(e.status).toBe(502);
    expect(e.body).toBeNull();
  });
  test("un fallo de red pasa tal cual", async () => {
    const fallo = new TypeError("network");
    const f = async () => {
      throw fallo;
    };
    const e = await getJson(f, "/x").catch((x) => x);
    expect(e).toBe(fallo);
  });
});

describe("graphql", () => {
  test("envía POST con JSON y devuelve data", async () => {
    let visto;
    const f = async (url, init) => {
      visto = { url, init };
      return respuesta(200, { data: { user: { name: "Ana" } } });
    };
    const data = await graphql(f, "/graphql", "query($id:Int!){user(id:$id){name}}", { id: 1 });
    expect(data).toEqual({ user: { name: "Ana" } });
    expect(visto.url).toBe("/graphql");
    expect(visto.init.method).toBe("POST");
    expect(visto.init.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(visto.init.body)).toEqual({
      query: "query($id:Int!){user(id:$id){name}}",
      variables: { id: 1 },
    });
  });
  test("200 con errors lanza GraphQLError con los datos parciales", async () => {
    const f = async () =>
      respuesta(200, {
        data: { user: { name: "Ana" }, pedidos: null },
        errors: [{ message: "No autorizado" }, { message: "otro" }],
      });
    const e = await graphql(f, "/graphql", "q").catch((x) => x);
    expect(e).toBeInstanceOf(GraphQLError);
    expect(e.message).toBe("No autorizado");
    expect(e.errors).toHaveLength(2);
    expect(e.data).toEqual({ user: { name: "Ana" }, pedidos: null });
  });
  test("errores previos a la ejecución: sin data", async () => {
    const f = async () => respuesta(400, { errors: [{ message: "Cannot query field" }] });
    const e = await graphql(f, "/graphql", "q").catch((x) => x);
    expect(e).toBeInstanceOf(HttpError);
    expect(e.status).toBe(400);
    const g = async () => respuesta(200, { errors: [{ message: "x" }] });
    const e2 = await graphql(g, "/graphql", "q").catch((x) => x);
    expect(e2).toBeInstanceOf(GraphQLError);
    expect(e2.data).toBeNull();
  });
});
`,
  },
  solution: {
    "/cliente-http.js": `export class HttpError extends Error {
  constructor(status, body) {
    super("HTTP " + status);
    this.status = status;
    this.body = body;
  }
}

export class GraphQLError extends Error {
  constructor(errors, data) {
    super(errors[0].message);
    this.errors = errors;
    this.data = data ?? null;
  }
}

async function leer(respuesta) {
  if (respuesta.ok) return respuesta.json();
  let body = null;
  try {
    body = await respuesta.json();
  } catch {
    body = null;
  }
  throw new HttpError(respuesta.status, body);
}

export async function getJson(fetchFn, url) {
  return leer(await fetchFn(url));
}

export async function graphql(fetchFn, url, query, variables) {
  const respuesta = await fetchFn(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const cuerpo = await leer(respuesta);
  if (cuerpo.errors) throw new GraphQLError(cuerpo.errors, cuerpo.data);
  return cuerpo.data;
}
`,
  },
  hints: [
    "Un único helper que lea la respuesta y lance `HttpError` si `!ok` te sirve para las dos funciones.",
    "Para el cuerpo del error usa `try/catch` alrededor de `json()`.",
    "Después de leer el JSON de GraphQL, mira `cuerpo.errors` antes de devolver `cuerpo.data`.",
  ],
};

/**
 * 4) TS: un mini RPC con queries (GET), mutations (POST) y validación del input.
 */
const miniRpc: ExerciseDef = {
  id: "rgt-mini-rpc",
  title: "Un mini RPC: queries por GET, mutaciones por POST",
  language: "ts",
  concepts: ["api.rest-graphql-trpc"],
  instructions: `Modela en \`/rpc.ts\` cómo se comporta un servidor al estilo tRPC (simplificación: no hay red, sino una función \`manejar\` que recibe la petición ya parseada; las respuestas imitan los estados que da el adaptador \`standalone\` de tRPC 11).

\`consulta(parsear, resolver)\` y \`mutacion(parsear, resolver)\` crean un procedimiento de tipo \`"query"\` o \`"mutation"\`: \`parsear(entrada: unknown)\` valida y devuelve la entrada tipada (o lanza), y \`resolver(entrada)\` calcula el resultado.

\`manejar(router, { metodo, ruta, entrada })\` devuelve \`{ estado, cuerpo }\`:

- La \`ruta\` no existe en el router: \`404\` y \`{ error: "NOT_FOUND" }\`.
- Una query solo admite \`GET\` y una mutación solo \`POST\`; con otro método: \`405\` y \`{ error: "METHOD_NOT_SUPPORTED" }\` (y **no** se ejecuta nada).
- Si \`parsear\` lanza: \`400\` y \`{ error: "BAD_REQUEST", mensaje }\` con el mensaje del error. No se llama a \`resolver\`.
- Si \`resolver\` lanza: \`500\` y \`{ error: "INTERNAL_SERVER_ERROR" }\`.
- Si todo va bien: \`200\` y \`{ resultado: { data } }\`.
- El resolver puede ser asíncrono: \`manejar\` devuelve siempre una \`Promise\`.

Además, los tipos: \`consulta\` y \`mutacion\` deben **inferir** el tipo de la entrada del resolver a partir de lo que devuelve \`parsear\` (sin escribirlo a mano), de modo que un resolver que use mal la entrada dé error de compilación. Sin \`any\` en el archivo.`,
  starter: {
    "/rpc.ts": `export type Procedimiento = {
  tipo: "query" | "mutation";
  parsear: (entrada: unknown) => unknown;
  resolver: (entrada: never) => unknown;
};
export type Router = Record<string, Procedimiento>;
export type Peticion = { metodo: "GET" | "POST"; ruta: string; entrada?: unknown };
export type Respuesta = { estado: number; cuerpo: unknown };

// TODO: infiere I a partir de parsear y úsalo en resolver.
export function consulta(parsear: (entrada: unknown) => unknown, resolver: (entrada: never) => unknown): Procedimiento {
  return { tipo: "query", parsear, resolver };
}

export function mutacion(parsear: (entrada: unknown) => unknown, resolver: (entrada: never) => unknown): Procedimiento {
  return { tipo: "mutation", parsear, resolver };
}

export async function manejar(router: Router, peticion: Peticion): Promise<Respuesta> {
  // TODO
  return { estado: 200, cuerpo: null };
}
`,
  },
  tests: {
    "/rpc.test.ts": `import { consulta, mutacion, manejar } from "./rpc";

const numero = (x: unknown) => {
  if (typeof x !== "number") throw new Error("se esperaba un número");
  return x;
};
const rename = (x: unknown) => {
  const o = x as { id?: unknown; name?: unknown };
  if (typeof o?.id !== "number" || typeof o?.name !== "string") throw new Error("entrada inválida");
  return { id: o.id, name: o.name };
};

function nuevo() {
  const llamadas: string[] = [];
  const router = {
    usuario: consulta(numero, async (id) => {
      llamadas.push("usuario");
      return { id, name: "Ana" };
    }),
    renombrar: mutacion(rename, (input) => {
      llamadas.push("renombrar");
      return input;
    }),
    roto: consulta(numero, () => {
      throw new Error("db caída");
    }),
  };
  return { router, llamadas };
}

describe("comportamiento", () => {
  test("query por GET: 200 con resultado", async () => {
    const { router } = nuevo();
    expect(await manejar(router, { metodo: "GET", ruta: "usuario", entrada: 1 })).toEqual({
      estado: 200,
      cuerpo: { resultado: { data: { id: 1, name: "Ana" } } },
    });
  });
  test("mutación por POST: 200", async () => {
    const { router } = nuevo();
    const r = await manejar(router, { metodo: "POST", ruta: "renombrar", entrada: { id: 1, name: "B" } });
    expect(r).toEqual({ estado: 200, cuerpo: { resultado: { data: { id: 1, name: "B" } } } });
  });
  test("ruta inexistente: 404", async () => {
    const { router } = nuevo();
    expect(await manejar(router, { metodo: "GET", ruta: "nada" })).toEqual({ estado: 404, cuerpo: { error: "NOT_FOUND" } });
  });
  test("método incorrecto: 405 y no se ejecuta nada", async () => {
    const { router, llamadas } = nuevo();
    const a = await manejar(router, { metodo: "GET", ruta: "renombrar", entrada: { id: 1, name: "B" } });
    const b = await manejar(router, { metodo: "POST", ruta: "usuario", entrada: 1 });
    expect(a).toEqual({ estado: 405, cuerpo: { error: "METHOD_NOT_SUPPORTED" } });
    expect(b).toEqual({ estado: 405, cuerpo: { error: "METHOD_NOT_SUPPORTED" } });
    expect(llamadas).toEqual([]);
  });
  test("entrada inválida: 400 y no se llama al resolver", async () => {
    const { router, llamadas } = nuevo();
    const r = await manejar(router, { metodo: "GET", ruta: "usuario", entrada: "1" });
    expect(r).toEqual({ estado: 400, cuerpo: { error: "BAD_REQUEST", mensaje: "se esperaba un número" } });
    expect(llamadas).toEqual([]);
  });
  test("error del resolver: 500 sin filtrar el mensaje", async () => {
    const { router } = nuevo();
    expect(await manejar(router, { metodo: "GET", ruta: "roto", entrada: 1 })).toEqual({
      estado: 500,
      cuerpo: { error: "INTERNAL_SERVER_ERROR" },
    });
  });
});

describe("tipos", () => {
  test("el archivo compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });
  test("la entrada del resolver se infiere de parsear", async () => {
    const ok = {
      ...studentFiles(),
      "/uso.ts":
        'import { consulta } from "./rpc";\\n' +
        "export const a = consulta((x: unknown) => Number(x), (id) => id.toFixed(1));\\n" +
        "export const b = consulta((x: unknown) => ({ n: Number(x), s: String(x) }), (i) => i.s.toUpperCase() + i.n);\\n",
    };
    expect((await diagnostics(ok)).filter((d) => d.file === "/uso.ts")).toEqual([]);
  });
  test("usar mal la entrada da error de tipos", async () => {
    const mal = {
      ...studentFiles(),
      "/uso.ts":
        'import { mutacion } from "./rpc";\\n' +
        "export const a = mutacion((x: unknown) => Number(x), (id) => id.toUpperCase());\\n",
    };
    const d = (await diagnostics(mal)).filter((x) => x.file === "/uso.ts");
    expect(d.map((x) => x.code)).toContain(2339);
  });
  test("sin any en el archivo", () => {
    expect(studentFiles()["/rpc.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/rpc.ts": `export type Procedimiento<I = never> = {
  tipo: "query" | "mutation";
  parsear: (entrada: unknown) => I;
  resolver: (entrada: I) => unknown;
};
export type Router = Record<string, Procedimiento<never>>;
export type Peticion = { metodo: "GET" | "POST"; ruta: string; entrada?: unknown };
export type Respuesta = { estado: number; cuerpo: unknown };

export function consulta<I>(parsear: (entrada: unknown) => I, resolver: (entrada: I) => unknown): Procedimiento<never> {
  return { tipo: "query", parsear, resolver } as unknown as Procedimiento<never>;
}

export function mutacion<I>(parsear: (entrada: unknown) => I, resolver: (entrada: I) => unknown): Procedimiento<never> {
  return { tipo: "mutation", parsear, resolver } as unknown as Procedimiento<never>;
}

export async function manejar(router: Router, peticion: Peticion): Promise<Respuesta> {
  const proc = Object.hasOwn(router, peticion.ruta) ? router[peticion.ruta] : undefined;
  if (!proc) return { estado: 404, cuerpo: { error: "NOT_FOUND" } };
  const esperado = proc.tipo === "query" ? "GET" : "POST";
  if (peticion.metodo !== esperado) return { estado: 405, cuerpo: { error: "METHOD_NOT_SUPPORTED" } };
  let entrada: never;
  try {
    entrada = proc.parsear(peticion.entrada);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    return { estado: 400, cuerpo: { error: "BAD_REQUEST", mensaje } };
  }
  try {
    const data = await proc.resolver(entrada);
    return { estado: 200, cuerpo: { resultado: { data } } };
  } catch {
    return { estado: 500, cuerpo: { error: "INTERNAL_SERVER_ERROR" } };
  }
}
`,
  },
  hints: [
    "Haz genérico `consulta<I>(parsear: (e: unknown) => I, resolver: (i: I) => unknown)`: TypeScript infiere `I` del retorno de `parsear`.",
    "Comprueba en este orden: ruta, método, validación, resolver.",
    "Envuelve `parsear` y `resolver` en `try/catch` por separado para distinguir 400 de 500.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [clienteDeducido, seleccionDeCampos, clienteHttp, miniRpc];
