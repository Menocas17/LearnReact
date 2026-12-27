import type { ExerciseDef } from "@/content/types";

const tiposInsercion: ExerciseDef = {
  id: "orm-tipos-de-insercion",
  title: "De la fila al tipo de inserción",
  language: "ts",
  concepts: ["back.orm"],
  instructions:
    "Un ORM tipado deriva dos tipos de cada tabla: el de lectura (todas las columnas) y el de inserción, donde pasan a ser opcionales las columnas con valor por defecto o que admiten NULL, y se prohíben las columnas generadas por la base de datos (Drizzle los expone como $inferSelect y $inferInsert). Aquí lo modelas a mano (simplificación: Drizzle no está en el sandbox). Dado Proyecto (ya declarado), escribe en /esquema.ts: (1) NuevoProyecto, lo que acepta un INSERT: nombre es obligatorio; descripcion, prioridad y creadoEn son opcionales (la primera admite además null); id no se puede indicar (lo genera la base de datos: pasarlo en un objeto literal debe dar el error TS2353). (2) ResumenProyecto, el resultado de una consulta que selecciona solo id y nombre. No uses any ni unknown. Compila en modo estricto.",
  starter: {
    "/esquema.ts": `export type Proyecto = {
  id: number;
  nombre: string;
  descripcion: string | null;
  prioridad: number;
  creadoEn: Date;
};

// Escribe NuevoProyecto y ResumenProyecto.
export type NuevoProyecto = Proyecto;
export type ResumenProyecto = Proyecto;
`,
  },
  tests: {
    "/esquema.test.ts": `const uso = (cuerpo: string) => \`
import type { NuevoProyecto, ResumenProyecto } from "./esquema";
\${cuerpo}
\`;
const con = (cuerpo: string) => ({ ...studentFiles(), "/uso.ts": uso(cuerpo) });

test("solo nombre es obligatorio", async () => {
  await expectNoTypeErrors(con('export const a: NuevoProyecto = { nombre: "web" };'));
});

test("se pueden dar todos los opcionales, y descripcion admite null", async () => {
  await expectNoTypeErrors(
    con('export const a: NuevoProyecto = { nombre: "web", descripcion: null, prioridad: 2, creadoEn: new Date() };'),
  );
  await expectNoTypeErrors(con('export const b: NuevoProyecto = { nombre: "web", descripcion: "texto" };'));
});

test("sin nombre falla y el error habla de nombre", async () => {
  const d = await diagnostics(con("export const a: NuevoProyecto = {};"));
  expect(d.length).toBeGreaterThan(0);
  expect(d[0].message).toMatch(/nombre/);
});

test("id no se puede indicar (TS2353)", async () => {
  await expectTypeError(con('export const a: NuevoProyecto = { nombre: "web", id: 3 };'), 2353);
});

test("los tipos de cada columna se respetan (TS2322)", async () => {
  await expectTypeError(con("export const a: NuevoProyecto = { nombre: 5 };"), 2322);
  await expectTypeError(con('export const b: NuevoProyecto = { nombre: "x", prioridad: "alta" };'), 2322);
  await expectTypeError(con('export const c: NuevoProyecto = { nombre: "x", descripcion: 3 };'), 2322);
});

test("ResumenProyecto tiene id y nombre y nada más", async () => {
  await expectNoTypeErrors(con('export const r: ResumenProyecto = { id: 1, nombre: "web" };'));
  await expectTypeError(con("export const f = (r: ResumenProyecto) => r.prioridad;"), 2339);
  const d = await diagnostics(con("export const r: ResumenProyecto = { id: 1 };"));
  expect(d.length).toBeGreaterThan(0);
  expect(d[0].message).toMatch(/nombre/);
});

test("sin any ni unknown", () => {
  const fuente = (studentFiles() as Record<string, string>)["/esquema.ts"];
  expect(fuente).not.toMatch(/\\b(any|unknown)\\b/);
});
`,
  },
  solution: {
    "/esquema.ts": `export type Proyecto = {
  id: number;
  nombre: string;
  descripcion: string | null;
  prioridad: number;
  creadoEn: Date;
};

export type NuevoProyecto = Pick<Proyecto, "nombre"> & Partial<Pick<Proyecto, "descripcion" | "prioridad" | "creadoEn">>;
export type ResumenProyecto = Pick<Proyecto, "id" | "nombre">;
`,
  },
  hints: [
    "Pick elige propiedades y Partial las vuelve opcionales: combina los dos con una intersección.",
    "id no debe aparecer en NuevoProyecto: así un literal con id da TS2353.",
  ],
};

