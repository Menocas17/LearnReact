import type { ExerciseDef } from "@/content/types";

const tipoDep = `export type Dep = { name: string; version: string; dependencies?: Dep[] };
`;

export const aplicarOverrides: ExerciseDef = {
  id: "tooling-aplicar-overrides",
  title: "Aplicar overrides a un árbol de dependencias",
  language: "ts",
  concepts: ["tools.semver"],
  instructions:
    "Ticket: un aviso de seguridad afecta a una dependencia transitiva y el padre aún no ha publicado la corrección, así que vas a usar `overrides`. Implementa `applyOverrides(root, overrides)`, que recibe un árbol YA resuelto (cada nodo tiene `name`, `version` y `dependencies` opcionales) y devuelve un árbol nuevo con las reglas aplicadas, sin modificar el original. Es un modelo simplificado del mecanismo de pnpm/npm (con versiones exactas en lugar de rangos). Hay tres formas de clave: `\"nombre\"` (afecta a ese paquete en cualquier punto del árbol), `\"nombre@1.2.3\"` (solo si la versión resuelta es exactamente esa) y `\"padre>nombre\"` (solo cuando el padre directo, en el árbol, se llama `padre`). El valor es la nueva versión, o `\"-\"` para quitar esa dependencia (con todo su subárbol). Si varias claves afectan al mismo nodo gana la más específica: `padre>nombre`, luego `nombre@versión`, luego `nombre`. La raíz (el proyecto) nunca se modifica, aunque coincida con una clave. Los hijos de un nodo cuya versión cambia se conservan y se procesan igual.",
  starter: {
    "/overrides.ts": `${tipoDep}
export type Overrides = Record<string, string>;

export function applyOverrides(root: Dep, overrides: Overrides): Dep {
  // Devuelve un árbol nuevo aplicando las reglas.
  return root;
}
`,
  },
  tests: {
    "/overrides.test.ts": `import { applyOverrides, type Dep } from "./overrides";

const arbol = (): Dep => ({
  name: "app",
  version: "1.0.0",
  dependencies: [
    { name: "ui", version: "2.0.0", dependencies: [{ name: "minimist", version: "1.2.0" }] },
    { name: "cli", version: "3.1.0", dependencies: [{ name: "minimist", version: "0.2.1" }] },
    { name: "minimist", version: "1.2.0" },
  ],
});

const versiones = (d: Dep, nombre: string): string[] => [
  ...(d.name === nombre ? [d.version] : []),
  ...(d.dependencies ?? []).flatMap((h) => versiones(h, nombre)),
];

describe("applyOverrides", () => {
  test("sin reglas devuelve un árbol equivalente y nuevo", () => {
    const original = arbol();
    const out = applyOverrides(original, {});
    expect(out).toEqual(arbol());
    expect(out).not.toBe(original);
  });

  test("la clave 'nombre' afecta a todas las apariciones", () => {
    const out = applyOverrides(arbol(), { minimist: "1.2.8" });
    expect(versiones(out, "minimist")).toEqual(["1.2.8", "1.2.8", "1.2.8"]);
  });

  test("'nombre@versión' solo cambia esa versión", () => {
    const out = applyOverrides(arbol(), { "minimist@1.2.0": "1.2.8" });
    expect(versiones(out, "minimist")).toEqual(["1.2.8", "0.2.1", "1.2.8"]);
  });

  test("'padre>nombre' solo cambia bajo ese padre directo", () => {
    const out = applyOverrides(arbol(), { "ui>minimist": "1.2.8" });
    expect(versiones(out, "minimist")).toEqual(["1.2.8", "0.2.1", "1.2.0"]);
  });

  test("gana la regla más específica", () => {
    const out = applyOverrides(arbol(), {
      minimist: "9.9.9",
      "minimist@1.2.0": "1.2.8",
      "ui>minimist": "1.2.9",
    });
    expect(versiones(out, "minimist")).toEqual(["1.2.9", "9.9.9", "1.2.8"]);
  });

  test("'-' quita la dependencia con su subárbol", () => {
    const out = applyOverrides(arbol(), { "cli>minimist": "-", ui: "-" });
    expect(out.dependencies?.map((d) => d.name)).toEqual(["cli", "minimist"]);
    expect(versiones(out, "minimist")).toEqual(["1.2.0"]);
  });

  test("los hijos de un nodo cambiado se conservan y se procesan", () => {
    const out = applyOverrides(arbol(), { ui: "2.5.0", "ui>minimist": "1.2.8" });
    const ui = out.dependencies?.[0];
    expect(ui?.version).toBe("2.5.0");
    expect(ui?.dependencies).toEqual([{ name: "minimist", version: "1.2.8" }]);
  });

  test("no modifica el árbol de entrada y nunca toca la raíz", () => {
    const original = arbol();
    const out = applyOverrides(original, { app: "9.0.0", minimist: "1.2.8" });
    expect(original).toEqual(arbol());
    expect(out.version).toBe("1.0.0");
  });
});
`,
  },
  solution: {
    "/overrides.ts": `${tipoDep}
export type Overrides = Record<string, string>;

const tiene = (o: Overrides, clave: string) => Object.prototype.hasOwnProperty.call(o, clave);

function regla(overrides: Overrides, padre: string, hijo: Dep): string | undefined {
  for (const clave of [padre + ">" + hijo.name, hijo.name + "@" + hijo.version, hijo.name]) {
    if (tiene(overrides, clave)) return overrides[clave];
  }
  return undefined;
}

function procesar(nodo: Dep, overrides: Overrides): Dep {
  const out: Dep = { name: nodo.name, version: nodo.version };
  if (nodo.dependencies) {
    out.dependencies = [];
    for (const hijo of nodo.dependencies) {
      const nueva = regla(overrides, nodo.name, hijo);
      if (nueva === "-") continue;
      out.dependencies.push(procesar({ ...hijo, version: nueva ?? hijo.version }, overrides));
    }
  }
  return out;
}

export function applyOverrides(root: Dep, overrides: Overrides): Dep {
  return procesar(root, overrides);
}
`,
  },
  hints: [
    "Recorre el árbol de forma recursiva; para cada hijo busca la regla probando primero 'padre>nombre', luego 'nombre@versión' y por último 'nombre'.",
    "Usa Object.prototype.hasOwnProperty (o Object.hasOwn) para saber si existe una clave, y construye objetos nuevos en lugar de mutar.",
  ],
};

