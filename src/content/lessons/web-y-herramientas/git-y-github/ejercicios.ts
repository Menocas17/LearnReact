import type { ExerciseDef } from "@/content/types";


const grafo: ExerciseDef = {
  id: "git-grafo-alcanzables",
  title: "git log: qué commits son alcanzables desde una rama",
  concepts: ["tools.git"],
  instructions:
    "Un repositorio es un grafo: `padres` es un objeto `{ idCommit: [idsDeSusPadres] }`. Implementa `alcanzables(padres, punta)`, que devuelve (ordenados alfabéticamente) el commit `punta` y todos sus ancestros, y `logRango(padres, excluir, incluir)`, que imita `git log excluir..incluir`: los commits alcanzables desde `incluir` que NO son alcanzables desde `excluir`, también ordenados. Un merge tiene dos padres, así que hay que seguirlos todos sin visitar dos veces el mismo commit. Si un id no existe en `padres`, lanza un Error.",
  starter: {
    "/grafo.js": `export function alcanzables(padres, punta) {
  return [punta];
}

export function logRango(padres, excluir, incluir) {
  return alcanzables(padres, incluir);
}
`,
  },
  tests: {
    "/grafo.test.js": `import { alcanzables, logRango } from "./grafo";

const padres = { A: [], B: ["A"], C: ["B"], D: ["B"], E: ["D"] };
// M es un merge de C y E
const conMerge = { ...padres, M: ["C", "E"] };

describe("alcanzables", () => {
  test("incluye la punta y todos sus ancestros, ordenados", () => {
    expect(alcanzables(padres, "E")).toEqual(["A", "B", "D", "E"]);
    expect(alcanzables(padres, "C")).toEqual(["A", "B", "C"]);
  });

  test("el commit raíz solo se alcanza a sí mismo", () => {
    expect(alcanzables(padres, "A")).toEqual(["A"]);
  });

  test("sigue los dos padres de un merge sin repetir commits", () => {
    expect(alcanzables(conMerge, "M")).toEqual(["A", "B", "C", "D", "E", "M"]);
  });

  test("lanza un error con un commit desconocido", () => {
    expect(() => alcanzables(padres, "Z")).toThrow();
  });
});

describe("logRango (excluir..incluir)", () => {
  test("main..feature son los commits que solo tiene feature", () => {
    expect(logRango(padres, "C", "E")).toEqual(["D", "E"]);
  });

  test("feature..main son los que solo tiene main", () => {
    expect(logRango(padres, "E", "C")).toEqual(["C"]);
  });

  test("si no hay nada nuevo, el rango queda vacío", () => {
    expect(logRango(padres, "E", "B")).toEqual([]);
    expect(logRango(padres, "C", "C")).toEqual([]);
  });

  test("tras un merge, la rama fusionada ya no aporta commits", () => {
    expect(logRango(conMerge, "M", "E")).toEqual([]);
    expect(logRango(conMerge, "C", "M")).toEqual(["D", "E", "M"]);
  });
});
`,
  },
  solution: {
    "/grafo.js": `export function alcanzables(padres, punta) {
  const vistos = new Set();
  const pendientes = [punta];
  while (pendientes.length > 0) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    if (!(id in padres)) throw new Error("Commit desconocido: " + id);
    vistos.add(id);
    pendientes.push(...padres[id]);
  }
  return [...vistos].sort();
}

export function logRango(padres, excluir, incluir) {
  const fuera = new Set(alcanzables(padres, excluir));
  return alcanzables(padres, incluir).filter((id) => !fuera.has(id));
}
`,
  },
  hints: [
    "Un recorrido con una lista de pendientes y un Set de vistos recorre el grafo una sola vez por commit (y no se queda en bucle aunque haya merges).",
    "Comprueba `id in padres` antes de leer padres[id] para poder lanzar el error.",
    "logRango es una resta de conjuntos: alcanzables(incluir) menos alcanzables(excluir).",
  ],
};

