import type { ExerciseDef } from "@/content/types";

export const expandirMatriz: ExerciseDef = {
  id: "ci-expandir-matriz",
  title: "Expandir una matriz de GitHub Actions",
  language: "ts",
  concepts: ["tools.ci"],
  instructions:
    "El CI debe probar la librería en varios sistemas y versiones de Node. Implementa `expandMatrix(matrix)`, que recibe el contenido de `strategy.matrix` ya convertido a objeto y devuelve la lista de combinaciones (una por job). Es un modelo simplificado de la documentación de GitHub Actions. Las claves de los ejes son todas excepto `include` y `exclude`. (1) El punto de partida es el producto cartesiano de los ejes, con el primer eje como el que varía más despacio (`{os:[a,b], node:[1,2]}` da a1, a2, b1, b2). (2) Primero se aplica `exclude`: se elimina toda combinación que coincida con TODAS las claves de una entrada de `exclude` (la entrada puede nombrar solo algunos ejes). (3) Después se procesa cada entrada de `include`, en orden: si hay combinaciones originales (las del paso 2) cuyos valores en los ejes que la entrada nombra coinciden con los de la entrada, se añaden a cada una de ellas las claves de la entrada que NO son ejes (pueden sobrescribir valores añadidos por un `include` anterior, nunca los originales); si no hay ninguna, la entrada se añade como una combinación nueva al final. Las combinaciones creadas por un `include` no se vuelven a tocar. Una matriz sin ejes devuelve solo las combinaciones nuevas que añadan los `include`. Si el resultado supera 256 combinaciones, lanza un `Error` (GitHub Actions admite como máximo 256 jobs por matriz).",
  starter: {
    "/matriz.ts": `export type Combo = Record<string, string | number | boolean>;
export type Matrix = Record<string, unknown> & { include?: Combo[]; exclude?: Combo[] };

export function expandMatrix(matrix: Matrix): Combo[] {
  return [];
}
`,
  },
  tests: {
    "/matriz.test.ts": `import { expandMatrix } from "./matriz";

describe("expandMatrix", () => {
  test("producto cartesiano con el primer eje como el más lento", () => {
    expect(expandMatrix({ os: ["ubuntu", "windows"], node: [20, 22] })).toEqual([
      { os: "ubuntu", node: 20 },
      { os: "ubuntu", node: 22 },
      { os: "windows", node: 20 },
      { os: "windows", node: 22 },
    ]);
  });

  test("exclude elimina las combinaciones que coinciden con todas sus claves (puede nombrar solo un eje)", () => {
    const out = expandMatrix({
      os: ["ubuntu", "windows", "macos"],
      node: [20, 22],
      exclude: [{ os: "windows", node: 20 }, { os: "macos" }],
    });
    expect(out).toEqual([
      { os: "ubuntu", node: 20 },
      { os: "ubuntu", node: 22 },
      { os: "windows", node: 22 },
    ]);
  });

  test("include con claves nuevas se añade a todas las combinaciones que coinciden", () => {
    const out = expandMatrix({
      os: ["ubuntu", "windows"],
      node: [20, 22],
      include: [{ os: "ubuntu", experimental: true }, { coverage: true }],
    });
    expect(out).toEqual([
      { os: "ubuntu", node: 20, experimental: true, coverage: true },
      { os: "ubuntu", node: 22, experimental: true, coverage: true },
      { os: "windows", node: 20, coverage: true },
      { os: "windows", node: 22, coverage: true },
    ]);
  });

  test("un include posterior puede sobrescribir lo añadido por uno anterior, nunca un valor original", () => {
    const out = expandMatrix({
      os: ["ubuntu", "windows"],
      include: [{ color: "verde" }, { os: "windows", color: "rosa" }],
    });
    expect(out).toEqual([
      { os: "ubuntu", color: "verde" },
      { os: "windows", color: "rosa" },
    ]);
  });

  test("un include que no encaja con ninguna combinación crea una nueva al final", () => {
    const out = expandMatrix({
      os: ["ubuntu"],
      node: [22],
      include: [{ os: "ubuntu", node: 24 }, { fruta: "banana" }],
    });
    expect(out).toEqual([
      { os: "ubuntu", node: 22, fruta: "banana" },
      { os: "ubuntu", node: 24 },
    ]);
  });

  test("include se procesa después de exclude y puede volver a añadir lo excluido", () => {
    const out = expandMatrix({
      os: ["ubuntu", "windows"],
      exclude: [{ os: "windows" }],
      include: [{ os: "windows" }],
    });
    expect(out).toEqual([{ os: "ubuntu" }, { os: "windows" }]);
  });

  test("sin ejes solo quedan las combinaciones de include", () => {
    expect(expandMatrix({ include: [{ a: 1 }, { b: 2 }] })).toEqual([{ a: 1 }, { b: 2 }]);
    expect(expandMatrix({})).toEqual([]);
  });

  test("no admite más de 256 combinaciones", () => {
    const eje = (n: number) => Array.from({ length: n }, (_, i) => i);
    expect(expandMatrix({ a: eje(16), b: eje(16) })).toHaveLength(256);
    expect(() => expandMatrix({ a: eje(16), b: eje(17) })).toThrow();
  });
});
`,
  },
  solution: {
    "/matriz.ts": `export type Combo = Record<string, string | number | boolean>;
export type Matrix = Record<string, unknown> & { include?: Combo[]; exclude?: Combo[] };

const MAX = 256;

export function expandMatrix(matrix: Matrix): Combo[] {
  const { include = [], exclude = [], ...ejes } = matrix;
  const nombres = Object.keys(ejes);
  let combos: Combo[] = nombres.length > 0 ? [{}] : [];
  for (const nombre of nombres) {
    const valores = ejes[nombre] as (string | number | boolean)[];
    combos = combos.flatMap((c) => valores.map((v) => ({ ...c, [nombre]: v })));
    if (combos.length > MAX) throw new Error("La matriz supera " + MAX + " combinaciones");
  }
  combos = combos.filter((c) => !exclude.some((e) => Object.entries(e).every(([k, v]) => c[k] === v)));
  const originales = combos;
  const nuevas: Combo[] = [];
  for (const entrada of include) {
    const nombradosEje = Object.keys(entrada).filter((k) => nombres.includes(k));
    const extras = Object.entries(entrada).filter(([k]) => !nombres.includes(k));
    const coinciden = originales.filter((c) => nombradosEje.every((k) => c[k] === entrada[k]));
    if (coinciden.length > 0) {
      for (const c of coinciden) Object.assign(c, Object.fromEntries(extras));
    } else {
      nuevas.push({ ...entrada });
    }
  }
  const out = [...originales, ...nuevas];
  if (out.length > MAX) throw new Error("La matriz supera " + MAX + " combinaciones");
  return out;
}
`,
  },
  hints: [
    "Construye el producto cartesiano eje a eje con flatMap.",
    "Separa las claves de cada include en las que son ejes (para decidir si encaja) y las que no (las que se añaden).",
    "Un include que nombra un valor de eje que no existe no encaja con nada: crea una combinación nueva.",
  ],
};

