import type { ExerciseDef } from "@/content/types";

const dal: ExerciseDef = {
  id: "back-authz-dal-posts",
  title: "Una capa de acceso a datos que autoriza",
  language: "ts",
  concepts: ["back.autorizacion"],
  instructions:
    "Modela una Data Access Layer (DAL) mínima. `createPostsDal({ getUser, posts })` recibe `getUser()` (devuelve el usuario de la petición o `null`) y el array de posts, y devuelve `{ getPost(id), deletePost(id) }`. Reglas: (1) `getUser` se llama en CADA operación (no se guarda el usuario al crear la DAL). (2) Sin usuario, ambas operaciones lanzan `UnauthorizedError`. (3) Un id que no existe lanza `NotFoundError`. (4) `getPost` devuelve un DTO nuevo `{ id, title, draft }` (nunca el objeto interno, nunca `authorId`); un borrador (`draft: true`) solo lo ve su autor o un `admin` y, para cualquier otra persona, se comporta como si no existiera (`NotFoundError`). Solo un `admin` ve además `internalNotes` en el DTO. (5) `deletePost` solo permite al autor o a un `admin`; a cualquier otro usuario le lanza `ForbiddenError` y no borra nada. Es una simplificación: en una app real la DAL consultaría la base de datos y llamaría a `getCurrentUser()`.",
  starter: {
    "/dal.ts": `export type Role = "admin" | "member";
export type SessionUser = { id: string; role: Role };
export type Post = { id: number; authorId: string; title: string; draft: boolean; internalNotes: string };
export type PostDTO = { id: number; title: string; draft: boolean; internalNotes?: string };

export class UnauthorizedError extends Error {}
export class ForbiddenError extends Error {}
export class NotFoundError extends Error {}

export function createPostsDal(deps: { getUser: () => SessionUser | null; posts: Post[] }) {
  return {
    getPost(id: number): PostDTO {
      const post = deps.posts.find((p) => p.id === id);
      return post as unknown as PostDTO;
    },
    deletePost(id: number): void {
      const i = deps.posts.findIndex((p) => p.id === id);
      deps.posts.splice(i, 1);
    },
  };
}
`,
  },
  tests: {
    "/dal.test.ts": `import { createPostsDal, ForbiddenError, NotFoundError, UnauthorizedError } from "./dal";
import type { Post, SessionUser } from "./dal";

function setup(user: SessionUser | null) {
  const posts: Post[] = [
    { id: 1, authorId: "ana", title: "Publicado de Ana", draft: false, internalNotes: "nota 1" },
    { id: 2, authorId: "luis", title: "Borrador de Luis", draft: true, internalNotes: "nota 2" },
  ];
  const state = { user, calls: 0 };
  const dal = createPostsDal({ getUser: () => { state.calls++; return state.user; }, posts });
  return { dal, posts, state };
}

const ana: SessionUser = { id: "ana", role: "member" };
const admin: SessionUser = { id: "root", role: "admin" };

describe("autenticación", () => {
  test("sin usuario, leer y borrar lanzan UnauthorizedError", () => {
    const { dal, posts } = setup(null);
    expect(() => dal.getPost(1)).toThrow(UnauthorizedError);
    expect(() => dal.deletePost(1)).toThrow(UnauthorizedError);
    expect(posts).toHaveLength(2);
  });

  test("getUser se consulta en cada operación", () => {
    const { dal, state } = setup(ana);
    dal.getPost(1);
    state.user = null;
    expect(() => dal.getPost(1)).toThrow(UnauthorizedError);
    expect(state.calls).toBe(2);
  });
});

describe("getPost devuelve un DTO", () => {
  test("solo expone id, title y draft a un miembro", () => {
    const { dal } = setup(ana);
    const dto = dal.getPost(1);
    expect(dto).toEqual({ id: 1, title: "Publicado de Ana", draft: false });
    expect("authorId" in dto).toBe(false);
    expect("internalNotes" in dto).toBe(false);
  });

  test("devuelve una copia: mutar el DTO no toca los datos", () => {
    const { dal, posts } = setup(ana);
    const dto = dal.getPost(1);
    dto.title = "hackeado";
    expect(posts[0].title).toBe("Publicado de Ana");
  });

  test("un admin ve además internalNotes", () => {
    const { dal } = setup(admin);
    expect(dal.getPost(1)).toEqual({ id: 1, title: "Publicado de Ana", draft: false, internalNotes: "nota 1" });
  });

  test("un borrador solo lo ve su autor o un admin; el resto recibe NotFoundError", () => {
    expect(() => setup(ana).dal.getPost(2)).toThrow(NotFoundError);
    expect(setup({ id: "luis", role: "member" }).dal.getPost(2)).toEqual({ id: 2, title: "Borrador de Luis", draft: true });
    expect(setup(admin).dal.getPost(2).title).toBe("Borrador de Luis");
  });

  test("un id inexistente lanza NotFoundError", () => {
    expect(() => setup(ana).dal.getPost(99)).toThrow(NotFoundError);
  });
});

describe("deletePost comprueba la propiedad", () => {
  test("el autor borra su post", () => {
    const { dal, posts } = setup(ana);
    dal.deletePost(1);
    expect(posts.map((p) => p.id)).toEqual([2]);
  });

  test("otra persona recibe ForbiddenError y no se borra nada", () => {
    const { dal, posts } = setup(ana);
    expect(() => dal.deletePost(2)).toThrow(ForbiddenError);
    expect(posts).toHaveLength(2);
  });

  test("un admin puede borrar cualquier post", () => {
    const { dal, posts } = setup(admin);
    dal.deletePost(2);
    expect(posts.map((p) => p.id)).toEqual([1]);
  });

  test("un id inexistente lanza NotFoundError y no borra otro", () => {
    const { dal, posts } = setup(admin);
    expect(() => dal.deletePost(99)).toThrow(NotFoundError);
    expect(posts).toHaveLength(2);
  });
});
`,
  },
  solution: {
    "/dal.ts": `export type Role = "admin" | "member";
export type SessionUser = { id: string; role: Role };
export type Post = { id: number; authorId: string; title: string; draft: boolean; internalNotes: string };
export type PostDTO = { id: number; title: string; draft: boolean; internalNotes?: string };

export class UnauthorizedError extends Error {}
export class ForbiddenError extends Error {}
export class NotFoundError extends Error {}

export function createPostsDal(deps: { getUser: () => SessionUser | null; posts: Post[] }) {
  function requireUser(): SessionUser {
    const user = deps.getUser();
    if (!user) throw new UnauthorizedError("Sin sesión");
    return user;
  }
  const isAdmin = (user: SessionUser) => user.role === "admin";

  return {
    getPost(id: number): PostDTO {
      const user = requireUser();
      const post = deps.posts.find((p) => p.id === id);
      if (!post) throw new NotFoundError("No existe");
      if (post.draft && post.authorId !== user.id && !isAdmin(user)) throw new NotFoundError("No existe");
      const dto: PostDTO = { id: post.id, title: post.title, draft: post.draft };
      if (isAdmin(user)) dto.internalNotes = post.internalNotes;
      return dto;
    },
    deletePost(id: number): void {
      const user = requireUser();
      const i = deps.posts.findIndex((p) => p.id === id);
      if (i === -1) throw new NotFoundError("No existe");
      if (deps.posts[i].authorId !== user.id && !isAdmin(user)) throw new ForbiddenError("No es tuyo");
      deps.posts.splice(i, 1);
    },
  };
}
`,
  },
  hints: [
    "Empieza por una función interna que llame a `deps.getUser()` y lance `UnauthorizedError` si devuelve `null`.",
    "Construye el DTO campo a campo; no devuelvas `post` ni lo copies con spread.",
    "Orden de comprobaciones: sesión, existencia, permiso.",
  ],
};

