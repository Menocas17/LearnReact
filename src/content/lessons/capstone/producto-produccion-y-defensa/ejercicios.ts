import type { ExerciseDef } from "@/content/types";

/** 1) capstone.alcance: «tiempo fijo, alcance variable» como un plan mecánico y comprobable. */
export const planMvp: ExerciseDef = {
  id: "capstone-plan-mvp",
  title: "Recortar el alcance hasta que quepa en el apetito",
  language: "ts",
  concepts: ["capstone.alcance"],
  instructions: `Tienes un backlog de funcionalidades para el capstone y un **apetito** fijo en días (el presupuesto de tiempo que decides gastar *antes* de diseñar, como en «tiempo fijo, alcance variable»). Implementa \`planMvp(features, appetiteDays)\` y devuelve \`{ included, excluded, usedDays, remainingDays }\`.

Cada funcionalidad es \`{ id, value, days, dependsOn?, mustHave? }\`. Las reglas, en orden:

1. **Validación** (lanza \`Error\`): ids duplicados → \`"id duplicado: <id>"\`; una dependencia que no existe → \`"dependencia desconocida: <id> -> <dep>"\`; dependencias circulares → \`"ciclo de dependencias"\`. Si \`days\` no es un número finito mayor que 0, lanza \`RangeError("days inválido: <id>")\`.
2. **Imprescindibles.** Se incluyen primero las funcionalidades con \`mustHave: true\`, en el orden del backlog, **cada una precedida por sus dependencias** (transitivas, en el orden de \`dependsOn\`; una funcionalidad ya incluida no se repite). Si lo imprescindible ya supera el apetito, lanza \`RangeError("los imprescindibles no caben: <usados> > <apetito>")\`.
3. **Relleno.** El resto se ordena por \`value / days\` de mayor a menor (compara con productos cruzados, sin dividir; empate: menos días primero y luego \`id\` en orden alfabético ascendente). Para cada candidato aún no incluido, su **costo de cierre** es sus días más los de sus dependencias que todavía no están incluidas. Si el costo de cierre cabe en los días que quedan, se incluye con sus dependencias (dependencias primero); si no, se deja fuera y se sigue con el siguiente.
4. \`included\` va en el orden en que se incluyeron; \`excluded\` son los ids restantes en el orden del backlog.

Es una **simplificación didáctica**: un criterio mecánico (valor por día) que sirve para ver cómo se recorta, no la forma en que se decide un producto real. En la vida real el valor es una conversación con las personas usuarias, no un número del 1 al 5.`,
  starter: {
    "/mvp.ts": `export type Feature = {
  id: string;
  value: number;
  days: number;
  dependsOn?: string[];
  mustHave?: boolean;
};

export type MvpPlan = {
  included: string[];
  excluded: string[];
  usedDays: number;
  remainingDays: number;
};

export function planMvp(features: readonly Feature[], appetiteDays: number): MvpPlan {
  // TODO: valida, incluye lo imprescindible y rellena por valor/día hasta agotar el apetito.
  return { included: features.map((f) => f.id), excluded: [], usedDays: 0, remainingDays: appetiteDays };
}
`,
  },
  tests: {
    "/mvp.test.ts": `import { planMvp } from "./mvp";
import type { Feature } from "./mvp";

describe("planMvp: relleno por valor/día", () => {
  const backlog: Feature[] = [
    { id: "a", value: 5, days: 4 },
    { id: "b", value: 3, days: 1 },
    { id: "c", value: 4, days: 5 },
    { id: "d", value: 2, days: 2 },
  ];

  test("elige por valor/día y se salta lo que no cabe", () => {
    expect(planMvp(backlog, 8)).toEqual({ included: ["b", "a", "d"], excluded: ["c"], usedDays: 7, remainingDays: 1 });
  });

  test("con apetito de sobra entra todo, por orden de valor/día", () => {
    const plan = planMvp(backlog, 100);
    expect(plan.included).toEqual(["b", "a", "d", "c"]);
    expect(plan.excluded).toEqual([]);
    expect(plan.remainingDays).toBe(88);
  });

  test("con apetito 0 no entra nada", () => {
    expect(planMvp(backlog, 0)).toEqual({ included: [], excluded: ["a", "b", "c", "d"], usedDays: 0, remainingDays: 0 });
  });

  test("empates: menos días primero y luego id", () => {
    const empate: Feature[] = [
      { id: "z", value: 2, days: 1 },
      { id: "y", value: 4, days: 2 },
      { id: "x", value: 2, days: 1 },
    ];
    expect(planMvp(empate, 10).included).toEqual(["x", "z", "y"]);
  });

  test("no modifica el backlog que recibe", () => {
    const copia = JSON.stringify(backlog);
    planMvp(backlog, 8);
    expect(JSON.stringify(backlog)).toBe(copia);
  });
});

describe("planMvp: imprescindibles y dependencias", () => {
  test("lo imprescindible entra primero, con sus dependencias delante", () => {
    const f: Feature[] = [
      { id: "ia", value: 5, days: 3 },
      { id: "login", value: 1, days: 2, mustHave: true, dependsOn: ["db"] },
      { id: "db", value: 0, days: 1 },
      { id: "dark", value: 1, days: 1 },
    ];
    const plan = planMvp(f, 7);
    expect(plan.included).toEqual(["db", "login", "ia", "dark"]);
    expect(plan.usedDays).toBe(7);
  });

  test("el costo de cierre incluye las dependencias que faltan", () => {
    const f: Feature[] = [
      { id: "g", value: 2, days: 1 },
      { id: "f1", value: 5, days: 3, dependsOn: ["base"] },
      { id: "base", value: 0, days: 2 },
    ];
    expect(planMvp(f, 6)).toEqual({ included: ["g", "base", "f1"], excluded: [], usedDays: 6, remainingDays: 0 });
    // Con 5 días: tras g (1) quedan 4; f1 necesitaría 3 + 2 = 5, así que se queda fuera; base sola (2) sí cabe.
    expect(planMvp(f, 5)).toEqual({ included: ["g", "base"], excluded: ["f1"], usedDays: 3, remainingDays: 2 });
  });

  test("el costo de cierre no vuelve a contar una dependencia que ya está incluida", () => {
    const f: Feature[] = [
      { id: "base", value: 5, days: 2 },
      { id: "x", value: 1, days: 1, dependsOn: ["base"] },
    ];
    expect(planMvp(f, 4)).toEqual({ included: ["base", "x"], excluded: [], usedDays: 3, remainingDays: 1 });
  });

  test("una dependencia ya incluida no se cuenta dos veces", () => {
    const f: Feature[] = [
      { id: "base", value: 4, days: 2 },
      { id: "x", value: 3, days: 1, dependsOn: ["base"] },
    ];
    expect(planMvp(f, 3)).toEqual({ included: ["base", "x"], excluded: [], usedDays: 3, remainingDays: 0 });
  });
});

describe("planMvp: errores", () => {
  test("ids duplicados, dependencias desconocidas y ciclos", () => {
    expect(() => planMvp([{ id: "a", value: 1, days: 1 }, { id: "a", value: 1, days: 1 }], 5)).toThrow("id duplicado: a");
    expect(() => planMvp([{ id: "a", value: 1, days: 1, dependsOn: ["z"] }], 5)).toThrow("dependencia desconocida: a -> z");
    expect(() =>
      planMvp([{ id: "a", value: 1, days: 1, dependsOn: ["b"] }, { id: "b", value: 1, days: 1, dependsOn: ["a"] }], 5),
    ).toThrow("ciclo de dependencias");
  });

  test("days inválido", () => {
    expect(() => planMvp([{ id: "a", value: 1, days: 0 }], 5)).toThrow(RangeError);
    expect(() => planMvp([{ id: "a", value: 1, days: Number.NaN }], 5)).toThrow("days inválido: a");
  });

  test("los imprescindibles que no caben", () => {
    const f: Feature[] = [
      { id: "a", value: 1, days: 4, mustHave: true },
      { id: "b", value: 1, days: 3, mustHave: true },
    ];
    expect(() => planMvp(f, 6)).toThrow("los imprescindibles no caben: 7 > 6");
    expect(() => planMvp(f, 6)).toThrow(RangeError);
  });
});
`,
  },
  solution: {
    "/mvp.ts": `export type Feature = {
  id: string;
  value: number;
  days: number;
  dependsOn?: string[];
  mustHave?: boolean;
};

export type MvpPlan = {
  included: string[];
  excluded: string[];
  usedDays: number;
  remainingDays: number;
};

export function planMvp(features: readonly Feature[], appetiteDays: number): MvpPlan {
  const byId = new Map<string, Feature>();
  for (const f of features) {
    if (byId.has(f.id)) throw new Error("id duplicado: " + f.id);
    if (!Number.isFinite(f.days) || f.days <= 0) throw new RangeError("days inválido: " + f.id);
    byId.set(f.id, f);
  }
  for (const f of features) {
    for (const dep of f.dependsOn ?? []) {
      if (!byId.has(dep)) throw new Error("dependencia desconocida: " + f.id + " -> " + dep);
    }
  }

  // Ciclos: DFS con tres estados.
  const state = new Map<string, "visiting" | "done">();
  const visit = (id: string) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "visiting") throw new Error("ciclo de dependencias");
    state.set(id, "visiting");
    for (const dep of byId.get(id)!.dependsOn ?? []) visit(dep);
    state.set(id, "done");
  };
  for (const f of features) visit(f.id);

  const included: string[] = [];
  const has = new Set<string>();
  let used = 0;

  /** Días que añadiría incluir esta funcionalidad con las dependencias que le faltan. */
  const closureCost = (id: string, seen = new Set<string>()): number => {
    if (has.has(id) || seen.has(id)) return 0;
    seen.add(id);
    const f = byId.get(id)!;
    let total = f.days;
    for (const dep of f.dependsOn ?? []) total += closureCost(dep, seen);
    return total;
  };
  const add = (id: string) => {
    if (has.has(id)) return;
    const f = byId.get(id)!;
    for (const dep of f.dependsOn ?? []) add(dep);
    has.add(id);
    included.push(id);
    used += f.days;
  };

  for (const f of features) {
    if (f.mustHave) add(f.id);
  }
  if (used > appetiteDays) throw new RangeError("los imprescindibles no caben: " + used + " > " + appetiteDays);

  const candidates = features
    .filter((f) => !has.has(f.id))
    .sort((p, q) => {
      const cross = q.value * p.days - p.value * q.days; // q.value/q.days vs p.value/p.days
      if (cross !== 0) return cross;
      if (p.days !== q.days) return p.days - q.days;
      return p.id < q.id ? -1 : p.id > q.id ? 1 : 0;
    });

  for (const f of candidates) {
    if (has.has(f.id)) continue;
    if (closureCost(f.id) <= appetiteDays - used) add(f.id);
  }

  return {
    included,
    excluded: features.filter((f) => !has.has(f.id)).map((f) => f.id),
    usedDays: used,
    remainingDays: appetiteDays - used,
  };
}
`,
  },
  hints: [
    "Compara a/b con c/d sin dividir: a/b > c/d equivale a a·d > c·b (con b y d positivos).",
    "Una función add(id) recursiva que añade primero las dependencias y luego la propia funcionalidad sirve para imprescindibles y para relleno.",
    "El costo de cierre es solo lo que falta por añadir: suma los días de la funcionalidad y de las dependencias que aún no están incluidas, sin contar dos veces una dependencia compartida.",
  ],
};

