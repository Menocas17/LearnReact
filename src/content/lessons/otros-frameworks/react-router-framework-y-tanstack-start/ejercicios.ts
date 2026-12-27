import type { ExerciseDef } from "@/content/types";

const cargas_por_fase: ExerciseDef = {
  id: "fw-react-router-cargas-por-fase",
  title: "¿Dónde corre cada función de datos?",
  language: "js",
  concepts: ["fw.react-router-framework"],
  instructions: `Modela dónde se ejecuta cada función de datos de una ruta en modo framework (es una **simplificación propia**: \`react-router\` no se importa en el entorno de ejercicios, pero las reglas son las de la documentación y las comprobamos con React Router 8.5.5).

Implementa \`ejecutarCarga(modulo, fase)\`, que devuelve \`{ datos, bitacora }\`. \`modulo\` puede tener \`loader\` y \`clientLoader\`.

- Fase \`"documento"\` (el navegador pide el HTML): corre el \`loader\` en el servidor, si existe (anota \`"servidor: loader"\`). El \`clientLoader\` no corre. Sin \`loader\`, no hay datos ni pasos.
- Fase \`"navegacion"\` (clic en un enlace, en el navegador):
  - Si hay \`clientLoader\`, corre en el navegador (anota \`"navegador: clientLoader"\`) y recibe \`{ serverLoader }\`. Llamar a \`serverLoader()\` pide los datos al servidor: anota \`"red: GET .data"\` y luego \`"servidor: loader"\`, y devuelve lo que devuelve el \`loader\`.
  - Si solo hay \`loader\`, la navegación lo pide por red como \`serverLoader\` (los mismos dos pasos).
  - Sin ninguna de las dos, no hay datos ni pasos.
- Cada llamada crea su propia bitácora (un array nuevo).`,
  starter: { "/cargas.js": `// Modelo simplificado de dónde corre cada función de datos de una ruta en modo framework.
// \`modulo\` es { loader?, clientLoader? }; la bitácora anota qué ocurre y dónde.
export async function ejecutarCarga(modulo, fase) {
  const bitacora = [];
  // TODO: fase "documento" (petición HTML al servidor) y fase "navegacion" (clic en un enlace)
  return { datos: undefined, bitacora };
}
` },
  tests: { "/cargas.test.js": `import { ejecutarCarga } from "./cargas";

describe("ejecutarCarga", () => {
  test("documento: el loader corre en el servidor", async () => {
    const r = await ejecutarCarga({ loader: async () => ({ id: 7 }) }, "documento");
    expect(r.datos).toEqual({ id: 7 });
    expect(r.bitacora).toEqual(["servidor: loader"]);
  });

  test("navegación con solo loader: el navegador lo pide por red y se ejecuta en el servidor", async () => {
    const r = await ejecutarCarga({ loader: async () => ({ id: 7 }) }, "navegacion");
    expect(r.datos).toEqual({ id: 7 });
    expect(r.bitacora).toEqual(["red: GET .data", "servidor: loader"]);
  });

  test("solo clientLoader: no hay nada en el servidor y en la navegación corre en el navegador", async () => {
    const modulo = { clientLoader: async () => "cliente" };
    const doc = await ejecutarCarga(modulo, "documento");
    expect(doc.datos).toBeUndefined();
    expect(doc.bitacora).toEqual([]);
    const nav = await ejecutarCarga(modulo, "navegacion");
    expect(nav.datos).toBe("cliente");
    expect(nav.bitacora).toEqual(["navegador: clientLoader"]);
  });

  test("loader y clientLoader: el servidor en el documento, el cliente al navegar", async () => {
    const modulo = {
      loader: async () => ({ origen: "servidor" }),
      clientLoader: async () => ({ origen: "cliente" }),
    };
    const doc = await ejecutarCarga(modulo, "documento");
    expect(doc.datos).toEqual({ origen: "servidor" });
    expect(doc.bitacora).toEqual(["servidor: loader"]);
    const nav = await ejecutarCarga(modulo, "navegacion");
    expect(nav.datos).toEqual({ origen: "cliente" });
    // El clientLoader no llamó a serverLoader: no hay petición a la red.
    expect(nav.bitacora).toEqual(["navegador: clientLoader"]);
  });

  test("clientLoader que llama a serverLoader: recibe los datos del servidor y los combina", async () => {
    const modulo = {
      loader: async () => ({ precio: 10 }),
      clientLoader: async ({ serverLoader }) => ({ ...(await serverLoader()), local: true }),
    };
    const nav = await ejecutarCarga(modulo, "navegacion");
    expect(nav.datos).toEqual({ precio: 10, local: true });
    expect(nav.bitacora).toEqual(["navegador: clientLoader", "red: GET .data", "servidor: loader"]);
  });

  test("sin loaders no hay datos ni pasos", async () => {
    for (const fase of ["documento", "navegacion"]) {
      const r = await ejecutarCarga({}, fase);
      expect(r.datos).toBeUndefined();
      expect(r.bitacora).toEqual([]);
    }
  });

  test("cada llamada lleva su propia bitácora", async () => {
    const modulo = { loader: async () => 1 };
    const a = await ejecutarCarga(modulo, "navegacion");
    const b = await ejecutarCarga(modulo, "navegacion");
    expect(a.bitacora).not.toBe(b.bitacora);
    expect(b.bitacora).toHaveLength(2);
  });
});
` },
  solution: { "/cargas.js": `export async function ejecutarCarga(modulo, fase) {
  const bitacora = [];

  if (fase === "documento") {
    // En el documento, solo corre el loader del servidor (si lo hay).
    if (!modulo.loader) return { datos: undefined, bitacora };
    bitacora.push("servidor: loader");
    return { datos: await modulo.loader(), bitacora };
  }

  // Navegación en el navegador. El resguardo del loader del servidor es un fetch a ".data".
  const serverLoader = async () => {
    if (!modulo.loader) throw new Error("La ruta no tiene loader en el servidor");
    bitacora.push("red: GET .data");
    bitacora.push("servidor: loader");
    return modulo.loader();
  };

  if (modulo.clientLoader) {
    bitacora.push("navegador: clientLoader");
    return { datos: await modulo.clientLoader({ serverLoader }), bitacora };
  }
  if (modulo.loader) return { datos: await serverLoader(), bitacora };
  return { datos: undefined, bitacora };
}
` },
  hints: ["`serverLoader` es una función que anota los dos pasos de red y servidor y luego llama a `modulo.loader()`.", "En la fase `\"documento\"` no hace falta `serverLoader`: el loader se ejecuta directamente en el servidor.", "El orden de la bitácora cuando el `clientLoader` llama a `serverLoader` es: navegador, red, servidor."],
};

