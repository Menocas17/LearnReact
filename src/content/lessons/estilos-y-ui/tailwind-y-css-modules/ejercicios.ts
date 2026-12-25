import type { ExerciseDef } from "@/content/types";

const miniGenerador: ExerciseDef = {
  id: "tw-mini-generador",
  title: "Un mini Tailwind: de clases a CSS (con tu propio código)",
  language: "ts",
  concepts: ["ui.tailwind"],
  instructions:
    "**Simplificación declarada:** aquí no hay Tailwind real (no está en el sandbox del runner); modelas con tu propio código lo que hace con las clases que encuentra. Escribe `generateCss(candidates, theme)` en `/generate.ts`. `theme` es un objeto de variables, p. ej. `{ \"--color-brand\": \"#3b5bdb\", \"--spacing\": \"0.25rem\", \"--breakpoint-md\": \"48rem\" }`. Cada candidato es `variante:variante:utilidad`. **Utilidades**: `flex` → `display:flex`; `bg-<nombre>` (solo si existe `--color-<nombre>`) → `background-color:var(--color-<nombre>)`; `p-<n>` con `n` entero (solo si existe `--spacing`) → `padding:calc(var(--spacing) * <n>)`. **Variantes**: `hover` envuelve la regla en `@media (hover:hover){…}` y añade `:hover` al selector; un nombre `x` con `--breakpoint-x` en el tema la envuelve en `@media (width >= <valor>){…}`. Con varias variantes, **la de más a la izquierda queda más fuera**. El selector es `.` + el candidato con cada `:` escapado como `\\:`. Un candidato con utilidad o variante desconocida (o un tema sin la variable necesaria) **no genera nada**. Los candidatos repetidos se ignoran. Las reglas salen en el orden de los candidatos, una por línea, sin espacios salvo los de `(width >= …)` y `calc(…)`. Si alguna regla usa variables del tema, la primera línea es `:root{--a:v;--b:w}` con **solo las variables usadas** (colores y `--spacing`, en orden de primer uso; los breakpoints no se emiten). Sin reglas, devuelve la cadena vacía.",
  starter: {
    "/generate.ts": `export type Theme = Record<string, string>;

export function generateCss(candidates: readonly string[], theme: Theme): string {
  // TODO
  return "";
}
`,
  },
  tests: {
    "/generate.test.ts": `import { generateCss } from "./generate";

const theme = {
  "--color-brand": "#3b5bdb",
  "--color-danger": "#e03131",
  "--color-sin-usar": "#000000",
  "--spacing": "0.25rem",
  "--breakpoint-md": "48rem",
  "--breakpoint-lg": "64rem",
};

test("utilidad estática sin variables", () => {
  expect(generateCss(["flex"], theme)).toBe(".flex{display:flex}");
});

test("bg-<color> usa la variable del tema y la emite", () => {
  expect(generateCss(["bg-brand"], theme)).toBe(
    ":root{--color-brand:#3b5bdb}\\n.bg-brand{background-color:var(--color-brand)}",
  );
});

test("p-<n> usa --spacing", () => {
  expect(generateCss(["p-4"], theme)).toBe(":root{--spacing:0.25rem}\\n.p-4{padding:calc(var(--spacing) * 4)}");
});

test("solo se emiten las variables usadas, en orden de primer uso, sin duplicar", () => {
  const css = generateCss(["bg-danger", "bg-brand", "bg-danger", "p-1"], theme);
  expect(css.split("\\n")[0]).toBe(":root{--color-danger:#e03131;--color-brand:#3b5bdb;--spacing:0.25rem}");
  expect(css).not.toContain("sin-usar");
  expect(css.split("\\n")).toHaveLength(4);
});

test("hover envuelve en @media (hover:hover) y añade :hover", () => {
  expect(generateCss(["hover:bg-danger"], theme)).toBe(
    ":root{--color-danger:#e03131}\\n@media (hover:hover){.hover\\\\:bg-danger:hover{background-color:var(--color-danger)}}",
  );
});

test("un breakpoint del tema se convierte en @media (width >= …)", () => {
  expect(generateCss(["md:flex", "lg:flex"], theme)).toBe(
    "@media (width >= 48rem){.md\\\\:flex{display:flex}}\\n@media (width >= 64rem){.lg\\\\:flex{display:flex}}",
  );
});

test("variantes apiladas: la de la izquierda queda más fuera", () => {
  expect(generateCss(["md:hover:p-2"], theme)).toBe(
    ":root{--spacing:0.25rem}\\n@media (width >= 48rem){@media (hover:hover){.md\\\\:hover\\\\:p-2:hover{padding:calc(var(--spacing) * 2)}}}",
  );
  expect(generateCss(["hover:md:p-2"], theme)).toBe(
    ":root{--spacing:0.25rem}\\n@media (hover:hover){@media (width >= 48rem){.hover\\\\:md\\\\:p-2:hover{padding:calc(var(--spacing) * 2)}}}",
  );
});

test("lo desconocido no genera nada", () => {
  expect(generateCss(["bg-nope", "grid-x", "xl:flex", "hover:nope", "p-x", "p-1.5"], theme)).toBe("");
  expect(generateCss(["bg-brand", "p-2"], { "--color-brand": "#fff" })).toBe(
    ":root{--color-brand:#fff}\\n.bg-brand{background-color:var(--color-brand)}",
  );
  expect(generateCss([], theme)).toBe("");
});
`,
  },
  solution: {
    "/generate.ts": `export type Theme = Record<string, string>;

const escapeClass = (name: string) => name.replace(/:/g, "\\\\:");

export function generateCss(candidates: readonly string[], theme: Theme): string {
  const vars: string[] = [];
  const rules: string[] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);

    const parts = candidate.split(":");
    const utility = parts.pop() as string;

    let declaration: string | undefined;
    let needed: string | undefined;
    if (utility === "flex") {
      declaration = "display:flex";
    } else if (utility.startsWith("bg-") && theme["--color-" + utility.slice(3)] !== undefined) {
      needed = "--color-" + utility.slice(3);
      declaration = "background-color:var(" + needed + ")";
    } else {
      const m = /^p-(\\d+)$/.exec(utility);
      if (m && theme["--spacing"] !== undefined) {
        needed = "--spacing";
        declaration = "padding:calc(var(--spacing) * " + m[1] + ")";
      }
    }
    if (declaration === undefined) continue;

    let pseudo = "";
    const medias: string[] = [];
    let valid = true;
    for (const variant of parts) {
      if (variant === "hover") {
        pseudo = ":hover";
        medias.push("(hover:hover)");
      } else if (theme["--breakpoint-" + variant] !== undefined) {
        medias.push("(width >= " + theme["--breakpoint-" + variant] + ")");
      } else {
        valid = false;
      }
    }
    if (!valid) continue;

    let rule = "." + escapeClass(candidate) + pseudo + "{" + declaration + "}";
    for (let i = medias.length - 1; i >= 0; i--) rule = "@media " + medias[i] + "{" + rule + "}";
    rules.push(rule);
    if (needed && !vars.includes(needed)) vars.push(needed);
  }

  const lines = vars.length > 0 ? [":root{" + vars.map((v) => v + ":" + theme[v]).join(";") + "}"] : [];
  return [...lines, ...rules].join("\\n");
}
`,
  },
  hints: [
    "Separa el candidato con `split(\":\")`: lo último es la utilidad y lo anterior son variantes.",
    "Construye primero la regla interior y envuélvela en `@media` recorriendo las variantes de derecha a izquierda: así la de más a la izquierda queda fuera.",
    "Acumula las variables en un array y comprueba `includes` antes de añadir.",
  ],
};