/** 2) capstone.produccion: puerta de salida donde «no comprobado» no equivale a «pasa». */
export const puertaDeProduccion: ExerciseDef = {
  id: "capstone-puerta-de-produccion",
  title: "La puerta de producción",
  language: "ts",
  concepts: ["capstone.produccion"],
  instructions: `La lista de comprobación de producción del capstone se puede modelar como datos. Cada comprobación es \`{ id, area, severity }\` con \`area\` en \`"tests" | "a11y" | "perf" | "seguridad" | "observabilidad"\` y \`severity\` en \`"blocker" | "warning"\`. Los resultados son \`{ [id]: "pass" | "fail" }\`. Implementa \`evaluateReadiness(checks, results)\`:

- Una comprobación **sin resultado** (o con un valor que no sea \`"pass"\` ni \`"fail"\`) está **sin verificar**. Igual que en la evaluación de proyectos de la plataforma, *no comprobado* no es *aprobado*.
- \`blockers\`: ids de las comprobaciones \`blocker\` que **fallan**, en el orden de \`checks\`. \`warnings\`: ids de las \`warning\` que fallan. \`unverified\`: ids de todas las que están sin verificar (cualquier severidad).
- \`ready\` es \`true\` solo si **no falla ningún blocker y ningún blocker está sin verificar**. Un warning fallido o sin verificar no impide salir (pero queda en las listas).
- \`byArea\`: para **las cinco áreas** (aunque no tengan comprobaciones), \`{ pass, fail, unverified }\` con los recuentos.
- Lanza \`Error("check duplicado: <id>")\` si dos comprobaciones comparten id y \`Error("resultado de un check desconocido: <id>")\` si \`results\` trae un id que no está en \`checks\` (un error tipográfico no debe pasar como un «todo bien»).

Simplificación: la lista es un ejemplo; qué comprobaciones son bloqueantes lo decide cada proyecto, y esta función solo aplica esa decisión sin autoengaños.`,
  starter: {
    "/puerta.ts": `export type Area = "tests" | "a11y" | "perf" | "seguridad" | "observabilidad";
export type Check = { id: string; area: Area; severity: "blocker" | "warning" };
export type Outcome = "pass" | "fail";

export type Readiness = {
  ready: boolean;
  blockers: string[];
  warnings: string[];
  unverified: string[];
  byArea: Record<Area, { pass: number; fail: number; unverified: number }>;
};

export function evaluateReadiness(checks: readonly Check[], results: Readonly<Record<string, Outcome>>): Readiness {
  // TODO
  const empty = () => ({ pass: 0, fail: 0, unverified: 0 });
  return {
    ready: true,
    blockers: [],
    warnings: [],
    unverified: [],
    byArea: { tests: empty(), a11y: empty(), perf: empty(), seguridad: empty(), observabilidad: empty() },
  };
}
`,
  },
  tests: {
    "/puerta.test.ts": `import { evaluateReadiness } from "./puerta";
import type { Check, Outcome } from "./puerta";

const checks: Check[] = [
  { id: "unit", area: "tests", severity: "blocker" },
  { id: "e2e-flujo-principal", area: "tests", severity: "blocker" },
  { id: "teclado", area: "a11y", severity: "blocker" },
  { id: "contraste", area: "a11y", severity: "warning" },
  { id: "vitals-p75", area: "perf", severity: "blocker" },
  { id: "secretos-fuera-del-repo", area: "seguridad", severity: "blocker" },
  { id: "alertas", area: "observabilidad", severity: "warning" },
];

const todoOk: Record<string, Outcome> = Object.fromEntries(checks.map((c) => [c.id, "pass" as const]));

describe("evaluateReadiness", () => {
  test("todo en verde: listo y sin listas", () => {
    const r = evaluateReadiness(checks, todoOk);
    expect(r.ready).toBe(true);
    expect(r.blockers).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.unverified).toEqual([]);
    expect(r.byArea.tests).toEqual({ pass: 2, fail: 0, unverified: 0 });
    expect(r.byArea.a11y).toEqual({ pass: 2, fail: 0, unverified: 0 });
  });

  test("un blocker que falla impide salir", () => {
    const r = evaluateReadiness(checks, { ...todoOk, "e2e-flujo-principal": "fail", unit: "fail" });
    expect(r.ready).toBe(false);
    expect(r.blockers).toEqual(["unit", "e2e-flujo-principal"]);
    expect(r.byArea.tests).toEqual({ pass: 0, fail: 2, unverified: 0 });
  });

  test("un warning que falla no impide salir, pero queda anotado", () => {
    const r = evaluateReadiness(checks, { ...todoOk, contraste: "fail", alertas: "fail" });
    expect(r.ready).toBe(true);
    expect(r.warnings).toEqual(["contraste", "alertas"]);
    expect(r.blockers).toEqual([]);
  });

  test("un blocker sin verificar NO se da por aprobado", () => {
    const { teclado: _omitido, ...sinTeclado } = todoOk;
    const r = evaluateReadiness(checks, sinTeclado);
    expect(r.ready).toBe(false);
    expect(r.unverified).toEqual(["teclado"]);
    expect(r.blockers).toEqual([]);
    expect(r.byArea.a11y).toEqual({ pass: 1, fail: 0, unverified: 1 });
  });

  test("un warning sin verificar no bloquea, pero se lista", () => {
    const { alertas: _omitido, ...sinAlertas } = todoOk;
    const r = evaluateReadiness(checks, sinAlertas);
    expect(r.ready).toBe(true);
    expect(r.unverified).toEqual(["alertas"]);
  });

  test("un valor que no es pass ni fail cuenta como sin verificar", () => {
    const raro = { ...todoOk, unit: "ok" } as unknown as Record<string, Outcome>;
    const r = evaluateReadiness(checks, raro);
    expect(r.ready).toBe(false);
    expect(r.unverified).toEqual(["unit"]);
  });

  test("devuelve las cinco áreas aunque no haya comprobaciones", () => {
    const r = evaluateReadiness([{ id: "x", area: "perf", severity: "warning" }], { x: "pass" });
    expect(Object.keys(r.byArea).sort()).toEqual(["a11y", "observabilidad", "perf", "seguridad", "tests"]);
    expect(r.byArea.seguridad).toEqual({ pass: 0, fail: 0, unverified: 0 });
    expect(r.byArea.perf).toEqual({ pass: 1, fail: 0, unverified: 0 });
  });

  test("sin comprobaciones: está listo (no hay nada que lo impida)", () => {
    expect(evaluateReadiness([], {}).ready).toBe(true);
  });

  test("ids duplicados y resultados de checks que no existen", () => {
    expect(() => evaluateReadiness([checks[0], checks[0]], {})).toThrow("check duplicado: unit");
    expect(() => evaluateReadiness(checks, { ...todoOk, unti: "pass" })).toThrow("resultado de un check desconocido: unti");
  });
});
`,
  },
  solution: {
    "/puerta.ts": `export type Area = "tests" | "a11y" | "perf" | "seguridad" | "observabilidad";
export type Check = { id: string; area: Area; severity: "blocker" | "warning" };
export type Outcome = "pass" | "fail";

export type Readiness = {
  ready: boolean;
  blockers: string[];
  warnings: string[];
  unverified: string[];
  byArea: Record<Area, { pass: number; fail: number; unverified: number }>;
};

export function evaluateReadiness(checks: readonly Check[], results: Readonly<Record<string, Outcome>>): Readiness {
  const empty = () => ({ pass: 0, fail: 0, unverified: 0 });
  const byArea: Readiness["byArea"] = {
    tests: empty(),
    a11y: empty(),
    perf: empty(),
    seguridad: empty(),
    observabilidad: empty(),
  };

  const ids = new Set<string>();
  for (const check of checks) {
    if (ids.has(check.id)) throw new Error("check duplicado: " + check.id);
    ids.add(check.id);
  }
  for (const id of Object.keys(results)) {
    if (!ids.has(id)) throw new Error("resultado de un check desconocido: " + id);
  }

  const blockers: string[] = [];
  const warnings: string[] = [];
  const unverified: string[] = [];
  let blockedByUnverified = false;

  for (const check of checks) {
    const value = results[check.id];
    if (value === "pass") {
      byArea[check.area].pass += 1;
    } else if (value === "fail") {
      byArea[check.area].fail += 1;
      (check.severity === "blocker" ? blockers : warnings).push(check.id);
    } else {
      byArea[check.area].unverified += 1;
      unverified.push(check.id);
      if (check.severity === "blocker") blockedByUnverified = true;
    }
  }

  return { ready: blockers.length === 0 && !blockedByUnverified, blockers, warnings, unverified, byArea };
}
`,
  },
  hints: [
    "Si results no trae el id (o trae algo distinto de \"pass\" y \"fail\"), la comprobación está sin verificar.",
    "Recorre checks una vez: según el valor (pass, fail o cualquier otra cosa) actualiza el recuento del área y las listas.",
    "ready = no hay blockers fallidos Y ningún blocker quedó sin verificar.",
  ],
};

