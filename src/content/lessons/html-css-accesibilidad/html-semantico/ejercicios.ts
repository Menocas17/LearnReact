import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

/** Helper común de los tests: crea un nodo del mini DOM con atributos (id y text van aparte). */
const el = String.raw`import { h } from "./mini-dom";

export function el(tag, attrs = {}, ...hijos) {
  const { id, text, ...resto } = attrs;
  const nodo = h(tag, { id, text });
  for (const [clave, valor] of Object.entries(resto)) nodo.setAttribute(clave, valor);
  return nodo.append(...hijos);
}
`;

const encabezados: ExerciseDef = {
  id: "semantica-auditar-encabezados",
  title: "Auditar la jerarquía de encabezados",
  concepts: ["html.semantica"],
  instructions:
    "auditarEncabezados(raiz) recorre los h1–h6 de la raíz en orden de aparición (en profundidad) y devuelve un array de problemas. Reglas: (1) sin encabezados: [{ tipo: \"sin-encabezados\" }]; (2) si el primero no es h1: { tipo: \"primero-no-h1\", nivel, texto }; (3) bajar más de un nivel de golpe: { tipo: \"salto\", de, a, texto } (subir de nivel NO es un salto; el primer encabezado no cuenta como salto, solo como primero-no-h1); (4) al final, si hay más de un h1: { tipo: \"varios-h1\", cantidad }. Los problemas salen en el orden en que se detectan. El código inicial marca como salto cualquier cambio distinto de \"+1\", incluida la vuelta a un nivel superior.",
  starter: {
    "/auditar.js": `function encabezados(nodo, salida = []) {
  for (const hijo of nodo.children) {
    const m = /^H([1-6])$/.exec(hijo.tagName);
    if (m) salida.push({ nivel: Number(m[1]), texto: hijo.textContent });
    encabezados(hijo, salida);
  }
  return salida;
}

export function auditarEncabezados(raiz) {
  const problemas = [];
  let anterior = 1;
  for (const { nivel, texto } of encabezados(raiz)) {
    if (nivel !== anterior + 1) problemas.push({ tipo: "salto", de: anterior, a: nivel, texto });
    anterior = nivel;
  }
  return problemas;
}
`,
  },
  tests: {
    ...dom,
    "/el.js": el,
    "/auditar.test.js": String.raw`import { el } from "./el";
import { auditarEncabezados } from "./auditar";

const pagina = (...hijos) => el("body", {}, ...hijos);
const h = (n, texto) => el("h" + n, { text: texto });

describe("auditarEncabezados", () => {
  test("una jerarquía correcta no da problemas", () => {
    const raiz = pagina(h(1, "Tienda"), h(2, "Ofertas"), h(3, "Zapatillas"), h(2, "Contacto"));
    expect(auditarEncabezados(raiz)).toEqual([]);
  });

  test("detecta el salto de h2 a h4", () => {
    const raiz = pagina(h(1, "Tienda"), h(2, "Ofertas"), h(4, "Zapatillas"));
    expect(auditarEncabezados(raiz)).toEqual([{ tipo: "salto", de: 2, a: 4, texto: "Zapatillas" }]);
  });

  test("subir de nivel no es un salto", () => {
    const raiz = pagina(h(1, "A"), h(2, "B"), h(3, "C"), h(4, "D"), h(2, "E"));
    expect(auditarEncabezados(raiz)).toEqual([]);
  });

  test("el primer encabezado debe ser h1", () => {
    const raiz = pagina(h(2, "Ofertas"), h(3, "Zapatillas"));
    expect(auditarEncabezados(raiz)).toEqual([{ tipo: "primero-no-h1", nivel: 2, texto: "Ofertas" }]);
  });

  test("avisa de varios h1 al final", () => {
    const raiz = pagina(h(1, "Uno"), h(2, "Sub"), h(1, "Otro"));
    expect(auditarEncabezados(raiz)).toEqual([{ tipo: "varios-h1", cantidad: 2 }]);
  });

  test("sin encabezados", () => {
    expect(auditarEncabezados(pagina(el("p", { text: "hola" })))).toEqual([{ tipo: "sin-encabezados" }]);
  });

  test("recorre encabezados anidados en orden de documento", () => {
    const raiz = pagina(
      el("header", {}, h(1, "Tienda")),
      el("main", {}, el("section", {}, h(2, "Ofertas"), el("article", {}, h(4, "Zapatillas")))),
      el("aside", {}, h(2, "Ayuda")),
    );
    const tipos = auditarEncabezados(raiz).map((p) => p.tipo + ":" + p.a);
    expect(tipos).toEqual(["salto:4"]);
  });
});
`,
  },
  solution: {
    "/auditar.js": `function encabezados(nodo, salida = []) {
  for (const hijo of nodo.children) {
    const m = /^H([1-6])$/.exec(hijo.tagName);
    if (m) salida.push({ nivel: Number(m[1]), texto: hijo.textContent });
    encabezados(hijo, salida);
  }
  return salida;
}

export function auditarEncabezados(raiz) {
  const lista = encabezados(raiz);
  if (lista.length === 0) return [{ tipo: "sin-encabezados" }];
  const problemas = [];
  let anterior = 0;
  let h1 = 0;
  lista.forEach(({ nivel, texto }, i) => {
    if (nivel === 1) h1++;
    if (i === 0) {
      if (nivel !== 1) problemas.push({ tipo: "primero-no-h1", nivel, texto });
    } else if (nivel > anterior + 1) {
      problemas.push({ tipo: "salto", de: anterior, a: nivel, texto });
    }
    anterior = nivel;
  });
  if (h1 > 1) problemas.push({ tipo: "varios-h1", cantidad: h1 });
  return problemas;
}
`,
  },
  hints: [
    "Primero recoge los encabezados en orden de documento (la función encabezados ya lo hace) y después aplica las reglas a esa lista.",
    "Un salto es nivel > anterior + 1. Si el nivel es menor o igual que el anterior no pasa nada.",
    "El primer encabezado se trata aparte: si no es h1, 'primero-no-h1' (y no además 'salto').",
  ],
};

