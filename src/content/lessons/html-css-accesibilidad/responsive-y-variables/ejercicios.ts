import type { ExerciseDef } from "@/content/types";

export const mediaQueries: ExerciseDef = {
  id: "resp-media-queries",
  title: "Qué media queries aplican y qué regla gana",
  concepts: ["css.responsive", "css.cascada"],
  instructions:
    "Modelamos las media queries con JavaScript. (1) parseCondition(texto) convierte una condición como \"(min-width: 40rem)\" en { type: \"min\", px: 640 }. Acepta min-width y max-width con unidades px, em y rem; em y rem valen 16 px (el tamaño de fuente inicial habitual del navegador). Acepta decimales (\"1.5rem\") y espacios dentro de los paréntesis. Si el texto no encaja, lanza un Error. (2) matches(texto, ancho) dice si la condición se cumple para un ancho de viewport en px: min-width y max-width son inclusivos. (3) resolveStyles(ancho, reglas) recibe reglas { query, props } en el orden del código (query es null para una regla sin media query) y devuelve las propiedades finales: aplican las reglas cuya condición se cumple y, como las media queries no suben la especificidad, la que aparece después gana.",
  starter: {
    "/media.js": `const REM = 16;

export function parseCondition(texto) {
  // TODO: extrae min/max y el valor, y conviértelo a px
  return { type: "min", px: 0 };
}

export function matches(texto, ancho) {
  // TODO: usa parseCondition
  return true;
}

export function resolveStyles(ancho, reglas) {
  // TODO: aplica las reglas en orden; la última que coincide gana
  return {};
}
`,
  },
  tests: {
    "/media.test.js": `import { parseCondition, matches, resolveStyles } from "./media";

describe("parseCondition", () => {
  test("convierte rem a px", () => {
    expect(parseCondition("(min-width: 40rem)")).toEqual({ type: "min", px: 640 });
  });

  test("admite px, em y max-width", () => {
    expect(parseCondition("(max-width: 600px)")).toEqual({ type: "max", px: 600 });
    expect(parseCondition("(min-width: 30em)")).toEqual({ type: "min", px: 480 });
  });

  test("admite decimales y espacios", () => {
    expect(parseCondition("(  min-width:1.5rem )")).toEqual({ type: "min", px: 24 });
  });

  test("lanza con condiciones que no entiende", () => {
    expect(() => parseCondition("(orientation: landscape)")).toThrow();
    expect(() => parseCondition("(min-width: 40vw)")).toThrow();
  });
});

describe("matches", () => {
  test("min-width y max-width son inclusivos", () => {
    expect(matches("(min-width: 40rem)", 640)).toBe(true);
    expect(matches("(min-width: 40rem)", 639)).toBe(false);
    expect(matches("(max-width: 600px)", 600)).toBe(true);
    expect(matches("(max-width: 600px)", 601)).toBe(false);
  });
});

describe("resolveStyles", () => {
  const mobileFirst = [
    { query: null, props: { columns: 1, padding: "1rem" } },
    { query: "(min-width: 40rem)", props: { columns: 2 } },
    { query: "(min-width: 64rem)", props: { columns: 3, padding: "2rem" } },
  ];

  test("en móvil solo aplica la base", () => {
    expect(resolveStyles(390, mobileFirst)).toEqual({ columns: 1, padding: "1rem" });
  });

  test("cada breakpoint añade y sobrescribe", () => {
    expect(resolveStyles(800, mobileFirst)).toEqual({ columns: 2, padding: "1rem" });
    expect(resolveStyles(1280, mobileFirst)).toEqual({ columns: 3, padding: "2rem" });
  });

  test("una media query escrita antes de la regla base pierde (misma especificidad)", () => {
    const alReves = [
      { query: "(min-width: 40rem)", props: { padding: "2rem" } },
      { query: null, props: { padding: "1rem" } },
    ];
    expect(resolveStyles(1000, alReves)).toEqual({ padding: "1rem" });
  });

  test("no muta las reglas", () => {
    const reglas = [{ query: null, props: { a: 1 } }, { query: "(max-width: 600px)", props: { a: 2 } }];
    resolveStyles(300, reglas);
    expect(reglas[0].props).toEqual({ a: 1 });
  });
});
`,
  },
  solution: {
    "/media.js": `const REM = 16;

export function parseCondition(texto) {
  const m = /^\\(\\s*(min|max)-width\\s*:\\s*(\\d+(?:\\.\\d+)?)(px|em|rem)\\s*\\)$/.exec(texto.trim());
  if (!m) throw new Error("Condición no soportada: " + texto);
  const valor = Number(m[2]);
  return { type: m[1], px: m[3] === "px" ? valor : valor * REM };
}

export function matches(texto, ancho) {
  const { type, px } = parseCondition(texto);
  return type === "min" ? ancho >= px : ancho <= px;
}

export function resolveStyles(ancho, reglas) {
  const resultado = {};
  for (const regla of reglas) {
    if (regla.query === null || matches(regla.query, ancho)) {
      Object.assign(resultado, regla.props);
    }
  }
  return resultado;
}
`,
  },
  hints: [
    "Una expresión regular con grupos para min|max, el número y la unidad te da todo lo necesario. Para px no hay que convertir; para em y rem, multiplica por 16.",
    "matches no necesita volver a parsear a mano: llama a parseCondition y compara el ancho con px según type, con >= y <= (los límites son inclusivos).",
    "Para resolveStyles, recorre las reglas en orden y copia con Object.assign las props de las que coinciden en un objeto nuevo: así la última gana sin comparar nada más.",
  ],
};

