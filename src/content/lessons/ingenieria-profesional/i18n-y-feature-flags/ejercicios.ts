import type { ExerciseDef } from "@/content/types";

const traductor: ExerciseDef = {
  id: "i18n-traductor-con-plurales",
  title: "El traductor con plurales y respaldo",
  concepts: ["eng.i18n"],
  instructions:
    "Implementa crearTraductor({ diccionarios, locale, fallback }), que devuelve una función t(clave, params = {}). Es un mini equivalente propio de lo que hacen las librerías de i18n (simplificación: sin ICU MessageFormat). Reglas: (1) busca la clave en diccionarios[locale]; si no está, en diccionarios[fallback]; si no está en ninguno, devuelve la propia clave. (2) Si el valor es un string, sustituye cada marcador {nombre} por params.nombre en UNA sola pasada (un valor que contenga llaves no se vuelve a interpretar); un marcador sin parámetro se deja tal cual. Los parámetros numéricos se formatean con Intl.NumberFormat del idioma del diccionario donde se encontró la clave. (3) Si el valor es un objeto de formas plurales ({ one, few, many, other... }), exige params.count numérico (si no, lanza TypeError), elige la forma con Intl.PluralRules del idioma del diccionario usado (si falta esa categoría, usa other) y aplica la regla (2) a esa forma.",
  starter: {
    "/traductor.js": `export function crearTraductor({ diccionarios, locale, fallback }) {
  return function t(clave, params = {}) {
    // TODO: busca en locale y luego en fallback; interpola y elige la forma plural
    return clave;
  };
}
`,
  },
  tests: {
    "/traductor.test.js": `import { crearTraductor } from "./traductor";

const diccionarios = {
  es: {
    saludo: "Hola, {nombre}",
    "carrito.items": { one: "{count} artículo", other: "{count} artículos" },
  },
  en: {
    saludo: "Hello, {nombre}",
    "solo.en": "Only in English",
    "carrito.items": { one: "{count} item", other: "{count} items" },
  },
  ru: {
    "ficheros": { one: "{count} файл", few: "{count} файла", many: "{count} файлов", other: "{count} файла" },
  },
};

describe("crearTraductor", () => {
  test("interpola parámetros", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(t("saludo", { nombre: "Ana" })).toBe("Hola, Ana");
  });

  test("un marcador sin parámetro se deja tal cual", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(t("saludo")).toBe("Hola, {nombre}");
  });

  test("una sola pasada: un valor con llaves no se reinterpreta", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(t("saludo", { nombre: "{count}", count: 3 })).toBe("Hola, {count}");
  });

  test("si falta en el idioma usa el de respaldo; si falta en ambos, la clave", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(t("solo.en")).toBe("Only in English");
    expect(t("no.existe")).toBe("no.existe");
  });

  test("plurales en español e inglés", () => {
    const es = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(es("carrito.items", { count: 1 })).toBe("1 artículo");
    expect(es("carrito.items", { count: 0 })).toBe("0 artículos");
    expect(es("carrito.items", { count: 3 })).toBe("3 artículos");
  });

  test("plurales con más categorías (ruso)", () => {
    const t = crearTraductor({ diccionarios, locale: "ru", fallback: "en" });
    expect(t("ficheros", { count: 1 })).toBe("1 файл");
    expect(t("ficheros", { count: 2 })).toBe("2 файла");
    expect(t("ficheros", { count: 5 })).toBe("5 файлов");
    expect(t("ficheros", { count: 21 })).toBe("21 файл");
    expect(t("ficheros", { count: 1.5 })).toBe("1,5 файла");
  });

  test("los números se formatean con el idioma del diccionario", () => {
    const en = crearTraductor({ diccionarios, locale: "en", fallback: "en" });
    expect(en("carrito.items", { count: 12345 })).toBe("12,345 items");
    const es = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(es("carrito.items", { count: 12345 })).toBe("12.345 artículos");
  });

  test("una clave plural sin count numérico lanza TypeError", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(() => t("carrito.items")).toThrow(TypeError);
    expect(() => t("carrito.items", { count: "3" })).toThrow(TypeError);
  });

  test("el respaldo usa las reglas de plural de SU idioma", () => {
    // en francés 0 es "one"; en inglés, "other"
    const t = crearTraductor({ diccionarios: { en: diccionarios.en }, locale: "fr", fallback: "en" });
    expect(t("carrito.items", { count: 0 })).toBe("0 items");
    expect(t("carrito.items", { count: 1 })).toBe("1 item");
  });

  test("los nombres heredados del prototipo no son claves", () => {
    const t = crearTraductor({ diccionarios, locale: "es", fallback: "en" });
    expect(t("constructor")).toBe("constructor");
    expect(t("toString")).toBe("toString");
  });
});
`,
  },
  solution: {
    "/traductor.js": `export function crearTraductor({ diccionarios, locale, fallback }) {
  function buscar(clave) {
    for (const idioma of [locale, fallback]) {
      const dic = diccionarios[idioma];
      if (dic && Object.hasOwn(dic, clave)) return { valor: dic[clave], idioma };
    }
    return null;
  }

  function interpolar(texto, params, idioma) {
    const numeros = new Intl.NumberFormat(idioma);
    return texto.replace(/\\{(\\w+)\\}/g, (marcador, nombre) => {
      if (!Object.hasOwn(params, nombre)) return marcador;
      const v = params[nombre];
      return typeof v === "number" ? numeros.format(v) : String(v);
    });
  }

  return function t(clave, params = {}) {
    const hallado = buscar(clave);
    if (!hallado) return clave;
    const { valor, idioma } = hallado;
    if (typeof valor === "string") return interpolar(valor, params, idioma);
    if (typeof params.count !== "number") {
      throw new TypeError('La clave "' + clave + '" necesita un count numérico');
    }
    const categoria = new Intl.PluralRules(idioma).select(params.count);
    return interpolar(valor[categoria] ?? valor.other, params, idioma);
  };
}
`,
  },
  hints: [
    "Recorre [locale, fallback] y quédate con el primer diccionario que tenga la clave; recuerda en cuál la encontraste.",
    "String.prototype.replace con una expresión regular global y una función evalúa cada marcador una sola vez sobre el texto original.",
    "new Intl.PluralRules(idioma).select(n) devuelve 'one', 'few', 'many', 'other'...; no asumas que solo existen one y other.",
  ],
};

