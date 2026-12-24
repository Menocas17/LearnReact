import type { ExerciseDef } from "@/content/types";

const enumAObjeto: ExerciseDef = {
  id: "ts-asenum-enum-a-objeto",
  title: "Del enum al objeto as const",
  language: "ts",
  concepts: ["ts.enums-alternativas"],
  instructions:
    "El desplegable del ticket #1192 usa un enum numérico y por eso muestra seis opciones. Reescribe `/estado.ts` sin enum: exporta un objeto `ESTADO` con `Pendiente: \"pendiente\"`, `Pagado: \"pagado\"` y `Enviado: \"enviado\"` declarado `as const`; exporta el tipo `Estado` derivado del objeto (la unión de sus valores); `opciones` debe ser `Object.values(ESTADO)` (tres valores) y `etiqueta(e)` debe devolver `\"Pendiente\"`, `\"Pagado\"` o `\"Enviado\"`. El tipo `Estado` debe aceptar `\"pagado\"` y rechazar cualquier otra cadena (TS2322), y `ESTADO` debe ser de solo lectura (TS2540).",
  starter: {
    "/estado.ts": `export enum Estado {
  Pendiente,
  Pagado,
  Enviado,
}

export const opciones = Object.values(Estado);

export function etiqueta(e: Estado): string {
  return Estado[e];
}
`,
  },
  tests: {
    "/estado.test.ts": `import { ESTADO, opciones, etiqueta } from "./estado";

const base = \`import { ESTADO, etiqueta, type Estado } fr\` + \`om "./estado";\\n\`;

test("ESTADO tiene los tres valores en cadena", () => {
  expect(ESTADO.Pendiente).toBe("pendiente");
  expect(ESTADO.Pagado).toBe("pagado");
  expect(ESTADO.Enviado).toBe("enviado");
});

test("opciones son exactamente tres valores, sin mapeo inverso", () => {
  expect(opciones).toEqual(["pendiente", "pagado", "enviado"]);
});

test("etiqueta devuelve el nombre con mayúscula inicial", () => {
  expect(etiqueta("pagado")).toBe("Pagado");
  expect(etiqueta(ESTADO.Enviado)).toBe("Enviado");
  expect(etiqueta("pendiente")).toBe("Pendiente");
});

test("no usa enum", () => {
  const sinComentarios = studentFiles()["/estado.ts"].replace(/\\/\\/.*$/gm, "").replace(/\\/\\*[\\s\\S]*?\\*\\//g, "");
  expect(sinComentarios).not.toMatch(/\\benum\\b/);
});

test("el tipo Estado acepta los valores y las funciones los usan", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": base + 'export const a: Estado = ESTADO.Pagado;\\nexport const b: Estado = "enviado";\\nexport const c = etiqueta("pendiente");\\n',
  });
});

test("el tipo Estado rechaza cadenas que no son estados (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": base + 'export const x: Estado = "otro";\\n' }, 2322);
});

test("etiqueta rechaza cadenas que no son estados (TS2345)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": base + 'etiqueta("otro");\\n' }, 2345);
});

test("ESTADO es de solo lectura (TS2540)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": base + 'ESTADO.Pagado = "x";\\n' }, 2540);
});
`,
  },
  solution: {
    "/estado.ts": `export const ESTADO = {
  Pendiente: "pendiente",
  Pagado: "pagado",
  Enviado: "enviado",
} as const;

export type Estado = (typeof ESTADO)[keyof typeof ESTADO];

export const opciones: readonly Estado[] = Object.values(ESTADO);

export function etiqueta(e: Estado): string {
  switch (e) {
    case "pendiente":
      return "Pendiente";
    case "pagado":
      return "Pagado";
    case "enviado":
      return "Enviado";
  }
}
`,
  },
  hints: [
    "`as const` al final del objeto: así los valores son literales y las propiedades `readonly`.",
    "El tipo: `(typeof ESTADO)[keyof typeof ESTADO]`.",
    "Para `etiqueta` puedes usar un `switch` o un segundo objeto `as const` con las etiquetas.",
  ],
};

