import type { ExerciseDef } from "@/content/types";

/**
 * Nota sobre el entorno de ejercicios: el compilador del sandbox trabaja sobre archivos virtuales,
 * sin `node_modules` y con `skipLibCheck` activo (los errores DENTRO de un .d.ts no se comunican;
 * lo que se comprueba es cómo los usa el resto del código). Por eso, un import de un paquete sin
 * declaración da TS2307 aquí (en un proyecto real con el paquete instalado daría TS7016).
 */

const sinAny = `
function sinComentarios(src: string) {
  return src.replace(/\\/\\*[\\s\\S]*?\\*\\//g, "").replace(/\\/\\/.*$/gm, "");
}
`;

// ---------------------------------------------------------------------------
// 1. Declarar un módulo JavaScript sin tipos
// ---------------------------------------------------------------------------

const moduloSinTipos: ExerciseDef = {
  id: "ts-decl-modulo-sin-tipos",
  title: "Dale tipos a tiny-confetti",
  language: "ts",
  concepts: ["ts.declaraciones"],
  instructions:
    "El paquete `tiny-confetti` (solo JavaScript, sin tipos) se usa en `/uso.ts`, pero el compilador no encuentra su declaración (en el sandbox da TS2307; en un proyecto real con el paquete instalado, TS7016). Completa `/tiny-confetti.d.ts` con un bloque `declare module \"tiny-confetti\" { … }` que declare: la interfaz exportada `Opciones` con `cantidad?: number` y `colores?: string[]`; la función `lanzar(opciones?: Opciones): void`; y la constante `VERSION: string`. No uses `any` ni la forma corta `declare module \"tiny-confetti\";` (que convertiría todo en `any`), y no añadas `import` ni `export` de primer nivel: con ellos el archivo sería un módulo y `declare module` dejaría de declarar uno nuevo.",
  starter: {
    "/tiny-confetti.d.ts": `// TODO: declara el módulo "tiny-confetti"
`,
    "/uso.ts": `import { lanzar, VERSION } from "tiny-confetti";
import type { Opciones } from "tiny-confetti";

const opciones: Opciones = { cantidad: 80, colores: ["rojo", "azul"] };

lanzar();
lanzar(opciones);
lanzar({ cantidad: 10 });

export const version: string = VERSION;
`,
  },
  tests: {
    "/modulo.test.ts": `${sinAny}
test("el uso de tiny-confetti compila sin errores", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("los argumentos se comprueban: cantidad debe ser number (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/otro.ts": "import { lanzar } from 'tiny-confetti'; lanzar({ cantidad: 'muchos' });" }, 2322);
});

test("las claves desconocidas se rechazan (TS2353) y colores es una lista de strings", async () => {
  await expectTypeError({ ...studentFiles(), "/otro.ts": "import { lanzar } from 'tiny-confetti'; lanzar({ cantidad: 1, sonido: true });" }, 2353);
  await expectTypeError({ ...studentFiles(), "/otro.ts": "import { lanzar } from 'tiny-confetti'; lanzar({ colores: [1, 2] });" }, 2322);
});

test("lanzar no devuelve nada y VERSION es string", async () => {
  await expectTypeError({ ...studentFiles(), "/otro.ts": "import { lanzar } from 'tiny-confetti'; export const r: number = lanzar();" }, 2322);
  await expectTypeError({ ...studentFiles(), "/otro.ts": "import { VERSION } from 'tiny-confetti'; export const v: number = VERSION;" }, 2322);
});

test("sin any y sin la declaración abreviada", () => {
  const d = sinComentarios(studentFiles()["/tiny-confetti.d.ts"]);
  expect(d).not.toMatch(/\\bany\\b/);
  expect(d).not.toMatch(/declare\\s+module\\s+["']tiny-confetti["']\\s*;/);
  expect(d).toMatch(/declare\\s+module\\s+["']tiny-confetti["']\\s*\\{/);
});
`,
  },
  solution: {
    "/tiny-confetti.d.ts": `declare module "tiny-confetti" {
  export interface Opciones {
    cantidad?: number;
    colores?: string[];
  }
  export function lanzar(opciones?: Opciones): void;
  export const VERSION: string;
}
`,
    "/uso.ts": `import { lanzar, VERSION } from "tiny-confetti";
import type { Opciones } from "tiny-confetti";

const opciones: Opciones = { cantidad: 80, colores: ["rojo", "azul"] };

lanzar();
lanzar(opciones);
lanzar({ cantidad: 10 });

export const version: string = VERSION;
`,
  },
  hints: [
    "Todo va dentro de las llaves de declare module: export interface …, export function …, export const ….",
    "En un archivo de declaración se escriben firmas sin cuerpo: export function lanzar(opciones?: Opciones): void;",
  ],
};

