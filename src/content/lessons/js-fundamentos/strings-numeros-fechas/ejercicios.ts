import type { ExerciseDef } from "@/content/types";

const carrito: ExerciseDef = {
  id: "numeros-carrito-centimos",
  title: "Total del carrito en céntimos",
  concepts: ["js.numeros", "js.fechas-intl"],
  instructions:
    "Implementa dos funciones. sumPrices(items) recibe un array de { price, qty } con precios decimales (19.99) y devuelve el total en céntimos como número entero, sin errores de coma flotante. formatPrice(cents, currency, locale) recibe céntimos y devuelve el importe formateado con Intl.NumberFormat en esa moneda y ese locale (por ejemplo 5997, \"USD\", \"en-US\" → \"$59.97\").",
  starter: {
    "/carrito.js": `export function sumPrices(items) {
  // Tu código aquí
}

export function formatPrice(cents, currency, locale) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/carrito.test.js": `import { sumPrices, formatPrice } from "./carrito";

// Intl puede usar espacios especiales (U+00A0, U+202F): los normalizamos.
const plain = (s) => s.replace(/\\s/g, " ");

describe("sumPrices", () => {
  test("0.1 + 0.2 son 30 céntimos exactos", () => {
    expect(sumPrices([{ price: 0.1, qty: 1 }, { price: 0.2, qty: 1 }])).toBe(30);
  });

  test("multiplica por la cantidad", () => {
    expect(sumPrices([{ price: 19.99, qty: 3 }])).toBe(5997);
  });

  test("siempre devuelve un entero", () => {
    const total = sumPrices([
      { price: 1.15, qty: 1 },
      { price: 4.35, qty: 7 },
      { price: 0.07, qty: 3 },
    ]);
    expect(total).toBe(3181);
    expect(Number.isInteger(total)).toBe(true);
  });

  test("un carrito vacío vale 0", () => {
    expect(sumPrices([])).toBe(0);
  });
});

describe("formatPrice", () => {
  test("dólares en en-US", () => {
    expect(formatPrice(5997, "USD", "en-US")).toBe("$59.97");
    expect(formatPrice(123450, "USD", "en-US")).toBe("$1,234.50");
  });

  test("euros en es-ES", () => {
    expect(plain(formatPrice(1999, "EUR", "es-ES"))).toBe("19,99 €");
  });

  test("siempre muestra dos decimales", () => {
    expect(formatPrice(500, "USD", "en-US")).toBe("$5.00");
  });
});
`,
  },
  solution: {
    "/carrito.js": `const toCents = (amount) => Math.round(amount * 100);

export function sumPrices(items) {
  return items.reduce((total, item) => total + toCents(item.price) * item.qty, 0);
}

export function formatPrice(cents, currency, locale) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}
`,
  },
  hints: [
    "Convierte cada precio a céntimos en cuanto entra (Math.round(price * 100)) y a partir de ahí suma solo enteros.",
    "No uses toFixed para redondear: devuelve un string y, además, 1.005.toFixed(2) da \"1.00\".",
    "Para formatear: new Intl.NumberFormat(locale, { style: \"currency\", currency }).format(cents / 100). Divide por 100 solo al final, para mostrar.",
  ],
};

const blog: ExerciseDef = {
  id: "strings-slug-fechas-utc",
  title: "Slugs y fechas de un blog",
  concepts: ["js.strings", "js.fechas-intl"],
  instructions:
    "Implementa tres utilidades para un blog. slugify(title): minúsculas, sin acentos (la ñ pasa a n), cualquier grupo de caracteres que no sea letra o número se convierte en un único guion, y sin guiones al principio ni al final. daysBetween(a, b): recibe dos fechas \"YYYY-MM-DD\" y devuelve cuántos días hay de a a b (negativo si b es anterior). addDays(iso, n): devuelve la fecha \"YYYY-MM-DD\" que cae n días después (o antes, si n es negativo). Trabaja siempre en UTC: el resultado no puede depender de la zona horaria de la máquina.",
  starter: {
    "/blog.js": `export function slugify(title) {
  // Tu código aquí
}

export function daysBetween(a, b) {
  // Tu código aquí
}

export function addDays(iso, n) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/blog.test.js": `import { slugify, daysBetween, addDays } from "./blog";

describe("slugify", () => {
  test("minúsculas y guiones", () => {
    expect(slugify("Hola Mundo")).toBe("hola-mundo");
  });

  test("quita acentos y la tilde de la ñ", () => {
    expect(slugify("Año nuevo, canción vieja")).toBe("ano-nuevo-cancion-vieja");
  });

  test("colapsa símbolos y recorta los extremos", () => {
    expect(slugify("  ¡¿Qué es React 19?!  ")).toBe("que-es-react-19");
  });
});

describe("daysBetween", () => {
  test("días dentro del mismo mes", () => {
    expect(daysBetween("2026-10-01", "2026-10-14")).toBe(13);
  });

  test("entero aunque haya un cambio de horario por medio", () => {
    expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31);
    expect(daysBetween("2026-10-20", "2026-11-05")).toBe(16);
  });

  test("años bisiestos y orden inverso", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetween("2027-01-01", "2026-12-25")).toBe(-7);
  });
});

