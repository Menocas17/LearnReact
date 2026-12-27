import type { ExerciseDef } from "@/content/types";

const comprobadorDeLimites: ExerciseDef = {
  id: "arq-comprobador-de-limites",
  title: "Un comprobador de límites entre módulos",
  concepts: ["eng.arquitectura"],
  instructions:
    "ESLint solo ve el texto del import; un script puede resolver la ruta real. Implementa checkBoundaries(files), donde files es un objeto { rutaDelArchivo: [especificadores que importa] } con rutas como \"src/features/catalog/products.ts\". Resuelve cada especificador: \"@/x\" es \"src/x\"; los que empiezan por \".\" son relativos al directorio del archivo; cualquier otro (react, node:fs…) se ignora. Quita la extensión (.ts, .tsx, .js…) del destino. Clasifica por carpeta: src/features/<nombre>/… es una feature, src/shared/… es shared y src/app/… es app. Reglas: (1) capas: app puede importar de features y de shared, features solo de shared y de features, y shared solo de shared; importar de una capa superior es una violación con rule \"layer\". (2) API pública: un archivo que NO pertenece a la feature F solo puede importar src/features/F o src/features/F/index; cualquier otra ruta dentro de F es una violación con rule \"deep-import\". Un archivo de F puede importar libremente archivos de F. Si un import incumple las dos, informa solo \"layer\". Devuelve un array de { file, import, rule } en el orden de los archivos (el de las claves del objeto) y, dentro de cada archivo, en el orden de sus imports. Es un modelo simplificado del script que comprobarías en CI.",
  starter: {
    "/boundaries.js": `export function checkBoundaries(files) {
  // Por ahora no detecta nada
  return [];
}
`,
  },
  tests: {
    "/boundaries.test.js": `import { checkBoundaries } from "./boundaries";

describe("checkBoundaries", () => {
  test("la API pública de una feature es válida", () => {
    const files = {
      "src/features/catalog/products.ts": ["@/features/cart", "@/features/cart/index", "@/shared/format", "react"],
      "src/app/page.ts": ["@/features/catalog", "@/features/cart/index.ts"],
    };
    expect(checkBoundaries(files)).toEqual([]);
  });

  test("un import profundo con alias es un deep-import", () => {
    const files = { "src/app/page.ts": ["@/features/cart", "@/features/cart/internal/store"] };
    expect(checkBoundaries(files)).toEqual([
      { file: "src/app/page.ts", import: "@/features/cart/internal/store", rule: "deep-import" },
    ]);
  });

  test("también detecta los relativos que cruzan de feature (los que el patrón de ESLint no ve en subcarpetas)", () => {
    const files = {
      "src/features/catalog/products.ts": ["../cart/internal/store"],
      "src/features/catalog/ui/Card.tsx": ["../../cart/internal/store.ts", "../../cart"],
    };
    expect(checkBoundaries(files)).toEqual([
      { file: "src/features/catalog/products.ts", import: "../cart/internal/store", rule: "deep-import" },
      { file: "src/features/catalog/ui/Card.tsx", import: "../../cart/internal/store.ts", rule: "deep-import" },
    ]);
  });

  test("dentro de una feature se puede importar cualquier archivo propio", () => {
    const files = {
      "src/features/cart/index.ts": ["./internal/store"],
      "src/features/cart/internal/store.ts": ["../index", "./helpers/sum", "@/features/cart/internal/helpers/sum"],
    };
    expect(checkBoundaries(files)).toEqual([]);
  });

  test("las capas solo se importan hacia abajo", () => {
    const files = {
      "src/shared/format.ts": ["@/features/cart", "./dates", "@/app/page"],
      "src/features/cart/index.ts": ["@/app/layout", "@/shared/format"],
      "src/app/page.ts": ["@/shared/format", "@/features/cart"],
    };
    expect(checkBoundaries(files)).toEqual([
      { file: "src/shared/format.ts", import: "@/features/cart", rule: "layer" },
      { file: "src/shared/format.ts", import: "@/app/page", rule: "layer" },
      { file: "src/features/cart/index.ts", import: "@/app/layout", rule: "layer" },
    ]);
  });

  test("si incumple capa y API pública a la vez, solo informa layer", () => {
    const files = { "src/shared/format.ts": ["@/features/cart/internal/store"] };
    expect(checkBoundaries(files)).toEqual([
      { file: "src/shared/format.ts", import: "@/features/cart/internal/store", rule: "layer" },
    ]);
  });

  test("los paquetes externos y las rutas fuera de src se ignoran", () => {
    const files = { "src/shared/format.ts": ["react", "node:path", "../../scripts/tool"] };
    expect(checkBoundaries(files)).toEqual([]);
  });

  test("un directorio vacío o sin imports no produce nada", () => {
    expect(checkBoundaries({})).toEqual([]);
    expect(checkBoundaries({ "src/app/page.ts": [] })).toEqual([]);
  });
});
`,
  },
  solution: {
    "/boundaries.js": `const RANK = { shared: 0, features: 1, app: 2 };

function resolve(from, spec) {
  let parts;
  if (spec.startsWith("@/")) {
    parts = ["src", ...spec.slice(2).split("/")];
  } else if (spec.startsWith(".")) {
    parts = [...from.split("/").slice(0, -1), ...spec.split("/")];
  } else {
    return null;
  }
  const out = [];
  for (const p of parts) {
    if (p === "" || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  if (out.length) out[out.length - 1] = out[out.length - 1].replace(/\\.[cm]?[jt]sx?$/, "");
  return out;
}

function classify(parts) {
  if (parts[0] !== "src") return null;
  if (parts[1] === "features" && parts[2]) return { layer: "features", feature: parts[2], rest: parts.slice(3) };
  if (parts[1] === "shared") return { layer: "shared" };
  if (parts[1] === "app") return { layer: "app" };
  return null;
}

export function checkBoundaries(files) {
  const violations = [];
  for (const [file, imports] of Object.entries(files)) {
    const from = classify(file.split("/"));
    for (const spec of imports) {
      const target = resolve(file, spec);
      if (!target || !from) continue;
      const to = classify(target);
      if (!to) continue;
      if (RANK[to.layer] > RANK[from.layer]) {
        violations.push({ file, import: spec, rule: "layer" });
        continue;
      }
      if (to.layer !== "features") continue;
      const sameFeature = from.layer === "features" && from.feature === to.feature;
      const isPublic = to.rest.length === 0 || (to.rest.length === 1 && to.rest[0] === "index");
      if (!sameFeature && !isPublic) violations.push({ file, import: spec, rule: "deep-import" });
    }
  }
  return violations;
}
`,
  },
  hints: [
    "Resuelve primero el especificador a un array de segmentos (procesa \"..\" quitando el último y \".\" ignorándolo) y clasifícalo después.",
    "Tras quitar la extensión, la ruta pública de una feature tiene 0 segmentos extra o exactamente uno: \"index\".",
    "Un archivo de la capa app nunca incumple las capas; shared nunca puede importar app ni features.",
  ],
};

