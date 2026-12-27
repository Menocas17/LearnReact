import type { ExerciseDef } from "@/content/types";

// Ejercicio 1: resolución de metadata (modalidad A: TS con tipos borrados, modelo propio).
const resolver: ExerciseDef = {
  id: "ms-resolver-metadata",
  title: "Resolver la metadata de una ruta",
  language: "ts",
  concepts: ["next.metadata-seo"],
  instructions: `Next.js no se ejecuta en este sandbox. Modela en \`/metadata.ts\` cuatro reglas de la API de metadata que ya has visto (versión simplificada, con las reglas medidas en un build real de Next.js 16.4.6 y las de la doc):

**fusionar(...capas)**: fusión superficial. Recorre las capas en orden (layout raíz, ..., página); cada clave de nivel superior con valor distinto de \`undefined\` de una capa **reemplaza por completo** a la anterior (sin mezclar objetos anidados como \`openGraph\`). Devuelve un objeto nuevo sin modificar las capas.

**resolverTitulo(padre, hijo, mismoSegmento)**: \`padre\` es el título definido en un layout (cadena, o \`{ default, template }\`); \`hijo\` es el de la página (cadena, \`{ absolute }\` o \`undefined\`). La plantilla del padre (\`template\`, con \`%s\` como hueco) solo se aplica si \`mismoSegmento\` es \`false\` (la plantilla afecta a los segmentos hijos, no al segmento donde se define). Sin \`hijo\`, el resultado es el \`default\` del padre (o el padre si es una cadena), sin plantilla. Con \`hijo\` cadena, se aplica la plantilla si corresponde. Con \`{ absolute }\`, el resultado es esa cadena exacta. Si el padre tiene \`template\` pero no \`default\`, lanza un \`Error\` (la doc exige \`title.default\` con \`template\`).

**absolutizar(url, base?)**: si \`url\` ya es absoluta (empieza por un esquema como \`https:\`), se devuelve igual. Si es relativa y no hay \`base\` (el \`metadataBase\`), lanza un \`Error\` (en Next.js sería un error de build). Si hay base, se **compone** con su ruta: base sin barras finales + "/" + url sin barras iniciales. Ojo: no es la resolución de \`new URL\`.

**metaRobots({ index, follow })**: el contenido de la etiqueta \`meta name="robots"\`: \`index: true\` da \`"index"\`, \`false\` da \`"noindex"\`; si hay \`follow\`, se añade \`"follow"\` o \`"nofollow"\` separado por coma y espacio (\`"noindex, follow"\`). Sin ninguno de los dos campos, devuelve la cadena vacía.`,
  starter: {
    "/metadata.ts": `export type Titulo = string | { default?: string; template?: string };
export type OpenGraph = { title?: string; description?: string; siteName?: string };
export type Metadata = {
  title?: string;
  description?: string;
  openGraph?: OpenGraph;
  robots?: { index?: boolean; follow?: boolean };
  alternates?: { canonical?: string };
};

export function fusionar(...capas: Metadata[]): Metadata {
  return Object.assign({}, ...capas);
}

export function resolverTitulo(padre: Titulo | undefined, hijo: string | { absolute: string } | undefined, mismoSegmento: boolean): string | undefined {
  return typeof hijo === "string" ? hijo : undefined;
}

export function absolutizar(url: string, base?: string): string {
  return url;
}

export function metaRobots(robots: { index?: boolean; follow?: boolean }): string {
  return "";
}
`,
  },
  tests: {
    "/metadata.test.ts": `import { absolutizar, fusionar, metaRobots, resolverTitulo, type Metadata } from "./metadata";

describe("fusionar", () => {
  const layout: Metadata = {
    title: "Acme",
    openGraph: { title: "Acme", description: "Tienda", siteName: "Acme" },
    robots: { index: true },
  };

  test("una clave de la página reemplaza la del layout entera, sin mezclar", () => {
    const res = fusionar(layout, { title: "React", openGraph: { title: "React" } });
    expect(res.title).toBe("React");
    expect(res.openGraph).toEqual({ title: "React" });
    expect(res.robots).toEqual({ index: true });
  });

  test("si la página no define una clave, hereda la del layout", () => {
    const res = fusionar(layout, { title: "Sobre nosotros" });
    expect(res.openGraph).toEqual({ title: "Acme", description: "Tienda", siteName: "Acme" });
  });

  test("las claves undefined no borran lo anterior y no se muta nada", () => {
    const copia = JSON.parse(JSON.stringify(layout));
    const res = fusionar(layout, { description: undefined, title: undefined });
    expect(res.title).toBe("Acme");
    expect(layout).toEqual(copia);
    expect(res).not.toBe(layout);
  });

  test("varias capas: gana la última que define cada clave", () => {
    const res = fusionar({ description: "a", title: "1" }, { description: "b" }, { title: "3" });
    expect(res).toEqual({ description: "b", title: "3" });
  });
});

describe("resolverTitulo", () => {
  const raiz = { default: "Acme", template: "%s | Acme" };

  test("un hijo en otro segmento recibe la plantilla", () => {
    expect(resolverTitulo(raiz, "Post hola", false)).toBe("Post hola | Acme");
  });

  test("en el mismo segmento que el layout no se aplica la plantilla", () => {
    expect(resolverTitulo(raiz, "Inicio", true)).toBe("Inicio");
  });

  test("sin título hijo sale el default del padre, sin plantilla", () => {
    expect(resolverTitulo(raiz, undefined, false)).toBe("Acme");
    expect(resolverTitulo("Solo texto", undefined, false)).toBe("Solo texto");
    expect(resolverTitulo(undefined, undefined, false)).toBeUndefined();
  });

  test("absolute ignora la plantilla", () => {
    expect(resolverTitulo(raiz, { absolute: "Título libre" }, false)).toBe("Título libre");
  });

  test("sin plantilla (padre cadena o sin padre) el título queda tal cual", () => {
    expect(resolverTitulo("Acme", "Curso", false)).toBe("Curso");
    expect(resolverTitulo(undefined, "Curso", false)).toBe("Curso");
  });

  test("una plantilla sin default es un error", () => {
    expect(() => resolverTitulo({ template: "%s | Acme" }, "x", false)).toThrow();
  });
});

describe("absolutizar", () => {
  test("una URL absoluta ignora la base", () => {
    expect(absolutizar("https://cdn.acme.test/og.png", "https://acme.test")).toBe("https://cdn.acme.test/og.png");
    expect(absolutizar("https://cdn.acme.test/og.png")).toBe("https://cdn.acme.test/og.png");
  });

  test("una relativa sin base es un error", () => {
    expect(() => absolutizar("/og.png")).toThrow();
  });

  test("se compone con la ruta de la base (no es new URL)", () => {
    expect(absolutizar("/x/y", "https://acme.test/start/from")).toBe("https://acme.test/start/from/x/y");
    expect(absolutizar("/img.png", "https://acme.test/start/from")).toBe("https://acme.test/start/from/img.png");
    expect(absolutizar("img.png", "https://acme.test/start/from/")).toBe("https://acme.test/start/from/img.png");
    expect(new URL("/x/y", "https://acme.test/start/from").href).toBe("https://acme.test/x/y");
  });

  test("normaliza barras duplicadas", () => {
    expect(absolutizar("/og.png", "https://acme.test/")).toBe("https://acme.test/og.png");
    expect(absolutizar("//og.png", "https://acme.test//")).toBe("https://acme.test/og.png");
  });
});

describe("metaRobots", () => {
  test("combinaciones", () => {
    expect(metaRobots({ index: true })).toBe("index");
    expect(metaRobots({ index: false, follow: true })).toBe("noindex, follow");
    expect(metaRobots({ index: false, follow: false })).toBe("noindex, nofollow");
    expect(metaRobots({ index: true, follow: false })).toBe("index, nofollow");
    expect(metaRobots({})).toBe("");
  });
});
`,
  },
  solution: {
    "/metadata.ts": `export type Titulo = string | { default?: string; template?: string };
export type OpenGraph = { title?: string; description?: string; siteName?: string };
export type Metadata = {
  title?: string;
  description?: string;
  openGraph?: OpenGraph;
  robots?: { index?: boolean; follow?: boolean };
  alternates?: { canonical?: string };
};

export function fusionar(...capas: Metadata[]): Metadata {
  const resultado: Record<string, unknown> = {};
  for (const capa of capas) {
    for (const [clave, valor] of Object.entries(capa)) {
      if (valor !== undefined) resultado[clave] = valor;
    }
  }
  return resultado as Metadata;
}

export function resolverTitulo(padre: Titulo | undefined, hijo: string | { absolute: string } | undefined, mismoSegmento: boolean): string | undefined {
  if (typeof padre === "object" && padre.template !== undefined && padre.default === undefined) {
    throw new Error("title.default es obligatorio cuando se define title.template");
  }
  if (typeof hijo === "object") return hijo.absolute;
  const porDefecto = typeof padre === "string" ? padre : padre?.default;
  if (hijo === undefined) return porDefecto;
  const plantilla = typeof padre === "object" && !mismoSegmento ? padre.template : undefined;
  return plantilla === undefined ? hijo : plantilla.replace("%s", hijo);
}

export function absolutizar(url: string, base?: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
  if (base === undefined) throw new Error("Una URL relativa necesita metadataBase");
  return base.replace(/\\/+$/, "") + "/" + url.replace(/^\\/+/, "");
}

export function metaRobots(robots: { index?: boolean; follow?: boolean }): string {
  const partes: string[] = [];
  if (robots.index !== undefined) partes.push(robots.index ? "index" : "noindex");
  if (robots.follow !== undefined) partes.push(robots.follow ? "follow" : "nofollow");
  return partes.join(", ");
}
`,
  },
  hints: [
    "Para fusionar, recorre Object.entries de cada capa y asigna solo los valores que no son undefined.",
    "absolutizar no usa new URL: es concatenar tras quitar barras sobrantes; el último test compara con new URL a propósito.",
    "En resolverTitulo, calcula primero el default del padre y la plantilla (que depende de mismoSegmento).",
  ],
};

