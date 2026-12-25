import type { ExerciseDef } from "@/content/types";

const miniMswSolution = `export const HttpResponse = {
  json(body, init = {}) {
    return { status: init.status ?? 200, body };
  },
  error() {
    return { error: true };
  },
};

function makeHandler(method) {
  return (path, resolver, options = {}) => ({ method, path, resolver, once: Boolean(options.once), used: false });
}

export const http = {
  get: makeHandler("GET"),
  post: makeHandler("POST"),
  put: makeHandler("PUT"),
  delete: makeHandler("DELETE"),
};

function matchPath(pattern, pathname) {
  const want = pattern.split("/");
  const got = pathname.split("/");
  if (want.length !== got.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) params[want[i].slice(1)] = decodeURIComponent(got[i]);
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

export function createServer(initialHandlers = [], { onUnhandled = "warn" } = {}) {
  let handlers = [...initialHandlers];
  const warnings = [];

  return {
    warnings,
    use(...runtimeHandlers) {
      handlers = [...runtimeHandlers, ...handlers];
    },
    resetHandlers() {
      handlers = [...initialHandlers];
    },
    async handle(request) {
      const url = new URL(request.url);
      for (const handler of handlers) {
        if (handler.method !== request.method) continue;
        if (handler.once && handler.used) continue;
        const params = matchPath(handler.path, url.pathname);
        if (!params) continue;
        handler.used = true;
        return handler.resolver({ request, params });
      }
      const description = request.method + " " + url.pathname;
      if (onUnhandled === "error") throw new Error("Unhandled request: " + description);
      if (onUnhandled === "warn") warnings.push("Unhandled request: " + description);
      return null;
    },
  };
}
`;

