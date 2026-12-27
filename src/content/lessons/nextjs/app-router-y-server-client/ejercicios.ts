import type { ExerciseDef } from "@/content/types";

const SIMPLIFICACION =
  "Simplificación declarada: el sandbox de la plataforma no ejecuta Next.js ni Server Components, así que este ejercicio modela la regla con código propio. Se prueba la regla documentada, no el compilador de rutas real.";

const urlDeArchivo: ExerciseDef = {
  id: "ar-ej-url-de-archivo",
  title: "De archivo a URL",
  language: "ts",
  concepts: ["next.app-router"],
  instructions: `En el App Router las carpetas definen segmentos de URL y los archivos especiales definen qué se muestra. Implementa dos funciones en \`/rutas.ts\`.

**\`urlDeArchivo(ruta)\`** recibe la ruta de un archivo relativa a la raíz del proyecto (por ejemplo \`"app/blog/[slug]/page.tsx"\`) y devuelve el patrón de URL que hace público, o \`null\` si no hace público nada:

- Solo cuentan los archivos dentro de \`app/\` (sin \`src/\`).
- Solo \`page\` (extensiones \`.tsx\`, \`.jsx\`, \`.js\`) y \`route\` (\`.ts\`, \`.js\`) hacen pública una ruta. \`layout\`, \`loading\`, \`page.css\`… devuelven \`null\`.
- Una carpeta con paréntesis, \`(grupo)\`, no añade segmento a la URL.
- Una carpeta que empieza por \`_\` es privada: ni ella ni sus subcarpetas son rutas (devuelve \`null\`).
- Una carpeta que empieza por \`@\` es un slot de rutas paralelas: no lo contemples, devuelve \`null\`.
- Los segmentos dinámicos (\`[slug]\`, \`[...resto]\`, \`[[...resto]]\`) se conservan tal cual en el patrón.
- La raíz es \`"/"\`.

**\`coincide(patron, url)\`** comprueba si una URL (ya decodificada, sin query) encaja con un patrón y devuelve los \`params\`, o \`null\`: \`[x]\` captura un segmento (\`string\`), \`[...x]\` uno o más (\`string[]\`) y \`[[...x]]\` cero o más (\`string[]\`, o \`undefined\` si no hay ninguno). Los segmentos estáticos deben coincidir exactamente y la URL no puede sobrar ni faltar.

${SIMPLIFICACION}

Qué se prueba: que una carpeta no es una ruta hasta que tiene \`page\` o \`route\`, qué hacen los grupos y las carpetas privadas, y cómo se capturan los segmentos dinámicos.`,
  starter: {
    "/rutas.ts": `export type Params = Record<string, string | string[] | undefined>;

export function urlDeArchivo(ruta: string): string | null {
  // TODO: devuelve el patrón de URL del archivo, o null
  return "/" + ruta;
}

export function coincide(patron: string, url: string): Params | null {
  // TODO: compara segmento a segmento y captura los dinámicos
  return null;
}
`,
  },
  tests: {
    "/rutas.test.ts": `import { urlDeArchivo, coincide } from "./rutas";

describe("urlDeArchivo", () => {
  test("page convierte carpetas en segmentos", () => {
    expect(urlDeArchivo("app/page.tsx")).toBe("/");
    expect(urlDeArchivo("app/blog/page.tsx")).toBe("/blog");
    expect(urlDeArchivo("app/blog/autores/page.tsx")).toBe("/blog/autores");
  });

  test("route (endpoints) también publica la ruta", () => {
    expect(urlDeArchivo("app/api/salud/route.ts")).toBe("/api/salud");
  });

  test("layout, loading y otros archivos no publican nada", () => {
    expect(urlDeArchivo("app/blog/layout.tsx")).toBeNull();
    expect(urlDeArchivo("app/blog/loading.tsx")).toBeNull();
    expect(urlDeArchivo("app/blog/page.css")).toBeNull();
    expect(urlDeArchivo("app/blog/post.tsx")).toBeNull();
  });

  test("los grupos no aparecen en la URL", () => {
    expect(urlDeArchivo("app/(marketing)/precios/page.tsx")).toBe("/precios");
    expect(urlDeArchivo("app/(tienda)/(ofertas)/page.tsx")).toBe("/");
  });

  test("las carpetas privadas excluyen todo su subárbol", () => {
    expect(urlDeArchivo("app/blog/_components/page.tsx")).toBeNull();
    expect(urlDeArchivo("app/_lib/datos/page.tsx")).toBeNull();
  });

  test("los segmentos dinámicos se conservan", () => {
    expect(urlDeArchivo("app/blog/[slug]/page.tsx")).toBe("/blog/[slug]");
    expect(urlDeArchivo("app/tienda/[...resto]/page.tsx")).toBe("/tienda/[...resto]");
    expect(urlDeArchivo("app/docs/[[...ruta]]/page.tsx")).toBe("/docs/[[...ruta]]");
  });

  test("solo cuenta app/", () => {
    expect(urlDeArchivo("lib/blog/page.tsx")).toBeNull();
    expect(urlDeArchivo("src/app/blog/page.tsx")).toBeNull();
  });

  test("las extensiones admitidas son las de page y de route", () => {
    expect(urlDeArchivo("app/a/page.jsx")).toBe("/a");
    expect(urlDeArchivo("app/a/page.js")).toBe("/a");
    expect(urlDeArchivo("app/a/route.js")).toBe("/a");
    expect(urlDeArchivo("app/a/route.tsx")).toBeNull();
  });
});

describe("coincide", () => {
  test("estático exacto", () => {
    expect(coincide("/blog", "/blog")).toEqual({});
    expect(coincide("/blog", "/blogs")).toBeNull();
    expect(coincide("/", "/")).toEqual({});
    expect(coincide("/blog", "/blog/hola")).toBeNull();
  });

  test("[x] captura un segmento", () => {
    expect(coincide("/blog/[slug]", "/blog/hola")).toEqual({ slug: "hola" });
    expect(coincide("/blog/[slug]", "/blog")).toBeNull();
    expect(coincide("/blog/[slug]", "/blog/a/b")).toBeNull();
    expect(coincide("/u/[id]/ajustes/[tab]", "/u/7/ajustes/perfil")).toEqual({ id: "7", tab: "perfil" });
  });

  test("una carpeta privada no es ruta: su nombre cae en el segmento dinámico", () => {
    // app/blog/_components/ no publica nada, pero /blog/_components encaja con app/blog/[slug]
    expect(coincide("/blog/[slug]", "/blog/_components")).toEqual({ slug: "_components" });
  });

  test("[...x] captura uno o más", () => {
    expect(coincide("/tienda/[...resto]", "/tienda/ropa")).toEqual({ resto: ["ropa"] });
    expect(coincide("/tienda/[...resto]", "/tienda/ropa/camisas")).toEqual({ resto: ["ropa", "camisas"] });
    expect(coincide("/tienda/[...resto]", "/tienda")).toBeNull();
  });

  test("[[...x]] captura cero o más", () => {
    expect(coincide("/docs/[[...ruta]]", "/docs")).toEqual({ ruta: undefined });
    expect(coincide("/docs/[[...ruta]]", "/docs/a/b")).toEqual({ ruta: ["a", "b"] });
    expect(coincide("/docs/[[...ruta]]", "/otro")).toBeNull();
  });
});
`,
  },
  solution: {
    "/rutas.ts": `export type Params = Record<string, string | string[] | undefined>;

export function urlDeArchivo(ruta: string): string | null {
  const partes = ruta.split("/");
  if (partes[0] !== "app") return null;
  const archivo = partes[partes.length - 1];
  const esPage = /^page\\.(?:tsx|jsx|js)$/.test(archivo);
  const esRoute = /^route\\.(?:ts|js)$/.test(archivo);
  if (!esPage && !esRoute) return null;
  const carpetas = partes.slice(1, -1);
  if (carpetas.some((c) => c.startsWith("_") || c.startsWith("@"))) return null;
  const segmentos = carpetas.filter((c) => !(c.startsWith("(") && c.endsWith(")")));
  return "/" + segmentos.join("/");
}

export function coincide(patron: string, url: string): Params | null {
  const pat = patron.split("/").filter(Boolean);
  const real = url.split("/").filter(Boolean);
  const params: Params = {};
  for (let i = 0; i < pat.length; i++) {
    const p = pat[i];
    const opcional = /^\\[\\[\\.\\.\\.(.+)\\]\\]$/.exec(p);
    const resto = /^\\[\\.\\.\\.(.+)\\]$/.exec(p);
    const simple = /^\\[(.+)\\]$/.exec(p);
    if (opcional) {
      params[opcional[1]] = real.length > i ? real.slice(i) : undefined;
      return params;
    }
    if (resto) {
      if (real.length <= i) return null;
      params[resto[1]] = real.slice(i);
      return params;
    }
    if (real[i] === undefined) return null;
    if (simple) params[simple[1]] = real[i];
    else if (p !== real[i]) return null;
  }
  return real.length === pat.length ? params : null;
}
`,
  },
  hints: [
    "Parte la ruta con split('/'): el primer elemento debe ser 'app' y el último es el archivo; lo del medio son carpetas.",
    "Filtra las carpetas que son grupos (empiezan por '(' y acaban en ')'); si alguna empieza por '_' o '@', devuelve null.",
    "En coincide, recorre el patrón con un índice i: un catch-all consume real.slice(i) y termina; un segmento simple consume uno.",
  ],
};

