import type { ExerciseDef } from "@/content/types";

const limites: ExerciseDef = {
  id: "next-errores-resolver-limite",
  title: "¿Qué archivo se pinta? El mamparo más cercano",
  concepts: ["next.errores"],
  instructions:
    "Modelo simplificado de la documentación de Next.js (no ejecuta Next.js). Implementa `resolverUI(arbol, ruta, fallo)`. `arbol` es un objeto que asocia segmentos (`\"\"` es la raíz `app`, `\"panel\"`, `\"panel/ventas\"`…) con `{ error?: boolean, notFound?: boolean }` según tengan `error.tsx` y/o `not-found.tsx`. `ruta` es el segmento donde ocurre el fallo y `fallo` es `{ tipo: \"error\" | \"notFound\", en: \"page\" | \"layout\" }`. Devuelve la ruta del archivo que se muestra, por ejemplo `\"app/panel/error.tsx\"` o `\"app/not-found.tsx\"` (la raíz es `app`). Reglas: (1) `notFound` (solo se prueba desde una página) busca el `not-found.tsx` más cercano empezando en el propio segmento y subiendo; si no hay ninguno devuelve `\"404-por-defecto\"`. (2) Un `error` en la página de un segmento lo captura el `error.tsx` más cercano empezando en ese segmento; si no hay ninguno devuelve `\"error-por-defecto\"`. (3) Un `error` en el `layout` de un segmento NO lo captura el `error.tsx` de ese mismo segmento: se empieza a buscar en su padre; si el layout que falla es el de la raíz, devuelve `\"app/global-error.tsx\"`.",
  starter: {
    "/limites.js": `export function resolverUI(arbol, ruta, fallo) {
  // Completa las reglas de la documentación
  return "app/global-error.tsx";
}
`,
  },
  tests: {
    "/limites.test.js": `import { resolverUI } from "./limites";

const arbol = {
  "": { error: true, notFound: true },
  "panel": { error: true },
  "panel/ventas": { notFound: true },
  "panel/ventas/2024": {},
};

describe("resolverUI", () => {
  test("un error en la página sube hasta el error.tsx más cercano", () => {
    expect(resolverUI(arbol, "panel/ventas/2024", { tipo: "error", en: "page" })).toBe("app/panel/error.tsx");
    expect(resolverUI(arbol, "panel", { tipo: "error", en: "page" })).toBe("app/panel/error.tsx");
    expect(resolverUI(arbol, "otra", { tipo: "error", en: "page" })).toBe("app/error.tsx");
  });

  test("un error en el layout no lo captura el error.tsx de su mismo segmento", () => {
    expect(resolverUI(arbol, "panel", { tipo: "error", en: "layout" })).toBe("app/error.tsx");
    expect(resolverUI(arbol, "panel/ventas", { tipo: "error", en: "layout" })).toBe("app/panel/error.tsx");
  });

  test("si falla el layout raíz entra global-error", () => {
    expect(resolverUI(arbol, "", { tipo: "error", en: "layout" })).toBe("app/global-error.tsx");
  });

  test("notFound busca el not-found.tsx más cercano", () => {
    expect(resolverUI(arbol, "panel/ventas/2024", { tipo: "notFound", en: "page" })).toBe("app/panel/ventas/not-found.tsx");
    expect(resolverUI(arbol, "panel", { tipo: "notFound", en: "page" })).toBe("app/not-found.tsx");
  });

  test("sin archivos de límite se usan las pantallas por defecto", () => {
    expect(resolverUI({}, "panel", { tipo: "error", en: "page" })).toBe("error-por-defecto");
    expect(resolverUI({}, "panel", { tipo: "notFound", en: "page" })).toBe("404-por-defecto");
  });
});
`,
  },
  solution: {
    "/limites.js": `function padre(segmento) {
  const i = segmento.lastIndexOf("/");
  return i === -1 ? "" : segmento.slice(0, i);
}

function carpeta(segmento) {
  return segmento === "" ? "app" : "app/" + segmento;
}

export function resolverUI(arbol, ruta, fallo) {
  let segmento = ruta;
  if (fallo.tipo === "notFound") {
    while (true) {
      if (arbol[segmento]?.notFound) return carpeta(segmento) + "/not-found.tsx";
      if (segmento === "") return "404-por-defecto";
      segmento = padre(segmento);
    }
  }
  if (fallo.en === "layout") {
    if (segmento === "") return "app/global-error.tsx";
    segmento = padre(segmento);
  }
  while (true) {
    if (arbol[segmento]?.error) return carpeta(segmento) + "/error.tsx";
    if (segmento === "") return "error-por-defecto";
    segmento = padre(segmento);
  }
}
`,
  },
  hints: [
    "Haz un bucle que empiece en el segmento y vaya subiendo con un `padre()` hasta llegar a la raíz (`\"\"`).",
    "Para un error en el layout, antes del bucle salta al padre; si ya estás en la raíz, es `global-error`.",
  ],
};