const clasesCompletas: ExerciseDef = {
  id: "tw-clases-completas",
  title: "Clases completas: el escáner no ejecuta tu JavaScript",
  language: "ts",
  concepts: ["ui.tailwind"],
  instructions:
    "**Simplificación declarada:** el test incluye un escáner de texto propio que imita lo que dice la documentación de Tailwind (los archivos se leen como texto plano y se buscan palabras que parezcan clases, sin entender concatenaciones ni interpolaciones). El `badgeClass` de `/badge.ts` construye `bg-${color}-100 text-${color}-600` por interpolación, y esas clases no existen como texto en ningún sitio. Reescríbelo para que, para `\"red\"`, `\"green\"` y `\"blue\"`, devuelva exactamente `bg-<color>-100 text-<color>-600` pero con **cada clase escrita completa** como texto dentro de la función (por ejemplo en un objeto que asigne a cada color su cadena). Para un color desconocido debe lanzar un `Error`. El test escanea `badgeClass.toString()`, así que el mapa tiene que estar dentro de la función.",
  starter: {
    "/badge.ts": `export type Color = "red" | "green" | "blue";

export function badgeClass(color: Color): string {
  return \`bg-\${color}-100 text-\${color}-600\`;
}
`,
  },
  tests: {
    "/badge.test.ts": `import { badgeClass, type Color } from "./badge";

// Escáner de texto plano: separa por espacios, comillas, llaves, paréntesis y signos de código.
const scan = (source: string) => new Set(source.match(/[^\\s"'\\x60{}(),;=<>]+/g) ?? []);

const colors: Color[] = ["red", "green", "blue"];

test("devuelve las dos clases de cada color", () => {
  for (const color of colors) {
    expect(badgeClass(color).split(" ").sort()).toEqual(["bg-" + color + "-100", "text-" + color + "-600"]);
  }
});

test("cada clase aparece completa como texto en el código (lo que el escáner puede encontrar)", () => {
  const found = scan(badgeClass.toString());
  for (const color of colors) {
    expect(found.has("bg-" + color + "-100")).toBe(true);
    expect(found.has("text-" + color + "-600")).toBe(true);
  }
});

test("el escáner no entiende la interpolación (sanity check del modelo)", () => {
  const found = scan("const c = \`text-\${color}-600\`");
  expect(found.has("text-red-600")).toBe(false);
});

test("un color desconocido lanza un Error", () => {
  expect(() => badgeClass("purple" as Color)).toThrow();
});
`,
  },
  solution: {
    "/badge.ts": `export type Color = "red" | "green" | "blue";

export function badgeClass(color: Color): string {
  const classes: Record<Color, string> = {
    red: "bg-red-100 text-red-600",
    green: "bg-green-100 text-green-600",
    blue: "bg-blue-100 text-blue-600",
  };
  const found = classes[color];
  if (!found) throw new Error("Color desconocido: " + color);
  return found;
}
`,
  },
  hints: [
    "Un `Record<Color, string>` con las seis clases escritas literalmente cumple lo que pide el escáner.",
    "Comprueba el valor encontrado antes de devolverlo: un color desconocido da `undefined`.",
  ],
};

