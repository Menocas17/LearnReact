import type { ExerciseDef } from "@/content/types";

/** B + A: unión de estados y función exhaustiva con never. */
const estados: ExerciseDef = {
  id: "ts-nar-estados-exhaustivo",
  title: "Etiquetas exhaustivas para los estados",
  language: "ts",
  concepts: ["ts.uniones-literales", "ts.narrowing"],
  instructions:
    "Implementa `etiqueta` en /estado.ts con un `switch` sobre `estado`: \"pendiente\" devuelve \"Pendiente de pago\", \"pagado\" devuelve \"Pagado\", \"enviado\" devuelve \"Enviado\" y \"cancelado\" devuelve \"Cancelado\". El `default` debe llamar a `assertNever(estado)` (ya definida) para que el compilador avise si algún día se añade un estado nuevo a la unión sin tratarlo. No cambies la línea de `EstadoPedido`.",
  starter: {
    "/estado.ts": `export type EstadoPedido = "pendiente" | "pagado" | "enviado" | "cancelado";

export function assertNever(valor: never): never {
  throw new Error(\`Estado no soportado: \${String(valor)}\`);
}

export function etiqueta(estado: EstadoPedido): string {
  return "";
}
`,
  },
  tests: {
    "/estado.test.ts": `import { etiqueta } from "./estado";

test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("cada estado tiene su etiqueta", () => {
  expect(etiqueta("pendiente")).toBe("Pendiente de pago");
  expect(etiqueta("pagado")).toBe("Pagado");
  expect(etiqueta("enviado")).toBe("Enviado");
  expect(etiqueta("cancelado")).toBe("Cancelado");
});

test("un valor imprevisto (dato de una API) lanza un error claro", () => {
  expect(() => etiqueta("reembolsado" as never)).toThrow("Estado no soportado: reembolsado");
});

test("añadir un estado a la unión rompe la compilación hasta tratarlo", async () => {
  const original = studentFiles()["/estado.ts"];
  const ampliado = original.replace('"cancelado";', '"cancelado" | "reembolsado";');
  expect(ampliado).not.toBe(original);
  const d = await diagnostics({ "/estado.ts": ampliado });
  expect(d.length).toBeGreaterThan(0);
  expect(d.every((x) => x.code === 2345 || x.code === 2322)).toBe(true);
});

test("el tipo EstadoPedido no cambia", () => {
  expect(studentFiles()["/estado.ts"]).toContain('export type EstadoPedido = "pendiente" | "pagado" | "enviado" | "cancelado";');
});
`,
  },
  solution: {
    "/estado.ts": `export type EstadoPedido = "pendiente" | "pagado" | "enviado" | "cancelado";

export function assertNever(valor: never): never {
  throw new Error(\`Estado no soportado: \${String(valor)}\`);
}

export function etiqueta(estado: EstadoPedido): string {
  switch (estado) {
    case "pendiente":
      return "Pendiente de pago";
    case "pagado":
      return "Pagado";
    case "enviado":
      return "Enviado";
    case "cancelado":
      return "Cancelado";
    default:
      return assertNever(estado);
  }
}
`,
  },
  hints: [
    "Un case por miembro de la unión; en el default, `estado` ya es `never`.",
    "return assertNever(estado) en el default.",
  ],
};

