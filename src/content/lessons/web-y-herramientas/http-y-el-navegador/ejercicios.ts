import type { ExerciseDef } from "@/content/types";

const urls: ExerciseDef = {
  id: "http-url-construir-leer",
  title: "Construir y leer URLs sin concatenar cadenas",
  concepts: ["web.http"],
  instructions:
    "El buscador de la tienda tiene un bug: `q=a b&c` rompe la consulta porque alguien concatenó cadenas a mano. Implementa dos funciones con las clases URL y URLSearchParams. `buildUrl(base, ruta, params)` devuelve el URL completo como cadena: resuelve `ruta` contra `base` y añade cada parámetro con `append`; ignora los valores `null` o `undefined` y, si el valor es un array, repite la clave una vez por elemento (los valores se convierten a cadena). `readQuery(url)` devuelve un objeto con la consulta: una clave que aparece una vez da una cadena y una clave repetida da un array con todos sus valores, en orden.",
  starter: {
    "/url.js": `export function buildUrl(base, ruta, params = {}) {
  const consulta = Object.entries(params)
    .map(([clave, valor]) => clave + "=" + valor)
    .join("&");
  return base + ruta + "?" + consulta;
}

export function readQuery(url) {
  return Object.fromEntries(new URL(url).searchParams);
}
`,
  },
  tests: {
    "/url.test.js": `import { buildUrl, readQuery } from "./url";

describe("buildUrl", () => {
  test("resuelve la ruta contra la base y añade la consulta", () => {
    expect(buildUrl("https://api.shop.test", "/v1/pedidos", { estado: "abierto", pagina: 2 })).toBe(
      "https://api.shop.test/v1/pedidos?estado=abierto&pagina=2",
    );
  });

  test("codifica los caracteres especiales (el espacio como +)", () => {
    const url = buildUrl("https://api.shop.test", "/buscar", { q: "a b&c" });
    expect(url).toBe("https://api.shop.test/buscar?q=a+b%26c");
  });

  test("ignora null y undefined", () => {
    const url = buildUrl("https://api.shop.test", "/v1/pedidos", { a: null, b: undefined, c: "1" });
    expect(url).toBe("https://api.shop.test/v1/pedidos?c=1");
  });

  test("un array repite la clave", () => {
    const url = buildUrl("https://api.shop.test", "/v1/pedidos", { etiqueta: ["rojo", "azul"] });
    expect(url).toBe("https://api.shop.test/v1/pedidos?etiqueta=rojo&etiqueta=azul");
  });

  test("sin parámetros no deja un ? colgando", () => {
    expect(buildUrl("https://api.shop.test", "/v1/pedidos")).toBe("https://api.shop.test/v1/pedidos");
  });

  test("una ruta con barra inicial sustituye la ruta de la base", () => {
    expect(buildUrl("https://a.test/api", "/v1/x", {})).toBe("https://a.test/v1/x");
  });
});

describe("readQuery", () => {
  test("una clave simple da una cadena", () => {
    expect(readQuery("https://a.test/?estado=abierto&pagina=2")).toEqual({ estado: "abierto", pagina: "2" });
  });

  test("una clave repetida da un array con todos los valores en orden", () => {
    expect(readQuery("https://a.test/?e=rojo&e=azul&e=verde&x=1")).toEqual({
      e: ["rojo", "azul", "verde"],
      x: "1",
    });
  });

  test("decodifica + y %XX", () => {
    expect(readQuery("https://a.test/?q=a+b%26c")).toEqual({ q: "a b&c" });
  });

  test("sin consulta devuelve un objeto vacío", () => {
    expect(readQuery("https://a.test/ruta")).toEqual({});
  });
});
`,
  },
  solution: {
    "/url.js": `export function buildUrl(base, ruta, params = {}) {
  const url = new URL(ruta, base);
  for (const [clave, valor] of Object.entries(params)) {
    if (valor == null) continue;
    for (const item of Array.isArray(valor) ? valor : [valor]) {
      url.searchParams.append(clave, String(item));
    }
  }
  return url.toString();
}

export function readQuery(url) {
  const resultado = {};
  for (const [clave, valor] of new URL(url).searchParams) {
    if (!Object.hasOwn(resultado, clave)) resultado[clave] = valor;
    else if (Array.isArray(resultado[clave])) resultado[clave].push(valor);
    else resultado[clave] = [resultado[clave], valor];
  }
  return resultado;
}
`,
  },
  hints: [
    "new URL(ruta, base) hace la resolución relativa; después url.searchParams.append añade cada par ya codificado.",
    "Para los arrays, recorre `Array.isArray(valor) ? valor : [valor]` y haz un append por elemento.",
    "En readQuery, itera `new URL(url).searchParams` con for...of: te da pares [clave, valor] en orden. Si la clave ya existe, conviértela en array.",
  ],
};