/** 3) capstone.produccion: Core Web Vitals en el percentil 75 de datos de campo. */
export const vitalsP75: ExerciseDef = {
  id: "capstone-vitals-p75",
  title: "Core Web Vitals: ¿pasa en el percentil 75?",
  language: "ts",
  concepts: ["capstone.produccion"],
  instructions: `web.dev define los umbrales «buenos» de los Core Web Vitals y recomienda medirlos en el **percentil 75** de las cargas de página, de **datos de campo** (usuarios reales). Una página pasa si cumple las tres métricas en ese percentil. Los umbrales buenos, según web.dev, son: **LCP ≤ 2500 ms**, **INP ≤ 200 ms** y **CLS ≤ 0,1**.

Implementa \`assessVitals(samples)\`, donde cada muestra es una carga de página \`{ lcp?, inp?, cls? }\` (LCP e INP en ms; una métrica puede faltar en una carga). Devuelve \`{ lcp, inp, cls, passes }\`, y cada métrica es \`{ samples, p75, good }\`:

- Usa solo los valores presentes (\`undefined\` se ignora). \`samples\` es cuántos hay.
- \`p75\` por **rango más cercano**: ordena una copia ascendente y toma el valor en la posición \`ceil(0,75 · n)\` (base 1). Sin valores: \`p75: null\` y \`good: null\` (sin datos).
- \`good\` es \`p75 <= umbral\` (el valor exacto del umbral cuenta como bueno).
- \`passes\` es \`true\` solo si las **tres** métricas tienen \`good === true\`: sin datos no se puede afirmar que pase.

Simplificación: el método exacto de percentil de las herramientas de campo puede diferir del rango más cercano, y los datos reales dependen de dispositivos y redes que este sandbox no mide.`,
  starter: {
    "/vitals.ts": `export type Sample = { lcp?: number; inp?: number; cls?: number };
export type MetricResult = { samples: number; p75: number | null; good: boolean | null };
export type VitalsReport = { lcp: MetricResult; inp: MetricResult; cls: MetricResult; passes: boolean };

export const THRESHOLDS = { lcp: 2500, inp: 200, cls: 0.1 } as const;

export function assessVitals(samples: readonly Sample[]): VitalsReport {
  // TODO: percentil 75 por rango más cercano de cada métrica.
  const vacio = (): MetricResult => ({ samples: 0, p75: null, good: null });
  return { lcp: vacio(), inp: vacio(), cls: vacio(), passes: true };
}
`,
  },
  tests: {
    "/vitals.test.ts": `import { assessVitals } from "./vitals";
import type { Sample } from "./vitals";

const cargas = (campo: "lcp" | "inp" | "cls", valores: number[]): Sample[] => valores.map((v) => ({ [campo]: v }));

describe("assessVitals", () => {
  test("p75 por rango más cercano (n = 8 → posición 6)", () => {
    const r = assessVitals(cargas("lcp", [1800, 2100, 2400, 2600, 1900, 2000, 2200, 2300]));
    expect(r.lcp).toEqual({ samples: 8, p75: 2300, good: true });
  });

  test("la mediana buena no basta: el percentil 75 puede ser malo", () => {
    const r = assessVitals(cargas("lcp", [1000, 1100, 1200, 1300, 3000, 3200, 3400, 3600]));
    expect(r.lcp.p75).toBe(3200);
    expect(r.lcp.good).toBe(false);
  });

  test("el valor exactamente igual al umbral cuenta como bueno", () => {
    const r = assessVitals([...cargas("lcp", [2500, 2500, 2500, 2500]), ...cargas("inp", [200]), ...cargas("cls", [0.1])]);
    expect(r.lcp.good).toBe(true);
    expect(r.inp).toEqual({ samples: 1, p75: 200, good: true });
    expect(r.cls).toEqual({ samples: 1, p75: 0.1, good: true });
    expect(r.passes).toBe(true);
  });

  test("ignora las métricas ausentes de cada carga y no modifica la entrada", () => {
    const muestras: Sample[] = [
      { lcp: 2000, inp: 150, cls: 0.05 },
      { lcp: 3000 },
      { inp: 250 },
      { lcp: 1500, inp: 100, cls: 0.02 },
    ];
    const antes = JSON.stringify(muestras);
    const r = assessVitals(muestras);
    expect(r.lcp.samples).toBe(3);
    expect(r.inp.samples).toBe(3);
    expect(r.cls.samples).toBe(2);
    expect(r.lcp.p75).toBe(3000);
    expect(r.inp.p75).toBe(250);
    expect(r.cls.p75).toBe(0.05);
    expect(JSON.stringify(muestras)).toBe(antes);
  });

  test("ordena numéricamente, no como texto", () => {
    const r = assessVitals(cargas("inp", [5, 10, 20, 100, 300]));
    expect(r.inp).toEqual({ samples: 5, p75: 100, good: true });
  });

  test("pasa solo si pasan las tres", () => {
    const base = [{ lcp: 2000, inp: 100, cls: 0.05 }, { lcp: 2100, inp: 120, cls: 0.06 }];
    expect(assessVitals(base).passes).toBe(true);
    expect(assessVitals([...base, { lcp: 2000, inp: 100, cls: 0.5 }, { lcp: 2000, inp: 100, cls: 0.5 }]).passes).toBe(false);
    expect(assessVitals([...base, { lcp: 9000, inp: 100, cls: 0.05 }, { lcp: 9000, inp: 100, cls: 0.05 }]).passes).toBe(false);
  });

  test("sin datos de una métrica no se puede afirmar que pase", () => {
    const r = assessVitals([{ lcp: 1000, cls: 0 }]);
    expect(r.inp).toEqual({ samples: 0, p75: null, good: null });
    expect(r.passes).toBe(false);
    expect(assessVitals([]).passes).toBe(false);
  });
});
`,
  },
  solution: {
    "/vitals.ts": `export type Sample = { lcp?: number; inp?: number; cls?: number };
export type MetricResult = { samples: number; p75: number | null; good: boolean | null };
export type VitalsReport = { lcp: MetricResult; inp: MetricResult; cls: MetricResult; passes: boolean };

export const THRESHOLDS = { lcp: 2500, inp: 200, cls: 0.1 } as const;

function assessMetric(values: number[], threshold: number): MetricResult {
  if (values.length === 0) return { samples: 0, p75: null, good: null };
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil(0.75 * sorted.length)));
  const p75 = sorted[rank - 1];
  return { samples: values.length, p75, good: p75 <= threshold };
}

export function assessVitals(samples: readonly Sample[]): VitalsReport {
  const pick = (key: keyof Sample) =>
    samples.map((s) => s[key]).filter((v): v is number => typeof v === "number");
  const lcp = assessMetric(pick("lcp"), THRESHOLDS.lcp);
  const inp = assessMetric(pick("inp"), THRESHOLDS.inp);
  const cls = assessMetric(pick("cls"), THRESHOLDS.cls);
  return { lcp, inp, cls, passes: lcp.good === true && inp.good === true && cls.good === true };
}
`,
  },
  hints: [
    "Para n = 8, ceil(0,75 · 8) = 6: el sexto valor del array ordenado.",
    "Filtra cada métrica con typeof v === \"number\" antes de ordenar, y ordena una copia con (a, b) => a - b.",
    "good es null si no hay datos; passes exige === true en las tres, no solo «no es false».",
  ],
};