// ---------------------------------------------------------------------------
// 2. Ampliar Window
// ---------------------------------------------------------------------------

const ampliarWindow: ExerciseDef = {
  id: "ts-decl-ampliar-window",
  title: "window.analytics tipado",
  language: "ts",
  concepts: ["ts.declaraciones"],
  instructions:
    "Un script de analítica define `window.analytics` en tiempo de ejecución, pero TypeScript no lo sabe (TS2339 en `/uso.ts`). El tipo `Analytics` ya existe en `/analytics.ts`. Arregla `/global.d.ts` para que `Window` tenga la propiedad `analytics: Analytics` SIN perder el resto de `Window` (`innerWidth`, `location`…). Piensa en lo que significa que ese archivo tenga un `import`.",
  starter: {
    "/analytics.ts": `export interface Analytics {
  track(evento: string, datos?: Record<string, string | number>): void;
}
`,
    "/global.d.ts": `import type { Analytics } from "./analytics";

interface Window {
  analytics: Analytics;
}
`,
    "/uso.ts": `export function registrarClic(id: number) {
  window.analytics.track("clic", { id });
  return window.innerWidth;
}
`,
  },
  tests: {
    "/window.test.ts": `${sinAny}
const dom = { dom: true };
const con = (uso: string) => ({ ...studentFiles(), "/otro.ts": uso });

test("window.analytics compila y Window conserva sus propiedades", async () => {
  await expectNoTypeErrors(studentFiles(), dom);
  await expectNoTypeErrors(con("export const w: number = window.innerWidth; export const l: string = window.location.href;"), dom);
});

test("track comprueba sus argumentos (TS2345)", async () => {
  await expectTypeError(con("window.analytics.track(1);\\nexport {};"), 2345, dom);
  await expectTypeError(con("window.analytics.track('x', { id: true });\\nexport {};"), 2322, dom);
});

test("una propiedad mal escrita sigue siendo un error (TS2339)", async () => {
  await expectTypeError(con("window.analitycs;\\nexport {};"), 2339, dom);
});

test("la ampliación usa declare global y reutiliza el tipo Analytics", () => {
  const d = sinComentarios(studentFiles()["/global.d.ts"]);
  // Dos formas válidas: declare global con import, o un script con import("./analytics").
  expect(d).toMatch(/declare\\s+global|import\\(/);
  expect(d).toMatch(/\\bAnalytics\\b/);
  expect(d).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/analytics.ts": `export interface Analytics {
  track(evento: string, datos?: Record<string, string | number>): void;
}
`,
    "/global.d.ts": `import type { Analytics } from "./analytics";

declare global {
  interface Window {
    analytics: Analytics;
  }
}
`,
    "/uso.ts": `export function registrarClic(id: number) {
  window.analytics.track("clic", { id });
  return window.innerWidth;
}
`,
  },
  hints: [
    "Un archivo con import o export de primer nivel es un módulo: lo que declara queda dentro de él.",
    "Envuelve la interfaz en declare global { … } para fusionarla con la Window global.",
  ],
};

// ---------------------------------------------------------------------------
// 3. Un .d.ts para una librería JavaScript propia
// ---------------------------------------------------------------------------

const FORMATO_JS = `export const IVA = 0.21;

export function precio(valor, simbolo = "€") {
  return valor.toFixed(2) + " " + simbolo;
}

export function total(...importes) {
  return importes.reduce((suma, n) => suma + n, 0);
}

export class Carrito {
  #lineas = [];

  constructor(moneda = "€") {
    this.moneda = moneda;
  }

  anadir(nombre, importe) {
    this.#lineas.push({ nombre, importe });
    return this;
  }

  get total() {
    return total(...this.#lineas.map((l) => l.importe));
  }

  lineas() {
    return [...this.#lineas];
  }
}
`;

const FORMATO_USO = `import { Carrito, IVA, precio, total } from "./formato";

const carrito = new Carrito();
carrito.anadir("Taza", 12.5).anadir("Plato", 8);

export const importe: number = carrito.total * (1 + IVA);
export const texto: string = precio(importe);
export const suma: number = total(1, 2, 3);
export const moneda: string = new Carrito("USD").moneda;
export const nombres: string[] = carrito.lineas().map((l) => l.nombre);
`;

const jsConTipos: ExerciseDef = {
  id: "ts-decl-js-con-tipos",
  title: "Un .d.ts para formato.js",
  language: "ts",
  concepts: ["ts.declaraciones"],
  instructions:
    "`/formato.js` es una pequeña librería de JavaScript con su implementación ya hecha (no la toques). Escribe `/formato.d.ts` con sus tipos: la constante `IVA: number`; `precio(valor: number, simbolo?: string): string`; `total(...importes: number[]): number`; y la clase `Carrito`, con el constructor `new Carrito(moneda?: string)`, la propiedad `moneda: string`, el método `anadir(nombre: string, importe: number)` que devuelve `this` (para poder encadenar), el getter de solo lectura `total: number` y el método `lineas()` que devuelve un array de solo lectura de `{ nombre: string; importe: number }`. Con un `formato.d.ts` junto a `formato.js`, TypeScript usa el `.d.ts` para `import … from \"./formato\"`. En un archivo de declaración, las funciones y clases a nivel de módulo se declaran con `export declare` (o `export function`/`export class` sin cuerpo). Sin `any`.",
  starter: {
    "/formato.js": FORMATO_JS,
    "/formato.d.ts": `// TODO: describe los exports de formato.js
export {};
`,
    "/uso.ts": FORMATO_USO,
  },
  tests: {
    "/formato.test.ts": `import { Carrito, IVA, precio, total } from "./formato";
${sinAny}
// El compilador del sandbox solo recibe .ts y .d.ts: formato.js es la implementación en ejecución.
const soloTipos = () => Object.fromEntries(Object.entries(studentFiles()).filter(([ruta]) => !ruta.endsWith(".js")));
const imp = (nombres: string) => "import " + nombres + " from \\x22./formato\\x22;\\n";
const con = (uso: string) => ({ ...soloTipos(), "/otro.ts": uso });

test("la implementación sigue funcionando (el .js no se toca)", () => {
  expect(IVA).toBe(0.21);
  expect(precio(5)).toBe("5.00 €");
  expect(total(1, 2, 3)).toBe(6);
  const c = new Carrito().anadir("a", 2).anadir("b", 3);
  expect(c.total).toBe(5);
  expect(c.lineas()).toEqual([{ nombre: "a", importe: 2 }, { nombre: "b", importe: 3 }]);
});

test("el uso de la librería compila con los tipos del .d.ts", async () => {
  await expectNoTypeErrors(soloTipos());
});

test("las funciones comprueban sus argumentos", async () => {
  await expectTypeError(con(imp("{ precio }") + "precio('5');"), 2345);
  await expectTypeError(con(imp("{ precio }") + "precio(5, 1);"), 2345);
  await expectTypeError(con(imp("{ total }") + "total(1, 'a');"), 2345);
  await expectTypeError(con(imp("{ precio }") + "export const n: number = precio(5);"), 2322);
});

test("Carrito: constructor, encadenado, getter de solo lectura y líneas", async () => {
  await expectTypeError(con(imp("{ Carrito }") + "new Carrito().anadir('solo nombre');"), 2554);
  await expectTypeError(con(imp("{ Carrito }") + "new Carrito(5);"), 2345);
  await expectTypeError(con(imp("{ Carrito }") + "new Carrito().total = 3;"), 2540);
  await expectNoTypeErrors(con(imp("{ Carrito }") + "export const t: number = new Carrito().anadir('a', 1).anadir('b', 2).total;"));
  await expectTypeError(con(imp("{ Carrito }") + "const c = new Carrito(); c.lineas().push({ nombre: 'x', importe: 1 });"), 2339);
});

test("IVA es number y no hay any", async () => {
  await expectTypeError(con(imp("{ IVA }") + "export const s: string = IVA;"), 2322);
  expect(sinComentarios(studentFiles()["/formato.d.ts"])).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/formato.js": FORMATO_JS,
    "/formato.d.ts": `export declare const IVA: number;

export declare function precio(valor: number, simbolo?: string): string;

export declare function total(...importes: number[]): number;

export declare class Carrito {
  constructor(moneda?: string);
  moneda: string;
  anadir(nombre: string, importe: number): this;
  get total(): number;
  lineas(): readonly { nombre: string; importe: number }[];
}
`,
    "/uso.ts": FORMATO_USO,
  },
  hints: [
    "Las firmas no llevan cuerpo: termina cada una en punto y coma.",
    "Para el getter, usa get total(): number; para un array de solo lectura, readonly T[].",
    "anadir devuelve this (el tipo this, no Carrito) para que el encadenado funcione también en subclases.",
  ],
};

// ---------------------------------------------------------------------------
// 4. Tipar imports de assets con comodines
// ---------------------------------------------------------------------------

const assets: ExerciseDef = {
  id: "ts-decl-assets-comodin",
  title: "Importar SVG y CSS Modules con tipos",
  language: "ts",
  concepts: ["ts.declaraciones"],
  instructions:
    "El empaquetador (Vite, Next…) permite `import logo from \"./logo.svg\"` y `import estilos from \"./boton.module.css\"`, pero TypeScript no sabe qué son. En `/assets.d.ts` declara, con módulos ambiente con comodín: `*.svg`, cuyo export por defecto es un `string` (la URL); y `*.module.css`, cuyo export por defecto es un objeto de solo lectura de claves string y valores string (`Readonly<Record<string, string>>`). No declares un comodín que lo acepte todo (`\"*\"`): un import de `./datos.csv` debe seguir dando TS2307. El archivo no debe tener `import` ni `export` de primer nivel.",
  starter: {
    "/assets.d.ts": `// TODO: declara los módulos "*.svg" y "*.module.css"
`,
    "/uso.ts": `import logo from "./logo.svg";
import estilos from "./boton.module.css";

export const imagen: string = logo;
export const clase: string = estilos.primario;
export const mayusculas: string = estilos.secundario.toUpperCase();
`,
  },
  tests: {
    "/assets.test.ts": `${sinAny}
const con = (uso: string) => ({ ...studentFiles(), "/otro.ts": uso });

test("los imports de SVG y CSS Modules compilan", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("un SVG importado es un string, no un number (TS2322)", async () => {
  await expectTypeError(con("import l from './x.svg'; export const n: number = l;"), 2322);
});

test("las clases de un CSS Module son strings (TS2322)", async () => {
  await expectTypeError(con("import e from './y.module.css'; export const n: number = e.cualquiera;"), 2322);
});

test("el comodín no abarca todo: otros archivos siguen sin módulo (TS2307)", async () => {
  await expectTypeError(con("import d from './datos.csv'; export default d;"), 2307);
  await expectTypeError(con("import c from './global.css'; export default c;"), 2307);
});

test("sin any, y sin import/export de primer nivel", () => {
  const d = sinComentarios(studentFiles()["/assets.d.ts"]);
  expect(d).not.toMatch(/\\bany\\b/);
  // Sin import/export de primer nivel (los de dentro de las llaves de declare module sí valen).
  let plano = d;
  while (/\\{[^{}]*\\}/.test(plano)) plano = plano.replace(/\\{[^{}]*\\}/g, "");
  expect(plano).not.toMatch(/\\b(?:import|export)\\b/);
  expect(d).toMatch(/declare\\s+module\\s+["']\\*\\.svg["']/);
  expect(d).toMatch(/declare\\s+module\\s+["']\\*\\.module\\.css["']/);
});
`,
  },
  solution: {
    "/assets.d.ts": `declare module "*.svg" {
  const src: string;
  export default src;
}

declare module "*.module.css" {
  const clases: Readonly<Record<string, string>>;
  export default clases;
}
`,
    "/uso.ts": `import logo from "./logo.svg";
import estilos from "./boton.module.css";

export const imagen: string = logo;
export const clase: string = estilos.primario;
export const mayusculas: string = estilos.secundario.toUpperCase();
`,
  },
  hints: [
    "Un módulo ambiente con comodín: declare module \"*.svg\" { const src: string; export default src; }.",
    "Para CSS Modules, el valor por defecto es un Readonly<Record<string, string>>.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [moduloSinTipos, ampliarWindow, jsConTipos, assets];
