import type { ExerciseDef } from "@/content/types";

export const typeOfPreciso: ExerciseDef = {
  id: "tipos-typeof-preciso",
  title: "typeOf(value) sin rarezas",
  concepts: ["js.valores-tipos", "js.coercion"],
  instructions:
    "Implementa typeOf(value), un typeof que corrige sus rarezas. Debe devolver \"null\" para null, \"nan\" para NaN, \"array\" para arrays, \"date\" para fechas válidas e \"invalid-date\" para fechas inválidas (new Date(\"hola\")). En el resto de casos devuelve lo mismo que typeof (\"number\", \"string\", \"bigint\", \"function\", \"object\"…). Los wrappers como new String(\"x\") son objetos: devuelve \"object\".",
  starter: {
    "/typeOf.js": `export function typeOf(value) {
  // Tu código aquí
  return typeof value;
}
`,
  },
  tests: {
    "/typeOf.test.js": `import { typeOf } from "./typeOf";

describe("typeOf", () => {
  test("primitivos normales", () => {
    expect(typeOf(42)).toBe("number");
    expect(typeOf("hola")).toBe("string");
    expect(typeOf(true)).toBe("boolean");
    expect(typeOf(undefined)).toBe("undefined");
    expect(typeOf(BigInt(10))).toBe("bigint");
    expect(typeOf(Symbol("id"))).toBe("symbol");
  });

  test("null no es un objeto", () => {
    expect(typeOf(null)).toBe("null");
  });

  test("NaN se distingue de los demás números", () => {
    expect(typeOf(NaN)).toBe("nan");
    expect(typeOf(Number("abc"))).toBe("nan");
    expect(typeOf(Infinity)).toBe("number");
  });

  test("un string no numérico no es nan", () => {
    expect(typeOf("abc")).toBe("string");
    expect(typeOf(undefined)).toBe("undefined");
    expect(typeOf({})).toBe("object");
  });

  test("arrays y funciones", () => {
    expect(typeOf([])).toBe("array");
    expect(typeOf([1, 2])).toBe("array");
    expect(typeOf(() => {})).toBe("function");
    expect(typeOf(class {})).toBe("function");
  });

  test("fechas válidas e inválidas", () => {
    expect(typeOf(new Date(2026, 0, 1))).toBe("date");
    expect(typeOf(new Date("hola"))).toBe("invalid-date");
  });

  test("objetos y wrappers", () => {
    expect(typeOf({ a: 1 })).toBe("object");
    expect(typeOf(new String("x"))).toBe("object");
    expect(typeOf(new Boolean(false))).toBe("object");
  });
});
`,
  },
  solution: {
    "/typeOf.js": `export function typeOf(value) {
  if (value === null) return "null";
  if (Number.isNaN(value)) return "nan";
  if (Array.isArray(value)) return "array";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "invalid-date" : "date";
  }
  return typeof value;
}
`,
  },
  hints: [
    "Trata primero los casos especiales y deja typeof para el final. Para null basta con value === null.",
    "Para NaN usa Number.isNaN, no isNaN: el isNaN global convierte antes de comprobar e isNaN(\"abc\") o isNaN(undefined) dan true.",
    "Array.isArray distingue arrays; para fechas usa instanceof Date y comprueba si getTime() devuelve NaN.",
  ],
};