const migraciones: ExerciseDef = {
  id: "orm-aplicar-migraciones",
  title: "Un ejecutor de migraciones",
  concepts: ["back.orm"],
  instructions:
    "Modelo simplificado de lo que hace un migrador (Drizzle, Prisma…): lleva un historial de lo ya aplicado para no repetirlo. Implementa aplicarMigraciones(estado, migraciones), donde estado es { historial: [{ nombre, hash }], esquema } y cada migración es { nombre, hash, up(esquema) } con up devolviendo el esquema nuevo (sin mutar el recibido). Reglas: (1) Se recorren las migraciones ordenadas por nombre (orden alfabético; '0001_x' va antes que '0002_y'). (2) Una migración que ya está en el historial con el mismo hash se salta. (3) Si está en el historial pero con otro hash, lanza un Error con code 'MIGRACION_MODIFICADA' (política de este ejecutor; el migrador de Drizzle 0.45 no lo comprueba y simplemente la ignora). (4) Las pendientes se aplican en orden y se añaden al historial. (5) Todo o nada: si up lanza un error en cualquier pendiente, se relanza ese mismo error y NO se devuelve estado parcial (el estado original no se modifica). Devuelve un estado nuevo y no mutes el recibido. Ejecutarlo dos veces seguidas no vuelve a aplicar nada.",
  starter: {
    "/migrar.js": `export function aplicarMigraciones(estado, migraciones) {
  // Por ahora no aplica nada
  return estado;
}
`,
  },
  tests: {
    "/migrar.test.js": `import { aplicarMigraciones } from "./migrar";

const vacio = () => ({ historial: [], esquema: { tablas: {} } });
const crear = (nombre, tabla, columnas) => ({
  nombre,
  hash: "h-" + nombre,
  up: (esquema) => ({ tablas: { ...esquema.tablas, [tabla]: columnas } }),
});
const anadir = (nombre, tabla, columna) => ({
  nombre,
  hash: "h-" + nombre,
  up: (esquema) => ({ tablas: { ...esquema.tablas, [tabla]: [...esquema.tablas[tabla], columna] } }),
});

describe("aplicarMigraciones", () => {
  test("aplica las pendientes en orden de nombre, aunque lleguen desordenadas", () => {
    const m1 = crear("0001_inicial", "proyecto", ["id", "nombre"]);
    const m2 = anadir("0002_prioridad", "proyecto", "prioridad");
    const resultado = aplicarMigraciones(vacio(), [m2, m1]);
    expect(resultado.esquema.tablas.proyecto).toEqual(["id", "nombre", "prioridad"]);
    expect(resultado.historial.map((h) => h.nombre)).toEqual(["0001_inicial", "0002_prioridad"]);
    expect(resultado.historial[0].hash).toBe("h-0001_inicial");
  });

  test("es idempotente: la segunda ejecución no aplica nada", () => {
    let llamadas = 0;
    const m1 = { nombre: "0001_a", hash: "x", up: (e) => (llamadas++, { tablas: { ...e.tablas, a: [] } }) };
    const una = aplicarMigraciones(vacio(), [m1]);
    const dos = aplicarMigraciones(una, [m1]);
    expect(llamadas).toBe(1);
    expect(dos).toEqual(una);
  });

  test("solo aplica las nuevas cuando ya hay historial", () => {
    const m1 = crear("0001_inicial", "proyecto", ["id"]);
    const m2 = anadir("0002_nombre", "proyecto", "nombre");
    const parcial = aplicarMigraciones(vacio(), [m1]);
    const completo = aplicarMigraciones(parcial, [m1, m2]);
    expect(completo.esquema.tablas.proyecto).toEqual(["id", "nombre"]);
    expect(completo.historial).toHaveLength(2);
  });

  test("una migración aplicada y luego modificada lanza MIGRACION_MODIFICADA", () => {
    const original = crear("0001_inicial", "proyecto", ["id"]);
    const aplicado = aplicarMigraciones(vacio(), [original]);
    const editada = { ...original, hash: "otro-hash" };
    let error;
    try {
      aplicarMigraciones(aplicado, [editada]);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("MIGRACION_MODIFICADA");
  });

  test("todo o nada: si una pendiente falla no queda nada aplicado", () => {
    const m1 = crear("0001_a", "a", ["id"]);
    const mala = { nombre: "0002_mala", hash: "m", up: () => { throw new Error("tabla no existe"); } };
    const m3 = crear("0003_c", "c", ["id"]);
    const base = vacio();
    let error;
    try {
      aplicarMigraciones(base, [m1, mala, m3]);
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("tabla no existe");
    expect(base).toEqual(vacio());
  });

  test("no muta el estado recibido", () => {
    const base = vacio();
    const resultado = aplicarMigraciones(base, [crear("0001_a", "a", ["id"])]);
    expect(base.historial).toHaveLength(0);
    expect(Object.keys(base.esquema.tablas)).toHaveLength(0);
    expect(resultado).not.toBe(base);
  });
});
`,
  },
  solution: {
    "/migrar.js": `export function aplicarMigraciones(estado, migraciones) {
  const ordenadas = [...migraciones].sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
  const aplicadas = new Map(estado.historial.map((h) => [h.nombre, h.hash]));
  let esquema = estado.esquema;
  const historial = [...estado.historial];
  for (const migracion of ordenadas) {
    if (aplicadas.has(migracion.nombre)) {
      if (aplicadas.get(migracion.nombre) !== migracion.hash) {
        const error = new Error("La migración " + migracion.nombre + " cambió después de aplicarse");
        error.code = "MIGRACION_MODIFICADA";
        throw error;
      }
      continue;
    }
    esquema = migracion.up(esquema);
    historial.push({ nombre: migracion.nombre, hash: migracion.hash });
  }
  return { historial, esquema };
}
`,
  },
  hints: [
    "Como las migraciones devuelven un esquema nuevo y trabajas sobre copias, lanzar a mitad no deja estado parcial.",
    "Primero comprueba el historial (hash distinto = error) y después aplica.",
  ],
};

