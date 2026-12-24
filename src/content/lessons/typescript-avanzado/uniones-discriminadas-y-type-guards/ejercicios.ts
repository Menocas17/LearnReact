import type { ExerciseDef } from "@/content/types";

const figurasExhaustivas: ExerciseDef = {
  id: "ts-figuras-exhaustivas",
  title: "Una figura nueva y el compilador te avisa",
  language: "ts",
  concepts: ["ts.uniones-discriminadas"],
  instructions: "Producto acaba de añadir el triángulo al editor de figuras, y el compilador ya se queja en `/figuras.ts`: las funciones `area` y `etiqueta` terminan en `assertNever(figura)` y ahora la figura que llega ahí puede ser un `triangulo`. Añade el caso `\"triangulo\"` a las dos funciones, SIN tocar la unión `Figura`, SIN usar `any` y SIN quitar el `default` con `assertNever`.\n\n- `area` del triángulo: `base * altura / 2`.\n- `etiqueta` del triángulo: `\"Triángulo de base B y altura H\"` (por ejemplo `\"Triángulo de base 4 y altura 3\"`).\n\nQué se prueba: el estrechamiento de una unión discriminada por `tipo` dentro de un `switch` y la comprobación de exhaustividad con `never` (el error TS2345 de `assertNever` al faltar un caso). Los tests comprueban con el compilador real que ya no hay errores y, además, que sigue habiendo exhaustividad: si se añadiera otra figura a la unión, el compilador volvería a señalar las dos funciones.",
  starter: {
      "/figuras.ts": `export type Figura =
  | { tipo: "circulo"; radio: number }
  | { tipo: "cuadrado"; lado: number }
  | { tipo: "rectangulo"; ancho: number; alto: number }
  | { tipo: "triangulo"; base: number; altura: number };

export function assertNever(valor: never): never {
  throw new Error(\`Figura no soportada: \${JSON.stringify(valor)}\`);
}

export function area(figura: Figura): number {
  switch (figura.tipo) {
    case "circulo":
      return Math.PI * figura.radio ** 2;
    case "cuadrado":
      return figura.lado ** 2;
    case "rectangulo":
      return figura.ancho * figura.alto;
    default:
      return assertNever(figura);
  }
}

export function etiqueta(figura: Figura): string {
  switch (figura.tipo) {
    case "circulo":
      return \`Círculo de radio \${figura.radio}\`;
    case "cuadrado":
      return \`Cuadrado de lado \${figura.lado}\`;
    case "rectangulo":
      return \`Rectángulo de \${figura.ancho} por \${figura.alto}\`;
    default:
      return assertNever(figura);
  }
}
`,
    },
  tests: {
      "/figuras.test.ts": `import { area, etiqueta } from "./figuras";

test("área de las figuras", () => {
  expect(area({ tipo: "cuadrado", lado: 3 })).toBe(9);
  expect(area({ tipo: "rectangulo", ancho: 2, alto: 5 })).toBe(10);
  expect(area({ tipo: "circulo", radio: 1 })).toBeCloseTo(Math.PI, 5);
  expect(area({ tipo: "triangulo", base: 4, altura: 3 })).toBe(6);
});

test("etiqueta de las figuras", () => {
  expect(etiqueta({ tipo: "circulo", radio: 2 })).toBe("Círculo de radio 2");
  expect(etiqueta({ tipo: "triangulo", base: 4, altura: 3 })).toBe("Triángulo de base 4 y altura 3");
});

test("compila sin errores de tipos y sin any", async () => {
  expect(studentFiles()["/figuras.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
});

test("sigue siendo exhaustivo: una figura nueva volvería a dar error en area y etiqueta", async () => {
  const fuente = studentFiles()["/figuras.ts"];
  const ampliado = fuente.replace(/(\\|\\s*\\{\\s*tipo:\\s*"triangulo";[^}]*\\})/, \`$1\\n  | { tipo: "hexagono"; lado: number }\`);
  expect(ampliado).not.toBe(fuente);
  const errores = (await diagnostics({ ...studentFiles(), "/figuras.ts": ampliado })).filter((d) => d.code === 2345);
  expect(errores.length).toBeGreaterThan(1);
});
`,
    },
  solution: {
      "/figuras.ts": `export type Figura =
  | { tipo: "circulo"; radio: number }
  | { tipo: "cuadrado"; lado: number }
  | { tipo: "rectangulo"; ancho: number; alto: number }
  | { tipo: "triangulo"; base: number; altura: number };

export function assertNever(valor: never): never {
  throw new Error(\`Figura no soportada: \${JSON.stringify(valor)}\`);
}

export function area(figura: Figura): number {
  switch (figura.tipo) {
    case "circulo":
      return Math.PI * figura.radio ** 2;
    case "cuadrado":
      return figura.lado ** 2;
    case "rectangulo":
      return figura.ancho * figura.alto;
    case "triangulo":
      return (figura.base * figura.altura) / 2;
    default:
      return assertNever(figura);
  }
}

export function etiqueta(figura: Figura): string {
  switch (figura.tipo) {
    case "circulo":
      return \`Círculo de radio \${figura.radio}\`;
    case "cuadrado":
      return \`Cuadrado de lado \${figura.lado}\`;
    case "rectangulo":
      return \`Rectángulo de \${figura.ancho} por \${figura.alto}\`;
    case "triangulo":
      return \`Triángulo de base \${figura.base} y altura \${figura.altura}\`;
    default:
      return assertNever(figura);
  }
}
`,
    },
  hints: [
    "Dentro de `case \"triangulo\":` el compilador ya sabe que `figura` tiene `base` y `altura`; no hace falta ningún cast.",
    "Si pones `default: return 0` el programa compila, pero pierdes el aviso del compilador: los tests lo detectan."
  ],
};