export const sumarCantidades: ExerciseDef = {
  id: "coercion-sumar-cantidades",
  title: "Sumar cantidades de un formulario",
  concepts: ["js.coercion", "js.operadores"],
  instructions:
    "Los inputs de un formulario devuelven strings (aunque sean type=\"number\") y a veces llegan vacíos, null o con basura. Implementa toQuantity(raw), que devuelve el número o null si raw no es una cantidad válida, y sumQuantities(raws), que suma solo las cantidades válidas. Reglas de toQuantity: acepta números finitos y strings numéricos (con espacios alrededor); 0 y \"0\" son válidos; devuelve null para strings vacíos o solo con espacios, strings no numéricos (\"12abc\"), NaN, Infinity, null, undefined y cualquier otro tipo (booleanos, arrays…).",
  starter: {
    "/cantidades.js": `export function toQuantity(raw) {
  return raw ? Number(raw) : null;
}

export function sumQuantities(raws) {
  return raws.reduce((total, raw) => total + raw, 0);
}
`,
  },
  tests: {
    "/cantidades.test.js": `import { sumQuantities, toQuantity } from "./cantidades";

describe("toQuantity", () => {
  test("convierte strings numéricos", () => {
    expect(toQuantity("2")).toBe(2);
    expect(toQuantity("2.5")).toBe(2.5);
    expect(toQuantity(" 3 ")).toBe(3);
  });

  test("0 es una cantidad válida", () => {
    expect(toQuantity(0)).toBe(0);
    expect(toQuantity("0")).toBe(0);
  });

  test("vacío no es 0", () => {
    expect(toQuantity("")).toBeNull();
    expect(toQuantity("   ")).toBeNull();
    expect(toQuantity(null)).toBeNull();
    expect(toQuantity(undefined)).toBeNull();
  });

  test("rechaza lo que no es un número finito", () => {
    expect(toQuantity("12abc")).toBeNull();
    expect(toQuantity(NaN)).toBeNull();
    expect(toQuantity(Infinity)).toBeNull();
  });

  test("rechaza tipos que Number() convertiría sin avisar", () => {
    expect(toQuantity(true)).toBeNull();
    expect(toQuantity([5])).toBeNull();
  });
});

describe("sumQuantities", () => {
  test("suma números aunque lleguen como strings", () => {
    expect(sumQuantities(["2", "1"])).toBe(3);
  });

  test("ignora los valores inválidos", () => {
    expect(sumQuantities(["2", 1, "", "x", " 0.5 ", null])).toBe(3.5);
  });

  test("lista vacía suma 0", () => {
    expect(sumQuantities([])).toBe(0);
  });
});
`,
  },
  solution: {
    "/cantidades.js": `export function toQuantity(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function sumQuantities(raws) {
  let total = 0;
  for (const raw of raws) {
    const n = toQuantity(raw);
    if (n !== null) total += n;
  }
  return total;
}
`,
  },
  hints: [
    "El starter tiene dos bugs de coerción: raw ? … descarta el 0 (es falsy) y total + raw concatena en cuanto raw es un string (0 + \"2\" es \"02\").",
    "Filtra por tipo antes de convertir: solo acepta typeof \"number\" o \"string\". Number(\"\"), Number(\"  \"), Number(null), Number(true) y Number([5]) devuelven números, así que no te fíes solo de Number().",
    "Number.isFinite descarta NaN e Infinity sin convertir. En sumQuantities, suma solo lo que toQuantity no devuelva como null (compáralo con !== null, no con un if truthy).",
  ],
};


export const estaVacio: ExerciseDef = {
  id: "coercion-esta-vacio",
  title: "isEmpty: vacío de verdad, no \"falsy\"",
  concepts: ["js.coercion", "js.valores-tipos"],
  instructions:
    "Un formulario y una API devuelven valores de todo tipo y quieres saber si falta información. Implementa isEmpty(value) con estas reglas: null y undefined están vacíos; un string está vacío si no tiene nada o solo espacios; un array está vacío si no tiene elementos; un objeto plano ({} o creado con Object.create(null)) está vacío si no tiene claves propias; un Map o un Set, si su size es 0. Todo lo demás NO está vacío: 0, NaN, false, las funciones y las fechas son valores reales, aunque !value diga lo contrario o Object.keys(new Date()) devuelva [].",
  starter: {
    "/isEmpty.js": `export function isEmpty(value) {
  // Tu código aquí
  return !value;
}
`,
  },
  tests: {
    "/isEmpty.test.js": `import { isEmpty } from "./isEmpty";

describe("isEmpty", () => {
  test("null y undefined", () => {
    expect(isEmpty(null)).toBe(true);
    expect(isEmpty(undefined)).toBe(true);
  });

  test("strings", () => {
    expect(isEmpty("")).toBe(true);
    expect(isEmpty("   ")).toBe(true);
    expect(isEmpty("0")).toBe(false);
    expect(isEmpty(" a ")).toBe(false);
  });

  test("arrays", () => {
    expect(isEmpty([])).toBe(true);
    expect(isEmpty([0])).toBe(false);
    expect(isEmpty([undefined])).toBe(false);
  });

  test("objetos planos, Map y Set", () => {
    expect(isEmpty({})).toBe(true);
    expect(isEmpty(Object.create(null))).toBe(true);
    expect(isEmpty({ a: undefined })).toBe(false);
    expect(isEmpty(new Map())).toBe(true);
    expect(isEmpty(new Map([[1, 2]]))).toBe(false);
    expect(isEmpty(new Set())).toBe(true);
    expect(isEmpty(new Set([0]))).toBe(false);
  });

  test("0, NaN y false son valores reales", () => {
    expect(isEmpty(0)).toBe(false);
    expect(isEmpty(-0)).toBe(false);
    expect(isEmpty(NaN)).toBe(false);
    expect(isEmpty(false)).toBe(false);
    expect(isEmpty(BigInt(0))).toBe(false);
  });

  test("fechas y funciones no están vacías", () => {
    expect(isEmpty(new Date())).toBe(false);
    expect(isEmpty(() => {})).toBe(false);
  });
});
`,
  },
  solution: {
    "/isEmpty.js": `export function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      return Object.keys(value).length === 0;
    }
  }
  return false;
}
`,
  },
  hints: [
    "!value solo sirve para null, undefined y \"\": 0, NaN y false también son falsy y aquí NO están vacíos. Decide por tipo, no por truthiness.",
    "Ve de lo concreto a lo general: null/undefined, string (con trim), Array.isArray, Map/Set (size) y, al final, objetos planos.",
    "Object.keys(new Date()) es []: para no confundir una fecha con {} comprueba que el prototipo sea Object.prototype o null con Object.getPrototypeOf.",
  ],
};