const capasConTipos: ExerciseDef = {
  id: "arq-capas-con-tipos",
  title: "Las capas como tipos",
  language: "ts",
  concepts: ["eng.arquitectura"],
  instructions:
    "Modela la regla de dependencias con el sistema de tipos. En /capas.ts escribe el tipo Allowed<From extends Layer>: las capas a las que puede importar una capa. app puede importar de \"app\", \"features\" y \"shared\"; features de \"features\" y \"shared\"; shared solo de \"shared\". Debe compilar importDe(\"features\", \"shared\") y fallar con TS2345 importDe(\"shared\", \"features\") o importDe(\"features\", \"app\"). No uses any ni string: tiene que derivarse de Layer.",
  starter: {
    "/capas.ts": `export type Layer = "app" | "features" | "shared";

// TODO: ahora acepta cualquier capa desde cualquier capa
export type Allowed<From extends Layer> = Layer;

export function importDe<From extends Layer>(from: From, to: Allowed<From>): string {
  return from + " -> " + to;
}
`,
  },
  tests: {
    "/capas.test.ts": `test("el código del alumno compila", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("las importaciones hacia abajo (o dentro de la misma capa) compilan", async () => {
  const modulo = studentFiles()["/capas.ts"];
  await expectNoTypeErrors({
    "/capas.ts": modulo,
    "/uso.ts": [
      'import { importDe } from "./capas";',
      'importDe("app", "features");',
      'importDe("app", "shared");',
      'importDe("app", "app");',
      'importDe("features", "shared");',
      'importDe("features", "features");',
      'importDe("shared", "shared");',
    ].join("\\n"),
  });
});

test("shared no puede importar de features: TS2345", async () => {
  const modulo = studentFiles()["/capas.ts"];
  await expectTypeError(
    { "/capas.ts": modulo, "/uso.ts": 'import { importDe } from "./capas";\\nimportDe("shared", "features");' },
    2345,
  );
});

test("features no puede importar de app: TS2345", async () => {
  const modulo = studentFiles()["/capas.ts"];
  await expectTypeError(
    { "/capas.ts": modulo, "/uso.ts": 'import { importDe } from "./capas";\\nimportDe("features", "app");' },
    2345,
  );
});

test("Allowed es un tipo estrecho, no string ni Layer entero", async () => {
  const modulo = studentFiles()["/capas.ts"];
  await expectTypeError(
    { "/capas.ts": modulo, "/uso.ts": 'import type { Allowed } from "./capas";\\nexport const x: Allowed<"shared"> = "app";' },
    2322,
  );
  await expectTypeError(
    { "/capas.ts": modulo, "/uso.ts": 'import type { Allowed } from "./capas";\\nexport const x: Allowed<"app"> = "otra";' },
    2322,
  );
});

test("no se resuelve con any", () => {
  expect(studentFiles()["/capas.ts"]).not.toMatch(/\\bany\\b/);
});

test("en ejecución sigue devolviendo la arista", async () => {
  const { importDe } = await import("./capas");
  expect(importDe("app", "shared")).toBe("app -> shared");
});
`,
  },
  solution: {
    "/capas.ts": `export type Layer = "app" | "features" | "shared";

type Rules = {
  app: Layer;
  features: "features" | "shared";
  shared: "shared";
};

export type Allowed<From extends Layer> = Rules[From];

export function importDe<From extends Layer>(from: From, to: Allowed<From>): string {
  return from + " -> " + to;
}
`,
  },
  hints: [
    "Un tipo de objeto indexado por Layer, y Allowed<From> es Rules[From].",
    "Para app vale Layer entero; para las otras dos, una unión de literales.",
  ],
};