export const clampFluido: ExerciseDef = {
  id: "resp-clamp-fluido",
  title: "Calcular clamp() para un ancho",
  concepts: ["css.responsive"],
  instructions:
    "El navegador resuelve clamp(mín, preferido, máx) como max(mín, min(preferido, máx)). Implementa clampValue(min, preferido, max) con esa definición y clampAt(ancho, { min, vw, offset = 0, max }), que calcula en px el valor de algo como clamp(16px, 2.5vw + 4px, 32px) para un ancho de viewport: el preferido es vw * ancho / 100 + offset. Cuando el mínimo es mayor que el máximo, el resultado es el mínimo (se sigue de la definición).",
  starter: {
    "/clamp.js": `export function clampValue(min, preferido, max) {
  // TODO: max(min, min(preferido, max))
  return preferido;
}

export function clampAt(ancho, { min, vw, offset = 0, max }) {
  // TODO: el preferido es vw * ancho / 100 + offset
  return clampValue(min, vw, max);
}
`,
  },
  tests: {
    "/clamp.test.js": `import { clampValue, clampAt } from "./clamp";

describe("clampValue", () => {
  test("devuelve el preferido si cae dentro del rango", () => {
    expect(clampValue(16, 20, 32)).toBe(20);
  });

  test("sube al mínimo y baja al máximo", () => {
    expect(clampValue(16, 8, 32)).toBe(16);
    expect(clampValue(16, 50, 32)).toBe(32);
  });

  test("con mínimo mayor que el máximo gana el mínimo", () => {
    expect(clampValue(40, 50, 20)).toBe(40);
    expect(clampValue(40, 10, 20)).toBe(40);
  });
});

describe("clampAt", () => {
  const titulo = { min: 16, vw: 2.5, max: 32 };

  test("en móvil se queda en el mínimo", () => {
    expect(clampAt(320, titulo)).toBe(16);
  });

  test("en anchos intermedios es fluido", () => {
    expect(clampAt(800, titulo)).toBe(20);
    expect(clampAt(1000, titulo)).toBe(25);
  });

  test("en pantallas grandes se queda en el máximo", () => {
    expect(clampAt(2000, titulo)).toBe(32);
  });

  test("suma el desplazamiento al valor en vw", () => {
    expect(clampAt(800, { min: 16, vw: 2.5, offset: 4, max: 32 })).toBe(24);
    expect(clampAt(2000, { min: 16, vw: 2.5, offset: 4, max: 32 })).toBe(32);
  });
});
`,
  },
  solution: {
    "/clamp.js": `export function clampValue(min, preferido, max) {
  return Math.max(min, Math.min(preferido, max));
}

export function clampAt(ancho, { min, vw, offset = 0, max }) {
  return clampValue(min, (vw * ancho) / 100 + offset, max);
}
`,
  },
  hints: [
    "Math.min(preferido, max) aplica el tope y Math.max(min, …) aplica el suelo. El orden importa: el mínimo se aplica el último.",
    "1vw es el 1 % del ancho del viewport: vw * ancho / 100 da los px de «2.5vw».",
  ],
};