const tipoMerge: ExerciseDef = {
  id: "git-tipo-de-merge",
  title: "¿Fast-forward o merge commit? Ancestro común y tipo de fusión",
  concepts: ["tools.git"],
  instructions:
    "Con el mismo grafo `padres`, implementa `ancestroComun(padres, a, b)`: el mejor ancestro común, es decir, el commit alcanzable desde ambos que no sea ancestro de otro commit común (un commit cuenta como ancestro de sí mismo; devuelve `null` si no hay ninguno; si hubiera varios candidatos, el primero por orden alfabético). Y `tipoDeMerge(padres, actual, otra)` para `git merge otra` estando en `actual`: `\"al día\"` si `otra` ya es ancestro de `actual`, `\"fast-forward\"` si `actual` es ancestro de `otra` (Git solo mueve el puntero) y `\"merge commit\"` si las historias han divergido (hace falta una fusión a tres bandas).",
  starter: {
    "/merge.js": `function alcanzables(padres, punta) {
  const vistos = new Set();
  const pendientes = [punta];
  while (pendientes.length > 0) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    vistos.add(id);
    pendientes.push(...padres[id]);
  }
  return vistos;
}

export function ancestroComun(padres, a, b) {
  return null;
}

export function tipoDeMerge(padres, actual, otra) {
  return "merge commit";
}
`,
  },
  tests: {
    "/merge.test.js": `import { ancestroComun, tipoDeMerge } from "./merge";

//   A <- B <- C <- F      main = C, hotfix = F
//        \\
//         D <- E          feature = E
const padres = { A: [], B: ["A"], C: ["B"], F: ["C"], D: ["B"], E: ["D"], Z: [] };

describe("ancestroComun", () => {
  test("ramas divergentes: el punto donde se separaron", () => {
    expect(ancestroComun(padres, "C", "E")).toBe("B");
    expect(ancestroComun(padres, "F", "E")).toBe("B");
  });

  test("si uno es ancestro del otro, es el propio ancestro", () => {
    expect(ancestroComun(padres, "C", "F")).toBe("C");
    expect(ancestroComun(padres, "F", "C")).toBe("C");
  });

  test("un commit consigo mismo", () => {
    expect(ancestroComun(padres, "E", "E")).toBe("E");
  });

  test("historias sin relación no tienen ancestro común", () => {
    expect(ancestroComun(padres, "Z", "E")).toBeNull();
  });

  test("elige el más reciente, no el más antiguo", () => {
    expect(ancestroComun(padres, "D", "C")).toBe("B");
    expect(ancestroComun(padres, "E", "D")).toBe("D");
  });
});

describe("tipoDeMerge", () => {
  test("fast-forward cuando la rama actual es ancestro de la otra", () => {
    expect(tipoDeMerge(padres, "C", "F")).toBe("fast-forward");
    expect(tipoDeMerge(padres, "B", "E")).toBe("fast-forward");
  });

  test("merge commit cuando las historias divergieron", () => {
    expect(tipoDeMerge(padres, "C", "E")).toBe("merge commit");
    expect(tipoDeMerge(padres, "E", "F")).toBe("merge commit");
  });

  test("al día cuando no hay nada que traer", () => {
    expect(tipoDeMerge(padres, "F", "C")).toBe("al día");
    expect(tipoDeMerge(padres, "C", "C")).toBe("al día");
  });
});
`,
  },
  solution: {
    "/merge.js": `function alcanzables(padres, punta) {
  const vistos = new Set();
  const pendientes = [punta];
  while (pendientes.length > 0) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    vistos.add(id);
    pendientes.push(...padres[id]);
  }
  return vistos;
}

export function ancestroComun(padres, a, b) {
  const deA = alcanzables(padres, a);
  const comunes = [...alcanzables(padres, b)].filter((id) => deA.has(id));
  const mejores = comunes.filter(
    (c) => !comunes.some((otro) => otro !== c && alcanzables(padres, otro).has(c)),
  );
  return mejores.sort()[0] ?? null;
}

export function tipoDeMerge(padres, actual, otra) {
  if (alcanzables(padres, actual).has(otra)) return "al día";
  if (alcanzables(padres, otra).has(actual)) return "fast-forward";
  return "merge commit";
}
`,
  },
  hints: [
    "Los ancestros comunes son la intersección de lo alcanzable desde a y desde b.",
    "El mejor es el que NO es ancestro de otro común: descarta cada común que sea alcanzable desde otro común distinto.",
    "tipoDeMerge se reduce a dos preguntas de alcanzabilidad: ¿está `otra` bajo `actual`? ¿está `actual` bajo `otra`?",
  ],
};