const scopeCssEx: ExerciseDef = {
  id: "cm-scope-css",
  title: "Un mini CSS Modules: nombres locales (con tu propio código)",
  language: "ts",
  concepts: ["ui.css-modules"],
  instructions:
    "**Simplificación declarada:** no hay un compilador de CSS Modules en el sandbox; modelas con tu propio código la idea central (los nombres de clase son locales a cada archivo). Escribe `scopeCss(css, filePath)` en `/scope-css.ts`. Devuelve `{ css, classes }`. Cada clase local `.nombre` que aparece en un **selector** se reescribe como `.<base>_<nombre>_<hash>`, donde `<base>` es el nombre del archivo sin carpetas ni `.module.css` y `<hash>` sale de `hash5(filePath + \":\" + nombre)` (ya te damos `hash5`: depende de la ruta completa, así dos archivos distintos con la misma base no colisionan). `classes` asigna a cada nombre local su nombre generado (solo los locales, en orden de primera aparición; el mismo nombre siempre da el mismo resultado dentro del archivo). `:global(.x)` deja `.x` **sin cambiar** y no entra en `classes`. Solo se reescriben los **selectores** (el texto antes de `{`): ni los valores de las declaraciones (`url(logo.svg)`, `1.5rem`, `content: \".x\"`) ni los selectores de elemento. Debe funcionar dentro de `@media`. No se modelan `composes`, `@keyframes` ni comentarios.",
  starter: {
    "/scope-css.ts": `export type Scoped = { css: string; classes: Record<string, string> };

export function hash5(input: string): string {
  let h = 5381;
  for (const ch of input) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h.toString(16).padStart(8, "0").slice(-5);
}

export function scopeCss(css: string, filePath: string): Scoped {
  // TODO
  return { css, classes: {} };
}
`,
  },
  tests: {
    "/scope-css.test.ts": `import { scopeCss } from "./scope-css";

const FILE = "/ui/card.module.css";

test("reescribe cada clase local y exporta el mapa", () => {
  const { css, classes } = scopeCss(".card{border:1px solid}\\n.card:hover{color:red}\\n.title{font-weight:bold}", FILE);
  expect(Object.keys(classes)).toEqual(["card", "title"]);
  expect(classes.card).toMatch(/^card_card_[0-9a-z]{5}$/);
  expect(classes.title).toMatch(/^card_title_[0-9a-z]{5}$/);
  expect(css).toBe(
    "." + classes.card + "{border:1px solid}\\n." + classes.card + ":hover{color:red}\\n." + classes.title + "{font-weight:bold}",
  );
});

test("es determinista y la misma clase en dos archivos da nombres distintos", () => {
  const css = ".title{color:red}";
  const a1 = scopeCss(css, "/a/card.module.css");
  const a2 = scopeCss(css, "/a/card.module.css");
  const b = scopeCss(css, "/b/card.module.css");
  expect(a1.classes.title).toBe(a2.classes.title);
  expect(a1.classes.title).not.toBe(b.classes.title);
});

test(":global deja la clase sin cambiar y fuera del mapa; los selectores de elemento no se tocan", () => {
  const { css, classes } = scopeCss(":global(.dark) .card{background:black}\\nh2{margin:0}", FILE);
  expect(Object.keys(classes)).toEqual(["card"]);
  expect(css).toBe(".dark ." + classes.card + "{background:black}\\nh2{margin:0}");
});

test("selectores compuestos: todas las clases locales cambian", () => {
  const { css, classes } = scopeCss(".card .title{color:green}\\n.a.b{x:y}", FILE);
  expect(Object.keys(classes)).toEqual(["card", "title", "a", "b"]);
  expect(css).toBe(
    "." + classes.card + " ." + classes.title + "{color:green}\\n." + classes.a + "." + classes.b + "{x:y}",
  );
});

test("las declaraciones no se tocan (urls, decimales, cadenas)", () => {
  const input = '.hero{background:url(logo.svg);margin:1.5rem;content:".x"}';
  const { css, classes } = scopeCss(input, FILE);
  expect(css).toBe("." + classes.hero + '{background:url(logo.svg);margin:1.5rem;content:".x"}');
});

test("funciona dentro de @media y reutiliza el mismo nombre", () => {
  const { css, classes } = scopeCss(".card{padding:0}\\n@media (min-width:40rem){.card{padding:1rem}}", FILE);
  expect(Object.keys(classes)).toEqual(["card"]);
  expect(css).toBe(
    "." + classes.card + "{padding:0}\\n@media (min-width:40rem){." + classes.card + "{padding:1rem}}",
  );
});

test("nombres con guion y guion bajo se conservan como clave", () => {
  const { classes } = scopeCss(".a-b_c{x:y}", FILE);
  expect(Object.keys(classes)).toEqual(["a-b_c"]);
});
`,
  },
  solution: {
    "/scope-css.ts": `export type Scoped = { css: string; classes: Record<string, string> };

export function hash5(input: string): string {
  let h = 5381;
  for (const ch of input) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h.toString(16).padStart(8, "0").slice(-5);
}

export function scopeCss(css: string, filePath: string): Scoped {
  const base = (filePath.split("/").pop() ?? filePath).replace(/\\.module\\.css$/, "");
  const classes: Record<string, string> = {};
  const scoped = (name: string) => (classes[name] ??= base + "_" + name + "_" + hash5(filePath + ":" + name));

  const out = css.replace(/([^{}]+)\\{([^{}]*)\\}/g, (_match, selector: string, body: string) => {
    const rewritten = selector.replace(
      /:global\\((\\.[\\w-]+)\\)|\\.(-?[_a-zA-Z][\\w-]*)/g,
      (_m, global: string | undefined, local: string | undefined) => (global ? global : "." + scoped(local as string)),
    );
    return rewritten + "{" + body + "}";
  });
  return { css: out, classes };
}
`,
  },
  hints: [
    "Recorre las reglas con una expresión regular que capture \"selector { cuerpo }\" y reescribe solo el grupo del selector.",
    "En el selector, una sola expresión con dos alternativas puede distinguir `:global(.x)` de `.local`.",
    "`classes[name] ??= …` crea el nombre la primera vez y lo reutiliza después.",
  ],
};

