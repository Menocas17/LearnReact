import type { ExerciseDef } from "@/content/types";

const carrito: ExerciseDef = {
  id: "json-carrito-persistente",
  title: "Guardar y recuperar el carrito",
  concepts: ["js.json", "js.objetos"],
  instructions:
    "Implementa saveCart(storage, cart) y loadCart(storage). storage es un objeto con getItem(key) y setItem(key, value) que, como localStorage, solo guarda strings y devuelve null si la clave no existe. Usa la clave \"cart\". loadCart debe devolver las fechas como Date (cualquier propiedad cuyo nombre termine en \"At\" y cuyo valor sea un string) y, si no hay nada guardado o los datos están corruptos, devolver { items: [], updatedAt: null }.",
  starter: {
    "/cart.js": `export function saveCart(storage, cart) {
  storage.setItem("cart", cart);
}

export function loadCart(storage) {
  return JSON.parse(storage.getItem("cart"));
}
`,
  },
  tests: {
    "/cart.test.js": `import { saveCart, loadCart } from "./cart";

function createStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (Object.hasOwn(data, key) ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}

const sample = () => ({
  items: [{ id: "p1", qty: 2, addedAt: new Date("2026-01-02T10:00:00.000Z") }],
  updatedAt: new Date("2026-01-03T12:30:00.000Z"),
});

describe("saveCart / loadCart", () => {
  test("guarda JSON válido, no [object Object]", () => {
    const storage = createStorage();
    saveCart(storage, sample());
    const raw = storage.getItem("cart");
    expect(raw).not.toBe("[object Object]");
    expect(JSON.parse(raw).items[0].id).toBe("p1");
  });

  test("recupera los datos", () => {
    const storage = createStorage();
    saveCart(storage, sample());
    const cart = loadCart(storage);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].qty).toBe(2);
  });

  test("revive las fechas, también las anidadas", () => {
    const storage = createStorage();
    saveCart(storage, sample());
    const cart = loadCart(storage);
    expect(cart.updatedAt instanceof Date).toBe(true);
    expect(cart.updatedAt.getTime()).toBe(Date.parse("2026-01-03T12:30:00.000Z"));
    expect(cart.items[0].addedAt instanceof Date).toBe(true);
  });

  test("no convierte en Date lo que no es un string", () => {
    const storage = createStorage();
    saveCart(storage, { items: [], updatedAt: null });
    expect(loadCart(storage)).toEqual({ items: [], updatedAt: null });
  });

  test("sin datos guardados devuelve el carrito vacío", () => {
    expect(loadCart(createStorage())).toEqual({ items: [], updatedAt: null });
  });

  test("con datos corruptos devuelve el carrito vacío", () => {
    const storage = createStorage({ cart: "[object Object]" });
    expect(loadCart(storage)).toEqual({ items: [], updatedAt: null });
  });

  test("devuelve un carrito vacío nuevo en cada llamada", () => {
    const a = loadCart(createStorage());
    const b = loadCart(createStorage());
    a.items.push("x");
    expect(b.items).toEqual([]);
  });
});
`,
  },
  solution: {
    "/cart.js": `const KEY = "cart";

function emptyCart() {
  return { items: [], updatedAt: null };
}

function reviveDates(key, value) {
  if (key.endsWith("At") && typeof value === "string") return new Date(value);
  return value;
}

export function saveCart(storage, cart) {
  storage.setItem(KEY, JSON.stringify(cart));
}

export function loadCart(storage) {
  const raw = storage.getItem(KEY);
  if (raw === null) return emptyCart();
  try {
    return JSON.parse(raw, reviveDates);
  } catch (error) {
    if (error instanceof SyntaxError) return emptyCart();
    throw error;
  }
}
`,
  },
  hints: [
    "setItem convierte lo que le pases en string con String(value): un objeto se convierte en \"[object Object]\". Serialízalo tú antes con JSON.stringify.",
    "JSON.parse acepta un segundo argumento (reviver) que se llama con cada par clave/valor, también en los niveles anidados. Lo que devuelvas sustituye al valor.",
    "JSON.parse lanza SyntaxError con datos inválidos: envuélvelo en try/catch. Ojo: getItem devuelve null si la clave no existe, y JSON.parse(null) devuelve null sin lanzar.",
  ],
};