export const duplicadas: ExerciseDef = {
  id: "tooling-dependencias-duplicadas",
  title: "Dependencias duplicadas y por qué se instalan",
  language: "ts",
  concepts: ["tools.semver"],
  instructions:
    "Dos copias de React en el árbol rompen los hooks, y dos versiones de una librería grande inflan el bundle. Con el mismo tipo de árbol resuelto del ejercicio anterior, implementa dos funciones. `findDuplicates(root)` devuelve un objeto `{ nombre: versiones }` solo con los paquetes (la raíz no cuenta) que aparecen con MÁS DE UNA versión distinta; las versiones van sin repetir y ordenadas de menor a mayor comparando cada número (`1.10.0` va después de `1.9.0`; todas son del tipo `x.y.z`). `why(root, nombre)` devuelve, en orden de recorrido (profundidad primero, hijos en el orden del array), una cadena por cada aparición del paquete con el camino desde la raíz, con el formato `app > ui@2.0.0 > react@18.2.0` (la raíz solo con su nombre, el resto con `nombre@versión`). Si el paquete no aparece, devuelve un array vacío.",
  starter: {
    "/duplicadas.ts": `${tipoDep}
export function findDuplicates(root: Dep): Record<string, string[]> {
  return {};
}

export function why(root: Dep, name: string): string[] {
  return [];
}
`,
  },
  tests: {
    "/duplicadas.test.ts": `import { findDuplicates, why, type Dep } from "./duplicadas";

const arbol: Dep = {
  name: "app",
  version: "1.0.0",
  dependencies: [
    { name: "react", version: "19.0.0" },
    { name: "ui", version: "2.0.0", dependencies: [{ name: "react", version: "18.2.0" }, { name: "dayjs", version: "1.9.0" }] },
    { name: "fechas", version: "1.0.0", dependencies: [{ name: "dayjs", version: "1.10.0" }, { name: "react", version: "18.2.0" }] },
    { name: "solo", version: "1.0.0", dependencies: [{ name: "once", version: "1.4.0" }, { name: "once", version: "1.4.0" }] },
  ],
};

describe("findDuplicates", () => {
  test("lista solo los paquetes con más de una versión distinta, ordenadas", () => {
    expect(findDuplicates(arbol)).toEqual({
      dayjs: ["1.9.0", "1.10.0"],
      react: ["18.2.0", "19.0.0"],
    });
  });

  test("la misma versión repetida no es un duplicado", () => {
    expect(findDuplicates({ name: "a", version: "1.0.0", dependencies: [{ name: "x", version: "1.0.0" }, { name: "x", version: "1.0.0" }] })).toEqual({});
  });

  test("la raíz no cuenta y un árbol sin dependencias no tiene duplicados", () => {
    expect(findDuplicates({ name: "a", version: "1.0.0" })).toEqual({});
    expect(findDuplicates({ name: "a", version: "1.0.0", dependencies: [{ name: "a", version: "2.0.0" }] })).toEqual({});
  });
});

describe("why", () => {
  test("devuelve cada camino en orden de recorrido", () => {
    expect(why(arbol, "react")).toEqual([
      "app > react@19.0.0",
      "app > ui@2.0.0 > react@18.2.0",
      "app > fechas@1.0.0 > react@18.2.0",
    ]);
  });

  test("el paquete puede estar a cualquier profundidad", () => {
    expect(why(arbol, "once")).toEqual(["app > solo@1.0.0 > once@1.4.0", "app > solo@1.0.0 > once@1.4.0"]);
  });

  test("un paquete anidado dentro de otro con el mismo nombre: primero el padre (profundidad primero)", () => {
    const t: Dep = { name: "app", version: "1.0.0", dependencies: [{ name: "x", version: "1.0.0", dependencies: [{ name: "x", version: "2.0.0" }] }, { name: "x", version: "3.0.0" }] };
    expect(why(t, "x")).toEqual(["app > x@1.0.0", "app > x@1.0.0 > x@2.0.0", "app > x@3.0.0"]);
  });

  test("sin apariciones devuelve un array vacío", () => {
    expect(why(arbol, "lodash")).toEqual([]);
  });
});
`,
  },
  solution: {
    "/duplicadas.ts": `${tipoDep}
const numeros = (v: string) => v.split(".").map(Number);

function comparar(a: string, b: string): number {
  const x = numeros(a);
  const y = numeros(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function findDuplicates(root: Dep): Record<string, string[]> {
  const vistas = new Map<string, Set<string>>();
  const recorrer = (nodo: Dep) => {
    for (const hijo of nodo.dependencies ?? []) {
      if (!vistas.has(hijo.name)) vistas.set(hijo.name, new Set());
      vistas.get(hijo.name)!.add(hijo.version);
      recorrer(hijo);
    }
  };
  recorrer(root);
  const out: Record<string, string[]> = {};
  for (const [nombre, versiones] of [...vistas].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (versiones.size > 1) out[nombre] = [...versiones].sort(comparar);
  }
  return out;
}

export function why(root: Dep, name: string): string[] {
  const caminos: string[] = [];
  const recorrer = (nodo: Dep, camino: string) => {
    for (const hijo of nodo.dependencies ?? []) {
      const actual = camino + " > " + hijo.name + "@" + hijo.version;
      if (hijo.name === name) caminos.push(actual);
      recorrer(hijo, actual);
    }
  };
  recorrer(root, root.name);
  return caminos;
}
`,
  },
  hints: [
    "Para findDuplicates usa un Map de nombre a Set de versiones y filtra los que tengan más de una.",
    "Para ordenar versiones, divide por '.' y compara número a número, no como texto.",
    "En why, arrastra el camino acumulado como parámetro de la recursión.",
  ],
};