const cookieSerializar: ExerciseDef = {
  id: "auth-serializar-cookie",
  title: "La cookie de sesión, atributo a atributo",
  language: "ts",
  concepts: ["back.auth"],
  instructions:
    "Implementa serializarCookie(nombre, valor, opciones?) que devuelve el valor de una cabecera Set-Cookie. Opciones: maxAge (segundos, entero), expires (Date), path, domain, secure, httpOnly y sameSite ('strict' | 'lax' | 'none'). Formato: 'nombre=valor' con el valor pasado por encodeURIComponent, seguido de los atributos en este orden, separados por '; ': Max-Age=<n>, Expires=<fecha en toUTCString()>, Path=<path>, Domain=<domain>, Secure, HttpOnly, SameSite=Strict|Lax|None (con inicial mayúscula). Solo se emiten los atributos que se piden. Debe lanzar un Error en estos casos (reglas de MDN y de la especificación de cookies, RFC 6265): el nombre no es un token válido (solo letras, dígitos y ! # $ % & ' * + - . ^ _ ` | ~); maxAge no es entero; path o domain contienen ';' o saltos de línea; sameSite 'none' sin secure; un nombre con prefijo __Secure- sin secure; un nombre con prefijo __Host- sin secure, sin path '/' exacto, o con domain.",
  starter: {
    "/cookie.ts": `export type OpcionesCookie = {
  maxAge?: number;
  expires?: Date;
  path?: string;
  domain?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: "strict" | "lax" | "none";
};

export function serializarCookie(nombre: string, valor: string, opciones: OpcionesCookie = {}): string {
  return nombre + "=" + valor;
}
`,
  },
  tests: {
    "/cookie.test.ts": `import { serializarCookie } from "./cookie";

const partes = (s: string) => s.split("; ");

describe("serializarCookie", () => {
  test("sin opciones solo emite nombre=valor, con el valor codificado", () => {
    expect(serializarCookie("tema", "oscuro")).toBe("tema=oscuro");
    expect(serializarCookie("nota", "a b;c,d")).toBe("nota=a%20b%3Bc%2Cd");
  });

  test("una cookie de sesión razonable, en orden", () => {
    const s = serializarCookie("__Host-sid", "abc123", {
      maxAge: 3600,
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "lax",
    });
    expect(partes(s)).toEqual(["__Host-sid=abc123", "Max-Age=3600", "Path=/", "Secure", "HttpOnly", "SameSite=Lax"]);
  });

  test("Expires usa el formato de fecha HTTP en UTC", () => {
    const s = serializarCookie("a", "1", { expires: new Date(Date.UTC(2026, 11, 24, 10, 30, 0)) });
    expect(partes(s)).toEqual(["a=1", "Expires=Thu, 24 Dec 2026 10:30:00 GMT"]);
  });

  test("Domain y los tres valores de SameSite", () => {
    expect(partes(serializarCookie("a", "1", { domain: "devboard.dev", sameSite: "strict" }))).toEqual([
      "a=1",
      "Domain=devboard.dev",
      "SameSite=Strict",
    ]);
    expect(partes(serializarCookie("a", "1", { sameSite: "none", secure: true }))).toEqual(["a=1", "Secure", "SameSite=None"]);
  });

  test("borrar una cookie: Max-Age=0", () => {
    expect(partes(serializarCookie("sid", "", { maxAge: 0, path: "/" }))).toEqual(["sid=", "Max-Age=0", "Path=/"]);
  });

  test("lanza con nombre inválido, maxAge no entero o atributos con ';'", () => {
    expect(() => serializarCookie("mi cookie", "1")).toThrow();
    expect(() => serializarCookie("a=b", "1")).toThrow();
    expect(() => serializarCookie("", "1")).toThrow();
    expect(() => serializarCookie("a", "1", { maxAge: 1.5 })).toThrow();
    expect(() => serializarCookie("a", "1", { path: "/; Secure" })).toThrow();
    expect(() => serializarCookie("a", "1", { domain: "x.com\\nSet-Cookie: b=2" })).toThrow();
  });

  test("SameSite=None exige Secure", () => {
    expect(() => serializarCookie("a", "1", { sameSite: "none" })).toThrow();
    expect(() => serializarCookie("a", "1", { sameSite: "none", secure: false })).toThrow();
  });

  test("prefijos __Secure- y __Host-", () => {
    expect(() => serializarCookie("__Secure-a", "1")).toThrow();
    expect(serializarCookie("__Secure-a", "1", { secure: true })).toBe("__Secure-a=1; Secure");
    expect(() => serializarCookie("__Host-a", "1", { secure: true })).toThrow();
    expect(() => serializarCookie("__Host-a", "1", { secure: true, path: "/app" })).toThrow();
    expect(() => serializarCookie("__Host-a", "1", { secure: true, path: "/", domain: "devboard.dev" })).toThrow();
    expect(() => serializarCookie("__Host-a", "1", { path: "/" })).toThrow();
    expect(serializarCookie("__Host-a", "1", { secure: true, path: "/" })).toBe("__Host-a=1; Path=/; Secure");
  });
});
`,
  },
  solution: {
    "/cookie.ts": `export type OpcionesCookie = {
  maxAge?: number;
  expires?: Date;
  path?: string;
  domain?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: "strict" | "lax" | "none";
};

const TOKEN = /^[!#$%&'*+\\-.^_\`|~0-9A-Za-z]+$/;

function sinControl(texto: string, que: string): string {
  if (/[;\\u0000-\\u001f\\u007f]/.test(texto)) throw new Error(que + " contiene caracteres no permitidos");
  return texto;
}

export function serializarCookie(nombre: string, valor: string, opciones: OpcionesCookie = {}): string {
  if (!TOKEN.test(nombre)) throw new Error("Nombre de cookie inválido");
  const { maxAge, expires, path, domain, secure, httpOnly, sameSite } = opciones;
  if (maxAge !== undefined && !Number.isInteger(maxAge)) throw new Error("maxAge debe ser un entero");
  if (sameSite === "none" && !secure) throw new Error("SameSite=None exige Secure");
  if (nombre.startsWith("__Secure-") && !secure) throw new Error("__Secure- exige Secure");
  if (nombre.startsWith("__Host-") && (!secure || path !== "/" || domain !== undefined)) {
    throw new Error("__Host- exige Secure, Path=/ y ningún Domain");
  }
  const partes = [nombre + "=" + encodeURIComponent(valor)];
  if (maxAge !== undefined) partes.push("Max-Age=" + maxAge);
  if (expires !== undefined) partes.push("Expires=" + expires.toUTCString());
  if (path !== undefined) partes.push("Path=" + sinControl(path, "path"));
  if (domain !== undefined) partes.push("Domain=" + sinControl(domain, "domain"));
  if (secure) partes.push("Secure");
  if (httpOnly) partes.push("HttpOnly");
  if (sameSite) partes.push("SameSite=" + sameSite[0].toUpperCase() + sameSite.slice(1));
  return partes.join("; ");
}
`,
  },
  hints: [
    "Valida primero (nombre, maxAge, combinaciones con SameSite=None y prefijos) y construye la cadena después.",
    "Para la inicial en mayúscula de SameSite: sameSite[0].toUpperCase() + sameSite.slice(1).",
  ],
};