const layoutsCompartidos: ExerciseDef = {
  id: "ar-ej-layouts-compartidos",
  title: "Qué layouts sobreviven a la navegación",
  language: "ts",
  concepts: ["next.app-router"],
  instructions: `Un layout envuelve a todas las páginas de su carpeta y de las carpetas de debajo, y al navegar entre dos páginas que lo comparten **conserva su estado y no se vuelve a renderizar**. Implementa en \`/layouts.ts\`:

- \`capas(layouts, dirPagina)\`: \`layouts\` son rutas de archivos \`layout\` (p. ej. \`"app/dashboard/layout.tsx"\`) y \`dirPagina\` la carpeta de una página (p. ej. \`"app/dashboard/ajustes"\`). Devuelve los layouts que envuelven esa página, **del más externo al más interno**. Un layout envuelve a la página si su carpeta es la misma o un prefijo **por segmentos** de \`dirPagina\` (\`app/dash\` no es prefijo de \`app/dashboard\`).
- \`navegar(layouts, desde, hasta)\`: devuelve \`{ conservados, nuevos, recargaCompleta }\`. \`conservados\` son las capas que comparten ambas páginas empezando por fuera (se mantienen montadas), \`nuevos\` las capas de la página de destino que no estaban, y \`recargaCompleta\` es \`true\` si el layout raíz (la capa más externa) de origen y destino no es el mismo layout: navegar entre varios *root layouts* hace una carga completa de la página. Si no hay capas en alguno de los dos lados, es \`false\`.

Los grupos \`(x)\` cuentan como carpetas normales en la comparación: son parte de la ruta del archivo. No modeles lo que ocurre al cambiar el valor de un segmento dinámico. Comparas texto de rutas, no URLs.

${SIMPLIFICACION}`,
  starter: {
    "/layouts.ts": `export function capas(layouts: string[], dirPagina: string): string[] {
  // TODO
  return [];
}

export function navegar(
  layouts: string[],
  desde: string,
  hasta: string,
): { conservados: string[]; nuevos: string[]; recargaCompleta: boolean } {
  // TODO
  return { conservados: [], nuevos: [], recargaCompleta: false };
}
`,
  },
  tests: {
    "/layouts.test.ts": `import { capas, navegar } from "./layouts";

const layouts = [
  "app/dashboard/ajustes/layout.tsx",
  "app/layout.tsx",
  "app/dashboard/layout.tsx",
  "app/dash/layout.tsx",
];

describe("capas", () => {
  test("del más externo al más interno, con independencia del orden de entrada", () => {
    expect(capas(layouts, "app/dashboard/ajustes")).toEqual([
      "app/layout.tsx",
      "app/dashboard/layout.tsx",
      "app/dashboard/ajustes/layout.tsx",
    ]);
  });

  test("la carpeta debe ser prefijo por segmentos, no por texto", () => {
    expect(capas(layouts, "app/dashboard")).toEqual(["app/layout.tsx", "app/dashboard/layout.tsx"]);
    expect(capas(layouts, "app/dash")).toEqual(["app/layout.tsx", "app/dash/layout.tsx"]);
  });

  test("una página sin layouts propios solo tiene los de arriba", () => {
    expect(capas(layouts, "app/blog")).toEqual(["app/layout.tsx"]);
    expect(capas([], "app/blog")).toEqual([]);
  });
});

describe("navegar", () => {
  test("entre hermanas se conservan los layouts compartidos", () => {
    const r = navegar(layouts, "app/dashboard/ajustes", "app/dashboard/facturacion");
    expect(r.conservados).toEqual(["app/layout.tsx", "app/dashboard/layout.tsx"]);
    expect(r.nuevos).toEqual([]);
    expect(r.recargaCompleta).toBe(false);
  });

  test("al salir de una sección solo sobrevive lo común", () => {
    const r = navegar(layouts, "app/dashboard/ajustes", "app/blog");
    expect(r.conservados).toEqual(["app/layout.tsx"]);
    expect(r.nuevos).toEqual([]);
    expect(r.recargaCompleta).toBe(false);
  });

  test("al entrar en una sección aparecen layouts nuevos", () => {
    const r = navegar(layouts, "app/blog", "app/dashboard/ajustes");
    expect(r.conservados).toEqual(["app/layout.tsx"]);
    expect(r.nuevos).toEqual(["app/dashboard/layout.tsx", "app/dashboard/ajustes/layout.tsx"]);
  });

  test("cambiar de root layout es una recarga completa", () => {
    const raices = ["app/(tienda)/layout.tsx", "app/(marketing)/layout.tsx", "app/(tienda)/carrito/layout.tsx"];
    const r = navegar(raices, "app/(tienda)/carrito", "app/(marketing)/precios");
    expect(r.recargaCompleta).toBe(true);
    expect(r.conservados).toEqual([]);
    expect(r.nuevos).toEqual(["app/(marketing)/layout.tsx"]);
  });

  test("dentro del mismo root layout no hay recarga", () => {
    const raices = ["app/(tienda)/layout.tsx", "app/(marketing)/layout.tsx", "app/(tienda)/carrito/layout.tsx"];
    const r = navegar(raices, "app/(tienda)/carrito", "app/(tienda)/catalogo");
    expect(r.recargaCompleta).toBe(false);
    expect(r.conservados).toEqual(["app/(tienda)/layout.tsx"]);
  });

  test("sin layouts en un lado no hay recarga", () => {
    expect(navegar([], "app/a", "app/b").recargaCompleta).toBe(false);
  });
});
`,
  },
  solution: {
    "/layouts.ts": `const dirDe = (layout: string) => layout.replace(/\\/layout\\.[^/]+$/, "");

export function capas(layouts: string[], dirPagina: string): string[] {
  return layouts
    .filter((l) => {
      const d = dirDe(l);
      return dirPagina === d || dirPagina.startsWith(d + "/");
    })
    .sort((a, b) => dirDe(a).split("/").length - dirDe(b).split("/").length);
}

export function navegar(
  layouts: string[],
  desde: string,
  hasta: string,
): { conservados: string[]; nuevos: string[]; recargaCompleta: boolean } {
  const a = capas(layouts, desde);
  const b = capas(layouts, hasta);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const recargaCompleta = a.length > 0 && b.length > 0 && a[0] !== b[0];
  return { conservados: b.slice(0, i), nuevos: b.slice(i), recargaCompleta };
}
`,
  },
  hints: [
    "dirDe(layout) quita '/layout.tsx' del final. Un layout envuelve la página si dirPagina === dir o dirPagina empieza por dir + '/'.",
    "Ordena por número de segmentos de la carpeta: el raíz tiene menos.",
    "Calcula las dos listas de capas y avanza un índice mientras coincidan; lo que sigue en la lista de destino es nuevo.",
  ],
};

