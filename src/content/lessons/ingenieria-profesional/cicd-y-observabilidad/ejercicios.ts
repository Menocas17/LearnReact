import type { ExerciseDef } from "@/content/types";

const planDeDespliegue: ExerciseDef = {
  id: "cicd-plan-de-despliegue",
  title: "Qué se despliega y dónde",
  concepts: ["eng.cicd"],
  instructions:
    "Modelo simplificado de una plataforma de previews como la de Vercel más una política de equipo (no ejecuta nada real). Implementa planDeployment({ event, branch, productionBranch, checksPassed, isFirstDeployment = false, prod = false }), que devuelve { target, urls }. event es \"push\", \"pull_request\" o \"cli\". Destino candidato: si es el primer despliegue del proyecto, \"production\"; si no, un push a productionBranch es \"production\", un push a otra rama es \"preview\", un pull_request es siempre \"preview\", y cli es \"production\" solo si prod es true (si no, \"preview\"). Política del equipo: producción exige checksPassed; si el destino es production y checksPassed es false, el destino pasa a \"none\". Las previews no exigen checks, para que se puedan revisar. urls: preview → [\"branch\", \"commit\"] (la URL de la rama y la del commit), production → [\"domain\"], none → [].",
  starter: {
    "/plan.js": `export function planDeployment({ event, branch, productionBranch, checksPassed, isFirstDeployment = false, prod = false }) {
  // Por ahora no se despliega nada
  return { target: "none", urls: [] };
}
`,
  },
  tests: {
    "/plan.test.js": `import { planDeployment } from "./plan";

const base = { productionBranch: "main", checksPassed: true };

describe("planDeployment", () => {
  test("un push a la rama de producción con checks verdes va a producción", () => {
    expect(planDeployment({ ...base, event: "push", branch: "main" })).toEqual({ target: "production", urls: ["domain"] });
  });

  test("un push a la rama de producción con checks en rojo no despliega", () => {
    expect(planDeployment({ ...base, event: "push", branch: "main", checksPassed: false })).toEqual({ target: "none", urls: [] });
  });

  test("un push a otra rama crea una preview con dos URLs", () => {
    expect(planDeployment({ ...base, event: "push", branch: "feature/cupones" })).toEqual({
      target: "preview",
      urls: ["branch", "commit"],
    });
  });

  test("una preview no exige checks", () => {
    expect(planDeployment({ ...base, event: "push", branch: "feature/x", checksPassed: false }).target).toBe("preview");
    expect(planDeployment({ ...base, event: "pull_request", branch: "feature/x", checksPassed: false }).target).toBe("preview");
  });

  test("un pull_request es siempre preview, también si su rama se llama como la de producción", () => {
    expect(planDeployment({ ...base, event: "pull_request", branch: "main" }).target).toBe("preview");
  });

  test("la rama de producción es configurable", () => {
    expect(planDeployment({ event: "push", branch: "release", productionBranch: "release", checksPassed: true }).target).toBe("production");
    expect(planDeployment({ event: "push", branch: "main", productionBranch: "release", checksPassed: true }).target).toBe("preview");
  });

  test("desde la CLI solo va a producción con prod", () => {
    expect(planDeployment({ ...base, event: "cli", branch: "x" }).target).toBe("preview");
    expect(planDeployment({ ...base, event: "cli", branch: "x", prod: true }).target).toBe("production");
    expect(planDeployment({ ...base, event: "cli", branch: "x", prod: true, checksPassed: false }).target).toBe("none");
  });

  test("el primer despliegue del proyecto es de producción aunque venga de otra rama", () => {
    expect(planDeployment({ ...base, event: "push", branch: "feature/x", isFirstDeployment: true })).toEqual({
      target: "production",
      urls: ["domain"],
    });
    expect(planDeployment({ ...base, event: "pull_request", branch: "feature/x", isFirstDeployment: true, checksPassed: false }).target).toBe("none");
  });
});
`,
  },
  solution: {
    "/plan.js": `export function planDeployment({ event, branch, productionBranch, checksPassed, isFirstDeployment = false, prod = false }) {
  let target;
  if (isFirstDeployment) target = "production";
  else if (event === "push") target = branch === productionBranch ? "production" : "preview";
  else if (event === "pull_request") target = "preview";
  else target = prod ? "production" : "preview";

  if (target === "production" && !checksPassed) target = "none";

  const urls = target === "preview" ? ["branch", "commit"] : target === "production" ? ["domain"] : [];
  return { target, urls };
}
`,
  },
  hints: [
    "Calcula primero el destino candidato y aplica la política de checks después.",
    "El primer despliegue se decide antes de mirar el evento.",
  ],
};