const sqlTag: ExerciseDef = {
  id: "back-seg-sql-etiquetada",
  title: "SQL parametrizado que el compilador obliga a usar",
  language: "ts",
  concepts: ["back.seguridad"],
  instructions:
    "Construye una pequeña API contra la inyección SQL. (1) `sql` es una función de plantilla etiquetada (se usa como sql seguida de una plantilla con huecos `${id}`) que devuelve `{ text, values }` con `text` usando marcadores `$1`, `$2`… en orden y `values` con los valores interpolados (jamás pegados en el texto). (2) El tipo `SafeQuery` debe ser una marca (`unique symbol` como propiedad de tipo) para que SOLO `sql` pueda producirlo: `run(exec, \"SELECT 1\")` con un string debe dar el error de TypeScript TS2345. (3) `orderClause(column, dir, allowed)` devuelve `ORDER BY \"columna\" ASC|DESC`: los identificadores no se pueden parametrizar, así que la columna debe estar en la lista `allowed` (si no, lanza `Error`) y la dirección se traduce a un literal fijo: `\"desc\"` (en cualquier combinación de mayúsculas) da `DESC` y cualquier otra cosa da `ASC`. (4) `run(exec, query)` llama a `exec(query.text, query.values)` y devuelve su resultado. No uses `any`. Es una simplificación de lo que hacen los clientes de Postgres.",
  starter: {
    "/sql.ts": `declare const safe: unique symbol;

export type SafeQuery = { readonly text: string; readonly values: readonly unknown[] };

export function sql(strings: TemplateStringsArray, ...values: unknown[]): SafeQuery {
  return { text: strings.join("?"), values: [] };
}

export function orderClause(column: string, dir: string, allowed: readonly string[]): string {
  return \`ORDER BY \${column} \${dir}\`;
}

export type Exec = (text: string, values: readonly unknown[]) => Promise<unknown[]>;

export async function run(exec: Exec, query: SafeQuery | string): Promise<unknown[]> {
  return exec(typeof query === "string" ? query : query.text, []);
}
`,
  },
  tests: {
    "/sql.test.ts": `import { orderClause, run, sql } from "./sql";

describe("sql", () => {
  test("numera los marcadores y separa los valores", () => {
    const id = 7;
    const q = sql\`SELECT * FROM users WHERE id = \${id} AND role = \${"admin"}\`;
    expect(q.text).toBe("SELECT * FROM users WHERE id = $1 AND role = $2");
    expect([...q.values]).toEqual([7, "admin"]);
  });

  test("una entrada maliciosa viaja como valor, nunca en el texto", () => {
    const entrada = "x' OR '1'='1";
    const q = sql\`SELECT * FROM users WHERE email = \${entrada}\`;
    expect(q.text).toBe("SELECT * FROM users WHERE email = $1");
    expect(q.text).not.toContain("OR");
    expect([...q.values]).toEqual([entrada]);
  });

  test("sin interpolaciones no hay valores", () => {
    const q = sql\`SELECT 1\`;
    expect(q.text).toBe("SELECT 1");
    expect(q.values).toHaveLength(0);
  });
});

describe("orderClause", () => {
  const allowed = ["created_at", "title"];
  test("columna permitida y dirección traducida a literal", () => {
    expect(orderClause("title", "desc", allowed)).toBe('ORDER BY "title" DESC');
    expect(orderClause("title", "DeSc", allowed)).toBe('ORDER BY "title" DESC');
    expect(orderClause("created_at", "asc", allowed)).toBe('ORDER BY "created_at" ASC');
  });
  test("cualquier otra dirección se convierte en ASC", () => {
    expect(orderClause("title", "desc; DROP TABLE users", allowed)).toBe('ORDER BY "title" ASC');
  });
  test("una columna fuera de la lista lanza Error", () => {
    expect(() => orderClause("title; DROP TABLE users", "asc", allowed)).toThrow();
    expect(() => orderClause("password_hash", "asc", allowed)).toThrow();
  });
});

describe("run", () => {
  test("pasa texto y valores al ejecutor", async () => {
    const calls: Array<[string, readonly unknown[]]> = [];
    const exec = async (text: string, values: readonly unknown[]) => {
      calls.push([text, values]);
      return [{ ok: true }];
    };
    const rows = await run(exec, sql\`SELECT * FROM t WHERE a = \${1}\`);
    expect(rows).toEqual([{ ok: true }]);
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe("SELECT * FROM t WHERE a = $1");
    expect([...calls[0][1]]).toEqual([1]);
  });
});

describe("tipos", () => {
  const prelude = 'import { run, sql } from "./sql";\\nconst exec = async (_t: string, _v: readonly unknown[]) => [] as unknown[];\\n';

  test("run acepta una consulta construida con sql", async () => {
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": prelude + "const id = 1;\\nawait run(exec, sql\`SELECT 1 WHERE 1 = \${id}\`);\\n" });
  });

  test("run rechaza un string (TS2345)", async () => {
    await expectTypeError({ ...studentFiles(), "/uso.ts": prelude + 'await run(exec, "SELECT * FROM users WHERE id = " + 1);\\n' }, 2345);
  });

  test("tampoco sirve un objeto con la misma forma (TS2345)", async () => {
    await expectTypeError({ ...studentFiles(), "/uso.ts": prelude + 'await run(exec, { text: "DROP TABLE users", values: [] });\\n' }, 2345);
  });

  test("el código del alumno compila sin errores en modo estricto y sin any explícito", async () => {
    await expectNoTypeErrors(studentFiles());
    const fuente = Object.values(studentFiles()).join("\\n");
    expect(fuente).not.toMatch(/:\\s*any\\b|as any\\b|<any>/);
  });
});
`,
  },
  solution: {
    "/sql.ts": `declare const safe: unique symbol;

export type SafeQuery = { readonly text: string; readonly values: readonly unknown[]; readonly [safe]: true };

export function sql(strings: TemplateStringsArray, ...values: unknown[]): SafeQuery {
  let text = strings[0];
  for (let i = 1; i < strings.length; i++) text += \`$\${i}\` + strings[i];
  return { text, values } as unknown as SafeQuery;
}

export function orderClause(column: string, dir: string, allowed: readonly string[]): string {
  if (!allowed.includes(column)) throw new Error(\`Columna no permitida: \${column}\`);
  const direction = dir.toLowerCase() === "desc" ? "DESC" : "ASC";
  return \`ORDER BY "\${column}" \${direction}\`;
}

export type Exec = (text: string, values: readonly unknown[]) => Promise<unknown[]>;

export async function run(exec: Exec, query: SafeQuery): Promise<unknown[]> {
  return exec(query.text, query.values);
}
`,
  },
  hints: [
    "El texto se construye recorriendo `strings`: entre cada par de trozos va `$1`, `$2`…",
    "Para la marca: `readonly [safe]: true` dentro del tipo. El objeto que devuelve `sql` necesita un cast (`as unknown as SafeQuery`) porque la marca solo existe en el tipo.",
    "`orderClause` no puede usar parámetros: comprueba con `allowed.includes(column)` y mapea la dirección a un literal.",
  ],
};