const cookies: ExerciseDef = {
  id: "http-cookies-parsear",
  title: "Parsear Set-Cookie y construir la cabecera Cookie",
  concepts: ["web.http"],
  instructions:
    "El navegador envía una cookie en la cabecera `Cookie`, pero los atributos solo viajan en `Set-Cookie`. Implementa tres funciones. `parseSetCookie(cabecera)` recibe algo como `sesion=abc==; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax` y devuelve `{ name, value, path, domain, maxAge, expires, secure, httpOnly, sameSite }`: el primer par es nombre y valor (el valor puede contener `=`), `secure` y `httpOnly` son booleanos (false si faltan), `maxAge` es un número y el resto de atributos ausentes quedan `undefined`. `cookieHeader(lista)` recibe objetos `{ name, value }` y devuelve la cabecera `Cookie`: pares `nombre=valor` separados por punto y coma y espacio. `lifetimeSeconds(cookie, ahoraMs)` devuelve `null` para una cookie de sesión (sin `maxAge` ni `expires`); si hay `maxAge`, ese valor manda aunque haya también `expires` (los valores cero o negativos dan 0); si solo hay `expires`, los segundos que faltan hasta esa fecha (mínimo 0, redondeando hacia abajo).",
  starter: {
    "/cookies.js": `export function parseSetCookie(cabecera) {
  const [name, value] = cabecera.split(";")[0].split("=");
  return { name, value, secure: false, httpOnly: false };
}

export function cookieHeader(lista) {
  return lista.map((c) => c.name + "=" + c.value).join(";");
}

export function lifetimeSeconds(cookie, ahoraMs) {
  return null;
}
`,
  },
  tests: {
    "/cookies.test.js": `import { parseSetCookie, cookieHeader, lifetimeSeconds } from "./cookies";

describe("parseSetCookie", () => {
  test("nombre, valor y atributos habituales", () => {
    const c = parseSetCookie("sesion=abc123; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax");
    expect(c.name).toBe("sesion");
    expect(c.value).toBe("abc123");
    expect(c.path).toBe("/");
    expect(c.maxAge).toBe(3600);
    expect(c.httpOnly).toBe(true);
    expect(c.secure).toBe(true);
    expect(c.sameSite).toBe("Lax");
  });

  test("el valor puede contener =", () => {
    const c = parseSetCookie("token=abc==; Path=/");
    expect(c.name).toBe("token");
    expect(c.value).toBe("abc==");
  });

  test("lo que falta queda sin definir o en false", () => {
    const c = parseSetCookie("tema=oscuro");
    expect(c.value).toBe("oscuro");
    expect(c.secure).toBe(false);
    expect(c.httpOnly).toBe(false);
    expect(c.maxAge).toBeUndefined();
    expect(c.path).toBeUndefined();
    expect(c.sameSite).toBeUndefined();
  });

  test("domain y expires se guardan como texto", () => {
    const c = parseSetCookie("a=1; Domain=example.com; Expires=Wed, 21 Oct 2015 07:28:00 GMT");
    expect(c.domain).toBe("example.com");
    expect(c.expires).toBe("Wed, 21 Oct 2015 07:28:00 GMT");
  });

  test("tolera espacios y mayúsculas distintas en los nombres de atributo", () => {
    const c = parseSetCookie("a=1;  path=/x ;httponly; max-age=60");
    expect(c.path).toBe("/x");
    expect(c.httpOnly).toBe(true);
    expect(c.maxAge).toBe(60);
  });
});

describe("cookieHeader", () => {
  test("une los pares con punto y coma y espacio", () => {
    expect(cookieHeader([{ name: "a", value: "1" }, { name: "b", value: "2" }])).toBe("a=1; b=2");
  });

  test("no incluye atributos aunque el objeto los tenga", () => {
    expect(cookieHeader([{ name: "a", value: "1", path: "/", httpOnly: true }])).toBe("a=1");
  });

  test("lista vacía, cadena vacía", () => {
    expect(cookieHeader([])).toBe("");
  });
});

describe("lifetimeSeconds", () => {
  const ahora = Date.UTC(2030, 0, 1, 0, 0, 0);

  test("sin maxAge ni expires es una cookie de sesión", () => {
    expect(lifetimeSeconds({ name: "a", value: "1" }, ahora)).toBeNull();
  });

  test("usa maxAge", () => {
    expect(lifetimeSeconds({ maxAge: 3600 }, ahora)).toBe(3600);
  });

  test("maxAge tiene prioridad sobre expires", () => {
    const expires = new Date(ahora + 999_000).toUTCString();
    expect(lifetimeSeconds({ maxAge: 60, expires }, ahora)).toBe(60);
  });

  test("maxAge cero o negativo expira ya", () => {
    expect(lifetimeSeconds({ maxAge: 0 }, ahora)).toBe(0);
    expect(lifetimeSeconds({ maxAge: -5 }, ahora)).toBe(0);
  });

  test("con solo expires cuenta los segundos que faltan", () => {
    const expires = new Date(ahora + 90_500).toUTCString();
    expect(lifetimeSeconds({ expires }, ahora)).toBe(90);
  });

  test("un expires en el pasado da 0", () => {
    const expires = new Date(ahora - 10_000).toUTCString();
    expect(lifetimeSeconds({ expires }, ahora)).toBe(0);
  });
});
`,
  },
  solution: {
    "/cookies.js": `export function parseSetCookie(cabecera) {
  const [par, ...atributos] = cabecera.split(";").map((trozo) => trozo.trim());
  const igual = par.indexOf("=");
  const cookie = {
    name: par.slice(0, igual),
    value: par.slice(igual + 1),
    path: undefined,
    domain: undefined,
    maxAge: undefined,
    expires: undefined,
    secure: false,
    httpOnly: false,
    sameSite: undefined,
  };
  for (const atributo of atributos) {
    const i = atributo.indexOf("=");
    const clave = (i === -1 ? atributo : atributo.slice(0, i)).trim().toLowerCase();
    const valor = i === -1 ? "" : atributo.slice(i + 1).trim();
    if (clave === "path") cookie.path = valor;
    else if (clave === "domain") cookie.domain = valor;
    else if (clave === "max-age") cookie.maxAge = Number(valor);
    else if (clave === "expires") cookie.expires = valor;
    else if (clave === "secure") cookie.secure = true;
    else if (clave === "httponly") cookie.httpOnly = true;
    else if (clave === "samesite") cookie.sameSite = valor;
  }
  return cookie;
}

export function cookieHeader(lista) {
  return lista.map((c) => c.name + "=" + c.value).join("; ");
}

export function lifetimeSeconds(cookie, ahoraMs) {
  if (cookie.maxAge !== undefined) return Math.max(0, cookie.maxAge);
  if (cookie.expires !== undefined) {
    return Math.max(0, Math.floor((Date.parse(cookie.expires) - ahoraMs) / 1000));
  }
  return null;
}
`,
  },
  hints: [
    "Parte la cabecera por ';' y recorta cada trozo. El primer trozo es el par nombre=valor: busca el PRIMER '=' con indexOf, no uses split('=').",
    "Cada atributo puede venir con valor (Path=/) o sin él (Secure). Normaliza el nombre con toLowerCase().",
    "En lifetimeSeconds comprueba primero maxAge (si no es undefined), después expires, y por último devuelve null.",
  ],
};

