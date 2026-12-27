import type { ExerciseDef } from "@/content/types";

// Ejercicio 1: un Route Handler como funciones sobre Request/Response (modalidad A: TS con tipos borrados).
const handler: ExerciseDef = {
  id: "rh-handler-pedidos",
  title: "Un Route Handler de pedidos",
  language: "ts",
  concepts: ["next.route-handlers"],
  instructions: `Next.js no se ejecuta en este sandbox, pero un Route Handler es solo un par de funciones sobre las APIs estándar \`Request\` y \`Response\` (el modelo que usa la doc de Next.js). Aquí escribes esas funciones tal cual, sin el framework.

Completa \`/route.ts\`:

**GET(request)**: lee \`?limite=\` de \`new URL(request.url).searchParams\`. Si no viene, el límite es 10. Si viene, debe ser una cadena de dígitos (\`/^\\d+$/\`) con valor entre 1 y 50; en otro caso (incluida la cadena vacía) responde 400 con \`{ "error": "limite inválido" }\`. Si es válido responde 200 con \`{ "pedidos": <los primeros "limite" pedidos>, "total": <cuántos hay> }\`.

**POST(request)**: lee el cuerpo UNA sola vez con \`request.json()\`. Si no es JSON válido responde 400 con \`{ "error": "JSON inválido" }\`. Si el JSON no es un objeto con \`titulo\` (cadena que no esté vacía tras \`trim()\`) y \`cantidad\` (entero mayor o igual que 1), responde 422 con \`{ "errores": [...] }\`: añade \`"titulo"\` y/o \`"cantidad"\` (en ese orden) a la lista según lo que falle. Si todo está bien, crea el pedido (\`id\` autoincremental desde 1, \`titulo\` ya sin espacios sobrantes), guárdalo y responde 201 con \`{ "pedido": ... }\` y la cabecera \`Location: /api/pedidos/<id>\`.

Simplificación declarada: el almacén es una variable del módulo; en un servidor real con varias instancias necesitarías una base de datos.`,
  starter: {
    "/route.ts": `export type Pedido = { id: number; titulo: string; cantidad: number };

let pedidos: Pedido[] = [];
let siguienteId = 1;

/** Solo para los tests. */
export function reiniciar(): void {
  pedidos = [];
  siguienteId = 1;
}

export async function GET(request: Request): Promise<Response> {
  return Response.json({ pedidos, total: pedidos.length });
}

export async function POST(request: Request): Promise<Response> {
  return new Response(null, { status: 501 });
}
`,
  },
  tests: {
    "/route.test.ts": `import { GET, POST, reiniciar } from "./route";

const base = "http://localhost/api/pedidos";
const post = (cuerpo: string) => POST(new Request(base, { method: "POST", body: cuerpo }));

beforeEach(() => reiniciar());

describe("POST", () => {
  test("crea un pedido: 201, Location y titulo sin espacios", async () => {
    const res = await post(JSON.stringify({ titulo: "  Teclado  ", cantidad: 2 }));
    expect(res.status).toBe(201);
    expect(res.headers.get("Location")).toBe("/api/pedidos/1");
    expect(await res.json()).toEqual({ pedido: { id: 1, titulo: "Teclado", cantidad: 2 } });
    const segundo = await post(JSON.stringify({ titulo: "Ratón", cantidad: 1 }));
    expect(segundo.headers.get("Location")).toBe("/api/pedidos/2");
  });

  test("JSON inválido: 400", async () => {
    const res = await post("{no es json");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "JSON inválido" });
  });

  test("valida cada campo y lista los que fallan", async () => {
    const soloCantidad = await post(JSON.stringify({ titulo: "   ", cantidad: 3 }));
    expect(soloCantidad.status).toBe(422);
    expect(await soloCantidad.json()).toEqual({ errores: ["titulo"] });
    const ambos = await post(JSON.stringify({ titulo: 5, cantidad: 1.5 }));
    expect(await ambos.json()).toEqual({ errores: ["titulo", "cantidad"] });
    const cero = await post(JSON.stringify({ titulo: "x", cantidad: 0 }));
    expect(cero.status).toBe(422);
    expect(await cero.json()).toEqual({ errores: ["cantidad"] });
  });

  test("un JSON que no es objeto también es 422, no un error del servidor", async () => {
    for (const cuerpo of ["null", "[]", "42", '"hola"']) {
      const res = await post(cuerpo);
      expect(res.status).toBe(422);
      expect(await res.json()).toEqual({ errores: ["titulo", "cantidad"] });
    }
  });

  test("un pedido inválido no se guarda", async () => {
    await post(JSON.stringify({ titulo: "", cantidad: 1 }));
    const res = await GET(new Request(base));
    expect(await res.json()).toEqual({ pedidos: [], total: 0 });
  });
});

describe("GET", () => {
  async function sembrar(n: number) {
    for (let i = 1; i <= n; i++) await post(JSON.stringify({ titulo: "p" + i, cantidad: i }));
  }

  test("sin limite devuelve hasta 10 y el total real", async () => {
    await sembrar(12);
    const res = await GET(new Request(base));
    expect(res.status).toBe(200);
    const datos = (await res.json()) as { pedidos: unknown[]; total: number };
    expect(datos.pedidos).toHaveLength(10);
    expect(datos.total).toBe(12);
  });

  test("respeta limite", async () => {
    await sembrar(5);
    const datos = (await (await GET(new Request(base + "?limite=2"))).json()) as { pedidos: { id: number }[] };
    expect(datos.pedidos.map((p) => p.id)).toEqual([1, 2]);
  });

  test("limite inválido: 400 (vacío, cero, 51, letras, decimal, negativo)", async () => {
    for (const valor of ["", "0", "51", "abc", "1.5", "-3"]) {
      const res = await GET(new Request(base + "?limite=" + valor));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "limite inválido" });
    }
  });

  test("limite en los extremos válidos", async () => {
    expect((await GET(new Request(base + "?limite=1"))).status).toBe(200);
    expect((await GET(new Request(base + "?limite=50"))).status).toBe(200);
  });
});
`,
  },
  solution: {
    "/route.ts": `export type Pedido = { id: number; titulo: string; cantidad: number };

let pedidos: Pedido[] = [];
let siguienteId = 1;

/** Solo para los tests. */
export function reiniciar(): void {
  pedidos = [];
  siguienteId = 1;
}

export async function GET(request: Request): Promise<Response> {
  const crudo = new URL(request.url).searchParams.get("limite");
  let limite = 10;
  if (crudo !== null) {
    if (!/^\\d+$/.test(crudo)) return Response.json({ error: "limite inválido" }, { status: 400 });
    limite = Number(crudo);
    if (limite < 1 || limite > 50) return Response.json({ error: "limite inválido" }, { status: 400 });
  }
  return Response.json({ pedidos: pedidos.slice(0, limite), total: pedidos.length });
}

export async function POST(request: Request): Promise<Response> {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const datos = typeof cuerpo === "object" && cuerpo !== null && !Array.isArray(cuerpo) ? (cuerpo as Record<string, unknown>) : {};
  const errores: string[] = [];
  const titulo = typeof datos.titulo === "string" ? datos.titulo.trim() : "";
  if (titulo === "") errores.push("titulo");
  const cantidad = datos.cantidad;
  if (typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad < 1) errores.push("cantidad");
  if (errores.length > 0) return Response.json({ errores }, { status: 422 });
  const pedido: Pedido = { id: siguienteId++, titulo, cantidad: cantidad as number };
  pedidos.push(pedido);
  return Response.json({ pedido }, { status: 201, headers: { Location: "/api/pedidos/" + pedido.id } });
}
`,
  },
  hints: [
    "Lee el cuerpo dentro de un try/catch: request.json() lanza si el JSON es inválido.",
    "Number(\"\") vale 0 y no es NaN: valida la cadena con la expresión regular antes de convertir.",
    "Response.json(datos, { status, headers }) hace el trabajo de serializar y poner el Content-Type.",
  ],
};