const sinMutar: ExerciseDef = {
  id: "arrays-sin-mutar",
  title: "Utilidades de array que no mutan",
  concepts: ["js.arrays"],
  instructions:
    "Este código funciona, pero muta el array que recibe (si fuera el estado de React, el componente no se volvería a renderizar). Reescribe removeAt(list, index), moveItem(list, from, to) y replaceAt(list, index, value) para que devuelvan siempre un array nuevo sin tocar el original. removeAt y replaceAt aceptan índices negativos (contando desde el final, como at). removeAt con un índice fuera de rango devuelve una copia sin cambios; replaceAt con un índice fuera de rango lanza RangeError.",
  starter: {
    "/list.js": `export function removeAt(list, index) {
  list.splice(index, 1);
  return list;
}

export function moveItem(list, from, to) {
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return list;
}

export function replaceAt(list, index, value) {
  list[index] = value;
  return list;
}
`,
  },
  tests: {
    "/list.test.js": `import { removeAt, moveItem, replaceAt } from "./list";

const frozen = (...items) => Object.freeze(items);

describe("removeAt", () => {
  test("elimina sin mutar", () => {
    const list = frozen("a", "b", "c");
    const result = removeAt(list, 1);
    expect(result).toEqual(["a", "c"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  test("acepta índices negativos", () => {
    expect(removeAt(frozen("a", "b", "c"), -1)).toEqual(["a", "b"]);
  });

  test("fuera de rango devuelve una copia sin cambios", () => {
    const list = frozen("a", "b");
    const result = removeAt(list, 5);
    expect(result).toEqual(["a", "b"]);
    expect(result).not.toBe(list);
    expect(removeAt(list, -3)).toEqual(["a", "b"]);
  });
});

describe("moveItem", () => {
  test("mueve hacia delante y hacia atrás", () => {
    const list = frozen("a", "b", "c", "d");
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });

  test("devuelve un array nuevo aunque no cambie nada", () => {
    const list = frozen("a", "b");
    const result = moveItem(list, 1, 1);
    expect(result).toEqual(["a", "b"]);
    expect(result).not.toBe(list);
  });
});

describe("replaceAt", () => {
  test("reemplaza sin mutar, también con índices negativos", () => {
    const list = frozen(1, 2, 3);
    expect(replaceAt(list, 0, 10)).toEqual([10, 2, 3]);
    expect(replaceAt(list, -1, 30)).toEqual([1, 2, 30]);
    expect(list).toEqual([1, 2, 3]);
  });

  test("fuera de rango lanza RangeError", () => {
    expect(() => replaceAt(frozen(1, 2), 2, 0)).toThrow(RangeError);
  });
});
`,
  },
  solution: {
    "/list.js": `export function removeAt(list, index) {
  if (index >= list.length || index < -list.length) return list.slice();
  return list.toSpliced(index, 1);
}

export function moveItem(list, from, to) {
  const item = list[from];
  return list.toSpliced(from, 1).toSpliced(to, 0, item);
}

export function replaceAt(list, index, value) {
  return list.with(index, value);
}
`,
  },
  hints: [
    "Cada método que muta tiene una versión que devuelve una copia: splice → toSpliced, arr[i] = x → with(i, x), sort → toSorted.",
    "with ya lanza RangeError con índices fuera de rango y acepta negativos. toSpliced, en cambio, ajusta el índice al rango: toSpliced(-10, 1) eliminaría el primero. Comprueba el rango antes.",
    "Para moveItem, guarda el elemento, quítalo con toSpliced y vuelve a insertarlo con otro toSpliced (deleteCount 0).",
  ],
};