const resultado: ExerciseDef = {
  id: "next-errores-resultado-tipado",
  title: "Errores esperados como valores: el tipo del resultado",
  language: "ts",
  concepts: ["next.errores"],
  instructions:
    "La documentación de Next.js pide modelar los errores esperados de una Server Action como valores de retorno. Define en `/resultado.ts` el tipo `ResultadoAccion<T>`: una unión discriminada por `ok`, con `{ ok: true; datos: T }` y `{ ok: false; mensaje: string }`. Después implementa `crearPost(titulo: string): ResultadoAccion<{ id: number }>`: si el título, sin espacios en los extremos, está vacío devuelve `{ ok: false, mensaje: \"El título es obligatorio\" }`; si no, `{ ok: true, datos: { id: 1 } }`. Los tests comprueban con el compilador real que, tras `if (r.ok)`, TypeScript sabe qué propiedades existen en cada rama, que leer `r.datos` sin comprobar `ok` es un error (TS2339) y que no vale usar `any`.",
  starter: {
    "/resultado.ts": `// Sustituye el tipo por la unión discriminada pedida (sin usar el tipo comodín)
export type ResultadoAccion<T> = unknown;

export function crearPost(titulo: string): ResultadoAccion<{ id: number }> {
  return undefined;
}
`,
  },
  tests: {
    "/resultado.test.ts": `import { crearPost } from "./resultado";

const cabecera = 'import { crearPost, type ResultadoAccion } from "./resultado";\\n';

describe("crearPost (ejecución)", () => {
  test("título vacío: error esperado como valor", () => {
    expect(crearPost("   ")).toEqual({ ok: false, mensaje: "El título es obligatorio" });
  });
  test("título válido: éxito con datos", () => {
    expect(crearPost("Hola")).toEqual({ ok: true, datos: { id: 1 } });
  });
});

describe("ResultadoAccion (tipos)", () => {
  test("no usa el tipo comodín", () => {
    expect(studentFiles()["/resultado.ts"]).not.toMatch(/\\bany\\b/);
  });

  test("al comprobar r.ok, cada rama conoce sus propiedades", async () => {
    await expectNoTypeErrors({
      ...studentFiles(),
      "/uso.ts":
        cabecera +
        [
          'const r = crearPost("x");',
          "if (r.ok) {",
          "  const n: number = r.datos.id;",
          "  void n;",
          "} else {",
          "  const m: string = r.mensaje;",
          "  void m;",
          "}",
        ].join("\\n"),
    });
  });

  test("leer datos sin comprobar ok es un error (TS2339)", async () => {
    await expectTypeError(
      { ...studentFiles(), "/uso.ts": cabecera + 'const r = crearPost("x");\\nconsole.log(r.datos);' },
      2339,
    );
  });

  test("un éxito sin datos no es un ResultadoAccion (TS2322)", async () => {
    await expectTypeError(
      { ...studentFiles(), "/uso.ts": cabecera + "const r: ResultadoAccion<number> = { ok: true };\\nvoid r;" },
      2322,
    );
  });

  test("un fallo sin mensaje tampoco (TS2322)", async () => {
    await expectTypeError(
      { ...studentFiles(), "/uso.ts": cabecera + "const r: ResultadoAccion<number> = { ok: false };\\nvoid r;" },
      2322,
    );
  });
});
`,
  },
  solution: {
    "/resultado.ts": `export type ResultadoAccion<T> = { ok: true; datos: T } | { ok: false; mensaje: string };

export function crearPost(titulo: string): ResultadoAccion<{ id: number }> {
  if (titulo.trim() === "") {
    return { ok: false, mensaje: "El título es obligatorio" };
  }
  return { ok: true, datos: { id: 1 } };
}
`,
  },
  hints: [
    "Una unión discriminada: dos formas de objeto que comparten la propiedad `ok` con tipos literales distintos (`true` y `false`).",
    "No hace falta ninguna anotación extra en `crearPost`: con el tipo de retorno bien definido, cada `return` se comprueba solo.",
  ],
};