const tipoJob = `export type Job = { id: string; needs?: string[]; if?: "always" | "failure" };
export type Plan = { waves: string[][]; skipped: string[]; failed: string[] };
`;

export const planificarJobs: ExerciseDef = {
  id: "ci-planificar-jobs",
  title: "Evaluar el grafo needs: orden y jobs saltados",
  language: "ts",
  concepts: ["tools.ci"],
  instructions:
    "Un job falla en el CI: ¿qué corre y qué se salta? Implementa `planJobs(jobs, failing)`, un modelo simplificado de `needs` y `if` de GitHub Actions. Cada job tiene `id`, `needs` opcional (ids de los jobs de los que depende) y `if` opcional: sin `if` el job solo corre si TODOS sus `needs` terminaron con éxito (el `success()` implícito); con `\"always\"` corre cuando sus `needs` han terminado, sea cual sea el resultado, incluso saltados; con `\"failure\"` corre solo si algún antepasado (transitivo) FALLÓ. Un job que corre falla si su id está en `failing`; si no, tiene éxito; un job que no corre queda saltado. Un job sin `needs` y sin `if` siempre corre. Devuelve `{ waves, skipped, failed }`: `waves` agrupa los jobs que corren por profundidad en el grafo (profundidad 0 = sin `needs`; si no, 1 + la mayor profundidad de sus `needs`, cuenten o no como ejecutados) en orden ascendente, omitiendo las olas vacías y manteniendo el orden de declaración dentro de cada ola; `skipped` y `failed` van en orden de declaración. Lanza un `Error` si un `needs` apunta a un job que no existe o si hay un ciclo.",
  starter: {
    "/jobs.ts": `${tipoJob}
export function planJobs(jobs: Job[], failing: string[] = []): Plan {
  return { waves: [], skipped: [], failed: [] };
}
`,
  },
  tests: {
    "/jobs.test.ts": `import { planJobs, type Job } from "./jobs";

const pipeline: Job[] = [
  { id: "lint" },
  { id: "typecheck" },
  { id: "test" },
  { id: "build", needs: ["lint", "typecheck", "test"] },
  { id: "e2e", needs: ["build"] },
  { id: "deploy", needs: ["e2e"] },
];

describe("planJobs", () => {
  test("sin fallos, todo corre por olas", () => {
    expect(planJobs(pipeline)).toEqual({
      waves: [["lint", "typecheck", "test"], ["build"], ["e2e"], ["deploy"]],
      skipped: [],
      failed: [],
    });
  });

  test("si falla un job, sus dependientes (directos e indirectos) se saltan", () => {
    expect(planJobs(pipeline, ["typecheck"])).toEqual({
      waves: [["lint", "typecheck", "test"]],
      skipped: ["build", "e2e", "deploy"],
      failed: ["typecheck"],
    });
  });

  test("los jobs independientes no se detienen unos a otros", () => {
    const plan = planJobs(pipeline, ["lint", "test"]);
    expect(plan.waves).toEqual([["lint", "typecheck", "test"]]);
    expect(plan.failed).toEqual(["lint", "test"]);
  });

  test("un fallo tardío salta solo lo que viene después", () => {
    expect(planJobs(pipeline, ["e2e"])).toEqual({
      waves: [["lint", "typecheck", "test"], ["build"], ["e2e"]],
      skipped: ["deploy"],
      failed: ["e2e"],
    });
  });

  test("if: always corre aunque sus needs fallen o se hayan saltado", () => {
    const jobs: Job[] = [...pipeline, { id: "notificar", needs: ["deploy"], if: "always" }];
    const plan = planJobs(jobs, ["typecheck"]);
    expect(plan.waves).toEqual([["lint", "typecheck", "test"], ["notificar"]]);
    expect(plan.skipped).toEqual(["build", "e2e", "deploy"]);
    expect(planJobs(jobs).waves.at(-1)).toEqual(["notificar"]);
  });

  test("if: failure solo corre si algún antepasado falló", () => {
    const jobs: Job[] = [...pipeline, { id: "informe", needs: ["e2e"], if: "failure" }];
    expect(planJobs(jobs).skipped).toEqual(["informe"]);
    const conFallo = planJobs(jobs, ["test"]);
    expect(conFallo.waves).toEqual([["lint", "typecheck", "test"], ["informe"]]);
    expect(conFallo.skipped).toEqual(["build", "e2e", "deploy"]);
  });

  test("la profundidad es la mayor de sus needs (rombo)", () => {
    const jobs: Job[] = [{ id: "a" }, { id: "b", needs: ["a"] }, { id: "c", needs: ["a", "b"] }];
    expect(planJobs(jobs).waves).toEqual([["a"], ["b"], ["c"]]);
  });

  test("un job sin needs y sin if siempre corre", () => {
    expect(planJobs([{ id: "a" }], ["a"])).toEqual({ waves: [["a"]], skipped: [], failed: ["a"] });
    expect(planJobs([])).toEqual({ waves: [], skipped: [], failed: [] });
  });

  test("lanza con needs desconocido o con ciclos", () => {
    expect(() => planJobs([{ id: "a", needs: ["x"] }])).toThrow();
    expect(() => planJobs([{ id: "a", needs: ["b"] }, { id: "b", needs: ["a"] }])).toThrow();
  });
});
`,
  },
  solution: {
    "/jobs.ts": `${tipoJob}
export function planJobs(jobs: Job[], failing: string[] = []): Plan {
  const porId = new Map(jobs.map((j) => [j.id, j]));
  for (const j of jobs) {
    for (const n of j.needs ?? []) {
      if (!porId.has(n)) throw new Error("needs desconocido: " + n);
    }
  }
  const profundidad = new Map<string, number>();
  const visitando = new Set<string>();
  const medir = (id: string): number => {
    const ya = profundidad.get(id);
    if (ya !== undefined) return ya;
    if (visitando.has(id)) throw new Error("Ciclo en needs: " + id);
    visitando.add(id);
    const needs = porId.get(id)!.needs ?? [];
    const d = needs.length === 0 ? 0 : 1 + Math.max(...needs.map(medir));
    visitando.delete(id);
    profundidad.set(id, d);
    return d;
  };
  for (const j of jobs) medir(j.id);

  const antepasados = (id: string, vistos = new Set<string>()): Set<string> => {
    for (const n of porId.get(id)!.needs ?? []) {
      if (!vistos.has(n)) {
        vistos.add(n);
        antepasados(n, vistos);
      }
    }
    return vistos;
  };

  const estado = new Map<string, "success" | "failed" | "skipped">();
  const orden = [...jobs].sort((a, b) => profundidad.get(a.id)! - profundidad.get(b.id)!);
  for (const j of orden) {
    const needs = j.needs ?? [];
    let corre: boolean;
    if (j.if === "always") corre = true;
    else if (j.if === "failure") corre = [...antepasados(j.id)].some((a) => estado.get(a) === "failed");
    else corre = needs.every((n) => estado.get(n) === "success");
    estado.set(j.id, !corre ? "skipped" : failing.includes(j.id) ? "failed" : "success");
  }

  const waves: string[][] = [];
  for (const j of jobs) {
    if (estado.get(j.id) === "skipped") continue;
    const d = profundidad.get(j.id)!;
    waves[d] ??= [];
    waves[d].push(j.id);
  }
  return {
    waves: waves.filter((w) => w !== undefined),
    skipped: jobs.filter((j) => estado.get(j.id) === "skipped").map((j) => j.id),
    failed: jobs.filter((j) => estado.get(j.id) === "failed").map((j) => j.id),
  };
}
`,
  },
  hints: [
    "Calcula primero la profundidad de cada job con recursión y detecta ciclos con un conjunto de 'visitando'.",
    "Procesa los jobs por profundidad creciente para que sus needs ya tengan estado.",
    "Para failure, recorre todos los antepasados, no solo los needs directos.",
  ],
};