export const variablesCss: ExerciseDef = {
  id: "resp-variables-css",
  title: "Resolver var() con herencia y generar un tema",
  concepts: ["css.variables"],
  instructions:
    "Un nodo es { vars?: { \"--nombre\": valor }, parent?: nodo }. (1) resolve(nodo, valor) sustituye cada var(--x) o var(--x, fallback) de la cadena valor tal como lo hace el navegador para ese nodo: la variable se busca en el nodo y en sus ancestros (herencia), gana la declaración más cercana, y el fallback —todo lo que sigue a la primera coma, comas incluidas— solo se usa si la variable no existe o es inválida. Los var() anidados (en fallbacks o en el valor de otra variable) también se resuelven; un valor de variable se resuelve en el nodo donde se declara, y lo heredado ya está sustituido. Si no se puede resolver (sin fallback, o por una referencia circular) devuelve null. (2) toDeclarations(tokens, prefix = \"\") convierte { bg: \"#fff\" } en \"--bg: #fff;\" (una declaración por línea, unidas con \\n); el prefijo se antepone al nombre.",
  starter: {
    "/variables.js": `export function toDeclarations(tokens, prefix = "") {
  // TODO: "--" + prefix + nombre + ": " + valor + ";"
  return "";
}

export function resolve(nodo, valor, vistas = []) {
  // TODO: sustituye los var() de valor. Por ahora devuelve el valor tal cual.
  return valor;
}
`,
  },
  tests: {
    "/variables.test.js": `import { resolve, toDeclarations } from "./variables";

const raiz = { vars: { "--c": "red", "--fuente": "Inter, sans-serif" } };
const tarjeta = { vars: { "--c": "blue" }, parent: raiz };
const boton = { parent: tarjeta };
const suelto = { parent: raiz };

describe("resolve: herencia y ámbito", () => {
  test("hereda de los ancestros", () => {
    expect(resolve(suelto, "var(--c)")).toBe("red");
  });

  test("gana la declaración más cercana", () => {
    expect(resolve(boton, "var(--c)")).toBe("blue");
    expect(resolve(tarjeta, "var(--c)")).toBe("blue");
  });

  test("sustituye dentro de valores compuestos", () => {
    expect(resolve(boton, "1px solid var(--c)")).toBe("1px solid blue");
  });
});

describe("resolve: fallbacks", () => {
  test("el fallback se usa solo si la variable no existe", () => {
    expect(resolve(suelto, "var(--nada, black)")).toBe("black");
    expect(resolve(suelto, "var(--c, black)")).toBe("red");
  });

  test("sin variable ni fallback no se puede resolver", () => {
    expect(resolve(suelto, "var(--nada)")).toBeNull();
    expect(resolve(suelto, "1px solid var(--nada)")).toBeNull();
  });

  test("el fallback incluye las comas siguientes", () => {
    expect(resolve(suelto, "var(--otra, Georgia, serif)")).toBe("Georgia, serif");
  });

  test("los fallbacks pueden anidar var()", () => {
    expect(resolve(suelto, "var(--a, var(--b, var(--c)))")).toBe("red");
    expect(resolve(suelto, "var(--a, var(--b, green))")).toBe("green");
  });

  test("un fallback con var() sin resolver hace fallar el conjunto", () => {
    expect(resolve(suelto, "var(--a, var(--b))")).toBeNull();
  });
});

describe("resolve: variables que dependen de variables", () => {
  test("var() dentro del valor de otra variable se sustituye donde se declara", () => {
    const base = {
      vars: { "--marca": "red", "--acento": "var(--marca)" },
    };
    const seccion = { vars: { "--marca": "blue" }, parent: base };
    const enlace = { parent: seccion };
    expect(resolve(enlace, "var(--marca)")).toBe("blue");
    expect(resolve(enlace, "var(--acento)")).toBe("red");
  });

  test("las referencias circulares son inválidas y usan el fallback", () => {
    const ciclo = { vars: { "--a": "var(--b)", "--b": "var(--a)" } };
    expect(resolve(ciclo, "var(--a, pink)")).toBe("pink");
    expect(resolve(ciclo, "var(--a)")).toBeNull();
  });
});

describe("toDeclarations", () => {
  test("genera una declaración por token", () => {
    expect(toDeclarations({ bg: "#fff", fg: "#111" })).toBe("--bg: #fff;\\n--fg: #111;");
  });

  test("antepone el prefijo", () => {
    expect(toDeclarations({ bg: "#000" }, "ui-")).toBe("--ui-bg: #000;");
  });

  test("sin tokens, cadena vacía", () => {
    expect(toDeclarations({})).toBe("");
  });
});
`,
  },
  solution: {
    "/variables.js": `export function toDeclarations(tokens, prefix = "") {
  return Object.entries(tokens)
    .map(([nombre, valor]) => "--" + prefix + nombre + ": " + valor + ";")
    .join("\\n");
}

function buscar(nodo, nombre, vistas) {
  for (let n = nodo; n; n = n.parent) {
    if (n.vars && Object.prototype.hasOwnProperty.call(n.vars, nombre)) {
      return resolve(n, n.vars[nombre], [...vistas, nombre]);
    }
  }
  return null;
}

export function resolve(nodo, valor, vistas = []) {
  let salida = "";
  let i = 0;
  while (i < valor.length) {
    if (!valor.startsWith("var(", i)) {
      salida += valor[i++];
      continue;
    }
    let profundidad = 1;
    let j = i + 4;
    let coma = -1;
    for (; j < valor.length && profundidad > 0; j++) {
      const ch = valor[j];
      if (ch === "(") profundidad++;
      else if (ch === ")") profundidad--;
      else if (ch === "," && profundidad === 1 && coma === -1) coma = j;
    }
    const fin = j - 1; // posición del ")" que cierra
    const nombre = valor.slice(i + 4, coma === -1 ? fin : coma).trim();
    const fallback = coma === -1 ? undefined : valor.slice(coma + 1, fin).trim();
    let v = vistas.includes(nombre) ? null : buscar(nodo, nombre, vistas);
    if (v === null) {
      if (fallback === undefined) return null;
      v = resolve(nodo, fallback, vistas);
      if (v === null) return null;
    }
    salida += v;
    i = fin + 1;
  }
  return salida;
}
`,
  },
  hints: [
    "Para la herencia, sube por node.parent hasta encontrar un nodo cuyo vars tenga el nombre; el primero que lo tiene gana.",
    "Para encontrar el cierre de var( cuenta paréntesis: +1 al abrir, -1 al cerrar. La primera coma con profundidad 1 separa el nombre del fallback; las demás son parte del fallback.",
    "El valor de una variable puede contener var(): resuélvelo con resolve sobre el nodo que la declara (no sobre el nodo que la consulta) y pasa la lista de nombres ya visitados para detectar ciclos.",
  ],
};