// Ejercicio 2: tipar el contexto de un Route Handler (modalidad B: comprobación de tipos con el compilador real).
const tipos: ExerciseDef = {
  id: "rh-tipos-contexto-ruta",
  title: "Tipar el contexto: params es una promesa",
  language: "ts",
  concepts: ["next.route-handlers"],
  instructions: `En Next.js 16, el segundo argumento de un Route Handler dinámico trae \`params\` como una \`Promise\` (la doc ofrece el helper global \`RouteContext\` para tiparlo). Aquí no hay Next, así que escribes tú un equivalente mínimo en \`/tipos.ts\`:

1. Exporta \`type Contexto<P extends Record<string, string | string[]>>\`, un objeto con una propiedad \`params\` cuyo tipo es una \`Promise\` de \`P\`. La restricción impide \`Contexto<{ id: number }>\`: los parámetros de ruta son cadenas o listas de cadenas (los segmentos \`[...slug]\`).
2. Exporta \`async function GET(request: Request, ctx: Contexto<{ id: string }>): Promise<Response>\` que espera \`ctx.params\` y devuelve \`Response.json({ id, url: request.url })\`.

El código tiene que compilar en modo estricto (con la librería \`dom\`, que aporta \`Request\` y \`Response\`). Los tests lo usan desde otro archivo: olvidar el \`await\` debe dar error TS2339, \`Contexto<{ id: number }>\` debe dar TS2344, y no puedes usar \`any\`.`,
  starter: {
    "/tipos.ts": `export type Contexto<P> = { params: P };

export async function GET(request: Request, ctx: Contexto<{ id: string }>) {
  return Response.json({ id: ctx.params.id, url: request.url });
}
`,
  },
  tests: {
    "/tipos.test.ts": `import { GET } from "./tipos";

const opciones = { dom: true } as const;

test("el archivo del alumno compila en modo estricto", async () => {
  await expectNoTypeErrors(studentFiles(), opciones);
});

test("no vale any ni asserts para esquivar el tipo", () => {
  const src = studentFiles()["/tipos.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\bas\\b/);
  expect(src).not.toMatch(/@ts-/);
});

test("params es una Promise: usarlo sin await es un error TS2339", async () => {
  const uso = 'import type { Contexto } from "./tipos"; declare const c: Contexto<{ id: string }>; export const id: string = c.params.id;';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2339, opciones);
});

test("con await se obtiene el tipo de los parámetros", async () => {
  const bien = 'import type { Contexto } from "./tipos"; declare const c: Contexto<{ slug: string[] }>; export async function f() { const { slug } = await c.params; return slug.map((s) => s.toUpperCase()); }';
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": bien }, opciones);
  const mal = 'import type { Contexto } from "./tipos"; declare const c: Contexto<{ id: string }>; export async function f() { const { id } = await c.params; const n: number = id; return n; }';
  await expectTypeError({ ...studentFiles(), "/uso.ts": mal }, 2322, opciones);
});

test("los parámetros solo pueden ser string o string[]: Contexto<{ id: number }> es TS2344", async () => {
  const uso = 'import type { Contexto } from "./tipos"; export type X = Contexto<{ id: number }>;';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2344, opciones);
});

test("GET acepta un contexto con una Promise y rechaza uno con params síncronos", async () => {
  const bien = 'import { GET } from "./tipos"; export const r = GET(new Request("http://x"), { params: Promise.resolve({ id: "1" }) });';
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": bien }, opciones);
  const mal = 'import { GET } from "./tipos"; export const r = GET(new Request("http://x"), { params: { id: "1" } });';
  await expectTypeError({ ...studentFiles(), "/uso.ts": mal }, 2353, opciones);
});

test("GET devuelve la respuesta esperada", async () => {
  const res = await GET(new Request("http://localhost/api/items/42"), { params: Promise.resolve({ id: "42" }) });
  expect(await res.json()).toEqual({ id: "42", url: "http://localhost/api/items/42" });
});
`,
  },
  solution: {
    "/tipos.ts": `export type Contexto<P extends Record<string, string | string[]>> = { params: Promise<P> };

export async function GET(request: Request, ctx: Contexto<{ id: string }>): Promise<Response> {
  const { id } = await ctx.params;
  return Response.json({ id, url: request.url });
}
`,
  },
  hints: [
    "Promise<P> envuelve el tipo de los parámetros; la restricción va en el parámetro de tipo: P extends Record<string, string | string[]>.",
    "Si el tipo de params fuera P (no una Promise), c.params.id compilaría y el test TS2339 fallaría: ese es el error que quieres que el compilador te dé.",
  ],
};