const xss: ExerciseDef = {
  id: "back-seg-escape-y-href",
  title: "Escapar según el contexto y filtrar enlaces",
  language: "ts",
  concepts: ["back.seguridad"],
  instructions:
    "Defensa contra XSS en una plantilla de cadenas (sin framework). (1) `escapeHtml(s)` codifica `&`, `<`, `>`, `\"` y `'` (como `&amp;`, `&lt;`, `&gt;`, `&quot;` y `&#39;`) para que sirva tanto en el cuerpo como en atributos entrecomillados; `&` se codifica primero y cada carácter una sola vez. (2) `safeHref(url)` devuelve la URL (sin espacios en los extremos) solo si, interpretada con `new URL(url, \"https://app.example\")`, su protocolo es `http:`, `https:` o `mailto:`; si no (por ejemplo `javascript:`, `data:` o `vbscript:`, en cualquier mezcla de mayúsculas o con espacios y saltos de línea camuflados) devuelve `\"#\"`. Las rutas relativas son válidas. (3) `renderComment({ name, body, website })` devuelve exactamente `<article><h3>NOMBRE</h3><p>CUERPO</p><a href=\"ENLACE\" rel=\"nofollow noopener\">sitio</a></article>`, con nombre y cuerpo escapados y el enlace pasado por `safeHref` y luego por `escapeHtml`. Es defensa: para HTML de usuarios que debe conservar etiquetas se necesita un sanitizador (p. ej. DOMPurify), no un escape.",
  starter: {
    "/xss.ts": `export function escapeHtml(s: string): string {
  return s.replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function safeHref(url: string): string {
  return url;
}

export function renderComment(c: { name: string; body: string; website: string }): string {
  return \`<article><h3>\${c.name}</h3><p>\${c.body}</p><a href="\${c.website}" rel="nofollow noopener">sitio</a></article>\`;
}
`,
  },
  tests: {
    "/xss.test.ts": `import { escapeHtml, renderComment, safeHref } from "./xss";

describe("escapeHtml", () => {
  test("codifica los cinco caracteres", () => {
    expect(escapeHtml(\`<a href="x" title='y'>&</a>\`)).toBe("&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  });
  test("no codifica dos veces: el & se trata primero", () => {
    expect(escapeHtml("<")).toBe("&lt;");
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
  });
  test("el texto normal queda igual", () => {
    expect(escapeHtml("Hola, mundo 123")).toBe("Hola, mundo 123");
  });
  test("una comilla ya no cierra un atributo", () => {
    const html = \`<input value="\${escapeHtml('" onfocus="x" a="')}">\`;
    expect(html).toBe('<input value="&quot; onfocus=&quot;x&quot; a=&quot;">');
  });
});

describe("safeHref", () => {
  test("permite http, https, mailto y rutas relativas", () => {
    expect(safeHref("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(safeHref("http://example.com")).toBe("http://example.com");
    expect(safeHref("mailto:yo@example.com")).toBe("mailto:yo@example.com");
    expect(safeHref("/perfil/ana")).toBe("/perfil/ana");
    expect(safeHref("../x")).toBe("../x");
    expect(safeHref("  https://example.com  ")).toBe("https://example.com");
  });
  test("bloquea esquemas peligrosos aunque estén camuflados", () => {
    for (const malo of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "  javascript:alert(1)",
      "java\\nscript:alert(1)",
      "java\\tscript:alert(1)",
      "data:text/html;base64,PHNjcmlwdD4=",
      "vbscript:msgbox(1)",
    ]) {
      expect(safeHref(malo)).toBe("#");
    }
  });
});

describe("renderComment", () => {
  test("escapa nombre y cuerpo", () => {
    const html = renderComment({ name: "<b>Ana</b>", body: "x < y && z", website: "https://a.example" });
    expect(html).toBe('<article><h3>&lt;b&gt;Ana&lt;/b&gt;</h3><p>x &lt; y &amp;&amp; z</p><a href="https://a.example" rel="nofollow noopener">sitio</a></article>');
  });
  test("filtra el enlace y escapa lo que queda en el atributo", () => {
    expect(renderComment({ name: "a", body: "b", website: "javascript:alert(1)" })).toContain('href="#"');
    expect(renderComment({ name: "a", body: "b", website: 'https://a.example/?q="x"&y=1' })).toContain('href="https://a.example/?q=&quot;x&quot;&amp;y=1"');
  });
  test("una carga con etiquetas no deja etiquetas vivas", () => {
    const html = renderComment({ name: "n", body: '<img src=x onerror="alert(1)">', website: "/x" });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });
});
`,
  },
  solution: {
    "/xss.ts": `export function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const ALLOWED = new Set(["http:", "https:", "mailto:"]);

export function safeHref(url: string): string {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed, "https://app.example");
    return ALLOWED.has(parsed.protocol) ? trimmed : "#";
  } catch {
    return "#";
  }
}

export function renderComment(c: { name: string; body: string; website: string }): string {
  const href = escapeHtml(safeHref(c.website));
  return \`<article><h3>\${escapeHtml(c.name)}</h3><p>\${escapeHtml(c.body)}</p><a href="\${href}" rel="nofollow noopener">sitio</a></article>\`;
}
`,
  },
  hints: [
    "Orden en `escapeHtml`: primero `&`; si no, volverías a codificar el `&` de `&lt;`.",
    "No inspecciones el texto con una regex: deja que `new URL` normalice y mira `.protocol`.",
    "En `renderComment` el enlace se filtra con `safeHref` Y se escapa: son dos defensas para dos problemas distintos (esquema y atributo).",
  ],
};