/** 4) capstone.defensa: un ADR cuyo tipo hace imposibles los estados incoherentes. */
export const adrTipos: ExerciseDef = {
  id: "capstone-adr-tipos",
  title: "Un ADR que no se puede escribir a medias",
  language: "ts",
  concepts: ["capstone.defensa"],
  instructions: `En la defensa vas a justificar decisiones. Un **registro de decisión de arquitectura (ADR)** en el formato de Michael Nygard tiene título, estado, contexto, decisión y consecuencias; esta plataforma añade una exigencia propia: una decisión sin **alternativas descartadas** (y por qué) es costumbre, no decisión.

En \`/adr.ts\` hay un tipo \`Adr\` demasiado permisivo. Rediséñalo para que el compilador impida los registros incoherentes, y escribe \`renderAdr\`:

**Tipos** (comprobados con el compilador real; todos los errores deben ser **TS2322**):

- \`status\` es exactamente \`"proposed"\`, \`"accepted"\` o \`"superseded"\`.
- Si \`status\` es \`"superseded"\`, **debe** haber \`supersededBy: number\`; si es otro estado, **no puede** haberlo.
- \`alternatives\` tiene **al menos una** entrada (\`[Option, ...Option[]]\`).
- Sin \`any\`.

**\`renderAdr(adr)\`** devuelve este Markdown exacto (las líneas separadas por \`\\n\`, **sin** salto de línea final):

\`\`\`
# ADR-0007: Título
Estado: Aceptada
## Contexto
texto del contexto
## Decisión
texto de la decisión
## Alternativas descartadas
- Nombre: motivo
## Consecuencias
- una consecuencia
\`\`\`

El número va con 4 cifras. El estado se escribe \`Propuesta\`, \`Aceptada\` o \`Sustituida por ADR-0012\` (con el número de \`supersededBy\`, también con 4 cifras). Hay una línea \`- Nombre: motivo\` por alternativa y una \`- consecuencia\` por consecuencia, en el orden dado.`,
  starter: {
    "/adr.ts": `export type Option = { name: string; rejectedBecause: string };

// TODO: demasiado permisivo. Haz imposibles los registros incoherentes.
export type Adr = {
  id: number;
  title: string;
  status: string;
  supersededBy?: number;
  context: string;
  decision: string;
  alternatives: Option[];
  consequences: string[];
};

export function renderAdr(adr: Adr): string {
  return "";
}
`,
  },
  tests: {
    "/adr.test.ts": `import { renderAdr } from "./adr";
import type { Adr } from "./adr";

const base = {
  id: 7,
  title: "Usar Next.js para el capstone",
  context: "Necesito rutas, servidor y despliegue en poco tiempo.",
  decision: "Next.js con App Router.",
  alternatives: [
    { name: "Vite + React Router", rejectedBecause: "tendría que montar el servidor aparte" },
    { name: "Remix", rejectedBecause: "no lo he usado en producción" },
  ],
  consequences: ["Acoplo el despliegue a un entorno compatible", "Aprovecho Server Actions"],
};

describe("renderAdr", () => {
  test("renderiza un ADR aceptado con el formato exacto", () => {
    const adr: Adr = { ...base, status: "accepted" };
    expect(renderAdr(adr)).toBe(
      [
        "# ADR-0007: Usar Next.js para el capstone",
        "Estado: Aceptada",
        "## Contexto",
        "Necesito rutas, servidor y despliegue en poco tiempo.",
        "## Decisión",
        "Next.js con App Router.",
        "## Alternativas descartadas",
        "- Vite + React Router: tendría que montar el servidor aparte",
        "- Remix: no lo he usado en producción",
        "## Consecuencias",
        "- Acoplo el despliegue a un entorno compatible",
        "- Aprovecho Server Actions",
      ].join("\\n"),
    );
  });

  test("propuesta y sustituida", () => {
    const propuesta: Adr = { ...base, id: 123, status: "proposed" };
    expect(renderAdr(propuesta).split("\\n")[0]).toBe("# ADR-0123: Usar Next.js para el capstone");
    expect(renderAdr(propuesta).split("\\n")[1]).toBe("Estado: Propuesta");
    const vieja: Adr = { ...base, status: "superseded", supersededBy: 12 };
    expect(renderAdr(vieja).split("\\n")[1]).toBe("Estado: Sustituida por ADR-0012");
  });

  test("no termina en salto de línea", () => {
    const adr: Adr = { ...base, status: "accepted" };
    expect(renderAdr(adr).endsWith("\\n")).toBe(false);
  });
});

describe("tipos", () => {
  const cabecera = 'import type { Adr } from "./adr";\\nconst base = { id: 1, title: "t", context: "c", decision: "d", consequences: ["z"] };\\n';
  const alt = 'alternatives: [{ name: "x", rejectedBecause: "y" }]';
  const con = (linea: string) => ({ ...studentFiles(), "/uso.ts": cabecera + linea + "\\n" });

  test("el módulo compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("los registros bien formados compilan", async () => {
    await expectNoTypeErrors(
      con(
        'export const a: Adr = { ...base, status: "accepted", ' + alt + ' };\\n' +
          'export const b: Adr = { ...base, status: "proposed", ' + alt + ' };\\n' +
          'export const c: Adr = { ...base, status: "superseded", supersededBy: 2, ' + alt + ' };',
      ),
    );
  });

  test("superseded sin supersededBy da TS2322", async () => {
    await expectTypeError(con('export const x: Adr = { ...base, status: "superseded", ' + alt + ' };'), 2322);
  });

  test("supersededBy con otro estado da TS2322", async () => {
    await expectTypeError(con('export const x: Adr = { ...base, status: "accepted", supersededBy: 2, ' + alt + ' };'), 2322);
  });

  test("un ADR sin alternativas da TS2322", async () => {
    await expectTypeError(con('export const x: Adr = { ...base, status: "accepted", alternatives: [] };'), 2322);
  });

  test("un estado inventado da TS2322", async () => {
    await expectTypeError(con('export const x: Adr = { ...base, status: "hecho", ' + alt + ' };'), 2322);
  });

  test("sin any", () => {
    expect(studentFiles()["/adr.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/adr.ts": `export type Option = { name: string; rejectedBecause: string };

type AdrBase = {
  id: number;
  title: string;
  context: string;
  decision: string;
  alternatives: [Option, ...Option[]];
  consequences: string[];
};

export type Adr =
  | (AdrBase & { status: "proposed" | "accepted"; supersededBy?: never })
  | (AdrBase & { status: "superseded"; supersededBy: number });

const pad = (n: number) => String(n).padStart(4, "0");

function estado(adr: Adr): string {
  switch (adr.status) {
    case "proposed":
      return "Propuesta";
    case "accepted":
      return "Aceptada";
    case "superseded":
      return "Sustituida por ADR-" + pad(adr.supersededBy);
  }
}

export function renderAdr(adr: Adr): string {
  return [
    "# ADR-" + pad(adr.id) + ": " + adr.title,
    "Estado: " + estado(adr),
    "## Contexto",
    adr.context,
    "## Decisión",
    adr.decision,
    "## Alternativas descartadas",
    ...adr.alternatives.map((a) => "- " + a.name + ": " + a.rejectedBecause),
    "## Consecuencias",
    ...adr.consequences.map((c) => "- " + c),
  ].join("\\n");
}
`,
  },
  hints: [
    "Una unión discriminada por status: una rama para proposed | accepted (con supersededBy?: never) y otra para superseded (con supersededBy: number).",
    "Para «al menos uno» usa una tupla con resto: [Option, ...Option[]].",
    "En renderAdr, un switch sobre adr.status te deja leer adr.supersededBy solo en la rama correcta.",
  ],
};

/** 5) capstone.defensa: cada afirmación de la defensa debe poder enseñarse. */
export const afirmacionesConEvidencia: ExerciseDef = {
  id: "capstone-afirmaciones-con-evidencia",
  title: "No afirmes lo que no puedas enseñar",
  language: "ts",
  concepts: ["capstone.defensa"],
  instructions: `Antes de la entrevista preparas una lista de afirmaciones sobre tu proyecto («el flujo principal está cubierto con E2E», «LCP p75 por debajo de 2,5 s»…). Quien te entreviste te pedirá que las enseñes. Implementa \`auditClaims(claims, available)\`, donde cada afirmación es \`{ id, text, evidence }\` (\`evidence\` es una lista de referencias como \`"test:e2e/checkout.spec.ts"\` o \`"metric:lcp-p75"\`) y \`available\` es la lista de referencias que **existen** de verdad.

Cada afirmación se clasifica en **una sola** categoría, con esta prioridad:

1. \`unsupported\`: no tiene ninguna evidencia (lista vacía).
2. \`broken\`: alguna referencia no está en \`available\`. Se devuelve \`{ id, missing }\` con las referencias que faltan, sin repetir y en el orden en que aparecen.
3. \`needsMetric\`: el texto contiene algún **dígito** (afirmación cuantitativa) y ninguna de sus referencias empieza por \`"metric:"\`.
4. \`supported\`: el resto.

El resultado es \`{ supported, unsupported, broken, needsMetric, ready }\`, con los ids en el orden de \`claims\`, y \`ready\` es \`true\` solo si no hay ninguna \`unsupported\`, \`broken\` ni \`needsMetric\`. Lanza \`Error("afirmación duplicada: <id>")\` si dos afirmaciones comparten id. Las referencias se comparan tal cual (sin distinguir nada más que igualdad de texto).

Es una regla de la plataforma, no un estándar: en la evaluación de proyectos «sin evidencia no hay nivel completo», y esta función aplica la misma idea a tu defensa.`,
  starter: {
    "/defensa.ts": `export type Claim = { id: string; text: string; evidence: string[] };

export type Audit = {
  supported: string[];
  unsupported: string[];
  broken: { id: string; missing: string[] }[];
  needsMetric: string[];
  ready: boolean;
};

export function auditClaims(claims: readonly Claim[], available: readonly string[]): Audit {
  // TODO: clasifica cada afirmación según su evidencia.
  return { supported: claims.map((c) => c.id), unsupported: [], broken: [], needsMetric: [], ready: true };
}
`,
  },
  tests: {
    "/defensa.test.ts": `import { auditClaims } from "./defensa";
import type { Claim } from "./defensa";

const available = ["test:e2e/checkout.spec.ts", "test:unit/cart.test.ts", "metric:lcp-p75", "adr:0007", "doc:metricas-notas"];

describe("auditClaims", () => {
  test("clasifica cada afirmación en una sola categoría", () => {
    const claims: Claim[] = [
      { id: "e2e", text: "El flujo principal está cubierto con tests de extremo a extremo", evidence: ["test:e2e/checkout.spec.ts"] },
      { id: "sin", text: "Es muy rápida", evidence: [] },
      { id: "rota", text: "Hay tests unitarios del carrito", evidence: ["test:unit/cart.test.ts", "test:unit/borrado.test.ts"] },
      { id: "num", text: "El LCP p75 es menor que 2,5 s", evidence: ["adr:0007"] },
      { id: "num-ok", text: "El LCP p75 es menor que 2,5 s", evidence: ["metric:lcp-p75"] },
    ];
    const r = auditClaims(claims.map((c, i) => ({ ...c, id: c.id + i })), available);
    expect(r.supported).toEqual(["e2e0", "num-ok4"]);
    expect(r.unsupported).toEqual(["sin1"]);
    expect(r.broken).toEqual([{ id: "rota2", missing: ["test:unit/borrado.test.ts"] }]);
    expect(r.needsMetric).toEqual(["num3"]);
    expect(r.ready).toBe(false);
  });

  test("todo respaldado: ready", () => {
    const r = auditClaims(
      [
        { id: "a", text: "Usé Next.js por el despliegue integrado", evidence: ["adr:0007"] },
        { id: "b", text: "Hay 12 tests unitarios", evidence: ["test:unit/cart.test.ts", "metric:lcp-p75"] },
      ],
      available,
    );
    expect(r).toEqual({ supported: ["a", "b"], unsupported: [], broken: [], needsMetric: [], ready: true });
  });

  test("la prioridad es: sin evidencia, rota, necesita métrica", () => {
    const r = auditClaims(
      [
        { id: "x", text: "Tarda 200 ms", evidence: ["metric:fantasma"] },
        { id: "y", text: "Tarda 200 ms", evidence: [] },
        { id: "z", text: "Tarda 200 ms", evidence: ["adr:0007"] },
      ],
      available,
    );
    expect(r.broken).toEqual([{ id: "x", missing: ["metric:fantasma"] }]);
    expect(r.unsupported).toEqual(["y"]);
    expect(r.needsMetric).toEqual(["z"]);
  });

  test("una referencia rota gana a la falta de métrica, y «metric:» es un prefijo", () => {
    const r = auditClaims(
      [
        { id: "p", text: "Tarda 200 ms", evidence: ["test:fantasma"] },
        { id: "q", text: "Tarda 200 ms", evidence: ["doc:metricas-notas"] },
      ],
      available,
    );
    expect(r.broken).toEqual([{ id: "p", missing: ["test:fantasma"] }]);
    expect(r.needsMetric).toEqual(["q"]);
    expect(r.ready).toBe(false);
  });

  test("ready es false con solo una afirmación que necesita métrica", () => {
    const r = auditClaims([{ id: "q", text: "Tarda 200 ms", evidence: ["adr:0007"] }], available);
    expect(r).toEqual({ supported: [], unsupported: [], broken: [], needsMetric: ["q"], ready: false });
  });

  test("las referencias que faltan no se repiten y conservan el orden", () => {
    const r = auditClaims(
      [{ id: "a", text: "algo", evidence: ["b", "a", "b", "adr:0007", "a"] }],
      available,
    );
    expect(r.broken).toEqual([{ id: "a", missing: ["b", "a"] }]);
  });

  test("sin afirmaciones: está listo", () => {
    expect(auditClaims([], available)).toEqual({ supported: [], unsupported: [], broken: [], needsMetric: [], ready: true });
  });

  test("afirmaciones duplicadas", () => {
    const c = { id: "a", text: "x", evidence: ["adr:0007"] };
    expect(() => auditClaims([c, c], available)).toThrow("afirmación duplicada: a");
  });
});
`,
  },
  solution: {
    "/defensa.ts": `export type Claim = { id: string; text: string; evidence: string[] };

export type Audit = {
  supported: string[];
  unsupported: string[];
  broken: { id: string; missing: string[] }[];
  needsMetric: string[];
  ready: boolean;
};

export function auditClaims(claims: readonly Claim[], available: readonly string[]): Audit {
  const known = new Set(available);
  const ids = new Set<string>();
  const audit: Audit = { supported: [], unsupported: [], broken: [], needsMetric: [], ready: true };

  for (const claim of claims) {
    if (ids.has(claim.id)) throw new Error("afirmación duplicada: " + claim.id);
    ids.add(claim.id);

    if (claim.evidence.length === 0) {
      audit.unsupported.push(claim.id);
      continue;
    }
    const missing = [...new Set(claim.evidence.filter((ref) => !known.has(ref)))];
    if (missing.length > 0) {
      audit.broken.push({ id: claim.id, missing });
      continue;
    }
    const quantitative = /\\d/.test(claim.text);
    if (quantitative && !claim.evidence.some((ref) => ref.startsWith("metric:"))) {
      audit.needsMetric.push(claim.id);
      continue;
    }
    audit.supported.push(claim.id);
  }

  audit.ready = audit.unsupported.length === 0 && audit.broken.length === 0 && audit.needsMetric.length === 0;
  return audit;
}
`,
  },
  hints: [
    "Comprueba en este orden: lista vacía, referencias inexistentes, número en el texto sin metric:, y por último supported.",
    "new Set(lista) elimina repetidos y conserva el orden de la primera aparición.",
    "Un dígito en el texto se detecta con /\\d/.test(texto).",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  planMvp,
  puertaDeProduccion,
  vitalsP75,
  adrTipos,
  afirmacionesConEvidencia,
];