/** B + A: un narrowing que se pierde en un callback. */
const callback: ExerciseDef = {
  id: "ts-nar-callback-pierde",
  title: "El narrowing que se pierde en el callback",
  language: "ts",
  concepts: ["ts.narrowing"],
  instructions:
    "`conPrefijo` devuelve los nombres con el prefijo en mayúsculas delante, o los nombres tal cual si no hay prefijo. El compilador da TS18048 dentro del `map`: el narrowing de `config.prefijo` no sobrevive en el callback. Arréglalo sin usar aserciones de no nulo (`!`) ni `as`: guarda el valor en una constante local antes del callback. El comportamiento no cambia.",
  starter: {
    "/prefijo.ts": `export interface Config {
  prefijo?: string;
}

export function conPrefijo(config: Config, nombres: string[]): string[] {
  if (!config.prefijo) return nombres;
  return nombres.map((n) => config.prefijo.toUpperCase() + n);
}
`,
  },
  tests: {
    "/prefijo.test.ts": `import { conPrefijo } from "./prefijo";

test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("antepone el prefijo en mayúsculas", () => {
  expect(conPrefijo({ prefijo: "ab-" }, ["x", "y"])).toEqual(["AB-x", "AB-y"]);
});

test("sin prefijo devuelve los nombres tal cual", () => {
  const nombres = ["x", "y"];
  expect(conPrefijo({}, nombres)).toBe(nombres);
  expect(conPrefijo({ prefijo: "" }, nombres)).toBe(nombres);
});

test("no usa ! ni as", () => {
  const src = studentFiles()["/prefijo.ts"].replace(/\\/\\/.*$/gm, "");
  expect(src).not.toMatch(/prefijo\\s*!(?!=)/);
  expect(src).not.toMatch(/\\bas\\b/);
});
`,
  },
  solution: {
    "/prefijo.ts": `export interface Config {
  prefijo?: string;
}

export function conPrefijo(config: Config, nombres: string[]): string[] {
  const prefijo = config.prefijo;
  if (!prefijo) return nombres;
  return nombres.map((n) => prefijo.toUpperCase() + n);
}
`,
  },
  hints: [
    "Una const local no puede cambiar, así que su narrowing sí sobrevive en el callback.",
    "const prefijo = config.prefijo; y comprueba prefijo, no config.prefijo.",
  ],
};

/** A + B: estrechar unknown. */
const describir: ExerciseDef = {
  id: "ts-nar-describir-unknown",
  title: "Describe cualquier valor con unknown",
  language: "ts",
  concepts: ["ts.narrowing"],
  instructions:
    "Implementa `describir(valor: unknown): string` estrechando con typeof, instanceof y Array.isArray, sin `any` ni aserciones. Resultados: null → \"nulo\"; undefined → \"indefinido\"; string → \"texto de N caracteres\"; number → \"no es un número\" si es NaN, \"infinito\" si es Infinity o -Infinity y \"número N\" en otro caso; boolean → \"booleano\"; bigint → \"entero grande\"; symbol → \"símbolo\"; función → \"función\"; array → \"lista de N elementos\"; Date → \"fecha\"; cualquier otro objeto → \"objeto\". Cuidado con el orden: typeof null es \"object\" y un array o una fecha también son objetos.",
  starter: {
    "/describir.ts": `export function describir(valor: unknown): string {
  return "objeto";
}
`,
  },
  tests: {
    "/describir.test.ts": `import { describir } from "./describir";

test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("sin any ni aserciones", () => {
  const src = studentFiles()["/describir.ts"].replace(/\\/\\/.*$/gm, "");
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\bas\\b/);
});

test("null y undefined", () => {
  expect(describir(null)).toBe("nulo");
  expect(describir(undefined)).toBe("indefinido");
});

test("string", () => {
  expect(describir("hola")).toBe("texto de 4 caracteres");
  expect(describir("")).toBe("texto de 0 caracteres");
});

test("number", () => {
  expect(describir(3.5)).toBe("número 3.5");
  expect(describir(0)).toBe("número 0");
  expect(describir(NaN)).toBe("no es un número");
  expect(describir(Infinity)).toBe("infinito");
  expect(describir(-Infinity)).toBe("infinito");
});

test("otros primitivos y funciones", () => {
  expect(describir(false)).toBe("booleano");
  expect(describir(10n)).toBe("entero grande");
  expect(describir(Symbol("x"))).toBe("símbolo");
  expect(describir(() => 1)).toBe("función");
});

test("arrays, fechas y objetos", () => {
  expect(describir([1, 2, 3])).toBe("lista de 3 elementos");
  expect(describir([])).toBe("lista de 0 elementos");
  expect(describir(new Date(0))).toBe("fecha");
  expect(describir({ a: 1 })).toBe("objeto");
  expect(describir(new Map())).toBe("objeto");
});
`,
  },
  solution: {
    "/describir.ts": `export function describir(valor: unknown): string {
  if (valor === null) return "nulo";
  if (valor === undefined) return "indefinido";
  if (typeof valor === "string") return \`texto de \${valor.length} caracteres\`;
  if (typeof valor === "number") {
    if (Number.isNaN(valor)) return "no es un número";
    if (!Number.isFinite(valor)) return "infinito";
    return \`número \${valor}\`;
  }
  if (typeof valor === "boolean") return "booleano";
  if (typeof valor === "bigint") return "entero grande";
  if (typeof valor === "symbol") return "símbolo";
  if (typeof valor === "function") return "función";
  if (Array.isArray(valor)) return \`lista de \${valor.length} elementos\`;
  if (valor instanceof Date) return "fecha";
  return "objeto";
}
`,
  },
  hints: [
    "Descarta null antes de mirar typeof valor === \"object\".",
    "Number.isNaN y Number.isFinite sirven para los casos raros de number.",
    "Array.isArray y instanceof Date antes del return \"objeto\" final.",
  ],
};