const flujoTipado: ExerciseDef = {
  id: "cicd-flujo-tipado",
  title: "Un pipeline que no admite errores de dependencia",
  language: "ts",
  concepts: ["eng.cicd"],
  instructions:
    "En un workflow, `needs` apunta a otros jobs; un error tipográfico solo se descubre cuando GitHub rechaza el archivo. Aquí lo vas a descubrir al compilar. Escribe el tipo Jobs<J> de /flujo.ts para que defineJobs acepte `needs` solo con nombres de OTROS jobs del mismo objeto (en cualquier orden) y falle con TS2322 si hay un nombre que no existe o un job que se necesita a sí mismo. No uses any ni string en Jobs: debe derivarse de las claves de J.",
  starter: {
    "/flujo.ts": `// TODO: ahora cualquier cosa vale en needs
export type Jobs<J> = {};

export function defineJobs<const J extends Record<string, { needs?: readonly string[] }>>(jobs: J & Jobs<J>): J {
  return jobs;
}
`,
  },
  tests: {
    "/flujo.test.ts": `const flujo = () => studentFiles()["/flujo.ts"];
const con = (uso: string) => ({ "/flujo.ts": flujo(), "/uso.ts": 'import { defineJobs } from "./flujo";\\n' + uso });

test("el código del alumno compila", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("needs con jobs existentes compila, también si el job aparece después", async () => {
  await expectNoTypeErrors(
    con('export const f = defineJobs({ deploy: { needs: ["build", "lint"] }, build: { needs: ["lint"] }, lint: {} });'),
  );
});

test("un nombre que no existe da TS2322", async () => {
  await expectTypeError(con('defineJobs({ lint: {}, build: { needs: ["lnit"] } });'), 2322);
});

test("un job que se necesita a sí mismo da TS2322", async () => {
  await expectTypeError(con('defineJobs({ lint: {}, build: { needs: ["build"] } });'), 2322);
});

test("sigue devolviendo el mismo objeto con sus claves literales", async () => {
  await expectNoTypeErrors(
    con('const f = defineJobs({ lint: {}, build: { needs: ["lint"] } });\\nexport const n: "lint" | "build" = (Object.keys(f) as Array<keyof typeof f>)[0];'),
  );
  const { defineJobs } = await import("./flujo");
  const obj = { lint: {}, build: { needs: ["lint"] } } as const;
  expect(defineJobs(obj)).toBe(obj);
});

test("no se resuelve con any ni con string", () => {
  expect(flujo()).not.toMatch(/\\bany\\b/);
  expect(flujo()).not.toMatch(/Jobs<J>\\s*=\\s*Record<string/);
});
`,
  },
  solution: {
    "/flujo.ts": `export type Jobs<J> = {
  [K in keyof J]: { needs?: readonly Exclude<keyof J, K>[] };
};

export function defineJobs<const J extends Record<string, { needs?: readonly string[] }>>(jobs: J & Jobs<J>): J {
  return jobs;
}
`,
  },
  hints: [
    "Un tipo mapeado sobre las claves de J: cada job puede tener needs con las claves de J menos la suya.",
    "Exclude<keyof J, K> quita del conjunto de claves la del propio job.",
  ],
};