const cache: ExerciseDef = {
  id: "http-cache-control-decidir",
  title: "Leer Cache-Control y decidir qué hace la caché",
  concepts: ["web.http"],
  instructions:
    "Para entender el ticket del deploy, simula la decisión de una caché. `parseCacheControl(cabecera)` devuelve `{ maxAge, noCache, noStore, immutable, private, public }` (booleanos false si faltan; `maxAge` es un número o `undefined`; ignora un `max-age` que no sea un entero; no distingas mayúsculas). `decideCache(cabecera, edad)` devuelve `{ accion, restante }` según estas reglas por orden: con `no-store` → `accion: \"no-guardar\"`; con `no-cache` → `\"revalidar\"`; con `max-age` → `\"usar\"` si `edad` es menor que `maxAge` (y `restante = maxAge - edad`), o `\"revalidar\"` si no (`restante = 0`); sin ninguna de ellas → `\"heuristica\"`, porque la caché decide por su cuenta. `restante` es 0 en todos los casos salvo `\"usar\"`.",
  starter: {
    "/cache.js": `export function parseCacheControl(cabecera) {
  const directivas = cabecera.split(",").map((d) => d.trim());
  return {
    maxAge: undefined,
    noCache: directivas.includes("no-cache"),
    noStore: directivas.includes("no-store"),
    immutable: false,
    private: false,
    public: false,
  };
}

export function decideCache(cabecera, edad) {
  return { accion: "usar", restante: 0 };
}
`,
  },
  tests: {
    "/cache.test.js": `import { parseCacheControl, decideCache } from "./cache";

describe("parseCacheControl", () => {
  test("lee max-age, public e immutable", () => {
    const c = parseCacheControl("public, max-age=31536000, immutable");
    expect(c.maxAge).toBe(31536000);
    expect(c.public).toBe(true);
    expect(c.immutable).toBe(true);
    expect(c.private).toBe(false);
    expect(c.noCache).toBe(false);
    expect(c.noStore).toBe(false);
  });

  test("lee no-cache y private, con cualquier mayúscula y espaciado", () => {
    const c = parseCacheControl("No-Cache ,PRIVATE");
    expect(c.noCache).toBe(true);
    expect(c.private).toBe(true);
    expect(c.maxAge).toBeUndefined();
  });

  test("ignora un max-age inválido", () => {
    expect(parseCacheControl("max-age=abc").maxAge).toBeUndefined();
    expect(parseCacheControl("max-age=").maxAge).toBeUndefined();
  });

  test("cabecera vacía: todo apagado", () => {
    const c = parseCacheControl("");
    expect(c.maxAge).toBeUndefined();
    expect(c.noCache).toBe(false);
    expect(c.noStore).toBe(false);
    expect(c.immutable).toBe(false);
  });
});

describe("decideCache", () => {
  test("no-store: no se guarda", () => {
    expect(decideCache("no-store", 0)).toEqual({ accion: "no-guardar", restante: 0 });
  });

  test("no-store manda sobre todo lo demás", () => {
    expect(decideCache("no-store, no-cache, max-age=600", 10).accion).toBe("no-guardar");
  });

  test("no-cache obliga a revalidar aunque haya max-age", () => {
    expect(decideCache("no-cache", 0)).toEqual({ accion: "revalidar", restante: 0 });
    expect(decideCache("no-cache, max-age=3600", 10)).toEqual({ accion: "revalidar", restante: 0 });
  });

  test("con max-age y edad menor, se usa y se calcula lo que queda", () => {
    expect(decideCache("public, max-age=604800", 86400)).toEqual({ accion: "usar", restante: 518400 });
  });

  test("con edad mayor que max-age, se revalida", () => {
    expect(decideCache("max-age=60", 120)).toEqual({ accion: "revalidar", restante: 0 });
  });

  test("sin directivas relevantes, decide la heurística de la caché", () => {
    expect(decideCache("", 5)).toEqual({ accion: "heuristica", restante: 0 });
    expect(decideCache("private", 5)).toEqual({ accion: "heuristica", restante: 0 });
  });
});
`,
  },
  solution: {
    "/cache.js": `export function parseCacheControl(cabecera) {
  const directivas = cabecera
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  let maxAge;
  for (const d of directivas) {
    const m = /^max-age=(\\d+)$/.exec(d);
    if (m) maxAge = Number(m[1]);
  }
  return {
    maxAge,
    noCache: directivas.includes("no-cache"),
    noStore: directivas.includes("no-store"),
    immutable: directivas.includes("immutable"),
    private: directivas.includes("private"),
    public: directivas.includes("public"),
  };
}

export function decideCache(cabecera, edad) {
  const c = parseCacheControl(cabecera);
  if (c.noStore) return { accion: "no-guardar", restante: 0 };
  if (c.noCache) return { accion: "revalidar", restante: 0 };
  if (c.maxAge !== undefined) {
    return edad < c.maxAge
      ? { accion: "usar", restante: c.maxAge - edad }
      : { accion: "revalidar", restante: 0 };
  }
  return { accion: "heuristica", restante: 0 };
}
`,
  },
  hints: [
    "Normaliza cada directiva con trim() y toLowerCase() antes de compararla.",
    "Para max-age, una expresión regular /^max-age=(\\d+)$/ rechaza valores no numéricos o vacíos.",
    "El orden de las comprobaciones en decideCache es el de la lista del enunciado: no-store, no-cache, max-age, heurística.",
  ],
};

