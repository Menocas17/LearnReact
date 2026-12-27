import type { ExerciseDef } from "@/content/types";

/**
 * Los ejercicios del módulo de Next.js no ejecutan Next ni Server Components: modelan el
 * comportamiento con código propio y lo declaran en el enunciado como simplificación.
 */

const ordenDeLlegada: ExerciseDef = {
  id: "next-streaming-orden-de-llegada",
  title: "En qué orden llegan los trozos",
  language: "ts",
  concepts: ["next.streaming"],
  instructions:
    "Modelo simplificado de cómo se envía una página con <Suspense>. Implementa planStreaming(raiz), que devuelve la lista de «trozos» en el orden en que el navegador los recibe, con el formato \"<t>ms <nombre>\". La raíz es el static shell: sale siempre en 0 ms (ignora su listoEn). Cada hijo de un nodo es un límite de Suspense dentro de él y tiene un listoEn (ms hasta que su dato está listo; 0 si no se indica). Un límite se revela en max(su listoEn, el instante en que se reveló el nodo que lo contiene): su sitio no existe en la página hasta que el contenedor aparece. Los hermanos son independientes: uno lento no retrasa a los demás. Los trozos se ordenan por instante y, a igualdad de instante, por el orden del árbol (primero el contenedor y luego su contenido, hermanos de izquierda a derecha). No modifiques la entrada. Es un modelo: React decide además qué boundaries agrupa según el tamaño y la carga (ver la guía de streaming).",
  starter: {
    "/streaming.ts": `export type Nodo = { nombre: string; listoEn?: number; hijos?: readonly Nodo[] };

export function planStreaming(raiz: Nodo): string[] {
  // Por ahora solo sale el shell
  return ["0ms " + raiz.nombre];
}
`,
  },
  tests: {
    "/streaming.test.ts": `import { planStreaming } from "./streaming";

describe("planStreaming", () => {
  test("hermanos independientes: cada uno llega cuando su dato está listo", () => {
    const pagina = {
      nombre: "shell",
      hijos: [
        { nombre: "Recomendaciones", listoEn: 3000 },
        { nombre: "Ingresos", listoEn: 200 },
        { nombre: "Pedidos", listoEn: 1000 },
      ],
    };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "200ms Ingresos", "1000ms Pedidos", "3000ms Recomendaciones"]);
  });

  test("un hermano lento no retrasa a los demás", () => {
    const pagina = { nombre: "shell", hijos: [{ nombre: "lento", listoEn: 5000 }, { nombre: "rapido", listoEn: 10 }] };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "10ms rapido", "5000ms lento"]);
  });

  test("un límite anidado no aparece antes que su contenedor", () => {
    const pagina = {
      nombre: "shell",
      hijos: [{ nombre: "Detalles", listoEn: 1000, hijos: [{ nombre: "Reseñas", listoEn: 300 }] }],
    };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "1000ms Detalles", "1000ms Reseñas"]);
  });

  test("si el anidado tarda más que su contenedor, llega después", () => {
    const pagina = {
      nombre: "shell",
      hijos: [{ nombre: "Detalles", listoEn: 400, hijos: [{ nombre: "Reseñas", listoEn: 2500 }] }],
    };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "400ms Detalles", "2500ms Reseñas"]);
  });

  test("sin listoEn el hijo sale con el shell, en el orden del árbol", () => {
    const pagina = { nombre: "shell", hijos: [{ nombre: "Cabecera" }, { nombre: "Pie" }] };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "0ms Cabecera", "0ms Pie"]);
  });

  test("a igualdad de instante manda el orden del árbol", () => {
    const pagina = {
      nombre: "shell",
      hijos: [
        { nombre: "B", listoEn: 100, hijos: [{ nombre: "B1", listoEn: 50 }] },
        { nombre: "A", listoEn: 100 },
      ],
    };
    expect(planStreaming(pagina)).toEqual(["0ms shell", "100ms B", "100ms B1", "100ms A"]);
  });

  test("la raíz siempre sale en 0 ms y una página sin hijos es solo el shell", () => {
    expect(planStreaming({ nombre: "shell", listoEn: 9999 })).toEqual(["0ms shell"]);
  });

  test("no modifica la entrada", () => {
    const pagina = Object.freeze({
      nombre: "shell",
      hijos: Object.freeze([Object.freeze({ nombre: "x", listoEn: 5 })]),
    });
    expect(() => planStreaming(pagina)).not.toThrow();
  });
});
`,
  },
  solution: {
    "/streaming.ts": `export type Nodo = { nombre: string; listoEn?: number; hijos?: readonly Nodo[] };

export function planStreaming(raiz: Nodo): string[] {
  const filas: { t: number; texto: string }[] = [];
  const visitar = (nodo: Nodo, tContenedor: number, esRaiz: boolean): void => {
    const t = esRaiz ? 0 : Math.max(nodo.listoEn ?? 0, tContenedor);
    filas.push({ t, texto: t + "ms " + nodo.nombre });
    for (const hijo of nodo.hijos ?? []) visitar(hijo, t, false);
  };
  visitar(raiz, 0, true);
  // sort es estable: a igualdad de instante se conserva el orden del árbol
  return filas.sort((a, b) => a.t - b.t).map((f) => f.texto);
}
`,
  },
  hints: [
    "Recorre el árbol en preorden y guarda { t, texto } de cada nodo.",
    "t = Math.max(listoEn ?? 0, t del contenedor); la raíz es 0.",
    "Array.prototype.sort es estable: ordenar solo por t conserva el orden del árbol en los empates.",
  ],
};

