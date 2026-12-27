import type { ExerciseDef } from "@/content/types";

const rls: ExerciseDef = {
  id: "back-baas-rls-modelo",
  title: "Modela Row Level Security",
  language: "ts",
  concepts: ["back.baas"],
  instructions:
    "Implementa `createTable(rows, { rls })`, un modelo (simplificado) de una tabla con Row Level Security como la describe la documentación de Supabase. El contexto de cada operación es `{ role: \"anon\" | \"authenticated\" | \"service_role\", uid: string | null }` (`uid` es `null` para `anon`). La tabla tiene `addPolicy({ operation, roles?, using?, check? })` y las operaciones `select(ctx)`, `insert(ctx, row)` y `remove(ctx, predicate)`. Reglas: (1) `service_role` se salta todo. (2) Con `rls: false` todo está permitido para cualquier rol. (3) Con `rls: true` y sin políticas aplicables, no hay acceso: `select` devuelve `[]`, `remove` no borra nada y devuelve `0`, e `insert` lanza `Error`. (4) Una política solo se aplica al rol si `roles` lo incluye; si `roles` se omite, se aplica a TODOS los roles (también `anon`: es el error clásico de olvidar `to`). (5) `select` y `remove` filtran en silencio por filas: una fila es visible/borrable si alguna política aplicable de esa operación cumple `using(row, ctx)`. `remove(ctx, predicate)` borra las filas que cumplen `predicate` Y son visibles para `using` y devuelve cuántas borró. (6) `insert` exige que alguna política aplicable de insert cumpla `check(row, ctx)`; si no, lanza `Error`. Devuelve copias de las filas en select (no el array interno).",
  starter: {
    "/rls.ts": `export type Role = "anon" | "authenticated" | "service_role";
export type Ctx = { role: Role; uid: string | null };
export type Policy<Row> = {
  operation: "select" | "insert" | "delete";
  roles?: Role[];
  using?: (row: Row, ctx: Ctx) => boolean;
  check?: (row: Row, ctx: Ctx) => boolean;
};

export function createTable<Row extends object>(initial: Row[], options: { rls: boolean }) {
  const rows = [...initial];
  const policies: Policy<Row>[] = [];
  return {
    addPolicy(policy: Policy<Row>) {
      policies.push(policy);
    },
    select(ctx: Ctx): Row[] {
      return rows;
    },
    insert(ctx: Ctx, row: Row): void {
      rows.push(row);
    },
    remove(ctx: Ctx, predicate: (row: Row) => boolean): number {
      return 0;
    },
  };
}
`,
  },
  tests: {
    "/rls.test.ts": `import { createTable } from "./rls";
import type { Ctx } from "./rls";

type Nota = { id: number; userId: string; texto: string };
const datos = (): Nota[] => [
  { id: 1, userId: "u1", texto: "a" },
  { id: 2, userId: "u2", texto: "b" },
];
const anon: Ctx = { role: "anon", uid: null };
const ana: Ctx = { role: "authenticated", uid: "u1" };
const servicio: Ctx = { role: "service_role", uid: null };
const propia = (row: Nota, ctx: Ctx) => ctx.uid === row.userId;

describe("sin RLS", () => {
  test("todo está permitido para cualquier rol", () => {
    const t = createTable(datos(), { rls: false });
    expect(t.select(anon)).toHaveLength(2);
    t.insert(anon, { id: 3, userId: "x", texto: "c" });
    expect(t.select(anon)).toHaveLength(3);
    expect(t.remove(anon, (r) => r.id === 3)).toBe(1);
  });
});

describe("con RLS", () => {
  test("sin políticas no hay acceso (ni siquiera para un usuario autenticado)", () => {
    const t = createTable(datos(), { rls: true });
    expect(t.select(ana)).toEqual([]);
    expect(t.remove(ana, () => true)).toBe(0);
    expect(() => t.insert(ana, { id: 3, userId: "u1", texto: "c" })).toThrow();
    expect(t.select(servicio)).toHaveLength(2);
  });

  test("service_role se salta las políticas", () => {
    const t = createTable(datos(), { rls: true });
    t.insert(servicio, { id: 3, userId: "u9", texto: "c" });
    expect(t.select(servicio)).toHaveLength(3);
    expect(t.remove(servicio, () => true)).toBe(3);
  });

  test("una política using filtra las filas visibles", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "select", roles: ["authenticated"], using: propia });
    expect(t.select(ana).map((r) => r.id)).toEqual([1]);
    expect(t.select({ role: "authenticated", uid: "u2" }).map((r) => r.id)).toEqual([2]);
  });

  test("la política limitada a un rol no se aplica a los demás", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "select", roles: ["authenticated"], using: () => true });
    expect(t.select(anon)).toEqual([]);
  });

  test("una política sin roles se aplica también a anon", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "select", using: () => true });
    expect(t.select(anon)).toHaveLength(2);
  });

  test("uid nulo no coincide con ninguna fila", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "select", using: propia });
    expect(t.select(anon)).toEqual([]);
  });

  test("insert exige que check se cumpla y lanza si no", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "insert", roles: ["authenticated"], check: propia });
    t.addPolicy({ operation: "select", roles: ["authenticated"], using: propia });
    t.insert(ana, { id: 3, userId: "u1", texto: "mía" });
    expect(() => t.insert(ana, { id: 4, userId: "u2", texto: "ajena" })).toThrow();
    expect(() => t.insert(anon, { id: 5, userId: "u1", texto: "anon" })).toThrow();
    expect(t.select(ana).map((r) => r.id)).toEqual([1, 3]);
  });

  test("las políticas de otra operación no cuentan", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "select", using: () => true });
    expect(() => t.insert(ana, { id: 3, userId: "u1", texto: "c" })).toThrow();
    expect(t.remove(ana, () => true)).toBe(0);
  });

  test("remove borra en silencio solo lo visible para using y lo que cumple el predicado", () => {
    const t = createTable(datos(), { rls: true });
    t.addPolicy({ operation: "delete", roles: ["authenticated"], using: propia });
    t.addPolicy({ operation: "select", roles: ["service_role", "authenticated"], using: () => true });
    expect(t.remove(ana, () => true)).toBe(1);
    expect(t.select(ana).map((r) => r.id)).toEqual([2]);
    expect(t.remove(ana, (r) => r.id === 2)).toBe(0);
  });

  test("select devuelve copias del array, no el interno", () => {
    const t = createTable(datos(), { rls: false });
    t.select(ana).pop();
    expect(t.select(ana)).toHaveLength(2);
  });
});
`,
  },
  solution: {
    "/rls.ts": `export type Role = "anon" | "authenticated" | "service_role";
export type Ctx = { role: Role; uid: string | null };
export type Policy<Row> = {
  operation: "select" | "insert" | "delete";
  roles?: Role[];
  using?: (row: Row, ctx: Ctx) => boolean;
  check?: (row: Row, ctx: Ctx) => boolean;
};

export function createTable<Row extends object>(initial: Row[], options: { rls: boolean }) {
  let rows = [...initial];
  const policies: Policy<Row>[] = [];
  const applicable = (op: Policy<Row>["operation"], ctx: Ctx) =>
    policies.filter((p) => p.operation === op && (!p.roles || p.roles.includes(ctx.role)));
  const bypass = (ctx: Ctx) => !options.rls || ctx.role === "service_role";
  const visible = (op: Policy<Row>["operation"], row: Row, ctx: Ctx) =>
    bypass(ctx) || applicable(op, ctx).some((p) => p.using?.(row, ctx) === true);

  return {
    addPolicy(policy: Policy<Row>) {
      policies.push(policy);
    },
    select(ctx: Ctx): Row[] {
      return rows.filter((row) => visible("select", row, ctx));
    },
    insert(ctx: Ctx, row: Row): void {
      if (!bypass(ctx) && !applicable("insert", ctx).some((p) => p.check?.(row, ctx) === true)) {
        throw new Error("new row violates row-level security policy");
      }
      rows.push(row);
    },
    remove(ctx: Ctx, predicate: (row: Row) => boolean): number {
      const before = rows.length;
      rows = rows.filter((row) => !(predicate(row) && visible("delete", row, ctx)));
      return before - rows.length;
    },
  };
}
`,
  },
  hints: [
    "Define una función que devuelva las políticas aplicables a una operación y un rol: `roles` ausente significa todos los roles.",
    "`select` y `remove` comparten la idea de \"fila visible\"; `insert` es distinta: lanza si ninguna política `check` se cumple.",
    "Para `remove`, reasigna `rows` con las filas que NO se borran y calcula la diferencia de longitud.",
  ],
};