// Ejercicio 2: sitemap tipado y seguro (modalidad B: tipos con el compilador + comportamiento).
const sitemap: ExerciseDef = {
  id: "ms-sitemap-tipado",
  title: "Un sitemap tipado, sin borradores y con XML válido",
  language: "ts",
  concepts: ["next.metadata-seo"],
  instructions: `El ticket decía que el sitemap listaba borradores y que una URL con \`&\` salía sin escapar. Next.js ofrece \`MetadataRoute.Sitemap\` como tipo; aquí escribes un equivalente propio en \`/sitemap.ts\` (simplificación: Next.js no corre en este sandbox):

1. \`type FrecuenciaCambio\`: unión de literales \`"always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"\`.
2. \`type EntradaSitemap = { url: string; lastModified?: string | Date; changeFrequency?: FrecuenciaCambio; priority?: number }\`.
3. \`type Pagina = { ruta: string; estado: "publicado" | "borrador"; actualizada: string }\` (la \`ruta\` empieza por \`/\`).
4. \`generarSitemap(paginas: Pagina[], base: string): EntradaSitemap[]\`: ignora los borradores; \`url\` es la base (sin barras finales) más la ruta; \`lastModified\` es \`actualizada\`.
5. \`sitemapXml(entradas: EntradaSitemap[]): string\`: genera el XML con el mismo formato que produce Next.js: la declaración \`<?xml version="1.0" encoding="UTF-8"?>\`, \`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\`, y por cada entrada un bloque \`<url>\` con, en este orden y una por línea, \`<loc>\`, \`<lastmod>\` (si hay; una \`Date\` se serializa con \`toISOString()\`), \`<changefreq>\` y \`<priority>\` (si los hay). Cada línea va seguida de un salto de línea \`\\n\`. Los valores deben escapar \`&\`, \`<\`, \`>\`, \`"\` y \`'\` con entidades, y \`&\` ha de escaparse primero.

Los tests también comprueban con el compilador que \`changeFrequency: "weekely"\` es un error TS2820 (el compilador sugiere \`"weekly"\`), que una entrada sin \`url\` es un error TS2741 y que no usas \`any\`.`,
  starter: {
    "/sitemap.ts": `export type FrecuenciaCambio = string;
export type EntradaSitemap = { url: string; lastModified?: string; changeFrequency?: string; priority?: number };
export type Pagina = { ruta: string; estado: "publicado" | "borrador"; actualizada: string };

export function generarSitemap(paginas: Pagina[], base: string): EntradaSitemap[] {
  return paginas.map((p) => ({ url: base + p.ruta, lastModified: p.actualizada }));
}

export function sitemapXml(entradas: EntradaSitemap[]): string {
  return "";
}
`,
  },
  tests: {
    "/sitemap.test.ts": `import { generarSitemap, sitemapXml, type EntradaSitemap, type Pagina } from "./sitemap";

const opciones = { dom: false } as const;
const con = (uso: string) => ({ ...studentFiles(), "/uso.ts": 'import type { EntradaSitemap } from "./sitemap";\\n' + uso });

test("el archivo del alumno compila en modo estricto y sin any", async () => {
  await expectNoTypeErrors(studentFiles(), opciones);
  const src = studentFiles()["/sitemap.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/@ts-/);
});

test("una frecuencia que no existe es TS2820", async () => {
  await expectTypeError(con('export const e: EntradaSitemap = { url: "https://a.test", changeFrequency: "weekely" };'), 2820, opciones);
  await expectNoTypeErrors(con('export const e: EntradaSitemap = { url: "https://a.test", changeFrequency: "weekly", lastModified: new Date(), priority: 0.5 };'), opciones);
});

test("la url es obligatoria (TS2741) y lastModified no admite números (TS2322)", async () => {
  await expectTypeError(con('export const e: EntradaSitemap = { priority: 1 };'), 2741, opciones);
  await expectTypeError(con('export const e: EntradaSitemap = { url: "https://a.test", lastModified: 123 };'), 2322, opciones);
});

test("el estado de una página solo puede ser publicado o borrador", async () => {
  const uso = 'import type { Pagina } from "./sitemap";\\nexport const p: Pagina = { ruta: "/a", estado: "archivado", actualizada: "2026-01-01" };';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322, opciones);
});

describe("generarSitemap", () => {
  const paginas: Pagina[] = [
    { ruta: "/", estado: "publicado", actualizada: "2026-01-01" },
    { ruta: "/cursos/react", estado: "publicado", actualizada: "2026-02-01" },
    { ruta: "/blog/borrador", estado: "borrador", actualizada: "2026-03-01" },
  ];

  test("excluye los borradores y compone URLs absolutas", () => {
    expect(generarSitemap(paginas, "https://acme.test/")).toEqual([
      { url: "https://acme.test/", lastModified: "2026-01-01" },
      { url: "https://acme.test/cursos/react", lastModified: "2026-02-01" },
    ]);
  });

  test("sin páginas, sin entradas", () => {
    expect(generarSitemap([], "https://acme.test")).toEqual([]);
  });
});

describe("sitemapXml", () => {
  test("formato idéntico al de Next.js", () => {
    const entradas: EntradaSitemap[] = [
      { url: "https://acme.test", lastModified: "2026-01-01", changeFrequency: "yearly", priority: 1 },
      { url: "https://acme.test/blog/hola", lastModified: new Date("2026-02-01T00:00:00.000Z") },
      { url: "https://acme.test/sin-fecha" },
    ];
    expect(sitemapXml(entradas)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "<url>",
        "<loc>https://acme.test</loc>",
        "<lastmod>2026-01-01</lastmod>",
        "<changefreq>yearly</changefreq>",
        "<priority>1</priority>",
        "</url>",
        "<url>",
        "<loc>https://acme.test/blog/hola</loc>",
        "<lastmod>2026-02-01T00:00:00.000Z</lastmod>",
        "</url>",
        "<url>",
        "<loc>https://acme.test/sin-fecha</loc>",
        "</url>",
        "</urlset>",
        "",
      ].join("\\n"),
    );
  });

  test("escapa los caracteres especiales, el & primero y una sola vez", () => {
    const xml = sitemapXml([{ url: "https://acme.test/buscar?q=a&page=2" }, { url: "https://acme.test/x?a=<b>&c='d'&e=\\"f\\"" }]);
    expect(xml).toContain("<loc>https://acme.test/buscar?q=a&amp;page=2</loc>");
    expect(xml).toContain("<loc>https://acme.test/x?a=&lt;b&gt;&amp;c=&apos;d&apos;&amp;e=&quot;f&quot;</loc>");
    expect(xml).not.toContain("&amp;amp;");
  });

  test("sin entradas queda un urlset vacío", () => {
    expect(sitemapXml([])).toBe(
      ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', "</urlset>", ""].join("\\n"),
    );
  });
});
`,
  },
  solution: {
    "/sitemap.ts": `export type FrecuenciaCambio = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
export type EntradaSitemap = {
  url: string;
  lastModified?: string | Date;
  changeFrequency?: FrecuenciaCambio;
  priority?: number;
};
export type Pagina = { ruta: string; estado: "publicado" | "borrador"; actualizada: string };

export function generarSitemap(paginas: Pagina[], base: string): EntradaSitemap[] {
  const origen = base.replace(/\\/+$/, "");
  return paginas
    .filter((p) => p.estado === "publicado")
    .map((p) => ({ url: origen + p.ruta, lastModified: p.actualizada }));
}

function escapar(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function sitemapXml(entradas: EntradaSitemap[]): string {
  const lineas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  for (const e of entradas) {
    lineas.push("<url>", "<loc>" + escapar(e.url) + "</loc>");
    if (e.lastModified !== undefined) {
      const fecha = e.lastModified instanceof Date ? e.lastModified.toISOString() : e.lastModified;
      lineas.push("<lastmod>" + escapar(fecha) + "</lastmod>");
    }
    if (e.changeFrequency !== undefined) lineas.push("<changefreq>" + e.changeFrequency + "</changefreq>");
    if (e.priority !== undefined) lineas.push("<priority>" + e.priority + "</priority>");
    lineas.push("</url>");
  }
  lineas.push("</urlset>", "");
  return lineas.join("\\n");
}
`,
  },
  hints: [
    "El tipo de changeFrequency debe ser la unión de literales, no string: si no, \"weekely\" compilaría.",
    "Escapa con una función que haga primero &, después <, >, \" y '. Si lo haces al revés, duplicas entidades.",
    "Construye el XML como una lista de líneas y únelas con \\n; la última línea vacía deja el salto final.",
  ],
};