const limiteQueCubre: ExerciseDef = {
  id: "next-streaming-limite-que-cubre",
  title: "¿Quién cubre este acceso dinámico?",
  language: "ts",
  concepts: ["next.streaming"],
  instructions:
    "Con Cache Components, un acceso a datos de petición (cookies(), headers(), params, fetch sin caché…) debe estar dentro de un límite de Suspense; si no, next build falla con un error de «blocking route». Implementa accesosBloqueantes(segmentos), que recibe los segmentos de una ruta de la raíz a la hoja y devuelve, en ese orden, los accesos sin cubrir como \"layout de <nombre>\" o \"página de <nombre>\" (en cada segmento, primero su layout). Reglas del modelo: (1) un loading.tsx (propiedad loading) envuelve en Suspense la página de su segmento y todo lo que cuelga de él (layouts de los segmentos hijos), pero NO el layout de su propio segmento; (2) un acceso del layout (layoutDinamico) queda cubierto si algún segmento ANTERIOR tiene loading, o si el propio layout lo envuelve en su Suspense (layoutConSuspense); (3) la página (paginaDinamica, solo tiene sentido en el último segmento) queda cubierta si hay loading en algún segmento anterior o en el suyo, o si la propia página usa su Suspense (paginaConSuspense). Es un modelo de la estructura de archivos; no ejecuta Next.",
  starter: {
    "/limites.ts": `export type Segmento = {
  nombre: string;
  loading?: boolean;
  layoutDinamico?: boolean;
  layoutConSuspense?: boolean;
  paginaDinamica?: boolean;
  paginaConSuspense?: boolean;
};

export function accesosBloqueantes(segmentos: readonly Segmento[]): string[] {
  // Por ahora nada se considera bloqueante
  return [];
}
`,
  },
  tests: {
    "/limites.test.ts": `import { accesosBloqueantes } from "./limites";

describe("accesosBloqueantes", () => {
  test("loading.tsx NO cubre el layout de su propio segmento", () => {
    expect(accesosBloqueantes([{ nombre: "lay", loading: true, layoutDinamico: true }])).toEqual(["layout de lay"]);
  });

  test("un loading.tsx en el padre sí cubre el layout del hijo", () => {
    const ruta = [{ nombre: "par", loading: true }, { nombre: "hijo", layoutDinamico: true }];
    expect(accesosBloqueantes(ruta)).toEqual([]);
  });

  test("loading.tsx cubre la página de su segmento", () => {
    expect(accesosBloqueantes([{ nombre: "dash", loading: true, paginaDinamica: true }])).toEqual([]);
  });

  test("una página dinámica sin loading ni Suspense bloquea la ruta", () => {
    expect(accesosBloqueantes([{ nombre: "inicio", paginaDinamica: true }])).toEqual(["página de inicio"]);
  });

  test("la página puede protegerse con su propio Suspense", () => {
    expect(accesosBloqueantes([{ nombre: "inicio", paginaDinamica: true, paginaConSuspense: true }])).toEqual([]);
  });

  test("el layout puede protegerse con su propio Suspense", () => {
    expect(accesosBloqueantes([{ nombre: "app", layoutDinamico: true, layoutConSuspense: true }])).toEqual([]);
  });

  test("un loading en un hijo no cubre el layout del padre", () => {
    const ruta = [{ nombre: "padre", layoutDinamico: true }, { nombre: "hijo", loading: true }];
    expect(accesosBloqueantes(ruta)).toEqual(["layout de padre"]);
  });

  test("devuelve los accesos de la raíz a la hoja, layout antes que página", () => {
    const ruta = [
      { nombre: "raiz", layoutDinamico: true },
      { nombre: "medio", layoutDinamico: true },
      { nombre: "hoja", layoutDinamico: true, paginaDinamica: true },
    ];
    expect(accesosBloqueantes(ruta)).toEqual(["layout de raiz", "layout de medio", "layout de hoja", "página de hoja"]);
  });

  test("sin accesos dinámicos no hay nada que cubrir", () => {
    expect(accesosBloqueantes([{ nombre: "a" }, { nombre: "b", loading: true }])).toEqual([]);
  });
});
`,
  },
  solution: {
    "/limites.ts": `export type Segmento = {
  nombre: string;
  loading?: boolean;
  layoutDinamico?: boolean;
  layoutConSuspense?: boolean;
  paginaDinamica?: boolean;
  paginaConSuspense?: boolean;
};

export function accesosBloqueantes(segmentos: readonly Segmento[]): string[] {
  const bloqueantes: string[] = [];
  let loadingEnAncestro = false;
  segmentos.forEach((s, i) => {
    if (s.layoutDinamico && !loadingEnAncestro && !s.layoutConSuspense) {
      bloqueantes.push("layout de " + s.nombre);
    }
    const hayLoading = loadingEnAncestro || Boolean(s.loading);
    const esHoja = i === segmentos.length - 1;
    if (esHoja && s.paginaDinamica && !hayLoading && !s.paginaConSuspense) {
      bloqueantes.push("página de " + s.nombre);
    }
    loadingEnAncestro = hayLoading;
  });
  return bloqueantes;
}
`,
  },
  hints: [
    "Recorre los segmentos en orden y recuerda si algún segmento anterior tiene loading.",
    "El layout se comprueba con el loading de los ANTERIORES; la página, con los anteriores y el propio.",
    "La página solo existe en el último segmento.",
  ],
};