const status: ExerciseDef = {
  id: "git-status-simulado",
  title: "git status a partir de tres áreas",
  concepts: ["tools.git"],
  instructions:
    "Modelamos el repositorio con tres objetos `{ ruta: contenido }`: el último commit (`head`), el área de preparación (`index`) y el directorio de trabajo (`trabajo`). Implementa `estado(head, index, trabajo)` que devuelve `{ staged, noStaged, sinSeguimiento }`. `staged` compara head con index (\"Changes to be committed\"): cada entrada es `{ ruta, cambio }` con cambio `\"nuevo\"`, `\"modificado\"` o `\"borrado\"`. `noStaged` compara index con trabajo solo para rutas que están en el index (\"Changes not staged for commit\"): `\"modificado\"` o `\"borrado\"`. `sinSeguimiento` son las rutas del trabajo que no están en el index. Todo ordenado por ruta. Implementa también `arbolLimpio(...)`: `true` si las tres listas están vacías.",
  starter: {
    "/status.js": `export function estado(head, index, trabajo) {
  return { staged: [], noStaged: [], sinSeguimiento: [] };
}

export function arbolLimpio(head, index, trabajo) {
  return true;
}
`,
  },
  tests: {
    "/status.test.js": `import { estado, arbolLimpio } from "./status";

describe("estado", () => {
  test("un archivo nuevo sin preparar es 'sin seguimiento'", () => {
    const r = estado({ "a.js": "1" }, { "a.js": "1" }, { "a.js": "1", "nota.txt": "x" });
    expect(r).toEqual({ staged: [], noStaged: [], sinSeguimiento: ["nota.txt"] });
  });

  test("git add lo mueve a staged como 'nuevo'", () => {
    const r = estado({ "a.js": "1" }, { "a.js": "1", "b.js": "1" }, { "a.js": "1", "b.js": "1" });
    expect(r).toEqual({ staged: [{ ruta: "b.js", cambio: "nuevo" }], noStaged: [], sinSeguimiento: [] });
  });

  test("modificado sin preparar", () => {
    const r = estado({ "a.js": "1" }, { "a.js": "1" }, { "a.js": "2" });
    expect(r.noStaged).toEqual([{ ruta: "a.js", cambio: "modificado" }]);
    expect(r.staged).toEqual([]);
  });

  test("el mismo archivo puede estar preparado y además modificado después", () => {
    const r = estado({ "a.js": "1" }, { "a.js": "2" }, { "a.js": "3" });
    expect(r.staged).toEqual([{ ruta: "a.js", cambio: "modificado" }]);
    expect(r.noStaged).toEqual([{ ruta: "a.js", cambio: "modificado" }]);
  });

  test("borrado del disco sin preparar frente a borrado preparado (git rm)", () => {
    const sinPreparar = estado({ "a.js": "1" }, { "a.js": "1" }, {});
    expect(sinPreparar.noStaged).toEqual([{ ruta: "a.js", cambio: "borrado" }]);
    expect(sinPreparar.staged).toEqual([]);
    const preparado = estado({ "a.js": "1" }, {}, {});
    expect(preparado.staged).toEqual([{ ruta: "a.js", cambio: "borrado" }]);
    expect(preparado.noStaged).toEqual([]);
    expect(preparado.sinSeguimiento).toEqual([]);
  });

  test("las listas salen ordenadas por ruta", () => {
    const r = estado({}, { "z.js": "1", "b.js": "1" }, { "z.js": "1", "b.js": "1", "m.txt": "1", "c.txt": "1" });
    expect(r.staged.map((e) => e.ruta)).toEqual(["b.js", "z.js"]);
    expect(r.sinSeguimiento).toEqual(["c.txt", "m.txt"]);
  });
});

describe("arbolLimpio", () => {
  test("true cuando las tres áreas coinciden", () => {
    const t = { "a.js": "1", "b.js": "2" };
    expect(arbolLimpio(t, t, t)).toBe(true);
  });

  test("false con cualquier diferencia", () => {
    expect(arbolLimpio({ "a.js": "1" }, { "a.js": "1" }, { "a.js": "2" })).toBe(false);
    expect(arbolLimpio({ "a.js": "1" }, { "a.js": "2" }, { "a.js": "2" })).toBe(false);
    expect(arbolLimpio({ "a.js": "1" }, { "a.js": "1" }, { "a.js": "1", "x": "1" })).toBe(false);
  });
});
`,
  },
  solution: {
    "/status.js": `function cambiosEntre(antes, despues) {
  const rutas = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].sort();
  const cambios = [];
  for (const ruta of rutas) {
    if (!(ruta in antes)) cambios.push({ ruta, cambio: "nuevo" });
    else if (!(ruta in despues)) cambios.push({ ruta, cambio: "borrado" });
    else if (antes[ruta] !== despues[ruta]) cambios.push({ ruta, cambio: "modificado" });
  }
  return cambios;
}

export function estado(head, index, trabajo) {
  const staged = cambiosEntre(head, index);
  const noStaged = cambiosEntre(index, trabajo).filter((c) => c.cambio !== "nuevo");
  const sinSeguimiento = Object.keys(trabajo)
    .filter((ruta) => !(ruta in index))
    .sort();
  return { staged, noStaged, sinSeguimiento };
}

export function arbolLimpio(head, index, trabajo) {
  const e = estado(head, index, trabajo);
  return e.staged.length === 0 && e.noStaged.length === 0 && e.sinSeguimiento.length === 0;
}
`,
  },
  hints: [
    "Compara dos mapas con una función auxiliar que devuelva nuevo / borrado / modificado para cada ruta de la unión de claves.",
    "staged = comparar(head, index). noStaged = comparar(index, trabajo) sin los 'nuevo' (esos son archivos sin seguimiento, no cambios).",
    "Para sinSeguimiento no hace falta comparar contenidos: basta con rutas del trabajo que no estén en el index.",
  ],
};