export const indiceCircular: ExerciseDef = {
  id: "operadores-indice-circular",
  title: "Índices circulares y rangos",
  concepts: ["js.operadores", "js.coercion"],
  instructions:
    "Un carrusel de imágenes necesita aritmética con índices. Implementa mod(n, m): el módulo matemático, siempre en el rango [0, m) aunque n sea negativo (JavaScript solo tiene %, que es el resto). nextIndex(current, step, length): el índice al que se llega moviéndose step posiciones (puede ser negativo) con vuelta circular; si length es 0 devuelve -1. clamp(n, min, max): limita n al rango [min, max]; si n es NaN devuelve min.",
  starter: {
    "/indices.js": `export function mod(n, m) {
  return n % m;
}

export function nextIndex(current, step, length) {
  return current + step;
}

export function clamp(n, min, max) {
  return Math.min(n, max);
}
`,
  },
  tests: {
    "/indices.test.js": `import { clamp, mod, nextIndex } from "./indices";

describe("mod", () => {
  test("positivos", () => {
    expect(mod(7, 3)).toBe(1);
    expect(mod(6, 3)).toBe(0);
  });

  test("negativos: siempre dentro de [0, m)", () => {
    expect(mod(-1, 5)).toBe(4);
    expect(mod(-7, 3)).toBe(2);
    expect(mod(-5, 5)).toBe(0);
  });
});

describe("nextIndex", () => {
  test("avanza y retrocede con vuelta", () => {
    expect(nextIndex(0, 1, 4)).toBe(1);
    expect(nextIndex(3, 1, 4)).toBe(0);
    expect(nextIndex(0, -1, 4)).toBe(3);
    expect(nextIndex(1, -6, 4)).toBe(3);
  });

  test("sin elementos devuelve -1", () => {
    expect(nextIndex(0, 1, 0)).toBe(-1);
  });
});

describe("clamp", () => {
  test("limita por los dos lados", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });

  test("NaN cae al mínimo", () => {
    expect(clamp(NaN, 1, 10)).toBe(1);
  });
});
`,
  },
  solution: {
    "/indices.js": `export function mod(n, m) {
  return ((n % m) + m) % m;
}

export function nextIndex(current, step, length) {
  if (length === 0) return -1;
  return mod(current + step, length);
}

export function clamp(n, min, max) {
  if (Number.isNaN(n)) return min;
  return Math.min(Math.max(n, min), max);
}
`,
  },
  hints: [
    "-7 % 3 es -1: % conserva el signo del dividendo. Sumar m y volver a aplicar % lo mueve al rango correcto: ((n % m) + m) % m.",
    "nextIndex es mod aplicado a current + step, salvo el caso length === 0 (módulo 0 daría NaN).",
    "Math.max(NaN, x) y Math.min(NaN, x) devuelven NaN: comprueba Number.isNaN antes.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [typeOfPreciso, sumarCantidades, estaVacio, indiceCircular];