const tiposDeAccion: ExerciseDef = {
  id: "next-actions-tipos-de-accion",
  title: "Tipos de una Server Action",
  language: "ts",
  concepts: ["next.server-actions"],
  instructions:
    "Escribe los dos tipos de función que aceptan los formularios. AccionDeFormulario es lo que se pasa a <form action={…}>: recibe un FormData y devuelve void o Promise<void> (nunca datos: el resultado se muestra re-renderizando). AccionConEstado<S> es lo que se pasa a useActionState: recibe el estado anterior (S) y el FormData, y devuelve una Promise<S>. Sin any ni unknown en los tipos. Estos tipos modelan las firmas; no hay ninguna Server Action real en el sandbox.",
  starter: {
    "/acciones.ts": `// Sustituye cada unknown por el tipo de función correcto
export type AccionDeFormulario = unknown;
export type AccionConEstado<S> = unknown;
`,
  },
  tests: {
    "/acciones.test.ts": `const tipos = () => studentFiles()["/acciones.ts"];
const con = (uso: string) => ({ ...studentFiles(), "/uso.ts": uso });
const DOM = { dom: true };

test("los tipos no usan any ni unknown", () => {
  const sinComentarios = tipos().replace(/\\/\\/.*$/gm, "");
  expect(sinComentarios).not.toMatch(/\\bany\\b/);
  expect(sinComentarios).not.toMatch(/\\bunknown\\b/);
});

test("una acción de formulario recibe FormData y no devuelve nada", async () => {
  await expectNoTypeErrors(
    con('import type { AccionDeFormulario } from "./acciones";\\n' +
      'export const crear: AccionDeFormulario = async (datos) => { String(datos.get("titulo")); };\\n' +
      'export const borrar: AccionDeFormulario = (datos) => { datos.get("id"); };'),
    DOM,
  );
});

test("el parámetro tiene que ser FormData", async () => {
  await expectTypeError(
    con('import type { AccionDeFormulario } from "./acciones";\\n' +
      'export const mala: AccionDeFormulario = async (datos: string) => {};'),
    2322,
    DOM,
  );
});

test("una acción de formulario no devuelve datos (ni sync ni async)", async () => {
  await expectTypeError(
    con('import type { AccionDeFormulario } from "./acciones";\\nexport const mala: AccionDeFormulario = async () => 5;'),
    2322,
    DOM,
  );
  await expectTypeError(
    con('import type { AccionDeFormulario } from "./acciones";\\nexport const mala: AccionDeFormulario = () => 5;'),
    2322,
    DOM,
  );
});

test("con estado: el estado previo conserva su tipo y se devuelve una promesa del mismo tipo", async () => {
  await expectNoTypeErrors(
    con('import type { AccionConEstado } from "./acciones";\\n' +
      'type Estado = { error: string | null; intentos: number };\\n' +
      'export const guardar: AccionConEstado<Estado> = async (previo, datos) => ({\\n' +
      '  error: datos.get("titulo") ? null : "falta el título",\\n' +
      '  intentos: previo.intentos + 1,\\n' +
      '});'),
    DOM,
  );
});

test("con estado: leer una propiedad inexistente del estado previo es un error", async () => {
  await expectTypeError(
    con('import type { AccionConEstado } from "./acciones";\\n' +
      'type Estado = { error: string | null };\\n' +
      'export const g: AccionConEstado<Estado> = async (previo) => ({ error: previo.nope });'),
    2339,
    DOM,
  );
});

test("con estado: devolver otra forma de estado es un error", async () => {
  await expectTypeError(
    con('import type { AccionConEstado } from "./acciones";\\n' +
      'type Estado = { error: string | null };\\n' +
      'export const g: AccionConEstado<Estado> = async () => ({ error: 5 });'),
    2322,
    DOM,
  );
});

test("con estado: es asíncrona (no vale devolver el estado sin promesa)", async () => {
  const d = await diagnostics(
    con('import type { AccionConEstado } from "./acciones";\\n' +
      'type Estado = { error: string | null };\\n' +
      'export const g: AccionConEstado<Estado> = (previo) => previo;'),
    DOM,
  );
  expect(d.length).toBeGreaterThan(0);
});
`,
  },
  solution: {
    "/acciones.ts": `export type AccionDeFormulario = (datos: FormData) => void | Promise<void>;
export type AccionConEstado<S> = (previo: S, datos: FormData) => Promise<S>;
`,
  },
  hints: [
    "FormData es un tipo global (lib.dom).",
    "Para <form action> el retorno es void | Promise<void>.",
    "En AccionConEstado<S>, el estado entra como S y sale como Promise<S>.",
  ],
};

