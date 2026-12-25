import type { ExerciseDef } from "@/content/types";

/** Emparejador de rutas anidadas que comparten los dos primeros ejercicios (ya implementado). */
const MATCH_JS = `/**
 * Empareja un pathname con un árbol de rutas anidadas y devuelve la cadena de coincidencias
 * (de la raíz a la hoja) o null. Cada coincidencia es { ruta, params } con SUS params.
 * Un path "" es una ruta índice; "/" es la raíz; ":x" es un segmento dinámico.
 */
export function emparejar(rutas, pathname) {
  const segmentos = pathname.split("/").filter(Boolean);
  return buscar(rutas, segmentos);
}

function buscar(rutas, segmentos) {
  for (const ruta of rutas) {
    const propios = ruta.path === "/" || ruta.path === "" ? [] : ruta.path.split("/").filter(Boolean);
    if (propios.length > segmentos.length) continue;
    const params = {};
    let encaja = true;
    propios.forEach((p, i) => {
      if (p.startsWith(":")) params[p.slice(1)] = decodeURIComponent(segmentos[i]);
      else if (p !== segmentos[i]) encaja = false;
    });
    if (!encaja) continue;
    const resto = segmentos.slice(propios.length);
    if (ruta.children) {
      const hijas = buscar(ruta.children, resto);
      if (hijas) return [{ ruta, params }, ...hijas];
    }
    if (resto.length === 0) return [{ ruta, params }];
  }
  return null;
}
`;

const RESPUESTAS_JS = `/** Utilidades parecidas a redirect() y data() de React Router (simplificadas). */
export class RespuestaDatos {
  constructor(valor, status = 200) {
    this.valor = valor;
    this.status = status;
  }
}

export function data(valor, init = {}) {
  return new RespuestaDatos(valor, init.status ?? 200);
}

export function redirect(destino, status = 302) {
  return new Response(null, { status, headers: { Location: destino } });
}
`;

// ---------------------------------------------------------------------------------------------
// 1. Mini-router con loaders
// ---------------------------------------------------------------------------------------------

const ROUTER_1_SOLUCION = `import { emparejar } from "./match.js";

// Mini-router: simplificación propia de lo que hace createMemoryRouter de React Router.
export function crearRouter(rutas) {
  let estado = { estado: "idle", ubicacion: null, datos: {}, errores: {}, noEncontrada: false };
  const oyentes = new Set();
  let ultima = 0;

  function cambiar(parcial) {
    estado = { ...estado, ...parcial };
    for (const oyente of oyentes) oyente(estado);
  }

  async function navegar(url) {
    const id = ++ultima;
    const destino = new URL(url, "http://localhost");
    const ubicacion = destino.pathname + destino.search;
    const coincidencias = emparejar(rutas, destino.pathname);
    if (!coincidencias) {
      cambiar({ estado: "idle", ubicacion, datos: {}, errores: {}, noEncontrada: true });
      return;
    }
    cambiar({ estado: "loading" });
    const params = Object.assign({}, ...coincidencias.map((c) => c.params));
    const request = new Request(destino.href);
    const resultados = await Promise.allSettled(
      coincidencias.map(({ ruta }) => (async () => (ruta.loader ? ruta.loader({ params, request }) : undefined))()),
    );
    if (id !== ultima) return; // otra navegación ha ocupado su lugar
    const datos = {};
    const errores = {};
    coincidencias.forEach(({ ruta }, i) => {
      if (!ruta.loader) return;
      const r = resultados[i];
      if (r.status === "fulfilled") datos[ruta.id] = r.value;
      else errores[ruta.id] = r.reason;
    });
    cambiar({ estado: "idle", ubicacion, datos, errores, noEncontrada: false });
  }

  return {
    get estado() {
      return estado;
    },
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    navegar,
  };
}
`;

const ROUTER_1_INICIAL = `import { emparejar } from "./match.js";

// Mini-router: simplificación propia de lo que hace createMemoryRouter de React Router.
export function crearRouter(rutas) {
  let estado = { estado: "idle", ubicacion: null, datos: {}, errores: {}, noEncontrada: false };
  const oyentes = new Set();
  let ultima = 0;

  // Fusiona un cambio en el estado y avisa a los suscriptores (ya hecho).
  function cambiar(parcial) {
    estado = { ...estado, ...parcial };
    for (const oyente of oyentes) oyente(estado);
  }

  async function navegar(url) {
    // TODO: ver el enunciado. Tienes disponibles emparejar, cambiar y ultima.
    throw new Error("Sin implementar");
  }

  return {
    get estado() {
      return estado;
    },
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    navegar,
  };
}
`;