/** B: de string a una unión de literales. */
const moneda: ExerciseDef = {
  id: "ts-uni-moneda-literal",
  title: "Una unión de literales en lugar de string",
  language: "ts",
  concepts: ["ts.uniones-literales"],
  instructions:
    "En /precio.ts, `Moneda` es `string`, así que `formatear(1, \"GBP\")` compila aunque solo aceptamos euros, dólares y pesos mexicanos. Cambia `Moneda` a una unión de los literales \"EUR\", \"USD\" y \"MXN\" (sin enum). `formatear(1, \"GBP\")` debe dar TS2345, mientras `formatear(1, \"EUR\")` y una `const m = \"USD\"` pasada a la función deben compilar. No cambies `formatear`.",
  starter: {
    "/precio.ts": `export type Moneda = string;

export function formatear(importe: number, moneda: Moneda): string {
  return \`\${importe.toFixed(2)} \${moneda}\`;
}
`,
  },
  tests: {
    "/precio.test.ts": `const Q = String.fromCharCode(34);
const con = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`import { formatear } from \${Q}./precio\${Q};\\n\${cuerpo}\`,
});

test("el archivo compila", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("las tres monedas se aceptan, también desde una const", async () => {
  await expectNoTypeErrors(
    con('formatear(1, "EUR");\\nformatear(1, "USD");\\nformatear(1, "MXN");\\nconst m = "USD";\\nformatear(2, m);'),
  );
});

test("otra moneda da TS2345", async () => {
  await expectTypeError(con('formatear(1, "GBP");'), 2345);
});

test("un string cualquiera ya no vale (TS2345)", async () => {
  await expectTypeError(con("declare const s: string;\\nformatear(1, s);"), 2345);
});

test("Moneda sirve como tipo de las tres", async () => {
  await expectNoTypeErrors(
    con('import type { Moneda } from ' + Q + './precio' + Q + ';\\nexport const todas: Moneda[] = ["EUR", "USD", "MXN"];\\nexport const m: Moneda = "EUR";'),
  );
});

test("formatear no cambia", async () => {
  const { formatear } = await import("./precio");
  expect(formatear(12.5, "EUR")).toBe("12.50 EUR");
});

test("sin enum", () => {
  expect(studentFiles()["/precio.ts"]).not.toMatch(/\\benum\\b/);
});
`,
  },
  solution: {
    "/precio.ts": `export type Moneda = "EUR" | "USD" | "MXN";

export function formatear(importe: number, moneda: Moneda): string {
  return \`\${importe.toFixed(2)} \${moneda}\`;
}
`,
  },
  hints: ["Una unión de tipos literales: \"EUR\" | \"USD\" | ...", "El literal de una const conserva su tipo literal."],
};

export const ejercicios: readonly ExerciseDef[] = [estados, callback, describir, moneda];