const estadoPeticion: ExerciseDef = {
  id: "ts-estado-peticion",
  title: "Una petición sin estados imposibles",
  language: "ts",
  concepts: ["ts.uniones-discriminadas"],
  instructions: "En el ticket del perfil se veía \"Cargando…\" y el error a la vez porque el estado era un objeto plano con `cargando: boolean`, `datos?` y `error?`. En `/peticion.ts` sustituye ese tipo por una **unión discriminada** `Peticion<T>` con la propiedad literal `estado` y exactamente estos cuatro miembros:\n\n- `{ estado: \"inactiva\" }`\n- `{ estado: \"cargando\" }`\n- `{ estado: \"exito\"; datos: T }`\n- `{ estado: \"error\"; mensaje: string }`\n\nDespués implementa `describir(peticion: Peticion<Usuario>): string` con un `switch` sobre `estado` (sin `default`, sin `any` y sin aserciones `as`): `\"Sin empezar\"`, `\"Cargando…\"`, `\"Hola, <nombre>\"` y `\"Error: <mensaje>\"`.\n\nQué se prueba: con el compilador real, que los cuatro estados válidos compilan y que las combinaciones imposibles (éxito sin datos, carga con datos, error sin mensaje) dan un error de tipos TS2322 o TS2353; que leer `datos` sin comprobar `estado` da TS2339; y que `describir` cubre todos los casos (sin eso, `string` como retorno daría TS2366).",
  starter: {
      "/peticion.ts": `export interface Usuario {
  id: number;
  nombre: string;
}

// Este tipo permite estados imposibles: cargando y con error a la vez, éxito sin datos...
export type Peticion<T> = {
  cargando: boolean;
  datos?: T;
  error?: string;
};

export function describir(peticion: Peticion<Usuario>): string {
  void peticion;
  return "";
}
`,
    },
  tests: {
      "/peticion.test.ts": `import { describir } from "./peticion";

const MOD = "." + "/peticion";
const PRELUDIO = \`import type { Peticion, Usuario } from "\${MOD}";
const ana: Usuario = { id: 1, nombre: "Ana" };
\`;

async function comprueba(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": PRELUDIO + cuerpo });
}

async function falla(cuerpo: string, codigos: number[]) {
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": PRELUDIO + cuerpo });
  expect(d.some((x) => x.file === "/uso.ts" && codigos.includes(x.code))).toBe(true);
}

test("describir cada estado", () => {
  expect(describir({ estado: "inactiva" })).toBe("Sin empezar");
  expect(describir({ estado: "cargando" })).toBe("Cargando…");
  expect(describir({ estado: "exito", datos: { id: 2, nombre: "Luis" } })).toBe("Hola, Luis");
  expect(describir({ estado: "error", mensaje: "404" })).toBe("Error: 404");
});

test("el archivo compila (sin any, sin as, sin default)", async () => {
  const src = studentFiles()["/peticion.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\sas\\s/);
  expect(src).not.toMatch(/\\bdefault\\b/);
  await expectNoTypeErrors(studentFiles());
});

test("los cuatro estados válidos compilan, también con otro tipo de datos", async () => {
  await comprueba(\`
const a: Peticion<Usuario> = { estado: "inactiva" };
const b: Peticion<Usuario> = { estado: "cargando" };
const c: Peticion<Usuario> = { estado: "exito", datos: ana };
const d: Peticion<Usuario> = { estado: "error", mensaje: "falló" };
const e: Peticion<number> = { estado: "exito", datos: 5 };
\`);
});

test("éxito sin datos es un error de tipos", async () => {
  await falla(\`const x: Peticion<Usuario> = { estado: "exito" };\`, [2322]);
});

test("cargando con datos es un error de tipos", async () => {
  await falla(\`const x: Peticion<Usuario> = { estado: "cargando", datos: ana };\`, [2322, 2353]);
});

test("error sin mensaje y estados desconocidos son errores de tipos", async () => {
  await falla(\`const x: Peticion<Usuario> = { estado: "error" };\`, [2322]);
  await falla(\`const y: Peticion<Usuario> = { estado: "cancelada" };\`, [2322]);
});

test("leer datos sin comprobar el estado es un error (TS2339)", async () => {
  await falla(\`export function f(p: Peticion<Usuario>) { return p.datos; }\`, [2339]);
});
`,
    },
  solution: {
      "/peticion.ts": `export interface Usuario {
  id: number;
  nombre: string;
}

export type Peticion<T> =
  | { estado: "inactiva" }
  | { estado: "cargando" }
  | { estado: "exito"; datos: T }
  | { estado: "error"; mensaje: string };

export function describir(peticion: Peticion<Usuario>): string {
  switch (peticion.estado) {
    case "inactiva":
      return "Sin empezar";
    case "cargando":
      return "Cargando…";
    case "exito":
      return \`Hola, \${peticion.datos.nombre}\`;
    case "error":
      return \`Error: \${peticion.mensaje}\`;
  }
}
`,
    },
  hints: [
    "Cada miembro de la unión solo tiene las propiedades que tienen sentido en ese estado. Así el compilador puede decidir qué hay en cada `case`.",
    "`export type Peticion<T> = | { estado: \"inactiva\" } | ...`; dentro de `case \"exito\":`, `peticion.datos` ya es un `Usuario`."
  ],
};