const paramsTipos: ExerciseDef = {
  id: "ar-ej-params-tipos",
  title: "Los params de una ruta, en el sistema de tipos",
  language: "ts",
  concepts: ["next.app-router"],
  instructions: `Next.js genera tipos para \`params\` a partir de la estructura de carpetas (\`PageProps<'/blog/[slug]'>\`). Escribe tú una versión mínima en \`/params.ts\`: un tipo \`ParamsDe<R>\` que, dada una ruta como literal de cadena, produzca el tipo del objeto \`params\` (sin la \`Promise\`: eso es otra capa).

- \`[x]\` -> \`{ x: string }\`
- \`[...x]\` -> \`{ x: string[] }\`
- \`[[...x]]\` -> \`{ x?: string[] }\`
- Los segmentos estáticos no añaden nada; una ruta sin dinámicos da \`{}\`.
- Varios segmentos dinámicos se combinan en **un único** objeto plano.

Hazlo con tipos de plantilla (template literal types) e \`infer\`: nada de \`any\`, \`unknown\`, \`Record\` ni \`object\` (el test rechaza el texto \`any\`).

Simplificación declarada: es una versión propia y reducida; Next genera sus tipos reales con \`next dev\`, \`next build\` o \`next typegen\`. El compilador de TypeScript sí es el real.

Qué se prueba: que los \`params\` tienen un tipo distinto según el tipo de segmento (un catch-all es un array, un opcional puede faltar) y que ese tipo se puede derivar de la ruta.`,
  starter: {
    "/params.ts": `// TODO: sustituye este tipo por uno derivado de la ruta
export type ParamsDe<R extends string> = Record<string, string>;
`,
  },
  tests: {
    "/params.test.ts": `const igual = \`
type Igual<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
\`;

const casos = \`
import type { ParamsDe } from "./params";
\${igual}
export const a: Igual<ParamsDe<"/blog/[slug]">, { slug: string }> = true;
export const b: Igual<ParamsDe<"/u/[id]/ajustes/[tab]">, { id: string; tab: string }> = true;
export const c: Igual<ParamsDe<"/tienda/[...resto]">, { resto: string[] }> = true;
export const d: Igual<ParamsDe<"/docs/[[...ruta]]">, { ruta?: string[] }> = true;
export const e: Igual<ParamsDe<"/blog">, {}> = true;
export const f: Igual<ParamsDe<"/">, {}> = true;
export const g: Igual<ParamsDe<"/t/[equipo]/docs/[[...ruta]]">, { equipo: string; ruta?: string[] }> = true;
\`;

test("el texto no usa any", () => {
  expect(studentFiles()["/params.ts"]).not.toMatch(/\\bany\\b/);
});

test("el tipo de cada ruta es exactamente el esperado", async () => {
  await expectNoTypeErrors({ ...studentFiles(), "/casos.ts": casos });
});

test("no vale un tipo demasiado laxo: con [slug], faltar el param es un error", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import type { ParamsDe } from "./params";
export const p: ParamsDe<"/blog/[slug]"> = {};\`,
    },
    2741,
  );
});

test("un catch-all no admite un string", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import type { ParamsDe } from "./params";
export const p: ParamsDe<"/tienda/[...resto]"> = { resto: "ropa" };\`,
    },
    2322,
  );
});

test("un opcional puede faltar", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": \`import type { ParamsDe } from "./params";
export const p: ParamsDe<"/docs/[[...ruta]]"> = {};\`,
  });
});
`,
  },
  solution: {
    "/params.ts": `type Parametro<S extends string> = S extends \`[[...\${infer N}]]\`
  ? { [K in N]?: string[] }
  : S extends \`[...\${infer N}]\`
    ? { [K in N]: string[] }
    : S extends \`[\${infer N}]\`
      ? { [K in N]: string }
      : {};

type Recorrer<R extends string> = R extends \`\${infer A}/\${infer B}\` ? Parametro<A> & Recorrer<B> : Parametro<R>;

type Aplanar<T> = { [K in keyof T]: T[K] };

export type ParamsDe<R extends string> = Aplanar<Recorrer<R>>;
`,
  },
  hints: [
    "Un tipo condicional con `S extends `[${infer N}]`` extrae el nombre del segmento.",
    "Comprueba primero el caso más específico, [[...x]], después [...x] y por último [x].",
    "Recorre la ruta con `R extends `${infer A}/${infer B}`` y combina con &; al final aplana la intersección con un tipo mapeado.",
  ],
};