const rutasSatisfies: ExerciseDef = {
  id: "ts-asenum-rutas-satisfies",
  title: "Rutas con satisfies",
  language: "ts",
  concepts: ["ts.as-const-satisfies"],
  instructions:
    "En `/rutas.ts`, `rutas` está anotado como `Record<string, string>`: eso ensancha los literales, permite `rutas.otra` y admite cualquier valor. Sin cambiar las tres rutas (`inicio`, `perfil`, `pedidos`) ni la firma de `ir`, haz que (1) `NombreRuta` sea exactamente `\"inicio\" | \"perfil\" | \"pedidos\"`, (2) `rutas.perfil` tenga el tipo literal `\"/perfil\"`, y (3) toda ruta deba empezar por `/` (un valor sin barra inicial debe dar error de tipos: TS1360 o TS2322). Quita la anotación y usa `as const satisfies` con el tipo adecuado.",
  starter: {
    "/rutas.ts": `export const rutas: Record<string, string> = {
  inicio: "/",
  perfil: "/perfil",
  pedidos: "/pedidos",
};

export type NombreRuta = keyof typeof rutas;

export function ir(nombre: NombreRuta): string {
  return rutas[nombre];
}
`,
  },
  tests: {
    "/rutas.test.ts": `import { rutas, ir } from "./rutas";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`import { rutas, ir, type NombreRuta } fr\` + \`om "./rutas";\\n\` + cuerpo,
});

test("ir devuelve la ruta", () => {
  expect(ir("perfil")).toBe("/perfil");
  expect(ir("inicio")).toBe("/");
  expect(rutas.pedidos).toBe("/pedidos");
});

test("rutas.perfil conserva su tipo literal y NombreRuta es la unión de claves", async () => {
  await expectNoTypeErrors(
    uso(
      'export const p: "/perfil" = rutas.perfil;\\n' +
        'export const n: NombreRuta = "pedidos";\\n' +
        'type Igual<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;\\n' +
        'export const ok: Igual<NombreRuta, "inicio" | "perfil" | "pedidos"> = true;\\n',
    ),
  );
});

test("un nombre que no existe da error (TS2345)", async () => {
  await expectTypeError(uso('ir("otra");\\n'), 2345);
});

test("leer una ruta inexistente da error (TS2339)", async () => {
  await expectTypeError(uso("rutas.otra;\\n"), 2339);
});

test("un valor sin barra inicial no cumple el tipo (TS1360 o TS2322)", async () => {
  const src = studentFiles()["/rutas.ts"];
  expect(src).toMatch(/["']?inicio["']?\\s*:/);
  const roto = src.replace(/["']?inicio["']?\\s*:/, (m) => 'malo: "sin-barra",\\n  ' + m);
  const d = await diagnostics({ ...studentFiles(), "/rutas.ts": roto });
  expect(d.some((x) => x.code === 1360 || x.code === 2322)).toBe(true);
});
`,
  },
  solution: {
    "/rutas.ts": `export const rutas = {
  inicio: "/",
  perfil: "/perfil",
  pedidos: "/pedidos",
} as const satisfies Record<string, \`/\${string}\`>;

export type NombreRuta = keyof typeof rutas;

export function ir(nombre: NombreRuta): string {
  return rutas[nombre];
}
`,
  },
  hints: [
    "`satisfies` va después de `as const`: `{ … } as const satisfies Tipo`.",
    "El tipo de las rutas válidas puede ser una plantilla literal: `/${string}`.",
  ],
};

const leerConfig: ExerciseDef = {
  id: "ts-asenum-leer-config",
  title: "Validar en lugar de afirmar",
  language: "ts",
  concepts: ["ts.as-const-satisfies"],
  instructions:
    "El parche del ticket #1187 afirma el tipo con `as Config`. Reescribe `leerConfig(texto)` para que valide de verdad, sin `as` (solo se permite `as const`) y sin `any`: el texto debe ser JSON de un objeto (no `null`, no un array) o lanza `Error(\"Configuración inválida\")` (también si el texto no es JSON válido); `host` es obligatorio y debe ser una cadena (si no, lanza el mismo error); `retries` es opcional (por defecto `3`) y si viene debe ser un entero mayor o igual que 0; `debug` es opcional (por defecto `false`) y si viene debe ser booleano. Cualquier otro caso lanza `Error(\"Configuración inválida\")`. Devuelve un `Config` completo.",
  starter: {
    "/config.ts": `export interface Config {
  host: string;
  retries: number;
  debug: boolean;
}

export function leerConfig(texto: string): Config {
  return JSON.parse(texto) as Config;
}
`,
  },
  tests: {
    "/config.test.ts": `import { leerConfig } from "./config";

test("completa los valores por defecto", () => {
  expect(leerConfig('{"host":"api.local"}')).toEqual({ host: "api.local", retries: 3, debug: false });
});

test("respeta los valores presentes, incluido retries 0", () => {
  expect(leerConfig('{"host":"h","retries":0,"debug":true}')).toEqual({ host: "h", retries: 0, debug: true });
  expect(leerConfig('{"host":"h","retries":5}').retries).toBe(5);
});

test("rechaza lo que no es un objeto", () => {
  for (const t of ["null", "[]", "42", '"texto"']) {
    expect(() => leerConfig(t)).toThrow("Configuración inválida");
  }
});

test("rechaza un texto que no es JSON válido", () => {
  expect(() => leerConfig("{no es json")).toThrow("Configuración inválida");
  expect(() => leerConfig("")).toThrow("Configuración inválida");
});

test("rechaza host ausente o de otro tipo", () => {
  expect(() => leerConfig("{}")).toThrow("Configuración inválida");
  expect(() => leerConfig('{"host":123}')).toThrow("Configuración inválida");
});

test("rechaza retries y debug inválidos", () => {
  expect(() => leerConfig('{"host":"h","retries":-1}')).toThrow("Configuración inválida");
  expect(() => leerConfig('{"host":"h","retries":1.5}')).toThrow("Configuración inválida");
  expect(() => leerConfig('{"host":"h","retries":"3"}')).toThrow("Configuración inválida");
  expect(() => leerConfig('{"host":"h","debug":"si"}')).toThrow("Configuración inválida");
});

test("no usa aserciones as ni any", () => {
  const src = studentFiles()["/config.ts"].replace(/\\/\\/.*$/gm, "").replace(/\\/\\*[\\s\\S]*?\\*\\//g, "");
  expect(src).not.toMatch(/\\bas\\s+(?!const\\b)/);
  expect(src).not.toMatch(/\\bany\\b/);
});

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});
`,
  },
  solution: {
    "/config.ts": `export interface Config {
  host: string;
  retries: number;
  debug: boolean;
}

const invalida = () => new Error("Configuración inválida");

export function leerConfig(texto: string): Config {
  let dato: unknown;
  try {
    dato = JSON.parse(texto);
  } catch {
    throw invalida();
  }
  if (typeof dato !== "object" || dato === null || Array.isArray(dato)) throw invalida();

  const host = "host" in dato ? dato.host : undefined;
  if (typeof host !== "string") throw invalida();

  const retries = "retries" in dato ? dato.retries : 3;
  if (typeof retries !== "number" || !Number.isInteger(retries) || retries < 0) throw invalida();

  const debug = "debug" in dato ? dato.debug : false;
  if (typeof debug !== "boolean") throw invalida();

  return { host, retries, debug };
}
`,
  },
  hints: [
    "Guarda `JSON.parse(texto)` en una variable `unknown` (dentro de un `try`/`catch`, para el JSON mal formado) y estrecha con `typeof` y `in`.",
    "`\"host\" in dato` estrecha `dato` a un objeto con esa propiedad (de tipo `unknown`).",
  ],
};

