import type { ExerciseDef } from "@/content/types";

const flex: ExerciseDef = {
  id: "css-flex-reparto-espacio",
  title: "El reparto de espacio de flexbox",
  concepts: ["css.flexbox"],
  instructions:
    "Implementa repartirFlex(items, ancho, { gap = 0 }), que devuelve el tamaño final de cada elemento en el eje principal de un contenedor de flex (una sola línea) que mide `ancho`. Cada item es { basis, grow = 0, shrink = 1, min = 0, max = Infinity }; el tamaño hipotético es basis acotado por min y max. Sigue el algoritmo de la especificación (resolver longitudes flexibles): (1) si la suma de los tamaños hipotéticos más los huecos es menor que ancho, se usa grow; si no, shrink. (2) Congela a su tamaño hipotético los items con factor 0 y, con grow, los de basis mayor que su tamaño hipotético, o con shrink los de basis menor. (3) Bucle mientras queden items sin congelar: espacio libre = ancho - huecos - (tamaño de los congelados + basis de los demás); si la suma de factores de los no congelados es menor que 1, el espacio libre inicial multiplicado por esa suma se usa si su magnitud es menor que la del espacio libre. Con grow, cada item no congelado recibe basis + libre * grow / sumaGrow; con shrink, cada uno recibe basis - |libre| * (shrink*basis) / suma(shrink*basis). Después acota por min/max; la violación total es la suma de (acotado - sin acotar): si es 0 congela todo, si es positiva congela los que violaron el mínimo y si es negativa los que violaron el máximo. Devuelve los tamaños en el orden de entrada.",
  starter: {
    "/flex.js": `export function repartirFlex(items, ancho, { gap = 0 } = {}) {
  // Por ahora cada item mide su basis
  return items.map((item) => item.basis);
}
`,
  },
  tests: {
    "/flex.test.js": `import { repartirFlex } from "./flex";

describe("repartirFlex", () => {
  test("grow reparte el espacio sobrante en proporción al factor", () => {
    const items = [
      { basis: 100, grow: 1 },
      { basis: 100, grow: 1 },
      { basis: 100, grow: 2 },
    ];
    expect(repartirFlex(items, 600)).toEqual([175, 175, 250]);
  });

  test("con grow 0 (el valor por defecto) nada crece", () => {
    expect(repartirFlex([{ basis: 100 }, { basis: 100 }], 500)).toEqual([100, 100]);
  });

  test("flex: 1 (basis 0) da anchos iguales; flex: auto (basis = contenido) conserva la diferencia", () => {
    expect(repartirFlex([{ basis: 0, grow: 1 }, { basis: 0, grow: 1 }], 600)).toEqual([300, 300]);
    expect(repartirFlex([{ basis: 100, grow: 1 }, { basis: 300, grow: 1 }], 600)).toEqual([200, 400]);
  });

  test("shrink se pondera por el tamaño base: los grandes ceden más", () => {
    const [a, b] = repartirFlex([{ basis: 400 }, { basis: 200 }], 400);
    expect(a).toBeCloseTo(266.667, 2);
    expect(b).toBeCloseTo(133.333, 2);
  });

  test("los huecos cuentan para decidir entre grow y shrink", () => {
    // 200 + 200 + 20 de hueco = 420 > 410: falta sitio y cada item cede 5px
    expect(repartirFlex([{ basis: 200 }, { basis: 200 }], 410, { gap: 20 })).toEqual([195, 195]);
  });

  test("un item con shrink 0 no cede", () => {
    expect(repartirFlex([{ basis: 300, shrink: 0 }, { basis: 300 }], 400)).toEqual([300, 100]);
  });

  test("gap resta espacio entre items, no en los bordes", () => {
    const items = [{ basis: 0, grow: 1 }, { basis: 0, grow: 1 }, { basis: 0, grow: 1 }];
    expect(repartirFlex(items, 620, { gap: 10 })).toEqual([200, 200, 200]);
  });

  test("un min violado se congela y el resto se reparte de nuevo", () => {
    const items = [{ basis: 0, grow: 1, min: 300 }, { basis: 0, grow: 1 }];
    expect(repartirFlex(items, 400)).toEqual([300, 100]);
  });

  test("un max violado se congela y el resto se reparte de nuevo", () => {
    const items = [{ basis: 0, grow: 1, max: 100 }, { basis: 0, grow: 1 }];
    expect(repartirFlex(items, 400)).toEqual([100, 300]);
  });

  test("si los factores suman menos de 1 solo se usa esa fracción del espacio", () => {
    expect(repartirFlex([{ basis: 0, grow: 0.25 }], 400)).toEqual([100]);
  });

  test("un item que no cabe ni con min no baja de su mínimo", () => {
    const items = [{ basis: 300, min: 250 }, { basis: 300 }];
    expect(repartirFlex(items, 400)).toEqual([250, 150]);
  });
});
`,
  },
  solution: {
    "/flex.js": `export function repartirFlex(items, ancho, { gap = 0 } = {}) {
  const n = items.length;
  if (n === 0) return [];
  const huecos = gap * (n - 1);
  const it = items.map((i) => ({
    basis: i.basis,
    grow: i.grow ?? 0,
    shrink: i.shrink ?? 1,
    min: i.min ?? 0,
    max: i.max ?? Infinity,
  }));
  const acotar = (x, i) => Math.max(i.min, Math.min(i.max, x));
  const hipotetico = it.map((i) => acotar(i.basis, i));

  const suma = hipotetico.reduce((a, b) => a + b, 0) + huecos;
  const crece = suma < ancho;
  const factor = (i) => (crece ? i.grow : i.shrink);

  const objetivo = it.map((i) => i.basis);
  const congelado = it.map((i, k) => {
    if (factor(i) === 0) return true;
    if (crece && i.basis > hipotetico[k]) return true;
    if (!crece && i.basis < hipotetico[k]) return true;
    return false;
  });
  congelado.forEach((f, k) => {
    if (f) objetivo[k] = hipotetico[k];
  });

  const libre = () =>
    ancho - huecos - it.reduce((s, i, k) => s + (congelado[k] ? objetivo[k] : i.basis), 0);
  const libreInicial = libre();

  while (congelado.some((f) => !f)) {
    let restante = libre();
    const activos = it.map((_, k) => k).filter((k) => !congelado[k]);
    const sumaFactores = activos.reduce((s, k) => s + factor(it[k]), 0);
    if (sumaFactores < 1) {
      const escalado = libreInicial * sumaFactores;
      if (Math.abs(escalado) < Math.abs(restante)) restante = escalado;
    }
    if (restante !== 0) {
      if (crece) {
        for (const k of activos) {
          objetivo[k] = it[k].basis + (restante * it[k].grow) / sumaFactores;
        }
      } else {
        const sumaEscalada = activos.reduce((s, k) => s + it[k].shrink * it[k].basis, 0);
        if (sumaEscalada > 0) {
          for (const k of activos) {
            const parte = (it[k].shrink * it[k].basis) / sumaEscalada;
            objetivo[k] = it[k].basis - Math.abs(restante) * parte;
          }
        }
      }
    }
    let violacion = 0;
    const violaMin = [];
    const violaMax = [];
    for (const k of activos) {
      const antes = objetivo[k];
      const despues = acotar(antes, it[k]);
      objetivo[k] = despues;
      violacion += despues - antes;
      if (despues > antes) violaMin.push(k);
      if (despues < antes) violaMax.push(k);
    }
    if (violacion === 0) activos.forEach((k) => (congelado[k] = true));
    else if (violacion > 0) violaMin.forEach((k) => (congelado[k] = true));
    else violaMax.forEach((k) => (congelado[k] = true));
  }
  return objetivo;
}
`,
  },
  hints: [
    "Empieza por decidir si usarás grow o shrink: compara la suma de tamaños hipotéticos (más los huecos) con el ancho del contenedor.",
    "Guarda en arrays paralelos el tamaño objetivo y si cada item está congelado. En cada vuelta calcula el espacio libre con el tamaño de los congelados y el basis de los demás.",
    "Para shrink, el peso de cada item es shrink * basis (no solo shrink). Tras repartir, acota con min/max, suma las violaciones y congela según su signo; el bucle termina porque cada vuelta congela al menos un item.",
  ],
};