const accionEndurecida: ExerciseDef = {
  id: "next-actions-accion-endurecida",
  title: "Una acción que no se fía de nadie",
  language: "ts",
  concepts: ["next.server-actions"],
  instructions:
    "Una Server Action es un endpoint POST al que puede llegar cualquiera. Modela su esqueleto seguro: crearAccion({ obtenerUsuario, validar, autorizar, ejecutar, revalidar }) devuelve una función async (datos: FormData) que, en este orden: (1) llama a obtenerUsuario(); si devuelve null, resultado { ok: false, error: \"no-autenticado\" } y no se llama a nada más; (2) llama a validar(datos), que devuelve { ok: true, valor } o { ok: false, errores }; si no es válido, { ok: false, error: \"invalido\", errores } sin llamar a autorizar ni a ejecutar; (3) await autorizar(usuario, valor); si es false, { ok: false, error: \"prohibido\" }; (4) await ejecutar(usuario, valor) con el usuario de la sesión (nunca uno que venga en el formulario), y si no lanza, llama a revalidar?.() y devuelve { ok: true, datos: lo que devolvió ejecutar }; (5) si ejecutar lanza, { ok: false, error: \"fallo\" } sin revalidar y sin filtrar el mensaje de la excepción. Es un modelo (Next devuelve el resultado de la acción dentro de su respuesta); aquí se devuelve un objeto en lugar de lanzar.",
  starter: {
    "/accion.ts": `export type Usuario = { id: string };
export type Validacion<V> = { ok: true; valor: V } | { ok: false; errores: Record<string, string> };
export type Resultado<D> =
  | { ok: true; datos: D }
  | { ok: false; error: "no-autenticado" | "prohibido" | "fallo" }
  | { ok: false; error: "invalido"; errores: Record<string, string> };

export type Opciones<V, D> = {
  obtenerUsuario: () => Promise<Usuario | null>;
  validar: (datos: FormData) => Validacion<V>;
  autorizar: (usuario: Usuario, valor: V) => Promise<boolean>;
  ejecutar: (usuario: Usuario, valor: V) => Promise<D>;
  revalidar?: () => void;
};

export function crearAccion<V, D>(opciones: Opciones<V, D>) {
  return async function accion(datos: FormData): Promise<Resultado<D>> {
    // Por ahora ejecuta sin comprobar nada
    const datosCrudos = datos as unknown as V;
    const d = await opciones.ejecutar({ id: String(datos.get("usuarioId")) }, datosCrudos);
    return { ok: true, datos: d };
  };
}
`,
  },
  tests: {
    "/accion.test.ts": `import { crearAccion } from "./accion";

function montar(sobre: { usuario?: { id: string } | null; valido?: boolean; permitido?: boolean; falla?: boolean } = {}) {
  const log: string[] = [];
  const llamadas: { usuario?: { id: string }; valor?: unknown } = {};
  const accion = crearAccion({
    obtenerUsuario: async () => { log.push("usuario"); return sobre.usuario === undefined ? { id: "u1" } : sobre.usuario; },
    validar: (datos) => {
      log.push("validar");
      const titulo = String(datos.get("titulo") ?? "").trim();
      return sobre.valido === false || titulo === ""
        ? { ok: false as const, errores: { titulo: "obligatorio" } }
        : { ok: true as const, valor: { titulo } };
    },
    autorizar: async () => { log.push("autorizar"); return sobre.permitido !== false; },
    ejecutar: async (usuario, valor) => {
      log.push("ejecutar");
      llamadas.usuario = usuario;
      llamadas.valor = valor;
      if (sobre.falla) throw new Error("password de la base de datos incorrecta");
      return { id: 7 };
    },
    revalidar: () => { log.push("revalidar"); },
  });
  return { accion, log, llamadas };
}
function formulario(campos: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

describe("crearAccion", () => {
  test("camino feliz: comprueba en orden, ejecuta, revalida y devuelve solo el dato", async () => {
    const { accion, log } = montar();
    expect(await accion(formulario({ titulo: "Hola" }))).toEqual({ ok: true, datos: { id: 7 } });
    expect(log).toEqual(["usuario", "validar", "autorizar", "ejecutar", "revalidar"]);
  });

  test("sin sesión no se toca nada más, aunque la entrada sea inválida", async () => {
    const { accion, log } = montar({ usuario: null });
    expect(await accion(formulario({ titulo: "" }))).toEqual({ ok: false, error: "no-autenticado" });
    expect(log).toEqual(["usuario"]);
  });

  test("entrada inválida: devuelve los errores y no autoriza ni ejecuta", async () => {
    const { accion, log } = montar();
    expect(await accion(formulario({ titulo: "   " }))).toEqual({
      ok: false,
      error: "invalido",
      errores: { titulo: "obligatorio" },
    });
    expect(log).toEqual(["usuario", "validar"]);
  });

  test("sin permiso: prohibido, sin ejecutar ni revalidar", async () => {
    const { accion, log } = montar({ permitido: false });
    expect(await accion(formulario({ titulo: "x" }))).toEqual({ ok: false, error: "prohibido" });
    expect(log).toEqual(["usuario", "validar", "autorizar"]);
  });

  test("la identidad sale de la sesión, no de lo que mande el cliente", async () => {
    const { accion, llamadas } = montar({ usuario: { id: "real" } });
    await accion(formulario({ titulo: "x", usuarioId: "admin" }));
    expect(llamadas.usuario).toEqual({ id: "real" });
    expect(llamadas.valor).toEqual({ titulo: "x" });
  });

  test("si ejecutar lanza: error genérico, sin revalidar y sin filtrar el mensaje", async () => {
    const { accion, log } = montar({ falla: true });
    const r = await accion(formulario({ titulo: "x" }));
    expect(r).toEqual({ ok: false, error: "fallo" });
    expect(JSON.stringify(r)).not.toMatch(/password/);
    expect(log).toEqual(["usuario", "validar", "autorizar", "ejecutar"]);
  });

  test("revalidar es opcional", async () => {
    const accion = crearAccion({
      obtenerUsuario: async () => ({ id: "u" }),
      validar: () => ({ ok: true as const, valor: 1 }),
      autorizar: async () => true,
      ejecutar: async () => "listo",
    });
    expect(await accion(new FormData())).toEqual({ ok: true, datos: "listo" });
  });
});
`,
  },
  solution: {
    "/accion.ts": `export type Usuario = { id: string };
export type Validacion<V> = { ok: true; valor: V } | { ok: false; errores: Record<string, string> };
export type Resultado<D> =
  | { ok: true; datos: D }
  | { ok: false; error: "no-autenticado" | "prohibido" | "fallo" }
  | { ok: false; error: "invalido"; errores: Record<string, string> };

export type Opciones<V, D> = {
  obtenerUsuario: () => Promise<Usuario | null>;
  validar: (datos: FormData) => Validacion<V>;
  autorizar: (usuario: Usuario, valor: V) => Promise<boolean>;
  ejecutar: (usuario: Usuario, valor: V) => Promise<D>;
  revalidar?: () => void;
};

export function crearAccion<V, D>(opciones: Opciones<V, D>) {
  return async function accion(datos: FormData): Promise<Resultado<D>> {
    const usuario = await opciones.obtenerUsuario();
    if (!usuario) return { ok: false, error: "no-autenticado" };

    const validacion = opciones.validar(datos);
    if (!validacion.ok) return { ok: false, error: "invalido", errores: validacion.errores };

    if (!(await opciones.autorizar(usuario, validacion.valor))) return { ok: false, error: "prohibido" };

    try {
      const resultado = await opciones.ejecutar(usuario, validacion.valor);
      opciones.revalidar?.();
      return { ok: true, datos: resultado };
    } catch {
      return { ok: false, error: "fallo" };
    }
  };
}
`,
  },
  hints: [
    "Cada comprobación devuelve en cuanto falla: así lo siguiente no se llama.",
    "validar es síncrona; autorizar y ejecutar son async.",
    "Envuelve solo ejecutar en try/catch y no uses el mensaje del error en el resultado.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [ordenDeLlegada, limiteQueCubre, tiposDeAccion, accionEndurecida];
