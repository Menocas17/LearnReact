import type { ExerciseDef } from "@/content/types";

const aplanar_estilos: ExerciseDef = {
  id: "fw-rn-aplanar-estilos",
  title: "StyleSheet.flatten y StyleSheet.create por dentro",
  language: "js",
  concepts: ["fw.react-native"],
  instructions: `Modela dos piezas de \`StyleSheet\` a partir de su **código fuente en react-native 0.88.2** (lo leímos y ejecutamos \`flattenStyle\` real para contrastar; aquí es una **simplificación propia**: \`react-native\` no se importa en el entorno de ejercicios).

1. \`aplanarEstilos(estilo)\` hace lo que \`StyleSheet.flatten\`: si \`estilo\` no es un objeto (\`false\`, \`null\`, \`undefined\`, números, texto), devuelve \`undefined\`; si es un objeto que no es un array, lo devuelve tal cual (la misma referencia); si es un array, devuelve un objeto **nuevo** que acumula los estilos en orden, de modo que gana el último. Dentro de un array se ignoran los elementos que no son objetos (\`false\`, \`null\`, \`undefined\`…), los arrays anidados se aplanan, y una clave cuyo valor es \`undefined\` **sí** pisa a la anterior.
2. \`crearEstilos(estilos, { dev = true })\` hace lo que \`StyleSheet.create\`: devuelve el **mismo** objeto que recibe (identidad), y si \`dev\` es verdadero congela cada estilo con \`Object.freeze\` (los valores vacíos se saltan).`,
  starter: { "/estilos.js": `// Dos piezas de StyleSheet, modeladas a partir del código fuente de react-native 0.88.2.

/** Como StyleSheet.flatten: aplana un estilo (objeto, array anidado, valores vacíos) en un solo objeto. */
export function aplanarEstilos(estilo) {
  return estilo;
}

/** Como StyleSheet.create: devuelve los mismos estilos; en desarrollo congela cada uno. */
export function crearEstilos(estilos, { dev = true } = {}) {
  return { ...estilos };
}
` },
  tests: { "/estilos.test.js": `import { aplanarEstilos, crearEstilos } from "./estilos";

describe("aplanarEstilos", () => {
  test("un array se aplana y gana el último", () => {
    expect(aplanarEstilos([{ a: 1, b: 1 }, { b: 2, c: 3 }, { c: 4 }])).toEqual({ a: 1, b: 2, c: 4 });
  });

  test("ignora false, null, undefined y otros valores que no son objetos", () => {
    const activo = false;
    expect(aplanarEstilos([{ a: 1 }, activo && { a: 2 }, null, undefined, 0, "x", true])).toEqual({ a: 1 });
  });

  test("aplana arrays anidados", () => {
    expect(aplanarEstilos([[{ a: 1 }, [{ a: 2 }]], { b: 1 }])).toEqual({ a: 2, b: 1 });
  });

  test("una clave con valor undefined posterior SÍ pisa a la anterior", () => {
    const r = aplanarEstilos([{ padding: 8 }, { padding: undefined }]);
    expect("padding" in r).toBe(true);
    expect(r.padding).toBeUndefined();
  });

  test("un objeto suelto se devuelve tal cual (misma referencia); lo que no es objeto da undefined", () => {
    const o = { x: 1 };
    expect(aplanarEstilos(o)).toBe(o);
    expect(aplanarEstilos(false)).toBeUndefined();
    expect(aplanarEstilos(null)).toBeUndefined();
    expect(aplanarEstilos(undefined)).toBeUndefined();
  });

  test("un array siempre devuelve un objeto nuevo y no modifica las entradas", () => {
    const o = { x: 1 };
    const r = aplanarEstilos([o]);
    expect(r).toEqual({ x: 1 });
    expect(r).not.toBe(o);
    expect(aplanarEstilos([])).toEqual({});
    expect(Array.isArray(aplanarEstilos([]))).toBe(false);
    expect(o).toEqual({ x: 1 });
  });

  test("combinar estilo base y estilo de pulsado, como hace un Pressable", () => {
    const base = { backgroundColor: "#06c", padding: 12 };
    const pulsado = { opacity: 0.6 };
    const pressed = true;
    expect(aplanarEstilos([base, pressed && pulsado])).toEqual({ backgroundColor: "#06c", padding: 12, opacity: 0.6 });
    expect(aplanarEstilos([base, !pressed && pulsado])).toEqual(base);
  });
});

describe("crearEstilos", () => {
  test("devuelve el mismo objeto (identidad), no una copia", () => {
    const entrada = { a: { padding: 1 } };
    expect(crearEstilos(entrada)).toBe(entrada);
  });

  test("en desarrollo congela cada estilo", () => {
    const estilos = crearEstilos({ a: { padding: 1 }, b: { margin: 2 } });
    expect(Object.isFrozen(estilos.a)).toBe(true);
    expect(Object.isFrozen(estilos.b)).toBe(true);
    expect(() => {
      "use strict";
      estilos.a.padding = 5;
    }).toThrow();
    expect(estilos.a.padding).toBe(1);
  });

  test("con dev: false no congela nada", () => {
    const estilos = crearEstilos({ a: { padding: 1 } }, { dev: false });
    expect(Object.isFrozen(estilos.a)).toBe(false);
    estilos.a.padding = 3;
    expect(estilos.a.padding).toBe(3);
  });

  test("las entradas vacías no rompen", () => {
    expect(crearEstilos({ a: null, b: undefined })).toEqual({ a: null, b: undefined });
  });
});
` },
  solution: { "/estilos.js": `function aplanarEn(resultado, estilos) {
  for (const estilo of estilos) {
    if (estilo === null || typeof estilo !== "object") continue;
    if (Array.isArray(estilo)) {
      aplanarEn(resultado, estilo);
      continue;
    }
    for (const clave in estilo) resultado[clave] = estilo[clave];
  }
}

export function aplanarEstilos(estilo) {
  if (estilo === null || typeof estilo !== "object") return undefined;
  if (!Array.isArray(estilo)) return estilo;
  const resultado = {};
  aplanarEn(resultado, estilo);
  return resultado;
}

export function crearEstilos(estilos, { dev = true } = {}) {
  if (dev) {
    for (const clave in estilos) {
      if (estilos[clave]) Object.freeze(estilos[clave]);
    }
  }
  return estilos;
}
` },
  hints: ["Una función auxiliar recursiva que reciba el objeto resultado y la lista de estilos evita crear objetos intermedios.", "`for (const clave in estilo) resultado[clave] = estilo[clave]` copia también las claves con valor `undefined`.", "`typeof null === \"object\"`: comprueba `null` antes de mirar si es un objeto."],
};