const renderizado_y_spa: ExerciseDef = {
  id: "fw-react-router-renderizado-y-spa",
  title: "Estrategia de renderizado y errores del modo SPA",
  language: "js",
  concepts: ["fw.react-router-framework"],
  instructions: `Modela dos decisiones de \`react-router.config.ts\` (**simplificación propia**; en la realidad \`prerender\` es una función asíncrona que devuelve las URLs).

1. \`estrategia(config, url)\` devuelve cómo se produce el HTML de una URL: \`"spa"\` si \`config.ssr\` es \`false\`; \`"prerender"\` si la URL (comparada exactamente) está en \`config.prerender\`; y \`"servidor"\` en otro caso (también cuando \`ssr\` no se indica: es el valor por defecto).
2. \`erroresSpa(config, rutas)\` devuelve la lista de errores que daría el build en modo SPA. Con \`ssr: false\`, una ruta que no es la raíz no puede exportar \`loader\` ni \`action\`. Cada ruta con exports no válidos produce **un** mensaje con el formato de React Router: \`\`SPA Mode: N invalid route export(s) in \`archivo\`: \`loader\`, \`action\` \`\` (los nombres entre acentos graves, separados por coma y en el orden \`loader\`, \`action\`). Con \`ssr: true\` no hay errores. \`rutas\` es \`[{ archivo, raiz?, exports: string[] }]\`.`,
  starter: { "/render.js": `// Dos comprobaciones sobre react-router.config.ts, simplificadas.
// config = { ssr: boolean, prerender?: string[] }; en la realidad \`prerender\` es una función asíncrona.

/** "prerender" | "servidor" | "spa": cómo se produce el HTML de una URL. */
export function estrategia(config, url) {
  return "servidor";
}

/**
 * Con ssr: false, las rutas que no son la raíz no pueden exportar \`loader\` ni \`action\`.
 * rutas = [{ archivo, raiz?, exports: string[] }]. Devuelve la lista de mensajes de error.
 */
export function erroresSpa(config, rutas) {
  return [];
}
` },
  tests: { "/render.test.js": `import { estrategia, erroresSpa } from "./render";

describe("estrategia", () => {
  test("con ssr: true, las URLs de prerender son estáticas y el resto se renderiza en el servidor", () => {
    const config = { ssr: true, prerender: ["/", "/productos/7"] };
    expect(estrategia(config, "/")).toBe("prerender");
    expect(estrategia(config, "/productos/7")).toBe("prerender");
    expect(estrategia(config, "/productos/8")).toBe("servidor");
  });

  test("sin lista de prerender, todo va al servidor (también si ssr no se indica)", () => {
    expect(estrategia({ ssr: true }, "/")).toBe("servidor");
    expect(estrategia({}, "/algo")).toBe("servidor");
  });

  test("con ssr: false es una SPA", () => {
    expect(estrategia({ ssr: false }, "/productos/7")).toBe("spa");
  });

  test("la comparación de URLs es exacta", () => {
    expect(estrategia({ ssr: true, prerender: ["/productos"] }, "/productos/7")).toBe("servidor");
  });
});

describe("erroresSpa", () => {
  const rutas = [
    { archivo: "root.tsx", raiz: true, exports: ["default", "loader", "Layout"] },
    { archivo: "routes/producto.tsx", exports: ["default", "loader", "action"] },
    { archivo: "routes/lista.tsx", exports: ["default", "clientLoader", "clientAction"] },
    { archivo: "routes/ofertas.tsx", exports: ["default", "action"] },
  ];

  test("con ssr: true no hay errores", () => {
    expect(erroresSpa({ ssr: true }, rutas)).toEqual([]);
  });

  test("con ssr: false, loader y action de rutas no raíz son errores, con el formato de React Router", () => {
    expect(erroresSpa({ ssr: false }, rutas)).toEqual([
      "SPA Mode: 2 invalid route export(s) in \`routes/producto.tsx\`: \`loader\`, \`action\`",
      "SPA Mode: 1 invalid route export(s) in \`routes/ofertas.tsx\`: \`action\`",
    ]);
  });

  test("clientLoader y clientAction son válidos, y la raíz puede tener loader", () => {
    expect(erroresSpa({ ssr: false }, [rutas[0], rutas[2]])).toEqual([]);
  });

  test("el orden de los nombres es siempre loader, action", () => {
    const r = [{ archivo: "x.tsx", exports: ["action", "loader"] }];
    expect(erroresSpa({ ssr: false }, r)).toEqual(["SPA Mode: 2 invalid route export(s) in \`x.tsx\`: \`loader\`, \`action\`"]);
  });
});
` },
  solution: { "/render.js": `export function estrategia(config, url) {
  if (config.ssr === false) return "spa";
  if ((config.prerender ?? []).includes(url)) return "prerender";
  return "servidor";
}

const SOLO_SERVIDOR = ["loader", "action"];

export function erroresSpa(config, rutas) {
  if (config.ssr !== false) return [];
  const errores = [];
  for (const ruta of rutas) {
    if (ruta.raiz) continue;
    const invalidos = SOLO_SERVIDOR.filter((nombre) => ruta.exports.includes(nombre));
    if (invalidos.length > 0) {
      const lista = invalidos.map((n) => "\`" + n + "\`").join(", ");
      errores.push(\`SPA Mode: \${invalidos.length} invalid route export(s) in \\\`\${ruta.archivo}\\\`: \${lista}\`);
    }
  }
  return errores;
}
` },
  hints: ["`config.prerender ?? []` evita fallar cuando no hay lista.", "Filtra `[\"loader\", \"action\"]` por los que aparecen en `ruta.exports`: así el orden sale siempre igual.", "Para los acentos graves del mensaje puedes concatenar con \"`\" o escapar los acentos graves dentro de una plantilla."],
};