export const pickOmitGet: ExerciseDef = {
  id: "objetos-pick-omit-get",
  title: "Acceso dinámico: pick, omit, getPath y countBy",
  concepts: ["js.objetos"],
  instructions:
    "Cuatro utilidades de uso diario con claves dinámicas. pick(obj, keys): objeto nuevo solo con las claves de keys que existan como propiedades propias de obj (aunque su valor sea undefined o null). omit(obj, keys): objeto nuevo con todas las propiedades propias de obj menos las de keys; no muta obj. getPath(obj, path, fallback): lee una ruta como \"user.address.city\" o \"items.0.name\" (segmentos separados por \".\"); si algún nivel no existe o es null/undefined, o el valor final es undefined, devuelve fallback; cualquier otro valor (0, \"\", false, null) se devuelve tal cual. countBy(list, getKey): devuelve un Map clave → número de elementos; debe funcionar aunque una clave se llame \"constructor\" o \"__proto__\".",
  starter: {
    "/utils.js": `export function pick(obj, keys) {
  const result = {};
  for (const key of keys) {
    result.key = obj.key;
  }
  return result;
}

export function omit(obj, keys) {
  const result = obj;
  for (const key of keys) delete result[key];
  return result;
}

export function getPath(obj, path, fallback) {
  return obj[path] || fallback;
}

export function countBy(list, getKey) {
  const counts = {};
  for (const item of list) {
    const key = getKey(item);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}
`,
  },
  tests: {
    "/utils.test.js": `import { countBy, getPath, omit, pick } from "./utils";

describe("pick", () => {
  test("elige las claves pedidas", () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c"])).toEqual({ a: 1, c: 3 });
  });

  test("ignora las que no existen y conserva undefined/null", () => {
    expect(pick({ a: 1 }, ["a", "z"])).toEqual({ a: 1 });
    expect(Object.keys(pick({ a: undefined }, ["a"]))).toEqual(["a"]);
    expect(pick({ a: null }, ["a"])).toEqual({ a: null });
  });

  test("no toma propiedades heredadas", () => {
    expect(pick({}, ["toString"])).toEqual({});
  });
});

describe("omit", () => {
  test("quita claves sin mutar", () => {
    const user = { id: 1, name: "Ana", password: "x" };
    const safe = omit(user, ["password"]);
    expect(safe).toEqual({ id: 1, name: "Ana" });
    expect(user.password).toBe("x");
    expect(safe).not.toBe(user);
  });

  test("claves inexistentes no hacen nada", () => {
    expect(omit({ a: 1 }, ["z"])).toEqual({ a: 1 });
  });
});

describe("getPath", () => {
  const data = {
    user: { name: "Ana", age: 0, nick: "", active: false, address: { city: "Lima" }, tag: null },
    items: [{ name: "uno" }, { name: "dos" }],
  };

  test("rutas existentes", () => {
    expect(getPath(data, "user.address.city", "?")).toBe("Lima");
    expect(getPath(data, "items.1.name", "?")).toBe("dos");
  });

  test("niveles que faltan", () => {
    expect(getPath(data, "user.phone.number", "sin dato")).toBe("sin dato");
    expect(getPath(data, "items.5.name", "sin dato")).toBe("sin dato");
    expect(getPath(null, "a.b", "x")).toBe("x");
    expect(getPath(data, "user.tag.deep", "x")).toBe("x");
  });

  test("0, \\"\\", false y null son valores reales", () => {
    expect(getPath(data, "user.age", 99)).toBe(0);
    expect(getPath(data, "user.nick", "x")).toBe("");
    expect(getPath(data, "user.active", true)).toBe(false);
    expect(getPath(data, "user.tag", "x")).toBeNull();
  });
});

describe("countBy", () => {
  test("cuenta por clave", () => {
    const counts = countBy(["a", "bb", "cc", "d"], (s) => s.length);
    expect(counts).toBeInstanceOf(Map);
    expect(counts.get(1)).toBe(2);
    expect(counts.get(2)).toBe(2);
    expect(counts.size).toBe(2);
  });

  test("claves peligrosas", () => {
    const counts = countBy(["constructor", "__proto__", "constructor", "toString"], (s) => s);
    expect(counts.get("constructor")).toBe(2);
    expect(counts.get("__proto__")).toBe(1);
    expect(counts.get("toString")).toBe(1);
  });

  test("lista vacía", () => {
    expect(countBy([], (x) => x).size).toBe(0);
  });
});
`,
  },
  solution: {
    "/utils.js": `export function pick(obj, keys) {
  const result = {};
  for (const key of keys) {
    if (Object.hasOwn(obj, key)) result[key] = obj[key];
  }
  return result;
}

export function omit(obj, keys) {
  const result = { ...obj };
  for (const key of keys) delete result[key];
  return result;
}

export function getPath(obj, path, fallback) {
  let current = obj;
  for (const segment of path.split(".")) {
    if (current === null || current === undefined) return fallback;
    current = current[segment];
  }
  return current === undefined ? fallback : current;
}

export function countBy(list, getKey) {
  const counts = new Map();
  for (const item of list) {
    const key = getKey(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
`,
  },
  hints: [
    "En el starter, result.key y obj.key buscan una propiedad llamada literalmente \"key\". Con la clave en una variable necesitas corchetes: result[key] = obj[key].",
    "omit no debe mutar: parte de una copia ({ ...obj }) y haz delete sobre la copia. pick comprueba con Object.hasOwn(obj, key) para no tomar lo heredado.",
    "getPath: recorre path.split(\".\") avanzando con current = current[segmento]; antes de cada paso, si current es null/undefined devuelve fallback. Al final, compara con undefined (no uses ||, que descartaría 0 o \"\").",
    "countBy con un objeto falla con \"constructor\" (counts.constructor ya existe y es una función): un Map no tiene ese problema.",
  ],
};

