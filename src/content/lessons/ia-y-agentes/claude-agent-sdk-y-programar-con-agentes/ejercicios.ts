import type { ExerciseDef } from "@/content/types";

/** E1 (ai.agent-sdk): el orden en que se evalúa un permiso. */
const permisos: ExerciseDef = {
  id: "sdk-orden-de-permisos",
  title: "El orden de los permisos del Agent SDK",
  language: "ts",
  concepts: ["ai.agent-sdk"],
  instructions:
    "Simplificación: modela el orden de evaluación que documenta el Agent SDK, no el SDK real. En /permisos.ts implementa evaluarPermiso(llamada, config) → { permitida: boolean, paso }. `llamada` es { tool: string; arg?: string }. Se asume que toda llamada necesita aprobación (no se modelan las lecturas que no la necesitan). Una regla (en denyRules, askRules o allowRules) coincide si es el nombre de la herramienta a secas (`Bash` coincide con cualquier llamada a Bash) o tiene la forma `Tool(prefijo*)` y la llamada es de esa herramienta con un `arg` que empieza por el prefijo (`Bash(rm *)` coincide con `rm -rf build`). Pasos, en este orden. (1) Hooks: cada hook devuelve 'allow', 'deny' o undefined; si alguno devuelve 'deny' → denegada, paso 'hook'. Un 'allow' NO se salta los pasos 2 y 3: solo se recuerda. (2) Una regla deny que coincida → denegada, paso 'deny', aunque el modo sea bypassPermissions o un hook haya dicho allow. (3) Una regla ask que coincida → se pregunta a canUseTool, paso 'canUseTool', incluso en bypassPermissions; pero en 'dontAsk' nunca se pregunta: denegada, paso 'dontAsk'. (4) Modo: 'bypassPermissions' → permitida, paso 'modo'; 'acceptEdits' → permitida, paso 'modo', si la herramienta es Edit, Write o NotebookEdit. (5) Si algún hook dijo 'allow', o una regla allow coincide → permitida, paso 'hook' o 'allow' respectivamente (si se cumplen las dos, 'hook'). (6) Si nada lo resolvió: en modo 'dontAsk' → denegada, paso 'dontAsk' y NO se llama a canUseTool; en otro modo se pregunta a canUseTool (paso 'canUseTool'); si no hay canUseTool, denegada con paso 'canUseTool'. canUseTool(llamada) devuelve true o false y solo se invoca cuando el paso lo indica.",
  starter: {
    "/permisos.ts": `export type Llamada = { tool: string; arg?: string };
export type Modo = "default" | "acceptEdits" | "dontAsk" | "bypassPermissions";
export type Paso = "hook" | "deny" | "modo" | "allow" | "dontAsk" | "canUseTool";
export type Config = {
  modo: Modo;
  hooks?: Array<(llamada: Llamada) => "allow" | "deny" | undefined>;
  denyRules?: string[];
  askRules?: string[];
  allowRules?: string[];
  canUseTool?: (llamada: Llamada) => boolean;
};

export function evaluarPermiso(llamada: Llamada, config: Config): { permitida: boolean; paso: Paso } {
  // Por ahora todo se aprueba por una regla allow
  return { permitida: true, paso: "allow" };
}
`,
  },
  tests: {
    "/permisos.test.ts": `import { evaluarPermiso, type Config } from "./permisos";

const base: Config = { modo: "default" };
const bash = (arg: string) => ({ tool: "Bash", arg });

describe("reglas allow y deny", () => {
  test("una regla allow a secas aprueba cualquier llamada a esa herramienta", () => {
    expect(evaluarPermiso({ tool: "Read", arg: "a.ts" }, { ...base, allowRules: ["Read"] })).toEqual({ permitida: true, paso: "allow" });
  });
  test("una regla con alcance solo coincide con el prefijo", () => {
    const cfg: Config = { ...base, allowRules: ["Bash(npm test *)"], canUseTool: () => false };
    expect(evaluarPermiso(bash("npm test src/a.test.ts"), cfg)).toEqual({ permitida: true, paso: "allow" });
    expect(evaluarPermiso(bash("npm publish"), cfg)).toEqual({ permitida: false, paso: "canUseTool" });
    expect(evaluarPermiso({ tool: "Read", arg: "npm test x" }, cfg).permitida).toBe(false);
  });
  test("una regla deny gana a una regla allow", () => {
    const cfg: Config = { ...base, allowRules: ["Bash"], denyRules: ["Bash(rm *)"], canUseTool: () => true };
    expect(evaluarPermiso(bash("rm -rf build"), cfg)).toEqual({ permitida: false, paso: "deny" });
    expect(evaluarPermiso(bash("ls"), cfg)).toEqual({ permitida: true, paso: "allow" });
  });
});

describe("hooks", () => {
  test("un hook que deniega gana a todo, también al modo bypassPermissions", () => {
    const cfg: Config = { modo: "bypassPermissions", allowRules: ["Write"], hooks: [() => "allow", () => "deny"] };
    expect(evaluarPermiso({ tool: "Write", arg: ".env" }, cfg)).toEqual({ permitida: false, paso: "hook" });
  });
  test("un hook que aprueba NO se salta las reglas deny", () => {
    const cfg: Config = { modo: "default", denyRules: ["Bash(rm *)"], hooks: [() => "allow"] };
    expect(evaluarPermiso(bash("rm -rf build"), cfg)).toEqual({ permitida: false, paso: "deny" });
  });
  test("un hook que aprueba tampoco se salta las reglas ask", () => {
    let preguntas = 0;
    const cfg: Config = { modo: "default", askRules: ["Bash(git push *)"], hooks: [() => "allow"], canUseTool: () => (preguntas++, false) };
    expect(evaluarPermiso(bash("git push origin main"), cfg)).toEqual({ permitida: false, paso: "canUseTool" });
    expect(preguntas).toBe(1);
  });
  test("un hook que aprueba basta si nada lo impide", () => {
    expect(evaluarPermiso({ tool: "Read" }, { modo: "default", hooks: [() => undefined, () => "allow"] })).toEqual({ permitida: true, paso: "hook" });
  });
  test("los hooks que no opinan no cambian nada", () => {
    expect(evaluarPermiso({ tool: "Read" }, { modo: "dontAsk", hooks: [() => undefined] })).toEqual({ permitida: false, paso: "dontAsk" });
  });
});

describe("modos", () => {
  test("bypassPermissions aprueba incluso lo que no está en allowedTools", () => {
    expect(evaluarPermiso({ tool: "Bash", arg: "make" }, { modo: "bypassPermissions", allowRules: ["Read"] })).toEqual({ permitida: true, paso: "modo" });
  });
  test("bypassPermissions no se salta las reglas ask: pregunta a canUseTool", () => {
    let preguntas = 0;
    const cfg: Config = { modo: "bypassPermissions", askRules: ["Write"], canUseTool: () => (preguntas++, true) };
    expect(evaluarPermiso({ tool: "Write", arg: "x" }, cfg)).toEqual({ permitida: true, paso: "canUseTool" });
    expect(preguntas).toBe(1);
  });
  test("en dontAsk, una regla ask se deniega sin llamar a canUseTool", () => {
    let preguntas = 0;
    const cfg: Config = { modo: "dontAsk", askRules: ["Bash"], canUseTool: () => (preguntas++, true) };
    expect(evaluarPermiso({ tool: "Bash", arg: "ls" }, cfg)).toEqual({ permitida: false, paso: "dontAsk" });
    expect(preguntas).toBe(0);
  });

  test("acceptEdits aprueba ediciones de archivos pero no Bash", () => {
    const cfg: Config = { modo: "acceptEdits", canUseTool: () => false };
    expect(evaluarPermiso({ tool: "Edit", arg: "a.ts" }, cfg)).toEqual({ permitida: true, paso: "modo" });
    expect(evaluarPermiso({ tool: "NotebookEdit" }, cfg)).toEqual({ permitida: true, paso: "modo" });
    expect(evaluarPermiso(bash("npm install"), cfg)).toEqual({ permitida: false, paso: "canUseTool" });
  });
  test("dontAsk convierte el aviso en una negación y no llama a canUseTool", () => {
    let preguntas = 0;
    const cfg: Config = { modo: "dontAsk", allowRules: ["Read"], canUseTool: () => (preguntas++, true) };
    expect(evaluarPermiso({ tool: "Read" }, cfg)).toEqual({ permitida: true, paso: "allow" });
    expect(evaluarPermiso(bash("ls"), cfg)).toEqual({ permitida: false, paso: "dontAsk" });
    expect(preguntas).toBe(0);
  });
});

describe("canUseTool", () => {
  test("solo se consulta cuando ningún paso anterior resolvió la llamada", () => {
    let preguntas = 0;
    const cfg: Config = { modo: "default", allowRules: ["Read"], denyRules: ["Bash(rm *)"], canUseTool: () => (preguntas++, true) };
    evaluarPermiso({ tool: "Read" }, cfg);
    evaluarPermiso(bash("rm x"), cfg);
    expect(preguntas).toBe(0);
    expect(evaluarPermiso({ tool: "Write", arg: "x" }, cfg)).toEqual({ permitida: true, paso: "canUseTool" });
    expect(preguntas).toBe(1);
  });
  test("sin callback, lo que necesita aprobación se deniega", () => {
    expect(evaluarPermiso({ tool: "Write", arg: "x" }, { modo: "default" })).toEqual({ permitida: false, paso: "canUseTool" });
  });
});
`,
  },
  solution: {
    "/permisos.ts": `export type Llamada = { tool: string; arg?: string };
export type Modo = "default" | "acceptEdits" | "dontAsk" | "bypassPermissions";
export type Paso = "hook" | "deny" | "modo" | "allow" | "dontAsk" | "canUseTool";
export type Config = {
  modo: Modo;
  hooks?: Array<(llamada: Llamada) => "allow" | "deny" | undefined>;
  denyRules?: string[];
  askRules?: string[];
  allowRules?: string[];
  canUseTool?: (llamada: Llamada) => boolean;
};

const EDICIONES = ["Edit", "Write", "NotebookEdit"];

function coincide(regla: string, llamada: Llamada): boolean {
  if (regla === llamada.tool) return true;
  const m = /^(\\w+)\\((.*)\\*\\)$/.exec(regla);
  return m !== null && m[1] === llamada.tool && (llamada.arg ?? "").startsWith(m[2]);
}

export function evaluarPermiso(llamada: Llamada, config: Config): { permitida: boolean; paso: Paso } {
  const decisiones = (config.hooks ?? []).map((h) => h(llamada));
  if (decisiones.includes("deny")) return { permitida: false, paso: "hook" };
  if ((config.denyRules ?? []).some((r) => coincide(r, llamada))) return { permitida: false, paso: "deny" };
  const preguntar = (): { permitida: boolean; paso: Paso } => ({
    permitida: config.canUseTool ? config.canUseTool(llamada) : false,
    paso: "canUseTool",
  });
  if ((config.askRules ?? []).some((r) => coincide(r, llamada))) {
    return config.modo === "dontAsk" ? { permitida: false, paso: "dontAsk" } : preguntar();
  }
  if (config.modo === "bypassPermissions") return { permitida: true, paso: "modo" };
  if (config.modo === "acceptEdits" && EDICIONES.includes(llamada.tool)) return { permitida: true, paso: "modo" };
  if (decisiones.includes("allow")) return { permitida: true, paso: "hook" };
  if ((config.allowRules ?? []).some((r) => coincide(r, llamada))) return { permitida: true, paso: "allow" };
  if (config.modo === "dontAsk") return { permitida: false, paso: "dontAsk" };
  return preguntar();
}
`,
  },
  hints: [
    "Haz un return en cuanto un paso decida. El orden es: hooks (solo deny), reglas deny, reglas ask, modo, hook allow o reglas allow, y por último dontAsk o canUseTool.",
    "Un hook 'allow' no corta el flujo: guárdalo y úsalo en el paso 5, después de deny, ask y modo.",
  ],
};