const loggerEstructurado: ExerciseDef = {
  id: "obs-logger-estructurado",
  title: "Un logger de líneas JSON sin secretos",
  language: "ts",
  concepts: ["eng.observabilidad"],
  instructions:
    "Implementa createLogger({ write, now, level = \"info\", base = {} }) en /logger.ts. Devuelve { debug, info, warn, error, child }. Cada método recibe (msg: string, fields?: Record<string, unknown>) y, si su nivel es igual o superior al mínimo (debug < info < warn < error), llama a write con UNA línea de texto: JSON.stringify de { ...base, ...fields, time: now(), level, msg } (time, level y msg no se pueden sobrescribir). Antes de serializar: (1) toda clave cuyo nombre contenga password, token, secret, authorization o cookie (sin distinguir mayúsculas) vale \"[REDACTED]\" a cualquier profundidad, también dentro de arrays de objetos; (2) un Error se convierte en { name, message } (sin stack); (3) una referencia circular se sustituye por \"[Circular]\" (pero un mismo objeto usado dos veces sin ciclo se escribe normalmente). child(extra) devuelve un logger con el mismo write, now y nivel y con base = { ...base, ...extra }. No modifiques los objetos que recibes.",
  starter: {
    "/logger.ts": `export type Level = "debug" | "info" | "warn" | "error";

export type LoggerOptions = {
  write: (line: string) => void;
  now: () => string;
  level?: Level;
  base?: Record<string, unknown>;
};

export type Logger = {
  debug(msg: string, fields?: Record<string, unknown>): void;
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
  child(extra: Record<string, unknown>): Logger;
};

export function createLogger(options: LoggerOptions): Logger {
  // Por ahora escribe el mensaje tal cual
  const log = (msg: string) => options.write(msg);
  return { debug: log, info: log, warn: log, error: log, child: () => createLogger(options) };
}
`,
  },
  tests: {
    "/logger.test.ts": `import { createLogger } from "./logger";

function setup(extra: Record<string, unknown> = {}) {
  const lines: string[] = [];
  const logger = createLogger({ write: (l) => lines.push(l), now: () => "2026-01-01T00:00:00.000Z", ...extra });
  return { lines, logger, parsed: () => lines.map((l) => JSON.parse(l)) };
}

describe("createLogger", () => {
  test("escribe una línea JSON por llamada con time, level y msg", () => {
    const { logger, lines, parsed } = setup();
    logger.info("pedido creado", { orderId: 7 });
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("\\n");
    expect(parsed()[0]).toEqual({ time: "2026-01-01T00:00:00.000Z", level: "info", msg: "pedido creado", orderId: 7 });
  });

  test("el nivel mínimo filtra los mensajes inferiores", () => {
    const { logger, parsed } = setup();
    logger.debug("no");
    logger.info("sí");
    logger.warn("sí");
    logger.error("sí");
    expect(parsed().map((l) => l.level)).toEqual(["info", "warn", "error"]);
    const estricto = setup({ level: "warn" });
    estricto.logger.info("no");
    estricto.logger.error("sí");
    expect(estricto.parsed().map((l) => l.level)).toEqual(["error"]);
    const todo = setup({ level: "debug" });
    todo.logger.debug("sí");
    expect(todo.lines).toHaveLength(1);
  });

  test("redacta secretos a cualquier profundidad, sin distinguir mayúsculas", () => {
    const { logger, parsed } = setup();
    logger.info("login", {
      user: "ana",
      password: "hunter2",
      headers: { Authorization: "Bearer abc", "x-id": "1" },
      sessions: [{ refreshToken: "r1", ok: true }],
      API_SECRET_KEY: "k",
    });
    const line = parsed()[0];
    expect(line.user).toBe("ana");
    expect(line.password).toBe("[REDACTED]");
    expect(line.headers).toEqual({ Authorization: "[REDACTED]", "x-id": "1" });
    expect(line.sessions).toEqual([{ refreshToken: "[REDACTED]", ok: true }]);
    expect(line.API_SECRET_KEY).toBe("[REDACTED]");
  });

  test("no deja el valor secreto en ninguna parte de la línea", () => {
    const { logger, lines } = setup();
    logger.info("x", { cookie: "sesion=abc123", nested: { token: "t0k3n" } });
    expect(lines[0]).not.toContain("abc123");
    expect(lines[0]).not.toContain("t0k3n");
  });

  test("serializa los Error como name y message", () => {
    const { logger, parsed } = setup();
    logger.error("fallo", { err: new TypeError("boom") });
    expect(parsed()[0].err).toEqual({ name: "TypeError", message: "boom" });
  });

  test("las referencias circulares no rompen el log", () => {
    const { logger, parsed } = setup();
    const a: Record<string, unknown> = { id: 1 };
    a.self = a;
    logger.info("ciclo", { a });
    expect(parsed()[0].a).toEqual({ id: 1, self: "[Circular]" });
  });

  test("un mismo objeto usado dos veces no es circular", () => {
    const { logger, parsed } = setup();
    const compartido = { n: 1 };
    logger.info("dos", { a: compartido, b: compartido });
    expect(parsed()[0].a).toEqual({ n: 1 });
    expect(parsed()[0].b).toEqual({ n: 1 });
  });

  test("child añade contexto y conserva el resto de la configuración", () => {
    const { logger, parsed } = setup({ level: "warn", base: { service: "web" } });
    const req = logger.child({ requestId: "r-1" });
    req.info("no");
    req.warn("sí", { path: "/boom" });
    logger.warn("raíz");
    expect(parsed()).toEqual([
      { service: "web", requestId: "r-1", path: "/boom", time: "2026-01-01T00:00:00.000Z", level: "warn", msg: "sí" },
      { service: "web", time: "2026-01-01T00:00:00.000Z", level: "warn", msg: "raíz" },
    ]);
  });

  test("time, level y msg no se pueden sobrescribir desde los campos", () => {
    const { logger, parsed } = setup();
    logger.info("real", { level: "error", msg: "falso", time: "ayer" });
    expect(parsed()[0]).toMatchObject({ level: "info", msg: "real", time: "2026-01-01T00:00:00.000Z" });
  });

  test("no modifica los objetos recibidos", () => {
    const { logger } = setup();
    const campos = { password: "p", inner: { token: "t" } };
    logger.info("x", campos);
    expect(campos).toEqual({ password: "p", inner: { token: "t" } });
  });
});
`,
  },
  solution: {
    "/logger.ts": `export type Level = "debug" | "info" | "warn" | "error";

export type LoggerOptions = {
  write: (line: string) => void;
  now: () => string;
  level?: Level;
  base?: Record<string, unknown>;
};

export type Logger = {
  debug(msg: string, fields?: Record<string, unknown>): void;
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
  child(extra: Record<string, unknown>): Logger;
};

const ORDER: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const SECRET = /password|token|secret|authorization|cookie/i;

function limpiar(valor: unknown, ancestros: unknown[]): unknown {
  if (valor instanceof Error) return { name: valor.name, message: valor.message };
  if (typeof valor !== "object" || valor === null) return valor;
  if (ancestros.includes(valor)) return "[Circular]";
  const siguiente = [...ancestros, valor];
  if (Array.isArray(valor)) return valor.map((v) => limpiar(v, siguiente));
  const salida: Record<string, unknown> = {};
  for (const [clave, v] of Object.entries(valor)) {
    salida[clave] = SECRET.test(clave) ? "[REDACTED]" : limpiar(v, siguiente);
  }
  return salida;
}

export function createLogger(options: LoggerOptions): Logger {
  const { write, now, level = "info", base = {} } = options;

  function emitir(nivel: Level, msg: string, fields: Record<string, unknown> = {}) {
    if (ORDER[nivel] < ORDER[level]) return;
    const datos = limpiar({ ...base, ...fields }, []) as Record<string, unknown>;
    write(JSON.stringify({ ...datos, time: now(), level: nivel, msg }));
  }

  return {
    debug: (msg, fields) => emitir("debug", msg, fields),
    info: (msg, fields) => emitir("info", msg, fields),
    warn: (msg, fields) => emitir("warn", msg, fields),
    error: (msg, fields) => emitir("error", msg, fields),
    child: (extra) => createLogger({ write, now, level, base: { ...base, ...extra } }),
  };
}
`,
  },
  hints: [
    "Escribe una función recursiva que limpie el valor y reciba la lista de ancestros para detectar ciclos reales.",
    "Primero mezcla base y fields; time, level y msg se añaden al final para que ganen.",
  ],
};