const rutas: ExerciseDef = {
  id: "i18n-resolver-ruta-por-idioma",
  title: "Rutas por idioma: render o redirección",
  concepts: ["eng.i18n"],
  instructions:
    "Implementa elegirLocale(acceptLanguage, locales, porDefecto) y resolverRuta({ pathname, acceptLanguage, locales, porDefecto }): el equivalente simplificado de lo que la guía de Next hace en el proxy (la guía usa @formatjs/intl-localematcher y negotiator; aquí lo modelas con código propio). elegirLocale: separa las etiquetas del header por comas; cada una puede llevar ;q=valor (por defecto 1); descarta q=0 y la etiqueta *; ordénalas por q descendente conservando el orden original en los empates; para cada etiqueta devuelve el primer locale soportado que coincida sin distinguir mayúsculas (devuelve la grafía de `locales`), y si no, el primero que comparta el idioma base (la parte antes del guion). Si nada coincide, o el header es null/undefined/vacío, devuelve porDefecto. resolverRuta: si el primer segmento de pathname es EXACTAMENTE uno de los locales (distingue mayúsculas; '/espana' no es '/es'), devuelve { tipo: 'render', lang, resto } donde resto es lo que queda tras el locale ('/' si no queda nada). Si no, devuelve { tipo: 'redirect', destino } con '/' + locale elegido + pathname (para pathname '/' el destino es solo '/' + locale).",
  starter: {
    "/rutas.js": `export function elegirLocale(acceptLanguage, locales, porDefecto) {
  return porDefecto;
}

export function resolverRuta({ pathname, acceptLanguage, locales, porDefecto }) {
  return { tipo: "redirect", destino: "/" + porDefecto + pathname };
}
`,
  },
  tests: {
    "/rutas.test.js": `import { elegirLocale, resolverRuta } from "./rutas";

describe("elegirLocale", () => {
  test("sin header o vacío: el idioma por defecto", () => {
    expect(elegirLocale(undefined, ["en", "es"], "en")).toBe("en");
    expect(elegirLocale(null, ["en", "es"], "es")).toBe("es");
    expect(elegirLocale("", ["en", "es"], "es")).toBe("es");
  });

  test("coincidencia exacta con la preferencia más alta", () => {
    expect(elegirLocale("es-MX,es;q=0.9,en;q=0.8", ["en", "es"], "en")).toBe("es");
    expect(elegirLocale("en-US,en;q=0.5", ["en-US", "nl-NL", "nl"], "en-US")).toBe("en-US");
  });

  test("ordena por q, no por posición", () => {
    expect(elegirLocale("de;q=0.5,es;q=0.9", ["en", "es"], "en")).toBe("es");
    expect(elegirLocale("en;q=0.3,es;q=0.8", ["en", "es"], "en")).toBe("es");
  });

  test("coincidencia por idioma base y grafía del soportado", () => {
    expect(elegirLocale("es-MX", ["en", "es-ES"], "en")).toBe("es-ES");
    expect(elegirLocale("EN-gb", ["en-US", "es"], "es")).toBe("en-US");
    expect(elegirLocale("ES-es", ["en", "es-ES"], "en")).toBe("es-ES");
  });

  test("q=0 y * no cuentan; sin coincidencia, el idioma por defecto", () => {
    expect(elegirLocale("es;q=0,en;q=0.1", ["en", "es"], "es")).toBe("en");
    expect(elegirLocale("*", ["en", "es"], "es")).toBe("es");
    expect(elegirLocale("fr,de;q=0.8", ["en", "es"], "en")).toBe("en");
  });

  test("q=0 significa «no aceptable»", () => {
    expect(elegirLocale("es;q=0", ["en", "es"], "en")).toBe("en");
  });

  test("los empates conservan el orden del header", () => {
    expect(elegirLocale("es,en", ["en", "es"], "en")).toBe("es");
    expect(elegirLocale("en;q=0.5,es;q=0.5", ["es", "en"], "es")).toBe("en");
  });
});

describe("resolverRuta", () => {
  const base = { locales: ["en", "es", "es-MX"], porDefecto: "en" };

  test("con locale en la ruta renderiza", () => {
    expect(resolverRuta({ ...base, pathname: "/es/productos/3" })).toEqual({ tipo: "render", lang: "es", resto: "/productos/3" });
    expect(resolverRuta({ ...base, pathname: "/es" })).toEqual({ tipo: "render", lang: "es", resto: "/" });
    expect(resolverRuta({ ...base, pathname: "/es-MX/" })).toEqual({ tipo: "render", lang: "es-MX", resto: "/" });
  });

  test("un prefijo parecido no es un locale", () => {
    const r = resolverRuta({ ...base, pathname: "/espana", acceptLanguage: "es" });
    expect(r).toEqual({ tipo: "redirect", destino: "/es/espana" });
    expect(resolverRuta({ ...base, pathname: "/ES/x", acceptLanguage: "es" })).toEqual({ tipo: "redirect", destino: "/es/ES/x" });
  });

  test("sin locale redirige según Accept-Language", () => {
    expect(resolverRuta({ ...base, pathname: "/productos", acceptLanguage: "es-MX,es;q=0.9" })).toEqual({ tipo: "redirect", destino: "/es-MX/productos" });
    expect(resolverRuta({ ...base, pathname: "/productos", acceptLanguage: "fr" })).toEqual({ tipo: "redirect", destino: "/en/productos" });
  });

  test("la raíz redirige a /<locale> sin barra final", () => {
    expect(resolverRuta({ ...base, pathname: "/", acceptLanguage: "es" })).toEqual({ tipo: "redirect", destino: "/es" });
  });
});
`,
  },
  solution: {
    "/rutas.js": `export function elegirLocale(acceptLanguage, locales, porDefecto) {
  if (!acceptLanguage) return porDefecto;
  const etiquetas = acceptLanguage
    .split(",")
    .map((parte, orden) => {
      const [tag, ...params] = parte.trim().split(";");
      let q = 1;
      for (const p of params) {
        const [k, v] = p.trim().split("=");
        if (k === "q") q = Number(v);
      }
      return { tag: tag.trim(), q, orden };
    })
    .filter(({ tag, q }) => tag !== "" && tag !== "*" && q > 0)
    .sort((a, b) => b.q - a.q || a.orden - b.orden);

  const base = (l) => l.toLowerCase().split("-")[0];
  for (const { tag } of etiquetas) {
    const exacto = locales.find((l) => l.toLowerCase() === tag.toLowerCase());
    if (exacto) return exacto;
    const mismoIdioma = locales.find((l) => base(l) === base(tag));
    if (mismoIdioma) return mismoIdioma;
  }
  return porDefecto;
}

export function resolverRuta({ pathname, acceptLanguage, locales, porDefecto }) {
  const lang = locales.find((l) => pathname === "/" + l || pathname.startsWith("/" + l + "/"));
  if (lang) {
    const resto = pathname.slice(lang.length + 1);
    return { tipo: "render", lang, resto: resto === "" ? "/" : resto };
  }
  const elegido = elegirLocale(acceptLanguage, locales, porDefecto);
  return { tipo: "redirect", destino: "/" + elegido + (pathname === "/" ? "" : pathname) };
}
`,
  },
  hints: [
    "Para ordenar con empates estables, guarda el índice original de cada etiqueta y desempata con él.",
    "Un pathname tiene el locale si es igual a '/' + locale o empieza por '/' + locale + '/': comparar solo con startsWith('/es') aceptaría '/espana'.",
    "Primero busca coincidencia exacta de TODA la etiqueta y, solo si no la hay, la del idioma base.",
  ],
};