const enlaceActivo: ExerciseDef = {
  id: "ar-ej-enlace-activo",
  title: "Una isla pequeña: el enlace activo",
  language: "tsx",
  concepts: ["next.server-client"],
  instructions: `El menú de la aplicación vive en el layout, que es un Server Component: no puede leer la ruta actual. El resaltado del enlace activo necesita \`usePathname()\`, un hook que solo existe en Client Components. La solución es una **isla**: un componente pequeño con \`"use client"\` y nada más.

En \`/enlace-activo.tsx\` implementa \`EnlaceActivo({ href, children })\`: un \`<a href>\` que lleva \`aria-current="page"\` cuando es el enlace activo y ningún atributo en caso contrario. Lee la ruta con \`usePathname()\` de \`./ruta\`. Reglas: \`href="/"\` está activo solo si la ruta es exactamente \`"/"\`; cualquier otro \`href\` está activo si la ruta es igual o continúa por segmentos (\`/blog\` activa \`/blog\` y \`/blog/hola\`, pero no \`/blogs\`). El archivo debe seguir empezando por \`"use client"\`. \`/menu.tsx\` es el Server Component y no se toca: no usa hooks.

Simplificación declarada: \`usePathname\` real viene de \`next/navigation\`; aquí \`./ruta\` lo imita con un contexto de React. El sandbox no ejecuta Server Components ni la directiva \`"use client"\` (el transpilador la trata como una cadena): la frontera no se comprueba por ejecución, solo se exige el texto de la directiva. La lógica del enlace sí se ejecuta con React real.

Qué se prueba: que lo interactivo o dependiente de la ruta se aísla en un componente cliente mínimo, y que la regla de «activo» respeta los límites de segmento.`,
  starter: {
    "/ruta.ts": `import { createContext, useContext } from "react";

// Imita la ruta actual que daría usePathname() de next/navigation.
export const RutaContext = createContext("/");

export function usePathname(): string {
  return useContext(RutaContext);
}
`,
    "/menu.tsx": `import { EnlaceActivo } from "./enlace-activo";

// Server Component: sin hooks ni estado.
export function Menu() {
  return (
    <nav>
      <EnlaceActivo href="/">Inicio</EnlaceActivo>
      <EnlaceActivo href="/blog">Blog</EnlaceActivo>
      <EnlaceActivo href="/ajustes">Ajustes</EnlaceActivo>
    </nav>
  );
}
`,
    "/enlace-activo.tsx": `"use client";

import type { ReactNode } from "react";
import { usePathname } from "./ruta";

export function EnlaceActivo({ href, children }: { href: string; children: ReactNode }) {
  // TODO: marca aria-current="page" cuando el enlace es el activo
  return <a href={href}>{children}</a>;
}
`,
  },
  tests: {
    "/menu.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { Menu } from "./menu";
import { RutaContext } from "./ruta";

function menuEn(ruta: string) {
  return renderToStaticMarkup(
    <RutaContext.Provider value={ruta}>
      <Menu />
    </RutaContext.Provider>,
  );
}

const activos = (html: string) => [...html.matchAll(/<a href="([^"]*)" aria-current="page">/g)].map((m) => m[1]);

test("en / solo está activo Inicio", () => {
  expect(activos(menuEn("/"))).toEqual(["/"]);
});

test("una subruta activa su sección y no Inicio", () => {
  expect(activos(menuEn("/blog/hola"))).toEqual(["/blog"]);
  expect(activos(menuEn("/blog"))).toEqual(["/blog"]);
});

test("el límite es de segmento: /blogs no activa /blog", () => {
  expect(activos(menuEn("/blogs"))).toEqual([]);
});

test("los enlaces inactivos no llevan aria-current", () => {
  expect(menuEn("/ajustes")).toBe(
    '<nav><a href="/">Inicio</a><a href="/blog">Blog</a><a href="/ajustes" aria-current="page">Ajustes</a></nav>',
  );
});

test("el archivo del enlace sigue siendo un módulo cliente", () => {
  expect(studentFiles()["/enlace-activo.tsx"].trimStart()).toMatch(/^["']use client["']/);
});

test("el menú sigue sin hooks (es el Server Component)", () => {
  expect(studentFiles()["/menu.tsx"]).not.toMatch(/use[A-Z]\\w*\\(/);
});
`,
  },
  solution: {
    "/enlace-activo.tsx": `"use client";

import type { ReactNode } from "react";
import { usePathname } from "./ruta";

export function EnlaceActivo({ href, children }: { href: string; children: ReactNode }) {
  const ruta = usePathname();
  const activo = href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(href + "/");
  return (
    <a href={href} aria-current={activo ? "page" : undefined}>
      {children}
    </a>
  );
}
`,
  },
  hints: [
    "usePathname() devuelve un string; compara con href y, si no es '/', también con href + '/' como prefijo.",
    "aria-current={undefined} no escribe el atributo en el HTML.",
  ],
};

// La solución del enlace incluye los archivos que el alumno no modifica (ruta y menú).
const enlaceActivoCompleto: ExerciseDef = {
  ...enlaceActivo,
  solution: {
    "/ruta.ts": enlaceActivo.starter["/ruta.ts"]!,
    "/menu.tsx": enlaceActivo.starter["/menu.tsx"]!,
    ...enlaceActivo.solution,
  },
};

export const ejercicios: readonly ExerciseDef[] = [urlDeArchivo, layoutsCompartidos, paramsTipos, enlaceActivoCompleto];