export const cargarEnv: ExerciseDef = {
  id: "tooling-cargar-env",
  title: "Cargador de .env con orden de precedencia",
  language: "ts",
  concepts: ["tools.env"],
  instructions:
    "El ticket: en producción la app usa una URL de la base de datos del entorno de desarrollo. Modela el cargador de variables de Next.js (simplificado). `parseEnvFile(texto)` convierte el contenido de un archivo `.env` en un objeto: una variable por línea con la forma `CLAVE=valor`; se ignoran las líneas vacías, las que empiezan por `#` (tras quitar espacios) y las que no tienen una clave válida (letras, números y `_`, sin empezar por número); se recortan los espacios alrededor de clave y valor y, si el valor va entre comillas dobles o simples iguales, se quitan las comillas. No se expanden `$VARIABLE` ni se tratan comentarios al final de la línea (simplificación). `loadEnv(files, mode, processEnv)` recibe un objeto nombre de archivo → contenido (pueden faltar archivos), el modo (`\"development\" | \"production\" | \"test\"`) y las variables del proceso, y devuelve las variables definidas en algún archivo con el valor ganador, buscando por este orden de prioridad (como documenta Next.js): `processEnv`, `.env.$MODO.local`, `.env.local` (no se lee en modo `test`), `.env.$MODO` y `.env`. `processEnv` solo sirve para sobrescribir las variables que ya aparecen en algún archivo; no se añade al resultado.",
  starter: {
    "/env.ts": `export type Mode = "development" | "production" | "test";

export function parseEnvFile(text: string): Record<string, string> {
  return {};
}

export function loadEnv(
  files: Record<string, string>,
  mode: Mode,
  processEnv: Record<string, string | undefined> = {},
): Record<string, string> {
  return {};
}
`,
  },
  tests: {
    "/env.test.ts": `import { loadEnv, parseEnvFile } from "./env";

describe("parseEnvFile", () => {
  test("lee pares CLAVE=valor y recorta espacios", () => {
    expect(parseEnvFile("A=1\\n  B = dos  \\n")).toEqual({ A: "1", B: "dos" });
  });

  test("ignora comentarios, líneas vacías y claves inválidas", () => {
    const texto = ["# comentario", "", "  # otro", "1MAL=x", "sin igual", "BIEN_1=ok", "=vacio"].join("\\n");
    expect(parseEnvFile(texto)).toEqual({ BIEN_1: "ok" });
  });

  test("quita comillas dobles o simples que envuelven el valor", () => {
    expect(parseEnvFile('A="hola mundo"\\nB=\\'x y\\'\\nC="mal\\'')).toEqual({ A: "hola mundo", B: "x y", C: "\\"mal'" });
  });

  test("el valor puede contener '=' y puede estar vacío", () => {
    expect(parseEnvFile("URL=postgres://u:p@h/db?a=b\\nVACIA=")).toEqual({ URL: "postgres://u:p@h/db?a=b", VACIA: "" });
  });

  test("la última definición de una clave repetida gana", () => {
    expect(parseEnvFile("A=1\\nA=2")).toEqual({ A: "2" });
  });
});

describe("loadEnv", () => {
  const files = {
    ".env": "DB=base\\nSOLO_BASE=1\\nMODO=base",
    ".env.development": "DB=dev\\nMODO=dev",
    ".env.production": "DB=prod\\nMODO=prod",
    ".env.test": "DB=test",
    ".env.local": "DB=local\\nSECRETO=mio",
    ".env.development.local": "MODO=dev-local",
  };

  test("development: .env.development.local > .env.local > .env.development > .env", () => {
    expect(loadEnv(files, "development", {})).toEqual({
      DB: "local",
      SOLO_BASE: "1",
      MODO: "dev-local",
      SECRETO: "mio",
    });
  });

  test("production no lee los archivos de development", () => {
    expect(loadEnv(files, "production", {})).toEqual({
      DB: "local",
      SOLO_BASE: "1",
      MODO: "prod",
      SECRETO: "mio",
    });
  });

  test("en test no se lee .env.local", () => {
    expect(loadEnv(files, "test", {})).toEqual({ DB: "test", SOLO_BASE: "1", MODO: "base" });
  });

  test("processEnv tiene la máxima prioridad pero no añade variables nuevas", () => {
    const out = loadEnv(files, "production", { DB: "desde-el-proceso", OTRA: "x", MODO: undefined });
    expect(out.DB).toBe("desde-el-proceso");
    expect(out.MODO).toBe("prod");
    expect(out).not.toHaveProperty("OTRA");
  });

  test("los archivos que faltan no son un error", () => {
    expect(loadEnv({}, "development", {})).toEqual({});
    expect(loadEnv({ ".env": "A=1" }, "production", {})).toEqual({ A: "1" });
  });
});
`,
  },
  solution: {
    "/env.ts": `export type Mode = "development" | "production" | "test";

export function parseEnvFile(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const linea of text.split(/\\r?\\n/)) {
    const limpia = linea.trim();
    if (limpia === "" || limpia.startsWith("#")) continue;
    const i = limpia.indexOf("=");
    if (i === -1) continue;
    const clave = limpia.slice(0, i).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(clave)) continue;
    let valor = limpia.slice(i + 1).trim();
    const primero = valor[0];
    if (valor.length >= 2 && (primero === '"' || primero === "'") && valor.endsWith(primero)) {
      valor = valor.slice(1, -1);
    }
    out[clave] = valor;
  }
  return out;
}

export function loadEnv(
  files: Record<string, string>,
  mode: Mode,
  processEnv: Record<string, string | undefined> = {},
): Record<string, string> {
  // De menor a mayor prioridad: cada archivo posterior sobrescribe al anterior.
  const orden = [".env", ".env." + mode];
  if (mode !== "test") orden.push(".env.local");
  orden.push(".env." + mode + ".local");
  const out: Record<string, string> = {};
  for (const nombre of orden) {
    if (nombre in files) Object.assign(out, parseEnvFile(files[nombre]));
  }
  for (const clave of Object.keys(out)) {
    const delProceso = processEnv[clave];
    if (delProceso !== undefined) out[clave] = delProceso;
  }
  return out;
}
`,
  },
  hints: [
    "Ordena los archivos de menor a mayor prioridad y ve sobrescribiendo con Object.assign.",
    "En modo test salta .env.local, pero sí lee .env.test.local.",
    "Al final, recorre las claves del resultado y sustituye por processEnv cuando no sea undefined.",
  ],
};