const grid: ExerciseDef = {
  id: "css-grid-resolver-pistas",
  title: "Resolver las pistas de una rejilla con fr, px y auto",
  concepts: ["css.grid"],
  instructions:
    "Implementa resolverPistas(pistas, ancho, gap = 0), que devuelve el ancho de cada columna de un grid de `ancho` píxeles. Cada pista es { tipo: \"px\", valor }, { tipo: \"fr\", valor, min = 0 } o { tipo: \"auto\", contenido }. El tamaño base de una pista px es su valor, el de una fr es su min (como en minmax(min, 1fr); con min 0 es minmax(0, 1fr)) y el de una auto es su contenido (se supone que ya mide lo que su contenido más ancho). Reparte así: (1) el espacio a repartir es ancho menos los huecos (gap entre cada par de pistas) menos el tamaño base de las pistas no flexibles; (2) el tamaño de 1fr es ese espacio entre la suma de los factores fr (si esa suma es menor que 1, se usa 1); (3) si alguna fr obtendría menos que su tamaño base, trátala como no flexible (con su tamaño base) y repite el cálculo; (4) si tras eso sobra espacio positivo, se reparte a partes iguales entre las pistas auto (stretch). Devuelve los tamaños en el orden de entrada.",
  starter: {
    "/pistas.js": `export function resolverPistas(pistas, ancho, gap = 0) {
  // Por ahora devuelve el valor o el contenido de cada pista
  return pistas.map((p) => p.valor ?? p.contenido ?? 0);
}
`,
  },
  tests: {
    "/pistas.test.js": `import { resolverPistas } from "./pistas";

const px = (valor) => ({ tipo: "px", valor });
const fr = (valor, min = 0) => ({ tipo: "fr", valor, min });
const auto = (contenido) => ({ tipo: "auto", contenido });

describe("resolverPistas", () => {
  test("1fr 2fr 100px en 700px", () => {
    expect(resolverPistas([fr(1), fr(2), px(100)], 700)).toEqual([200, 400, 100]);
  });

  test("las pistas fr se reparten el espacio tras las fijas y los huecos", () => {
    const [a, b, c] = resolverPistas([px(200), fr(1), fr(1)], 800, 20);
    expect(a).toBe(200);
    expect(b).toBe(280);
    expect(c).toBe(280);
  });

  test("la suma de las pistas y los huecos llena el ancho cuando hay fr", () => {
    const pistas = [px(100), fr(1), fr(3), px(50)];
    const t = resolverPistas(pistas, 1000, 10);
    expect(t.reduce((a, b) => a + b, 0) + 30).toBeCloseTo(1000, 5);
    expect(t[2]).toBeCloseTo(t[1] * 3, 5);
  });

  test("una fr con min mayor que su parte se vuelve rígida y el resto se reajusta", () => {
    expect(resolverPistas([fr(1, 300), fr(1)], 400)).toEqual([300, 100]);
  });

  test("con min 0 las fr pueden encogerse hasta repartir por igual", () => {
    expect(resolverPistas([fr(1, 0), fr(1, 0)], 400)).toEqual([200, 200]);
  });

  test("si los factores fr suman menos de 1 solo ocupan esa fracción", () => {
    expect(resolverPistas([fr(0.25), fr(0.25)], 400)).toEqual([100, 100]);
  });

  test("sin fr, las pistas auto se reparten el espacio sobrante a partes iguales", () => {
    expect(resolverPistas([auto(100), auto(50)], 400)).toEqual([225, 175]);
    expect(resolverPistas([px(100), auto(100)], 400)).toEqual([100, 300]);
  });

  test("con una fr al lado, la auto se queda en su contenido", () => {
    expect(resolverPistas([auto(80), fr(1)], 400)).toEqual([80, 320]);
  });

  test("si no cabe nada, las pistas no bajan de su tamaño base", () => {
    expect(resolverPistas([px(300), fr(1, 50)], 200)).toEqual([300, 50]);
  });
});
`,
  },
  solution: {
    "/pistas.js": `export function resolverPistas(pistas, ancho, gap = 0) {
  const huecos = gap * Math.max(0, pistas.length - 1);
  const base = pistas.map((p) =>
    p.tipo === "px" ? p.valor : p.tipo === "fr" ? (p.min ?? 0) : p.contenido,
  );
  const tam = [...base];
  const flexible = pistas.map((p) => p.tipo === "fr");

  let fraccion = 0;
  while (flexible.some(Boolean)) {
    const fijas = base.reduce((s, b, k) => s + (flexible[k] ? 0 : b), 0);
    const libre = ancho - huecos - fijas;
    const factores = pistas.reduce((s, p, k) => s + (flexible[k] ? p.valor : 0), 0);
    fraccion = libre / Math.max(1, factores);
    let reiniciar = false;
    pistas.forEach((p, k) => {
      if (flexible[k] && fraccion * p.valor < base[k]) {
        flexible[k] = false;
        reiniciar = true;
      }
    });
    if (!reiniciar) break;
  }
  pistas.forEach((p, k) => {
    if (flexible[k]) tam[k] = fraccion * p.valor;
  });

  const sobra = ancho - huecos - tam.reduce((a, b) => a + b, 0);
  const autos = pistas.map((p, k) => (p.tipo === "auto" ? k : -1)).filter((k) => k >= 0);
  if (sobra > 0 && autos.length > 0) {
    for (const k of autos) tam[k] += sobra / autos.length;
  }
  return tam;
}
`,
  },
  hints: [
    "Calcula primero el tamaño base de cada pista y un array 'flexible' que marque las fr.",
    "El bucle del paso (3) termina porque cada reinicio convierte al menos una pista fr en rígida; si en una vuelta ninguna viola su base, ya tienes la fracción definitiva.",
    "Al terminar, el espacio sobrante es ancho - huecos - suma de tamaños. Solo si es positivo se reparte, y solo entre las pistas auto.",
  ],
};