// Ejercicio 3: matcher y decisión del proxy (modalidad A con un modelo propio, simplificado).
const proxy: ExerciseDef = {
  id: "rh-proxy-matcher",
  title: "Matcher y decisión de un proxy",
  language: "ts",
  concepts: ["next.proxy"],
  instructions: `Modelo simplificado del \`proxy.ts\` de Next.js (el sandbox no ejecuta Next.js ni usa \`path-to-regexp\`: aquí cubres solo un subconjunto de patrones, y el emparejamiento es siempre de la ruta completa).

En \`/proxy.ts\`:

**coincide(patron, ruta)**: ruta y patrón se dividen en segmentos por \`/\`. Un segmento literal debe ser idéntico; \`:nombre\` casa con exactamente un segmento; \`:nombre*\` casa con cero o más segmentos y \`:nombre+\` con uno o más (solo van como último segmento del patrón). Ejemplos con el patrón \`/panel/:ruta*\`: casan \`/panel\`, \`/panel/a\` y \`/panel/a/b\`; con \`/panel\` (literal) solo casa \`/panel\`; con \`/otra/:id\` casa \`/otra/7\` pero no \`/otra/7/x\`.

**manejar(peticion, matcher)**: si ningún patrón de \`matcher\` coincide con \`peticion.ruta\`, el proxy NO se ejecuta y la respuesta es \`{ accion: "next", ejecutado: false }\`. Si alguno coincide, se ejecuta y decide: sin cookie \`sesion\` en \`peticion.cookies\`, una ruta que empieza por \`/api/\` responde \`{ accion: "responder", status: 401, ejecutado: true }\` y cualquier otra redirige con \`{ accion: "redirect", destino: "/login?desde=" + encodeURIComponent(ruta), ejecutado: true }\`; con cookie \`sesion\` (con cualquier valor: es un chequeo optimista) responde \`{ accion: "next", ejecutado: true }\`.`,
  starter: {
    "/proxy.ts": `export type Peticion = { ruta: string; cookies: Record<string, string> };
export type Resultado =
  | { accion: "next"; ejecutado: boolean }
  | { accion: "responder"; status: 401; ejecutado: true }
  | { accion: "redirect"; destino: string; ejecutado: true };

export function coincide(patron: string, ruta: string): boolean {
  return patron === ruta;
}

export function manejar(peticion: Peticion, matcher: string[]): Resultado {
  return { accion: "next", ejecutado: false };
}
`,
  },
  tests: {
    "/proxy.test.ts": `import { coincide, manejar } from "./proxy";

describe("coincide", () => {
  test("literales: ruta completa, sin prefijos", () => {
    expect(coincide("/panel", "/panel")).toBe(true);
    expect(coincide("/panel", "/panel/x")).toBe(false);
    expect(coincide("/panel", "/otro/panel")).toBe(false);
    expect(coincide("/", "/")).toBe(true);
    expect(coincide("/", "/x")).toBe(false);
  });

  test(":nombre casa con un solo segmento", () => {
    expect(coincide("/otra/:id", "/otra/7")).toBe(true);
    expect(coincide("/otra/:id", "/otra/7/x")).toBe(false);
    expect(coincide("/otra/:id", "/otra")).toBe(false);
  });

  test(":nombre* casa con cero o más segmentos", () => {
    expect(coincide("/panel/:ruta*", "/panel")).toBe(true);
    expect(coincide("/panel/:ruta*", "/panel/a")).toBe(true);
    expect(coincide("/panel/:ruta*", "/panel/a/b/c")).toBe(true);
    expect(coincide("/panel/:ruta*", "/panelx")).toBe(false);
    expect(coincide("/panel/:ruta*", "/blog/panel")).toBe(false);
  });

  test(":nombre+ casa con uno o más segmentos", () => {
    expect(coincide("/mas/:r+", "/mas")).toBe(false);
    expect(coincide("/mas/:r+", "/mas/a")).toBe(true);
    expect(coincide("/mas/:r+", "/mas/a/b")).toBe(true);
  });
});

describe("manejar", () => {
  const matcher = ["/panel/:ruta*", "/api/secreto"];

  test("fuera del matcher el proxy no se ejecuta, aunque no haya sesión", () => {
    expect(manejar({ ruta: "/api/export", cookies: {} }, matcher)).toEqual({ accion: "next", ejecutado: false });
    expect(manejar({ ruta: "/admin", cookies: {} }, matcher)).toEqual({ accion: "next", ejecutado: false });
  });

  test("dentro del matcher y sin cookie: redirige las páginas y responde 401 a /api/", () => {
    expect(manejar({ ruta: "/panel/facturas", cookies: {} }, matcher)).toEqual({
      accion: "redirect",
      destino: "/login?desde=%2Fpanel%2Ffacturas",
      ejecutado: true,
    });
    expect(manejar({ ruta: "/api/secreto", cookies: {} }, matcher)).toEqual({ accion: "responder", status: 401, ejecutado: true });
  });

  test("con cookie sesion pasa, sea cual sea su valor (chequeo optimista)", () => {
    expect(manejar({ ruta: "/panel", cookies: { sesion: "x" } }, matcher)).toEqual({ accion: "next", ejecutado: true });
    expect(manejar({ ruta: "/panel", cookies: { sesion: "basura-inventada" } }, matcher)).toEqual({ accion: "next", ejecutado: true });
    expect(manejar({ ruta: "/panel", cookies: { tema: "oscuro" } }, matcher).accion).toBe("redirect");
  });

  test("sin matcher que coincida nada se ejecuta", () => {
    expect(manejar({ ruta: "/panel", cookies: {} }, [])).toEqual({ accion: "next", ejecutado: false });
  });
});
`,
  },
  solution: {
    "/proxy.ts": `export type Peticion = { ruta: string; cookies: Record<string, string> };
export type Resultado =
  | { accion: "next"; ejecutado: boolean }
  | { accion: "responder"; status: 401; ejecutado: true }
  | { accion: "redirect"; destino: string; ejecutado: true };

function segmentos(texto: string): string[] {
  return texto.split("/").filter((s) => s !== "");
}

export function coincide(patron: string, ruta: string): boolean {
  const p = segmentos(patron);
  const r = segmentos(ruta);
  const ultimo = p[p.length - 1] ?? "";
  const multiple = ultimo.startsWith(":") && (ultimo.endsWith("*") || ultimo.endsWith("+"));
  const fijos = multiple ? p.slice(0, -1) : p;
  for (let i = 0; i < fijos.length; i++) {
    if (r[i] === undefined) return false;
    if (!fijos[i].startsWith(":") && fijos[i] !== r[i]) return false;
  }
  const resto = r.length - fijos.length;
  if (!multiple) return resto === 0;
  return ultimo.endsWith("*") ? resto >= 0 : resto >= 1;
}

export function manejar(peticion: Peticion, matcher: string[]): Resultado {
  if (!matcher.some((patron) => coincide(patron, peticion.ruta))) return { accion: "next", ejecutado: false };
  if (peticion.cookies.sesion !== undefined) return { accion: "next", ejecutado: true };
  if (peticion.ruta.startsWith("/api/")) return { accion: "responder", status: 401, ejecutado: true };
  return { accion: "redirect", destino: "/login?desde=" + encodeURIComponent(peticion.ruta), ejecutado: true };
}
`,
  },
  hints: [
    "Divide por \"/\" y descarta los segmentos vacíos; así \"/\" queda como lista vacía.",
    "Compara primero los segmentos fijos uno a uno; luego mira cuántos segmentos sobran para decidir entre *, + o exacto.",
    "En manejar, lo primero es preguntar si el proxy se ejecuta; solo después decide qué hace.",
  ],
};