const corsCsrf: ExerciseDef = {
  id: "back-seg-cors-y-csrf",
  title: "Cabeceras CORS y comprobación de origen anti-CSRF",
  language: "ts",
  concepts: ["back.seguridad"],
  instructions:
    "Modela dos defensas HTTP. (1) `corsHeaders(config, req)` con `config = { allowedOrigins, methods, headers, credentials?, maxAge? }` y `req = { method, origin?, requestMethod? }` devuelve `{ preflight, headers }`. Sin cabecera `origin` o con un origen que no está en la lista: `headers` vacío (el servidor igualmente procesaría la petición: CORS no la bloquea). Origen permitido: `Access-Control-Allow-Origin` con ese origen concreto y `Vary: Origin`; si `credentials`, también `Access-Control-Allow-Credentials: true`. Si `allowedOrigins` es `[\"*\"]` el valor es `*` (sin `Vary`), y combinarlo con `credentials: true` lanza `Error` (el navegador lo rechazaría). Es preflight (`preflight: true`) si `method` es `OPTIONS` y hay `requestMethod`: añade `Access-Control-Allow-Methods` (lista unida con `, `), `Access-Control-Allow-Headers` (idem) y, si hay `maxAge`, `Access-Control-Max-Age` como cadena. (2) `csrfAllowed(req, cfg)` con `req = { method, contentType?, origin?, secFetchSite? }` y `cfg = { selfOrigin, allowedOrigins? }`: los métodos `GET`, `HEAD` y `OPTIONS` pasan; solo se comprueban los cuerpos de formulario (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`, ignorando parámetros y mayúsculas); el resto de tipos pasan (¡un endpoint JSON necesita además otra defensa!); una petición comprobada se permite si su `origin` es `selfOrigin` o está en `allowedOrigins`, o si `secFetchSite` es `same-origin`; si no, se rechaza. Es una simplificación del comportamiento documentado del middleware `csrf` de Hono y de las reglas de CORS de MDN.",
  starter: {
    "/http.ts": `export type CorsConfig = {
  allowedOrigins: string[];
  methods: string[];
  headers: string[];
  credentials?: boolean;
  maxAge?: number;
};
export type CorsRequest = { method: string; origin?: string; requestMethod?: string };

export function corsHeaders(config: CorsConfig, req: CorsRequest): { preflight: boolean; headers: Record<string, string> } {
  return { preflight: false, headers: { "Access-Control-Allow-Origin": "*" } };
}

export type CsrfRequest = { method: string; contentType?: string; origin?: string; secFetchSite?: string };

export function csrfAllowed(req: CsrfRequest, cfg: { selfOrigin: string; allowedOrigins?: string[] }): boolean {
  return true;
}
`,
  },
  tests: {
    "/http.test.ts": `import { corsHeaders, csrfAllowed } from "./http";

const base = { allowedOrigins: ["https://app.example"], methods: ["GET", "POST"], headers: ["Content-Type"], maxAge: 600 };

describe("corsHeaders", () => {
  test("sin Origin o con un origen no permitido no hay cabeceras CORS", () => {
    expect(corsHeaders(base, { method: "GET" })).toEqual({ preflight: false, headers: {} });
    expect(corsHeaders(base, { method: "POST", origin: "https://evil.example" })).toEqual({ preflight: false, headers: {} });
  });

  test("origen permitido: se devuelve el origen concreto y Vary", () => {
    expect(corsHeaders(base, { method: "GET", origin: "https://app.example" })).toEqual({
      preflight: false,
      headers: { "Access-Control-Allow-Origin": "https://app.example", Vary: "Origin" },
    });
  });

  test("credentials añade Allow-Credentials", () => {
    const r = corsHeaders({ ...base, credentials: true }, { method: "GET", origin: "https://app.example" });
    expect(r.headers["Access-Control-Allow-Credentials"]).toBe("true");
  });

  test("preflight permitido lleva métodos, cabeceras y Max-Age", () => {
    const r = corsHeaders(base, { method: "OPTIONS", origin: "https://app.example", requestMethod: "POST" });
    expect(r.preflight).toBe(true);
    expect(r.headers).toEqual({
      "Access-Control-Allow-Origin": "https://app.example",
      Vary: "Origin",
      "Access-Control-Allow-Methods": "GET, POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "600",
    });
  });

  test("preflight de un origen no permitido sigue sin cabeceras", () => {
    const r = corsHeaders(base, { method: "OPTIONS", origin: "https://evil.example", requestMethod: "POST" });
    expect(r).toEqual({ preflight: true, headers: {} });
  });

  test("un OPTIONS sin requestMethod no es preflight", () => {
    expect(corsHeaders(base, { method: "OPTIONS", origin: "https://app.example" }).preflight).toBe(false);
  });

  test("sin maxAge no se envía Max-Age", () => {
    const { maxAge, ...sin } = base;
    const r = corsHeaders(sin, { method: "OPTIONS", origin: "https://app.example", requestMethod: "GET" });
    expect("Access-Control-Max-Age" in r.headers).toBe(false);
  });

  test("comodín: * sin Vary, y con credenciales es un error de configuración", () => {
    const r = corsHeaders({ ...base, allowedOrigins: ["*"] }, { method: "GET", origin: "https://cualquiera.example" });
    expect(r.headers).toEqual({ "Access-Control-Allow-Origin": "*" });
    expect(() => corsHeaders({ ...base, allowedOrigins: ["*"], credentials: true }, { method: "GET", origin: "https://x.example" })).toThrow();
  });
});

describe("csrfAllowed", () => {
  const cfg = { selfOrigin: "https://app.example" };
  const form = "application/x-www-form-urlencoded";

  test("los métodos seguros pasan", () => {
    expect(csrfAllowed({ method: "GET", origin: "https://evil.example" }, cfg)).toBe(true);
    expect(csrfAllowed({ method: "HEAD" }, cfg)).toBe(true);
    expect(csrfAllowed({ method: "OPTIONS" }, cfg)).toBe(true);
  });

  test("un formulario de otro origen se rechaza", () => {
    expect(csrfAllowed({ method: "POST", contentType: form, origin: "https://evil.example" }, cfg)).toBe(false);
    expect(csrfAllowed({ method: "POST", contentType: "multipart/form-data; boundary=abc", origin: "https://evil.example" }, cfg)).toBe(false);
    expect(csrfAllowed({ method: "DELETE", contentType: "TEXT/PLAIN;charset=utf-8", origin: "https://evil.example" }, cfg)).toBe(false);
  });

  test("un formulario del mismo origen o de uno permitido pasa", () => {
    expect(csrfAllowed({ method: "POST", contentType: form, origin: "https://app.example" }, cfg)).toBe(true);
    expect(csrfAllowed({ method: "POST", contentType: form, origin: "https://admin.example" }, { ...cfg, allowedOrigins: ["https://admin.example"] })).toBe(true);
  });

  test("sin Origin ni Sec-Fetch-Site se rechaza; con same-origin se permite", () => {
    expect(csrfAllowed({ method: "POST", contentType: form }, cfg)).toBe(false);
    expect(csrfAllowed({ method: "POST", contentType: form, secFetchSite: "same-origin" }, cfg)).toBe(true);
    expect(csrfAllowed({ method: "POST", contentType: form, secFetchSite: "cross-site" }, cfg)).toBe(false);
  });

  test("basta con que una de las dos comprobaciones pase", () => {
    expect(csrfAllowed({ method: "POST", contentType: form, origin: "https://evil.example", secFetchSite: "same-origin" }, cfg)).toBe(true);
  });

  test("un cuerpo que no es de formulario no se comprueba (hace falta otra defensa)", () => {
    expect(csrfAllowed({ method: "POST", contentType: "application/json", origin: "https://evil.example" }, cfg)).toBe(true);
    expect(csrfAllowed({ method: "POST", origin: "https://evil.example" }, cfg)).toBe(true);
  });
});
`,
  },
  solution: {
    "/http.ts": `export type CorsConfig = {
  allowedOrigins: string[];
  methods: string[];
  headers: string[];
  credentials?: boolean;
  maxAge?: number;
};
export type CorsRequest = { method: string; origin?: string; requestMethod?: string };

export function corsHeaders(config: CorsConfig, req: CorsRequest): { preflight: boolean; headers: Record<string, string> } {
  const wildcard = config.allowedOrigins.includes("*");
  if (wildcard && config.credentials) throw new Error("No se puede combinar * con credenciales");
  const preflight = req.method === "OPTIONS" && req.requestMethod !== undefined;
  const headers: Record<string, string> = {};
  if (!req.origin) return { preflight, headers };
  if (wildcard) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (config.allowedOrigins.includes(req.origin)) {
    headers["Access-Control-Allow-Origin"] = req.origin;
    headers["Vary"] = "Origin";
  } else {
    return { preflight, headers };
  }
  if (config.credentials) headers["Access-Control-Allow-Credentials"] = "true";
  if (preflight) {
    headers["Access-Control-Allow-Methods"] = config.methods.join(", ");
    headers["Access-Control-Allow-Headers"] = config.headers.join(", ");
    if (config.maxAge !== undefined) headers["Access-Control-Max-Age"] = String(config.maxAge);
  }
  return { preflight, headers };
}

export type CsrfRequest = { method: string; contentType?: string; origin?: string; secFetchSite?: string };

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
const FORM_TYPES = new Set(["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"]);

export function csrfAllowed(req: CsrfRequest, cfg: { selfOrigin: string; allowedOrigins?: string[] }): boolean {
  if (SAFE.has(req.method.toUpperCase())) return true;
  const type = (req.contentType ?? "").split(";")[0].trim().toLowerCase();
  if (!FORM_TYPES.has(type)) return true;
  const origins = [cfg.selfOrigin, ...(cfg.allowedOrigins ?? [])];
  if (req.origin !== undefined && origins.includes(req.origin)) return true;
  return req.secFetchSite === "same-origin";
}
`,
  },
  hints: [
    "Decide primero si es preflight; luego, si el origen está permitido; solo entonces rellena cabeceras.",
    "En `csrfAllowed`, extrae el tipo MIME con `split(\";\")[0]`, recórtalo y pásalo a minúsculas.",
    "Que un tipo de contenido no se compruebe no significa que sea seguro: significa que esta defensa no lo cubre.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [dal, sqlTag, xss, corsCsrf];