// Ejercicio 3: srcset de next/image (modalidad A, modelo del algoritmo leído en get-img-props y medido).
const srcset: ExerciseDef = {
  id: "ms-srcset-image",
  title: "Qué srcset genera next/image",
  language: "ts",
  concepts: ["next.optimizaciones"],
  instructions: `\`next/image\` no genera un solo archivo: delega en el optimizador \`/_next/image?url=...&w=...&q=...\` y construye un \`srcset\` con anchos elegidos de dos listas. Modela en \`/image.ts\` el algoritmo (simplificado a la configuración por defecto de Next.js 16.4.6; el sandbox no ejecuta Next.js):

- \`deviceSizes\` = 640, 750, 828, 1080, 1200, 1920, 2048, 3840 e \`imageSizes\` = 32, 48, 64, 96, 128, 256, 384. \`todos\` es la unión de ambas ordenada de menor a mayor.
- **Con \`sizes\`**: busca en la cadena los valores \`NNvw\` (con la expresión \`/(^|\\s)(1?\\d?\\d)vw/g\`). Si hay alguno, los anchos son los de \`todos\` que sean mayores o iguales que \`deviceSizes[0]\` por el menor porcentaje dividido entre 100; si no hay ninguno, todos. El descriptor es \`w\` (\`"640w"\`).
- **Sin \`sizes\` y sin \`width\`** (imagen \`fill\`): los anchos son \`deviceSizes\`, el descriptor es \`w\` y el atributo \`sizes\` resultante es \`"100vw"\`.
- **Con \`width\` numérico y sin \`sizes\`**: los anchos son, sin repetidos, los de \`[width, width * 2]\` donde cada uno se sustituye por el primer valor de \`todos\` mayor o igual que él (o el último si ninguno lo es). El descriptor es de densidad (\`1x\`, \`2x\`, según el índice + 1).
- Cada candidato es \`/_next/image?url=<encodeURIComponent(src)>&w=<ancho>&q=<calidad>\` seguido del descriptor; se unen con \`", "\`. \`src\` es la URL del **último** ancho. La calidad por defecto es 75.

Además, \`calidadPermitida(q, permitidas = [75])\` dice si \`q\` está en la lista (en Next.js 16 el valor por defecto de \`qualities\` es \`[75]\` y el optimizador rechaza otra calidad).`,
  starter: {
    "/image.ts": `export const deviceSizes = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
export const imageSizes = [32, 48, 64, 96, 128, 256, 384];

type Entrada = { src: string; width?: number; sizes?: string; quality?: number };
type Salida = { srcSet: string; src: string; sizes?: string };

export function construirSrcset(entrada: Entrada): Salida {
  const q = entrada.quality ?? 75;
  const url = (w: number) => "/_next/image?url=" + encodeURIComponent(entrada.src) + "&w=" + w + "&q=" + q;
  return { srcSet: url(deviceSizes[0]) + " 1x", src: url(deviceSizes[0]), sizes: entrada.sizes };
}

export function calidadPermitida(q: number, permitidas: number[] = [75]): boolean {
  return true;
}
`,
  },
  tests: {
    "/image.test.ts": `import { calidadPermitida, construirSrcset } from "./image";

const u = (src: string, w: number) => "/_next/image?url=" + encodeURIComponent(src) + "&w=" + w + "&q=75";

describe("construirSrcset", () => {
  test("con width y sin sizes: 1x y 2x con el siguiente ancho disponible", () => {
    // Medido en un build real de Next.js 16.4.6: width 400 -> 640 y 828
    expect(construirSrcset({ src: "/foto.png", width: 400 })).toEqual({
      srcSet: u("/foto.png", 640) + " 1x, " + u("/foto.png", 828) + " 2x",
      src: u("/foto.png", 828),
      sizes: undefined,
    });
  });

  test("anchos pequeños salen de imageSizes (width 100 -> 128 y 256)", () => {
    const res = construirSrcset({ src: "https://images.example.com/x.png", width: 100 });
    const x = "https://images.example.com/x.png";
    expect(res.srcSet).toBe(u(x, 128) + " 1x, " + u(x, 256) + " 2x");
  });

  test("width grande: el 2x se acota al último ancho y sin repetidos", () => {
    const res = construirSrcset({ src: "/hero.png", width: 1200 });
    expect(res.srcSet).toBe(u("/hero.png", 1200) + " 1x, " + u("/hero.png", 3840) + " 2x");
    const enorme = construirSrcset({ src: "/h.png", width: 5000 });
    expect(enorme.srcSet).toBe(u("/h.png", 3840) + " 1x");
    expect(enorme.src).toBe(u("/h.png", 3840));
  });

  test("fill sin sizes: deviceSizes con descriptor w y sizes 100vw", () => {
    const res = construirSrcset({ src: "/foto.png" });
    expect(res.sizes).toBe("100vw");
    expect(res.srcSet).toBe([640, 750, 828, 1080, 1200, 1920, 2048, 3840].map((w) => u("/foto.png", w) + " " + w + "w").join(", "));
    expect(res.src).toBe(u("/foto.png", 3840));
  });

  test("con sizes en vw se descartan los anchos menores que el menor porcentaje", () => {
    const res = construirSrcset({ src: "/foto.png", sizes: "(max-width: 768px) 100vw, 33vw" });
    expect(res.sizes).toBe("(max-width: 768px) 100vw, 33vw");
    const anchos = res.srcSet.split(", ").map((c) => c.split(" ")[1]);
    expect(anchos).toEqual(["256w", "384w", "640w", "750w", "828w", "1080w", "1200w", "1920w", "2048w", "3840w"]);
  });

  test("con sizes que ocupan todo el ancho se pueden incluir los pequeños y sin vw se usan todos", () => {
    const completo = construirSrcset({ src: "/f.png", sizes: "5vw" });
    expect(completo.srcSet.split(", ")[0]).toBe(u("/f.png", 32) + " 32w");
    const fijo = construirSrcset({ src: "/f.png", sizes: "300px" });
    expect(fijo.srcSet.split(", ")).toHaveLength(15);
  });

  test("respeta la calidad", () => {
    const res = construirSrcset({ src: "/foto.png", width: 400, quality: 50 });
    expect(res.src).toBe("/_next/image?url=%2Ffoto.png&w=828&q=50");
  });
});

describe("calidadPermitida", () => {
  test("por defecto solo 75", () => {
    expect(calidadPermitida(75)).toBe(true);
    expect(calidadPermitida(80)).toBe(false);
  });
  test("lista propia", () => {
    expect(calidadPermitida(50, [50, 75, 100])).toBe(true);
    expect(calidadPermitida(80, [50, 75, 100])).toBe(false);
  });
});
`,
  },
  solution: {
    "/image.ts": `export const deviceSizes = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
export const imageSizes = [32, 48, 64, 96, 128, 256, 384];
const todos = [...deviceSizes, ...imageSizes].sort((a, b) => a - b);

type Entrada = { src: string; width?: number; sizes?: string; quality?: number };
type Salida = { srcSet: string; src: string; sizes?: string };

function anchos(width: number | undefined, sizes: string | undefined): { widths: number[]; tipo: "w" | "x" } {
  if (sizes) {
    const porcentajes: number[] = [];
    for (const m of sizes.matchAll(/(^|\\s)(1?\\d?\\d)vw/g)) porcentajes.push(parseInt(m[2], 10));
    if (porcentajes.length > 0) {
      const minimo = Math.min(...porcentajes) * 0.01;
      return { widths: todos.filter((s) => s >= deviceSizes[0] * minimo), tipo: "w" };
    }
    return { widths: todos, tipo: "w" };
  }
  if (typeof width !== "number") return { widths: deviceSizes, tipo: "w" };
  const candidatos = [width, width * 2].map((w) => todos.find((p) => p >= w) ?? todos[todos.length - 1]);
  return { widths: [...new Set(candidatos)], tipo: "x" };
}

export function construirSrcset(entrada: Entrada): Salida {
  const q = entrada.quality ?? 75;
  const url = (w: number) => "/_next/image?url=" + encodeURIComponent(entrada.src) + "&w=" + w + "&q=" + q;
  const { widths, tipo } = anchos(entrada.width, entrada.sizes);
  return {
    sizes: !entrada.sizes && tipo === "w" ? "100vw" : entrada.sizes,
    srcSet: widths.map((w, i) => url(w) + " " + (tipo === "w" ? w : i + 1) + tipo).join(", "),
    src: url(widths[widths.length - 1]),
  };
}

export function calidadPermitida(q: number, permitidas: number[] = [75]): boolean {
  return permitidas.includes(q);
}
`,
  },
  hints: [
    "Hay tres ramas: con sizes, sin sizes y sin width, y con width. Resuelve primero los anchos y el tipo (w o x) y luego construye las cadenas.",
    "Para el caso de width, \"el primer valor de todos mayor o igual\" es todos.find((p) => p >= w); si no hay, el último.",
    "matchAll con la expresión regular global te da cada porcentaje vw; el menor decide el corte.",
  ],
};