const roles: ExerciseDef = {
  id: "ts-asenum-roles",
  title: "Roles como tupla as const",
  language: "ts",
  concepts: ["ts.as-const-satisfies", "ts.enums-alternativas"],
  instructions:
    "`/roles.ts` declara los roles como un array normal y el tipo `Rol` como `string`. Declara `ROLES` como tupla `as const` con `\"admin\"`, `\"editor\"` y `\"lector\"`; define `Rol` como la unión de sus elementos (`(typeof ROLES)[number]`); y haz que `esRol(x: unknown)` sea una guarda de tipo (`x is Rol`) que devuelva `true` solo para esas tres cadenas. El tipo `Rol` debe rechazar cualquier otra cadena (TS2322) y `Record<Rol, number>` debe exigir los tres roles (TS2741 si falta uno).",
  starter: {
    "/roles.ts": `export const ROLES = ["admin", "editor", "lector"];

export type Rol = string;

export function esRol(x: unknown): boolean {
  return typeof x === "string";
}
`,
  },
  tests: {
    "/roles.test.ts": `import { ROLES, esRol } from "./roles";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": \`import { ROLES, esRol, type Rol } fr\` + \`om "./roles";\\n\` + cuerpo,
});

test("ROLES conserva el orden", () => {
  expect([...ROLES]).toEqual(["admin", "editor", "lector"]);
});

test("esRol solo acepta los tres roles", () => {
  expect(esRol("admin")).toBe(true);
  expect(esRol("lector")).toBe(true);
  expect(esRol("root")).toBe(false);
  expect(esRol("")).toBe(false);
  expect(esRol(1)).toBe(false);
  expect(esRol(null)).toBe(false);
});

test("esRol estrecha unknown a Rol", async () => {
  await expectNoTypeErrors(
    uso("export function f(x: unknown): Rol { if (esRol(x)) { const r: Rol = x; return r; } return 'admin'; }\\n"),
  );
});

test("Rol rechaza otras cadenas (TS2322)", async () => {
  await expectTypeError(uso('export const r: Rol = "root";\\n'), 2322);
});

test("Rol acepta los tres roles", async () => {
  await expectNoTypeErrors(uso('export const rs: Rol[] = ["admin", "editor", "lector"];\\n'));
});

test("Record<Rol, number> exige los tres roles (TS2741)", async () => {
  await expectTypeError(uso("export const p: Record<Rol, number> = { admin: 1, editor: 2 };\\n"), 2741);
});

test("ROLES es de solo lectura (TS2339 al hacer push)", async () => {
  await expectTypeError(uso('ROLES.push("x");\\n'), 2339);
});
`,
  },
  solution: {
    "/roles.ts": `export const ROLES = ["admin", "editor", "lector"] as const;

export type Rol = (typeof ROLES)[number];

export function esRol(x: unknown): x is Rol {
  return ROLES.some((rol) => rol === x);
}
`,
  },
  hints: [
    "Añade `as const` al array y deriva el tipo con `(typeof ROLES)[number]`.",
    "Para comparar sin aserciones: `ROLES.some((rol) => rol === x)`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [enumAObjeto, rutasSatisfies, leerConfig, roles];