export const replacerReviver: ExerciseDef = {
  id: "json-replacer-reviver",
  title: "JSON que conserva fechas, Map y Set",
  concepts: ["js.json"],
  instructions:
    "JSON.stringify pierde las fechas (las convierte en strings) y los Map/Set (los convierte en {}). Implementa serialize(value) y deserialize(text) para que deserialize(serialize(x)) devuelva un valor equivalente a x, incluso con Date, Map y Set anidados a cualquier profundidad (Map y Set pueden contener otros valores especiales). serialize devuelve JSON válido; el formato lo eliges tú, por ejemplo { \"$type\": \"Date\", \"value\": \"2026-…\" }. Los valores que JSON ya soporta no deben cambiar. Pista: Date tiene un método toJSON que se ejecuta ANTES del replacer, así que dentro del replacer el valor ya es un string; usa this[key] para ver el original (y por eso el replacer debe ser una function normal, no una arrow).",
  starter: {
    "/serializar.js": `export function serialize(value) {
  return JSON.stringify(value);
}

export function deserialize(text) {
  return JSON.parse(text);
}
`,
  },
  tests: {
    "/serializar.test.js": `import { deserialize, serialize } from "./serializar";

describe("serialize / deserialize", () => {
  test("valores normales no cambian", () => {
    const value = { a: 1, b: "dos", c: [true, null], d: { e: 5 } };
    expect(deserialize(serialize(value))).toEqual(value);
  });

  test("devuelve JSON válido", () => {
    const text = serialize({ when: new Date(0), tags: new Set(["a"]) });
    expect(typeof text).toBe("string");
    expect(() => JSON.parse(text)).not.toThrow();
  });

  test("las fechas vuelven como Date", () => {
    const back = deserialize(serialize({ createdAt: new Date("2026-01-02T03:04:05.000Z") }));
    expect(back.createdAt).toBeInstanceOf(Date);
    expect(back.createdAt.toISOString()).toBe("2026-01-02T03:04:05.000Z");
  });

  test("Map y Set", () => {
    const back = deserialize(serialize({ m: new Map([["a", 1], ["b", 2]]), s: new Set([1, 2, 2, 3]) }));
    expect(back.m).toBeInstanceOf(Map);
    expect(back.m.get("b")).toBe(2);
    expect(back.s).toBeInstanceOf(Set);
    expect([...back.s]).toEqual([1, 2, 3]);
  });

  test("anidamiento: una fecha dentro de un Map dentro de un array", () => {
    const original = [new Map([["k", { when: new Date(86400000), tags: new Set(["x"]) }]])];
    const back = deserialize(serialize(original));
    const inner = back[0].get("k");
    expect(inner.when).toBeInstanceOf(Date);
    expect(inner.when.getTime()).toBe(86400000);
    expect(inner.tags.has("x")).toBe(true);
  });

  test("las claves de un Map pueden ser objetos especiales", () => {
    const key = new Date(1000);
    const back = deserialize(serialize(new Map([[key, "v"]])));
    const [[k, v]] = [...back];
    expect(k).toBeInstanceOf(Date);
    expect(k.getTime()).toBe(1000);
    expect(v).toBe("v");
  });
});
`,
  },
  solution: {
    "/serializar.js": `export function serialize(value) {
  return JSON.stringify(value, function (key, current) {
    const original = this[key];
    if (original instanceof Date) {
      return { $type: "Date", value: original.toISOString() };
    }
    if (original instanceof Map) {
      return { $type: "Map", entries: [...original] };
    }
    if (original instanceof Set) {
      return { $type: "Set", values: [...original] };
    }
    return current;
  });
}

export function deserialize(text) {
  return JSON.parse(text, (key, current) => {
    if (current && typeof current === "object") {
      if (current.$type === "Date") return new Date(current.value);
      if (current.$type === "Map") return new Map(current.entries);
      if (current.$type === "Set") return new Set(current.values);
    }
    return current;
  });
}
`,
  },
  hints: [
    "Dentro del replacer, \`this\` es el objeto que contiene la clave y this[key] es el valor ORIGINAL (antes de toJSON). Para eso necesitas \`function (key, value) { … }\`, no una arrow.",
    "Convierte cada tipo especial en un objeto con una marca: { $type: \"Map\", entries: [...map] }. JSON.stringify seguirá recorriendo ese objeto, así que las fechas dentro de entries también pasarán por el replacer.",
    "JSON.parse recorre de dentro hacia fuera: cuando el reviver ve { $type: \"Map\", entries } sus entries ya están revividas. Devuelve new Map(entries) y deja pasar el resto sin tocar.",
  ],
};