// Ejercicio 4: plan de recursos de una página, Script y Link (modalidad A, modelo de las reglas de la doc y medidas).
const plan: ExerciseDef = {
  id: "ms-plan-recursos",
  title: "Scripts y enlaces: qué carga cuándo",
  language: "ts",
  concepts: ["next.optimizaciones"],
  instructions: `Otro modelo propio y simplificado de \`next/script\` y \`next/link\` (el sandbox no ejecuta Next.js ni un navegador), con las reglas de la doc y lo que se midió con Chromium sobre un build real de 16.4.6. En \`/recursos.ts\`:

**ordenDeEjecucion(scripts)**: devuelve los \`id\` en el orden en que se ejecutan: primero los \`beforeInteractive\`, luego los \`afterInteractive\` (la estrategia por defecto si no se indica) y al final los \`lazyOnload\`; dentro de cada grupo se respeta el orden en que aparecen en la lista. (La estrategia \`worker\` es experimental y no se contempla: lanza un \`Error\` si aparece.)

**estrategiaValida(estrategia, ubicacion)**: \`ubicacion\` es \`"layout-raiz"\` u \`"otra"\`. \`beforeInteractive\` solo es válida en el layout raíz (así lo indica la doc); las demás estrategias lo son en cualquier ubicación.

**bloqueaHidratacion(estrategia)**: \`true\` solo para \`beforeInteractive\` (su script se descarga y ejecuta antes que el código de Next.js y de la hidratación).

**enlacesAPrefetchear(enlaces, contexto)**: \`enlaces\` son \`{ href, prefetch? }\` con \`prefetch\` en \`true | false | null | "auto"\` (ausente = \`null\`); \`contexto\` es \`{ produccion, enViewport: string[] }\` con los \`href\` que están en el viewport. Un enlace se prefetchea solo si estamos en producción, está en el viewport y su \`prefetch\` no es \`false\`. Devuelve los \`href\` en el orden de \`enlaces\`, sin repetidos.`,
  starter: {
    "/recursos.ts": `export type Estrategia = "beforeInteractive" | "afterInteractive" | "lazyOnload" | "worker";
export type ScriptDef = { id: string; strategy?: Estrategia };
export type Enlace = { href: string; prefetch?: boolean | null | "auto" };

export function ordenDeEjecucion(scripts: ScriptDef[]): string[] {
  return scripts.map((s) => s.id);
}

export function estrategiaValida(estrategia: Estrategia, ubicacion: "layout-raiz" | "otra"): boolean {
  return true;
}

export function bloqueaHidratacion(estrategia: Estrategia): boolean {
  return false;
}

export function enlacesAPrefetchear(enlaces: Enlace[], contexto: { produccion: boolean; enViewport: string[] }): string[] {
  return enlaces.map((e) => e.href);
}
`,
  },
  tests: {
    "/recursos.test.ts": `import { bloqueaHidratacion, enlacesAPrefetchear, estrategiaValida, ordenDeEjecucion, type ScriptDef } from "./recursos";

describe("ordenDeEjecucion", () => {
  test("el orden no depende de la posición en el JSX (medido: b, a, l)", () => {
    const scripts: ScriptDef[] = [
      { id: "a", strategy: "afterInteractive" },
      { id: "l", strategy: "lazyOnload" },
      { id: "b", strategy: "beforeInteractive" },
    ];
    expect(ordenDeEjecucion(scripts)).toEqual(["b", "a", "l"]);
  });

  test("sin estrategia es afterInteractive y dentro de cada grupo se mantiene el orden", () => {
    const scripts: ScriptDef[] = [
      { id: "chat", strategy: "lazyOnload" },
      { id: "analitica" },
      { id: "consentimiento", strategy: "beforeInteractive" },
      { id: "mapas", strategy: "afterInteractive" },
      { id: "polyfill", strategy: "beforeInteractive" },
    ];
    expect(ordenDeEjecucion(scripts)).toEqual(["consentimiento", "polyfill", "analitica", "mapas", "chat"]);
  });

  test("no muta la lista y admite una lista vacía", () => {
    const scripts: ScriptDef[] = [{ id: "x", strategy: "lazyOnload" }, { id: "y" }];
    const copia = [...scripts];
    ordenDeEjecucion(scripts);
    expect(scripts).toEqual(copia);
    expect(ordenDeEjecucion([])).toEqual([]);
  });

  test("worker no está soportado en este modelo", () => {
    expect(() => ordenDeEjecucion([{ id: "w", strategy: "worker" }])).toThrow();
  });
});

describe("estrategiaValida y bloqueaHidratacion", () => {
  test("beforeInteractive solo en el layout raíz", () => {
    expect(estrategiaValida("beforeInteractive", "layout-raiz")).toBe(true);
    expect(estrategiaValida("beforeInteractive", "otra")).toBe(false);
    expect(estrategiaValida("afterInteractive", "otra")).toBe(true);
    expect(estrategiaValida("lazyOnload", "otra")).toBe(true);
  });

  test("solo beforeInteractive bloquea la hidratación", () => {
    expect(bloqueaHidratacion("beforeInteractive")).toBe(true);
    expect(bloqueaHidratacion("afterInteractive")).toBe(false);
    expect(bloqueaHidratacion("lazyOnload")).toBe(false);
  });
});

describe("enlacesAPrefetchear", () => {
  const enlaces = [
    { href: "/blog/hola" },
    { href: "/panel", prefetch: false as const },
    { href: "/precios", prefetch: true as const },
    { href: "/legal", prefetch: null },
    { href: "/auto", prefetch: "auto" as const },
    { href: "/fuera" },
  ];
  const visibles = ["/blog/hola", "/panel", "/precios", "/legal", "/auto"];

  test("en producción: viewport y sin prefetch false", () => {
    expect(enlacesAPrefetchear(enlaces, { produccion: true, enViewport: visibles })).toEqual(["/blog/hola", "/precios", "/legal", "/auto"]);
  });

  test("en desarrollo no hay prefetch automático", () => {
    expect(enlacesAPrefetchear(enlaces, { produccion: false, enViewport: visibles })).toEqual([]);
  });

  test("lo que no está en el viewport no se prefetchea y no hay repetidos", () => {
    const repetidos = [{ href: "/a" }, { href: "/a" }, { href: "/b" }];
    expect(enlacesAPrefetchear(repetidos, { produccion: true, enViewport: ["/a"] })).toEqual(["/a"]);
    expect(enlacesAPrefetchear(enlaces, { produccion: true, enViewport: [] })).toEqual([]);
  });

  test("un href repetido con prefetch false en una de sus apariciones sigue contando por la otra", () => {
    const e = [{ href: "/x", prefetch: false as const }, { href: "/x" }];
    expect(enlacesAPrefetchear(e, { produccion: true, enViewport: ["/x"] })).toEqual(["/x"]);
  });
});
`,
  },
  solution: {
    "/recursos.ts": `export type Estrategia = "beforeInteractive" | "afterInteractive" | "lazyOnload" | "worker";
export type ScriptDef = { id: string; strategy?: Estrategia };
export type Enlace = { href: string; prefetch?: boolean | null | "auto" };

export function ordenDeEjecucion(scripts: ScriptDef[]): string[] {
  const grupos: Record<"beforeInteractive" | "afterInteractive" | "lazyOnload", string[]> = {
    beforeInteractive: [],
    afterInteractive: [],
    lazyOnload: [],
  };
  for (const s of scripts) {
    const estrategia = s.strategy ?? "afterInteractive";
    if (estrategia === "worker") throw new Error("worker no está soportado");
    grupos[estrategia].push(s.id);
  }
  return [...grupos.beforeInteractive, ...grupos.afterInteractive, ...grupos.lazyOnload];
}

export function estrategiaValida(estrategia: Estrategia, ubicacion: "layout-raiz" | "otra"): boolean {
  return estrategia !== "beforeInteractive" || ubicacion === "layout-raiz";
}

export function bloqueaHidratacion(estrategia: Estrategia): boolean {
  return estrategia === "beforeInteractive";
}

export function enlacesAPrefetchear(enlaces: Enlace[], contexto: { produccion: boolean; enViewport: string[] }): string[] {
  if (!contexto.produccion) return [];
  const resultado: string[] = [];
  for (const enlace of enlaces) {
    if (enlace.prefetch === false) continue;
    if (!contexto.enViewport.includes(enlace.href)) continue;
    if (!resultado.includes(enlace.href)) resultado.push(enlace.href);
  }
  return resultado;
}
`,
  },
  hints: [
    "Para el orden, reparte los id en tres listas según la estrategia (con afterInteractive como valor por defecto) y concaténalas.",
    "Un enlace con prefetch false se salta en el bucle; si el mismo href aparece otra vez sin false, sí cuenta.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [resolver, sitemap, srcset, plan];