const layout_flex: ExerciseDef = {
  id: "fw-rn-layout-flex",
  title: "El reparto de flex en React Native",
  language: "js",
  concepts: ["fw.react-native"],
  instructions: `Modela el caso sencillo del layout de React Native (**simplificación propia**: el motor real es Yoga, que redondea al píxel; aquí no hay redondeo y los tests usan números exactos). Contrastamos estas reglas con la documentación y con el motor Yoga ejecutándolo.

1. \`ejePrincipal(flexDirection)\` devuelve \`"vertical"\` o \`"horizontal"\`. A diferencia de la web, el valor por defecto es \`column\`.
2. \`repartirEjePrincipal(espacio, hijos)\` devuelve el tamaño de cada hijo en el eje principal. Un hijo es \`{ flex?, size? }\`. Un hijo con \`flex\` positivo equivale a \`flexGrow: flex, flexShrink: 1, flexBasis: 0\`: se reparte el espacio que **queda** tras restar los hijos de tamaño fijo, en proporción a su \`flex\`. Los demás (incluido \`flex: 0\`) miden su \`size\` (0 si no lo tienen) y no se encogen. Si la suma de los \`flex\` es menor que 1, solo se reparte esa fracción del espacio libre. Si no queda espacio, los flexibles miden 0. Si \`espacio\` es \`undefined\` (el contenedor no tiene tamaño), los flexibles miden 0.
3. \`tamanoCruzado(cruzadoPadre, hijo, alignItems = "stretch")\` devuelve el tamaño del hijo en el eje cruzado: \`hijo.cross\` si lo tiene; si no, con \`stretch\` ocupa todo el eje cruzado del padre y con cualquier otro valor devuelve \`undefined\` (manda el contenido).`,
  starter: { "/layout.js": `// El reparto del eje principal y el eje cruzado de React Native, para el caso sencillo.
// Un hijo es { flex?: number, size?: number, cross?: number }.

/** "vertical" o "horizontal": ¿cuál es el eje principal de un flexDirection? (el valor por defecto de RN) */
export function ejePrincipal(flexDirection) {
  return "horizontal";
}

/** Tamaños de los hijos en el eje principal para un contenedor de tamaño \`espacio\` (puede ser undefined). */
export function repartirEjePrincipal(espacio, hijos) {
  return hijos.map((hijo) => hijo.size ?? 0);
}

/** Tamaño de un hijo en el eje cruzado; undefined significa «el que pida su contenido». */
export function tamanoCruzado(cruzadoPadre, hijo, alignItems) {
  return hijo.cross;
}
` },
  tests: { "/layout.test.js": `import { ejePrincipal, repartirEjePrincipal, tamanoCruzado } from "./layout";

describe("ejePrincipal", () => {
  test("por defecto es la columna (a diferencia de la web), así que el eje principal es el vertical", () => {
    expect(ejePrincipal()).toBe("vertical");
    expect(ejePrincipal(undefined)).toBe("vertical");
    expect(ejePrincipal("column")).toBe("vertical");
    expect(ejePrincipal("column-reverse")).toBe("vertical");
  });

  test("row y row-reverse son horizontales", () => {
    expect(ejePrincipal("row")).toBe("horizontal");
    expect(ejePrincipal("row-reverse")).toBe("horizontal");
  });
});

describe("repartirEjePrincipal", () => {
  test("el ejemplo de la documentación: flex 1, 2 y 3 se reparten 1/6, 2/6 y 3/6", () => {
    expect(repartirEjePrincipal(600, [{ flex: 1 }, { flex: 2 }, { flex: 3 }])).toEqual([100, 200, 300]);
  });

  test("los hijos de tamaño fijo se restan antes de repartir", () => {
    expect(repartirEjePrincipal(700, [{ size: 100 }, { flex: 1 }, { flex: 2 }])).toEqual([100, 200, 400]);
  });

  test("flex: 0 es inflexible: mide lo que diga su size", () => {
    expect(repartirEjePrincipal(600, [{ flex: 0, size: 50 }, { flex: 1 }])).toEqual([50, 550]);
  });

  test("si la suma de los flex es menor que 1, solo se usa esa fracción del espacio libre", () => {
    expect(repartirEjePrincipal(600, [{ size: 100 }, { flex: 0.25 }])).toEqual([100, 125]);
  });

  test("los hijos fijos no se encogen cuando falta sitio, y los flexibles se quedan en 0", () => {
    expect(repartirEjePrincipal(600, [{ size: 400 }, { size: 400 }])).toEqual([400, 400]);
    expect(repartirEjePrincipal(100, [{ size: 200 }, { flex: 1 }])).toEqual([200, 0]);
  });

  test("un contenedor sin tamaño (undefined) hace invisibles a los hijos con flex", () => {
    expect(repartirEjePrincipal(undefined, [{ flex: 1 }])).toEqual([0]);
  });

  test("sin hijos devuelve una lista vacía", () => {
    expect(repartirEjePrincipal(600, [])).toEqual([]);
  });
});

describe("tamanoCruzado", () => {
  test("por defecto alignItems es stretch: el hijo sin tamaño ocupa todo el eje cruzado", () => {
    expect(tamanoCruzado(300, {})).toBe(300);
    expect(tamanoCruzado(300, {}, "stretch")).toBe(300);
  });

  test("un tamaño fijo en el eje cruzado se respeta", () => {
    expect(tamanoCruzado(300, { cross: 120 })).toBe(120);
    expect(tamanoCruzado(300, { cross: 0 })).toBe(0);
  });

  test("con otro alignItems, sin tamaño fijo, manda el contenido (undefined)", () => {
    expect(tamanoCruzado(300, {}, "flex-start")).toBeUndefined();
    expect(tamanoCruzado(300, {}, "center")).toBeUndefined();
  });
});
` },
  solution: { "/layout.js": `export function ejePrincipal(flexDirection = "column") {
  return flexDirection === "row" || flexDirection === "row-reverse" ? "horizontal" : "vertical";
}

export function repartirEjePrincipal(espacio, hijos) {
  const fijos = hijos.reduce((suma, h) => (h.flex > 0 ? suma : suma + (h.size ?? 0)), 0);
  const sumaFlex = hijos.reduce((suma, h) => (h.flex > 0 ? suma + h.flex : suma), 0);
  const libre = espacio === undefined ? 0 : Math.max(0, espacio - fijos);
  // flex positivo = flexGrow n, flexShrink 1, flexBasis 0: reparte lo que queda en proporción.
  const reparto = sumaFlex < 1 ? libre * sumaFlex : libre;
  return hijos.map((h) => (h.flex > 0 ? (reparto * h.flex) / sumaFlex : (h.size ?? 0)));
}

export function tamanoCruzado(cruzadoPadre, hijo, alignItems = "stretch") {
  if (hijo.cross !== undefined) return hijo.cross;
  return alignItems === "stretch" ? cruzadoPadre : undefined;
}
` },
  hints: ["`ejePrincipal` solo necesita saber si la dirección empieza por `row`.", "El espacio libre es `espacio` menos la suma de los `size` de los hijos que no tienen `flex` positivo (y nunca negativo).", "Con suma de flex menor que 1, multiplica el espacio libre por esa suma antes de repartirlo."],
};