const tiposModulosCss: ExerciseDef = {
  id: "cm-tipos-variantes",
  title: "Tipos para un CSS Module y variantes cerradas",
  language: "ts",
  concepts: ["ui.css-modules", "ui.tailwind"],
  instructions:
    "TypeScript no sabe qué es `import styles from \"./button.module.css\"`: hay que declarar el módulo (Next trae una declaración así para `*.module.css`). Completa dos archivos. (1) `/css.d.ts`: declara el módulo `\"*.module.css\"` con un export por defecto `classes` de tipo `{ readonly [key: string]: string }` (sin `any`: debe poder **leerse** `styles.card` como `string` pero **no asignarse**). (2) `/button.ts`: exporta `type Variant = \"primary\" | \"danger\" | \"ghost\"`, un objeto `variantClasses` con **exactamente** esas tres claves tipado como `Record<Variant, string>` (con clases completas de Tailwind como valores), y `buttonClass(variant: Variant): string` que devuelve `styles.base` seguido de un espacio y la clase de la variante. Los tests comprueban con el compilador de TypeScript, así que `any` y `Record<string, string>` no pasan.",
  starter: {
    "/css.d.ts": `// TODO: declara el módulo "*.module.css"
`,
    "/button.ts": `import styles from "./button.module.css";

export type Variant = string; // TODO: la unión exacta de tres variantes

export const variantClasses = {
  primary: "bg-blue-600 text-white",
  danger: "bg-red-600 text-white",
  ghost: "bg-transparent text-blue-600",
}; // TODO: tipa como Record<Variant, string>

export function buttonClass(variant: Variant): string {
  return styles.base + " " + variantClasses[variant];
}
`,
  },
  tests: {
    "/button.test.ts": `test("los archivos compilan sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("Variant es exactamente la unión de tres variantes", async () => {
  const files = studentFiles();
  await expectTypeError({ ...files, "/x.ts": 'import type { Variant } from "./button"; export const v: Variant = "purple";' }, 2322);
  await expectNoTypeErrors({
    ...files,
    "/x.ts": 'import type { Variant } from "./button"; export const a: Variant[] = ["primary", "danger", "ghost"];',
  });
  await expectNoTypeErrors({
    ...files,
    "/y.ts": 'import type { Variant } from "./button"; declare const v: Variant; export const t: "primary" | "danger" | "ghost" = v;',
  });
});

test("variantClasses tiene exactamente las claves de Variant (en las dos direcciones)", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/x.ts": [
      'import { variantClasses, type Variant } from "./button";',
      "declare const k: keyof typeof variantClasses;",
      "declare const v: Variant;",
      "export const a: Variant = k;",
      "export const b: keyof typeof variantClasses = v;",
      "export const c: string = variantClasses[v];",
    ].join("\\n"),
  });
});

test("buttonClass solo acepta variantes válidas", async () => {
  const files = studentFiles();
  await expectTypeError({ ...files, "/x.ts": 'import { buttonClass } from "./button"; buttonClass("purple");' }, 2345);
  await expectNoTypeErrors({ ...files, "/x.ts": 'import { buttonClass } from "./button"; export const c: string = buttonClass("danger");' });
});

test("styles se puede leer pero no asignar", async () => {
  const files = studentFiles();
  await expectNoTypeErrors({ ...files, "/x.ts": 'import styles from "./a.module.css"; export const c: string = styles.card;' });
  await expectTypeError({ ...files, "/x.ts": 'import styles from "./a.module.css"; styles.card = "otra";' }, 2542);
});

test("con noUncheckedIndexedAccess, styles.card puede ser undefined (índice, no propiedad conocida)", async () => {
  await expectTypeError(
    { ...studentFiles(), "/x.ts": 'import styles from "./a.module.css"; export const c: string = styles.card;' },
    2322,
    { noUncheckedIndexedAccess: true },
  );
});
`,
  },
  solution: {
    "/css.d.ts": `declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}
`,
    "/button.ts": `import styles from "./button.module.css";

export type Variant = "primary" | "danger" | "ghost";

export const variantClasses: Record<Variant, string> = {
  primary: "bg-blue-600 text-white",
  danger: "bg-red-600 text-white",
  ghost: "bg-transparent text-blue-600",
};

export function buttonClass(variant: Variant): string {
  return styles.base + " " + variantClasses[variant];
}
`,
  },
  hints: [
    "Una declaración de módulo ambiental usa `declare module \"*.module.css\" { … }` en un archivo `.d.ts`.",
    "`Record<Variant, string>` obliga a tener todas las claves y ninguna más; `Record<string, string>` no.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniGenerador, clasesCompletas, scopeCssEx, tiposModulosCss];