const flags: ExerciseDef = {
  id: "flags-evaluar-porcentaje-determinista",
  title: "Evaluar un flag con porcentaje determinista y kill switch",
  concepts: ["eng.feature-flags"],
  instructions:
    "Implementa evaluarFlag(flag, { usuarioId }) para flags con esta forma (modelo propio y simplificado; no es el SDK de ningún proveedor): { clave, apagado = false, porcentaje = 0, permitidos = [] }. Reglas, por orden de prioridad: (1) si apagado es true (kill switch) devuelve false SIEMPRE, también para los permitidos; (2) si porcentaje no es un número finito entre 0 y 100, falla cerrado: false; (3) si no hay usuarioId (anónimo) devuelve true solo cuando porcentaje es 100; (4) si el usuario está en permitidos, true; (5) con porcentaje 100 todos, con 0 nadie; (6) si no, el usuario está dentro cuando hash32(clave + ':' + usuarioId) % 100 < porcentaje. hash32 ya está escrita (FNV-1a de 32 bits) y se exporta. El resultado tiene que ser determinista, no cambiar para los usuarios ya incluidos al subir el porcentaje y ser independiente entre flags distintos.",
  starter: {
    "/flags.js": `export function hash32(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function evaluarFlag(flag, { usuarioId } = {}) {
  const { porcentaje = 0 } = flag;
  return Math.random() * 100 < porcentaje;
}
`,
  },
  tests: {
    "/flags.test.js": `import { evaluarFlag, hash32 } from "./flags";

const ids = Array.from({ length: 5000 }, (_, i) => "usuario-" + i);
const cuantos = (flag) => ids.filter((usuarioId) => evaluarFlag(flag, { usuarioId })).length;

describe("evaluarFlag", () => {
  test("es determinista: el mismo usuario obtiene siempre lo mismo", () => {
    const flag = { clave: "nuevo-checkout", porcentaje: 37 };
    for (const usuarioId of ids.slice(0, 200)) {
      const primera = evaluarFlag(flag, { usuarioId });
      for (let i = 0; i < 5; i++) expect(evaluarFlag(flag, { usuarioId })).toBe(primera);
    }
  });

  test("0 no incluye a nadie y 100 incluye a todos", () => {
    expect(cuantos({ clave: "a", porcentaje: 0 })).toBe(0);
    expect(cuantos({ clave: "a", porcentaje: 100 })).toBe(ids.length);
    expect(cuantos({ clave: "a" })).toBe(0);
  });

  test("el porcentaje reparte aproximadamente esa fracción", () => {
    const n = cuantos({ clave: "nuevo-checkout", porcentaje: 10 });
    expect(n).toBeGreaterThan(5000 * 0.07);
    expect(n).toBeLessThan(5000 * 0.13);
  });

  test("subir el porcentaje no expulsa a quien ya estaba dentro", () => {
    const en = (p) => new Set(ids.filter((usuarioId) => evaluarFlag({ clave: "x", porcentaje: p }, { usuarioId })));
    const a = en(10);
    const b = en(25);
    const c = en(50);
    for (const u of a) expect(b.has(u)).toBe(true);
    for (const u of b) expect(c.has(u)).toBe(true);
    expect(c.size).toBeGreaterThan(b.size);
  });

  test("flags distintos incluyen a usuarios distintos (la clave entra en el hash)", () => {
    const A = ids.filter((usuarioId) => evaluarFlag({ clave: "flag-a", porcentaje: 30 }, { usuarioId }));
    const enB = new Set(ids.filter((usuarioId) => evaluarFlag({ clave: "flag-b", porcentaje: 30 }, { usuarioId })));
    const solape = A.filter((u) => enB.has(u)).length / ids.length;
    // con independencia: 0,3 * 0,3 = 0,09
    expect(solape).toBeGreaterThan(0.05);
    expect(solape).toBeLessThan(0.13);
  });

  test("el límite es exclusivo: el bucket p NO entra con porcentaje p", () => {
    const clave = "limite";
    const usuarioId = ids.find((id) => hash32(clave + ":" + id) % 100 === 10);
    expect(usuarioId).toBeDefined();
    expect(evaluarFlag({ clave, porcentaje: 10 }, { usuarioId })).toBe(false);
    expect(evaluarFlag({ clave, porcentaje: 11 }, { usuarioId })).toBe(true);
  });

  test("el kill switch gana a todo, incluida la lista de permitidos y el 100 %", () => {
    const flag = { clave: "k", apagado: true, porcentaje: 100, permitidos: ["ana"] };
    expect(evaluarFlag(flag, { usuarioId: "ana" })).toBe(false);
    expect(evaluarFlag(flag, { usuarioId: "luis" })).toBe(false);
    expect(evaluarFlag(flag, {})).toBe(false);
  });

  test("los permitidos entran aunque el porcentaje sea 0", () => {
    const flag = { clave: "k", porcentaje: 0, permitidos: ["ana"] };
    expect(evaluarFlag(flag, { usuarioId: "ana" })).toBe(true);
    expect(evaluarFlag(flag, { usuarioId: "luis" })).toBe(false);
  });

  test("sin usuarioId solo vale el 100 %", () => {
    expect(evaluarFlag({ clave: "k", porcentaje: 99 }, {})).toBe(false);
    expect(evaluarFlag({ clave: "k", porcentaje: 100 }, {})).toBe(true);
    expect(evaluarFlag({ clave: "k", porcentaje: 100 })).toBe(true);
  });

  test("un porcentaje inválido falla cerrado", () => {
    for (const porcentaje of [-1, 101, NaN, Infinity, "50", null]) {
      expect(evaluarFlag({ clave: "k", porcentaje }, { usuarioId: "ana" })).toBe(false);
    }
  });
});
`,
  },
  solution: {
    "/flags.js": `export function hash32(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function evaluarFlag(flag, { usuarioId } = {}) {
  const { clave, apagado = false, porcentaje = 0, permitidos = [] } = flag;
  if (apagado) return false;
  if (typeof porcentaje !== "number" || !Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) {
    return false;
  }
  if (usuarioId === undefined || usuarioId === null || usuarioId === "") return porcentaje === 100;
  if (permitidos.includes(usuarioId)) return true;
  if (porcentaje === 100) return true;
  if (porcentaje === 0) return false;
  return hash32(clave + ":" + usuarioId) % 100 < porcentaje;
}
`,
  },
  hints: [
    "Math.random() da un resultado distinto en cada llamada: el mismo usuario entraría y saldría. Necesitas una función del par (clave, usuario).",
    "Si el hash no incluye la clave del flag, los mismos usuarios caen siempre en el primer 10 % de todos los flags.",
    "Comprueba las reglas por orden: kill switch, validación del porcentaje, anónimo, permitidos, 100, 0 y por fin el hash.",
  ],
};