const tipos_server_fn: ExerciseDef = {
  id: "fw-tanstack-tipos-server-fn",
  title: "Tipos de una server function",
  language: "ts",
  concepts: ["fw.tanstack-start"],
  instructions: `Así consigue TanStack Start que una server function esté tipada de extremo a extremo (esto modela la idea, no la librería: \`@tanstack/react-start\` no se importa aquí). En \`/server-fn.ts\`, \`crearServerFn()\` ya funciona en tiempo de ejecución, pero todos los tipos son el comodín. Tu trabajo es de **tipos**:

- \`crearServerFn().validator(f).handler(g)\` devuelve una función que exige \`{ data }\` con el **tipo que acepta el validador** \`f\` (tipo deducido de su parámetro) y devuelve una promesa del **tipo que devuelve el handler** \`g\` (también cuando el handler es \`async\`). Pasar un \`data\` de otro tipo debe dar **TS2322** y llamarla sin argumentos, **TS2554**.
- Dentro del handler, \`data\` tiene el tipo del validador (una propiedad inexistente da **TS2339**).
- Sin validador, \`crearServerFn().handler(g)\` devuelve una función **sin parámetros** (pasarle un argumento da **TS2554**).
- No uses el tipo comodín (\`any\`) en ningún sitio del archivo, ni en comentarios.`,
  starter: { "/server-fn.ts": `// Un \`createServerFn\` en miniatura. En tiempo de ejecución funciona, pero los tipos son demasiado
// flojos: tu trabajo es de TIPOS. Haz que el tipo de \`data\` salga del validador y que el tipo de
// retorno salga del handler, sin usar el tipo comodín.
export function crearServerFn() {
  return {
    validator(validar: (d: any) => any) {
      return {
        handler(fn: (ctx: { data: any }) => any) {
          return async (opts: { data: any }): Promise<any> => fn({ data: validar(opts.data) });
        },
      };
    },
    handler(fn: () => any) {
      return async (): Promise<any> => fn();
    },
  };
}
` },
  tests: { "/server-fn.test.ts": `const PRELUDIO = \`import { crearServerFn } from "./server-fn";
export const getInfo = crearServerFn()
  .validator((d: { id: string }) => d)
  .handler(async ({ data }) => ({ id: data.id, n: data.id.length }));
export const ping = crearServerFn().handler(async () => 42);
\`;

const con = (cuerpo: string) => ({ ...studentFiles(), "/uso.ts": PRELUDIO + cuerpo });

test("el módulo compila y no usa el tipo comodín", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/server-fn.ts"]).not.toMatch(/\\bany\\b/);
});

test("el uso correcto compila y el resultado conserva sus tipos", async () => {
  await expectNoTypeErrors(
    con(\`
export async function main() {
  const r = await getInfo({ data: { id: "a" } });
  const n: number = r.n;
  const id: string = r.id;
  const p: number = await ping();
  return [n, id, p];
}
\`),
  );
});

test("pasar a data un tipo distinto del validador da TS2322", async () => {
  await expectTypeError(con('export const x = getInfo({ data: { id: 1 } });'), 2322);
});

test("llamar sin data da TS2554 (se esperaba 1 argumento)", async () => {
  await expectTypeError(con("export const x = getInfo();"), 2554);
});

test("una función sin validador no admite argumentos: TS2554", async () => {
  await expectTypeError(con("export const x = ping({ data: 1 });"), 2554);
});

test("el tipo de retorno viene del handler: asignar n a string da TS2322", async () => {
  await expectTypeError(
    con(\`export async function main() { const r = await getInfo({ data: { id: "a" } }); const s: string = r.n; return s; }\`),
    2322,
  );
  await expectTypeError(con("export async function main() { const s: string = await ping(); return s; }"), 2322);
});

test("una propiedad que el handler no devuelve da TS2339", async () => {
  await expectTypeError(
    con(\`export async function main() { const r = await getInfo({ data: { id: "a" } }); return r.inexistente; }\`),
    2339,
  );
});

test("dentro del handler, data tiene el tipo del validador (una propiedad inexistente da TS2339)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/otro.ts": \`import { crearServerFn } from "./server-fn";
export const f = crearServerFn().validator((d: { id: string }) => d).handler(async ({ data }) => data.noExiste);
\`,
    },
    2339,
  );
});

test("en tiempo de ejecución valida antes de llamar al handler", async () => {
  const { crearServerFn } = await import("./server-fn");
  const llamadas: unknown[] = [];
  const f = crearServerFn()
    .validator((d: { n: number }) => {
      if (typeof d.n !== "number") throw new Error("n debe ser un número");
      return d;
    })
    .handler(async ({ data }) => {
      llamadas.push(data);
      return data.n * 2;
    });
  expect(await f({ data: { n: 4 } })).toBe(8);
  await expect(f({ data: { n: "4" } as unknown as { n: number } })).rejects.toThrow("n debe ser un número");
  expect(llamadas).toEqual([{ n: 4 }]);
  const ping = crearServerFn().handler(() => "pong");
  expect(await ping()).toBe("pong");
});
` },
  solution: { "/server-fn.ts": `type Contexto<TIn> = { data: TIn };

/** La función que ve el cliente: exige \`data\` del tipo del validador y devuelve lo que devuelve el handler. */
export type ServerFn<TIn, TOut> = (opts: Contexto<TIn>) => Promise<TOut>;

export function crearServerFn() {
  return {
    validator<TIn>(validar: (d: TIn) => TIn) {
      return {
        handler<TOut>(fn: (ctx: Contexto<TIn>) => TOut | Promise<TOut>): ServerFn<TIn, TOut> {
          return async (opts) => fn({ data: validar(opts.data) });
        },
      };
    },
    handler<TOut>(fn: () => TOut | Promise<TOut>): () => Promise<TOut> {
      return async () => fn();
    },
  };
}
` },
  hints: ["Haz genérico el método `validator`: `validator<TIn>(validar: (d: TIn) => TIn)`.", "`handler<TOut>(fn: (ctx: { data: TIn }) => TOut | Promise<TOut>)` deduce `TOut` aunque el handler sea `async`.", "El resultado es `(opts: { data: TIn }) => Promise<TOut>`; sin validador, `() => Promise<TOut>`."],
};