describe("addDays", () => {
  test("cruza meses y años", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  test("acepta días negativos", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  test("sumar 0 días devuelve la misma fecha", () => {
    expect(addDays("2026-10-14", 0)).toBe("2026-10-14");
  });
});
`,
  },
  solution: {
    "/blog.js": `export function slugify(title) {
  return title
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DAY_MS = 24 * 60 * 60 * 1000;

// "2026-10-14" (solo fecha) se interpreta como medianoche UTC.
const toUtcMs = (iso) => new Date(iso).getTime();

export function daysBetween(a, b) {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

export function addDays(iso, n) {
  const date = new Date(toUtcMs(iso));
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
`,
  },
  hints: [
    "normalize(\"NFD\") separa cada letra acentuada en la letra base más una marca combinable (rango U+0300 a U+036F); elimina esas marcas con replace.",
    "new Date(\"2026-10-14\") ya es medianoche UTC. Lo que rompe en otras zonas es usar getDate()/setDate() (hora local) o construir la fecha con new Date(2026, 9, 14): usa los métodos getUTC*/setUTC* y toISOString().",
    "setUTCDate acepta valores fuera de rango (0, 32, -1…) y desborda al mes anterior o siguiente: deja que Date haga el cálculo del calendario.",
  ],
};


export const truncarEmojis: ExerciseDef = {
  id: "strings-truncar-emojis",
  title: "Contar y cortar texto sin romper emojis",
  concepts: ["js.strings"],
  instructions:
    "length y slice trabajan con unidades UTF-16, y un emoji ocupa dos. Implementa tres utilidades que cuenten lo que ve el usuario (code points, no unidades UTF-16). charCount(text): el número de code points. truncate(text, max): si text tiene max code points o menos, lo devuelve igual; si tiene más, devuelve sus primeros max - 1 code points seguidos de \"…\" (el resultado ocupa exactamente max code points); si max es menor que 1 devuelve \"\". initials(name): las iniciales en mayúsculas de las dos primeras palabras (ignora espacios repetidos y respeta las tildes y la ñ); \"\" si no hay palabras.",
  starter: {
    "/texto.js": `export function charCount(text) {
  return text.length;
}

export function truncate(text, max) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

export function initials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("");
}
`,
  },
  tests: {
    "/texto.test.js": `import { charCount, initials, truncate } from "./texto";

describe("charCount", () => {
  test("texto normal", () => {
    expect(charCount("hola")).toBe(4);
    expect(charCount("")).toBe(0);
  });

  test("los emojis cuentan como uno", () => {
    expect(charCount("👍")).toBe(1);
    expect(charCount("a👍b")).toBe(3);
    expect(charCount("🎉🎉🎉")).toBe(3);
  });
});

describe("truncate", () => {
  test("texto corto queda igual", () => {
    expect(truncate("hola", 10)).toBe("hola");
    expect(truncate("hola", 4)).toBe("hola");
  });

  test("texto largo se corta con …", () => {
    expect(truncate("hola mundo", 6)).toBe("hola …");
    expect(Array.from(truncate("hola mundo", 6))).toHaveLength(6);
  });

  test("no parte emojis por la mitad", () => {
    expect(truncate("👍👍👍👍", 3)).toBe("👍👍…");
    expect(truncate("ab👍cd", 4)).toBe("ab👍…");
  });

  test("casos límite", () => {
    expect(truncate("hola", 0)).toBe("");
    expect(truncate("hola", 1)).toBe("…");
  });
});

describe("initials", () => {
  test("dos palabras", () => {
    expect(initials("ana ruiz")).toBe("AR");
  });

  test("solo las dos primeras", () => {
    expect(initials("Juan Carlos Pérez")).toBe("JC");
  });

  test("tildes y ñ", () => {
    expect(initials("álvaro núñez")).toBe("ÁN");
    expect(initials("ñandú")).toBe("Ñ");
  });

  test("espacios repetidos o vacío", () => {
    expect(initials("  ana    ruiz ")).toBe("AR");
    expect(initials("   ")).toBe("");
    expect(initials("")).toBe("");
  });
});
`,
  },
  solution: {
    "/texto.js": `export function charCount(text) {
  return [...text].length;
}

export function truncate(text, max) {
  const chars = [...text];
  if (chars.length <= max) return text;
  if (max < 1) return "";
  return chars.slice(0, max - 1).join("") + "…";
}

export function initials(name) {
  return name
    .split(/\\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");
}
`,
  },
  hints: [
    "[...text] itera por code points (el spread usa el iterador del string), así que su length es lo que ve el usuario. text.length cuenta unidades UTF-16.",
    "Para truncar, trabaja sobre el array de code points: slice(0, max - 1) y vuelve a unir con join(\"\"). Comprueba antes el caso max < 1.",
    "split(\" \") deja strings vacíos si hay espacios repetidos: usa split(/\\s+/) y filter(Boolean). toUpperCase respeta las tildes y la ñ.",
  ],
};

export const parsearYRepartir: ExerciseDef = {
  id: "numeros-parsear-y-repartir",
  title: "Parsear precios y repartir dinero sin perder un céntimo",
  concepts: ["js.numeros"],
  instructions:
    "Implementa dos funciones con dinero en céntimos enteros. parsePriceToCents(text) convierte un precio escrito a mano en céntimos o devuelve null si no es válido. Formatos aceptados (con espacios alrededor y un \"€\" opcional al final): \"19\", \"19,5\", \"19,99\", \"1.234,56\" (coma decimal y puntos de miles) y \"19.99\" (punto decimal, sin coma). Con coma, los puntos solo pueden ser separadores de miles (grupos de 3 dígitos); sin coma, el punto es decimal y como máximo con 2 decimales. No se admiten más de 2 decimales, signos, letras, ni cadenas vacías. No uses parseFloat ni multipliques por 100: construye los céntimos desde los dígitos. splitBill(totalCents, people) reparte totalCents entre people personas devolviendo un array de people enteros cuya suma sea exactamente totalCents; si no se puede repartir por igual, los primeros reciben 1 céntimo más. Lanza RangeError si people no es un entero positivo.",
  starter: {
    "/dinero.js": `export function parsePriceToCents(text) {
  const n = parseFloat(text);
  return Number.isNaN(n) ? null : Math.round(n * 100);
}

export function splitBill(totalCents, people) {
  return Array(people).fill(totalCents / people);
}
`,
  },
  tests: {
    "/dinero.test.js": `import { parsePriceToCents, splitBill } from "./dinero";

describe("parsePriceToCents", () => {
  test("formatos válidos", () => {
    expect(parsePriceToCents("19")).toBe(1900);
    expect(parsePriceToCents("19,5")).toBe(1950);
    expect(parsePriceToCents("19,99")).toBe(1999);
    expect(parsePriceToCents("1.234,56")).toBe(123456);
    expect(parsePriceToCents("19.99")).toBe(1999);
    expect(parsePriceToCents("0,05")).toBe(5);
  });

  test("espacios y símbolo de euro", () => {
    expect(parsePriceToCents(" 19,99 € ")).toBe(1999);
    expect(parsePriceToCents("1.000,00€")).toBe(100000);
  });

  test("sin errores de coma flotante", () => {
    expect(parsePriceToCents("1.005")).toBeNull();
    expect(parsePriceToCents("4,35")).toBe(435);
    expect(parsePriceToCents("0,29")).toBe(29);
    expect(parsePriceToCents("8.20")).toBe(820);
  });

  test("inválidos", () => {
    expect(parsePriceToCents("")).toBeNull();
    expect(parsePriceToCents("  ")).toBeNull();
    expect(parsePriceToCents("abc")).toBeNull();
    expect(parsePriceToCents("12abc")).toBeNull();
    expect(parsePriceToCents("-5")).toBeNull();
    expect(parsePriceToCents("19,999")).toBeNull();
    expect(parsePriceToCents("1,2,3")).toBeNull();
    expect(parsePriceToCents("12.34.56")).toBeNull();
    expect(parsePriceToCents("1.23,45")).toBeNull();
  });
});

describe("splitBill", () => {
  test("reparto exacto", () => {
    expect(splitBill(900, 3)).toEqual([300, 300, 300]);
  });

  test("el resto se reparte de uno en uno a los primeros", () => {
    expect(splitBill(1000, 3)).toEqual([334, 333, 333]);
    expect(splitBill(1001, 3)).toEqual([334, 334, 333]);
    expect(splitBill(2, 5)).toEqual([1, 1, 0, 0, 0]);
  });

  test("la suma siempre coincide", () => {
    for (const [total, people] of [[9999, 7], [1, 3], [100000, 13]]) {
      const shares = splitBill(total, people);
      expect(shares).toHaveLength(people);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      expect(shares.every(Number.isInteger)).toBe(true);
    }
  });

  test("personas inválidas", () => {
    expect(() => splitBill(100, 0)).toThrow(RangeError);
    expect(() => splitBill(100, -2)).toThrow(RangeError);
    expect(() => splitBill(100, 2.5)).toThrow(RangeError);
  });
});
`,
  },
  solution: {
    "/dinero.js": `export function parsePriceToCents(text) {
  const clean = text.trim().replace(/\\s*€$/, "").trim();
  let intPart;
  let decimals = "";

  if (clean.includes(",")) {
    const match = /^(\\d{1,3}(?:\\.\\d{3})+|\\d+),(\\d{1,2})$/.exec(clean);
    if (!match) return null;
    intPart = match[1].replaceAll(".", "");
    decimals = match[2];
  } else {
    const match = /^(\\d+)(?:\\.(\\d{1,2}))?$/.exec(clean);
    if (!match) return null;
    intPart = match[1];
    decimals = match[2] ?? "";
  }
  return Number(intPart) * 100 + Number(decimals.padEnd(2, "0"));
}

export function splitBill(totalCents, people) {
  if (!Number.isInteger(people) || people < 1) {
    throw new RangeError("people debe ser un entero positivo");
  }
  const base = Math.floor(totalCents / people);
  const remainder = totalCents % people;
  return Array.from({ length: people }, (_, i) => base + (i < remainder ? 1 : 0));
}
`,
  },
  hints: [
    "parseFloat(\"12abc\") da 12 y Math.round(4.35 * 100) puede dar 434: no uses floats. Valida el formato con una expresión regular y construye los céntimos como entero * 100 + decimales.",
    "Dos formatos: con coma (^(\\d{1,3}(?:\\.\\d{3})+|\\d+),(\\d{1,2})$) y sin coma (^(\\d+)(?:\\.(\\d{1,2}))?$). Para \"19,5\" los decimales son \"5\": padEnd(2, \"0\") los convierte en \"50\".",
    "splitBill: Math.floor(total / people) es lo que recibe cada uno y total % people son los céntimos sobrantes; los primeros `remainder` reciben uno más.",
  ],
};

export const tiempoRelativo: ExerciseDef = {
  id: "fechas-tiempo-relativo",
  title: "Fechas para personas: relativas y de calendario",
  concepts: ["js.fechas-intl"],
  instructions:
    "Implementa con Intl dos formateadores. timeAgo(date, now, locale = \"es\"): texto relativo entre date y now (Dates). Calcula la diferencia en segundos con Math.trunc y elige la unidad MÁS GRANDE cuya duración quepa en ella: año (365 días), mes (30 días), día, hora, minuto o segundo; el valor es la diferencia truncada en esa unidad (negativa si date es anterior a now). Formatea con Intl.RelativeTimeFormat y { numeric: \"auto\" } (\"hace 5 minutos\", \"ayer\", \"dentro de 2 horas\", \"ahora\"). formatCalendarDay(iso, locale = \"es-MX\") recibe una fecha de calendario \"YYYY-MM-DD\" y devuelve el día completo en formato largo (dateStyle \"long\") de ese locale, sin que el resultado cambie con la zona horaria de la máquina (por ejemplo \"14 de octubre de 2026\").",
  starter: {
    "/fechas.js": `export function timeAgo(date, now, locale = "es") {
  return date.toLocaleString(locale);
}

export function formatCalendarDay(iso, locale = "es-MX") {
  return new Date(iso).toLocaleDateString(locale);
}
`,
  },
  tests: {
    "/fechas.test.js": `import { formatCalendarDay, timeAgo } from "./fechas";

const now = new Date("2026-10-14T12:00:00Z");
const ago = (seconds) => new Date(now.getTime() - seconds * 1000);
const norm = (text) => text.replace(/\\s/g, " ");

describe("timeAgo", () => {
  test("segundos y ahora", () => {
    expect(norm(timeAgo(ago(30), now))).toBe("hace 30 segundos");
    expect(norm(timeAgo(now, now))).toBe("ahora");
  });

  test("minutos y horas", () => {
    expect(norm(timeAgo(ago(5 * 60), now))).toBe("hace 5 minutos");
    expect(norm(timeAgo(ago(59 * 60), now))).toBe("hace 59 minutos");
    expect(norm(timeAgo(ago(3 * 3600), now))).toBe("hace 3 horas");
  });

  test("trunca en vez de redondear", () => {
    expect(norm(timeAgo(ago(90 * 60), now))).toBe("hace 1 hora");
    expect(norm(timeAgo(ago(47 * 3600), now))).toBe("ayer");
  });

  test("días, meses y años", () => {
    expect(norm(timeAgo(ago(86400), now))).toBe("ayer");
    expect(norm(timeAgo(ago(3 * 86400), now))).toBe("hace 3 días");
    expect(norm(timeAgo(ago(65 * 86400), now))).toBe("hace 2 meses");
    expect(norm(timeAgo(ago(400 * 86400), now))).toBe("el año pasado");
  });

  test("futuro", () => {
    expect(norm(timeAgo(ago(-2 * 3600), now))).toBe("dentro de 2 horas");
    expect(norm(timeAgo(ago(-86400), now))).toBe("mañana");
  });

  test("otro idioma", () => {
    expect(norm(timeAgo(ago(3 * 3600), now, "en"))).toBe("3 hours ago");
  });
});

describe("formatCalendarDay", () => {
  test("formato largo del locale", () => {
    expect(norm(formatCalendarDay("2026-10-14"))).toBe("14 de octubre de 2026");
    expect(norm(formatCalendarDay("2026-01-01", "es-ES"))).toBe("1 de enero de 2026");
    expect(norm(formatCalendarDay("2026-10-14", "en-US"))).toBe("October 14, 2026");
  });

  test("medianoche UTC no se convierte en el día anterior", () => {
    expect(norm(formatCalendarDay("2026-03-01"))).toBe("1 de marzo de 2026");
    expect(norm(formatCalendarDay("2026-12-31"))).toBe("31 de diciembre de 2026");
  });
});
`,
  },
  solution: {
    "/fechas.js": `const UNITS = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export function timeAgo(date, now, locale = "es") {
  const diff = Math.trunc((date.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, seconds] of UNITS) {
    if (Math.abs(diff) >= seconds) {
      return rtf.format(Math.trunc(diff / seconds), unit);
    }
  }
  return rtf.format(diff, "second");
}

export function formatCalendarDay(iso, locale = "es-MX") {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(iso),
  );
}
`,
  },
  hints: [
    "RelativeTimeFormat no calcula diferencias: se las das tú. diff = Math.trunc((date - now) / 1000) es negativa para el pasado y positiva para el futuro; recorre las unidades de mayor a menor y usa la primera en la que Math.abs(diff) >= segundos.",
    "Con numeric: \"auto\", format(-1, \"day\") da \"ayer\" y format(0, \"second\") da \"ahora\". Algunos locales usan espacios especiales: por eso los tests normalizan con replace(/\\s/g, \" \").",
    "\"2026-10-14\" es medianoche UTC. Para que el día no cambie, formatea en UTC con { timeZone: \"UTC\" } en el DateTimeFormat.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [carrito, blog, truncarEmojis, parsearYRepartir, tiempoRelativo];