export const srcsetSizes: ExerciseDef = {
  id: "resp-srcset-sizes",
  title: "Qué imagen elige el navegador",
  concepts: ["css.responsive"],
  instructions:
    "Implementa pickSource({ srcset, sizes, viewportWidth, dpr }) siguiendo el algoritmo de la especificación HTML, simplificado: no contempla que el navegador ya tenga en caché otra candidata ni su libertad para decidir por red o zoom, y solo entiende condiciones (min-width: Npx) / (max-width: Npx) y longitudes en px o vw. Pasos: (1) el tamaño del hueco es el de la primera entrada de sizes cuya condición se cumple (la última entrada no lleva condición); si sizes está vacío, es 100vw. (2) La densidad efectiva de cada candidata { url, w } es w / tamañoDelHueco. (3) Se ordenan de menor a mayor densidad (si hay densidades iguales, la primera que aparece se queda). (4) Se elige la primera cuya densidad sea >= dpr; si ninguna lo es, la última. Devuelve su url.",
  starter: {
    "/srcset.js": `export function pickSource({ srcset, sizes, viewportWidth, dpr }) {
  // TODO: tamaño del hueco -> densidad de cada candidata -> elegir
  return srcset[0].url;
}
`,
  },
  tests: {
    "/srcset.test.js": `import { pickSource } from "./srcset";

const fotos = [
  { url: "foto-400.jpg", w: 400 },
  { url: "foto-800.jpg", w: 800 },
  { url: "foto-1200.jpg", w: 1200 },
];

describe("pickSource sin sizes (100vw)", () => {
  test("elige la candidata más pequeña que alcanza la densidad del dispositivo", () => {
    const base = { srcset: fotos, sizes: "", viewportWidth: 400 };
    expect(pickSource({ ...base, dpr: 1 })).toBe("foto-400.jpg");
    expect(pickSource({ ...base, dpr: 1.5 })).toBe("foto-800.jpg");
    expect(pickSource({ ...base, dpr: 2 })).toBe("foto-800.jpg");
    expect(pickSource({ ...base, dpr: 3 })).toBe("foto-1200.jpg");
  });

  test("si ninguna llega, usa la mayor", () => {
    expect(pickSource({ srcset: fotos, sizes: "", viewportWidth: 400, dpr: 4 })).toBe("foto-1200.jpg");
  });

  test("sin sizes, el hueco es el viewport entero", () => {
    expect(pickSource({ srcset: fotos, sizes: "", viewportWidth: 1000, dpr: 1 })).toBe("foto-1200.jpg");
  });

  test("no depende del orden en que se escribe el srcset", () => {
    const revuelto = [fotos[2], fotos[0], fotos[1]];
    expect(pickSource({ srcset: revuelto, sizes: "", viewportWidth: 400, dpr: 2 })).toBe("foto-800.jpg");
  });
});

describe("pickSource con sizes", () => {
  test("una longitud fija en px declara el hueco", () => {
    expect(pickSource({ srcset: fotos, sizes: "300px", viewportWidth: 1200, dpr: 1 })).toBe("foto-400.jpg");
    expect(pickSource({ srcset: fotos, sizes: "300px", viewportWidth: 1200, dpr: 2 })).toBe("foto-800.jpg");
  });

  test("usa la primera condición que se cumple", () => {
    const sizes = "(min-width: 600px) 300px, (min-width: 400px) 500px, 100vw";
    expect(pickSource({ srcset: fotos, sizes, viewportWidth: 700, dpr: 1.4 })).toBe("foto-800.jpg");
    expect(pickSource({ srcset: fotos, sizes, viewportWidth: 500, dpr: 1 })).toBe("foto-800.jpg");
    expect(pickSource({ srcset: fotos, sizes, viewportWidth: 350, dpr: 1 })).toBe("foto-400.jpg");
  });

  test("las longitudes en vw dependen del viewport", () => {
    const sizes = "(min-width: 800px) 50vw, 100vw";
    // 1000 px de viewport: hueco de 500 px -> 400w=0.8, 800w=1.6, 1200w=2.4
    expect(pickSource({ srcset: fotos, sizes, viewportWidth: 1000, dpr: 1 })).toBe("foto-800.jpg");
    // 600 px: hueco de 600 px -> 0.67, 1.33, 2
    expect(pickSource({ srcset: fotos, sizes, viewportWidth: 600, dpr: 1 })).toBe("foto-800.jpg");
  });

  test("max-width también cuenta", () => {
    expect(pickSource({ srcset: fotos, sizes: "(max-width: 500px) 400px, 800px", viewportWidth: 450, dpr: 1 })).toBe(
      "foto-400.jpg",
    );
    expect(pickSource({ srcset: fotos, sizes: "(max-width: 500px) 400px, 800px", viewportWidth: 900, dpr: 1 })).toBe(
      "foto-800.jpg",
    );
  });
});
`,
  },
  solution: {
    "/srcset.js": `function tamañoDelHueco(sizes, viewportWidth) {
  const entradas = sizes.split(",").map((e) => e.trim()).filter(Boolean);
  for (const entrada of entradas) {
    const m = /^(?:\\(\\s*(min|max)-width\\s*:\\s*(\\d+(?:\\.\\d+)?)px\\s*\\)\\s+)?(\\d+(?:\\.\\d+)?)(px|vw)$/.exec(entrada);
    if (!m) throw new Error("sizes no soportado: " + entrada);
    const [, tipo, limite, numero, unidad] = m;
    const cumple =
      tipo === undefined ||
      (tipo === "min" ? viewportWidth >= Number(limite) : viewportWidth <= Number(limite));
    if (cumple) return unidad === "px" ? Number(numero) : (Number(numero) * viewportWidth) / 100;
  }
  return viewportWidth; // 100vw
}

export function pickSource({ srcset, sizes, viewportWidth, dpr }) {
  const hueco = tamañoDelHueco(sizes, viewportWidth);
  const ordenadas = srcset
    .map((c) => ({ url: c.url, densidad: c.w / hueco }))
    .sort((a, b) => a.densidad - b.densidad);
  const unicas = ordenadas.filter((c, i) => ordenadas.findIndex((o) => o.densidad === c.densidad) === i);
  return (unicas.find((c) => c.densidad >= dpr) ?? unicas[unicas.length - 1]).url;
}
`,
  },
  hints: [
    "Primero resuelve el hueco: recorre las entradas de sizes en orden y quédate con la primera cuya condición se cumple (o no tiene condición). 50vw con un viewport de 1000 son 500 px.",
    "La densidad de cada candidata es su w dividida entre el hueco. Ordena por densidad y busca con find la primera >= dpr; si find devuelve undefined, toma la última.",
    "Array.prototype.sort es estable y la comparación a.densidad - b.densidad basta. Para las densidades repetidas te quedas con la primera: filtra con findIndex.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [mediaQueries, clampFluido, variablesCss, srcsetSizes];