const conflicto: ExerciseDef = {
  id: "git-resolver-conflicto",
  title: "Resolver marcadores de conflicto",
  concepts: ["tools.git"],
  instructions:
    "Cuando un merge no puede combinar dos cambios, Git deja en el archivo un bloque `<<<<<<< HEAD` (tu rama), `=======` y `>>>>>>> rama` (la que traes). Implementa `hayConflicto(texto)` (¿queda alguna línea que empiece por `<<<<<<<`, sea exactamente `=======` o empiece por `>>>>>>>`?) y `resolver(texto, eleccion)`, que quita los marcadores y deja: con `\"nuestra\"` solo el lado de HEAD; con `\"suya\"` solo el de la otra rama; con `\"ambas\"` primero el de HEAD y luego el otro. Puede haber varios bloques; el texto fuera de los bloques no se toca (y se conserva el salto de línea final). Si un bloque queda sin cerrar, lanza un Error; si `eleccion` no es una de las tres, también.",
  starter: {
    "/conflicto.js": `export function hayConflicto(texto) {
  return false;
}

export function resolver(texto, eleccion) {
  return texto;
}
`,
  },
  tests: {
    "/conflicto.test.js": `import { hayConflicto, resolver } from "./conflicto";

const texto = [
  "const tema = {",
  "<<<<<<< HEAD",
  '  fondo: "azul",',
  "=======",
  '  fondo: "rojo",',
  '  borde: "negro",',
  ">>>>>>> feature/tema",
  "};",
  "",
].join("\\n");

describe("hayConflicto", () => {
  test("detecta los marcadores", () => {
    expect(hayConflicto(texto)).toBe(true);
  });

  test("un texto limpio no tiene conflicto", () => {
    expect(hayConflicto("const a = 1;\\nconst b = 2;\\n")).toBe(false);
  });

  test("una línea de igual largo dentro de otro texto no cuenta", () => {
    expect(hayConflicto("titulo\\n=========\\nfin")).toBe(false);
  });
});

describe("resolver", () => {
  test("nuestra: se queda con el lado de HEAD", () => {
    expect(resolver(texto, "nuestra")).toBe('const tema = {\\n  fondo: "azul",\\n};\\n');
  });

  test("suya: se queda con el lado de la otra rama", () => {
    expect(resolver(texto, "suya")).toBe('const tema = {\\n  fondo: "rojo",\\n  borde: "negro",\\n};\\n');
  });

  test("ambas: HEAD primero y la otra rama después", () => {
    expect(resolver(texto, "ambas")).toBe(
      'const tema = {\\n  fondo: "azul",\\n  fondo: "rojo",\\n  borde: "negro",\\n};\\n',
    );
  });

  test("resuelve varios bloques", () => {
    const dos = ["a", "<<<<<<< HEAD", "1", "=======", "2", ">>>>>>> x", "b", "<<<<<<< HEAD", "3", "=======", "4", ">>>>>>> x", "c"].join("\\n");
    expect(resolver(dos, "nuestra")).toBe("a\\n1\\nb\\n3\\nc");
    expect(resolver(dos, "suya")).toBe("a\\n2\\nb\\n4\\nc");
    expect(hayConflicto(resolver(dos, "ambas"))).toBe(false);
  });

  test("sin conflictos devuelve el texto igual", () => {
    expect(resolver("a\\nb\\n", "nuestra")).toBe("a\\nb\\n");
  });

  test("lanza un error con un bloque sin cerrar o una elección inválida", () => {
    expect(() => resolver("<<<<<<< HEAD\\nx\\n=======\\ny", "nuestra")).toThrow();
    expect(() => resolver(texto, "ninguna")).toThrow();
  });
});
`,
  },
  solution: {
    "/conflicto.js": `const ABRE = "<<<<<<<";
const SEPARA = "=======";
const CIERRA = ">>>>>>>";

export function hayConflicto(texto) {
  return texto
    .split("\\n")
    .some((l) => l.startsWith(ABRE) || l === SEPARA || l.startsWith(CIERRA));
}

export function resolver(texto, eleccion) {
  if (!["nuestra", "suya", "ambas"].includes(eleccion)) throw new Error("Elección no válida: " + eleccion);
  const salida = [];
  let zona = "fuera";
  for (const linea of texto.split("\\n")) {
    if (linea.startsWith(ABRE)) {
      zona = "nuestra";
    } else if (linea === SEPARA && zona === "nuestra") {
      zona = "suya";
    } else if (linea.startsWith(CIERRA) && zona === "suya") {
      zona = "fuera";
    } else if (zona === "fuera" || eleccion === "ambas" || eleccion === zona) {
      salida.push(linea);
    }
  }
  if (zona !== "fuera") throw new Error("Conflicto sin cerrar");
  return salida.join("\\n");
}
`,
  },
  hints: [
    "Recorre el texto línea a línea con una variable `zona` que vale \"fuera\", \"nuestra\" o \"suya\"; los marcadores cambian de zona y no se copian.",
    "Una línea se copia si estás fuera de un bloque, o si la elección coincide con la zona (o es \"ambas\").",
    "Al terminar el recorrido, si `zona` no es \"fuera\" quedó un bloque abierto.",
  ],
};