const imagenes: ExerciseDef = {
  id: "semantica-auditar-imagenes",
  title: "Auditar el atributo alt de las imágenes",
  concepts: ["html.semantica"],
  instructions:
    "auditarImagenes(raiz) devuelve un array de { tipo, nodo } con un problema por imagen: \"sin-alt\" si el atributo alt NO existe; \"alt-nombre-de-archivo\" si el alt termina en una extensión de imagen (png, jpg, jpeg, gif, webp, avif, svg; sin distinguir mayúsculas); \"alt-generico\" si el alt, sin espacios a los lados, es exactamente imagen, foto, fotografía, image, photo o picture (sin distinguir mayúsculas). Un alt vacío (alt=\"\") NO es un problema: marca la imagen como decorativa. El código inicial usa una comprobación de verdad/falsedad y marca también las decorativas.",
  starter: {
    "/auditar.js": `export function auditarImagenes(raiz) {
  const problemas = [];
  for (const img of raiz.querySelectorAll("img")) {
    if (!img.getAttribute("alt")) problemas.push({ tipo: "sin-alt", nodo: img });
  }
  return problemas;
}
`,
  },
  tests: {
    ...dom,
    "/el.js": el,
    "/auditar.test.js": String.raw`import { el } from "./el";
import { auditarImagenes } from "./auditar";

const img = (attrs) => el("img", { src: "x.png", ...attrs });

describe("auditarImagenes", () => {
  test("marca la imagen sin atributo alt", () => {
    const sin = img({});
    const raiz = el("body", {}, sin);
    const r = auditarImagenes(raiz);
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("sin-alt");
    expect(r[0].nodo).toBe(sin);
  });

  test("alt vacío es decorativo y no es un problema", () => {
    const raiz = el("body", {}, img({ alt: "" }));
    expect(auditarImagenes(raiz)).toEqual([]);
  });

  test("un alt descriptivo está bien", () => {
    const raiz = el("body", {}, img({ alt: "Ventas de 2026: crecen de 12 a 19 millones" }));
    expect(auditarImagenes(raiz)).toEqual([]);
  });

  test("detecta alt con nombre de archivo", () => {
    const a = img({ alt: "grafica-ventas.PNG" });
    const r = auditarImagenes(el("body", {}, a));
    expect(r.map((p) => p.tipo)).toEqual(["alt-nombre-de-archivo"]);
    expect(r[0].nodo).toBe(a);
  });

  test("detecta alt genérico ignorando mayúsculas y espacios", () => {
    const r = auditarImagenes(el("body", {}, img({ alt: "  Imagen " }), img({ alt: "photo" })));
    expect(r.map((p) => p.tipo)).toEqual(["alt-generico", "alt-generico"]);
  });

  test("no marca como genérico un alt que solo contiene la palabra", () => {
    const raiz = el("body", {}, img({ alt: "Foto de perfil de Ana" }));
    expect(auditarImagenes(raiz)).toEqual([]);
  });

  test("encuentra imágenes anidadas y las devuelve en orden", () => {
    const a = img({});
    const b = img({ alt: "logo.svg" });
    const raiz = el("body", {}, el("main", {}, el("figure", {}, a)), el("footer", {}, b));
    const r = auditarImagenes(raiz);
    expect(r).toHaveLength(2);
    expect(r[0].nodo).toBe(a);
    expect(r[1].nodo).toBe(b);
  });
});
`,
  },
  solution: {
    "/auditar.js": `const NOMBRE_DE_ARCHIVO = /\\.(png|jpe?g|gif|webp|avif|svg)$/i;
const GENERICO = /^(imagen|foto|fotografía|image|photo|picture)$/i;

export function auditarImagenes(raiz) {
  const problemas = [];
  for (const img of raiz.querySelectorAll("img")) {
    const alt = img.getAttribute("alt");
    if (alt === null) {
      problemas.push({ tipo: "sin-alt", nodo: img });
    } else if (NOMBRE_DE_ARCHIVO.test(alt.trim())) {
      problemas.push({ tipo: "alt-nombre-de-archivo", nodo: img });
    } else if (GENERICO.test(alt.trim())) {
      problemas.push({ tipo: "alt-generico", nodo: img });
    }
  }
  return problemas;
}
`,
  },
  hints: [
    "getAttribute devuelve null cuando el atributo no existe, y una cadena (posiblemente vacía) cuando existe.",
    "Compara con === null, no con la negación: la cadena vacía también es falsy.",
    "Prueba las dos expresiones regulares sobre alt.trim().",
  ],
};

