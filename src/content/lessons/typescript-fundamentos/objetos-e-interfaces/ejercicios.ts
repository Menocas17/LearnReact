import type { ExerciseDef } from "@/content/types";

/** B: comprobación de tipos. Tipar la configuración de la tabla. */
const config: ExerciseDef = {
  id: "ts-obj-tipar-config",
  title: "Tipa la configuración de la tabla",
  language: "ts",
  concepts: ["ts.objetos-interfaces"],
  instructions:
    "Completa la interfaz ConfigTabla de /config.ts para que el objeto `porDefecto` compile. Debe tener: `id` (string, de solo lectura), `pageSize` (number), `ordenar` (opcional, solo \"asc\" o \"desc\") y `etiquetas` (opcional: un diccionario de nombre de columna a texto, string a string). Sin `any` y sin añadir una index signature a ConfigTabla: una propiedad desconocida escrita en un literal debe seguir dando TS2353.",
  starter: {
    "/config.ts": `export interface ConfigTabla {
  // Escribe aquí las propiedades
}

export const porDefecto: ConfigTabla = {
  id: "pedidos",
  pageSize: 25,
  ordenar: "asc",
  etiquetas: { cliente: "Cliente", total: "Importe" },
};

export function crearTabla(config: ConfigTabla) {
  return { ...porDefecto, ...config };
}
`,
  },
  tests: {
    "/config.test.ts": `// El runner reescribe los imports relativos que aparecen en el texto: se evita con una comilla calculada.
const Q = String.fromCharCode(34);
const prueba = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`import type { ConfigTabla } from \${Q}./config\${Q};\\n\${cuerpo}\`,
});

test("el archivo del alumno compila", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("solo con las propiedades obligatorias compila", async () => {
  await expectNoTypeErrors(prueba('export const c: ConfigTabla = { id: "x", pageSize: 10 };'));
});

test("id y pageSize son obligatorias (TS2741)", async () => {
  await expectTypeError(prueba("export const c: ConfigTabla = { pageSize: 10 };"), 2741);
  await expectTypeError(prueba('export const c: ConfigTabla = { id: "x" };'), 2741);
});

test("id es de solo lectura (TS2540)", async () => {
  await expectTypeError(prueba('const c: ConfigTabla = { id: "x", pageSize: 1 };\\nc.id = "otro";'), 2540);
});

test("pageSize es number (TS2322)", async () => {
  await expectTypeError(prueba('export const c: ConfigTabla = { id: "x", pageSize: "10" };'), 2322);
});

test("ordenar solo admite asc o desc (TS2322) y es opcional", async () => {
  await expectTypeError(prueba('export const c: ConfigTabla = { id: "x", pageSize: 1, ordenar: "up" };'), 2322);
  await expectNoTypeErrors(prueba('export const c: ConfigTabla = { id: "x", pageSize: 1, ordenar: "desc" };'));
});

test("etiquetas es un diccionario string a string", async () => {
  await expectNoTypeErrors(prueba('export const c: ConfigTabla = { id: "x", pageSize: 1, etiquetas: { a: "A", b: "B" } };'));
  await expectTypeError(prueba('export const c: ConfigTabla = { id: "x", pageSize: 1, etiquetas: { a: 3 } };'), 2322);
});

test("una propiedad desconocida en un literal sigue dando TS2353", async () => {
  await expectTypeError(prueba('export const c: ConfigTabla = { id: "x", pageSize: 1, densidad: "compacta" };'), 2353);
});

test("sin any", () => {
  expect(studentFiles()["/config.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/config.ts": `export interface ConfigTabla {
  readonly id: string;
  pageSize: number;
  ordenar?: "asc" | "desc";
  etiquetas?: { [columna: string]: string };
}

export const porDefecto: ConfigTabla = {
  id: "pedidos",
  pageSize: 25,
  ordenar: "asc",
  etiquetas: { cliente: "Cliente", total: "Importe" },
};

export function crearTabla(config: ConfigTabla) {
  return { ...porDefecto, ...config };
}
`,
  },
  hints: [
    "readonly va delante del nombre; ? va detrás.",
    "El diccionario se escribe con una index signature anidada: { [columna: string]: string }.",
    "La index signature va solo dentro de etiquetas, no en ConfigTabla.",
  ],
};

/** B: provocar y evitar el exceso de propiedades. */
const excess: ExerciseDef = {
  id: "ts-est-excess-provocar-evitar",
  title: "Provoca y evita el exceso de propiedades",
  language: "ts",
  concepts: ["ts.tipado-estructural"],
  instructions:
    "Dos archivos. (1) En /evitar.ts el literal de `proPlan` da TS2353 porque Plan no declara `descuento`. Arréglalo sin tocar /plan.ts, sin aserciones (`as`) y conservando el dato: exporta además `datosPro` con `{ id: \"pro\", nombre: \"Pro\", descuento: 10 }` (su tipo debe seguir conociendo `descuento`) y haz que `proPlan` sea un Plan construido a partir de él, sin literal. (2) En /provocar.ts escribe un literal de tipo Plan con todas las propiedades de Plan más una que Plan no declara (por ejemplo `precio`), de modo que el compilador dé exactamente TS2353 y ningún otro error.",
  starter: {
    "/plan.ts": `export interface Plan { id: string; nombre: string }
`,
    "/evitar.ts": `import type { Plan } from "./plan";

export const proPlan: Plan = { id: "pro", nombre: "Pro", descuento: 10 };
`,
    "/provocar.ts": `import type { Plan } from "./plan";

export const incorrecto: Plan = { id: "x", nombre: "X" };
`,
  },
  tests: {
    "/excess.test.ts": `const sinTests = () => studentFiles();

test("plan.ts no se toca", () => {
  expect(sinTests()["/plan.ts"].trim()).toBe("export interface Plan { id: string; nombre: string }");
});

test("evitar.ts compila sin errores", async () => {
  const { "/plan.ts": plan, "/evitar.ts": evitar } = sinTests();
  await expectNoTypeErrors({ "/plan.ts": plan, "/evitar.ts": evitar });
});

test("evitar.ts no usa aserciones ni any", () => {
  const src = sinTests()["/evitar.ts"].replace(/\\/\\/.*$/gm, "");
  expect(src).not.toMatch(/\\bas\\b/);
  expect(src).not.toMatch(/\\bany\\b/);
});

test("datosPro conserva su tipo con descuento", async () => {
  const files = {
    "/plan.ts": sinTests()["/plan.ts"],
    "/evitar.ts": sinTests()["/evitar.ts"],
    "/t.ts": "import { datosPro } from " + String.fromCharCode(34) + "./evitar" + String.fromCharCode(34) + ";\\nexport const d: number = datosPro.descuento;",
  };
  await expectNoTypeErrors(files);
});

test("en ejecución los datos se conservan", async () => {
  const { datosPro, proPlan } = await import("./evitar");
  expect(datosPro).toEqual({ id: "pro", nombre: "Pro", descuento: 10 });
  expect(proPlan.id).toBe("pro");
  expect(proPlan.nombre).toBe("Pro");
});

test("provocar.ts da exactamente TS2353", async () => {
  const { "/plan.ts": plan, "/provocar.ts": provocar } = sinTests();
  const d = await diagnostics({ "/plan.ts": plan, "/provocar.ts": provocar });
  expect(d.map((x) => x.code)).toEqual([2353]);
});
`,
  },
  solution: {
    "/plan.ts": `export interface Plan { id: string; nombre: string }
`,
    "/evitar.ts": `import type { Plan } from "./plan";

export const datosPro = { id: "pro", nombre: "Pro", descuento: 10 };
export const proPlan: Plan = datosPro;
`,
    "/provocar.ts": `import type { Plan } from "./plan";

export const incorrecto: Plan = { id: "x", nombre: "X", precio: 5 };
`,
  },
  hints: [
    "El exceso de propiedades solo se comprueba en un literal asignado directamente al tipo.",
    "Guarda el objeto completo en una constante sin anotar y asigna esa constante a un Plan.",
    "El literal debe tener id y nombre más una propiedad desconocida. Ojo: si el nombre se parece a uno existente (un typo), TypeScript da otro código (TS2561).",
  ],
};

/** B + A: marcas para que dos ids con la misma forma no sean intercambiables. */
const marcas: ExerciseDef = {
  id: "ts-est-ids-con-marca",
  title: "Dos ids que ya no se confunden",
  language: "ts",
  concepts: ["ts.tipado-estructural"],
  instructions:
    "En /ids.ts, UserId y OrderId son el mismo string, así que `cancelarPedido(userId(\"u1\"))` compila. Cámbialos para que sean tipos distintos: `cancelarPedido(userId(\"u1\"))` y `cancelarPedido(\"o1\")` deben dar TS2345, `cancelarPedido(orderId(\"o1\"))` debe compilar, y un UserId o un OrderId debe seguir siendo asignable a string. En ejecución todo sigue siendo un string normal (la marca solo existe en tipos). Sin `any`. Es un adelanto: el patrón se llama «branded type».",
  starter: {
    "/ids.ts": `export type UserId = string;
export type OrderId = string;

export function userId(raw: string): UserId {
  return raw;
}

export function orderId(raw: string): OrderId {
  return raw;
}

export function cancelarPedido(id: OrderId): string {
  return \`Pedido \${id} cancelado\`;
}
`,
  },
  tests: {
    "/ids.test.ts": `// El runner reescribe los imports relativos que aparecen en el texto: se evita con una comilla calculada.
const Q = String.fromCharCode(34);
const con = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`import { userId, orderId, cancelarPedido } from \${Q}./ids\${Q};\\n\${cuerpo}\`,
});

test("el archivo compila", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("un OrderId se acepta", async () => {
  await expectNoTypeErrors(con('cancelarPedido(orderId("o1"));'));
});

test("un UserId no se puede usar como OrderId (TS2345)", async () => {
  await expectTypeError(con('cancelarPedido(userId("u1"));'), 2345);
});

test("un string sin marca tampoco (TS2345)", async () => {
  await expectTypeError(con('cancelarPedido("o1");'), 2345);
});

test("los ids siguen siendo asignables a string", async () => {
  await expectNoTypeErrors(con('export const a: string = userId("u1");\\nexport const b: string = orderId("o1");'));
});

test("en ejecución son strings normales", async () => {
  const { userId, orderId, cancelarPedido } = await import("./ids");
  expect(userId("u1")).toBe("u1");
  expect(typeof orderId("o1")).toBe("string");
  expect(cancelarPedido(orderId("o1"))).toBe("Pedido o1 cancelado");
});

test("sin any", () => {
  expect(studentFiles()["/ids.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/ids.ts": `export type UserId = string & { readonly __marca: "UserId" };
export type OrderId = string & { readonly __marca: "OrderId" };

export function userId(raw: string): UserId {
  return raw as UserId;
}

export function orderId(raw: string): OrderId {
  return raw as OrderId;
}

export function cancelarPedido(id: OrderId): string {
  return \`Pedido \${id} cancelado\`;
}
`,
  },
  hints: [
    "Un tipo con una propiedad que el otro no tiene (o tiene con otro literal) ya no es intercambiable.",
    "string & { readonly __marca: \"UserId\" } sigue siendo asignable a string.",
    "Las funciones constructoras necesitan una aserción (as) porque el compilador no puede saber que el string ya es válido.",
  ],
};

/** A: modelar en ejecución la comprobación estructural y el exceso de propiedades. */
const forma: ExerciseDef = {
  id: "ts-est-forma-en-ejecucion",
  title: "La comprobación estructural, en ejecución",
  language: "ts",
  concepts: ["ts.tipado-estructural", "ts.objetos-interfaces"],
  instructions:
    "El compilador comprueba formas en tiempo de compilación; aquí lo modelas en ejecución. Una Forma es un objeto cuyas claves son nombres de propiedad y cuyos valores son \"string\", \"number\" o \"boolean\"; una clave que acaba en `?` es opcional. (1) cumpleForma(valor, forma) devuelve true si valor es un objeto no nulo que tiene cada propiedad obligatoria con el typeof indicado, y cada opcional ausente o con ese typeof (undefined cuenta como ausente); las propiedades de más se ignoran (tipado estructural). Un array o un primitivo no son objetos válidos. (2) propiedadesSobrantes(literal, forma) devuelve, en orden de aparición, las claves propias de literal que no aparecen en forma (ni con `?`): lo que detectaría el exceso de propiedades.",
  starter: {
    "/forma.ts": `export type Forma = { [propiedad: string]: "string" | "number" | "boolean" };

export function cumpleForma(valor: unknown, forma: Forma): boolean {
  return false;
}

export function propiedadesSobrantes(literal: object, forma: Forma): string[] {
  return [];
}
`,
  },
  tests: {
    "/forma.test.ts": `import { cumpleForma, propiedadesSobrantes } from "./forma";

const plan = { id: "string", nombre: "string", "precio?": "number" } as const;

describe("cumpleForma", () => {
  test("acepta un objeto con las propiedades obligatorias", () => {
    expect(cumpleForma({ id: "p1", nombre: "Pro" }, plan)).toBe(true);
  });
  test("ignora las propiedades de más (estructural)", () => {
    expect(cumpleForma({ id: "p1", nombre: "Pro", descuento: 10 }, plan)).toBe(true);
  });
  test("rechaza una obligatoria ausente o de otro tipo", () => {
    expect(cumpleForma({ id: "p1" }, plan)).toBe(false);
    expect(cumpleForma({ id: 1, nombre: "Pro" }, plan)).toBe(false);
  });
  test("la opcional puede faltar o ser undefined, pero si existe debe coincidir", () => {
    expect(cumpleForma({ id: "p1", nombre: "Pro", precio: undefined }, plan)).toBe(true);
    expect(cumpleForma({ id: "p1", nombre: "Pro", precio: 5 }, plan)).toBe(true);
    expect(cumpleForma({ id: "p1", nombre: "Pro", precio: "5" }, plan)).toBe(false);
  });
  test("null, primitivos y arrays no son objetos válidos, ni con una forma vacía", () => {
    expect(cumpleForma(null, plan)).toBe(false);
    expect(cumpleForma("texto", {})).toBe(false);
    expect(cumpleForma([], {})).toBe(false);
    expect(cumpleForma({}, {})).toBe(true);
  });
});

describe("propiedadesSobrantes", () => {
  test("devuelve las claves que la forma no declara, en orden", () => {
    expect(propiedadesSobrantes({ id: "p1", descuento: 1, nombre: "Pro", extra: 2 }, plan)).toEqual(["descuento", "extra"]);
  });
  test("una opcional declarada no sobra", () => {
    expect(propiedadesSobrantes({ id: "p1", nombre: "Pro", precio: 3 }, plan)).toEqual([]);
  });
  test("literal vacío", () => {
    expect(propiedadesSobrantes({}, plan)).toEqual([]);
  });
});
`,
  },
  solution: {
    "/forma.ts": `export type Forma = { [propiedad: string]: "string" | "number" | "boolean" };

export function cumpleForma(valor: unknown, forma: Forma): boolean {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) return false;
  const obj = valor as Record<string, unknown>;
  for (const [clave, tipo] of Object.entries(forma)) {
    const opcional = clave.endsWith("?");
    const nombre = opcional ? clave.slice(0, -1) : clave;
    const actual = obj[nombre];
    if (opcional && actual === undefined) continue;
    if (typeof actual !== tipo) return false;
  }
  return true;
}

export function propiedadesSobrantes(literal: object, forma: Forma): string[] {
  const conocidas = new Set(Object.keys(forma).map((k) => (k.endsWith("?") ? k.slice(0, -1) : k)));
  return Object.keys(literal).filter((k) => !conocidas.has(k));
}
`,
  },
  hints: [
    "typeof null es \"object\": descártalo antes. Array.isArray para los arrays.",
    "Quita el ? final del nombre antes de leer la propiedad.",
    "Para los sobrantes, construye primero el conjunto de nombres conocidos sin el ?.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [config, excess, marcas, forma];