const ordenDeConstruccion: ExerciseDef = {
  id: "mono-orden-de-construccion",
  title: "El grafo de un workspace",
  concepts: ["eng.monorepos"],
  instructions:
    "Modelo simplificado de lo que hacen pnpm y Turborepo con los package.json de un workspace (no ejecutan esto, lo declaramos como simplificación). Los paquetes son { name, version, dependencies?, devDependencies? }. (1) buildOrder(paquetes): nombres en orden de construcción (primero las dependencias, como dependsOn: [\"^build\"]). Solo cuentan las dependencias cuyo nombre sea otro paquete del workspace (dependencies y devDependencies). Si hay varios candidatos a la vez, el orden alfabético. Si hay un ciclo, lanza Error(\"Ciclo de dependencias: \" + nombres sin procesar ordenados y separados por \", \"). (2) affected(paquetes, cambiados): los paquetes cambiados más todos los que dependen de ellos directa o indirectamente (como el filtro ...ui), en el orden de buildOrder. (3) publishedRange(spec, version): lo que pnpm escribe al empaquetar una dependencia \"workspace:...\": \"workspace:*\" pasa a la versión exacta, \"workspace:^\" a ^versión, \"workspace:~\" a ~versión, y en cualquier otro caso se quita el prefijo workspace: (\"workspace:^1.0.0\" pasa a \"^1.0.0\"). Si spec no empieza por workspace:, se devuelve igual.",
  starter: {
    "/workspace.js": `export function buildOrder(paquetes) {
  // Por ahora, el orden en que vienen
  return paquetes.map((p) => p.name);
}

export function affected(paquetes, cambiados) {
  return [...cambiados];
}

export function publishedRange(spec, version) {
  return spec;
}
`,
  },
  tests: {
    "/workspace.test.js": `import { buildOrder, affected, publishedRange } from "./workspace";

const web = { name: "web", version: "1.0.0", dependencies: { "@acme/ui": "workspace:*", react: "^19" } };
const ui = { name: "@acme/ui", version: "1.2.3", dependencies: { "@acme/tokens": "workspace:^" } };
const tokens = { name: "@acme/tokens", version: "0.4.0" };
const docs = { name: "docs", version: "0.0.1", devDependencies: { "@acme/tokens": "workspace:*" } };

describe("buildOrder", () => {
  test("las dependencias van antes que quien las usa", () => {
    expect(buildOrder([web, ui, tokens])).toEqual(["@acme/tokens", "@acme/ui", "web"]);
  });

  test("ignora las dependencias que no son del workspace y cuenta devDependencies", () => {
    expect(buildOrder([web, docs, tokens, ui])).toEqual(["@acme/tokens", "@acme/ui", "docs", "web"]);
  });

  test("entre candidatos simultáneos, orden alfabético", () => {
    expect(buildOrder([{ name: "b", version: "1" }, { name: "a", version: "1" }, { name: "c", version: "1" }])).toEqual(["a", "b", "c"]);
  });

  test("un ciclo lanza un error que nombra los paquetes", () => {
    const a = { name: "a", version: "1", dependencies: { b: "workspace:*" } };
    const b = { name: "b", version: "1", dependencies: { a: "workspace:*" } };
    const z = { name: "z", version: "1" };
    expect(() => buildOrder([a, b, z])).toThrow("Ciclo de dependencias: a, b");
  });

  test("no modifica la entrada", () => {
    const entrada = [web, ui, tokens];
    buildOrder(entrada);
    expect(entrada.map((p) => p.name)).toEqual(["web", "@acme/ui", "@acme/tokens"]);
  });
});

describe("affected", () => {
  test("incluye a los dependientes directos e indirectos", () => {
    expect(affected([web, ui, tokens, docs], ["@acme/tokens"])).toEqual(["@acme/tokens", "@acme/ui", "docs", "web"]);
  });

  test("un cambio en una hoja solo afecta a esa hoja", () => {
    expect(affected([web, ui, tokens, docs], ["web"])).toEqual(["web"]);
    expect(affected([web, ui, tokens, docs], ["docs"])).toEqual(["docs"]);
  });

  test("cambiar ui no toca a tokens ni a docs", () => {
    expect(affected([web, ui, tokens, docs], ["@acme/ui"])).toEqual(["@acme/ui", "web"]);
  });

  test("sin cambios no hay nada afectado", () => {
    expect(affected([web, ui, tokens], [])).toEqual([]);
  });

  test("el resultado va en orden de construcción, no en el orden de los cambiados", () => {
    expect(affected([web, ui, tokens, docs], ["web", "@acme/tokens"])).toEqual(["@acme/tokens", "@acme/ui", "docs", "web"]);
  });
});

describe("publishedRange", () => {
  test("workspace:* pasa a la versión exacta", () => {
    expect(publishedRange("workspace:*", "1.2.3")).toBe("1.2.3");
  });

  test("workspace:^ y workspace:~ conservan el operador", () => {
    expect(publishedRange("workspace:^", "1.2.3")).toBe("^1.2.3");
    expect(publishedRange("workspace:~", "1.2.3")).toBe("~1.2.3");
  });

  test("otros rangos se dejan como estaban, sin el prefijo", () => {
    expect(publishedRange("workspace:^1.0.0", "1.2.3")).toBe("^1.0.0");
    expect(publishedRange("workspace:1.2.3", "9.9.9")).toBe("1.2.3");
  });

  test("lo que no es workspace: no se toca", () => {
    expect(publishedRange("^19.0.0", "1.2.3")).toBe("^19.0.0");
  });
});
`,
  },
  solution: {
    "/workspace.js": `function internas(p, nombres) {
  return Object.keys({ ...p.dependencies, ...p.devDependencies }).filter((n) => nombres.has(n) && n !== p.name);
}

export function buildOrder(paquetes) {
  const nombres = new Set(paquetes.map((p) => p.name));
  const pendientes = new Map(paquetes.map((p) => [p.name, new Set(internas(p, nombres))]));
  const orden = [];
  while (pendientes.size > 0) {
    const listos = [...pendientes].filter(([, deps]) => deps.size === 0).map(([n]) => n).sort();
    if (listos.length === 0) {
      throw new Error("Ciclo de dependencias: " + [...pendientes.keys()].sort().join(", "));
    }
    const siguiente = listos[0];
    orden.push(siguiente);
    pendientes.delete(siguiente);
    for (const deps of pendientes.values()) deps.delete(siguiente);
  }
  return orden;
}

export function affected(paquetes, cambiados) {
  const nombres = new Set(paquetes.map((p) => p.name));
  const afectados = new Set(cambiados);
  let crecio = true;
  while (crecio) {
    crecio = false;
    for (const p of paquetes) {
      if (afectados.has(p.name)) continue;
      if (internas(p, nombres).some((d) => afectados.has(d))) {
        afectados.add(p.name);
        crecio = true;
      }
    }
  }
  return buildOrder(paquetes).filter((n) => afectados.has(n));
}

export function publishedRange(spec, version) {
  if (!spec.startsWith("workspace:")) return spec;
  const rango = spec.slice("workspace:".length);
  if (rango === "*") return version;
  if (rango === "^" || rango === "~") return rango + version;
  return rango;
}
`,
  },
  hints: [
    "buildOrder: repite \"saca los paquetes sin dependencias pendientes\" hasta vaciar el mapa; si en una vuelta no hay ninguno, hay un ciclo.",
    "affected: añade dependientes hasta que una vuelta completa no añada ninguno; luego filtra el resultado de buildOrder.",
  ],
};