const tipoWorkflow = `export type Step = { name?: string; uses?: string; run?: string; with?: Record<string, string> };
export type WorkflowJob = {
  uses?: string;
  permissions?: string | Record<string, string>;
  steps?: Step[];
};
export type Workflow = {
  on: string | string[] | Record<string, unknown>;
  permissions?: string | Record<string, string>;
  jobs: Record<string, WorkflowJob>;
};
export type Finding = { rule: string; where: string };
`;

export const auditarWorkflow: ExerciseDef = {
  id: "ci-auditar-workflow",
  title: "Comprobar permisos y acciones sin fijar en un workflow",
  language: "ts",
  concepts: ["tools.ci"],
  instructions:
    "Revisando un PR que toca `.github/workflows/`, quieres un comprobador automático de los errores de seguridad más habituales. Implementa `auditWorkflow(workflow)` sobre un workflow ya convertido a objeto (modelo simplificado) y devuelve la lista de hallazgos `{ rule, where }`. Reglas: (1) `permisos-ausentes`: si el workflow NO declara `permissions` en el nivel superior, se informa de cada job que tampoco lo declara (where `jobs.<id>`); (2) `permisos-amplios`: `permissions: \"write-all\"` en el nivel superior (where `permissions`) o en un job (where `jobs.<id>.permissions`), o un permiso con valor `\"write\"` en el nivel superior (where `permissions`, una sola vez); (3) `accion-sin-fijar`: cada `uses` (en un paso: where `jobs.<id>.steps[<i>]`; en un job que llama a un workflow reutilizable: where `jobs.<id>`) cuya referencia no sea un SHA de 40 caracteres hexadecimales en minúscula (se ignoran las rutas locales que empiezan por `./` y las que empiezan por `docker://`; un `uses` sin `@` también se informa); (4) `pr-target-con-checkout-del-pr`: si el workflow se dispara con `pull_request_target` (`on` puede ser un string, una lista o un objeto con claves de eventos) y un paso usa `actions/checkout` con `with.ref` que contiene `github.event.pull_request.head` o `github.head_ref` (where del paso); (5) `inyeccion-en-run`: un paso con `run` que contiene `${{ github.event.` o `${{ github.head_ref` (where del paso). Orden de los hallazgos: primero los del nivel superior del workflow; después, por cada job en orden de declaración: sus hallazgos de job (`permisos-ausentes`, `permisos-amplios`, `accion-sin-fijar` del job, en ese orden) y luego los de sus pasos en orden, y para cada paso: `accion-sin-fijar`, `pr-target-con-checkout-del-pr`, `inyeccion-en-run`. Un workflow sin problemas devuelve `[]`.",
  starter: {
    "/auditar.ts": `${tipoWorkflow}
export function auditWorkflow(workflow: Workflow): Finding[] {
  return [];
}
`,
  },
  tests: {
    "/auditar.test.ts": `import { auditWorkflow, type Workflow } from "./auditar";

const SHA = "a".repeat(40);
const lista = (w: Workflow) => auditWorkflow(w).map((f) => f.rule + " @ " + f.where);

describe("auditWorkflow", () => {
  test("un workflow correcto no da hallazgos", () => {
    const w: Workflow = {
      on: ["pull_request"],
      permissions: { contents: "read" },
      jobs: {
        check: {
          steps: [
            { uses: "actions/checkout@" + SHA },
            { uses: "./.github/actions/preparar" },
            { uses: "docker://alpine:3.20" },
            { run: "pnpm test" },
          ],
        },
      },
    };
    expect(auditWorkflow(w)).toEqual([]);
  });

  test("permisos ausentes: un hallazgo por cada job sin permissions propio", () => {
    const w: Workflow = {
      on: "push",
      jobs: { a: { steps: [] }, b: { permissions: { contents: "read" }, steps: [] }, c: {} },
    };
    expect(lista(w)).toEqual(["permisos-ausentes @ jobs.a", "permisos-ausentes @ jobs.c"]);
  });

  test("si hay permissions en el nivel superior no se exige en cada job", () => {
    expect(auditWorkflow({ on: "push", permissions: {}, jobs: { a: { steps: [] } } })).toEqual([]);
  });

  test("permisos amplios: write-all en workflow o job, o write a nivel de workflow", () => {
    expect(lista({ on: "push", permissions: "write-all", jobs: { a: {} } })).toEqual(["permisos-amplios @ permissions"]);
    expect(
      lista({ on: "push", permissions: { contents: "write", issues: "write" }, jobs: { a: {} } }),
    ).toEqual(["permisos-amplios @ permissions"]);
    expect(lista({ on: "push", permissions: "read-all", jobs: { a: { permissions: "write-all" } } })).toEqual([
      "permisos-amplios @ jobs.a.permissions",
    ]);
  });

  test("acciones sin fijar a un SHA completo, en pasos y en workflows reutilizables", () => {
    const w: Workflow = {
      on: "push",
      permissions: {},
      jobs: {
        a: {
          steps: [
            { uses: "actions/checkout@v4" },
            { uses: "actions/setup-node@" + SHA },
            { uses: "pnpm/action-setup" },
            { uses: "actions/cache@" + "a".repeat(39) },
            { uses: "x/y@" + "A".repeat(40) },
          ],
        },
        b: { uses: "org/repo/.github/workflows/ci.yml@main" },
      },
    };
    expect(lista(w)).toEqual([
      "accion-sin-fijar @ jobs.a.steps[0]",
      "accion-sin-fijar @ jobs.a.steps[2]",
      "accion-sin-fijar @ jobs.a.steps[3]",
      "accion-sin-fijar @ jobs.a.steps[4]",
      "accion-sin-fijar @ jobs.b",
    ]);
  });

  test("pull_request_target con checkout del código del PR", () => {
    const paso = { uses: "actions/checkout@" + SHA, with: { ref: "\${{ github.event.pull_request.head.sha }}" } };
    const base = { permissions: {}, jobs: { a: { steps: [paso] } } };
    expect(lista({ on: "pull_request_target", ...base })).toEqual(["pr-target-con-checkout-del-pr @ jobs.a.steps[0]"]);
    expect(lista({ on: ["push", "pull_request_target"], ...base })).toEqual(["pr-target-con-checkout-del-pr @ jobs.a.steps[0]"]);
    expect(lista({ on: { pull_request_target: { types: ["opened"] } }, ...base })).toEqual([
      "pr-target-con-checkout-del-pr @ jobs.a.steps[0]",
    ]);
    expect(lista({ on: "pull_request", ...base })).toEqual([]);
    expect(
      lista({ on: "pull_request_target", permissions: {}, jobs: { a: { steps: [{ uses: "actions/checkout@" + SHA }] } } }),
    ).toEqual([]);
  });

  test("inyección: expresiones del evento dentro de run", () => {
    const w: Workflow = {
      on: "pull_request",
      permissions: {},
      jobs: {
        a: {
          steps: [
            { run: 'echo "\${{ github.event.pull_request.title }}"' },
            { run: "echo \\"\${{ github.head_ref }}\\"" },
            { run: "echo $TITULO", with: {} },
            { run: "echo \${{ github.sha }}" },
          ],
        },
      },
    };
    expect(lista(w)).toEqual(["inyeccion-en-run @ jobs.a.steps[0]", "inyeccion-en-run @ jobs.a.steps[1]"]);
  });

  test("orden: nivel superior, después cada job (job y luego pasos), y por paso las reglas en orden", () => {
    const w: Workflow = {
      on: "pull_request_target",
      permissions: "write-all",
      jobs: {
        a: {
          steps: [
            { uses: "actions/checkout@v4", with: { ref: "\${{ github.head_ref }}" }, run: 'echo "\${{ github.event.pull_request.title }}"' },
          ],
        },
        b: { permissions: "write-all", uses: "o/r/.github/workflows/x.yml@v1" },
      },
    };
    expect(lista(w)).toEqual([
      "permisos-amplios @ permissions",
      "accion-sin-fijar @ jobs.a.steps[0]",
      "pr-target-con-checkout-del-pr @ jobs.a.steps[0]",
      "inyeccion-en-run @ jobs.a.steps[0]",
      "permisos-amplios @ jobs.b.permissions",
      "accion-sin-fijar @ jobs.b",
    ]);
  });
});

describe("tipos", () => {
  test("compila con tipos estrictos y sin any explícito", async () => {
    await expectNoTypeErrors(studentFiles());
    expect(studentFiles()["/auditar.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/auditar.ts": `${tipoWorkflow}
const SHA = /^[0-9a-f]{40}$/;

function eventos(on: Workflow["on"]): string[] {
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on;
  return Object.keys(on);
}

function sinFijar(uses: string): boolean {
  if (uses.startsWith("./") || uses.startsWith("docker://")) return false;
  const i = uses.lastIndexOf("@");
  return i === -1 || !SHA.test(uses.slice(i + 1));
}

export function auditWorkflow(workflow: Workflow): Finding[] {
  const out: Finding[] = [];
  const top = workflow.permissions;
  if (top === "write-all" || (typeof top === "object" && Object.values(top).includes("write"))) {
    out.push({ rule: "permisos-amplios", where: "permissions" });
  }
  const targetPr = eventos(workflow.on).includes("pull_request_target");
  for (const [id, job] of Object.entries(workflow.jobs)) {
    if (top === undefined && job.permissions === undefined) out.push({ rule: "permisos-ausentes", where: "jobs." + id });
    if (job.permissions === "write-all") out.push({ rule: "permisos-amplios", where: "jobs." + id + ".permissions" });
    if (job.uses !== undefined && sinFijar(job.uses)) out.push({ rule: "accion-sin-fijar", where: "jobs." + id });
    (job.steps ?? []).forEach((paso, i) => {
      const where = "jobs." + id + ".steps[" + i + "]";
      if (paso.uses !== undefined && sinFijar(paso.uses)) out.push({ rule: "accion-sin-fijar", where });
      const ref = paso.with?.ref ?? "";
      if (
        targetPr &&
        paso.uses?.startsWith("actions/checkout") &&
        (ref.includes("github.event.pull_request.head") || ref.includes("github.head_ref"))
      ) {
        out.push({ rule: "pr-target-con-checkout-del-pr", where });
      }
      if (paso.run !== undefined && (paso.run.includes("\${{ github.event.") || paso.run.includes("\${{ github.head_ref"))) {
        out.push({ rule: "inyeccion-en-run", where });
      }
    });
  }
  return out;
}
`,
  },
  hints: [
    "Normaliza 'on' a una lista de nombres de evento antes de buscar pull_request_target.",
    "Un SHA completo se reconoce con /^[0-9a-f]{40}$/ aplicado a lo que hay tras la última '@'.",
    "Respeta el orden descrito: nivel superior, luego cada job y sus pasos.",
  ],
};

export const ejercicios = [expandirMatriz, planificarJobs, auditarWorkflow] as const;