const entorno: ExerciseDef = {
  id: "next-deploy-inlinar-entorno",
  title: "Build contra runtime: qué se graba en el paquete",
  concepts: ["next.deploy"],
  instructions:
    "Simplificación: este ejercicio usa una expresión regular, no el compilador de Next.js. Implementa `construir(codigo, env)`, que sustituye cada referencia literal `process.env.NEXT_PUBLIC_ALGO` del texto `codigo` por el valor de `env.NEXT_PUBLIC_ALGO` serializado con `JSON.stringify` (así `process.env.NEXT_PUBLIC_API` pasa a ser `\"https://staging.example\"` con comillas). No debe tocar `process.env.OTRA` (sin el prefijo) ni lecturas dinámicas como `process.env[nombre]`. Implementa también `ejecutar(codigo, env, { donde })`, que evalúa el texto con `new Function(\"process\", codigo)` pasando `{ env }`: con `donde: \"servidor\"` (por defecto) el `process.env` es el que recibe; con `donde: \"navegador\"`, `process.env` está vacío (las variables sin incrustar no existen en el navegador).",
  starter: {
    "/entorno.js": `export function construir(codigo, env) {
  return codigo;
}

export function ejecutar(codigo, env, { donde = "servidor" } = {}) {
  return new Function("process", codigo)({ env });
}
`,
  },
  tests: {
    "/entorno.test.js": `import { construir, ejecutar } from "./entorno";

const buildEnv = { NEXT_PUBLIC_API: "https://staging.example", API_KEY: "k-staging" };
const runtimeEnv = { NEXT_PUBLIC_API: "https://prod.example", API_KEY: "k-prod" };

describe("construir", () => {
  test("incrusta solo las referencias NEXT_PUBLIC_ literales", () => {
    const salida = construir("return [process.env.NEXT_PUBLIC_API, process.env.API_KEY];", buildEnv);
    expect(salida).toBe('return ["https://staging.example", process.env.API_KEY];');
  });

  test("incrusta cada aparición, con nombres largos completos", () => {
    const salida = construir("return process.env.NEXT_PUBLIC_API + process.env.NEXT_PUBLIC_API_VERSION;", {
      NEXT_PUBLIC_API: "a",
      NEXT_PUBLIC_API_VERSION: "v2",
    });
    expect(salida).toBe('return "a" + "v2";');
  });

  test("no incrusta lecturas dinámicas", () => {
    const codigo = "const n = 'NEXT_PUBLIC_API'; return process.env[n];";
    expect(construir(codigo, buildEnv)).toBe(codigo);
  });
});

describe("ejecutar", () => {
  test("en el servidor lee el entorno de ejecución para lo no incrustado", () => {
    const paquete = construir("return process.env.API_KEY;", buildEnv);
    expect(ejecutar(paquete, runtimeEnv, { donde: "servidor" })).toBe("k-prod");
  });

  test("lo público queda congelado con el valor del build (imagen promovida de staging a producción)", () => {
    const paquete = construir("return process.env.NEXT_PUBLIC_API;", buildEnv);
    expect(ejecutar(paquete, runtimeEnv)).toBe("https://staging.example");
  });

  test("en el navegador solo existe lo incrustado", () => {
    const paquete = construir("return [process.env.NEXT_PUBLIC_API, process.env.API_KEY];", buildEnv);
    expect(ejecutar(paquete, runtimeEnv, { donde: "navegador" })).toEqual(["https://staging.example", undefined]);
  });

  test("una lectura dinámica de una variable pública no funciona en el navegador", () => {
    const paquete = construir("const n = 'NEXT_PUBLIC_API'; return process.env[n];", buildEnv);
    expect(ejecutar(paquete, runtimeEnv, { donde: "navegador" })).toBeUndefined();
    expect(ejecutar(paquete, runtimeEnv, { donde: "servidor" })).toBe("https://prod.example");
  });
});
`,
  },
  solution: {
    "/entorno.js": `export function construir(codigo, env) {
  return codigo.replace(/process\\.env\\.(NEXT_PUBLIC_\\w+)/g, (_, nombre) => JSON.stringify(env[nombre]));
}

export function ejecutar(codigo, env, { donde = "servidor" } = {}) {
  return new Function("process", codigo)({ env: donde === "navegador" ? {} : env });
}
`,
  },
  hints: [
    "`String.prototype.replace` con una expresión regular global y una función como segundo argumento te da el nombre capturado.",
    "El patrón `\\w+` es voraz: captura el nombre completo, así `NEXT_PUBLIC_API_VERSION` no se confunde con `NEXT_PUBLIC_API`.",
  ],
};