const auto: ExerciseDef = {
  id: "css-grid-repeat-auto-fit-fill",
  title: "repeat(auto-fit / auto-fill, minmax(...)): cuántas columnas caben",
  concepts: ["css.grid"],
  instructions:
    "Implementa columnasAutoRepeat({ ancho, minimo, gap = 0, modo, items }) para una rejilla equivalente a repeat(modo, minmax(minimo, 1fr)) con `gap`, con modo \"auto-fill\" o \"auto-fit\" y `items` elementos colocados en orden. Devuelve { repeticiones, anchos }. El número de repeticiones es el mayor entero n con n * minimo + (n - 1) * gap <= ancho, y como mínimo 1. Con auto-fill se conservan las n pistas; con auto-fit las pistas vacías (las últimas, si hay menos items que repeticiones) colapsan a 0 y sus huecos desaparecen, así que solo quedan min(n, items) pistas (ninguna si items es 0). Cada pista visible mide (ancho - huecos) / pistasVisibles, pero nunca menos que `minimo`. `anchos` es el array con el ancho de cada pista visible.",
  starter: {
    "/auto-repeat.js": `export function columnasAutoRepeat({ ancho, minimo, gap = 0, modo, items }) {
  // Por ahora, una sola columna
  return { repeticiones: 1, anchos: [ancho] };
}
`,
  },
  tests: {
    "/auto-repeat.test.js": `import { columnasAutoRepeat } from "./auto-repeat";

describe("columnasAutoRepeat", () => {
  test("auto-fill conserva las pistas vacías", () => {
    const r = columnasAutoRepeat({ ancho: 600, minimo: 100, modo: "auto-fill", items: 2 });
    expect(r.repeticiones).toBe(6);
    expect(r.anchos).toEqual([100, 100, 100, 100, 100, 100]);
  });

  test("auto-fit colapsa las pistas vacías y las ocupadas se reparten el ancho", () => {
    const r = columnasAutoRepeat({ ancho: 600, minimo: 100, modo: "auto-fit", items: 2 });
    expect(r.repeticiones).toBe(6);
    expect(r.anchos).toEqual([300, 300]);
  });

  test("con más items que repeticiones los dos modos coinciden", () => {
    const fill = columnasAutoRepeat({ ancho: 600, minimo: 100, modo: "auto-fill", items: 20 });
    const fit = columnasAutoRepeat({ ancho: 600, minimo: 100, modo: "auto-fit", items: 20 });
    expect(fit).toEqual(fill);
  });

  test("el gap cuenta para ver cuántas caben", () => {
    const r = columnasAutoRepeat({ ancho: 220, minimo: 40, gap: 10, modo: "auto-fill", items: 0 });
    expect(r.repeticiones).toBe(4);
    expect(r.anchos).toEqual([47.5, 47.5, 47.5, 47.5]);
  });

  test("el gap se descuenta del ancho al repartir", () => {
    const r = columnasAutoRepeat({ ancho: 620, minimo: 200, gap: 10, modo: "auto-fit", items: 5 });
    expect(r.repeticiones).toBe(3);
    expect(r.anchos).toEqual([200, 200, 200]);
  });

  test("siempre hay al menos una repetición, aunque desborde", () => {
    const r = columnasAutoRepeat({ ancho: 80, minimo: 100, modo: "auto-fill", items: 3 });
    expect(r.repeticiones).toBe(1);
    expect(r.anchos).toEqual([100]);
  });

  test("auto-fit sin items no deja ninguna pista", () => {
    const r = columnasAutoRepeat({ ancho: 600, minimo: 100, modo: "auto-fit", items: 0 });
    expect(r.anchos).toEqual([]);
  });
});
`,
  },
  solution: {
    "/auto-repeat.js": `export function columnasAutoRepeat({ ancho, minimo, gap = 0, modo, items }) {
  const repeticiones = Math.max(1, Math.floor((ancho + gap) / (minimo + gap)));
  const visibles = modo === "auto-fit" ? Math.min(repeticiones, items) : repeticiones;
  if (visibles === 0) return { repeticiones, anchos: [] };
  const reparto = (ancho - gap * (visibles - 1)) / visibles;
  const pista = Math.max(minimo, reparto);
  return { repeticiones, anchos: Array.from({ length: visibles }, () => pista) };
}
`,
  },
  hints: [
    "n * minimo + (n - 1) * gap <= ancho equivale a n <= (ancho + gap) / (minimo + gap).",
    "Los dos modos usan el mismo n; solo cambia cuántas pistas siguen ocupando sitio.",
    "El gap solo aparece entre pistas visibles: con t pistas hay t - 1 huecos.",
  ],
};