// Ejercicio 4: el proxy no basta, la autorización vive en el handler (modalidad A).
const defensa: ExerciseDef = {
  id: "rh-defensa-en-profundidad",
  title: "El handler no se fía del proxy",
  language: "ts",
  concepts: ["next.proxy", "next.route-handlers"],
  instructions: `El ticket del CSV filtrado: el proxy comprobaba que existiera la cookie \`sesion\`, pero un valor inventado también pasaba. Escribe en \`/handler.ts\` la comprobación que debe vivir en el propio Route Handler.

\`crearHandlerProtegido({ sesiones, rolRequerido, ahora })\` devuelve un handler \`(request: Request) => Promise<Response>\`. \`sesiones\` es un \`Map\` de token a \`{ usuario, rol, expira }\` (\`expira\` es un número de milisegundos, comparable con \`ahora()\`). Orden de comprobaciones:

1. Sin cookie \`sesion\`, con un token que no está en \`sesiones\`, o con una sesión cuyo \`expira\` es menor o igual que \`ahora()\`: 401 con \`{ "error": "no autenticado" }\`.
2. Sesión válida pero con un rol distinto de \`rolRequerido\`: 403 con \`{ "error": "sin permiso" }\`.
3. Todo correcto: 200 con \`{ "usuario": <nombre> }\`.

Ya tienes \`leerCookie\` y \`pasaElProxy\` (la comprobación optimista del proxy). Simplificación declarada: un token es una clave de un \`Map\`; en producción sería una sesión en base de datos o un JWT verificado.`,
  starter: {
    "/handler.ts": `export type Rol = "admin" | "lector";
export type Sesion = { usuario: string; rol: Rol; expira: number };

export function leerCookie(request: Request, nombre: string): string | undefined {
  const cabecera = request.headers.get("cookie") ?? "";
  for (const trozo of cabecera.split(";")) {
    const [clave, ...valor] = trozo.trim().split("=");
    if (clave === nombre) return valor.join("=");
  }
  return undefined;
}

/** El chequeo optimista del proxy: solo mira si la cookie existe. */
export function pasaElProxy(request: Request): boolean {
  return leerCookie(request, "sesion") !== undefined;
}

type Opciones = { sesiones: Map<string, Sesion>; rolRequerido: Rol; ahora: () => number };

export function crearHandlerProtegido(opciones: Opciones): (request: Request) => Promise<Response> {
  return async (request) => {
    return Response.json({ usuario: "desconocido" });
  };
}
`,
  },
  tests: {
    "/handler.test.ts": `import { crearHandlerProtegido, pasaElProxy, type Sesion } from "./handler";

const sesiones = new Map<string, Sesion>([
  ["tok-admin", { usuario: "ana", rol: "admin", expira: 2000 }],
  ["tok-lector", { usuario: "leo", rol: "lector", expira: 2000 }],
  ["tok-caducado", { usuario: "cai", rol: "admin", expira: 1000 }],
]);
const handler = crearHandlerProtegido({ sesiones, rolRequerido: "admin", ahora: () => 1000 });
const con = (cookie?: string) => new Request("http://localhost/api/export", cookie ? { headers: { cookie } } : undefined);

test("sin cookie: 401", async () => {
  const res = await handler(con());
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: "no autenticado" });
});

test("una cookie inventada pasa el chequeo del proxy pero no el del handler", async () => {
  const falsa = con("tema=oscuro; sesion=basura-inventada");
  expect(pasaElProxy(falsa)).toBe(true);
  const res = await handler(falsa);
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: "no autenticado" });
});

test("una sesión caducada (expira <= ahora) es 401", async () => {
  const res = await handler(con("sesion=tok-caducado"));
  expect(res.status).toBe(401);
});

test("una sesión válida con otro rol es 403, no 401", async () => {
  const res = await handler(con("sesion=tok-lector"));
  expect(res.status).toBe(403);
  expect(await res.json()).toEqual({ error: "sin permiso" });
});

test("una sesión válida con el rol correcto es 200", async () => {
  const res = await handler(con("a=1; sesion=tok-admin"));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ usuario: "ana" });
});

test("el reloj se consulta en cada petición", async () => {
  let reloj = 1999;
  const h = crearHandlerProtegido({ sesiones, rolRequerido: "admin", ahora: () => reloj });
  expect((await h(con("sesion=tok-admin"))).status).toBe(200);
  reloj = 2000;
  expect((await h(con("sesion=tok-admin"))).status).toBe(401);
});
`,
  },
  solution: {
    "/handler.ts": `export type Rol = "admin" | "lector";
export type Sesion = { usuario: string; rol: Rol; expira: number };

export function leerCookie(request: Request, nombre: string): string | undefined {
  const cabecera = request.headers.get("cookie") ?? "";
  for (const trozo of cabecera.split(";")) {
    const [clave, ...valor] = trozo.trim().split("=");
    if (clave === nombre) return valor.join("=");
  }
  return undefined;
}

/** El chequeo optimista del proxy: solo mira si la cookie existe. */
export function pasaElProxy(request: Request): boolean {
  return leerCookie(request, "sesion") !== undefined;
}

type Opciones = { sesiones: Map<string, Sesion>; rolRequerido: Rol; ahora: () => number };

export function crearHandlerProtegido(opciones: Opciones): (request: Request) => Promise<Response> {
  return async (request) => {
    const token = leerCookie(request, "sesion");
    const sesion = token === undefined ? undefined : opciones.sesiones.get(token);
    if (sesion === undefined || sesion.expira <= opciones.ahora()) {
      return Response.json({ error: "no autenticado" }, { status: 401 });
    }
    if (sesion.rol !== opciones.rolRequerido) {
      return Response.json({ error: "sin permiso" }, { status: 403 });
    }
    return Response.json({ usuario: sesion.usuario });
  };
}
`,
  },
  hints: [
    "Distingue \"quién eres\" (401) de \"qué puedes hacer\" (403): primero autenticación, luego autorización.",
    "Comprueba la caducidad con la función ahora() en cada petición, no al crear el handler.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [handler, tipos, proxy, defensa];