export const validarEnv: ExerciseDef = {
  id: "tooling-validar-env",
  title: "Validar el entorno al arrancar y separar lo público",
  language: "ts",
  concepts: ["tools.env"],
  instructions:
    "Ticket: la app arrancó en producción sin DATABASE_URL y falló horas después, en la primera petición; además alguien declaró una clave secreta con el prefijo público. Escribe `validateEnv(schema, env)` con un esquema propio (simplificación de lo que hacen librerías como zod o t3-env). El esquema es `{ NOMBRE: { scope, type, required?, default? } }` con `scope: \"server\" | \"client\"` y `type: \"string\" | \"number\" | \"boolean\" | \"url\"`. Devuelve una unión discriminada por `ok`: `{ ok: true, server, client }` o `{ ok: false, errors }`. Reglas, por variable y en el orden del esquema, con UN solo error como máximo por variable: (1) una variable `client` cuyo nombre no empiece por `NEXT_PUBLIC_` da `NOMBRE: debe empezar por NEXT_PUBLIC_ si es de cliente`; una variable `server` que sí empiece por `NEXT_PUBLIC_` da `NOMBRE: una variable de servidor no puede empezar por NEXT_PUBLIC_`. (2) Si falta (undefined o cadena vacía): se usa `default` si existe; si no, con `required` distinto de `false` (por defecto es obligatoria) da `NOMBRE: falta`; si es opcional se omite. (3) Tipos: `number` exige que `Number(valor)` sea finito (da `NOMBRE: debe ser un número`) y se devuelve como número; `boolean` solo admite `\"true\"` o `\"false\"` (da `NOMBRE: debe ser \"true\" o \"false\"`) y se devuelve como booleano; `url` exige que `new URL(valor)` no lance (da `NOMBRE: debe ser una URL válida`) y se devuelve como string. Se reúnen TODOS los errores, no solo el primero. En `ok: true`, `server` contiene las variables de ámbito servidor y `client` solo las de cliente: un secreto nunca puede aparecer en `client`. Además, el código debe compilar con tipos estrictos y la unión debe poder estrecharse con `if (!r.ok)`.",
  starter: {
    "/validar.ts": `export type VarSpec = {
  scope: "server" | "client";
  type: "string" | "number" | "boolean" | "url";
  required?: boolean;
  default?: string;
};
export type Schema = Record<string, VarSpec>;
export type Valor = string | number | boolean;

export type EnvResult = { ok: true; server: Record<string, Valor>; client: Record<string, Valor> };

export function validateEnv(schema: Schema, env: Record<string, string | undefined>): EnvResult {
  return { ok: true, server: {}, client: {} };
}
`,
  },
  tests: {
    "/validar.test.ts": `import { validateEnv, type Schema } from "./validar";

const schema: Schema = {
  DATABASE_URL: { scope: "server", type: "url" },
  AUTH_SECRET: { scope: "server", type: "string" },
  PORT: { scope: "server", type: "number", default: "3000" },
  DEBUG: { scope: "server", type: "boolean", required: false },
  NEXT_PUBLIC_SITE_URL: { scope: "client", type: "url" },
  NEXT_PUBLIC_ANALYTICS: { scope: "client", type: "boolean", default: "false" },
};

const bueno = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  AUTH_SECRET: "secreto",
  NEXT_PUBLIC_SITE_URL: "https://ejemplo.dev",
};

describe("validateEnv", () => {
  test("separa servidor y cliente, convierte tipos y aplica defaults", () => {
    const r = validateEnv(schema, bueno);
    expect(r).toEqual({
      ok: true,
      server: { DATABASE_URL: bueno.DATABASE_URL, AUTH_SECRET: "secreto", PORT: 3000 },
      client: { NEXT_PUBLIC_SITE_URL: "https://ejemplo.dev", NEXT_PUBLIC_ANALYTICS: false },
    });
  });

  test("un secreto nunca llega a client", () => {
    const r = validateEnv(schema, { ...bueno, DEBUG: "true", PORT: "8080" });
    if (!r.ok) throw new Error("debería ser válido");
    expect(Object.keys(r.client).sort()).toEqual(["NEXT_PUBLIC_ANALYTICS", "NEXT_PUBLIC_SITE_URL"]);
    expect(r.server.DEBUG).toBe(true);
    expect(r.server.PORT).toBe(8080);
  });

  test("reúne todos los errores en el orden del esquema", () => {
    const r = validateEnv(schema, { PORT: "abc", DEBUG: "yes", NEXT_PUBLIC_SITE_URL: "no-es-url", NEXT_PUBLIC_ANALYTICS: "1" });
    expect(r).toEqual({
      ok: false,
      errors: [
        "DATABASE_URL: falta",
        "AUTH_SECRET: falta",
        "PORT: debe ser un número",
        'DEBUG: debe ser "true" o "false"',
        "NEXT_PUBLIC_SITE_URL: debe ser una URL válida",
        'NEXT_PUBLIC_ANALYTICS: debe ser "true" o "false"',
      ],
    });
  });

  test("la cadena vacía cuenta como ausente", () => {
    const r = validateEnv(schema, { ...bueno, AUTH_SECRET: "", PORT: "" });
    expect(r).toEqual({ ok: false, errors: ["AUTH_SECRET: falta"] });
  });

  test("el prefijo público se comprueba en ambos sentidos, con un solo error por variable", () => {
    const r = validateEnv(
      {
        STRIPE_KEY: { scope: "client", type: "string" },
        NEXT_PUBLIC_STRIPE_SECRET: { scope: "server", type: "string" },
      },
      {},
    );
    expect(r).toEqual({
      ok: false,
      errors: [
        "STRIPE_KEY: debe empezar por NEXT_PUBLIC_ si es de cliente",
        "NEXT_PUBLIC_STRIPE_SECRET: una variable de servidor no puede empezar por NEXT_PUBLIC_",
      ],
    });
  });

  test("las opcionales ausentes se omiten", () => {
    const r = validateEnv({ OPCIONAL: { scope: "server", type: "string", required: false } }, {});
    expect(r).toEqual({ ok: true, server: {}, client: {} });
  });
});

const IMPORT = JSON.stringify("./validar");

describe("tipos", () => {
  test("la unión se puede estrechar y compila con tipos estrictos", async () => {
    const files = {
      ...studentFiles(),
      "/uso.ts": \`import { validateEnv } from \${IMPORT};
const r = validateEnv({ A: { scope: "server", type: "string" } }, {});
if (!r.ok) {
  const errores: string[] = r.errors;
  void errores;
} else {
  const cliente: Record<string, string | number | boolean> = r.client;
  void cliente;
}
\`,
    };
    await expectNoTypeErrors(files, { dom: true });
  });

  test("sin estrechar, acceder a errors es un error de tipos (TS2339)", async () => {
    const files = {
      ...studentFiles(),
      "/uso-mal.ts": \`import { validateEnv } from \${IMPORT};
const r = validateEnv({}, {});
console.log(r.errors);
\`,
    };
    await expectTypeError(files, 2339);
  });

  test("no usa any explícito", () => {
    expect(studentFiles()["/validar.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/validar.ts": `export type VarSpec = {
  scope: "server" | "client";
  type: "string" | "number" | "boolean" | "url";
  required?: boolean;
  default?: string;
};
export type Schema = Record<string, VarSpec>;
export type Valor = string | number | boolean;

export type EnvResult =
  | { ok: true; server: Record<string, Valor>; client: Record<string, Valor> }
  | { ok: false; errors: string[] };

const PREFIJO = "NEXT_PUBLIC_";

function convertir(nombre: string, tipo: VarSpec["type"], texto: string): { valor: Valor } | { error: string } {
  if (tipo === "number") {
    const n = Number(texto);
    return Number.isFinite(n) ? { valor: n } : { error: nombre + ": debe ser un número" };
  }
  if (tipo === "boolean") {
    if (texto === "true") return { valor: true };
    if (texto === "false") return { valor: false };
    return { error: nombre + ': debe ser "true" o "false"' };
  }
  if (tipo === "url") {
    try {
      new URL(texto);
      return { valor: texto };
    } catch {
      return { error: nombre + ": debe ser una URL válida" };
    }
  }
  return { valor: texto };
}

export function validateEnv(schema: Schema, env: Record<string, string | undefined>): EnvResult {
  const errors: string[] = [];
  const server: Record<string, Valor> = {};
  const client: Record<string, Valor> = {};
  for (const [nombre, spec] of Object.entries(schema)) {
    const publico = nombre.startsWith(PREFIJO);
    if (spec.scope === "client" && !publico) {
      errors.push(nombre + ": debe empezar por NEXT_PUBLIC_ si es de cliente");
      continue;
    }
    if (spec.scope === "server" && publico) {
      errors.push(nombre + ": una variable de servidor no puede empezar por NEXT_PUBLIC_");
      continue;
    }
    const crudo = env[nombre];
    const texto = crudo === undefined || crudo === "" ? spec.default : crudo;
    if (texto === undefined) {
      if (spec.required !== false) errors.push(nombre + ": falta");
      continue;
    }
    const r = convertir(nombre, spec.type, texto);
    if ("error" in r) {
      errors.push(r.error);
      continue;
    }
    (spec.scope === "client" ? client : server)[nombre] = r.valor;
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, server, client };
}
`,
  },
  hints: [
    "Recorre Object.entries(schema) para conservar el orden y acumula los errores en un array.",
    "Comprueba primero el prefijo (y haz continue), luego la ausencia, luego el tipo.",
    "Declara EnvResult como unión: { ok: true; ... } | { ok: false; errors: string[] }.",
  ],
};

export const ejercicios = [aplicarOverrides, duplicadas, cargarEnv, validarEnv] as const;