export const crearEstructuras: ExerciseDef = {
  id: "arrays-crear-estructuras",
  title: "Crear arrays y matrices sin compartir referencias",
  concepts: ["js.arrays"],
  instructions:
    "Cuatro funciones que construyen arrays. range(start, end, step = 1): los enteros desde start hasta end (end excluido) avanzando de step en step; step puede ser negativo (range(5, 0, -2) → [5, 3, 1]); si el rango no avanza hacia end (o step es 0) devuelve []. createGrid(rows, cols, initial): matriz rows × cols donde cada celda vale initial; las filas deben ser arrays independientes (modificar una no afecta a las demás). chunk(list, size): trozos consecutivos de longitud size (el último puede ser más corto); lanza RangeError si size no es un entero positivo; no muta list. transpose(matrix): intercambia filas y columnas; [] devuelve [].",
  starter: {
    "/arrays.js": `export function range(start, end, step = 1) {
  return new Array(end - start).map((_, i) => start + i * step);
}

export function createGrid(rows, cols, initial) {
  return new Array(rows).fill(new Array(cols).fill(initial));
}

export function chunk(list, size) {
  const result = [];
  while (list.length && size > 0) {
    result.push(list.splice(0, size));
  }
  return result;
}

export function transpose(matrix) {
  return matrix;
}
`,
  },
  tests: {
    "/arrays.test.js": `import { chunk, createGrid, range, transpose } from "./arrays";

describe("range", () => {
  test("ascendente", () => {
    expect(range(0, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(range(2, 10, 3)).toEqual([2, 5, 8]);
  });

  test("descendente", () => {
    expect(range(5, 0, -2)).toEqual([5, 3, 1]);
  });

  test("rangos vacíos", () => {
    expect(range(3, 3)).toEqual([]);
    expect(range(5, 0)).toEqual([]);
    expect(range(0, 5, 0)).toEqual([]);
    expect(range(0, 5, -1)).toEqual([]);
  });
});

describe("createGrid", () => {
  test("dimensiones y valor inicial", () => {
    expect(createGrid(2, 3, 0)).toEqual([[0, 0, 0], [0, 0, 0]]);
    expect(createGrid(0, 3, 0)).toEqual([]);
  });

  test("las filas son independientes", () => {
    const grid = createGrid(3, 2, ".");
    grid[0][0] = "X";
    expect(grid[1][0]).toBe(".");
    expect(grid[2][0]).toBe(".");
    expect(grid[0]).not.toBe(grid[1]);
  });
});

describe("chunk", () => {
  test("reparte en trozos", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
    expect(chunk([], 3)).toEqual([]);
  });

  test("no muta la lista original", () => {
    const list = [1, 2, 3];
    chunk(list, 2);
    expect(list).toEqual([1, 2, 3]);
  });

  test("tamaño inválido", () => {
    expect(() => chunk([1], 0)).toThrow(RangeError);
    expect(() => chunk([1], -1)).toThrow(RangeError);
    expect(() => chunk([1], 1.5)).toThrow(RangeError);
  });
});

describe("transpose", () => {
  test("intercambia filas y columnas", () => {
    expect(transpose([[1, 2, 3], [4, 5, 6]])).toEqual([[1, 4], [2, 5], [3, 6]]);
    expect(transpose([[1], [2]])).toEqual([[1, 2]]);
  });

  test("vacío", () => {
    expect(transpose([])).toEqual([]);
  });

  test("no muta la entrada", () => {
    const m = [[1, 2], [3, 4]];
    transpose(m);
    expect(m).toEqual([[1, 2], [3, 4]]);
  });
});
`,
  },
  solution: {
    "/arrays.js": `export function range(start, end, step = 1) {
  if (step === 0 || (end - start) / step <= 0) return [];
  const length = Math.ceil((end - start) / step);
  return Array.from({ length }, (_, i) => start + i * step);
}

export function createGrid(rows, cols, initial) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => initial));
}

export function chunk(list, size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError("size debe ser un entero positivo");
  }
  const result = [];
  for (let i = 0; i < list.length; i += size) {
    result.push(list.slice(i, i + size));
  }
  return result;
}

export function transpose(matrix) {
  if (matrix.length === 0) return [];
  return Array.from({ length: matrix[0].length }, (_, col) => matrix.map((row) => row[col]));
}
`,
  },
  hints: [
    "new Array(n) crea n huecos, no n valores: map se los salta. Array.from({ length: n }, (_, i) => …) sí crea las posiciones.",
    "new Array(rows).fill(fila) mete la MISMA fila en todas las posiciones. Genera cada fila con su propio Array.from.",
    "chunk con splice destruye la lista original. Recórrela con un índice que avance de size en size y usa slice, que no muta.",
    "range: la cantidad de elementos es Math.ceil((end - start) / step) y solo tiene sentido si es positiva (esto cubre step 0, que da Infinity o NaN, y los rangos que no avanzan hacia end).",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [carrito, sinMutar, pickOmitGet, replacerReviver, crearEstructuras];