const landmarks: ExerciseDef = {
  id: "semantica-auditar-landmarks",
  title: "Auditar los landmarks de la página",
  concepts: ["html.semantica"],
  instructions:
    "auditarLandmarks(raiz) devuelve un array de problemas. (1) <main>: cuenta solo los que NO tienen el atributo hidden; 0 → { tipo: \"sin-main\" }, más de 1 → { tipo: \"varios-main\", cantidad }. (2) Banner: un <header> es landmark solo si ninguno de sus ancestros es article, aside, main, nav ni section; si hay más de uno → { tipo: \"varios-banner\", cantidad }. (3) Si hay más de un <nav>, cada uno sin aria-label ni aria-labelledby → { tipo: \"nav-sin-nombre\", nodo }. Orden: main, banner, navs. El código inicial cuenta todos los <header> como banner y todos los <main>, ocultos o no.",
  starter: {
    "/auditar.js": `export function auditarLandmarks(raiz) {
  const problemas = [];
  const mains = raiz.querySelectorAll("main");
  if (mains.length === 0) problemas.push({ tipo: "sin-main" });
  if (mains.length > 1) problemas.push({ tipo: "varios-main", cantidad: mains.length });
  const headers = raiz.querySelectorAll("header");
  if (headers.length > 1) problemas.push({ tipo: "varios-banner", cantidad: headers.length });
  return problemas;
}
`,
  },
  tests: {
    ...dom,
    "/el.js": el,
    "/auditar.test.js": String.raw`import { el } from "./el";
import { auditarLandmarks } from "./auditar";

describe("auditarLandmarks", () => {
  test("una página bien estructurada no da problemas", () => {
    const raiz = el("body", {}, el("header", {}), el("nav", {}), el("main", {}), el("footer", {}));
    expect(auditarLandmarks(raiz)).toEqual([]);
  });

  test("sin main", () => {
    const raiz = el("body", {}, el("header", {}), el("div", {}));
    expect(auditarLandmarks(raiz)).toEqual([{ tipo: "sin-main" }]);
  });

  test("dos main visibles", () => {
    const raiz = el("body", {}, el("main", {}), el("main", {}));
    expect(auditarLandmarks(raiz)).toEqual([{ tipo: "varios-main", cantidad: 2 }]);
  });

  test("un main con hidden no cuenta", () => {
    const raiz = el("body", {}, el("main", {}), el("main", { hidden: "" }));
    expect(auditarLandmarks(raiz)).toEqual([]);
  });

  test("solo hidden: no hay ningún main visible", () => {
    const raiz = el("body", {}, el("main", { hidden: "" }));
    expect(auditarLandmarks(raiz)).toEqual([{ tipo: "sin-main" }]);
  });

  test("un header dentro de article, section, aside, nav o main no es banner", () => {
    const raiz = el(
      "body",
      {},
      el("header", {}),
      el(
        "main",
        {},
        el("article", {}, el("header", {})),
        el("section", {}, el("header", {})),
        el("header", {}),
      ),
      el("aside", {}, el("header", {})),
    );
    expect(auditarLandmarks(raiz)).toEqual([]);
  });

  test("un header dentro de un div sí es banner", () => {
    const raiz = el("body", {}, el("header", {}), el("div", {}, el("header", {})), el("main", {}));
    expect(auditarLandmarks(raiz)).toEqual([{ tipo: "varios-banner", cantidad: 2 }]);
  });

  test("con varios nav, los que no tienen nombre se marcan", () => {
    const principal = el("nav", { "aria-label": "Principal" });
    const migas = el("nav", { "aria-labelledby": "t" });
    const pie = el("nav", {});
    const raiz = el("body", {}, principal, el("main", {}, migas), pie);
    const r = auditarLandmarks(raiz);
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("nav-sin-nombre");
    expect(r[0].nodo).toBe(pie);
  });

  test("un único nav no necesita nombre", () => {
    const raiz = el("body", {}, el("nav", {}), el("main", {}));
    expect(auditarLandmarks(raiz)).toEqual([]);
  });
});
`,
  },
  solution: {
    "/auditar.js": `const SECCION = new Set(["ARTICLE", "ASIDE", "MAIN", "NAV", "SECTION"]);

function dentroDeSeccion(nodo) {
  for (let p = nodo.parentNode; p; p = p.parentNode) if (SECCION.has(p.tagName)) return true;
  return false;
}

export function auditarLandmarks(raiz) {
  const problemas = [];

  const mains = raiz.querySelectorAll("main").filter((m) => m.getAttribute("hidden") === null);
  if (mains.length === 0) problemas.push({ tipo: "sin-main" });
  else if (mains.length > 1) problemas.push({ tipo: "varios-main", cantidad: mains.length });

  const banners = raiz.querySelectorAll("header").filter((h) => !dentroDeSeccion(h));
  if (banners.length > 1) problemas.push({ tipo: "varios-banner", cantidad: banners.length });

  const navs = raiz.querySelectorAll("nav");
  if (navs.length > 1) {
    for (const nav of navs) {
      if (nav.getAttribute("aria-label") === null && nav.getAttribute("aria-labelledby") === null) {
        problemas.push({ tipo: "nav-sin-nombre", nodo: nav });
      }
    }
  }
  return problemas;
}
`,
  },
  hints: [
    "Para saber si un header es banner sube por parentNode hasta la raíz del árbol; si encuentras article, aside, main, nav o section, no lo es.",
    "El atributo hidden es booleano: basta con que getAttribute('hidden') no sea null, aunque su valor sea una cadena vacía.",
    "querySelectorAll devuelve un array: puedes usar filter.",
  ],
};