/** E2 (ai.agent-sdk): el bucle del agente con límites de turnos y de presupuesto. */
const bucle: ExerciseDef = {
  id: "sdk-bucle-y-limites",
  title: "El bucle del agente con maxTurns y maxBudgetUsd",
  language: "ts",
  concepts: ["ai.agent-sdk"],
  instructions:
    "Simplificación: el modelo es una función que tú pasas (ningún modelo real), y el bucle copia el que describe la documentación del Agent SDK. En /agente.ts implementa ejecutarAgente(modelo, herramientas, prompt, { maxTurns, maxBudgetUsd }). `modelo(historial)` devuelve { texto?, llamadas?, costoUsd }; cada llamada es { id, nombre, args }. El historial es una lista de entradas { tipo: 'usuario', texto }, { tipo: 'asistente', texto?, llamadas? } y { tipo: 'resultado', id, contenido, isError }. Bucle: (1) el historial empieza con la entrada del usuario. (2) Si ya se han hecho `maxTurns` turnos (un turno = una respuesta del modelo) y hace falta otro, termina con subtype 'error_max_turns'. (3) Llama al modelo, cuenta el turno, suma costoUsd y añade su respuesta al historial. (4) Si maxBudgetUsd está definido y el gasto total es >= maxBudgetUsd, termina con 'error_max_budget_usd' (la respuesta que llega al tope cuenta, pero no se ejecutan sus llamadas). (5) Si la respuesta no tiene llamadas, termina con 'success' y result = su texto (o '' si no hay). (6) Si tiene llamadas, ejecuta cada una en orden: si la herramienta no existe (solo cuentan las propiedades propias de `herramientas`: 'constructor' no es una herramienta) o lanza un Error, añade un resultado con isError true y el mensaje (el bucle NO termina: el modelo lo verá); si no, añade su resultado con isError false; después vuelve al paso 2. Devuelve { subtype, num_turns, total_cost_usd } y, solo en 'success', también result. Pasa al modelo una copia del historial (no el array que sigues modificando).",
  starter: {
    "/agente.ts": `export type Llamada = { id: string; nombre: string; args: unknown };
export type Entrada =
  | { tipo: "usuario"; texto: string }
  | { tipo: "asistente"; texto?: string; llamadas?: Llamada[] }
  | { tipo: "resultado"; id: string; contenido: string; isError: boolean };
export type Modelo = (historial: Entrada[]) => { texto?: string; llamadas?: Llamada[]; costoUsd: number };
export type Herramientas = Record<string, (args: unknown) => string>;
export type Resultado =
  | { subtype: "success"; result: string; num_turns: number; total_cost_usd: number }
  | { subtype: "error_max_turns" | "error_max_budget_usd"; num_turns: number; total_cost_usd: number };

export function ejecutarAgente(
  modelo: Modelo,
  herramientas: Herramientas,
  prompt: string,
  limites: { maxTurns?: number; maxBudgetUsd?: number } = {},
): Resultado {
  // Por ahora una sola respuesta del modelo y se acabó
  const r = modelo([{ tipo: "usuario", texto: prompt }]);
  return { subtype: "success", result: r.texto ?? "", num_turns: 1, total_cost_usd: r.costoUsd };
}
`,
  },
  tests: {
    "/agente.test.ts": `import { ejecutarAgente, type Entrada, type Modelo } from "./agente";

const llamada = (id: string, nombre: string, args: unknown = {}) => ({ id, nombre, args });
// Un modelo con guion: cada respuesta de la lista, en orden
const guion = (...respuestas: Array<ReturnType<Modelo>>): Modelo => {
  let i = 0;
  return () => respuestas[Math.min(i++, respuestas.length - 1)];
};
const herramientas = {
  leer: () => "contenido del archivo",
  romper: () => {
    throw new Error("disco lleno");
  },
};

describe("el bucle", () => {
  test("sin llamadas: una respuesta y success", () => {
    const r = ejecutarAgente(guion({ texto: "hola", costoUsd: 0.01 }), herramientas, "di hola");
    expect(r).toEqual({ subtype: "success", result: "hola", num_turns: 1, total_cost_usd: 0.01 });
  });

  test("con herramientas: repite hasta una respuesta sin llamadas y cuenta cada turno", () => {
    const m = guion(
      { llamadas: [llamada("1", "leer")], costoUsd: 0.1 },
      { llamadas: [llamada("2", "leer")], costoUsd: 0.1 },
      { texto: "listo", costoUsd: 0.1 },
    );
    const r = ejecutarAgente(m, herramientas, "revisa");
    expect(r.subtype).toBe("success");
    expect(r.num_turns).toBe(3);
    expect(r.total_cost_usd).toBeCloseTo(0.3, 10);
  });

  test("el modelo recibe los resultados de las herramientas en el historial", () => {
    const vistos: Entrada[][] = [];
    const m: Modelo = (h) => {
      vistos.push(h);
      return vistos.length === 1 ? { llamadas: [llamada("a", "leer")], costoUsd: 0 } : { texto: "ok", costoUsd: 0 };
    };
    ejecutarAgente(m, herramientas, "pregunta");
    expect(vistos[0]).toEqual([{ tipo: "usuario", texto: "pregunta" }]);
    expect(vistos[1].at(-1)).toEqual({ tipo: "resultado", id: "a", contenido: "contenido del archivo", isError: false });
    expect(vistos[1]).toHaveLength(3);
    expect(vistos[0]).toHaveLength(1);
  });

  test("una herramienta que falla o que no existe NO termina el bucle: el modelo ve isError", () => {
    const vistos: Entrada[][] = [];
    const m: Modelo = (h) => {
      vistos.push(h);
      return vistos.length === 1
        ? { llamadas: [llamada("1", "romper"), llamada("2", "borrar_todo")], costoUsd: 0 }
        : { texto: "me adapto", costoUsd: 0 };
    };
    const r = ejecutarAgente(m, herramientas, "x");
    expect(r.subtype).toBe("success");
    const resultados = vistos[1].filter((e) => e.tipo === "resultado");
    expect(resultados).toHaveLength(2);
    expect(resultados[0]).toMatchObject({ id: "1", contenido: "disco lleno", isError: true });
    expect(resultados[1]).toMatchObject({ id: "2", isError: true });
  });

  test("un nombre heredado de Object ('constructor') tampoco es una herramienta", () => {
    const vistos: Entrada[][] = [];
    const m: Modelo = (h) => {
      vistos.push(h);
      return vistos.length === 1
        ? { llamadas: [llamada("1", "constructor")], costoUsd: 0 }
        : { texto: "vale", costoUsd: 0 };
    };
    const r = ejecutarAgente(m, herramientas, "x");
    expect(r.subtype).toBe("success");
    expect(vistos[1].filter((e) => e.tipo === "resultado")[0]).toMatchObject({ id: "1", isError: true });
  });
});

describe("maxTurns", () => {
  const tresHerramientasYTexto = () =>
    guion(
      { llamadas: [llamada("1", "leer")], costoUsd: 0 },
      { llamadas: [llamada("2", "leer")], costoUsd: 0 },
      { llamadas: [llamada("3", "leer")], costoUsd: 0 },
      { texto: "fin", costoUsd: 0 },
    );

  test("la respuesta final de solo texto también es un turno", () => {
    const r = ejecutarAgente(tresHerramientasYTexto(), herramientas, "x", { maxTurns: 3 });
    expect(r.subtype).toBe("error_max_turns");
    expect(r.num_turns).toBe(3);
  });
  test("con un turno más termina bien", () => {
    const r = ejecutarAgente(tresHerramientasYTexto(), herramientas, "x", { maxTurns: 4 });
    expect(r).toMatchObject({ subtype: "success", result: "fin", num_turns: 4 });
  });
  test("un resultado de error no tiene el campo result", () => {
    const r = ejecutarAgente(tresHerramientasYTexto(), herramientas, "x", { maxTurns: 1 });
    expect("result" in r).toBe(false);
  });
  test("no llama al modelo más veces de las permitidas", () => {
    let llamadas = 0;
    const m: Modelo = () => (llamadas++, { llamadas: [llamada("x", "leer")], costoUsd: 0 });
    ejecutarAgente(m, herramientas, "x", { maxTurns: 2 });
    expect(llamadas).toBe(2);
  });
});

describe("maxBudgetUsd", () => {
  test("para al llegar al tope; la respuesta que lo alcanza cuenta y puede pasarse", () => {
    let ejecutadas = 0;
    const h = { leer: () => (ejecutadas++, "x") };
    const m = guion({ llamadas: [llamada("1", "leer")], costoUsd: 0.3 }, { llamadas: [llamada("2", "leer")], costoUsd: 0.5 }, { texto: "no llega", costoUsd: 1 });
    const r = ejecutarAgente(m, h, "x", { maxBudgetUsd: 0.7 });
    expect(r.subtype).toBe("error_max_budget_usd");
    expect(r.num_turns).toBe(2);
    expect(r.total_cost_usd).toBeCloseTo(0.8, 10);
    expect(ejecutadas).toBe(1);
  });
  test("sin tope no hay límite de gasto", () => {
    const r = ejecutarAgente(guion({ texto: "caro", costoUsd: 1000 }), herramientas, "x");
    expect(r.subtype).toBe("success");
  });
  test("gastar justo el tope también detiene", () => {
    const r = ejecutarAgente(guion({ texto: "hola", costoUsd: 0.5 }), herramientas, "x", { maxBudgetUsd: 0.5 });
    expect(r.subtype).toBe("error_max_budget_usd");
  });
});
`,
  },
  solution: {
    "/agente.ts": `export type Llamada = { id: string; nombre: string; args: unknown };
export type Entrada =
  | { tipo: "usuario"; texto: string }
  | { tipo: "asistente"; texto?: string; llamadas?: Llamada[] }
  | { tipo: "resultado"; id: string; contenido: string; isError: boolean };
export type Modelo = (historial: Entrada[]) => { texto?: string; llamadas?: Llamada[]; costoUsd: number };
export type Herramientas = Record<string, (args: unknown) => string>;
export type Resultado =
  | { subtype: "success"; result: string; num_turns: number; total_cost_usd: number }
  | { subtype: "error_max_turns" | "error_max_budget_usd"; num_turns: number; total_cost_usd: number };

export function ejecutarAgente(
  modelo: Modelo,
  herramientas: Herramientas,
  prompt: string,
  { maxTurns, maxBudgetUsd }: { maxTurns?: number; maxBudgetUsd?: number } = {},
): Resultado {
  const historial: Entrada[] = [{ tipo: "usuario", texto: prompt }];
  let turnos = 0;
  let gasto = 0;
  for (;;) {
    if (maxTurns !== undefined && turnos >= maxTurns) {
      return { subtype: "error_max_turns", num_turns: turnos, total_cost_usd: gasto };
    }
    const respuesta = modelo([...historial]);
    turnos++;
    gasto += respuesta.costoUsd;
    historial.push({ tipo: "asistente", texto: respuesta.texto, llamadas: respuesta.llamadas });
    if (maxBudgetUsd !== undefined && gasto >= maxBudgetUsd) {
      return { subtype: "error_max_budget_usd", num_turns: turnos, total_cost_usd: gasto };
    }
    if (!respuesta.llamadas || respuesta.llamadas.length === 0) {
      return { subtype: "success", result: respuesta.texto ?? "", num_turns: turnos, total_cost_usd: gasto };
    }
    for (const llamada of respuesta.llamadas) {
      const herramienta = Object.hasOwn(herramientas, llamada.nombre) ? herramientas[llamada.nombre] : undefined;
      if (!herramienta) {
        historial.push({ tipo: "resultado", id: llamada.id, contenido: \`Tool \${llamada.nombre} not found\`, isError: true });
        continue;
      }
      try {
        historial.push({ tipo: "resultado", id: llamada.id, contenido: herramienta(llamada.args), isError: false });
      } catch (e) {
        historial.push({ tipo: "resultado", id: llamada.id, contenido: e instanceof Error ? e.message : String(e), isError: true });
      }
    }
  }
}
`,
  },
  hints: [
    "Comprueba el límite de turnos ANTES de pedir otra respuesta al modelo: así 'solo texto' también cuenta como turno.",
    "Los fallos de una herramienta se convierten en entradas del historial con isError: true; el bucle sigue.",
  ],
};