const ROUTER_1_TEST = `import { crearRouter } from "./router.js";

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function crearRutas(log = []) {
  return [
    {
      id: "raiz",
      path: "/",
      loader: async () => {
        log.push("raiz:inicio");
        await espera(10);
        log.push("raiz:fin");
        return "R";
      },
      children: [
        { id: "inicio", path: "", loader: () => "I" },
        {
          id: "tarea",
          path: "tareas/:id",
          loader: async ({ params }) => {
            log.push("tarea:inicio");
            await espera(1);
            log.push("tarea:fin");
            return "T" + params.id;
          },
        },
        { id: "buscar", path: "buscar", loader: ({ request }) => new URL(request.url).searchParams.get("q") },
        {
          id: "rota",
          path: "rota",
          loader: () => {
            throw new Error("boom");
          },
        },
        {
          id: "lenta",
          path: "lenta/:ms",
          loader: async ({ params }) => {
            await espera(Number(params.ms));
            return params.ms;
          },
        },
      ],
    },
  ];
}

describe("navegar y loaders", () => {
  test("guarda los datos de cada loader por id de ruta y pasa los params", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/tareas/7");
    expect(router.estado.estado).toBe("idle");
    expect(router.estado.ubicacion).toBe("/tareas/7");
    expect(router.estado.datos).toEqual({ raiz: "R", tarea: "T7" });
    expect(router.estado.errores).toEqual({});
    expect(router.estado.noEncontrada).toBe(false);
  });

  test("params es la unión de los params de toda la cadena, también para el loader del padre", async () => {
    const router = crearRouter([
      {
        id: "proyecto",
        path: "/proyectos/:pid",
        loader: ({ params }) => "P" + JSON.stringify(params),
        children: [{ id: "tarea", path: "tareas/:tid", loader: ({ params }) => "T" + JSON.stringify(params) }],
      },
    ]);
    await router.navegar("/proyectos/4/tareas/9");
    expect(router.estado.datos).toEqual({
      proyecto: 'P{"pid":"4","tid":"9"}',
      tarea: 'T{"pid":"4","tid":"9"}',
    });
  });

  test("la ruta índice también cuenta", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/");
    expect(router.estado.datos).toEqual({ raiz: "R", inicio: "I" });
  });

  test("el loader recibe un Request estándar con la URL completa", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/buscar?q=hola");
    expect(router.estado.datos.buscar).toBe("hola");
    expect(router.estado.ubicacion).toBe("/buscar?q=hola");
  });

  test("los loaders de todas las rutas coincidentes arrancan a la vez (en paralelo)", async () => {
    const log = [];
    const router = crearRouter(crearRutas(log));
    await router.navegar("/tareas/1");
    expect(log).toEqual(["raiz:inicio", "tarea:inicio", "tarea:fin", "raiz:fin"]);
  });
});

describe("estado durante la carga", () => {
  test("mientras cargan los loaders el estado es loading y se conservan los datos anteriores", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/tareas/1");
    const pendiente = router.navegar("/tareas/2");
    expect(router.estado.estado).toBe("loading");
    expect(router.estado.ubicacion).toBe("/tareas/1");
    expect(router.estado.datos.tarea).toBe("T1");
    await pendiente;
    expect(router.estado.estado).toBe("idle");
    expect(router.estado.datos.tarea).toBe("T2");
  });

  test("los suscriptores ven loading y luego idle", async () => {
    const router = crearRouter(crearRutas());
    const vistos = [];
    router.suscribir((s) => vistos.push(s.estado));
    await router.navegar("/tareas/3");
    expect(vistos).toEqual(["loading", "idle"]);
  });
});

describe("errores y rutas inexistentes", () => {
  test("un loader que falla (aunque lo haga de forma síncrona) deja su error y no tumba a los demás", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/rota");
    expect(router.estado.estado).toBe("idle");
    expect(router.estado.datos).toEqual({ raiz: "R" });
    expect(router.estado.errores.rota).toBeInstanceOf(Error);
    expect(router.estado.errores.rota.message).toBe("boom");
  });

  test("una URL que no casa con ninguna ruta marca noEncontrada y vacía los datos", async () => {
    const router = crearRouter(crearRutas());
    await router.navegar("/tareas/1");
    await router.navegar("/nada/por/aqui");
    expect(router.estado.noEncontrada).toBe(true);
    expect(router.estado.datos).toEqual({});
    expect(router.estado.ubicacion).toBe("/nada/por/aqui");
    expect(router.estado.estado).toBe("idle");
  });
});

describe("navegaciones interrumpidas", () => {
  test("gana la última navegación aunque la primera termine después", async () => {
    const router = crearRouter(crearRutas());
    const vistos = [];
    router.suscribir((s) => vistos.push(s.estado));
    const primera = router.navegar("/lenta/40");
    const segunda = router.navegar("/lenta/2");
    await Promise.all([primera, segunda]);
    await espera(60);
    expect(router.estado.ubicacion).toBe("/lenta/2");
    expect(router.estado.datos.lenta).toBe("2");
    expect(vistos.filter((e) => e === "idle")).toHaveLength(1);
  });
});
`;