const tarjeta: ExerciseDef = {
  id: "semantica-tarjeta-articulo",
  title: "Generar el HTML semántico de una tarjeta de artículo",
  concepts: ["html.semantica"],
  instructions:
    "tarjetaArticulo({ titulo, url, resumen, autor, fecha, fechaTexto, imagen }) devuelve una cadena de HTML con: un <article> raíz; un <h2> que contiene un <a href=url> con el título; un <p> con el resumen; si hay imagen ({ src, alt }), un <img src alt> (alt es obligatorio aunque sea cadena vacía: si imagen.alt no es una cadena, lanza un Error); un <footer> con el autor y un <time datetime=fecha> cuyo texto es fechaTexto. Escapa & < > \" en todo el texto y los atributos. Nada de <div> ni onclick. El código inicial es una sopa de div con onclick y sin escapar.",
  starter: {
    "/tarjeta.js": `export function tarjetaArticulo({ titulo, url, resumen, autor, fechaTexto, imagen }) {
  return (
    '<div class="card" onclick="location.href=\\'' + url + '\\'">' +
    (imagen ? '<img src="' + imagen.src + '">' : "") +
    '<div class="title">' + titulo + "</div>" +
    "<div>" + resumen + "</div>" +
    "<div>" + autor + " - " + fechaTexto + "</div>" +
    "</div>"
  );
}
`,
  },
  tests: {
    ...dom,
    "/tarjeta.test.js": String.raw`import { tarjetaArticulo } from "./tarjeta";

const base = {
  titulo: "Semántica a fondo",
  url: "/blog/semantica",
  resumen: "Por qué importa el marcado.",
  autor: "Ana",
  fecha: "2026-03-14",
  fechaTexto: "14 de marzo de 2026",
};

describe("tarjetaArticulo", () => {
  test("la raíz es un article", () => {
    const html = tarjetaArticulo(base).trim();
    expect(html).toMatch(/^<article[\s>]/);
    expect(html).toMatch(/<\/article>$/);
  });

  test("el título es un h2 con un enlace real", () => {
    const html = tarjetaArticulo(base);
    expect(html).toMatch(/<h2>\s*<a href="\/blog\/semantica">Semántica a fondo<\/a>\s*<\/h2>/);
  });

  test("el resumen va en un párrafo", () => {
    expect(tarjetaArticulo(base)).toMatch(/<p>Por qué importa el marcado\.<\/p>/);
  });

  test("la fecha usa <time datetime> con el valor ISO y el texto legible", () => {
    const html = tarjetaArticulo(base);
    expect(html).toMatch(/<time datetime="2026-03-14">14 de marzo de 2026<\/time>/);
  });

  test("el autor aparece en un footer", () => {
    expect(tarjetaArticulo(base)).toMatch(/<footer>[\s\S]*Ana[\s\S]*<\/footer>/);
  });

  test("sin imagen no hay <img>", () => {
    expect(tarjetaArticulo(base)).not.toMatch(/<img/);
  });

  test("con imagen, el alt va siempre", () => {
    const html = tarjetaArticulo({ ...base, imagen: { src: "/e.png", alt: "Esquema de landmarks" } });
    expect(html).toMatch(/<img [^>]*src="\/e\.png"/);
    expect(html).toMatch(/<img [^>]*alt="Esquema de landmarks"/);
  });

  test("un alt vacío (decorativa) se conserva como alt=\"\"", () => {
    const html = tarjetaArticulo({ ...base, imagen: { src: "/d.png", alt: "" } });
    expect(html).toMatch(/<img [^>]*alt=""/);
  });

  test("si falta el alt, lanza un error", () => {
    expect(() => tarjetaArticulo({ ...base, imagen: { src: "/d.png" } })).toThrow();
  });

  test("escapa el texto y los atributos", () => {
    const html = tarjetaArticulo({ ...base, titulo: 'A <b> & "B"', resumen: "1 < 2", url: '/x?a=1&b="2"' });
    expect(html).toContain("A &lt;b&gt; &amp; &quot;B&quot;");
    expect(html).toContain("1 &lt; 2");
    expect(html).toContain('href="/x?a=1&amp;b=&quot;2&quot;"');
    expect(html).not.toContain("<b>");
  });

  test("no usa div ni manejadores onclick", () => {
    expect(tarjetaArticulo(base)).not.toMatch(/<div|onclick/);
  });
});
`,
  },
  solution: {
    "/tarjeta.js": `function esc(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function tarjetaArticulo({ titulo, url, resumen, autor, fecha, fechaTexto, imagen }) {
  let img = "";
  if (imagen) {
    if (typeof imagen.alt !== "string") throw new Error("La imagen necesita alt (puede ser una cadena vacía)");
    img = '<img src="' + esc(imagen.src) + '" alt="' + esc(imagen.alt) + '">';
  }
  return (
    "<article>" +
    img +
    '<h2><a href="' + esc(url) + '">' + esc(titulo) + "</a></h2>" +
    "<p>" + esc(resumen) + "</p>" +
    "<footer>Por " + esc(autor) + ' · <time datetime="' + esc(fecha) + '">' + esc(fechaTexto) + "</time></footer>" +
    "</article>"
  );
}
`,
  },
  hints: [
    "Empieza por una función esc(texto) que reemplace & primero y luego <, > y \".",
    "Un enlace dentro de un encabezado (<h2><a href>…</a></h2>) es la forma habitual de una tarjeta clicable que sigue siendo navegable con el teclado.",
    "Valida imagen.alt con typeof === \"string\": la cadena vacía es válida y debe conservarse.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [encabezados, imagenes, landmarks, tarjeta];