/** E3 (ai.agent-sdk): tipos del mensaje de resultado. */
const tipos: ExerciseDef = {
  id: "sdk-tipos-del-resultado",
  title: "Tipos para el mensaje de resultado del agente",
  language: "ts",
  concepts: ["ai.agent-sdk"],
  instructions:
    "El mensaje final de un agente (`type: 'result'`) puede ser un éxito o uno de varios errores, y solo el éxito tiene el campo `result` con el texto; todos llevan `total_cost_usd`, `num_turns` y `session_id` (así lo documenta el SDK; el compilador de los tipos reales avisa con «Property 'result' does not exist on type 'SDKResultError'»). En /resultado.ts exporta: ResultadoExito ({ type: 'result'; subtype: 'success'; result: string; is_error: boolean; total_cost_usd: number; num_turns: number; session_id: string }), ResultadoError (mismos campos comunes, sin `result`, con `subtype` que sea exactamente 'error_max_turns' | 'error_max_budget_usd' | 'error_during_execution'), ResultadoAgente (la unión de ambos) y la función resumen(r: ResultadoAgente): string que devuelve `ok: <result>` para un éxito con is_error false, `fallo de API: <result>` para un éxito con is_error true y `parado: <subtype>` para los errores. La función debe estrechar el tipo con el compilador (sin `any` ni aserciones `as`). Es un modelo propio: el SDK real define más campos.",
  starter: {
    "/resultado.ts": `export type ResultadoAgente = {
  type: "result";
  subtype: string;
  result?: string;
  is_error: boolean;
  total_cost_usd: number;
  num_turns: number;
  session_id: string;
};

export function resumen(r: ResultadoAgente): string {
  return "ok: " + r.result;
}
`,
  },
  tests: {
    "/resultado.test.ts": `import { resumen, type ResultadoAgente } from "./resultado";

test("compila con strict y sin any", async () => {
  await expectNoTypeErrors(studentFiles());
  const fuente = studentFiles()["/resultado.ts"];
  expect(fuente).not.toMatch(/\\bany\\b/);
  expect(fuente).not.toMatch(/\\bas\\s+[A-Za-z{]/);
});

test("los subtype son exactamente los cuatro del enunciado", async () => {
  const codigo = \`import type { ResultadoAgente } from "./resultado";
type Sub = ResultadoAgente["subtype"];
export const todos: Record<Sub, true> = {
  success: true,
  error_max_turns: true,
  error_max_budget_usd: true,
  error_during_execution: true,
};\`;
  expect(await diagnostics({ ...studentFiles(), "/uso.ts": codigo })).toEqual([]);
});

test("result solo existe tras comprobar que es un éxito (TS2339)", async () => {
  const codigo = \`import type { ResultadoAgente } from "./resultado";
export function texto(r: ResultadoAgente) { return r.result; }\`;
  await expectTypeError({ ...studentFiles(), "/uso.ts": codigo }, 2339);
});

test("los campos comunes se pueden leer sin estrechar", async () => {
  const codigo = \`import type { ResultadoAgente } from "./resultado";
export function coste(r: ResultadoAgente): string { return r.session_id + r.num_turns + r.total_cost_usd.toFixed(2); }
export function exito(r: ResultadoAgente): string { return r.subtype === "success" ? r.result : ""; }\`;
  expect(await diagnostics({ ...studentFiles(), "/uso.ts": codigo })).toEqual([]);
});

test("un subtype inventado no es un ResultadoAgente (TS2322)", async () => {
  const codigo = \`import type { ResultadoAgente } from "./resultado";
export const r: ResultadoAgente = { type: "result", subtype: "error_inventado", is_error: true, total_cost_usd: 0, num_turns: 0, session_id: "s" };\`;
  await expectTypeError({ ...studentFiles(), "/uso.ts": codigo }, 2322);
});

describe("resumen", () => {
  const comunes = { type: "result", total_cost_usd: 0.1, num_turns: 3, session_id: "s1" } as const;
  test("éxito", () => {
    const r: ResultadoAgente = { ...comunes, subtype: "success", result: "Arreglado", is_error: false };
    expect(resumen(r)).toBe("ok: Arreglado");
  });
  test("éxito con is_error: la API falló", () => {
    const r: ResultadoAgente = { ...comunes, subtype: "success", result: "rate limit", is_error: true };
    expect(resumen(r)).toBe("fallo de API: rate limit");
  });
  test("errores", () => {
    const r: ResultadoAgente = { ...comunes, subtype: "error_max_turns", is_error: true };
    expect(resumen(r)).toBe("parado: error_max_turns");
    const s: ResultadoAgente = { ...comunes, subtype: "error_max_budget_usd", is_error: true };
    expect(resumen(s)).toBe("parado: error_max_budget_usd");
  });
});
`,
  },
  solution: {
    "/resultado.ts": `type Comunes = {
  type: "result";
  total_cost_usd: number;
  num_turns: number;
  session_id: string;
};

export type ResultadoExito = Comunes & {
  subtype: "success";
  result: string;
  is_error: boolean;
};

export type ResultadoError = Comunes & {
  subtype: "error_max_turns" | "error_max_budget_usd" | "error_during_execution";
  is_error: boolean;
};

export type ResultadoAgente = ResultadoExito | ResultadoError;

export function resumen(r: ResultadoAgente): string {
  if (r.subtype === "success") {
    return r.is_error ? \`fallo de API: \${r.result}\` : \`ok: \${r.result}\`;
  }
  return \`parado: \${r.subtype}\`;
}
`,
  },
  hints: [
    "Una unión discriminada por subtype: el éxito tiene subtype 'success' y result; los errores, una unión de literales y ningún result.",
    "Dentro de if (r.subtype === 'success') el compilador ya sabe que r tiene result: string.",
  ],
};