const mini_router_loaders: ExerciseDef = {
  id: "routing-mini-router-loaders",
  title: "Un mini-router con loaders",
  language: "js",
  concepts: ["routing.loaders-actions"],
  instructions: `Reconstruye por dentro lo que hace \`createMemoryRouter\` de React Router cuando navegas. **Es una simplificación propia**: la librería no se importa en este entorno, pero el comportamiento está comprobado contra React Router real.

El emparejador de rutas anidadas (\`emparejar\`, en \`/match.js\`) ya está hecho. Completa \`navegar(url)\` en \`/router.js\`:

1. Cada llamada incrementa \`ultima\` y calcula \`ubicacion = pathname + search\` (con \`new URL(url, "http://localhost")\`).
2. Si ninguna ruta casa: \`cambiar({ estado: "idle", ubicacion, datos: {}, errores: {}, noEncontrada: true })\` y termina.
3. Si casan: \`cambiar({ estado: "loading" })\` (los datos y la ubicación anteriores se conservan mientras carga).
4. Llama a **todos** los loaders de la cadena de coincidencias **a la vez** (antes de esperar a ninguno), con \`{ params, request }\`: \`params\` es la unión de los params de todas las coincidencias y \`request\` un \`new Request(destino.href)\`. Un loader puede lanzar de forma síncrona o devolver una promesa rechazada: no debe tumbar a los demás.
5. Cuando todos han terminado, si esta navegación ya no es la última (\`id !== ultima\`), no hagas nada: la ha reemplazado otra.
6. Si sigue siendo la última, confirma con \`cambiar({ estado: "idle", ubicacion, datos, errores, noEncontrada: false })\`, donde \`datos[ruta.id]\` es el valor de cada loader que terminó bien y \`errores[ruta.id]\` la razón de cada uno que falló. Las rutas sin loader no aparecen.`,
  starter: { "/match.js": MATCH_JS, "/router.js": ROUTER_1_INICIAL },
  tests: { "/router.test.js": ROUTER_1_TEST },
  solution: { "/match.js": MATCH_JS, "/router.js": ROUTER_1_SOLUCION },
  hints: [
    "Para lanzar todos a la vez sin que un fallo síncrono rompa el resto: `Promise.allSettled(coincidencias.map(({ ruta }) => (async () => ruta.loader({ params, request }))()))`.",
    "`Object.assign({}, ...coincidencias.map((c) => c.params))` junta los params de toda la cadena.",
    "Incrementa `ultima` al principio, antes de cualquier `await`, y compárala con el `id` guardado al volver.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 2. Actions y revalidación
// ---------------------------------------------------------------------------------------------

const ROUTER_2_BASE = (enviar: string) => `import { emparejar } from "./match.js";
import { RespuestaDatos } from "./respuestas.js";

// Mini-router con actions: simplificación propia de lo que hace React Router.
export function crearRouter(rutas) {
  let estado = { estado: "idle", ubicacion: null, datos: {}, errores: {}, datosAccion: {}, noEncontrada: false };
  const oyentes = new Set();
  let ultima = 0;

  function cambiar(parcial) {
    estado = { ...estado, ...parcial };
    for (const oyente of oyentes) oyente(estado);
  }

  // Ya implementado: ejecuta los loaders de la URL y confirma el resultado.
  // Si conservarAccion es true, mantiene estado.datosAccion; si no, lo vacía.
  async function cargar(url, conservarAccion = false) {
    const id = ++ultima;
    const destino = new URL(url, "http://localhost");
    const ubicacion = destino.pathname + destino.search;
    const coincidencias = emparejar(rutas, destino.pathname);
    if (!coincidencias) {
      cambiar({ estado: "idle", ubicacion, datos: {}, errores: {}, datosAccion: {}, noEncontrada: true });
      return;
    }
    if (estado.estado !== "loading") cambiar({ estado: "loading" });
    const params = Object.assign({}, ...coincidencias.map((c) => c.params));
    const request = new Request(destino.href);
    const resultados = await Promise.allSettled(
      coincidencias.map(({ ruta }) => (async () => (ruta.loader ? ruta.loader({ params, request }) : undefined))()),
    );
    if (id !== ultima) return;
    const datos = {};
    const errores = {};
    coincidencias.forEach(({ ruta }, i) => {
      if (!ruta.loader) return;
      const r = resultados[i];
      if (r.status === "fulfilled") datos[ruta.id] = r.value;
      else errores[ruta.id] = r.reason;
    });
    cambiar({
      estado: "idle",
      ubicacion,
      datos,
      errores,
      datosAccion: conservarAccion ? estado.datosAccion : {},
      noEncontrada: false,
    });
  }

  const navegar = (url) => cargar(url, false);

${enviar}

  return {
    get estado() {
      return estado;
    },
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    navegar,
    enviar,
  };
}
`;

const ENVIAR_SOLUCION = `  async function enviar(url, formData) {
    const destino = new URL(url, "http://localhost");
    const coincidencias = emparejar(rutas, destino.pathname);
    const hoja = coincidencias ? coincidencias[coincidencias.length - 1].ruta : null;
    if (!hoja || !hoja.action) {
      const clave = hoja ? hoja.id : "404";
      cambiar({ estado: "idle", errores: { [clave]: new Error("405: la ruta no tiene action") } });
      return;
    }
    cambiar({ estado: "submitting" });
    const params = Object.assign({}, ...coincidencias.map((c) => c.params));
    const request = new Request(destino.href, { method: "POST", body: formData });
    let resultado;
    try {
      resultado = await hoja.action({ params, request });
    } catch (error) {
      cambiar({ estado: "idle", errores: { [hoja.id]: error } });
      return;
    }
    if (resultado instanceof Response && resultado.status >= 300 && resultado.status < 400) {
      await cargar(resultado.headers.get("Location"));
      return;
    }
    if (resultado instanceof RespuestaDatos && resultado.status >= 400) {
      cambiar({ estado: "idle", datosAccion: { [hoja.id]: resultado.valor } });
      return;
    }
    const valor = resultado instanceof RespuestaDatos ? resultado.valor : resultado;
    cambiar({ estado: "loading", datosAccion: { [hoja.id]: valor } });
    await cargar(url, true);
  }`;

const ENVIAR_INICIAL = `  async function enviar(url, formData) {
    // TODO: ver el enunciado. Tienes disponibles emparejar, cambiar, cargar y RespuestaDatos.
    throw new Error("Sin implementar");
  }`;

const ROUTER_2_TEST = `import { crearRouter } from "./router.js";
import { data, redirect } from "./respuestas.js";

function crearApp() {
  const db = { tareas: ["a"], llamadasLoader: 0, titulos: [], metodos: [] };
  const rutas = [
    {
      id: "raiz",
      path: "/",
      children: [
        {
          id: "tareas",
          path: "tareas",
          loader: () => {
            db.llamadasLoader++;
            return [...db.tareas];
          },
          action: async ({ request }) => {
            db.metodos.push(request.method);
            const fd = await request.formData();
            const titulo = String(fd.get("titulo") ?? "").trim();
            db.titulos.push(titulo);
            if (titulo === "boom") throw new Error("fallo del servidor");
            if (titulo === "ir") return redirect("/tareas/9");
            if (!titulo) return data({ errores: { titulo: "Falta el título" } }, { status: 400 });
            if (titulo === "creada") return data({ ok: true }, { status: 201 });
            db.tareas.push(titulo);
            return { ok: true };
          },
        },
        { id: "detalle", path: "tareas/:id", loader: ({ params }) => "detalle " + params.id },
        { id: "solo-lectura", path: "lectura", loader: () => "ok" },
      ],
    },
  ];
  return { db, router: crearRouter(rutas) };
}

const formulario = (titulo) => {
  const fd = new FormData();
  if (titulo !== undefined) fd.set("titulo", titulo);
  return fd;
};

describe("enviar: action correcta", () => {
  test("pasa un Request POST con el formData, guarda el resultado y revalida los loaders", async () => {
    const { db, router } = crearApp();
    await router.navegar("/tareas");
    expect(router.estado.datos.tareas).toEqual(["a"]);
    expect(db.llamadasLoader).toBe(1);

    await router.enviar("/tareas", formulario("  b  "));
    expect(db.metodos).toEqual(["POST"]);
    expect(db.titulos).toEqual(["b"]);
    expect(router.estado.datosAccion).toEqual({ tareas: { ok: true } });
    expect(router.estado.datos.tareas).toEqual(["a", "b"]);
    expect(db.llamadasLoader).toBe(2);
    expect(router.estado.estado).toBe("idle");
    expect(router.estado.ubicacion).toBe("/tareas");
  });

  test("el estado pasa por submitting, loading e idle", async () => {
    const { router } = crearApp();
    await router.navegar("/tareas");
    const vistos = [];
    router.suscribir((s) => vistos.push(s.estado));
    await router.enviar("/tareas", formulario("c"));
    expect(vistos).toEqual(["submitting", "loading", "idle"]);
  });

  test("un data() con estado de éxito también revalida y guarda su valor", async () => {
    const { db, router } = crearApp();
    await router.navegar("/tareas");
    await router.enviar("/tareas", formulario("creada"));
    expect(router.estado.datosAccion).toEqual({ tareas: { ok: true } });
    expect(db.llamadasLoader).toBe(2);
  });
});

describe("enviar: errores de validación y fallos", () => {
  test("un data() con estado 4xx devuelto NO revalida y deja el valor en datosAccion", async () => {
    const { db, router } = crearApp();
    await router.navegar("/tareas");
    const vistos = [];
    router.suscribir((s) => vistos.push(s.estado));
    await router.enviar("/tareas", formulario(""));
    expect(router.estado.datosAccion).toEqual({ tareas: { errores: { titulo: "Falta el título" } } });
    expect(db.llamadasLoader).toBe(1);
    expect(router.estado.estado).toBe("idle");
    expect(router.estado.errores).toEqual({});
    expect(vistos).toEqual(["submitting", "idle"]);
  });

  test("una action que lanza deja el error en errores, sin revalidar", async () => {
    const { db, router } = crearApp();
    await router.navegar("/tareas");
    await router.enviar("/tareas", formulario("boom"));
    expect(router.estado.errores.tareas).toBeInstanceOf(Error);
    expect(router.estado.errores.tareas.message).toBe("fallo del servidor");
    expect(router.estado.estado).toBe("idle");
    expect(db.llamadasLoader).toBe(1);
  });

  test("enviar a una ruta sin action da un error 405 en esa ruta", async () => {
    const { router } = crearApp();
    await router.navegar("/lectura");
    await router.enviar("/lectura", formulario("x"));
    expect(router.estado.errores["solo-lectura"]).toBeInstanceOf(Error);
    expect(router.estado.errores["solo-lectura"].message).toMatch(/405/);
    expect(router.estado.estado).toBe("idle");
  });
});

describe("enviar: redirecciones", () => {
  test("si la action devuelve redirect, navega al destino y carga SUS loaders", async () => {
    const { db, router } = crearApp();
    await router.navegar("/tareas");
    const vistos = [];
    router.suscribir((s) => vistos.push(s.estado));
    await router.enviar("/tareas", formulario("ir"));
    expect(router.estado.ubicacion).toBe("/tareas/9");
    expect(router.estado.datos).toEqual({ detalle: "detalle 9" });
    expect(router.estado.datosAccion).toEqual({});
    expect(db.llamadasLoader).toBe(1);
    expect(vistos).toEqual(["submitting", "loading", "idle"]);
  });
});

describe("navegar después de enviar", () => {
  test("una navegación posterior limpia los datos de la action", async () => {
    const { router } = crearApp();
    await router.navegar("/tareas");
    await router.enviar("/tareas", formulario("d"));
    expect(router.estado.datosAccion).toEqual({ tareas: { ok: true } });
    await router.navegar("/lectura");
    expect(router.estado.datosAccion).toEqual({});
  });
});
`;

const acciones_y_revalidacion: ExerciseDef = {
  id: "routing-acciones-y-revalidacion",
  title: "Actions, validación y revalidación",
  language: "js",
  concepts: ["routing.loaders-actions"],
  instructions: `Ampliamos el mini-router (**simplificación propia**; el comportamiento está comprobado contra \`createMemoryRouter\` real). \`navegar\` y la función interna \`cargar\` ya están hechas; implementa \`enviar(url, formData)\` en \`/router.js\`:

1. Busca la ruta hoja de \`url\`. Si no existe o no tiene \`action\`, ponla en \`errores\` (clave: su \`id\`, o \`"404"\` si no hay ruta) con un \`Error\` cuyo mensaje empiece por \`405\`, deja el estado en \`idle\` y no ejecutes nada más.
2. Pon \`estado: "submitting"\` y llama a \`hoja.action({ params, request })\` con \`request = new Request(destino.href, { method: "POST", body: formData })\`.
3. Según lo que ocurra:
   - La action **lanza**: \`errores[hoja.id]\` = el error, estado \`idle\`, **sin** volver a ejecutar loaders.
   - Devuelve una \`Response\` 3xx (\`redirect(...)\`): navega a su cabecera \`Location\` con \`cargar(destino)\` (la limpieza de \`datosAccion\` es la de una navegación normal).
   - Devuelve un \`data(valor, { status })\` con \`status >= 400\`: \`datosAccion[hoja.id] = valor\`, estado \`idle\`, **sin** revalidar.
   - Cualquier otro valor (o un \`data\` con estado < 400): \`datosAccion[hoja.id]\` = el valor (el \`valor\` interno si es un \`RespuestaDatos\`) y **revalida**: \`cambiar({ estado: "loading", datosAccion: … })\` (en una sola llamada, para que los suscriptores vean un único \`loading\`) y después \`cargar(url, true)\`, que vuelve a ejecutar los loaders conservando \`datosAccion\`.

Los estados que ven los suscriptores en el caso normal son \`submitting\` → \`loading\` → \`idle\`.`,
  starter: {
    "/match.js": MATCH_JS,
    "/respuestas.js": RESPUESTAS_JS,
    "/router.js": ROUTER_2_BASE(ENVIAR_INICIAL),
  },
  tests: { "/router.test.js": ROUTER_2_TEST },
  solution: {
    "/match.js": MATCH_JS,
    "/respuestas.js": RESPUESTAS_JS,
    "/router.js": ROUTER_2_BASE(ENVIAR_SOLUCION),
  },
  hints: [
    "`cargar(url, true)` ya hace lo de revalidar: ejecuta los loaders y confirma `idle` sin vaciar `datosAccion` (emite `loading` solo si el estado aún no lo es).",
    "Para distinguir los tres resultados: `resultado instanceof Response`, `resultado instanceof RespuestaDatos` y el resto.",
    "Fija `datosAccion` ANTES de llamar a `cargar(url, true)` (`cargar` lo lee al confirmar), junto con `estado: \"loading\"` en la misma llamada a `cambiar`.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 3. Acceso y «volver a»
// ---------------------------------------------------------------------------------------------

const acceso_solucion = `const ORIGEN = "https://app.test";

/** Destino de login que recuerda adónde iba el usuario. */
export function destinoLogin(ubicacion) {
  if (ubicacion === "/login" || ubicacion.startsWith("/login?")) return "/login";
  return "/login?volverA=" + encodeURIComponent(ubicacion);
}

/** Devuelve el valor solo si es una ruta interna segura; si no, el destino por defecto. */
export function destinoSeguro(valor, porDefecto = "/") {
  if (typeof valor !== "string") return porDefecto;
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\\\")) return porDefecto;
  let origen;
  try {
    origen = new URL(valor, ORIGEN).origin;
  } catch {
    return porDefecto;
  }
  return origen === ORIGEN ? valor : porDefecto;
}

/** Lee ?volverA= de una cadena de búsqueda y la valida. */
export function destinoTrasLogin(search, porDefecto = "/") {
  return destinoSeguro(new URLSearchParams(search).get("volverA"), porDefecto);
}

/** Decide qué hacer al entrar en una ruta. */
export function comprobarAcceso(usuario, ruta, ubicacion) {
  if (!ruta.requiere) return { tipo: "permitir" };
  if (!usuario) return { tipo: "redirigir", a: destinoLogin(ubicacion) };
  if (ruta.requiere === "admin" && usuario.rol !== "admin") return { tipo: "prohibido", estado: 403 };
  return { tipo: "permitir" };
}
`;

const acceso_inicial = `// Funciones para decidir el acceso a una ruta en el cliente. Recuerda: esto es experiencia de
// usuario; la autorización real la hace el servidor (ejercicio siguiente).

/** "/admin/informes?x=1" -> "/login?volverA=%2Fadmin%2Finformes%3Fx%3D1" */
export function destinoLogin(ubicacion) {
  return "/login";
}

/** Devuelve el valor solo si es una ruta interna segura; si no, el destino por defecto. */
export function destinoSeguro(valor, porDefecto = "/") {
  return valor;
}

/** Lee ?volverA= de una cadena de búsqueda (p. ej. "?volverA=%2Ffacturas") y la valida. */
export function destinoTrasLogin(search, porDefecto = "/") {
  return porDefecto;
}

/** Decide qué hacer al entrar en una ruta con { requiere?: "sesion" | "admin" }. */
export function comprobarAcceso(usuario, ruta, ubicacion) {
  return { tipo: "permitir" };
}
`;

const acceso_test = `import { destinoLogin, destinoSeguro, destinoTrasLogin, comprobarAcceso } from "./acceso.js";

describe("destinoLogin", () => {
  test("recuerda la ubicación codificada", () => {
    expect(destinoLogin("/admin/informes?estado=abiertos&p=2")).toBe(
      "/login?volverA=%2Fadmin%2Finformes%3Festado%3Dabiertos%26p%3D2",
    );
  });
  test("no recuerda /login para no crear un bucle", () => {
    expect(destinoLogin("/login")).toBe("/login");
    expect(destinoLogin("/login?volverA=%2Fx")).toBe("/login");
  });
});

describe("destinoSeguro", () => {
  test("acepta rutas internas con consulta y hash", () => {
    expect(destinoSeguro("/facturas")).toBe("/facturas");
    expect(destinoSeguro("/facturas?pagina=2#fin")).toBe("/facturas?pagina=2#fin");
    expect(destinoSeguro("/")).toBe("/");
  });
  test("rechaza URLs absolutas y esquemas peligrosos", () => {
    expect(destinoSeguro("https://evil.test")).toBe("/");
    expect(destinoSeguro("http://evil.test/x")).toBe("/");
    expect(destinoSeguro("javascript:alert(1)")).toBe("/");
    expect(destinoSeguro("data:text/html,hola")).toBe("/");
  });
  test("rechaza rutas relativas al esquema y variantes con barra invertida o caracteres de control", () => {
    expect(destinoSeguro("//evil.test/x")).toBe("/");
    expect(destinoSeguro("///evil.test")).toBe("/");
    expect(destinoSeguro("/\\\\evil.test")).toBe("/");
    expect(destinoSeguro("/\\t/evil.test")).toBe("/");
    expect(destinoSeguro("/\\n/evil.test")).toBe("/");
  });
  test("rechaza rutas sin barra inicial, vacías y valores que no son texto", () => {
    expect(destinoSeguro("facturas")).toBe("/");
    expect(destinoSeguro("")).toBe("/");
    expect(destinoSeguro(null)).toBe("/");
    expect(destinoSeguro(undefined)).toBe("/");
    expect(destinoSeguro(42)).toBe("/");
  });
  test("usa el destino por defecto indicado", () => {
    expect(destinoSeguro("https://evil.test", "/inicio")).toBe("/inicio");
  });
});

describe("destinoTrasLogin", () => {
  test("lee volverA de la cadena de búsqueda", () => {
    expect(destinoTrasLogin("?volverA=%2Fadmin%2Finformes%3Fp%3D2")).toBe("/admin/informes?p=2");
  });
  test("sin parámetro o con destino externo vuelve al inicio", () => {
    expect(destinoTrasLogin("")).toBe("/");
    expect(destinoTrasLogin("?otro=1", "/inicio")).toBe("/inicio");
    expect(destinoTrasLogin("?volverA=https%3A%2F%2Fevil.test")).toBe("/");
    expect(destinoTrasLogin("?volverA=%2F%2Fevil.test")).toBe("/");
  });
});

describe("comprobarAcceso", () => {
  const admin = { id: "u1", rol: "admin" };
  const cliente = { id: "u2", rol: "cliente" };

  test("una ruta pública deja pasar a cualquiera", () => {
    expect(comprobarAcceso(null, {}, "/")).toEqual({ tipo: "permitir" });
  });
  test("sin usuario, una ruta protegida redirige al login recordando adónde iba", () => {
    expect(comprobarAcceso(null, { requiere: "sesion" }, "/facturas?p=2")).toEqual({
      tipo: "redirigir",
      a: "/login?volverA=%2Ffacturas%3Fp%3D2",
    });
    expect(comprobarAcceso(null, { requiere: "admin" }, "/admin")).toEqual({
      tipo: "redirigir",
      a: "/login?volverA=%2Fadmin",
    });
  });
  test("con sesión, una ruta de sesión deja pasar", () => {
    expect(comprobarAcceso(cliente, { requiere: "sesion" }, "/facturas")).toEqual({ tipo: "permitir" });
  });
  test("con sesión pero sin permisos es 403, NO una redirección al login (evita el bucle)", () => {
    expect(comprobarAcceso(cliente, { requiere: "admin" }, "/admin")).toEqual({ tipo: "prohibido", estado: 403 });
  });
  test("un administrador entra en rutas de administración", () => {
    expect(comprobarAcceso(admin, { requiere: "admin" }, "/admin")).toEqual({ tipo: "permitir" });
  });
});
`;

const acceso_y_volver_a: ExerciseDef = {
  id: "routing-acceso-y-volver-a",
  title: "Acceso por ruta y «volver adonde ibas» sin redirección abierta",
  language: "js",
  concepts: ["routing.proteccion"],
  instructions: `Implementa en \`/acceso.js\` la lógica de acceso que usaría un \`middleware\` o un \`loader\` del cliente. Recuerda que es **experiencia de usuario**: la autorización de los datos la hace el servidor (siguiente ejercicio).

- \`destinoLogin(ubicacion)\`: devuelve \`"/login?volverA=" + encodeURIComponent(ubicacion)\`. Si la ubicación ya es \`/login\` (o empieza por \`/login?\`), devuelve solo \`"/login"\` para no encadenar destinos.
- \`destinoSeguro(valor, porDefecto = "/")\`: devuelve \`valor\` solo si es una **ruta interna**: un \`string\` que empieza por una única \`/\` (ni \`//\` ni \`/\\\`) y que, resuelto contra \`https://app.test\`, conserva ese origen. En cualquier otro caso devuelve \`porDefecto\`. Ojo: el analizador de URL ignora tabuladores y saltos de línea, y trata \`\\\` como \`/\`.
- \`destinoTrasLogin(search, porDefecto = "/")\`: lee \`volverA\` de una cadena de búsqueda con \`URLSearchParams\` y aplica \`destinoSeguro\`.
- \`comprobarAcceso(usuario, ruta, ubicacion)\` con \`ruta.requiere\` igual a \`undefined\`, \`"sesion"\` o \`"admin"\`: devuelve \`{ tipo: "permitir" }\`, \`{ tipo: "redirigir", a: <destinoLogin> }\` (sin usuario en una ruta protegida) o \`{ tipo: "prohibido", estado: 403 }\` (con usuario, pero sin rol \`admin\` en una ruta de administración).`,
  starter: { "/acceso.js": acceso_inicial },
  tests: { "/acceso.test.js": acceso_test },
  solution: { "/acceso.js": acceso_solucion },
  hints: [
    "`new URL(valor, base).origin === base` descarta `https://evil.test`, `//evil.test` y `/\\evil.test`, pero deja pasar `facturas`: por eso hace falta además la comprobación de la barra inicial.",
    "Si el usuario está identificado pero sin permisos, mandarlo a `/login` provoca un bucle: devuelve `prohibido`.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 4. El servidor es la autoridad
// ---------------------------------------------------------------------------------------------

const api_solucion = `export type Sesion = { usuarioId: string; rol: "admin" | "cliente" };
export type Factura = { id: number; propietario: string; total: number };

type Opciones = { sesiones: Map<string, Sesion>; facturas: Factura[] };

function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
}

function leerSesion(request: Request, sesiones: Map<string, Sesion>): Sesion | null {
  const cookie = request.headers.get("cookie") ?? "";
  const par = cookie
    .split(";")
    .map((trozo) => trozo.trim())
    .find((trozo) => trozo.startsWith("sid="));
  if (!par) return null;
  return sesiones.get(par.slice("sid=".length)) ?? null;
}

export function crearApi({ sesiones, facturas }: Opciones) {
  return async function manejar(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const trozos = url.pathname.split("/").filter(Boolean);
    if (trozos[0] !== "api" || trozos[1] !== "facturas" || trozos.length > 3) {
      return json({ error: "no_encontrada" }, 404);
    }

    const sesion = leerSesion(request, sesiones);
    if (!sesion) return json({ error: "no_autenticado" }, 401);

    const visibles = (f: Factura) => sesion.rol === "admin" || f.propietario === sesion.usuarioId;

    if (trozos.length === 3) {
      if (request.method !== "GET") return json({ error: "metodo_no_permitido" }, 405);
      const factura = facturas.find((f) => String(f.id) === trozos[2]);
      if (!factura || !visibles(factura)) return json({ error: "no_encontrada" }, 404);
      return json(factura);
    }

    if (request.method === "GET") return json(facturas.filter(visibles));

    if (request.method === "POST") {
      if (sesion.rol !== "admin") return json({ error: "prohibido" }, 403);
      let cuerpo: unknown;
      try {
        cuerpo = await request.json();
      } catch {
        return json({ error: "cuerpo_invalido" }, 400);
      }
      const { propietario, total } = (cuerpo ?? {}) as { propietario?: unknown; total?: unknown };
      if (typeof propietario !== "string" || typeof total !== "number" || !Number.isFinite(total) || total <= 0) {
        return json({ error: "datos_invalidos" }, 400);
      }
      const nueva: Factura = { id: Math.max(0, ...facturas.map((f) => f.id)) + 1, propietario, total };
      facturas.push(nueva);
      return json(nueva, 201);
    }

    return json({ error: "metodo_no_permitido" }, 405);
  };
}
`;

const api_inicial = `export type Sesion = { usuarioId: string; rol: "admin" | "cliente" };
export type Factura = { id: number; propietario: string; total: number };

type Opciones = { sesiones: Map<string, Sesion>; facturas: Factura[] };

// Handler de servidor para /api/facturas. "sesiones" asocia el token de la cookie "sid" con la
// sesión REAL guardada en el servidor.
export function crearApi({ sesiones, facturas }: Opciones) {
  return async function manejar(request: Request): Promise<Response> {
    // TODO: ver el enunciado.
    return new Response("sin implementar", { status: 501 });
  };
}
`;

const api_test = `import { crearApi } from "./api";

function crearEntorno() {
  const sesiones = new Map([
    ["tok-admin", { usuarioId: "ana", rol: "admin" }],
    ["tok-luis", { usuarioId: "luis", rol: "cliente" }],
  ]);
  const facturas = [
    { id: 1, propietario: "luis", total: 100 },
    { id: 2, propietario: "marta", total: 250 },
    { id: 3, propietario: "luis", total: 40 },
  ];
  return { facturas, manejar: crearApi({ sesiones, facturas }) };
}

const pedir = (manejar, ruta, { token, metodo = "GET", cuerpo, cabeceras = {} } = {}) =>
  manejar(
    new Request("https://app.test" + ruta, {
      method: metodo,
      headers: { ...(token ? { cookie: "otra=1; sid=" + token } : {}), ...cabeceras },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    }),
  );

describe("autenticación (401)", () => {
  test("sin cookie de sesión, 401 en lecturas Y en escrituras", async () => {
    const { manejar, facturas } = crearEntorno();
    expect((await pedir(manejar, "/api/facturas")).status).toBe(401);
    expect((await pedir(manejar, "/api/facturas/1")).status).toBe(401);
    expect((await pedir(manejar, "/api/facturas", { metodo: "POST", cuerpo: { propietario: "x", total: 5 } })).status).toBe(401);
    expect(facturas).toHaveLength(3);
  });

  test("un token que el servidor no conoce es 401", async () => {
    const { manejar } = crearEntorno();
    expect((await pedir(manejar, "/api/facturas", { token: "inventado" })).status).toBe(401);
  });

  test("el cliente no se puede dar un rol: se ignoran cabeceras, parámetros y cookies que dicen ser admin", async () => {
    const { manejar } = crearEntorno();
    const r1 = await pedir(manejar, "/api/facturas", { cabeceras: { "x-rol": "admin" } });
    expect(r1.status).toBe(401);
    const r2 = await pedir(manejar, "/api/facturas?rol=admin&usuario=ana");
    expect(r2.status).toBe(401);
    const r3 = await pedir(manejar, "/api/facturas", { token: "tok-luis", cabeceras: { "x-rol": "admin" } });
    expect((await r3.json()).map((f) => f.id)).toEqual([1, 3]);
    const r4 = await manejar(
      new Request("https://app.test/api/facturas", { headers: { cookie: "rol=admin; sid=tok-luis" } }),
    );
    expect((await r4.json()).map((f) => f.id)).toEqual([1, 3]);
  });
});

describe("lectura y propiedad", () => {
  test("un cliente solo ve sus facturas; un administrador, todas", async () => {
    const { manejar } = crearEntorno();
    const luis = await pedir(manejar, "/api/facturas", { token: "tok-luis" });
    expect(luis.status).toBe(200);
    expect(luis.headers.get("content-type")).toMatch(/application\\/json/);
    expect((await luis.json()).map((f) => f.id)).toEqual([1, 3]);
    const ana = await pedir(manejar, "/api/facturas", { token: "tok-admin" });
    expect((await ana.json()).map((f) => f.id)).toEqual([1, 2, 3]);
  });

  test("el detalle de una factura ajena o inexistente es 404 (no revela que existe)", async () => {
    const { manejar } = crearEntorno();
    expect((await pedir(manejar, "/api/facturas/1", { token: "tok-luis" })).status).toBe(200);
    expect((await pedir(manejar, "/api/facturas/2", { token: "tok-luis" })).status).toBe(404);
    expect((await pedir(manejar, "/api/facturas/99", { token: "tok-luis" })).status).toBe(404);
    const admin = await pedir(manejar, "/api/facturas/2", { token: "tok-admin" });
    expect(admin.status).toBe(200);
    expect((await admin.json()).total).toBe(250);
  });
});

describe("escritura (403) y validación (400)", () => {
  test("un cliente que intenta crear una factura recibe 403 y no cambia nada", async () => {
    const { manejar, facturas } = crearEntorno();
    const res = await pedir(manejar, "/api/facturas", { token: "tok-luis", metodo: "POST", cuerpo: { propietario: "luis", total: 5 } });
    expect(res.status).toBe(403);
    expect(facturas).toHaveLength(3);
  });

  test("un administrador crea una factura (201) con el siguiente id", async () => {
    const { manejar, facturas } = crearEntorno();
    const res = await pedir(manejar, "/api/facturas", { token: "tok-admin", metodo: "POST", cuerpo: { propietario: "marta", total: 75.5 } });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 4, propietario: "marta", total: 75.5 });
    expect(facturas).toHaveLength(4);
  });

  test("el id nuevo es el mayor existente + 1, aunque haya huecos", async () => {
    const sesiones = new Map([["tok-admin", { usuarioId: "ana", rol: "admin" }]]);
    const facturas = [{ id: 2, propietario: "luis", total: 10 }, { id: 9, propietario: "marta", total: 20 }];
    const manejar = crearApi({ sesiones, facturas });
    const res = await pedir(manejar, "/api/facturas", { token: "tok-admin", metodo: "POST", cuerpo: { propietario: "luis", total: 1 } });
    expect((await res.json()).id).toBe(10);
  });

  test("el cuerpo del administrador se valida: 400 si faltan campos o el total no es un número positivo", async () => {
    const { manejar, facturas } = crearEntorno();
    for (const cuerpo of [{}, { propietario: "x" }, { propietario: "x", total: "10" }, { propietario: "x", total: -1 }, { propietario: 5, total: 1 }]) {
      const res = await pedir(manejar, "/api/facturas", { token: "tok-admin", metodo: "POST", cuerpo });
      expect(res.status).toBe(400);
    }
    expect(facturas).toHaveLength(3);
  });
});

describe("otras peticiones", () => {
  test("una ruta que no es de esta API es 404 y un método no soportado es 405", async () => {
    const { manejar } = crearEntorno();
    expect((await pedir(manejar, "/api/otra", { token: "tok-admin" })).status).toBe(404);
    expect((await pedir(manejar, "/api/facturas", { token: "tok-admin", metodo: "DELETE" })).status).toBe(405);
    expect((await pedir(manejar, "/api/facturas/1", { token: "tok-admin", metodo: "DELETE" })).status).toBe(405);
  });
});
`;

const servidor_es_la_autoridad: ExerciseDef = {
  id: "routing-servidor-es-la-autoridad",
  title: "El servidor es la autoridad",
  language: "ts",
  concepts: ["routing.proteccion"],
  instructions: `Cierra el ticket #1192 escribiendo el handler del servidor que debió existir desde el principio. Es **código de servidor modelado**: recibe un \`Request\` estándar y devuelve una \`Response\`, sin framework.

Implementa \`manejar(request)\` en \`/api.ts\` para \`/api/facturas\` y \`/api/facturas/:id\`:

- La **sesión** sale solo de la cookie \`sid=<token>\` (la cabecera \`cookie\` puede traer más cookies, separadas por \`;\`) buscada en \`sesiones\`. Cabeceras como \`x-rol\`, parámetros como \`?rol=admin\` u otras cookies que digan ser administrador **no cuentan**.
- Una ruta que no es \`/api/facturas\` ni \`/api/facturas/:id\`: **404**. Sin sesión válida (en cualquier método): **401**.
- \`GET /api/facturas\`: **200** con las facturas visibles: todas para \`admin\`, solo las suyas (\`propietario === usuarioId\`) para \`cliente\`.
- \`GET /api/facturas/:id\`: **200** si existe y es visible; **404** si no existe o es de otro usuario (no confirmes que existe).
- \`POST /api/facturas\`: solo \`admin\` (un cliente recibe **403**). El cuerpo JSON necesita \`propietario\` (string) y \`total\` (número finito positivo) o es **400**. Si es válido, crea \`{ id, propietario, total }\` con \`id\` = el mayor existente + 1, lo añade a \`facturas\` y responde **201** con la factura.
- Otro método sobre esas rutas: **405**. Las respuestas llevan \`content-type: application/json\`.

Piensa en cada punto como una comprobación que el cliente **no puede saltarse**, por mucho que cambie su \`localStorage\`.`,
  starter: { "/api.ts": api_inicial },
  tests: { "/api.test.ts": api_test },
  solution: { "/api.ts": api_solucion },
  hints: [
    "Autentica primero (401) y después decide el método: así ninguna ruta de la API queda sin comprobación de sesión.",
    "Un filtro `visibles(factura)` que mire el rol y el propietario sirve para la lista y para el detalle.",
    "Devuelve 404 (no 403) para una factura ajena: así no se confirma que existe.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  mini_router_loaders,
  acciones_y_revalidacion,
  acceso_y_volver_a,
  servidor_es_la_autoridad,
];