const tipos_estilos: ExerciseDef = {
  id: "fw-rn-tipos-estilos",
  title: "Tipos para estilos: que el compilador cace el estilo mal escrito",
  language: "ts",
  concepts: ["fw.react-native"],
  instructions: `En React Native los errores de estilo se pueden cazar con tipos: \`StyleSheet.create\` existe, según su documentación, para tener **comprobación estática de tipos** de las propiedades nativas. Modela esa idea en \`/estilos.ts\` (**simplificación propia**: no se importan los tipos reales de \`react-native\`).

- Define \`EstiloVista\` con \`flexDirection\` (\`"row"\`, \`"row-reverse"\`, \`"column"\` o \`"column-reverse"\`), \`flex\` y \`padding\` (números), \`width\` y \`height\` (un número o un porcentaje como \`"50%"\`; \`"50"\` **no** vale) y \`backgroundColor\` (texto), todas opcionales.
- \`crearEstilos(estilos)\` acepta un objeto cuyas claves son nombres de estilo y cuyos valores son \`EstiloVista\`, y devuelve **esos mismos estilos con sus claves y sus valores literales intactos**, en solo lectura: \`estilos.b\` debe dar **TS2339** si no existe, una propiedad inventada **TS2353** y un valor de tipo equivocado **TS2322**.
- No uses el tipo comodín (\`any\`) en ningún sitio del archivo, ni en comentarios.`,
  starter: { "/estilos.ts": `// Un StyleSheet.create en miniatura. Funciona, pero los tipos son el comodín: cualquier cosa compila.
// Tu trabajo es de TIPOS: define EstiloVista y haz que crearEstilos solo acepte estilos válidos y
// conserve las claves y los valores literales (sin usar el tipo comodín).
export type EstiloVista = any;

export function crearEstilos(estilos: any): any {
  return estilos;
}
` },
  tests: { "/estilos.test.ts": `const PRELUDIO = \`import { crearEstilos } from "./estilos";\\n\`;
const con = (cuerpo: string) => ({ ...studentFiles(), "/uso.ts": PRELUDIO + cuerpo });

test("el módulo compila y no usa el tipo comodín", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/estilos.ts"]).not.toMatch(/\\bany\\b/);
});

test("los estilos válidos compilan y conservan los valores literales", async () => {
  await expectNoTypeErrors(
    con(\`
export const estilos = crearEstilos({
  contenedor: { flex: 1, flexDirection: "row", padding: 8, width: "50%", backgroundColor: "#fff" },
  titulo: { height: 40 },
});
const direccion: "row" | "column" | "row-reverse" | "column-reverse" | undefined = estilos.contenedor.flexDirection;
export { direccion };
\`),
  );
});

test("un flexDirection que no existe da error de asignación (TS2322 o TS2820)", async () => {
  for (const valor of ["columns", "diagonal"]) {
    const d = await diagnostics(con(\`export const e = crearEstilos({ a: { flexDirection: "\${valor}" } });\`));
    expect(d.some((x) => x.code === 2322 || x.code === 2820)).toBe(true);
  }
});

test("un número que se pasa como texto da TS2322", async () => {
  await expectTypeError(con(\`export const e = crearEstilos({ a: { padding: "8" } });\`), 2322);
});

test("una dimensión solo admite número o porcentaje: \\"50\\" da TS2322, \\"50%\\" compila", async () => {
  await expectTypeError(con(\`export const e = crearEstilos({ a: { width: "50" } });\`), 2322);
  await expectNoTypeErrors(con(\`export const e = crearEstilos({ a: { width: "50%", height: "100%" } });\`));
});

test("una propiedad de estilo inventada da TS2353", async () => {
  await expectTypeError(con(\`export const e = crearEstilos({ a: { colour: "red" } });\`), 2353);
});

test("los nombres de los estilos se conservan: una clave inexistente da TS2339", async () => {
  await expectTypeError(con(\`export const e = crearEstilos({ a: { padding: 1 } }); export const x = e.b;\`), 2339);
});

test("el resultado es de solo lectura: reasignar un estilo da TS2540", async () => {
  await expectTypeError(con(\`export const e = crearEstilos({ a: { padding: 1 } }); e.a = { padding: 2 };\`), 2540);
});

test("cada entrada tiene que ser un estilo, no un valor cualquiera", async () => {
  const d = await diagnostics(con(\`export const e = crearEstilos({ a: 5 });\`));
  expect(d.length).toBeGreaterThan(0);
});

test("en tiempo de ejecución devuelve los mismos estilos", async () => {
  const { crearEstilos } = await import("./estilos");
  const entrada = { a: { padding: 1 } };
  expect(crearEstilos(entrada)).toBe(entrada);
});
` },
  solution: { "/estilos.ts": `export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse";
export type Dimension = number | \`\${number}%\`;

export interface EstiloVista {
  flexDirection?: FlexDirection;
  flex?: number;
  padding?: number;
  width?: Dimension;
  height?: Dimension;
  backgroundColor?: string;
}

/** Como StyleSheet.create: devuelve los mismos estilos, con sus claves y sus valores literales intactos. */
export function crearEstilos<T extends Record<string, EstiloVista>>(estilos: T): Readonly<T> {
  return estilos;
}
` },
  hints: ["`width?: number | `${number}%`` admite porcentajes pero no `\"50\"`.", "`crearEstilos<T extends Record<string, EstiloVista>>(estilos: T): Readonly<T>` conserva las claves y los literales.", "El tipo de retorno `Readonly<T>` hace que reasignar un estilo dé TS2540."],
};

export const ejercicios: readonly ExerciseDef[] = [aplanar_estilos, layout_flex, tipos_estilos];