const areas: ExerciseDef = {
  id: "css-grid-generar-areas",
  title: "Generar y validar un grid-template-areas",
  concepts: ["css.grid"],
  instructions:
    "Implementa generarGridAreas({ columnas, filas, areas, gap }), que devuelve el CSS del contenedor como una cadena. `areas` es un array de filas, cada una un array de nombres de celda, donde \".\" es una celda vacía. Valida antes de generar: todas las filas deben tener el mismo número de celdas (si no, lanza Error(\"Las filas no tienen el mismo número de celdas\")) y cada área con nombre debe formar un rectángulo (si no, lanza Error('El área \"nombre\" no es rectangular')). El resultado son estas líneas unidas con \"\\n\" y sin salto final: \"display: grid;\", \"grid-template-columns: <columnas>;\", \"grid-template-rows: <filas>;\" (solo si se da filas), \"grid-template-areas:\" seguida de una línea por fila con dos espacios de sangría y el texto entre comillas dobles, con las celdas separadas por un espacio (la última línea termina en \";\"), y \"gap: <gap>;\" (solo si se da gap).",
  starter: {
    "/areas.js": `export function generarGridAreas({ columnas, filas, areas, gap }) {
  // Por ahora no genera nada
  return "";
}
`,
  },
  tests: {
    "/areas.test.js": `import { generarGridAreas } from "./areas";

describe("generarGridAreas", () => {
  test("genera el CSS completo del esqueleto de una página", () => {
    const css = generarGridAreas({
      columnas: "200px 1fr",
      filas: "auto 1fr auto",
      areas: [
        ["cabecera", "cabecera"],
        ["nav", "main"],
        ["pie", "pie"],
      ],
    });
    expect(css).toBe(
      [
        "display: grid;",
        "grid-template-columns: 200px 1fr;",
        "grid-template-rows: auto 1fr auto;",
        "grid-template-areas:",
        '  "cabecera cabecera"',
        '  "nav main"',
        '  "pie pie";',
      ].join("\\n"),
    );
  });

  test("las filas y el gap son opcionales", () => {
    const css = generarGridAreas({
      columnas: "1fr 1fr",
      areas: [["a", "b"]],
      gap: "16px",
    });
    expect(css).toBe(
      ['display: grid;', 'grid-template-columns: 1fr 1fr;', "grid-template-areas:", '  "a b";', "gap: 16px;"].join("\\n"),
    );
  });

  test('"." marca una celda vacía y se conserva', () => {
    const css = generarGridAreas({
      columnas: "150px 1fr",
      areas: [["nav", "main"], [".", "pie"]],
    });
    expect(css).toContain('  ". pie";');
    expect(css).toContain('  "nav main"');
  });

  test("un área puede ocupar varias filas", () => {
    const css = generarGridAreas({
      columnas: "1fr 1fr",
      areas: [["lado", "a"], ["lado", "b"]],
    });
    expect(css).toContain('"lado a"');
    expect(css).toContain('"lado b";');
  });

  test("lanza un error si las filas tienen distinto número de celdas", () => {
    expect(() => generarGridAreas({ columnas: "1fr 1fr", areas: [["a", "b"], ["c"]] })).toThrow(
      "Las filas no tienen el mismo número de celdas",
    );
  });

  test("lanza un error si un área no es rectangular (forma de L)", () => {
    expect(() =>
      generarGridAreas({ columnas: "1fr 1fr", areas: [["a", "a"], ["b", "a"]] }),
    ).toThrow('El área "a" no es rectangular');
  });

  test("lanza un error si un área se reparte en dos bloques separados", () => {
    expect(() =>
      generarGridAreas({ columnas: "1fr 1fr 1fr", areas: [["a", "b", "a"]] }),
    ).toThrow('El área "a" no es rectangular');
  });
});
`,
  },
  solution: {
    "/areas.js": `export function generarGridAreas({ columnas, filas, areas, gap }) {
  const ancho = areas[0] ? areas[0].length : 0;
  if (areas.some((fila) => fila.length !== ancho)) {
    throw new Error("Las filas no tienen el mismo número de celdas");
  }
  const cajas = new Map();
  areas.forEach((fila, r) => {
    fila.forEach((nombre, c) => {
      if (nombre === ".") return;
      const caja = cajas.get(nombre) ?? { r0: r, r1: r, c0: c, c1: c, celdas: 0 };
      caja.r0 = Math.min(caja.r0, r);
      caja.r1 = Math.max(caja.r1, r);
      caja.c0 = Math.min(caja.c0, c);
      caja.c1 = Math.max(caja.c1, c);
      caja.celdas++;
      cajas.set(nombre, caja);
    });
  });
  for (const [nombre, caja] of cajas) {
    const superficie = (caja.r1 - caja.r0 + 1) * (caja.c1 - caja.c0 + 1);
    if (superficie !== caja.celdas) {
      throw new Error('El área "' + nombre + '" no es rectangular');
    }
  }
  const lineas = ["display: grid;", "grid-template-columns: " + columnas + ";"];
  if (filas) lineas.push("grid-template-rows: " + filas + ";");
  lineas.push("grid-template-areas:");
  areas.forEach((fila, r) => {
    const cierre = r === areas.length - 1 ? ";" : "";
    lineas.push('  "' + fila.join(" ") + '"' + cierre);
  });
  if (gap) lineas.push("gap: " + gap + ";");
  return lineas.join("\\n");
}
`,
  },
  hints: [
    "Para cada nombre guarda la fila y columna mínimas y máximas y cuántas celdas tiene. Si el rectángulo que las envuelve tiene más superficie que celdas, no es rectangular.",
    "Ignora \".\" al calcular los rectángulos, pero consérvala al escribir la fila.",
    "Construye un array de líneas y únelo con \"\\n\"; solo la última línea de áreas lleva punto y coma.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [flex, grid, auto, areas];