const huellaDeTareas: ExerciseDef = {
  id: "mono-huella-de-tareas",
  title: "Cuándo hay cache hit",
  concepts: ["eng.monorepos"],
  instructions:
    "Modelo simplificado de la caché de Turborepo (declarado como simplificación: el real incluye más entradas, como variables de entorno y configuración). Implementa plan(paquetes, archivos, cache), donde paquetes es [{ name, dependencies? }], archivos es { nombrePaquete: { ruta: contenido } } y cache es un Set de huellas. La huella de la tarea de un paquete depende de (a) su nombre, (b) todos sus archivos (ruta y contenido, sin importar el orden de las claves) y (c) las huellas de las tareas de los paquetes del workspace de los que depende (dependencies; las demás se ignoran). Devuelve { nombre: \"hit\" | \"miss\" } para cada paquete: \"hit\" si su huella ya estaba en cache; en otro caso \"miss\". Tras el cálculo, añade todas las huellas al cache. Dos huellas distintas deben ser distintas con muy alta probabilidad: usa cualquier función hash determinista (por ejemplo FNV-1a de 32 bits sobre un JSON) y no dependas de módulos externos.",
  starter: {
    "/huella.js": `export function plan(paquetes, archivos, cache) {
  // Por ahora todo es miss y la caché no se rellena
  return Object.fromEntries(paquetes.map((p) => [p.name, "miss"]));
}
`,
  },
  tests: {
    "/huella.test.js": `import { plan } from "./huella";

const paquetes = [
  { name: "ui" },
  { name: "web", dependencies: { ui: "workspace:*", react: "^19" } },
  { name: "docs" },
];
const base = () => ({
  ui: { "src/index.js": "export const a = 1;" },
  web: { "src/app.js": "import 'ui'", "package.json": "{}" },
  docs: { "README.md": "hola" },
});

describe("plan", () => {
  test("la primera ejecución es todo miss", () => {
    expect(plan(paquetes, base(), new Set())).toEqual({ ui: "miss", web: "miss", docs: "miss" });
  });

  test("repetir sin cambios es todo hit", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    expect(plan(paquetes, base(), cache)).toEqual({ ui: "hit", web: "hit", docs: "hit" });
  });

  test("cambiar un archivo de ui invalida a ui y a quien depende de ui, no a docs", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    const cambiado = base();
    cambiado.ui["src/index.js"] = "export const a = 2;";
    expect(plan(paquetes, cambiado, cache)).toEqual({ ui: "miss", web: "miss", docs: "hit" });
  });

  test("cambiar web solo invalida a web", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    const cambiado = base();
    cambiado.web["src/app.js"] += "// editado";
    expect(plan(paquetes, cambiado, cache)).toEqual({ ui: "hit", web: "miss", docs: "hit" });
  });

  test("añadir o borrar un archivo cambia la huella", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    const con = base();
    con.docs["nuevo.md"] = "x";
    expect(plan(paquetes, con, cache).docs).toBe("miss");
    const sin = base();
    delete sin.web["package.json"];
    expect(plan(paquetes, sin, cache).web).toBe("miss");
  });

  test("el orden de las claves no importa", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    const otro = { docs: base().docs, web: { "package.json": "{}", "src/app.js": "import 'ui'" }, ui: base().ui };
    expect(plan(paquetes, otro, cache)).toEqual({ ui: "hit", web: "hit", docs: "hit" });
  });

  test("una dependencia que no es del workspace (lodash) no enlaza con un paquete de nombre parecido", () => {
    const cache = new Set();
    const ps = [{ name: "a", dependencies: { lodash: "^4" } }, { name: "lodash-fake" }];
    const archivos = { a: { "x.js": "1" }, "lodash-fake": { "y.js": "1" } };
    plan(ps, archivos, cache);
    const cambiado = { a: { "x.js": "1" }, "lodash-fake": { "y.js": "2" } };
    expect(plan(ps, cambiado, cache)).toEqual({ a: "hit", "lodash-fake": "miss" });
  });

  test("dos paquetes con archivos idénticos tienen huellas distintas (el nombre cuenta)", () => {
    const cache = new Set();
    const iguales = { a: { "x.js": "1" }, b: { "x.js": "1" } };
    plan([{ name: "a" }], iguales, cache);
    expect(plan([{ name: "a" }, { name: "b" }], iguales, cache)).toEqual({ a: "hit", b: "miss" });
  });

  test("volver a un estado anterior vuelve a dar hit", () => {
    const cache = new Set();
    plan(paquetes, base(), cache);
    const cambiado = base();
    cambiado.ui["src/index.js"] = "otra";
    plan(paquetes, cambiado, cache);
    expect(plan(paquetes, base(), cache)).toEqual({ ui: "hit", web: "hit", docs: "hit" });
  });
});
`,
  },
  solution: {
    "/huella.js": `function fnv1a(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function plan(paquetes, archivos, cache) {
  const nombres = new Set(paquetes.map((p) => p.name));
  const porNombre = new Map(paquetes.map((p) => [p.name, p]));
  const huellas = new Map();

  function huella(nombre) {
    if (huellas.has(nombre)) return huellas.get(nombre);
    const p = porNombre.get(nombre);
    const propios = Object.entries(archivos[nombre] ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const deps = Object.keys(p.dependencies ?? {})
      .filter((d) => nombres.has(d))
      .sort()
      .map((d) => [d, huella(d)]);
    const h = fnv1a(JSON.stringify([nombre, propios, deps]));
    huellas.set(nombre, h);
    return h;
  }

  const resultado = {};
  for (const p of paquetes) resultado[p.name] = cache.has(huella(p.name)) ? "hit" : "miss";
  for (const h of huellas.values()) cache.add(h);
  return resultado;
}
`,
  },
  hints: [
    "Calcula la huella de forma recursiva con un Map para no repetir trabajo: primero las de las dependencias internas.",
    "Ordena las entradas de archivos antes de serializar para que el orden de las claves no cambie la huella.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [comprobadorDeLimites, capasConTipos, ordenDeConstruccion, huellaDeTareas];