const typeGuardsPropios: ExerciseDef = {
  id: "ts-type-guards-propios",
  title: "Guards que dicen la verdad",
  language: "ts",
  concepts: ["ts.type-guards"],
  instructions: "Los datos de `JSON.parse` y de `fetch` llegan como `unknown` o `any`; el tipo no es una verdad hasta que alguien la comprueba. En `/guards.ts` implementa, SIN `any`:\n\n1. `esUsuario(x: unknown): x is Usuario`: `true` solo si `x` es un objeto no nulo (no array) con `id` número finito, `nombre` string y, si existe `email`, también string.\n2. `esNoNulo<T>(x: T): x is NonNullable<T>`: `false` solo para `null` y `undefined` (`0`, `\"\"` y `false` son válidos).\n3. `asegurarUsuario(x: unknown): asserts x is Usuario`: no devuelve nada si `x` es un usuario y lanza un `TypeError` con el mensaje `\"No es un usuario\"` si no lo es.\n4. `esArrayDe<T>(x: unknown, guard: (item: unknown) => item is T): x is T[]`: `true` si `x` es un array y todos sus elementos pasan `guard` (un array vacío cuenta).\n\nQué se prueba: en ejecución, que cada guard rechaza los valores que no cumplen (un guard que miente haría que el compilador confíe en datos inválidos); con el compilador real, que los predicados (`x is T`) y la aserción (`asserts x is T`) estrechan los tipos: `[1, null].filter(esNoNulo)` es `number[]`, y tras `asegurarUsuario(v)` se puede leer `v.nombre`.",
  starter: {
      "/guards.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
}

// Hoy todos "aprueban" (o rechazan) sin mirar nada.
export function esUsuario(x: unknown): x is Usuario {
  return true;
}

export function esNoNulo<T>(x: T): x is NonNullable<T> {
  return !!x;
}

export function asegurarUsuario(x: unknown): asserts x is Usuario {
  void x;
}

export function esArrayDe<T>(x: unknown, guard: (item: unknown) => item is T): x is T[] {
  void guard;
  return Array.isArray(x);
}
`,
    },
  tests: {
      "/guards.test.ts": `import { esUsuario, esNoNulo, asegurarUsuario, esArrayDe } from "./guards";

const MOD = "." + "/guards";

test("esUsuario acepta usuarios válidos", () => {
  expect(esUsuario({ id: 1, nombre: "Ana" })).toBe(true);
  expect(esUsuario({ id: 2, nombre: "Luis", email: "l@x.es", extra: true })).toBe(true);
});

test("esUsuario rechaza lo que no lo es", () => {
  expect(esUsuario(null)).toBe(false);
  expect(esUsuario(undefined)).toBe(false);
  expect(esUsuario("Ana")).toBe(false);
  expect(esUsuario([])).toBe(false);
  expect(esUsuario({})).toBe(false);
  expect(esUsuario({ id: "1", nombre: "Ana" })).toBe(false);
  expect(esUsuario({ id: NaN, nombre: "Ana" })).toBe(false);
  expect(esUsuario({ id: 1 })).toBe(false);
  expect(esUsuario({ id: 1, nombre: 5 })).toBe(false);
  expect(esUsuario({ id: 1, nombre: "Ana", email: 3 })).toBe(false);
});

test("esNoNulo solo descarta null y undefined", () => {
  expect(esNoNulo(0)).toBe(true);
  expect(esNoNulo("")).toBe(true);
  expect(esNoNulo(false)).toBe(true);
  expect(esNoNulo(null)).toBe(false);
  expect(esNoNulo(undefined)).toBe(false);
  expect([0, null, 1, undefined, ""].filter(esNoNulo)).toEqual([0, 1, ""]);
});

test("asegurarUsuario lanza TypeError si no es usuario", () => {
  expect(() => asegurarUsuario({ id: 1, nombre: "Ana" })).not.toThrow();
  expect(() => asegurarUsuario({ id: "1" })).toThrow(TypeError);
  expect(() => asegurarUsuario(null)).toThrow("No es un usuario");
});

test("esArrayDe comprueba cada elemento", () => {
  const esNumero = (x: unknown): x is number => typeof x === "number";
  expect(esArrayDe([1, 2, 3], esNumero)).toBe(true);
  expect(esArrayDe([], esNumero)).toBe(true);
  expect(esArrayDe([1, "2"], esNumero)).toBe(false);
  expect(esArrayDe("123", esNumero)).toBe(false);
  expect(esArrayDe([{ id: 1, nombre: "A" }], esUsuario)).toBe(true);
  expect(esArrayDe([{ id: 1 }], esUsuario)).toBe(false);
});

test("sin any y con tipos que estrechan de verdad", async () => {
  expect(studentFiles()["/guards.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": \`import { esUsuario, esNoNulo, asegurarUsuario, esArrayDe } from "\${MOD}";
import type { Usuario } from "\${MOD}";

export function a(v: unknown): string {
  if (esUsuario(v)) return v.nombre;
  return "";
}
export const sinNulos: number[] = [1, null, 2].filter(esNoNulo);
export function b(v: unknown): number {
  asegurarUsuario(v);
  return v.id;
}
const esNum = (x: unknown): x is number => typeof x === "number";
export function c(v: unknown): number {
  return esArrayDe(v, esNum) ? v.reduce((s, n) => s + n, 0) : 0;
}
export function d(v: unknown): Usuario[] {
  return esArrayDe(v, esUsuario) ? v : [];
}
\`,
  });
});

test("no estrechan por sí solos: sin guard, un unknown no se puede leer", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`export function f(v: unknown) { return v.nombre; }\`,
    },
    18046,
  );
});
`,
    },
  solution: {
      "/guards.ts": `export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
}

export function esUsuario(x: unknown): x is Usuario {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return false;
  const campos = x as Record<string, unknown>;
  return (
    typeof campos.id === "number" &&
    Number.isFinite(campos.id) &&
    typeof campos.nombre === "string" &&
    (campos.email === undefined || typeof campos.email === "string")
  );
}

export function esNoNulo<T>(x: T): x is NonNullable<T> {
  return x !== null && x !== undefined;
}

export function asegurarUsuario(x: unknown): asserts x is Usuario {
  if (!esUsuario(x)) throw new TypeError("No es un usuario");
}

export function esArrayDe<T>(x: unknown, guard: (item: unknown) => item is T): x is T[] {
  return Array.isArray(x) && x.every((item) => guard(item));
}
`,
    },
  hints: [
    "`typeof x === \"object\" && x !== null && !Array.isArray(x)` y luego lee las propiedades con un tipo intermedio como `Record<string, unknown>`.",
    "`esNoNulo`: `x !== null && x !== undefined` (o `x != null`). No uses `!!x`: descarta el 0 y la cadena vacía.",
    "Para `asegurarUsuario` usa la función `esUsuario` y lanza `new TypeError(\"No es un usuario\")` si devuelve `false`."
  ],
};

const reductorCarrito: ExerciseDef = {
  id: "ts-reductor-carrito",
  title: "Un reductor de carrito con acciones discriminadas",
  language: "ts",
  concepts: ["ts.uniones-discriminadas","ts.type-guards"],
  instructions: "El carrito de la tienda usa `useReducer`. En `/carrito.ts` ya están el estado y las acciones (una unión discriminada por `tipo`). Implementa `reducir(estado, accion)` con un `switch` exhaustivo y SIN mutar el estado recibido:\n\n- `\"agregar\"`: si el `id` ya está en el carrito, suma 1 a su `cantidad`; si no, lo añade con `cantidad: 1`.\n- `\"quitar\"`: elimina la línea con ese `id` (si no existe, el estado queda igual).\n- `\"fijarCantidad\"`: pone la `cantidad` indicada; si es `0` o menor, elimina la línea; si el `id` no existe, no hace nada.\n- `\"vaciar\"`: devuelve un carrito sin líneas.\n\nEl `default` debe llamar a `assertNever(accion)` (ya definido), que lanza un error si llega una acción desconocida en ejecución (por ejemplo, de un JSON mal formado).\n\nQué se prueba: el comportamiento en ejecución con los tipos ya borrados (inmutabilidad, orden, error con una acción desconocida) y, con el compilador real, que `reducir` rechaza acciones mal formadas (falta `id`: TS2345; tipo inexistente: TS2322) y que `reducir` compila sin `any`.",
  starter: {
      "/carrito.ts": `export interface Linea {
  id: number;
  cantidad: number;
}

export interface Carrito {
  lineas: readonly Linea[];
}

export type Accion =
  | { tipo: "agregar"; id: number }
  | { tipo: "quitar"; id: number }
  | { tipo: "fijarCantidad"; id: number; cantidad: number }
  | { tipo: "vaciar" };

export function assertNever(valor: never): never {
  throw new Error(\`Acción desconocida: \${JSON.stringify(valor)}\`);
}

export function reducir(estado: Carrito, accion: Accion): Carrito {
  void accion;
  return estado;
}
`,
    },
  tests: {
      "/carrito.test.ts": `import { reducir } from "./carrito";
import type { Carrito, Accion } from "./carrito";

const MOD = "." + "/carrito";
const vacio: Carrito = { lineas: [] };

test("agregar añade una línea o suma 1", () => {
  const uno = reducir(vacio, { tipo: "agregar", id: 7 });
  expect(uno.lineas).toEqual([{ id: 7, cantidad: 1 }]);
  const dos = reducir(uno, { tipo: "agregar", id: 7 });
  expect(dos.lineas).toEqual([{ id: 7, cantidad: 2 }]);
  const tres = reducir(dos, { tipo: "agregar", id: 9 });
  expect(tres.lineas).toEqual([{ id: 7, cantidad: 2 }, { id: 9, cantidad: 1 }]);
});

test("quitar elimina la línea y no falla si no existe", () => {
  const estado: Carrito = { lineas: [{ id: 1, cantidad: 3 }, { id: 2, cantidad: 1 }] };
  expect(reducir(estado, { tipo: "quitar", id: 1 }).lineas).toEqual([{ id: 2, cantidad: 1 }]);
  expect(reducir(estado, { tipo: "quitar", id: 99 }).lineas).toEqual(estado.lineas);
});

test("fijarCantidad cambia, elimina con 0 o menos e ignora ids desconocidos", () => {
  const estado: Carrito = { lineas: [{ id: 1, cantidad: 3 }] };
  expect(reducir(estado, { tipo: "fijarCantidad", id: 1, cantidad: 5 }).lineas).toEqual([{ id: 1, cantidad: 5 }]);
  expect(reducir(estado, { tipo: "fijarCantidad", id: 1, cantidad: 0 }).lineas).toEqual([]);
  expect(reducir(estado, { tipo: "fijarCantidad", id: 2, cantidad: 4 }).lineas).toEqual([{ id: 1, cantidad: 3 }]);
});

test("vaciar deja el carrito sin líneas", () => {
  expect(reducir({ lineas: [{ id: 1, cantidad: 3 }] }, { tipo: "vaciar" }).lineas).toEqual([]);
});

test("no muta el estado recibido", () => {
  const estado: Carrito = { lineas: [{ id: 1, cantidad: 1 }] };
  const copia = JSON.stringify(estado);
  reducir(estado, { tipo: "agregar", id: 1 });
  reducir(estado, { tipo: "fijarCantidad", id: 1, cantidad: 9 });
  reducir(estado, { tipo: "quitar", id: 1 });
  expect(JSON.stringify(estado)).toBe(copia);
});

test("una acción desconocida en ejecución lanza", () => {
  expect(() => reducir(vacio, { tipo: "regalar" } as unknown as Accion)).toThrow("Acción desconocida");
});

test("compila, sin any, y rechaza acciones mal formadas", async () => {
  expect(studentFiles()["/carrito.ts"]).not.toMatch(/\\bany\\b/);
  expect(studentFiles()["/carrito.ts"]).toMatch(/assertNever\\(accion\\)/);
  await expectNoTypeErrors(studentFiles());
  const uso = (cuerpo: string) => ({
    ...studentFiles(),
    "/uso.ts": \`import { reducir } from "\${MOD}";\\nimport type { Carrito } from "\${MOD}";\\ndeclare const c: Carrito;\\n\${cuerpo}\`,
  });
  await expectNoTypeErrors(uso(\`reducir(c, { tipo: "agregar", id: 1 });\`));
  await expectTypeError(uso(\`reducir(c, { tipo: "agregar" });\`), 2345);
  await expectTypeError(uso(\`reducir(c, { tipo: "regalar" });\`), 2322);
});

test("sigue siendo exhaustivo: una acción nueva volvería a dar error en reducir", async () => {
  const fuente = studentFiles()["/carrito.ts"];
  const ampliado = fuente.replace(/(\\|\\s*\\{\\s*tipo:\\s*"vaciar"\\s*\\})/, \`$1\\n  | { tipo: "cupon"; codigo: string }\`);
  expect(ampliado).not.toBe(fuente);
  const errores = (await diagnostics({ ...studentFiles(), "/carrito.ts": ampliado })).filter((d) => d.code === 2345);
  expect(errores.length).toBeGreaterThan(0);
});
`,
    },
  solution: {
      "/carrito.ts": `export interface Linea {
  id: number;
  cantidad: number;
}

export interface Carrito {
  lineas: readonly Linea[];
}

export type Accion =
  | { tipo: "agregar"; id: number }
  | { tipo: "quitar"; id: number }
  | { tipo: "fijarCantidad"; id: number; cantidad: number }
  | { tipo: "vaciar" };

export function assertNever(valor: never): never {
  throw new Error(\`Acción desconocida: \${JSON.stringify(valor)}\`);
}

export function reducir(estado: Carrito, accion: Accion): Carrito {
  switch (accion.tipo) {
    case "agregar": {
      const existe = estado.lineas.some((l) => l.id === accion.id);
      return {
        lineas: existe
          ? estado.lineas.map((l) => (l.id === accion.id ? { ...l, cantidad: l.cantidad + 1 } : l))
          : [...estado.lineas, { id: accion.id, cantidad: 1 }],
      };
    }
    case "quitar":
      return { lineas: estado.lineas.filter((l) => l.id !== accion.id) };
    case "fijarCantidad":
      if (accion.cantidad <= 0) return { lineas: estado.lineas.filter((l) => l.id !== accion.id) };
      return {
        lineas: estado.lineas.map((l) => (l.id === accion.id ? { ...l, cantidad: accion.cantidad } : l)),
      };
    case "vaciar":
      return { lineas: [] };
    default:
      return assertNever(accion);
  }
}
`,
    },
  hints: [
    "Para `agregar` usa `map` si existe la línea y `[...lineas, nueva]` si no; así no mutas el array.",
    "`fijarCantidad` con cantidad <= 0 es lo mismo que `quitar`: puedes reutilizar el `filter`."
  ],
};

export const ejercicios: readonly ExerciseDef[] = [figurasExhaustivas, estadoPeticion, typeGuardsPropios, reductorCarrito];