const decodificadorDeMapas: ExerciseDef = {
  id: "obs-decodificador-de-source-maps",
  title: "De la línea minificada a tu archivo",
  concepts: ["eng.observabilidad"],
  instructions:
    "Un source map (versión 3) guarda en `mappings` cadenas de segmentos en VLQ base64; líneas generadas separadas por \";\" y segmentos por \",\". Implementa en /sourcemap.js: (1) decodeVlq(texto): decodifica una cadena VLQ base64 (alfabeto A-Z a-z 0-9 + /; cada dígito aporta 5 bits, el bit 32 indica continuación; en el valor final, el bit menos significativo es el signo y el resto la magnitud, por ejemplo \"A\" → [0], \"C\" → [1], \"D\" → [-1], \"gB\" → [16]) y devuelve el array de enteros; lanza Error(\"VLQ inválido\") si hay un carácter fuera del alfabeto o el texto termina en medio de un valor. (2) decodeMappings(mappings): un array por línea generada con sus segmentos como arrays de ABSOLUTOS: [colGenerada], [colGenerada, fuente, líneaOriginal, columnaOriginal] o [colGenerada, fuente, líneaOriginal, columnaOriginal, nombre]; todo en base 0 como en la especificación. La columna generada se reinicia en cada línea; fuente, línea original, columna original y nombre se acumulan a lo largo de todo el mapa. Una línea vacía es []. (3) originalPositionFor(map, line, column) con line en base 1 y column en base 0 (como en las trazas de pila de V8, salvo que allí la columna es de base 1): busca en la línea generada el segmento con mayor columna generada <= column; devuelve { source, line, column, name }, con line en base 1, column en base 0, source = map.sources[fuente] y name = map.names[nombre] o null. Si no hay línea, ni segmento anterior, o el segmento no tiene fuente (solo 1 campo), devuelve { source: null, line: null, column: null, name: null }.",
  starter: {
    "/sourcemap.js": `export function decodeVlq(texto) {
  return [];
}

export function decodeMappings(mappings) {
  return [];
}

export function originalPositionFor(map, line, column) {
  return { source: null, line: null, column: null, name: null };
}
`,
  },
  tests: {
    "/sourcemap.test.js": `import { decodeVlq, decodeMappings, originalPositionFor } from "./sourcemap";

const NADA = { source: null, line: null, column: null, name: null };

// Mapa generado con la librería source-map; las posiciones esperadas son las de su SourceMapConsumer.
const mapa = {
  version: 3,
  sources: ["src/app.ts", "src/main.ts"],
  names: ["pay", "total"],
  mappings: "AAAO,SAASA,OACd,GAAIC,IAAW,MAAM,sBACrB,OAAOA;ACOL,YAAYD",
  file: "app.min.js",
};

describe("decodeVlq", () => {
  test("valores de un dígito: positivos y negativos", () => {
    expect(decodeVlq("A")).toEqual([0]);
    expect(decodeVlq("C")).toEqual([1]);
    expect(decodeVlq("D")).toEqual([-1]);
    expect(decodeVlq("f")).toEqual([-15]);
  });

  test("valores con continuación", () => {
    expect(decodeVlq("gB")).toEqual([16]);
    expect(decodeVlq("hB")).toEqual([-16]);
    expect(decodeVlq("2H")).toEqual([123]);
  });

  test("varios valores seguidos", () => {
    expect(decodeVlq("SAASA")).toEqual([9, 0, 0, 9, 0]);
    expect(decodeVlq("")).toEqual([]);
  });

  test("lanza con caracteres fuera del alfabeto o valores incompletos", () => {
    expect(() => decodeVlq("A!")).toThrow("VLQ inválido");
    expect(() => decodeVlq("g")).toThrow("VLQ inválido");
  });
});

describe("decodeMappings", () => {
  test("acumula fuente, línea, columna y nombre; la columna generada se reinicia por línea", () => {
    expect(decodeMappings(mapa.mappings)).toEqual([
      [[0, 0, 0, 7], [9, 0, 0, 16, 0], [16, 0, 1, 2], [19, 0, 1, 6, 1], [23, 0, 1, 17], [29, 0, 1, 23], [51, 0, 2, 2], [58, 0, 2, 9, 1]],
      [[0, 1, 9, 4], [12, 1, 9, 16, 0]],
    ]);
  });

  test("segmentos de 1 campo y líneas vacías", () => {
    expect(decodeMappings("E,IAAA;;AACA")).toEqual([[[2], [6, 0, 0, 0]], [], [[0, 0, 1, 0]]]);
    expect(decodeMappings("")).toEqual([]);
  });
});

describe("originalPositionFor", () => {
  test("coincide con el consumidor de la librería source-map", () => {
    const esperado = [
      [1, 0, "src/app.ts", 1, 7, null],
      [1, 9, "src/app.ts", 1, 16, "pay"],
      [1, 10, "src/app.ts", 1, 16, "pay"],
      [1, 14, "src/app.ts", 1, 16, "pay"],
      [1, 16, "src/app.ts", 2, 2, null],
      [1, 21, "src/app.ts", 2, 6, "total"],
      [1, 40, "src/app.ts", 2, 23, null],
      [1, 59, "src/app.ts", 3, 9, "total"],
      [2, 0, "src/main.ts", 10, 4, null],
      [2, 5, "src/main.ts", 10, 4, null],
      [2, 12, "src/main.ts", 10, 16, "pay"],
      [2, 30, "src/main.ts", 10, 16, "pay"],
    ];
    for (const [l, c, source, line, column, name] of esperado) {
      expect(originalPositionFor(mapa, l, c)).toEqual({ source, line, column, name });
    }
  });

  test("una línea generada que no existe no tiene posición", () => {
    expect(originalPositionFor(mapa, 3, 0)).toEqual(NADA);
    expect(originalPositionFor(mapa, 0, 0)).toEqual(NADA);
  });

  test("una columna anterior al primer segmento no tiene posición", () => {
    const m = { version: 3, sources: ["a.ts"], names: [], mappings: "IAAA" };
    expect(originalPositionFor(m, 1, 2)).toEqual(NADA);
    expect(originalPositionFor(m, 1, 4)).toEqual({ source: "a.ts", line: 1, column: 0, name: null });
    expect(originalPositionFor(m, 1, 100)).toEqual({ source: "a.ts", line: 1, column: 0, name: null });
  });

  test("un segmento sin fuente (1 campo) tapa al anterior y no tiene posición", () => {
    const m = { version: 3, sources: ["a.ts"], names: [], mappings: "E,IAAA;;AACA" };
    expect(originalPositionFor(m, 1, 3)).toEqual(NADA);
    expect(originalPositionFor(m, 1, 6)).toEqual({ source: "a.ts", line: 1, column: 0, name: null });
    expect(originalPositionFor(m, 2, 5)).toEqual(NADA);
    expect(originalPositionFor(m, 3, 5)).toEqual({ source: "a.ts", line: 2, column: 0, name: null });
  });
});
`,
  },
  solution: {
    "/sourcemap.js": `const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const NADA = { source: null, line: null, column: null, name: null };

export function decodeVlq(texto) {
  const valores = [];
  let acumulado = 0;
  let desplazamiento = 0;
  for (const caracter of texto) {
    const digito = ALFABETO.indexOf(caracter);
    if (digito === -1) throw new Error("VLQ inválido");
    acumulado += (digito & 31) << desplazamiento;
    if (digito & 32) {
      desplazamiento += 5;
    } else {
      valores.push(acumulado & 1 ? -(acumulado >> 1) : acumulado >> 1);
      acumulado = 0;
      desplazamiento = 0;
    }
  }
  if (desplazamiento !== 0) throw new Error("VLQ inválido");
  return valores;
}

export function decodeMappings(mappings) {
  if (mappings === "") return [];
  let fuente = 0;
  let linea = 0;
  let columna = 0;
  let nombre = 0;
  return mappings.split(";").map((texto) => {
    let colGenerada = 0;
    if (texto === "") return [];
    return texto.split(",").map((trozo) => {
      const v = decodeVlq(trozo);
      colGenerada += v[0];
      if (v.length === 1) return [colGenerada];
      fuente += v[1];
      linea += v[2];
      columna += v[3];
      if (v.length === 4) return [colGenerada, fuente, linea, columna];
      nombre += v[4];
      return [colGenerada, fuente, linea, columna, nombre];
    });
  });
}

export function originalPositionFor(map, line, column) {
  const segmentos = decodeMappings(map.mappings)[line - 1];
  if (!segmentos) return { ...NADA };
  let elegido = null;
  for (const s of segmentos) {
    if (s[0] <= column) elegido = s;
    else break;
  }
  if (!elegido || elegido.length === 1) return { ...NADA };
  return {
    source: map.sources[elegido[1]],
    line: elegido[2] + 1,
    column: elegido[3],
    name: elegido.length === 5 ? map.names[elegido[4]] : null,
  };
}
`,
  },
  hints: [
    "Para cada dígito base64: los 5 bits bajos son datos y el bit 32 dice si sigue otro dígito; el siguiente dígito aporta bits más altos (desplazados 5 más).",
    "Los campos de un segmento son deltas respecto al segmento anterior; solo la columna generada se reinicia con cada \";\".",
    "En originalPositionFor, recorre los segmentos de la línea y quédate con el último cuya columna generada sea <= column.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [planDeDespliegue, flujoTipado, loggerEstructurado, decodificadorDeMapas];