const destinos: ExerciseDef = {
  id: "next-deploy-compatibilidad-destino",
  title: "¿Dónde puedo desplegar esto? Funciones y destinos",
  language: "ts",
  concepts: ["next.deploy"],
  instructions:
    "Modela la tabla de la documentación de despliegue de Next.js (simplificación: solo las funciones listadas). Implementa `compatibilidad(destino, usadas)`: con `\"node\"` y `\"docker\"` (servidor Node.js y contenedor: \"todas las funciones\") devuelve `{ veredicto: \"compatible\", bloqueadas: [] }`. Con `\"export\"` (exportación estática) todas las características del tipo `Caracteristica` están en la lista de no soportadas: `bloqueadas` contiene las usadas (en el mismo orden en que llegan) y el veredicto es `\"incompatible\"` si hay alguna y `\"compatible\"` si no se usa ninguna. Con `\"adaptador\"` el soporte \"varía\" según la plataforma: `{ veredicto: \"consultar-plataforma\", bloqueadas: [] }`.",
  starter: {
    "/destinos.ts": `export type Destino = "export" | "node" | "docker" | "adaptador";

export type Caracteristica =
  | "server-actions"
  | "proxy"
  | "cookies"
  | "isr"
  | "imagenes-por-defecto"
  | "rutas-dinamicas-sin-params"
  | "route-handlers-con-request";

export type Compatibilidad = {
  veredicto: "compatible" | "incompatible" | "consultar-plataforma";
  bloqueadas: Caracteristica[];
};

export function compatibilidad(destino: Destino, usadas: Caracteristica[]): Compatibilidad {
  return { veredicto: "compatible", bloqueadas: [] };
}
`,
  },
  tests: {
    "/destinos.test.ts": `import { compatibilidad } from "./destinos";

describe("compatibilidad", () => {
  test("un servidor Node.js o un contenedor admiten todo", () => {
    for (const destino of ["node", "docker"] as const) {
      expect(compatibilidad(destino, ["server-actions", "proxy", "isr"])).toEqual({ veredicto: "compatible", bloqueadas: [] });
    }
  });

  test("la exportación estática bloquea las funciones que necesitan servidor", () => {
    expect(compatibilidad("export", ["proxy", "server-actions"])).toEqual({
      veredicto: "incompatible",
      bloqueadas: ["proxy", "server-actions"],
    });
    expect(compatibilidad("export", ["cookies"])).toEqual({ veredicto: "incompatible", bloqueadas: ["cookies"] });
    expect(compatibilidad("export", ["server-actions", "proxy"]).bloqueadas).toEqual(["server-actions", "proxy"]);
    expect(compatibilidad("export", ["rutas-dinamicas-sin-params", "imagenes-por-defecto", "isr", "route-handlers-con-request"]).bloqueadas).toHaveLength(4);
  });

  test("un sitio sin funciones de servidor sí puede ser estático", () => {
    expect(compatibilidad("export", [])).toEqual({ veredicto: "compatible", bloqueadas: [] });
  });

  test("un adaptador depende de la plataforma", () => {
    expect(compatibilidad("adaptador", ["isr"])).toEqual({ veredicto: "consultar-plataforma", bloqueadas: [] });
  });
});
`,
  },
  solution: {
    "/destinos.ts": `export type Destino = "export" | "node" | "docker" | "adaptador";

export type Caracteristica =
  | "server-actions"
  | "proxy"
  | "cookies"
  | "isr"
  | "imagenes-por-defecto"
  | "rutas-dinamicas-sin-params"
  | "route-handlers-con-request";

export type Compatibilidad = {
  veredicto: "compatible" | "incompatible" | "consultar-plataforma";
  bloqueadas: Caracteristica[];
};

export function compatibilidad(destino: Destino, usadas: Caracteristica[]): Compatibilidad {
  switch (destino) {
    case "node":
    case "docker":
      return { veredicto: "compatible", bloqueadas: [] };
    case "adaptador":
      return { veredicto: "consultar-plataforma", bloqueadas: [] };
    case "export":
      return { veredicto: usadas.length > 0 ? "incompatible" : "compatible", bloqueadas: [...usadas] };
  }
}
`,
  },
  hints: [
    "Un `switch` sobre `destino` con un caso por valor; TypeScript comprueba que no falta ninguno.",
    "Con `export`, todas las características son problemáticas: `bloqueadas` es una copia de `usadas`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [limites, resultado, entorno, destinos];