const rules: ExerciseDef = {
  id: "back-baas-reglas-firestore",
  title: "Un evaluador de reglas estilo Firebase",
  language: "ts",
  concepts: ["back.baas"],
  instructions:
    "Modela (muy simplificado) las Firebase Security Rules con reglas como datos. Una regla es `{ match, read?, write? }`, donde `match` es una ruta con segmentos `{variable}` (p. ej. `/users/{userId}`) o un comodín final `{document=**}` que cubre cualquier ruta por debajo (p. ej. `/public/{document=**}`), y `read`/`write` son funciones `(request, vars) => boolean` con `request = { auth: { uid: string } | null, path: string }` y `vars` los valores capturados. `isAllowed(rules, request, op, via = \"client\")` devuelve: (1) `true` si `via` es `\"admin\"` (como el Admin SDK: se salta las reglas; en la vida real se protege con IAM y tu propio código); (2) si `via` es `\"client\"`: `true` si ALGUNA regla cuya ruta coincide tiene para esa operación (`read` o `write`) una función que devuelve `true` (las reglas se suman; ninguna resta); (3) `false` si ninguna coincide o ninguna permite (decisión del modelo: lo seguro es denegar). Una variable `{x}` captura exactamente un segmento y el patrón tiene que cubrir la ruta completa (salvo `{x=**}` al final, que captura el resto, una o más partes, como en la versión 1 de las reglas; la versión 2 admite también cero). Ignora una barra final en la ruta.",
  starter: {
    "/rules.ts": `export type Request = { auth: { uid: string } | null; path: string };
export type Rule = {
  match: string;
  read?: (request: Request, vars: Record<string, string>) => boolean;
  write?: (request: Request, vars: Record<string, string>) => boolean;
};

export function isAllowed(rules: Rule[], request: Request, op: "read" | "write", via: "client" | "admin" = "client"): boolean {
  return false;
}
`,
  },
  tests: {
    "/rules.test.ts": `import { isAllowed } from "./rules";
import type { Request, Rule } from "./rules";

const req = (path: string, uid: string | null = null): Request => ({ path, auth: uid ? { uid } : null });
const rules: Rule[] = [
  { match: "/users/{userId}", read: (r, v) => r.auth?.uid === v.userId, write: (r, v) => r.auth?.uid === v.userId },
  { match: "/public/{document=**}", read: () => true },
  { match: "/posts/{postId}/comments/{commentId}", read: (r) => r.auth !== null, write: (r) => r.auth !== null },
];

describe("coincidencia de rutas", () => {
  test("{userId} captura un segmento y se compara con auth.uid", () => {
    expect(isAllowed(rules, req("/users/u1", "u1"), "read")).toBe(true);
    expect(isAllowed(rules, req("/users/u1", "u2"), "read")).toBe(false);
    expect(isAllowed(rules, req("/users/u1"), "read")).toBe(false);
    expect(isAllowed(rules, req("/users/u1/", "u1"), "read")).toBe(true);
  });

  test("el patrón debe cubrir la ruta completa", () => {
    expect(isAllowed(rules, req("/users/u1/privado", "u1"), "read")).toBe(false);
    expect(isAllowed(rules, req("/users", "u1"), "read")).toBe(false);
  });

  test("{document=**} cubre una o más partes", () => {
    expect(isAllowed(rules, req("/public/a"), "read")).toBe(true);
    expect(isAllowed(rules, req("/public/a/b/c"), "read")).toBe(true);
    expect(isAllowed(rules, req("/public"), "read")).toBe(false);
  });

  test("varias variables", () => {
    expect(isAllowed(rules, req("/posts/p1/comments/c1", "u1"), "read")).toBe(true);
    expect(isAllowed(rules, req("/posts/p1/comments/c1"), "write")).toBe(false);
  });
});

describe("operaciones y suma de reglas", () => {
  test("read y write se evalúan por separado; sin función se deniega", () => {
    expect(isAllowed(rules, req("/public/a", "u1"), "write")).toBe(false);
  });

  test("las reglas se suman: basta con que una permita", () => {
    const extra: Rule[] = [...rules, { match: "/users/{userId}", read: (r) => r.auth?.uid === "root" }];
    expect(isAllowed(extra, req("/users/u1", "root"), "read")).toBe(true);
    expect(isAllowed(extra, req("/users/u1", "u9"), "read")).toBe(false);
  });

  test("sin reglas coincidentes se deniega", () => {
    expect(isAllowed(rules, req("/otra/cosa", "u1"), "read")).toBe(false);
    expect(isAllowed([], req("/users/u1", "u1"), "read")).toBe(false);
  });

  test("una regla abierta de verdad lo abre todo (el error clásico)", () => {
    const abierta: Rule[] = [{ match: "/{document=**}", read: () => true, write: () => true }];
    expect(isAllowed(abierta, req("/users/u1"), "write")).toBe(true);
  });
});

describe("Admin SDK", () => {
  test("via admin se salta las reglas", () => {
    expect(isAllowed([], req("/users/u1"), "write", "admin")).toBe(true);
    expect(isAllowed(rules, req("/users/u1", "u2"), "read", "admin")).toBe(true);
  });
  test("via client es el valor por defecto", () => {
    expect(isAllowed([], req("/users/u1"), "read")).toBe(false);
  });
});
`,
  },
  solution: {
    "/rules.ts": `export type Request = { auth: { uid: string } | null; path: string };
export type Rule = {
  match: string;
  read?: (request: Request, vars: Record<string, string>) => boolean;
  write?: (request: Request, vars: Record<string, string>) => boolean;
};

const parts = (path: string) => path.split("/").filter(Boolean);

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const pat = parts(pattern);
  const segs = parts(path);
  const vars: Record<string, string> = {};
  for (let i = 0; i < pat.length; i++) {
    const p = pat[i];
    const rest = /^\\{(\\w+)=\\*\\*\\}$/.exec(p);
    if (rest) {
      if (i !== pat.length - 1 || segs.length <= i) return null;
      vars[rest[1]] = segs.slice(i).join("/");
      return vars;
    }
    const v = /^\\{(\\w+)\\}$/.exec(p);
    if (i >= segs.length) return null;
    if (v) vars[v[1]] = segs[i];
    else if (p !== segs[i]) return null;
  }
  return segs.length === pat.length ? vars : null;
}

export function isAllowed(rules: Rule[], request: Request, op: "read" | "write", via: "client" | "admin" = "client"): boolean {
  if (via === "admin") return true;
  return rules.some((rule) => {
    const vars = matchPath(rule.match, request.path);
    return vars !== null && rule[op]?.(request, vars) === true;
  });
}
`,
  },
  hints: [
    "Parte la ruta y el patrón en segmentos (`split(\"/\")` y filtra los vacíos) y compáralos uno a uno.",
    "`{document=**}` solo puede ir al final y debe capturar al menos un segmento.",
    "`rules.some(...)` expresa bien \"las reglas se suman\".",
  ],
};