const prFusionable: ExerciseDef = {
  id: "github-pr-fusionable",
  title: "¿Se puede fusionar esta PR?",
  concepts: ["tools.github"],
  instructions:
    "Tras el #912 el equipo protegió `main`. Implementa dos funciones. `mergeBlockers(pr, reglas)` devuelve la lista de motivos que impiden fusionar una PR, en este orden fijo y sin duplicados: `\"borrador\"` si `pr.borrador` (un borrador nunca se puede fusionar); si `reglas.aprobaciones > 0`: `\"cambios-solicitados\"` si `pr.cambiosSolicitados` y `\"aprobaciones\"` si `pr.aprobaciones < reglas.aprobaciones`; un `\"check:<nombre>\"` por cada nombre de `reglas.checks` (puede faltar) cuyo estado en `pr.checks` no sea exactamente `\"success\"` (fallo, `\"pending\"` o ausente); `\"rama-desactualizada\"` si `reglas.actualizada` y `pr.detrasDeBase`; y `\"conversaciones\"` si `reglas.conversaciones` y `pr.conversacionesSinResolver > 0`. Una lista vacía significa que se puede fusionar. `mergeResult(commits, metodo, { numero })` devuelve cómo queda la rama base según el método: `{ added, mergeCommit, preservesShas, linear }`. `\"merge\"` conserva los commits (`added` son sus `sha`) y añade `\"merge-<numero>\"`; `\"squash\"` los combina en un único commit `\"squash-<numero>\"` (ninguno si no había commits); `\"rebase\"` añade cada commit con SHA nuevo (`sha + \"'\"`) sin commit de fusión y descartando los que tienen `vacio: true`; cualquier otro método lanza `Error(\"Método desconocido: …\")`. `linear` es `false` solo en `merge`; `preservesShas` es `true` solo en `merge`. Simplificaciones respecto a GitHub real: no hay roles ni permisos (administradores que se saltan reglas, listas de bypass), las revisiones se resumen en un número y un booleano, no se modelan las aprobaciones obsoletas ni las colas de fusión, y los SHA nuevos son nombres inventados.",
  starter: {
    "/pr.js": `export function mergeBlockers(pr, reglas) {
  const motivos = [];
  if (pr.aprobaciones < reglas.aprobaciones) motivos.push("aprobaciones");
  for (const nombre of reglas.checks ?? []) {
    if (!pr.checks?.[nombre]) motivos.push("check:" + nombre);
  }
  return motivos;
}

export function mergeResult(commits, metodo, { numero }) {
  const shas = commits.map((c) => c.sha);
  return { added: shas, mergeCommit: false, preservesShas: true, linear: true };
}
`,
  },
  tests: {
    "/pr.test.js": `import { mergeBlockers, mergeResult } from "./pr";

const reglas = {
  aprobaciones: 2,
  checks: ["build", "test"],
  actualizada: true,
  conversaciones: true,
};

const lista = {
  borrador: false,
  aprobaciones: 2,
  cambiosSolicitados: false,
  checks: { build: "success", test: "success", lint: "failure" },
  detrasDeBase: false,
  conversacionesSinResolver: 0,
};

describe("mergeBlockers", () => {
  test("una PR que cumple todo está lista (un check no requerido no bloquea)", () => {
    expect(mergeBlockers(lista, reglas)).toEqual([]);
  });

  test("un borrador no se puede fusionar", () => {
    expect(mergeBlockers({ ...lista, borrador: true }, reglas)).toEqual(["borrador"]);
    expect(mergeBlockers({ ...lista, borrador: true }, {})).toEqual(["borrador"]);
  });

  test("faltan aprobaciones", () => {
    expect(mergeBlockers({ ...lista, aprobaciones: 1 }, reglas)).toEqual(["aprobaciones"]);
  });

  test("solicitar cambios bloquea solo si el repositorio exige aprobaciones", () => {
    const pr = { ...lista, cambiosSolicitados: true };
    expect(mergeBlockers(pr, reglas)).toEqual(["cambios-solicitados"]);
    expect(mergeBlockers(pr, { ...reglas, aprobaciones: 0 })).toEqual([]);
  });

  test("cada check requerido debe estar en success: fallo, pendiente o ausente bloquean", () => {
    const pr = { ...lista, checks: { build: "pending" } };
    expect(mergeBlockers(pr, reglas)).toEqual(["check:build", "check:test"]);
    expect(mergeBlockers({ ...lista, checks: { build: "success", test: "failure" } }, reglas)).toEqual(["check:test"]);
  });

  test("rama desactualizada solo bloquea si la regla la exige", () => {
    const pr = { ...lista, detrasDeBase: true };
    expect(mergeBlockers(pr, reglas)).toEqual(["rama-desactualizada"]);
    expect(mergeBlockers(pr, { ...reglas, actualizada: false })).toEqual([]);
  });

  test("conversaciones sin resolver solo bloquean si la regla las exige", () => {
    const pr = { ...lista, conversacionesSinResolver: 3 };
    expect(mergeBlockers(pr, reglas)).toEqual(["conversaciones"]);
    expect(mergeBlockers(pr, { ...reglas, conversaciones: false })).toEqual([]);
  });

  test("sin reglas solo bloquea el borrador", () => {
    const pr = { ...lista, aprobaciones: 0, checks: {}, detrasDeBase: true, conversacionesSinResolver: 5 };
    expect(mergeBlockers(pr, {})).toEqual([]);
  });

  test("devuelve todos los motivos, en un orden fijo", () => {
    const pr = {
      borrador: true,
      aprobaciones: 0,
      cambiosSolicitados: true,
      checks: { build: "failure" },
      detrasDeBase: true,
      conversacionesSinResolver: 1,
    };
    expect(mergeBlockers(pr, reglas)).toEqual([
      "borrador",
      "cambios-solicitados",
      "aprobaciones",
      "check:build",
      "check:test",
      "rama-desactualizada",
      "conversaciones",
    ]);
  });
});

describe("mergeResult", () => {
  const commits = [
    { sha: "a1", vacio: false },
    { sha: "b2", vacio: true },
    { sha: "c3", vacio: false },
  ];

  test("merge commit: conserva los commits y añade uno de fusión", () => {
    expect(mergeResult(commits, "merge", { numero: 42 })).toEqual({
      added: ["a1", "b2", "c3", "merge-42"],
      mergeCommit: true,
      preservesShas: true,
      linear: false,
    });
  });

  test("squash: todos los commits se combinan en uno", () => {
    expect(mergeResult(commits, "squash", { numero: 42 })).toEqual({
      added: ["squash-42"],
      mergeCommit: false,
      preservesShas: false,
      linear: true,
    });
  });

  test("rebase: cada commit se añade con un SHA nuevo y se descartan los vacíos", () => {
    expect(mergeResult(commits, "rebase", { numero: 42 })).toEqual({
      added: ["a1'", "c3'"],
      mergeCommit: false,
      preservesShas: false,
      linear: true,
    });
  });

  test("un método desconocido lanza un error", () => {
    expect(() => mergeResult(commits, "fast-forward", { numero: 1 })).toThrow("Método desconocido");
  });
});
`,
  },
  solution: {
    "/pr.js": `export function mergeBlockers(pr, reglas) {
  const motivos = [];
  if (pr.borrador) motivos.push("borrador");
  if (reglas.aprobaciones > 0) {
    if (pr.cambiosSolicitados) motivos.push("cambios-solicitados");
    if (pr.aprobaciones < reglas.aprobaciones) motivos.push("aprobaciones");
  }
  for (const nombre of reglas.checks ?? []) {
    if (pr.checks?.[nombre] !== "success") motivos.push("check:" + nombre);
  }
  if (reglas.actualizada && pr.detrasDeBase) motivos.push("rama-desactualizada");
  if (reglas.conversaciones && pr.conversacionesSinResolver > 0) motivos.push("conversaciones");
  return motivos;
}

export function mergeResult(commits, metodo, { numero }) {
  const shas = commits.map((c) => c.sha);
  if (metodo === "merge") {
    return { added: [...shas, "merge-" + numero], mergeCommit: true, preservesShas: true, linear: false };
  }
  if (metodo === "squash") {
    return { added: commits.length === 0 ? [] : ["squash-" + numero], mergeCommit: false, preservesShas: false, linear: true };
  }
  if (metodo === "rebase") {
    return {
      added: commits.filter((c) => !c.vacio).map((c) => c.sha + "'"),
      mergeCommit: false,
      preservesShas: false,
      linear: true,
    };
  }
  throw new Error("Método desconocido: " + metodo);
}
`,
  },
  hints: [
    "Empuja los motivos a un array en el mismo orden en que los enumera el enunciado y devuélvelo al final.",
    "`pr.checks?.[nombre] !== \"success\"` cubre de una vez el fallo, el pendiente y el check ausente.",
    "En `mergeResult`, un `if` por método y un `throw` al final; en `rebase`, filtra los commits vacíos antes de transformar el SHA."
  ],
};

export const ejercicios: readonly ExerciseDef[] = [grafo, tipoMerge, status, conflicto, prFusionable];