const reintentos: ExerciseDef = {
  id: "http-fetch-reintentos",
  title: "Un fetch con reintentos que distingue 4xx de 5xx",
  concepts: ["web.http"],
  instructions:
    "La pantalla de pedidos falla a ratos: a veces el servidor responde 503 o 429. Escribe `fetchWithRetry(fetchFn, url, opciones)`; `fetchFn(url, { method })` es un fetch inyectado (así se puede simular) que devuelve una promesa de `{ status, ok, headers }` o se rechaza si no hay red. Opciones: `method` (por defecto `\"GET\"`), `retries` (reintentos extra; por defecto 2, así que hay como máximo `retries + 1` llamadas), `baseDelay` (100) y `sleep(ms)` (promesa de espera inyectada). Reglas: si `ok`, devuelve la respuesta. Un 4xx distinto de 429 es culpa de la petición: lanza enseguida un error con `name \"HttpError\"` y la propiedad `status`, sin reintentar. Se reintentan el 429, cualquier 5xx y los fallos de red, pero solo con métodos idempotentes (GET, HEAD, OPTIONS, PUT, DELETE): un POST jamás se reintenta (si falla, lanza el mismo error). Antes de cada reintento espera `sleep(ms)`: si la respuesta trae `Retry-After` con un número de segundos, `ms = segundos * 1000`; si no, espera exponencial `baseDelay * 2 ** intento` con `intento` empezando en 0. Si se agotan los reintentos, lanza el último error (un HttpError con `status`, o el error de red original).",
  starter: {
    "/reintentos.js": `export async function fetchWithRetry(fetchFn, url, opciones = {}) {
  return fetchFn(url, { method: opciones.method ?? "GET" });
}
`,
  },
  tests: {
    "/reintentos.test.js": `import { fetchWithRetry } from "./reintentos";

const respuesta = (status, headers = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: new Headers(headers),
});

// Devuelve los pasos en orden; el último se repite. Un Error se lanza como rechazo.
function simulado(...pasos) {
  const llamadas = [];
  const fn = async (url, init) => {
    llamadas.push({ url, method: init.method });
    const paso = pasos[Math.min(llamadas.length - 1, pasos.length - 1)];
    if (paso instanceof Error) throw paso;
    return paso;
  };
  fn.llamadas = llamadas;
  return fn;
}

function esperas() {
  const ms = [];
  const sleep = async (n) => {
    ms.push(n);
  };
  sleep.ms = ms;
  return sleep;
}

async function fallo(promesa) {
  try {
    await promesa;
  } catch (e) {
    return e;
  }
  return null;
}

describe("fetchWithRetry", () => {
  test("devuelve la respuesta ok a la primera sin esperar", async () => {
    const fetchFn = simulado(respuesta(200));
    const sleep = esperas();
    const res = await fetchWithRetry(fetchFn, "/pedidos", { sleep });
    expect(res.status).toBe(200);
    expect(fetchFn.llamadas).toHaveLength(1);
    expect(fetchFn.llamadas[0]).toEqual({ url: "/pedidos", method: "GET" });
    expect(sleep.ms).toEqual([]);
  });

  test("un 404 lanza HttpError con status y no se reintenta", async () => {
    const fetchFn = simulado(respuesta(404), respuesta(200));
    const err = await fallo(fetchWithRetry(fetchFn, "/x", { sleep: esperas() }));
    expect(err).not.toBeNull();
    expect(err.name).toBe("HttpError");
    expect(err.status).toBe(404);
    expect(fetchFn.llamadas).toHaveLength(1);
  });

  test("reintenta un 503 con espera exponencial hasta que funciona", async () => {
    const fetchFn = simulado(respuesta(503), respuesta(500), respuesta(200));
    const sleep = esperas();
    const res = await fetchWithRetry(fetchFn, "/x", { baseDelay: 100, sleep });
    expect(res.status).toBe(200);
    expect(fetchFn.llamadas).toHaveLength(3);
    expect(sleep.ms).toEqual([100, 200]);
  });

  test("respeta Retry-After en segundos en un 429", async () => {
    const fetchFn = simulado(respuesta(429, { "Retry-After": "3" }), respuesta(200));
    const sleep = esperas();
    await fetchWithRetry(fetchFn, "/x", { baseDelay: 100, sleep });
    expect(sleep.ms).toEqual([3000]);
  });

  test("si Retry-After no es un número, usa la espera exponencial", async () => {
    const fetchFn = simulado(respuesta(503, { "Retry-After": "Wed, 21 Oct 2015 07:28:00 GMT" }), respuesta(200));
    const sleep = esperas();
    await fetchWithRetry(fetchFn, "/x", { baseDelay: 50, sleep });
    expect(sleep.ms).toEqual([50]);
  });

  test("agotados los reintentos lanza el último error HTTP", async () => {
    const fetchFn = simulado(respuesta(502));
    const sleep = esperas();
    const err = await fallo(fetchWithRetry(fetchFn, "/x", { retries: 2, sleep }));
    expect(err.name).toBe("HttpError");
    expect(err.status).toBe(502);
    expect(fetchFn.llamadas).toHaveLength(3);
    expect(sleep.ms).toHaveLength(2);
  });

  test("reintenta los fallos de red y, si persisten, relanza el original", async () => {
    const caida = new Error("sin red");
    const fetchFn = simulado(caida, caida, caida);
    const err = await fallo(fetchWithRetry(fetchFn, "/x", { retries: 2, sleep: esperas() }));
    expect(err).toBe(caida);
    expect(fetchFn.llamadas).toHaveLength(3);
  });

  test("se recupera de un fallo de red", async () => {
    const fetchFn = simulado(new Error("sin red"), respuesta(200));
    const res = await fetchWithRetry(fetchFn, "/x", { sleep: esperas() });
    expect(res.ok).toBe(true);
    expect(fetchFn.llamadas).toHaveLength(2);
  });

  test("un POST nunca se reintenta", async () => {
    const fetchFn = simulado(respuesta(503), respuesta(200));
    const err = await fallo(fetchWithRetry(fetchFn, "/pagos", { method: "POST", sleep: esperas() }));
    expect(err.status).toBe(503);
    expect(fetchFn.llamadas).toHaveLength(1);
    expect(fetchFn.llamadas[0].method).toBe("POST");
  });

  test("un PUT sí se reintenta (es idempotente)", async () => {
    const fetchFn = simulado(respuesta(500), respuesta(200));
    const res = await fetchWithRetry(fetchFn, "/x", { method: "PUT", sleep: esperas() });
    expect(res.status).toBe(200);
    expect(fetchFn.llamadas).toHaveLength(2);
  });

  test("con retries: 0 no hay segundo intento", async () => {
    const fetchFn = simulado(respuesta(500), respuesta(200));
    const err = await fallo(fetchWithRetry(fetchFn, "/x", { retries: 0, sleep: esperas() }));
    expect(err.status).toBe(500);
    expect(fetchFn.llamadas).toHaveLength(1);
  });
});
`,
  },
  solution: {
    "/reintentos.js": `const IDEMPOTENTES = new Set(["GET", "HEAD", "OPTIONS", "PUT", "DELETE"]);
const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class HttpError extends Error {
  constructor(status) {
    super("HTTP " + status);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function fetchWithRetry(
  fetchFn,
  url,
  { method = "GET", retries = 2, baseDelay = 100, sleep = dormir } = {},
) {
  const puedeReintentar = IDEMPOTENTES.has(method.toUpperCase());
  for (let intento = 0; ; intento++) {
    let res;
    try {
      res = await fetchFn(url, { method });
    } catch (error) {
      if (!puedeReintentar || intento >= retries) throw error;
      await sleep(baseDelay * 2 ** intento);
      continue;
    }
    if (res.ok) return res;
    const transitorio = res.status === 429 || res.status >= 500;
    if (!transitorio || !puedeReintentar || intento >= retries) {
      throw new HttpError(res.status);
    }
    const retryAfter = res.headers.get("Retry-After");
    const espera =
      retryAfter !== null && /^\\d+$/.test(retryAfter.trim())
        ? Number(retryAfter) * 1000
        : baseDelay * 2 ** intento;
    await sleep(espera);
  }
}
`,
  },
  hints: [
    "Un bucle `for (let intento = 0; ; intento++)` con un `throw` cuando `intento >= retries` no puede ser infinito: cada vuelta o devuelve, o lanza, o incrementa.",
    "Envuelve solo la llamada a fetchFn en try/catch: así distingues el fallo de red (rechazo) de la respuesta con error (ok === false).",
    "res.headers.get('Retry-After') devuelve null si falta; comprueba con una expresión regular que sea un entero antes de multiplicar por 1000.",
  ],
};