const tipos: ExerciseDef = {
  id: "i18n-tipos-del-diccionario",
  title: "Tipos para un diccionario de traducciones",
  language: "ts",
  concepts: ["eng.i18n"],
  instructions:
    "El diccionario inglés es la referencia. Escribe los tipos (sin usar any) para que: (1) Mensajes sea el tipo del diccionario inglés y `es` esté declarado con ese tipo, de modo que una clave que falte en español sea un error TS2741; añade la clave que falta en `es`; (2) Locale sea la unión de los idiomas de `diccionarios` ('en' | 'es') calculada a partir del objeto, no escrita a mano; (3) hasLocale(valor: string) sea un type guard (`valor is Locale`) que devuelva false para 'constructor' o 'toString' (el operador in aceptaría esos nombres heredados); (4) t(locale, clave) solo acepte idiomas y claves que existan (un error TS2345 si no) y devuelva string.",
  starter: {
    "/i18n.ts": `export const en = {
  "cart.title": "Your cart",
  "cart.empty": "Your cart is empty",
};

// Falta una clave y el tipo no lo detecta
export const es = {
  "cart.title": "Tu carrito",
};

export const diccionarios = { en, es };

export type Mensajes = Record<string, string>;
export type Locale = string;

export function hasLocale(valor: string) {
  return valor in diccionarios;
}

export function t(locale: string, clave: string) {
  return diccionarios[locale][clave];
}
`,
  },
  tests: {
    "/i18n.test.ts": `const uso = (cuerpo: string) => 'import { diccionarios, hasLocale, t, type Locale, type Mensajes } from "./i18n";\\n' + cuerpo;

test("el módulo compila sin errores ni any", async () => {
  const fuente = studentFiles()["/i18n.ts"];
  expect(fuente).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
});

test("es se declara con el tipo Mensajes", () => {
  expect(studentFiles()["/i18n.ts"]).toMatch(/export const es\\s*:\\s*Mensajes/);
});

test("un uso correcto compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": uso('const a: string = t("es", "cart.title");\\nconst l: string = "es";\\nif (hasLocale(l)) { const x: Locale = l; void x; }\\nvoid a; void diccionarios;'),
  });
});

test("Mensajes exige todas las claves (TS2741)", async () => {
  await expectTypeError(
    { ...studentFiles(), "/uso.ts": uso('export const incompleto: Mensajes = { "cart.title": "x" };') },
    2741,
  );
});

test("una clave que no existe es un error (TS2345)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso('t("es", "cart.nope");') }, 2345);
});

test("un idioma que no existe es un error (TS2345)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso('t("fr", "cart.title");') }, 2345);
});

test("un string cualquiera no es un Locale hasta pasar por hasLocale (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso('const l: string = "es";\\nconst x: Locale = l;\\nvoid x;') }, 2322);
});

test("t devuelve string, no any (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso('const n: number = t("es", "cart.title");\\nvoid n;') }, 2322);
});

test("hasLocale en ejecución rechaza nombres heredados", async () => {
  const { hasLocale, t, es } = await import("./i18n");
  expect(hasLocale("es")).toBe(true);
  expect(hasLocale("en")).toBe(true);
  expect(hasLocale("fr")).toBe(false);
  expect(hasLocale("constructor")).toBe(false);
  expect(hasLocale("toString")).toBe(false);
  expect(t("es", "cart.empty")).toBe(es["cart.empty"]);
  expect(typeof es["cart.empty"]).toBe("string");
});
`,
  },
  solution: {
    "/i18n.ts": `export const en = {
  "cart.title": "Your cart",
  "cart.empty": "Your cart is empty",
};

export type Mensajes = typeof en;

export const es: Mensajes = {
  "cart.title": "Tu carrito",
  "cart.empty": "Tu carrito está vacío",
};

export const diccionarios = { en, es };

export type Locale = keyof typeof diccionarios;

export function hasLocale(valor: string): valor is Locale {
  return Object.hasOwn(diccionarios, valor);
}

export function t(locale: Locale, clave: keyof Mensajes): string {
  return diccionarios[locale][clave];
}
`,
  },
  hints: [
    "typeof en te da el tipo del objeto inglés; si es se declara con ese tipo, TypeScript exige todas sus claves.",
    "keyof typeof diccionarios calcula la unión de idiomas a partir del objeto: si mañana añades 'fr', Locale se actualiza solo.",
    "Object.hasOwn(objeto, clave) mira solo las propiedades propias; el operador in recorre también la cadena de prototipos.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [traductor, rutas, flags, tipos];