/** E4 (ai.programar-con-agentes): el bucle de verificación que el agente no puede saltarse. */
const verificacion: ExerciseDef = {
  id: "programar-bucle-con-verificacion",
  title: "El agente no dice \"listo\": lo dice la comprobación",
  language: "ts",
  concepts: ["ai.programar-con-agentes"],
  instructions:
    "Simplificación: modela el patrón de un hook Stop que ejecuta tu comprobación (tests, typecheck) y devuelve al agente su salida cuando falla; no es Claude Code. En /verificar.ts implementa trabajarHastaPasar(agente, comprobar, { tope = 8 }). `agente(feedback?)` hace un turno de trabajo (recibe la salida de la comprobación anterior si falló; la primera vez, undefined). `comprobar()` devuelve { ok, salida }. Reglas: (1) llama al agente, luego a comprobar; si ok, devuelve { estado: 'listo', intentos, evidencia: salida } (la evidencia es la salida de la comprobación que pasó). (2) Si falla, vuelve a llamar al agente pasándole EXACTAMENTE la salida del fallo. (3) Tras `tope` comprobaciones fallidas seguidas devuelve { estado: 'detenido', intentos: tope, evidencia: <salida del último fallo> } sin volver a llamar al agente. (4) Nunca te fíes de lo que el agente diga: solo cuenta lo que devuelve comprobar(). Todo es asíncrono (agente y comprobar devuelven promesas) y los intentos son secuenciales. La documentación de Claude Code explica el mismo patrón con un hook Stop (código de salida 2) y un tope de bloqueos seguidos.",
  starter: {
    "/verificar.ts": `export type Comprobacion = { ok: boolean; salida: string };
export type Resultado = { estado: "listo" | "detenido"; intentos: number; evidencia: string };

export async function trabajarHastaPasar(
  agente: (feedback?: string) => Promise<void>,
  comprobar: () => Promise<Comprobacion>,
  { tope = 8 }: { tope?: number } = {},
): Promise<Resultado> {
  // Por ahora se fía del agente: un turno y "listo"
  await agente();
  return { estado: "listo", intentos: 1, evidencia: "" };
}
`,
  },
  tests: {
    "/verificar.test.ts": `import { trabajarHastaPasar, type Comprobacion } from "./verificar";

function escenario(resultados: Comprobacion[]) {
  const log: string[] = [];
  const feedbacks: Array<string | undefined> = [];
  let i = 0;
  return {
    log,
    feedbacks,
    agente: async (feedback?: string) => {
      log.push("agente");
      feedbacks.push(feedback);
    },
    comprobar: async () => {
      log.push("comprobar");
      return resultados[Math.min(i++, resultados.length - 1)];
    },
  };
}

test("si la comprobación pasa a la primera, un intento y la evidencia", async () => {
  const e = escenario([{ ok: true, salida: "12 passed" }]);
  const r = await trabajarHastaPasar(e.agente, e.comprobar);
  expect(r).toEqual({ estado: "listo", intentos: 1, evidencia: "12 passed" });
  expect(e.log).toEqual(["agente", "comprobar"]);
  expect(e.feedbacks).toEqual([undefined]);
});

test("cuando falla, el agente recibe exactamente la salida del fallo", async () => {
  const e = escenario([
    { ok: false, salida: "FAIL auth.test.ts: esperaba 14, recibió 30" },
    { ok: false, salida: "FAIL auth.test.ts: esperaba 14, recibió 14.0" },
    { ok: true, salida: "12 passed" },
  ]);
  const r = await trabajarHastaPasar(e.agente, e.comprobar);
  expect(r).toEqual({ estado: "listo", intentos: 3, evidencia: "12 passed" });
  expect(e.feedbacks).toEqual([
    undefined,
    "FAIL auth.test.ts: esperaba 14, recibió 30",
    "FAIL auth.test.ts: esperaba 14, recibió 14.0",
  ]);
  expect(e.log).toEqual(["agente", "comprobar", "agente", "comprobar", "agente", "comprobar"]);
});

test("tras el tope de fallos seguidos se detiene y no vuelve a llamar al agente", async () => {
  const e = escenario([{ ok: false, salida: "sigue roto" }]);
  const r = await trabajarHastaPasar(e.agente, e.comprobar, { tope: 3 });
  expect(r).toEqual({ estado: "detenido", intentos: 3, evidencia: "sigue roto" });
  expect(e.log.filter((x) => x === "agente")).toHaveLength(3);
  expect(e.log.at(-1)).toBe("comprobar");
});

test("el tope por defecto es 8", async () => {
  const e = escenario([{ ok: false, salida: "roto" }]);
  const r = await trabajarHastaPasar(e.agente, e.comprobar);
  expect(r.estado).toBe("detenido");
  expect(r.intentos).toBe(8);
});

test("pasar justo en el último intento permitido cuenta como listo", async () => {
  const e = escenario([{ ok: false, salida: "a" }, { ok: false, salida: "b" }, { ok: true, salida: "verde" }]);
  const r = await trabajarHastaPasar(e.agente, e.comprobar, { tope: 3 });
  expect(r).toEqual({ estado: "listo", intentos: 3, evidencia: "verde" });
});

test("espera a cada turno del agente antes de comprobar", async () => {
  const orden: string[] = [];
  const agente = async () => {
    await Promise.resolve();
    await Promise.resolve();
    orden.push("agente-terminó");
  };
  const comprobar = async () => {
    orden.push("comprobar");
    return { ok: true, salida: "ok" };
  };
  await trabajarHastaPasar(agente, comprobar);
  expect(orden).toEqual(["agente-terminó", "comprobar"]);
});
`,
  },
  solution: {
    "/verificar.ts": `export type Comprobacion = { ok: boolean; salida: string };
export type Resultado = { estado: "listo" | "detenido"; intentos: number; evidencia: string };

export async function trabajarHastaPasar(
  agente: (feedback?: string) => Promise<void>,
  comprobar: () => Promise<Comprobacion>,
  { tope = 8 }: { tope?: number } = {},
): Promise<Resultado> {
  let feedback: string | undefined;
  let intentos = 0;
  for (;;) {
    await agente(feedback);
    intentos++;
    const c = await comprobar();
    if (c.ok) return { estado: "listo", intentos, evidencia: c.salida };
    if (intentos >= tope) return { estado: "detenido", intentos, evidencia: c.salida };
    feedback = c.salida;
  }
}
`,
  },
  hints: [
    "Un bucle for(;;): agente, comprobar, y solo decides con lo que devuelve comprobar().",
    "Guarda la salida del último fallo para pasársela al agente en el siguiente turno y para devolverla si te detienes.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [permisos, bucle, tipos, verificacion];