const resguardo_rpc: ExerciseDef = {
  id: "fw-tanstack-resguardo-rpc",
  title: "El resguardo del cliente y el servidor de una server function",
  language: "js",
  concepts: ["fw.tanstack-start"],
  instructions: `Modela lo que hace el build de TanStack Start con una \`createServerFn\` (**simplificación propia**: el transporte real serializa con otro formato; aquí \`data\` viaja tal cual). En \`/rpc.js\` implementa dos funciones sobre \`defs = { nombre: { id, method?, validator?, handler } }\`:

- \`compilarParaCliente(defs, transporte)\` devuelve \`{ nombre: async (opts) => ... }\`. Cada resguardo llama a \`transporte({ method, url, data })\`, donde \`method\` es el de la definición (**\`"GET"\` por defecto**), \`url\` es \`"/_serverFn/" + id\` y \`data\` es \`opts?.data\`. Si la respuesta es \`{ ok: true, valor }\` devuelve \`valor\`; si es \`{ ok: false, error }\`, lanza \`new Error(error)\`. El cliente **nunca** ejecuta ni captura el \`handler\` ni el \`validator\`.
- \`crearServidor(defs).atender({ method, url, data })\` devuelve \`{ ok: true, valor }\` o \`{ ok: false, error }\`. Busca la definición por URL (si no existe, \`error: "No existe la server function"\`), comprueba que el método coincide (si no, \`"Método no permitido"\`), ejecuta el \`validator\` (si lo hay) y luego el \`handler({ data })\`. Si el validador o el handler lanzan, devuelve \`{ ok: false, error: mensaje }\` sin ejecutar lo que falta.`,
  starter: { "/rpc.js": `// Un modelo del reparto que hace TanStack Start al compilar una \`createServerFn\`.
// defs = { [nombre]: { id, method?: "GET" | "POST", validator?, handler } }  (código del servidor)

/**
 * Lo que recibe el navegador: por cada definición, un resguardo (stub) que NO contiene el handler y
 * llama a \`transporte({ method, url, data })\`. El GET es el método por defecto y la URL es \`/_serverFn/<id>\`.
 * Si la respuesta es { ok: true, valor } devuelve \`valor\`; si es { ok: false, error }, lanza un Error con ese texto.
 */
export function compilarParaCliente(defs, transporte) {
  return {};
}

/** El servidor: \`atender({ method, url, data })\` devuelve { ok: true, valor } o { ok: false, error }. */
export function crearServidor(defs) {
  return {
    async atender(peticion) {
      return { ok: false, error: "sin implementar" };
    },
  };
}
` },
  tests: { "/rpc.test.js": `import { compilarParaCliente, crearServidor } from "./rpc";

function definiciones(registro = []) {
  return {
    getInfo: {
      id: "abc123",
      validator: (d) => {
        if (typeof d?.id !== "string") throw new Error("id debe ser un string");
        return d;
      },
      handler: async ({ data }) => {
        registro.push("handler " + data.id);
        return { id: data.id, secreto: "SECRETO-SOLO-SERVIDOR".length };
      },
    },
    guardar: {
      id: "def456",
      method: "POST",
      handler: async ({ data }) => {
        registro.push("guardar");
        return { guardado: data };
      },
    },
  };
}

describe("compilarParaCliente", () => {
  test("el resguardo llama al transporte con GET por defecto y la URL /_serverFn/<id>", async () => {
    const peticiones = [];
    const cliente = compilarParaCliente(definiciones(), async (p) => {
      peticiones.push(p);
      return { ok: true, valor: "x" };
    });
    expect(await cliente.getInfo({ data: { id: "z" } })).toBe("x");
    await cliente.guardar({ data: 1 });
    expect(peticiones).toEqual([
      { method: "GET", url: "/_serverFn/abc123", data: { id: "z" } },
      { method: "POST", url: "/_serverFn/def456", data: 1 },
    ]);
  });

  test("el cliente nunca ejecuta el handler ni el validador", async () => {
    const registro = [];
    const defs = definiciones(registro);
    let validado = false;
    defs.getInfo.validator = () => {
      validado = true;
    };
    const cliente = compilarParaCliente(defs, async () => ({ ok: true, valor: 1 }));
    await cliente.getInfo({ data: { id: "z" } });
    expect(registro).toEqual([]);
    expect(validado).toBe(false);
  });

  test("una llamada sin argumentos envía data undefined", async () => {
    let enviado;
    const cliente = compilarParaCliente(definiciones(), async (p) => {
      enviado = p;
      return { ok: true, valor: null };
    });
    await cliente.guardar();
    expect(enviado.data).toBeUndefined();
  });

  test("un error del servidor se convierte en un Error en el cliente", async () => {
    const cliente = compilarParaCliente(definiciones(), async () => ({ ok: false, error: "boom" }));
    await expect(cliente.getInfo({ data: { id: "z" } })).rejects.toThrow("boom");
  });
});

describe("crearServidor", () => {
  test("de extremo a extremo: el handler se ejecuta una sola vez, en el servidor", async () => {
    const registro = [];
    const defs = definiciones(registro);
    const servidor = crearServidor(defs);
    const cliente = compilarParaCliente(defs, (p) => servidor.atender(p));
    expect(await cliente.getInfo({ data: { id: "z" } })).toEqual({ id: "z", secreto: 21 });
    expect(registro).toEqual(["handler z"]);
  });

  test("el validador se ejecuta en el servidor y, si falla, el handler no corre", async () => {
    const registro = [];
    const defs = definiciones(registro);
    const servidor = crearServidor(defs);
    const cliente = compilarParaCliente(defs, (p) => servidor.atender(p));
    await expect(cliente.getInfo({ data: { id: 1 } })).rejects.toThrow("id debe ser un string");
    expect(registro).toEqual([]);
  });

  test("una URL desconocida y un método distinto del declarado se rechazan", async () => {
    const registro = [];
    const servidor = crearServidor(definiciones(registro));
    expect((await servidor.atender({ method: "GET", url: "/_serverFn/nada", data: 1 })).ok).toBe(false);
    const post = await servidor.atender({ method: "POST", url: "/_serverFn/abc123", data: { id: "z" } });
    expect(post.ok).toBe(false);
    const get = await servidor.atender({ method: "GET", url: "/_serverFn/def456", data: 1 });
    expect(get.ok).toBe(false);
    expect(registro).toEqual([]);
  });

  test("una función sin validador recibe data tal cual", async () => {
    const servidor = crearServidor(definiciones());
    const r = await servidor.atender({ method: "POST", url: "/_serverFn/def456", data: { a: 1 } });
    expect(r).toEqual({ ok: true, valor: { guardado: { a: 1 } } });
  });

  test("si el handler lanza, la respuesta lleva el mensaje", async () => {
    const servidor = crearServidor({
      f: {
        id: "q",
        handler: async () => {
          throw new Error("fallo interno");
        },
      },
    });
    expect(await servidor.atender({ method: "GET", url: "/_serverFn/q" })).toEqual({ ok: false, error: "fallo interno" });
  });
});
` },
  solution: { "/rpc.js": `const PREFIJO = "/_serverFn/";
const metodoDe = (def) => def.method ?? "GET";

export function compilarParaCliente(defs, transporte) {
  const cliente = {};
  for (const [nombre, def] of Object.entries(defs)) {
    // Solo se captura lo necesario para llamar por red: nunca \`def.handler\` ni \`def.validator\`.
    const metodo = metodoDe(def);
    const url = PREFIJO + def.id;
    cliente[nombre] = async (opts) => {
      const respuesta = await transporte({ method: metodo, url, data: opts?.data });
      if (!respuesta.ok) throw new Error(respuesta.error);
      return respuesta.valor;
    };
  }
  return cliente;
}

export function crearServidor(defs) {
  const porUrl = new Map(Object.values(defs).map((def) => [PREFIJO + def.id, def]));
  return {
    async atender({ method, url, data }) {
      const def = porUrl.get(url);
      if (!def) return { ok: false, error: "No existe la server function" };
      if (method !== metodoDe(def)) return { ok: false, error: "Método no permitido" };
      try {
        const entrada = def.validator ? def.validator(data) : data;
        return { ok: true, valor: await def.handler({ data: entrada }) };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}
` },
  hints: ["Dentro del bucle del cliente solo captura `metodo` y `url`, no `def`.", "En el servidor, indexa las definiciones por `\"/_serverFn/\" + def.id`.", "Pon la validación y el handler dentro de un mismo `try`."],
};

export const ejercicios: readonly ExerciseDef[] = [cargas_por_fase, renderizado_y_spa, tipos_server_fn, resguardo_rpc];