const compose: ExerciseDef = {
  id: "back-hono-compose-tipado",
  title: "La cebolla de middleware, con contexto tipado",
  language: "ts",
  concepts: ["back.hono"],
  instructions:
    "Implementa el núcleo de un servidor ligero estilo Hono. (1) `Context<V>` guarda valores por petición: `set(key, value)` y `get(key)` tipados con el mapa `V` (con `Context<{ user: string }>`, `c.set(\"user\", 123)` y `c.get(\"otro\")` deben dar error TS2345) y un campo `res: { status: number; body?: string } | undefined`. (2) `compose(middleware, handler, onError?)` devuelve `async (c) => void`. Cada middleware es `(c, next) => Promise<void>` y `next()` ejecuta el siguiente (o el handler al final); el código tras `await next()` corre en orden inverso; si un middleware no llama a `next()`, los siguientes no se ejecutan. Si una función del encadenado lanza un error, se captura en esa misma capa: se llama a `onError(error, c)` (que debe asignar `c.res`) y `next()` de las capas anteriores se resuelve con normalidad (en Hono, `next()` nunca lanza); sin `onError`, se asigna `c.res = { status: 500 }`. Es una simplificación del encadenado documentado de Hono. No uses `any`.",
  starter: {
    "/hono-mini.ts": `export type Response = { status: number; body?: string };

export class Context<V extends Record<string, unknown>> {
  res: Response | undefined;
  private store: Record<string, unknown> = {};
  set(key: string, value: unknown): void {
    this.store[key] = value;
  }
  get(key: string): unknown {
    return this.store[key];
  }
}

export type Next = () => Promise<void>;
export type Middleware<V extends Record<string, unknown>> = (c: Context<V>, next: Next) => Promise<void>;

export function compose<V extends Record<string, unknown>>(
  middleware: Middleware<V>[],
  handler: (c: Context<V>) => Promise<void>,
  onError?: (error: unknown, c: Context<V>) => void | Promise<void>,
): (c: Context<V>) => Promise<void> {
  return async (c) => {
    await handler(c);
  };
}
`,
  },
  tests: {
    "/hono-mini.test.ts": `import { compose, Context } from "./hono-mini";
import type { Middleware } from "./hono-mini";

type V = { user: string };

describe("compose", () => {
  test("orden de cebolla: antes en orden, después en orden inverso", async () => {
    const log: string[] = [];
    const mw = (name: string): Middleware<V> => async (_c, next) => {
      log.push(name + " >");
      await next();
      log.push(name + " <");
    };
    const run = compose<V>([mw("a"), mw("b")], async (c) => {
      log.push("handler");
      c.res = { status: 200 };
    });
    await run(new Context<V>());
    expect(log).toEqual(["a >", "b >", "handler", "b <", "a <"]);
  });

  test("un middleware que no llama a next corta la cadena, pero los anteriores terminan", async () => {
    const log: string[] = [];
    const logger: Middleware<V> = async (c, next) => {
      log.push("logger >");
      await next();
      log.push("logger < " + c.res?.status);
    };
    const auth: Middleware<V> = async (c, next) => {
      if (!c.get("user")) {
        c.res = { status: 401 };
        return;
      }
      await next();
    };
    const run = compose<V>([logger, auth], async (c) => {
      log.push("handler");
      c.res = { status: 200 };
    });
    const sinUsuario = new Context<V>();
    await run(sinUsuario);
    expect(sinUsuario.res).toEqual({ status: 401 });
    const conUsuario = new Context<V>();
    conUsuario.set("user", "ana");
    await run(conUsuario);
    expect(conUsuario.res).toEqual({ status: 200 });
    expect(log).toEqual(["logger >", "logger < 401", "logger >", "handler", "logger < 200"]);
  });

  test("un middleware puede pasar datos al handler con set/get", async () => {
    const run = compose<V>(
      [async (c, next) => { c.set("user", "luis"); await next(); }],
      async (c) => { c.res = { status: 200, body: "hola " + c.get("user") }; },
    );
    const c = new Context<V>();
    await run(c);
    expect(c.res).toEqual({ status: 200, body: "hola luis" });
  });

  test("los errores se capturan en su capa y las anteriores siguen con normalidad", async () => {
    const log: string[] = [];
    const logger: Middleware<V> = async (c, next) => {
      await next();
      log.push("logger vio " + c.res?.status);
    };
    const run = compose<V>(
      [logger],
      async () => { throw new Error("boom"); },
      (error, c) => { c.res = { status: 500, body: (error as Error).message }; },
    );
    const c = new Context<V>();
    await run(c);
    expect(c.res).toEqual({ status: 500, body: "boom" });
    expect(log).toEqual(["logger vio 500"]);
  });

  test("sin onError el error produce un 500", async () => {
    const run = compose<V>([], async () => { throw new Error("x"); });
    const c = new Context<V>();
    await run(c);
    expect(c.res).toEqual({ status: 500 });
  });

  test("el error se captura donde se lanza y next() de las capas anteriores no lanza", async () => {
    const log: string[] = [];
    const roto: Middleware<V> = async (_c, next) => {
      await next();
      log.push("roto continúa");
    };
    const run = compose<V>([async (_c, next) => { await next(); log.push("externo"); }, roto], async () => { throw new Error("x"); });
    await run(new Context<V>());
    expect(log).toEqual(["roto continúa", "externo"]);
  });
});

describe("tipos", () => {
  const prelude = 'import { Context } from "./hono-mini";\\nconst c = new Context<{ user: string; visitas: number }>();\\n';

  test("uso correcto compila", async () => {
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": prelude + 'c.set("user", "ana");\\nconst u: string | undefined = c.get("user");\\nconst n: number | undefined = c.get("visitas");\\n' });
  });
  test("valor del tipo equivocado (TS2345)", async () => {
    await expectTypeError({ ...studentFiles(), "/uso.ts": prelude + 'c.set("user", 123);\\n' }, 2345);
  });
  test("clave que no existe (TS2345)", async () => {
    await expectTypeError({ ...studentFiles(), "/uso.ts": prelude + 'c.get("otro");\\n' }, 2345);
  });
  test("get devuelve el tipo de la clave, no unknown (TS2322)", async () => {
    await expectTypeError({ ...studentFiles(), "/uso.ts": prelude + 'const n: number = c.get("user") ?? 0;\\n' }, 2322);
  });
  test("el código compila en modo estricto y sin any explícito", async () => {
    await expectNoTypeErrors(studentFiles());
    const fuente = Object.values(studentFiles()).join("\\n");
    expect(fuente).not.toMatch(/:\\s*any\\b|as any\\b|<any>/);
  });
});
`,
  },
  solution: {
    "/hono-mini.ts": `export type Response = { status: number; body?: string };

export class Context<V extends Record<string, unknown>> {
  res: Response | undefined;
  private store: Partial<V> = {};
  set<K extends keyof V>(key: K, value: V[K]): void {
    this.store[key] = value;
  }
  get<K extends keyof V>(key: K): V[K] | undefined {
    return this.store[key];
  }
}

export type Next = () => Promise<void>;
export type Middleware<V extends Record<string, unknown>> = (c: Context<V>, next: Next) => Promise<void>;

export function compose<V extends Record<string, unknown>>(
  middleware: Middleware<V>[],
  handler: (c: Context<V>) => Promise<void>,
  onError?: (error: unknown, c: Context<V>) => void | Promise<void>,
): (c: Context<V>) => Promise<void> {
  return async (c) => {
    const dispatch = async (i: number): Promise<void> => {
      try {
        if (i === middleware.length) await handler(c);
        else await middleware[i](c, () => dispatch(i + 1));
      } catch (error) {
        if (onError) await onError(error, c);
        else c.res = { status: 500 };
      }
    };
    await dispatch(0);
  };
}
`,
  },
  hints: [
    "`dispatch(i)` ejecuta el middleware i pasándole `() => dispatch(i + 1)`; cuando i llega al final, ejecuta el handler.",
    "Envuelve cada invocación de `dispatch` en try/catch: así el error se captura en la capa que falló.",
    "Para tipar `set`/`get`: `<K extends keyof V>(key: K, value: V[K])` y `V[K] | undefined`.",
  ],
};