const renderPath: ExerciseDef = {
  id: "http-camino-critico-render",
  title: "Simular el camino crítico de render",
  concepts: ["web.navegador"],
  instructions:
    "El ticket #1215 sigue abierto: el servidor responde rápido y aun así la página tarda en pintarse. Implementa `analyzeRender(recursos)`, un simulador del camino crítico con las reglas de MDN y de la especificación de HTML. Cada recurso es `{ nombre, tipo, html, descarga, ejecucion }`, en orden de documento; `html` son los ms de HTML que el parser analiza antes de llegar a esa etiqueta y `tipo` es `\"script\"` (clásico), `\"async\"`, `\"defer\"`, `\"module\"`, `\"css\"` o `\"img\"`. El parser avanza en un reloj que empieza en 0; cada recurso se pide al llegar a su etiqueta (la descarga acaba en `inicio + descarga`). Reglas: un script clásico pausa el análisis mientras se descarga y se ejecuta, y además espera a las hojas de estilo ya analizadas antes de ejecutarse; un `async` se descarga en paralelo y se ejecuta en cuanto llega: si llega antes de que acabe el análisis lo pausa durante su `ejecucion`, y si llega después no lo retrasa; `defer` y `module` se descargan en paralelo y se ejecutan tras el análisis, en orden de documento, esperando también a todas las hojas de estilo; el CSS no pausa el análisis pero bloquea el renderizado; las imágenes no bloquean nada. Devuelve `{ finParseo, domContentLoaded, primerPintado, bloqueanParseo, bloqueanRenderizado, ordenEjecucion }`: `domContentLoaded` es el fin de los scripts `defer`/`module` (o `finParseo` si no hay), sin esperar a CSS, imágenes ni `async` tardíos; `primerPintado` es el mayor entre `finParseo` y el momento en que todo el CSS está listo; `bloqueanParseo` lista los scripts clásicos (en orden de documento) y luego los `async` que pausaron el análisis (por orden de llegada); `bloqueanRenderizado` lista los CSS; `ordenEjecucion` ordena todos los scripts por el instante en que empiezan a ejecutarse (empate: orden de documento). Simplificaciones: sin preload scanner, sin red real (cada recurso tarda su `descarga` sin competir por ancho de banda), el primer pintado se calcula al terminar el análisis completo (los navegadores reales pueden pintar antes) y un `async` que pausa el análisis no desplaza las peticiones posteriores.",
  starter: {
    "/render.js": `export function analyzeRender(recursos) {
  // Primer intento: todo se carga y ejecuta en orden, como si cada recurso fuera un script clásico.
  let t = 0;
  const bloqueanParseo = [];
  const ordenEjecucion = [];
  for (const r of recursos) {
    t += r.html + r.descarga + r.ejecucion;
    if (r.tipo !== "img") bloqueanParseo.push(r.nombre);
    if (r.ejecucion > 0) ordenEjecucion.push(r.nombre);
  }
  return {
    finParseo: t,
    domContentLoaded: t,
    primerPintado: t,
    bloqueanParseo,
    bloqueanRenderizado: [],
    ordenEjecucion,
  };
}
`,
  },
  tests: {
    "/render.test.js": `import { analyzeRender } from "./render";

const css = (nombre, html, descarga) => ({ nombre, tipo: "css", html, descarga, ejecucion: 0 });
const js = (tipo, nombre, html, descarga, ejecucion) => ({ nombre, tipo, html, descarga, ejecucion });
const img = (nombre, html) => ({ nombre, tipo: "img", html, descarga: 300, ejecucion: 0 });

describe("script clásico", () => {
  test("pausa el análisis: descarga y ejecución van seguidas", () => {
    const r = analyzeRender([css("a.css", 10, 50), js("script", "app.js", 10, 100, 20), img("logo.png", 10)]);
    expect(r.finParseo).toBe(150);
    expect(r.domContentLoaded).toBe(150);
    expect(r.bloqueanParseo).toEqual(["app.js"]);
    expect(r.ordenEjecucion).toEqual(["app.js"]);
  });

  test("espera a las hojas de estilo ya analizadas antes de ejecutarse", () => {
    const r = analyzeRender([css("lenta.css", 0, 400), js("script", "app.js", 0, 50, 10)]);
    expect(r.finParseo).toBe(410);
  });

  test("no espera a las hojas de estilo que aparecen después", () => {
    const r = analyzeRender([js("script", "app.js", 0, 50, 10), css("lenta.css", 0, 400)]);
    expect(r.finParseo).toBe(60);
    expect(r.primerPintado).toBe(460);
  });
});

describe("defer y module", () => {
  test("no bloquean el análisis y se ejecutan antes de DOMContentLoaded", () => {
    const r = analyzeRender([css("a.css", 10, 50), js("defer", "app.js", 10, 100, 20), img("logo.png", 10)]);
    expect(r.finParseo).toBe(30);
    expect(r.domContentLoaded).toBe(140);
    expect(r.primerPintado).toBe(60);
    expect(r.bloqueanParseo).toEqual([]);
  });

  test("respetan el orden del documento aunque el segundo llegue antes", () => {
    const r = analyzeRender([
      js("defer", "lento.js", 0, 200, 10),
      js("module", "rapido.js", 0, 20, 10),
    ]);
    expect(r.ordenEjecucion).toEqual(["lento.js", "rapido.js"]);
    expect(r.domContentLoaded).toBe(220);
  });

  test("esperan a las hojas de estilo, y por tanto DOMContentLoaded también", () => {
    const r = analyzeRender([css("lenta.css", 0, 500), js("defer", "app.js", 0, 10, 5)]);
    expect(r.finParseo).toBe(0);
    expect(r.domContentLoaded).toBe(505);
  });
});

describe("async", () => {
  test("si llega después de terminar el análisis no lo retrasa ni cuenta para DOMContentLoaded", () => {
    const r = analyzeRender([js("async", "analitica.js", 10, 100, 20), img("logo.png", 10)]);
    expect(r.finParseo).toBe(20);
    expect(r.domContentLoaded).toBe(20);
    expect(r.bloqueanParseo).toEqual([]);
    expect(r.ordenEjecucion).toEqual(["analitica.js"]);
  });

  test("si llega mientras se analiza, pausa el análisis mientras se ejecuta", () => {
    const r = analyzeRender([js("async", "analitica.js", 10, 5, 20), img("logo.png", 10)]);
    expect(r.finParseo).toBe(40);
    expect(r.bloqueanParseo).toEqual(["analitica.js"]);
  });

  test("se ejecuta en cuanto llega, sin orden garantizado", () => {
    const r = analyzeRender([
      js("async", "a.js", 0, 100, 1),
      js("async", "b.js", 0, 30, 1),
      img("fondo.png", 200),
    ]);
    expect(r.ordenEjecucion).toEqual(["b.js", "a.js"]);
  });
});

describe("CSS e imágenes", () => {
  test("el CSS retrasa el primer pintado pero no DOMContentLoaded", () => {
    const r = analyzeRender([css("lenta.css", 0, 500), img("logo.png", 20)]);
    expect(r.finParseo).toBe(20);
    expect(r.domContentLoaded).toBe(20);
    expect(r.primerPintado).toBe(500);
    expect(r.bloqueanRenderizado).toEqual(["lenta.css"]);
  });

  test("las imágenes no bloquean nada", () => {
    const r = analyzeRender([img("a.png", 5), img("b.png", 5)]);
    expect(r).toEqual({
      finParseo: 10,
      domContentLoaded: 10,
      primerPintado: 10,
      bloqueanParseo: [],
      bloqueanRenderizado: [],
      ordenEjecucion: [],
    });
  });

  test("escenario completo: el orden de ejecución mezcla clásicos, async y diferidos", () => {
    const r = analyzeRender([
      css("estilos.css", 5, 100),
      js("script", "a.js", 5, 10, 10),
      js("async", "ads.js", 5, 5, 10),
      js("defer", "app.js", 5, 20, 10),
      js("module", "main.js", 5, 20, 10),
      img("hero.png", 5),
    ]);
    expect(r.ordenEjecucion).toEqual(["a.js", "ads.js", "app.js", "main.js"]);
    expect(r.bloqueanParseo).toEqual(["a.js", "ads.js"]);
    expect(r.domContentLoaded).toBe(r.finParseo + 20);
  });
});
`,
  },
  solution: {
    "/render.js": `export function analyzeRender(recursos) {
  let t = 0;
  let cssListo = 0;
  const bloqueantes = [];
  const eventos = [];
  const asyncs = [];
  const diferidos = [];
  const css = [];
  recursos.forEach((r, i) => {
    t += r.html;
    const inicio = t;
    const llega = inicio + r.descarga;
    if (r.tipo === "script") {
      const arranca = Math.max(llega, cssListo);
      eventos.push({ nombre: r.nombre, en: arranca, i });
      t = arranca + r.ejecucion;
      bloqueantes.push(r.nombre);
    } else if (r.tipo === "async") {
      asyncs.push({ r, llega, i });
    } else if (r.tipo === "defer" || r.tipo === "module") {
      diferidos.push({ r, llega, i });
    } else if (r.tipo === "css") {
      cssListo = Math.max(cssListo, llega);
      css.push(r.nombre);
    }
  });
  let finParseo = t;
  const tarde = [...asyncs].sort((a, b) => a.llega - b.llega || a.i - b.i);
  for (const a of tarde) {
    eventos.push({ nombre: a.r.nombre, en: a.llega, i: a.i });
    if (a.llega < finParseo) {
      finParseo += a.r.ejecucion;
      bloqueantes.push(a.r.nombre);
    }
  }
  let actual = finParseo;
  for (const d of diferidos) {
    const arranca = Math.max(actual, d.llega, cssListo);
    eventos.push({ nombre: d.r.nombre, en: arranca, i: d.i });
    actual = arranca + d.r.ejecucion;
  }
  eventos.sort((a, b) => a.en - b.en || a.i - b.i);
  return {
    finParseo,
    domContentLoaded: diferidos.length > 0 ? actual : finParseo,
    primerPintado: Math.max(finParseo, cssListo),
    bloqueanParseo: bloqueantes,
    bloqueanRenderizado: css,
    ordenEjecucion: eventos.map((e) => e.nombre),
  };
}
`,
  },
  hints: [
    "Mantén un reloj `t` para el parser: suma `html` al llegar a cada recurso y, si es un script clásico, avanza hasta que termine de ejecutarse.",
    "Guarda aparte los `async` y los diferidos y trátalos tras el bucle: los `async` por orden de llegada, los diferidos por orden de documento.",
    "Lleva `cssListo` como el máximo `inicio + descarga` de los CSS vistos hasta ahora: el script clásico espera a ese valor, y el diferido al valor final."
  ],
};

export const ejercicios: readonly ExerciseDef[] = [urls, cookies, cache, reintentos, renderPath];