export const ejercicios: readonly ExerciseDef[] = [
  {
    id: "msw-manejadores",
    title: "Un mini MSW: manejadores, orden y peticiones sin manejador",
    concepts: ["test.msw"],
    instructions: `El ticket #1311 empieza por aquí: los tests de componente llaman al servidor de staging y fallan cuando está caído. Antes de usar MSW de verdad, construye una versión **muy simplificada** de su núcleo (no es la librería: no intercepta nada de la red, solo decide qué respuesta toca) en \`/mini-msw.js\`:

- \`http.get\`, \`http.post\`, \`http.put\`, \`http.delete\` \`(path, resolver, options?)\` crean un manejador. \`path\` es un pathname con parámetros (\`/users/:id\`) y \`options.once\` lo hace valer una sola vez.
- \`HttpResponse.json(body, { status })\` devuelve \`{ status, body }\` (estado 200 por defecto); \`HttpResponse.error()\` devuelve \`{ error: true }\`.
- \`createServer(handlers, { onUnhandled = "warn" })\` devuelve \`{ use, resetHandlers, handle, warnings }\`:
  - \`handle({ method, url })\` es asíncrona. Busca el **primer** manejador cuyo método coincida y cuyo pathname encaje (la query string y el origen se ignoran; los segmentos \`:x\` capturan el valor en \`params\`; mismo número de segmentos). Un manejador \`once\` ya usado se salta. Devuelve lo que devuelva \`await resolver({ request, params })\`.
  - \`use(...hs)\` **antepone** manejadores; \`resetHandlers()\` descarta los añadidos con \`use\` y restaura los iniciales.
  - Si nada coincide: con \`"error"\` lanza \`Error("Unhandled request: GET /ruta")\`; con \`"warn"\` añade ese mismo texto a \`warnings\` y devuelve \`null\` (la petición seguiría a la red real); con \`"bypass"\` devuelve \`null\` sin avisar.`,
    starter: {
      "/mini-msw.js": `export const HttpResponse = {
  json(body, init = {}) {
    return { status: 200, body };
  },
  error() {
    return { error: true };
  },
};

export const http = {
  get: () => ({}),
  post: () => ({}),
  put: () => ({}),
  delete: () => ({}),
};

export function createServer(initialHandlers = [], options = {}) {
  return {
    warnings: [],
    use() {},
    resetHandlers() {},
    async handle(request) {
      return null;
    },
  };
}
`,
    },
    tests: {
      "/mini-msw.test.js": `import { http, HttpResponse, createServer } from "./mini-msw";

const get = (path) => ({ method: "GET", url: "https://api.test" + path });

describe("coincidencia", () => {
  test("responde con el manejador cuyo método y ruta coinciden", async () => {
    const server = createServer([
      http.get("/users", () => HttpResponse.json([{ id: 1 }])),
      http.post("/users", () => HttpResponse.json({ id: 2 }, { status: 201 })),
    ]);
    expect(await server.handle(get("/users"))).toEqual({ status: 200, body: [{ id: 1 }] });
    expect(await server.handle({ method: "POST", url: "https://api.test/users" })).toEqual({ status: 201, body: { id: 2 } });
  });

  test("los parámetros :id se capturan y la query string se ignora", async () => {
    const server = createServer([http.get("/users/:id", ({ params }) => HttpResponse.json({ id: params.id }))]);
    expect(await server.handle(get("/users/42?x=1"))).toEqual({ status: 200, body: { id: "42" } });
  });

  test("el número de segmentos debe coincidir", async () => {
    const server = createServer([http.get("/users/:id", () => HttpResponse.json("x"))], { onUnhandled: "bypass" });
    expect(await server.handle(get("/users/42/posts"))).toBeNull();
    expect(await server.handle(get("/users"))).toBeNull();
  });

  test("el resolver recibe la petición", async () => {
    const server = createServer([http.get("/echo", ({ request }) => HttpResponse.json(request.url))]);
    expect((await server.handle(get("/echo"))).body).toBe("https://api.test/echo");
  });

  test("HttpResponse.error() se devuelve tal cual", async () => {
    const server = createServer([http.get("/caido", () => HttpResponse.error())]);
    expect(await server.handle(get("/caido"))).toEqual({ error: true });
  });
});

describe("orden y manejadores por prueba", () => {
  test("gana el primero que coincide", async () => {
    const server = createServer([
      http.get("/a", () => HttpResponse.json("primero")),
      http.get("/a", () => HttpResponse.json("segundo")),
    ]);
    expect((await server.handle(get("/a"))).body).toBe("primero");
  });

  test("use antepone: sobrescribe los iniciales", async () => {
    const server = createServer([http.get("/a", () => HttpResponse.json("base"))]);
    server.use(http.get("/a", () => HttpResponse.json("sobrescrito", { status: 500 })));
    expect(await server.handle(get("/a"))).toEqual({ status: 500, body: "sobrescrito" });
  });

  test("resetHandlers deja solo los iniciales (para que una prueba no contagie a la siguiente)", async () => {
    const server = createServer([http.get("/a", () => HttpResponse.json("base"))]);
    server.use(http.get("/a", () => HttpResponse.json("sobrescrito")));
    server.resetHandlers();
    expect((await server.handle(get("/a"))).body).toBe("base");
  });

  test("once vale una sola vez y luego se pasa al siguiente", async () => {
    const server = createServer([http.get("/a", () => HttpResponse.json("base"))]);
    server.use(http.get("/a", () => HttpResponse.json("una vez"), { once: true }));
    expect((await server.handle(get("/a"))).body).toBe("una vez");
    expect((await server.handle(get("/a"))).body).toBe("base");
    expect((await server.handle(get("/a"))).body).toBe("base");
  });
});

describe("peticiones sin manejador", () => {
  test("error: lanza con la ruta", async () => {
    const server = createServer([], { onUnhandled: "error" });
    await expect(server.handle(get("/otro"))).rejects.toThrow("Unhandled request: GET /otro");
  });

  test("warn (por defecto): avisa y deja pasar", async () => {
    const server = createServer([]);
    expect(await server.handle(get("/otro"))).toBeNull();
    expect(server.warnings).toEqual(["Unhandled request: GET /otro"]);
  });

  test("bypass: deja pasar sin avisar", async () => {
    const server = createServer([], { onUnhandled: "bypass" });
    expect(await server.handle(get("/otro"))).toBeNull();
    expect(server.warnings).toEqual([]);
  });
});
`,
    },
    solution: { "/mini-msw.js": miniMswSolution },
    hints: [
      "Un manejador puede ser un objeto { method, path, resolver, once, used }. http.get = makeHandler('GET') evita repetir cuatro veces el mismo código.",
      "Para casar la ruta, divide el patrón y el pathname por '/': si tienen distinta longitud no coincide; un segmento que empieza por ':' captura, el resto debe ser igual.",
      "use debe dejar los manejadores nuevos delante: handlers = [...nuevos, ...handlers]. resetHandlers vuelve a copiar la lista inicial.",
    ],
  },
  {
    id: "msw-interceptar-fetch",
    title: "Interceptar fetch sin tocar el código de producción",
    concepts: ["test.msw"],
    instructions: `Con el servidor de juguete ya hecho (\`/mini-msw.js\`, completo: no lo toques) falta lo esencial de MSW: que el código de la aplicación **no cambie**. \`/api.js\` es el código «de producción» (usa \`fetch\` tal cual) y no debes modificarlo.

Escribe \`/interceptor.js\` (simplificación del \`server.listen()\`/\`server.close()\` de \`setupServer\`; la librería real intercepta mucho más que \`fetch\`):

- \`listen(server)\`: guarda el \`globalThis.fetch\` original y lo sustituye por una función \`async (input, init)\` que construye una petición \`{ method, url, json() }\` (método en mayúsculas, GET por defecto; \`url\` como string; \`json()\` devuelve el cuerpo ya parseado), pregunta a \`server.handle(request)\` y:
  - si devuelve \`null\`, llama al \`fetch\` **original** con los mismos argumentos (la petición sigue a la red);
  - si devuelve \`{ error: true }\`, lanza \`TypeError("Failed to fetch")\`;
  - si no, devuelve \`new Response(JSON.stringify(body), { status })\`.
  Llamar a \`listen\` si ya está escuchando lanza \`Error("already listening")\`.
- \`close()\`: restaura el \`fetch\` original (y permite volver a llamar a \`listen\`).`,
    starter: {
      "/interceptor.js": `export function listen(server) {
  // TODO: sustituir globalThis.fetch
}

export function close() {
  // TODO: restaurar el fetch original
}
`,
      "/api.js": `export async function getTasks() {
  const response = await fetch("https://api.test/tasks");
  if (!response.ok) throw new Error("Error " + response.status);
  return response.json();
}

export async function createTask(title) {
  const response = await fetch("https://api.test/tasks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) throw new Error("Error " + response.status);
  return response.json();
}
`,
      "/mini-msw.js": miniMswSolution,
    },
    tests: {
      "/interceptor.test.js": `import { http, HttpResponse, createServer } from "./mini-msw";
import { listen, close } from "./interceptor";
import { getTasks, createTask } from "./api";

const originalFetch = globalThis.fetch;
afterEach(() => {
  close();
  globalThis.fetch = originalFetch;
});

test("el código de producción recibe los datos del manejador sin cambios", async () => {
  const server = createServer([http.get("/tasks", () => HttpResponse.json([{ id: 1, title: "Escribir tests" }]))]);
  listen(server);
  expect(await getTasks()).toEqual([{ id: 1, title: "Escribir tests" }]);
});

test("un 500 llega como respuesta no ok y el código de producción lo trata", async () => {
  const server = createServer([http.get("/tasks", () => HttpResponse.json({ message: "boom" }, { status: 500 }))]);
  listen(server);
  await expect(getTasks()).rejects.toThrow("Error 500");
});

test("el manejador ve el método y el cuerpo que envía la aplicación", async () => {
  let recibido;
  const server = createServer([
    http.post("/tasks", async ({ request }) => {
      recibido = { method: request.method, body: await request.json() };
      return HttpResponse.json({ id: 9, title: recibido.body.title }, { status: 201 });
    }),
  ]);
  listen(server);
  expect(await createTask("Revisar PR")).toEqual({ id: 9, title: "Revisar PR" });
  expect(recibido).toEqual({ method: "POST", body: { title: "Revisar PR" } });
});

test("el método se normaliza a mayúsculas y GET es el valor por defecto", async () => {
  const metodos = [];
  const server = createServer([
    http.get("/a", ({ request }) => (metodos.push(request.method), HttpResponse.json(1))),
    http.put("/a", ({ request }) => (metodos.push(request.method), HttpResponse.json(2))),
  ]);
  listen(server);
  await fetch("https://api.test/a");
  await fetch("https://api.test/a", { method: "put" });
  expect(metodos).toEqual(["GET", "PUT"]);
});

test("HttpResponse.error() hace que fetch rechace (error de red), no que devuelva un 500", async () => {
  const server = createServer([http.get("/tasks", () => HttpResponse.error())]);
  listen(server);
  await expect(getTasks()).rejects.toThrow("Failed to fetch");
});

test("una ruta sin manejador pasa al fetch original", async () => {
  const llamadas = [];
  globalThis.fetch = async (input) => {
    llamadas.push(String(input));
    return new Response("{}", { status: 200 });
  };
  const server = createServer([], { onUnhandled: "bypass" });
  listen(server);
  const response = await fetch("https://otro.test/x");
  expect(response.status).toBe(200);
  expect(llamadas).toEqual(["https://otro.test/x"]);
});

test("close restaura el fetch original y listen no se puede llamar dos veces", async () => {
  const antes = globalThis.fetch;
  const server = createServer([]);
  listen(server);
  expect(globalThis.fetch).not.toBe(antes);
  expect(() => listen(server)).toThrow("already listening");
  close();
  expect(globalThis.fetch).toBe(antes);
  listen(server);
});
`,
    },
    solution: {
      "/api.js": `export async function getTasks() {
  const response = await fetch("https://api.test/tasks");
  if (!response.ok) throw new Error("Error " + response.status);
  return response.json();
}

export async function createTask(title) {
  const response = await fetch("https://api.test/tasks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) throw new Error("Error " + response.status);
  return response.json();
}
`,

      "/mini-msw.js": miniMswSolution,
      "/interceptor.js": `let original = null;

export function listen(server) {
  if (original) throw new Error("already listening");
  original = globalThis.fetch;
  const passThrough = original;

  globalThis.fetch = async (input, init) => {
    const body = init?.body;
    const request = {
      method: (init?.method ?? "GET").toUpperCase(),
      url: String(input),
      json: async () => (body === undefined ? undefined : JSON.parse(body)),
    };
    const result = await server.handle(request);
    if (result === null) return passThrough(input, init);
    if (result.error) throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify(result.body), { status: result.status });
  };
}

export function close() {
  if (!original) return;
  globalThis.fetch = original;
  original = null;
}
`,
    },
    hints: [
      "Guarda el fetch original en una variable del módulo (let original = null): sirve para saber si ya estás escuchando y para restaurarlo en close.",
      "La función nueva puede ser async: la respuesta de server.handle ya es una promesa. Delega en el original solo cuando devuelva null.",
      "new Response(JSON.stringify(body), { status }) basta para que response.ok y response.json() funcionen como con una respuesta real.",
    ],
  },
  {
    id: "e2e-click-con-esperas",
    title: "click() con auto-waiting y modo estricto",
    concepts: ["test.e2e"],
    instructions: `El segundo síntoma del ticket #1311: el E2E «crear tarea» falla 1 de cada 5 porque el botón tarda unos cientos de milisegundos en habilitarse y el test usa una espera fija. Playwright resuelve esto con **comprobaciones de accionabilidad**: antes de pulsar, espera a que el elemento sea visible y esté habilitado. Escribe una versión **simplificada** (el Playwright real comprueba además que sea estable y que reciba los eventos) en \`/actions.js\`.

Un *locator* aquí es una función \`() => elementos\` (se vuelve a evaluar en cada intento). Un elemento es \`{ visible, enabled, click() }\`.

\`click(locator, { timeout = 5000, interval = 100, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {})\`:

1. Evalúa el locator. Si devuelve **más de un** elemento, lanza **de inmediato** \`Error("strict mode violation: locator resolved to N elements")\` (no se reintenta).
2. Si devuelve 0, el motivo del fallo es \`"no element matches the locator"\`; si el elemento no es visible, \`"element is not visible"\`; si es visible pero no está habilitado, \`"element is not enabled"\`.
3. Si hay un fallo, comprueba el tiempo: si \`now() - inicio >= timeout\`, lanza \`Error("Timeout <timeout>ms exceeded. <motivo>")\`; si no, \`await sleep(interval)\` y vuelve al paso 1.
4. Si el elemento es visible y está habilitado, llama a \`element.click()\` **una sola vez** y termina.`,
    starter: {
      "/actions.js": `export async function click(locator, options = {}) {
  const [element] = locator();
  element.click();
}
`,
    },
    tests: {
      "/actions.test.js": `import { click } from "./actions";

// Reloj falso: dormir hace avanzar el tiempo y dispara los eventos programados.
function fakeClock(events = []) {
  let t = 0;
  let sleeps = 0;
  return {
    now: () => t,
    sleep: async (ms) => {
      if (++sleeps > 10000) throw new Error("bucle sin fin: click no respeta el timeout");
      t += ms;
      for (const [at, fn] of events) if (at <= t && !fn.done) {
        fn.done = true;
        fn.run();
      }
    },
    time: () => t,
  };
}
const at = (time, run) => [time, Object.assign(() => {}, { run })];
const button = (props = {}) => ({ visible: true, enabled: true, clicks: 0, click() { this.clicks++; }, ...props });

test("si ya es accionable, pulsa sin esperar", async () => {
  const clock = fakeClock();
  const b = button();
  await click(() => [b], clock);
  expect(b.clicks).toBe(1);
  expect(clock.time()).toBe(0);
});

test("espera a que se habilite y pulsa una sola vez", async () => {
  const b = button({ enabled: false });
  const clock = fakeClock([at(300, () => (b.enabled = true))]);
  await click(() => [b], clock);
  expect(b.clicks).toBe(1);
  expect(clock.time()).toBe(300);
});

test("espera a que sea visible", async () => {
  const b = button({ visible: false });
  const clock = fakeClock([at(200, () => (b.visible = true))]);
  await click(() => [b], clock);
  expect(b.clicks).toBe(1);
  expect(clock.time()).toBe(200);
});

test("el locator se vuelve a evaluar en cada intento (el elemento aparece más tarde)", async () => {
  const dom = [];
  const b = button();
  const clock = fakeClock([at(200, () => dom.push(b))]);
  await click(() => [...dom], clock);
  expect(b.clicks).toBe(1);
});

test("modo estricto: más de un elemento falla enseguida, sin reintentar", async () => {
  const clock = fakeClock();
  const a = button();
  const b = button();
  await expect(click(() => [a, b], clock)).rejects.toThrow("strict mode violation: locator resolved to 2 elements");
  expect(a.clicks + b.clicks).toBe(0);
  expect(clock.time()).toBe(0);
});

test("si nunca se habilita, agota el tiempo con el motivo", async () => {
  const clock = fakeClock();
  const b = button({ enabled: false });
  await expect(click(() => [b], { ...clock, timeout: 500 })).rejects.toThrow(/Timeout 500ms exceeded\\. element is not enabled/);
  expect(b.clicks).toBe(0);
  expect(clock.time()).toBe(500);
});

test("motivos: no visible y sin coincidencias", async () => {
  const hidden = button({ visible: false });
  await expect(click(() => [hidden], { ...fakeClock(), timeout: 200 })).rejects.toThrow("Timeout 200ms exceeded. element is not visible");
  await expect(click(() => [], { ...fakeClock(), timeout: 200 })).rejects.toThrow("Timeout 200ms exceeded. no element matches the locator");
});

test("por defecto espera hasta 5000 ms", async () => {
  const clock = fakeClock();
  await expect(click(() => [button({ enabled: false })], clock)).rejects.toThrow("Timeout 5000ms exceeded");
  expect(clock.time()).toBe(5000);
});
`,
    },
    solution: {
      "/actions.js": `export async function click(
  locator,
  { timeout = 5000, interval = 100, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {},
) {
  const start = now();
  while (true) {
    const elements = locator();
    if (elements.length > 1) {
      throw new Error("strict mode violation: locator resolved to " + elements.length + " elements");
    }
    let reason = null;
    if (elements.length === 0) reason = "no element matches the locator";
    else if (!elements[0].visible) reason = "element is not visible";
    else if (!elements[0].enabled) reason = "element is not enabled";

    if (reason === null) {
      elements[0].click();
      return;
    }
    if (now() - start >= timeout) {
      throw new Error("Timeout " + timeout + "ms exceeded. " + reason);
    }
    await sleep(interval);
  }
}
`,
    },
    hints: [
      "Un bucle while (true): evalúa el locator, decide si hay un motivo de fallo y, si no lo hay, pulsa y haz return.",
      "La violación del modo estricto no es un fallo «temporal»: lánzala antes de mirar el tiempo, no la reintentes.",
      "Anota el tiempo de inicio con now() antes del bucle y compara now() - inicio con timeout solo cuando haya un motivo de fallo.",
    ],
  },
  {
    id: "e2e-locators-y-aserciones",
    title: "Locators perezosos y aserciones que reintentan",
    concepts: ["test.e2e"],
    instructions: `El tercer síntoma del ticket #1311: el E2E hacía \`expect(await lista.isVisible()).toBe(true)\` justo tras crear la tarea, y fallaba si la lista tardaba. En Playwright las aserciones *web-first* (\`await expect(locator).toHaveText(...)\`) **reintentan**, y los *locators* no guardan un elemento: guardan **cómo encontrarlo** y lo buscan de nuevo cada vez. Modela ambas ideas (versión **simplificada**) en \`/locators.js\`.

Una consulta es \`() => elementos\` y un elemento es \`{ text }\`.

- \`createLocator(query)\` devuelve un objeto que **evalúa la consulta cada vez que se usa**:
  - \`count()\` → número de elementos ahora;
  - \`text()\` → el texto del único elemento; si hay 0 o más de 1 lanza \`Error("strict mode violation: locator resolved to N elements")\` (con 0, \`N\` es 0);
  - \`filter({ hasText })\` → otro locator con los elementos cuyo \`text\` contiene \`hasText\`;
  - \`first()\` → otro locator con solo el primero (o ninguno).
- \`toHaveText(locator, expected, { timeout = 5000, interval = 100, now, sleep })\` y \`toHaveCount(locator, expected, options)\`: reintentan la comprobación; si en el último intento (cuando \`now() - inicio >= timeout\`) sigue sin cumplirse, lanzan \`Error('expect(locator).toHaveText() failed: expected "X", received "Y"')\` (para \`toHaveCount\`: \`'expect(locator).toHaveCount() failed: expected N, received M'\`). Si \`text()\` lanza (0 o varios elementos), eso cuenta como «no cumplido» y en el último intento relanzas ese error tal cual.`,
    starter: {
      "/locators.js": `export function createLocator(query) {
  const elements = query();
  return {
    count: () => elements.length,
    text: () => elements[0].text,
    filter: () => createLocator(() => elements),
    first: () => createLocator(() => elements.slice(0, 1)),
  };
}

export async function toHaveText(locator, expected, options = {}) {
  if (locator.text() !== expected) throw new Error("no coincide");
}

export async function toHaveCount(locator, expected, options = {}) {
  if (locator.count() !== expected) throw new Error("no coincide");
}
`,
    },
    tests: {
      "/locators.test.js": `import { createLocator, toHaveText, toHaveCount } from "./locators";

function fakeClock(events = []) {
  let t = 0;
  let sleeps = 0;
  return {
    now: () => t,
    sleep: async (ms) => {
      if (++sleeps > 10000) throw new Error("bucle sin fin: la aserción no respeta el timeout");
      t += ms;
      for (const [at, run] of events) if (at <= t && !run.done) {
        run.done = true;
        run();
      }
    },
    time: () => t,
  };
}
const at = (time, run) => [time, run];

describe("createLocator es perezoso", () => {
  test("cada uso vuelve a ejecutar la consulta", () => {
    const dom = [];
    const items = createLocator(() => dom);
    expect(items.count()).toBe(0);
    dom.push({ text: "Escribir tests" });
    expect(items.count()).toBe(1);
    expect(items.text()).toBe("Escribir tests");
    dom.length = 0;
    dom.push({ text: "Otra" });
    expect(items.text()).toBe("Otra");
  });

  test("text() es estricto: 0 o varios elementos lanzan", () => {
    const dom = [];
    const items = createLocator(() => dom);
    expect(() => items.text()).toThrow("strict mode violation: locator resolved to 0 elements");
    dom.push({ text: "a" }, { text: "b" });
    expect(() => items.text()).toThrow("strict mode violation: locator resolved to 2 elements");
    expect(items.first().text()).toBe("a");
  });

  test("filter y first también son perezosos", () => {
    const dom = [{ text: "Escribir tests" }];
    const tests = createLocator(() => dom).filter({ hasText: "tests" });
    expect(tests.count()).toBe(1);
    dom.unshift({ text: "Revisar tests" });
    expect(tests.count()).toBe(2);
    expect(tests.first().text()).toBe("Revisar tests");
    expect(createLocator(() => dom).filter({ hasText: "nada" }).first().count()).toBe(0);
  });
});

describe("toHaveText", () => {
  test("pasa enseguida si ya coincide", async () => {
    const clock = fakeClock();
    await toHaveText(createLocator(() => [{ text: "Listo" }]), "Listo", clock);
    expect(clock.time()).toBe(0);
  });

  test("reintenta hasta que el elemento aparece con el texto esperado", async () => {
    const dom = [];
    const clock = fakeClock([at(400, () => dom.push({ text: "Escribir tests" }))]);
    await toHaveText(createLocator(() => dom), "Escribir tests", clock);
    expect(clock.time()).toBe(400);
  });

  test("al agotar el tiempo informa de lo esperado y lo recibido", async () => {
    const clock = fakeClock();
    const locator = createLocator(() => [{ text: "Cargando" }]);
    await expect(toHaveText(locator, "Listo", { ...clock, timeout: 300 })).rejects.toThrow(
      'expect(locator).toHaveText() failed: expected "Listo", received "Cargando"',
    );
    expect(clock.time()).toBe(300);
  });

  test("si el locator no es estricto al final, relanza ese error", async () => {
    const clock = fakeClock();
    await expect(toHaveText(createLocator(() => []), "x", { ...clock, timeout: 200 })).rejects.toThrow(
      "strict mode violation: locator resolved to 0 elements",
    );
  });
});

describe("toHaveCount", () => {
  test("reintenta hasta que el número coincide", async () => {
    const dom = [{ text: "a" }];
    const clock = fakeClock([at(200, () => dom.push({ text: "b" }))]);
    await toHaveCount(createLocator(() => dom), 2, clock);
    expect(clock.time()).toBe(200);
  });

  test("al agotar el tiempo informa del recuento", async () => {
    const clock = fakeClock();
    await expect(toHaveCount(createLocator(() => [{ text: "a" }]), 3, { ...clock, timeout: 200 })).rejects.toThrow(
      "expect(locator).toHaveCount() failed: expected 3, received 1",
    );
  });

  test("por defecto espera 5000 ms", async () => {
    const clock = fakeClock();
    await expect(toHaveCount(createLocator(() => []), 1, clock)).rejects.toThrow("failed");
    expect(clock.time()).toBe(5000);
  });
});
`,
    },
    solution: {
      "/locators.js": `export function createLocator(query) {
  return {
    count: () => query().length,
    text() {
      const found = query();
      if (found.length !== 1) throw new Error("strict mode violation: locator resolved to " + found.length + " elements");
      return found[0].text;
    },
    filter: ({ hasText }) => createLocator(() => query().filter((el) => el.text.includes(hasText))),
    first: () => createLocator(() => query().slice(0, 1)),
  };
}

async function retry(check, { timeout = 5000, interval = 100, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const start = now();
  while (true) {
    const failure = check();
    if (failure === null) return;
    if (now() - start >= timeout) throw failure;
    await sleep(interval);
  }
}

export function toHaveText(locator, expected, options = {}) {
  return retry(() => {
    try {
      const received = locator.text();
      if (received === expected) return null;
      return new Error('expect(locator).toHaveText() failed: expected "' + expected + '", received "' + received + '"');
    } catch (error) {
      return error;
    }
  }, options);
}

export function toHaveCount(locator, expected, options = {}) {
  return retry(() => {
    const received = locator.count();
    if (received === expected) return null;
    return new Error("expect(locator).toHaveCount() failed: expected " + expected + ", received " + received);
  }, options);
}
`,
    },
    hints: [
      "createLocator no debe llamar a query() al crearse: solo dentro de cada método. Así count() y text() ven el DOM de ese momento.",
      "filter y first devuelven createLocator(() => query()...): un nuevo locator cuya consulta parte de la original.",
      "Escribe una función retry(check, options) que ejecute check() (devuelve null si se cumple o el Error si no) y reutilízala en las dos aserciones.",
    ],
  },
];