const router: ExerciseDef = {
  id: "back-hono-mini-router",
  title: "Un mini servidor con Request y Response",
  language: "ts",
  concepts: ["back.hono"],
  instructions:
    "Construye `createApp()`, un mini servidor al estilo de Hono sobre las APIs estándar `Request`/`Response` (simplificación: sin sub-aplicaciones ni RegExp). Debe ofrecer: `app.use(mw)` y `app.use(path, mw)` (`\"*\"` o un prefijo `\"/admin/*\"`), `app.get(path, ...fns)`, `app.post(path, ...fns)`, `app.fetch(request)` y `app.request(url, init?)` (url relativa; usa `http://localhost` como base). Las rutas admiten parámetros `:id`. Cada función recibe `(c, next)` con `c.req.param(name)`, `c.req.query(name)`, `c.req.header(name)`, `c.req.json()`, `c.json(data, status = 200)`, `c.text(texto, status = 200)`, `c.set(k, v)`/`c.get(k)`; si devuelve una `Response`, esa es la respuesta final. Las funciones coincidentes (middleware aplicable y rutas que casan con método y ruta) se ejecutan en ORDEN DE REGISTRO como cadena: `await next()` pasa a la siguiente, y lo registrado después de otro middleware es lo único que ese middleware envuelve (un middleware registrado después de una ruta no se ejecuta para ella si la ruta ya respondió). Si la cadena termina sin respuesta, se devuelve `404 Not Found` como texto. Además exporta `validator(parse)`: un middleware cuyo `parse(value)` devuelve `{ ok: true, data }` o `{ ok: false, error }`; solo parsea el cuerpo si la cabecera `content-type` incluye `application/json` (si no, `value` es `{}`, como documenta Hono), responde `400` con `{ error }` si falla y, si no, guarda `data` en `c.set(\"data\", data)` y continúa.",
  starter: {
    "/app.ts": `export type Next = () => Promise<void>;

export function createApp() {
  return {
    use(..._args: unknown[]) {},
    get(_path: string, ..._fns: unknown[]) {},
    post(_path: string, ..._fns: unknown[]) {},
    async fetch(_request: Request): Promise<Response> {
      return new Response("hola");
    },
    async request(url: string, init?: RequestInit): Promise<Response> {
      return this.fetch(new Request(new URL(url, "http://localhost"), init));
    },
  };
}

export function validator(_parse: unknown) {
  return async () => {};
}
`,
  },
  tests: {
    "/app.test.ts": `import { createApp, validator } from "./app";

const text = async (r: Response) => \`\${r.status} \${await r.text()}\`;

describe("rutas", () => {
  test("responde con text y json", async () => {
    const app = createApp();
    app.get("/", (c) => c.text("hola"));
    app.get("/datos", (c) => c.json({ a: 1 }, 201));
    expect(await text(await app.request("/"))).toBe("200 hola");
    const r = await app.request("/datos");
    expect(r.status).toBe(201);
    expect(r.headers.get("content-type")).toContain("application/json");
    expect(await r.json()).toEqual({ a: 1 });
  });

  test("parámetros y query", async () => {
    const app = createApp();
    app.get("/users/:id/posts/:postId", (c) => c.json({ id: c.req.param("id"), post: c.req.param("postId"), q: c.req.query("q") ?? null }));
    expect(await (await app.request("/users/7/posts/9?q=hola")).json()).toEqual({ id: "7", post: "9", q: "hola" });
    expect(await (await app.request("/users/7/posts/9")).json()).toEqual({ id: "7", post: "9", q: null });
  });

  test("método y ruta: lo que no coincide es 404", async () => {
    const app = createApp();
    app.get("/a", (c) => c.text("a"));
    expect(await text(await app.request("/b"))).toBe("404 404 Not Found");
    expect(await text(await app.request("/a", { method: "POST" }))).toBe("404 404 Not Found");
    expect(await text(await app.request("/users/1/extra"))).toBe("404 404 Not Found");
  });

  test("fetch acepta un Request estándar y request resuelve rutas relativas", async () => {
    const app = createApp();
    app.post("/eco", async (c) => c.json({ visto: await c.req.json(), cabecera: c.req.header("x-test") ?? null }));
    const r = await app.fetch(new Request("http://otro.example/eco", { method: "POST", body: JSON.stringify({ n: 1 }), headers: { "x-test": "si" } }));
    expect(await r.json()).toEqual({ visto: { n: 1 }, cabecera: "si" });
  });
});

describe("middleware", () => {
  test("cebolla y datos compartidos con set/get", async () => {
    const app = createApp();
    const log: string[] = [];
    app.use(async (c, next) => { log.push("a >"); c.set("quien", "ana"); await next(); log.push("a <"); });
    app.use(async (_c, next) => { log.push("b >"); await next(); log.push("b <"); });
    app.get("/", (c) => { log.push("handler"); return c.text("hola " + c.get("quien")); });
    expect(await text(await app.request("/"))).toBe("200 hola ana");
    expect(log).toEqual(["a >", "b >", "handler", "b <", "a <"]);
  });

  test("un middleware puede cortar devolviendo una respuesta", async () => {
    const app = createApp();
    app.use("/admin/*", async (c, next) => {
      if (c.req.header("x-role") !== "admin") return c.json({ error: "prohibido" }, 403);
      await next();
    });
    app.get("/admin/panel", (c) => c.text("panel"));
    app.get("/publico", (c) => c.text("publico"));
    app.get("/administracion", (c) => c.text("otra ruta"));
    expect(await text(await app.request("/administracion"))).toBe("200 otra ruta");
    expect(await text(await app.request("/admin/panel"))).toBe('403 {"error":"prohibido"}');
    expect(await text(await app.request("/admin/panel", { headers: { "x-role": "admin" } }))).toBe("200 panel");
    expect(await text(await app.request("/publico"))).toBe("200 publico");
  });

  test("el orden de registro importa: una ruta anterior al middleware queda sin protección", async () => {
    const app = createApp();
    app.get("/privado", (c) => c.text("secreto"));
    app.use("*", async (c, next) => {
      if (!c.req.header("authorization")) return c.text("401", 401);
      await next();
    });
    app.get("/privado2", (c) => c.text("secreto2"));
    expect(await text(await app.request("/privado"))).toBe("200 secreto");
    expect(await text(await app.request("/privado2"))).toBe("401 401");
  });

  test("un middleware aplicable también envuelve un 404", async () => {
    const app = createApp();
    const log: string[] = [];
    app.use(async (_c, next) => { log.push("antes"); await next(); log.push("despues"); });
    expect(await text(await app.request("/nada"))).toBe("404 404 Not Found");
    expect(log).toEqual(["antes", "despues"]);
  });
});

describe("validator", () => {
  const parse = (v: unknown) => {
    const title = (v as { title?: unknown }).title;
    return typeof title === "string" && title ? { ok: true as const, data: { title } } : { ok: false as const, error: "title inválido" };
  };
  const mk = () => {
    const app = createApp();
    app.post("/posts", validator(parse), (c) => c.json(c.get("data"), 201));
    return app;
  };

  test("con content-type JSON y datos válidos continúa", async () => {
    const r = await mk().request("/posts", { method: "POST", body: JSON.stringify({ title: "Hola", extra: 1 }), headers: { "content-type": "application/json" } });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ title: "Hola" });
  });

  test("datos inválidos: 400 con el error", async () => {
    const r = await mk().request("/posts", { method: "POST", body: JSON.stringify({ title: 3 }), headers: { "content-type": "application/json" } });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "title inválido" });
  });

  test("sin content-type JSON el cuerpo no se parsea y el validador recibe {}", async () => {
    const r = await mk().request("/posts", { method: "POST", body: JSON.stringify({ title: "Hola" }) });
    expect(r.status).toBe(400);
  });
});
`,
  },
  solution: {
    "/app.ts": `export type Next = () => Promise<void>;

type Method = "GET" | "POST";
type Handler = (c: Ctx, next: Next) => Response | void | Promise<Response | void>;

export type Ctx = {
  req: {
    raw: Request;
    param(name: string): string | undefined;
    query(name: string): string | undefined;
    header(name: string): string | undefined;
    json(): Promise<unknown>;
  };
  json(data: unknown, status?: number): Response;
  text(body: string, status?: number): Response;
  set(key: string, value: unknown): void;
  get(key: string): unknown;
  res: Response | undefined;
};

type Entry = { kind: "mw" | "route"; method?: Method; path: string; fn: Handler };

const segments = (p: string) => p.split("/").filter(Boolean);

function matchRoute(pattern: string, pathname: string): Record<string, string> | null {
  const pat = segments(pattern);
  const segs = segments(pathname);
  if (pat.length !== segs.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pat.length; i++) {
    if (pat[i].startsWith(":")) params[pat[i].slice(1)] = decodeURIComponent(segs[i]);
    else if (pat[i] !== segs[i]) return null;
  }
  return params;
}

function matchMiddleware(path: string, pathname: string): boolean {
  if (path === "*") return true;
  if (path.endsWith("/*")) {
    const prefix = path.slice(0, -2);
    return pathname === prefix || pathname.startsWith(prefix + "/");
  }
  return matchRoute(path, pathname) !== null;
}

export function createApp() {
  const entries: Entry[] = [];

  function addRoute(method: Method, path: string, fns: Handler[]) {
    for (const fn of fns) entries.push({ kind: "route", method, path, fn });
  }

  async function fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const matched: Array<{ fn: Handler; params: Record<string, string> }> = [];
    for (const e of entries) {
      if (e.kind === "mw") {
        if (matchMiddleware(e.path, url.pathname)) matched.push({ fn: e.fn, params: {} });
      } else if (e.method === request.method) {
        const params = matchRoute(e.path, url.pathname);
        if (params) matched.push({ fn: e.fn, params });
      }
    }
    const store: Record<string, unknown> = {};
    let params: Record<string, string> = {};
    const c: Ctx = {
      req: {
        raw: request,
        param: (name) => params[name],
        query: (name) => url.searchParams.get(name) ?? undefined,
        header: (name) => request.headers.get(name) ?? undefined,
        json: () => request.clone().json(),
      },
      json: (data, status = 200) => Response.json(data, { status }),
      text: (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/plain;charset=UTF-8" } }),
      set: (k, v) => { store[k] = v; },
      get: (k) => store[k],
      res: undefined,
    };
    const dispatch = async (i: number): Promise<void> => {
      if (i >= matched.length) return;
      params = matched[i].params;
      const result = await matched[i].fn(c, () => dispatch(i + 1));
      if (result instanceof Response) c.res = result;
    };
    await dispatch(0);
    return c.res ?? new Response("404 Not Found", { status: 404, headers: { "content-type": "text/plain;charset=UTF-8" } });
  }

  return {
    use(...args: [Handler] | [string, Handler]) {
      const [path, fn] = args.length === 1 ? ["*", args[0]] : args;
      entries.push({ kind: "mw", path, fn });
    },
    get(path: string, ...fns: Handler[]) {
      addRoute("GET", path, fns);
    },
    post(path: string, ...fns: Handler[]) {
      addRoute("POST", path, fns);
    },
    fetch,
    request(url: string, init?: RequestInit): Promise<Response> {
      return fetch(new Request(new URL(url, "http://localhost"), init));
    },
  };
}

export function validator(
  parse: (value: unknown) => { ok: true; data: unknown } | { ok: false; error: string },
): Handler {
  return async (c, next) => {
    const isJson = (c.req.header("content-type") ?? "").includes("application/json");
    const value = isJson ? await c.req.json() : {};
    const result = parse(value);
    if (!result.ok) return c.json({ error: result.error }, 400);
    c.set("data", result.data);
    await next();
  };
}
`,
  },
  hints: [
    "Recorre las entradas en orden de registro y quédate con las que coinciden: middleware aplicable y rutas con el mismo método y patrón.",
    "`dispatch(i)` llama a la función i con `() => dispatch(i + 1)`; si devuelve una `Response`, guárdala como resultado.",
    "`c.json` puede apoyarse en `Response.json(data, { status })`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [rls, rules, compose, router];