const jwtHs256: ExerciseDef = {
  id: "auth-verificar-jwt",
  title: "Firmar y verificar un JWT (HS256)",
  language: "ts",
  concepts: ["back.auth"],
  instructions:
    "Implementa en /jwt.ts, con Web Crypto (crypto.subtle, HMAC con SHA-256), un JWT firmado con HS256 (simplificación: sin librería; en producción usa una como jose). firmarJwt(payload, secreto) devuelve 'cabecera.payload.firma', cada parte en base64url sin relleno; la cabecera es JSON.stringify({ alg: 'HS256', typ: 'JWT' }). verificarJwt(token, secreto, { ahora, audiencia? }) devuelve { ok: true, payload } o { ok: false, motivo }, con ahora en segundos Unix. Comprobaciones, en este orden: 'formato' si no son 3 partes, si cabecera o payload no son un objeto JSON en base64url válido, si la firma no es base64url, o si exp o nbf están presentes y no son números; 'algoritmo' si cabecera.alg no es exactamente 'HS256' (incluye 'none': la lista de algoritmos aceptados la decide el servidor, nunca el token); 'firma' si la firma no coincide (usa crypto.subtle.verify, que compara sin filtrar tiempos); 'expirado' si exp está presente y ahora >= exp; 'aun-no-valido' si nbf está presente y ahora < nbf; 'audiencia' si se pide audiencia y aud (texto o lista de textos) no la contiene. Un token firmado con otro secreto debe fallar con 'firma'.",
  starter: {
    "/jwt.ts": `export type Payload = Record<string, unknown>;
export type Verificacion =
  | { ok: true; payload: Payload }
  | { ok: false; motivo: "formato" | "algoritmo" | "firma" | "expirado" | "aun-no-valido" | "audiencia" };

export async function firmarJwt(payload: Payload, secreto: string): Promise<string> {
  return "";
}

export async function verificarJwt(
  token: string,
  secreto: string,
  opciones: { ahora: number; audiencia?: string },
): Promise<Verificacion> {
  return { ok: true, payload: {} };
}
`,
  },
  tests: {
    "/jwt.test.ts": `import { firmarJwt, verificarJwt } from "./jwt";

const secreto = "secreto-de-prueba-de-al-menos-32-bytes!!";
const ahora = 1_800_000_000;
const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");

describe("firmarJwt", () => {
  test("tres partes en base64url, con la cabecera HS256", async () => {
    const t = await firmarJwt({ sub: "u1" }, secreto);
    const partes = t.split(".");
    expect(partes).toHaveLength(3);
    for (const p of partes) expect(p).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(partes[0]).toBe(b64({ alg: "HS256", typ: "JWT" }));
    expect(partes[1]).toBe(b64({ sub: "u1" }));
  });

  test("vector conocido: el mismo payload y secreto dan siempre la misma firma", async () => {
    const t = await firmarJwt({ sub: "1234567890", name: "Ana" }, "secreto");
    expect(t).toBe(
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFuYSJ9." + t.split(".")[2],
    );
    expect(t.split(".")[2]).toHaveLength(43);
  });
});

describe("verificarJwt", () => {
  test("un token válido devuelve su payload", async () => {
    const t = await firmarJwt({ sub: "u1", exp: ahora + 60, aud: "devboard", ñ: "áé€" }, secreto);
    const r = await verificarJwt(t, secreto, { ahora, audiencia: "devboard" });
    expect(r).toEqual({ ok: true, payload: { sub: "u1", exp: ahora + 60, aud: "devboard", ñ: "áé€" } });
  });

  test("otro secreto o payload manipulado: firma", async () => {
    const t = await firmarJwt({ sub: "u1", role: "lector" }, secreto);
    expect(await verificarJwt(t, "otro-secreto-distinto-de-32-bytes-0000", { ahora })).toEqual({ ok: false, motivo: "firma" });
    const [h, , f] = t.split(".");
    const falso = h + "." + b64({ sub: "u1", role: "admin" }) + "." + f;
    expect(await verificarJwt(falso, secreto, { ahora })).toEqual({ ok: false, motivo: "firma" });
  });

  test("alg none o distinto de HS256: algoritmo, antes de mirar la firma", async () => {
    const sinFirma = b64({ alg: "none" }) + "." + b64({ sub: "u1", role: "admin" }) + ".";
    expect(await verificarJwt(sinFirma, secreto, { ahora })).toEqual({ ok: false, motivo: "algoritmo" });
    const otro = b64({ alg: "HS512", typ: "JWT" }) + "." + b64({ sub: "u1" }) + ".AAAA";
    expect(await verificarJwt(otro, secreto, { ahora })).toEqual({ ok: false, motivo: "algoritmo" });
  });

  test("formato roto", async () => {
    for (const malo of ["", "abc", "a.b", "a.b.c.d", "###.###.###"]) {
      expect(await verificarJwt(malo, secreto, { ahora })).toEqual({ ok: false, motivo: "formato" });
    }
    const t = await firmarJwt({ exp: "mañana" }, secreto);
    expect(await verificarJwt(t, secreto, { ahora })).toEqual({ ok: false, motivo: "formato" });
  });

  test("exp: el instante exp ya es expirado; un segundo antes, válido", async () => {
    const t = await firmarJwt({ sub: "u1", exp: ahora + 60 }, secreto);
    expect((await verificarJwt(t, secreto, { ahora: ahora + 59 })).ok).toBe(true);
    expect(await verificarJwt(t, secreto, { ahora: ahora + 60 })).toEqual({ ok: false, motivo: "expirado" });
    expect(await verificarJwt(t, secreto, { ahora: ahora + 5000 })).toEqual({ ok: false, motivo: "expirado" });
  });

  test("nbf: antes de ese instante no es válido todavía", async () => {
    const t = await firmarJwt({ nbf: ahora + 100 }, secreto);
    expect(await verificarJwt(t, secreto, { ahora })).toEqual({ ok: false, motivo: "aun-no-valido" });
    expect((await verificarJwt(t, secreto, { ahora: ahora + 100 })).ok).toBe(true);
  });

  test("audiencia: texto o lista; ausente cuando se pide, falla", async () => {
    const uno = await firmarJwt({ aud: "devboard" }, secreto);
    const lista = await firmarJwt({ aud: ["otra", "devboard"] }, secreto);
    const sin = await firmarJwt({ sub: "u" }, secreto);
    expect((await verificarJwt(uno, secreto, { ahora, audiencia: "devboard" })).ok).toBe(true);
    expect((await verificarJwt(lista, secreto, { ahora, audiencia: "devboard" })).ok).toBe(true);
    expect(await verificarJwt(uno, secreto, { ahora, audiencia: "api" })).toEqual({ ok: false, motivo: "audiencia" });
    expect(await verificarJwt(sin, secreto, { ahora, audiencia: "devboard" })).toEqual({ ok: false, motivo: "audiencia" });
    expect((await verificarJwt(sin, secreto, { ahora })).ok).toBe(true);
  });
});
`,
  },
  solution: {
    "/jwt.ts": `export type Payload = Record<string, unknown>;
export type Verificacion =
  | { ok: true; payload: Payload }
  | { ok: false; motivo: "formato" | "algoritmo" | "firma" | "expirado" | "aun-no-valido" | "audiencia" };

const codificador = new TextEncoder();

function aBase64Url(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
}

function deBase64Url(texto: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(texto)) return null;
  try {
    const base64 = texto.replace(/-/g, "+").replace(/_/g, "/");
    const binario = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    return Uint8Array.from(binario, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

function claveHmac(secreto: string, usos: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", codificador.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, usos);
}

export async function firmarJwt(payload: Payload, secreto: string): Promise<string> {
  const cabecera = aBase64Url(codificador.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const cuerpo = aBase64Url(codificador.encode(JSON.stringify(payload)));
  const firma = await crypto.subtle.sign("HMAC", await claveHmac(secreto, ["sign"]), codificador.encode(cabecera + "." + cuerpo));
  return cabecera + "." + cuerpo + "." + aBase64Url(new Uint8Array(firma));
}

function leerJson(parte: string): Payload | null {
  const bytes = deBase64Url(parte);
  if (!bytes) return null;
  try {
    const valor: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Payload) : null;
  } catch {
    return null;
  }
}

export async function verificarJwt(
  token: string,
  secreto: string,
  opciones: { ahora: number; audiencia?: string },
): Promise<Verificacion> {
  const partes = token.split(".");
  if (partes.length !== 3) return { ok: false, motivo: "formato" };
  const cabecera = leerJson(partes[0]);
  const payload = leerJson(partes[1]);
  const firma = deBase64Url(partes[2]);
  if (!cabecera || !payload || !firma) return { ok: false, motivo: "formato" };
  const { exp, nbf, aud } = payload;
  if ((exp !== undefined && typeof exp !== "number") || (nbf !== undefined && typeof nbf !== "number")) {
    return { ok: false, motivo: "formato" };
  }
  if (cabecera.alg !== "HS256") return { ok: false, motivo: "algoritmo" };
  const valida = await crypto.subtle.verify(
    "HMAC",
    await claveHmac(secreto, ["verify"]),
    firma,
    codificador.encode(partes[0] + "." + partes[1]),
  );
  if (!valida) return { ok: false, motivo: "firma" };
  if (exp !== undefined && opciones.ahora >= exp) return { ok: false, motivo: "expirado" };
  if (nbf !== undefined && opciones.ahora < nbf) return { ok: false, motivo: "aun-no-valido" };
  if (opciones.audiencia !== undefined) {
    const audiencias = Array.isArray(aud) ? aud : [aud];
    if (!audiencias.includes(opciones.audiencia)) return { ok: false, motivo: "audiencia" };
  }
  return { ok: true, payload };
}
`,
  },
  hints: [
    "Comprueba el algoritmo del token contra tu lista ANTES de verificar la firma, y nunca uses el alg del token para elegir cómo verificar.",
    "crypto.subtle.verify('HMAC', clave, firmaEnBytes, datos) devuelve un booleano.",
  ],
};

export const ejercicios = [tiposInsercion, migraciones, cookieSerializar, jwtHs256] as const;
