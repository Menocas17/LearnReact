import type { ExerciseDef } from "@/content/types";

const productListStarter = `/** Pasa a minúsculas y quita tildes: "Café" → "cafe". Ya está hecha. */
export function normalizeText(text) {
  return text.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
}

export function prepareProductList(
  products,
  { search = "", category = "todas", sortBy = "name" } = {},
) {
  // Tu código aquí: filtra, busca y ordena SIN mutar products
  return products;
}
`;

export const prepararLista: ExerciseDef = {
  id: "arrays-metodos-preparar-lista",
  title: "Lista de productos: filtrar, buscar y ordenar",
  concepts: ["js.metodos-array"],
  instructions:
    "Implementa prepareProductList(products, { search, category, sortBy }), la función que usaría un componente para pintar un catálogo. Devuelve un array nuevo con los productos que: (1) pertenecen a category (si category es \"todas\", no se filtra por categoría); (2) contienen search en su name, sin distinguir mayúsculas ni tildes e ignorando espacios al principio y al final (usa la función normalizeText que ya está hecha). Ordénalos según sortBy: \"name\" (alfabético en español, con localeCompare y \"es\"), \"price-asc\" o \"price-desc\". Si dos productos empatan en precio, conservan el orden original. No mutes el array recibido.",
  starter: {
    "/productos.js": productListStarter,
  },
  tests: {
    "/productos.test.js": `import { prepareProductList } from "./productos";

const products = [
  { id: 1, name: "Té verde", category: "bebidas", price: 4 },
  { id: 2, name: "café", category: "bebidas", price: 3 },
  { id: 3, name: "Arroz", category: "despensa", price: 2 },
  { id: 4, name: "Ñoquis", category: "despensa", price: 3 },
  { id: 5, name: "Álbum", category: "papelería", price: 12 },
  { id: 6, name: "Nueces", category: "despensa", price: 6 },
];
const ids = (list) => list.map((p) => p.id);

describe("prepareProductList", () => {
  test("sin opciones devuelve todo ordenado por nombre en español", () => {
    expect(ids(prepareProductList(products))).toEqual([5, 3, 2, 6, 4, 1]);
  });

  test("filtra por categoría", () => {
    expect(ids(prepareProductList(products, { category: "despensa" }))).toEqual([3, 6, 4]);
  });

  test("busca sin distinguir mayúsculas ni tildes", () => {
    expect(ids(prepareProductList(products, { search: "CAFE" }))).toEqual([2]);
    expect(ids(prepareProductList(products, { search: "  té " }))).toEqual([1]);
    expect(ids(prepareProductList(products, { search: "noq" }))).toEqual([4]);
  });

  test("ordena por precio ascendente conservando el orden en empates", () => {
    expect(ids(prepareProductList(products, { sortBy: "price-asc" }))).toEqual([3, 2, 4, 1, 6, 5]);
  });

  test("ordena por precio descendente conservando el orden en empates", () => {
    expect(ids(prepareProductList(products, { sortBy: "price-desc" }))).toEqual([5, 6, 1, 2, 4, 3]);
  });

  test("combina categoría, búsqueda y orden", () => {
    const result = prepareProductList(products, { category: "despensa", search: "o", sortBy: "price-desc" });
    expect(ids(result)).toEqual([4, 3]);
  });

  test("devuelve [] si nada coincide", () => {
    expect(prepareProductList(products, { search: "pizza" })).toEqual([]);
  });

  test("no muta el array recibido", () => {
    const before = JSON.stringify(products);
    const result = prepareProductList(products, { sortBy: "price-asc" });
    expect(JSON.stringify(products)).toBe(before);
    expect(result).not.toBe(products);
  });
});
`,
  },
  solution: {
    "/productos.js": `/** Pasa a minúsculas y quita tildes: "Café" → "cafe". Ya está hecha. */
export function normalizeText(text) {
  return text.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
}

const comparators = {
  name: (a, b) => a.name.localeCompare(b.name, "es"),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

export function prepareProductList(
  products,
  { search = "", category = "todas", sortBy = "name" } = {},
) {
  const query = normalizeText(search.trim());

  return products
    .filter((p) => category === "todas" || p.category === category)
    .filter((p) => normalizeText(p.name).includes(query))
    .toSorted(comparators[sortBy]);
}
`,
  },
  hints: [
    "Encadena dos filter (categoría y búsqueda) y termina con toSorted. filter ya devuelve un array nuevo, así que después podrías usar sort sin mutar products, pero toSorted deja la intención clara.",
    "Normaliza las dos partes de la comparación: normalizeText(p.name).includes(normalizeText(search.trim())). Un string vacío está incluido en cualquier string, así que search = \"\" no filtra nada.",
    "No hace falta nada especial para los empates: sort y toSorted son estables desde ES2019. Basta con un comparador que devuelva 0 cuando los precios son iguales, como a.price - b.price.",
  ],
};

export const resumenPedidos: ExerciseDef = {
  id: "arrays-metodos-resumen-pedidos",
  title: "Resumen de pedidos",
  concepts: ["js.metodos-array"],
  instructions:
    "Implementa summarizeOrders(orders). Cada pedido tiene la forma { id, customer, items: [{ product, qty, price }] }. Devuelve un objeto con: totalByCustomer (objeto cliente → suma de qty × price de todos sus pedidos), topProduct (el producto con más unidades vendidas en total; si hay empate, el que apareció primero; null si no hay ventas) y averageOrder (importe medio por pedido; 0 si no hay pedidos). No mutes la entrada.",
  starter: {
    "/pedidos.js": `export function summarizeOrders(orders) {
  // Tu código aquí
  return { totalByCustomer: {}, topProduct: null, averageOrder: 0 };
}
`,
  },
  tests: {
    "/pedidos.test.js": `import { summarizeOrders } from "./pedidos";

const orders = [
  { id: 1, customer: "ana", items: [{ product: "café", qty: 2, price: 3 }, { product: "pan", qty: 1, price: 2 }] },
  { id: 2, customer: "luis", items: [{ product: "té", qty: 2, price: 4 }] },
  { id: 3, customer: "ana", items: [{ product: "café", qty: 1, price: 3 }, { product: "té", qty: 1, price: 4 }] },
  { id: 4, customer: "eva", items: [] },
];

describe("summarizeOrders", () => {
  test("suma el importe por cliente", () => {
    expect(summarizeOrders(orders).totalByCustomer).toEqual({ ana: 15, luis: 8, eva: 0 });
  });

  test("calcula el importe medio por pedido", () => {
    expect(summarizeOrders(orders).averageOrder).toBeCloseTo(5.75);
  });

  test("elige el producto con más unidades (empate: el primero en aparecer)", () => {
    expect(summarizeOrders(orders).topProduct).toBe("café");
  });

  test("el producto más vendido se decide por unidades, no por importe", () => {
    const result = summarizeOrders([
      { id: 1, customer: "ana", items: [{ product: "jamón", qty: 1, price: 50 }, { product: "pan", qty: 4, price: 1 }] },
    ]);
    expect(result.topProduct).toBe("pan");
  });

  test("sin pedidos devuelve valores vacíos sin lanzar errores", () => {
    expect(summarizeOrders([])).toEqual({ totalByCustomer: {}, topProduct: null, averageOrder: 0 });
  });

  test("no muta la entrada", () => {
    const before = JSON.stringify(orders);
    summarizeOrders(orders);
    expect(JSON.stringify(orders)).toBe(before);
  });
});
`,
  },
  solution: {
    "/pedidos.js": `const orderTotal = (order) =>
  order.items.reduce((sum, item) => sum + item.qty * item.price, 0);

export function summarizeOrders(orders) {
  const totalByCustomer = orders.reduce((acc, order) => {
    acc[order.customer] = (acc[order.customer] ?? 0) + orderTotal(order);
    return acc;
  }, {});

  // Un Map conserva el orden de inserción: sirve para desempatar.
  const unitsByProduct = orders
    .flatMap((order) => order.items)
    .reduce(
      (map, item) => map.set(item.product, (map.get(item.product) ?? 0) + item.qty),
      new Map(),
    );

  let topProduct = null;
  let topUnits = 0;
  for (const [product, units] of unitsByProduct) {
    if (units > topUnits) {
      topProduct = product;
      topUnits = units;
    }
  }

  const grandTotal = orders.reduce((sum, order) => sum + orderTotal(order), 0);
  const averageOrder = orders.length === 0 ? 0 : grandTotal / orders.length;

  return { totalByCustomer, topProduct, averageOrder };
}
`,
  },
  hints: [
    "Separa el problema: una función orderTotal(order) que sume los items de un pedido con reduce, y luego úsala para totalByCustomer y para el total general.",
    "Para contar unidades por producto, aplana primero todos los items con flatMap y acumula en un Map (o en un objeto) con reduce. Recuerda pasar siempre el valor inicial: con orders = [] el reduce sin inicial lanza TypeError.",
    "Para el máximo con desempate, recorre las entradas en orden de inserción y solo reemplaza al líder si las unidades son estrictamente mayores (>), no mayores o iguales.",
  ],
};


export const indexarYUnir: ExerciseDef = {
  id: "arrays-metodos-indexar-y-unir",
  title: "Unir listas sin recorrerlas mil veces",
  concepts: ["js.metodos-array"],
  instructions:
    "Un feed muestra posts y el nombre de cada autor. Implementa indexBy(list, key): un Map que asocia list[i][key] con el elemento (si hay claves repetidas gana el último). attachAuthors(posts, users): devuelve un array nuevo con cada post más una propiedad author (el usuario cuyo id es post.authorId, o null si no existe), sin modificar los posts originales. latestPerAuthor(posts): para cada authorId, el post con createdAt más reciente (los createdAt son strings ISO con el mismo formato), devuelto como array en el orden en que cada autor aparece por primera vez. Importante: no puedes recorrer users dentro del map (nada de find, filter, some, includes ni indexOf sobre users): los tests lo detectan.",
  starter: {
    "/feed.js": `export function indexBy(list, key) {
  return list;
}

export function attachAuthors(posts, users) {
  return posts.map((post) => {
    post.author = users.find((u) => u.id === post.authorId);
    return post;
  });
}

export function latestPerAuthor(posts) {
  return posts;
}
`,
  },
  tests: {
    "/feed.test.js": `import { attachAuthors, indexBy, latestPerAuthor } from "./feed";

const posts = () => [
  { id: 1, authorId: "a", createdAt: "2026-01-01T10:00:00Z" },
  { id: 2, authorId: "b", createdAt: "2026-01-02T10:00:00Z" },
  { id: 3, authorId: "a", createdAt: "2026-01-03T10:00:00Z" },
  { id: 4, authorId: "z", createdAt: "2026-01-04T10:00:00Z" },
  { id: 5, authorId: "b", createdAt: "2025-12-31T10:00:00Z" },
];
const users = () => [
  { id: "a", name: "Ana" },
  { id: "b", name: "Beto" },
];

describe("indexBy", () => {
  test("crea un Map por clave", () => {
    const map = indexBy(users(), "id");
    expect(map).toBeInstanceOf(Map);
    expect(map.get("b").name).toBe("Beto");
    expect(map.size).toBe(2);
  });

  test("gana el último en claves repetidas", () => {
    const map = indexBy([{ k: 1, v: "x" }, { k: 1, v: "y" }], "k");
    expect(map.get(1).v).toBe("y");
  });
});

describe("attachAuthors", () => {
  test("añade el autor o null", () => {
    const result = attachAuthors(posts(), users());
    expect(result.map((p) => (p.author ? p.author.name : null))).toEqual(["Ana", "Beto", "Ana", null, "Beto"]);
    expect(result[3].author).toBeNull();
  });

  test("no muta los posts originales", () => {
    const original = posts();
    const result = attachAuthors(original, users());
    expect(original[0]).not.toHaveProperty("author");
    expect(result[0]).not.toBe(original[0]);
  });

  test("no recorre users dentro del map", () => {
    const list = users();
    for (const method of ["find", "filter", "some", "includes", "indexOf", "findIndex"]) {
      list[method] = () => {
        throw new Error("No uses " + method + " sobre users");
      };
    }
    expect(() => attachAuthors(posts(), list)).not.toThrow();
  });
});

describe("latestPerAuthor", () => {
  test("el más reciente de cada autor", () => {
    const result = latestPerAuthor(posts());
    expect(result.map((p) => p.id)).toEqual([3, 2, 4]);
  });

  test("lista vacía", () => {
    expect(latestPerAuthor([])).toEqual([]);
  });

  test("no muta la entrada", () => {
    const input = posts();
    latestPerAuthor(input);
    expect(input.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
  });
});
`,
  },
  solution: {
    "/feed.js": `export function indexBy(list, key) {
  return new Map(list.map((item) => [item[key], item]));
}

export function attachAuthors(posts, users) {
  const byId = indexBy(users, "id");
  return posts.map((post) => ({ ...post, author: byId.get(post.authorId) ?? null }));
}

export function latestPerAuthor(posts) {
  const latest = new Map();
  for (const post of posts) {
    const current = latest.get(post.authorId);
    if (!current || post.createdAt > current.createdAt) {
      latest.set(post.authorId, post);
    }
  }
  return [...latest.values()];
}
`,
  },
  hints: [
    "new Map(list.map((x) => [x[key], x])) construye el índice en una línea; si hay claves repetidas, set sobrescribe y gana el último, que es justo lo que se pide.",
    "El starter muta los posts (post.author = …) y recorre users una vez por cada post. Con el Map: { ...post, author: byId.get(post.authorId) ?? null }.",
    "Los Map conservan el orden de inserción: al sustituir el valor de una clave existente, la clave mantiene su posición. Los strings ISO con el mismo formato se pueden comparar con > directamente.",
  ],
};

export const ordenarMulticriterio: ExerciseDef = {
  id: "arrays-metodos-ordenar-multicriterio",
  title: "Ordenar bien: varios criterios, estable y sin mutar",
  concepts: ["js.metodos-array"],
  instructions:
    "Implementa tres funciones que no modifican su entrada. sortContacts(contacts): ordena por lastName en español (localeCompare con \"es\", así que \"Ñandú\" va después de \"Nieto\" y \"Álvarez\" junto a \"Alonso\"), luego por age de mayor a menor y, si siguen empatados, por id ascendente. topN(items, n, scoreOf): los n elementos con mayor scoreOf(item), de mayor a menor; los empates conservan su orden original; n mayor que la longitud devuelve todos. median(numbers): la mediana de una lista de números (la media de los dos centrales si la longitud es par); null si está vacía.",
  starter: {
    "/orden.js": `export function sortContacts(contacts) {
  return contacts.sort((a, b) => a.lastName > b.lastName);
}

export function topN(items, n, scoreOf) {
  return items.sort((a, b) => scoreOf(b) > scoreOf(a)).slice(0, n);
}

export function median(numbers) {
  numbers.sort();
  const mid = numbers.length / 2;
  return numbers[mid];
}
`,
  },
  tests: {
    "/orden.test.js": `import { median, sortContacts, topN } from "./orden";

describe("sortContacts", () => {
  const contacts = () => [
    { id: 4, lastName: "Nieto", age: 30 },
    { id: 2, lastName: "Álvarez", age: 40 },
    { id: 1, lastName: "Ñandú", age: 22 },
    { id: 3, lastName: "alonso", age: 35 },
    { id: 5, lastName: "Álvarez", age: 50 },
    { id: 6, lastName: "Álvarez", age: 40 },
  ];

  test("apellido en español, sin distinguir mayúsculas", () => {
    expect(sortContacts(contacts()).map((c) => c.lastName)).toEqual([
      "alonso",
      "Álvarez",
      "Álvarez",
      "Álvarez",
      "Nieto",
      "Ñandú",
    ]);
  });

  test("desempata por edad descendente y luego por id", () => {
    const ids = sortContacts(contacts())
      .filter((c) => c.lastName === "Álvarez")
      .map((c) => c.id);
    expect(ids).toEqual([5, 2, 6]);
  });

  test("no muta la entrada", () => {
    const input = contacts();
    const copy = [...input];
    const result = sortContacts(input);
    expect(input).toEqual(copy);
    expect(result).not.toBe(input);
  });
});

describe("topN", () => {
  const items = [
    { name: "a", score: 5 },
    { name: "b", score: 9 },
    { name: "c", score: 5 },
    { name: "d", score: 1 },
    { name: "e", score: 9 },
  ];

  test("los n mejores", () => {
    expect(topN(items, 2, (x) => x.score).map((x) => x.name)).toEqual(["b", "e"]);
  });

  test("empates conservan el orden original", () => {
    expect(topN(items, 4, (x) => x.score).map((x) => x.name)).toEqual(["b", "e", "a", "c"]);
  });

  test("n mayor que la lista y entrada intacta", () => {
    const copy = [...items];
    expect(topN(items, 99, (x) => x.score)).toHaveLength(5);
    expect(items).toEqual(copy);
    expect(topN(items, 0, (x) => x.score)).toEqual([]);
  });
});

describe("median", () => {
  test("longitud impar y par", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  test("ordena numéricamente, no como texto", () => {
    expect(median([10, 9, 100])).toBe(10);
  });

  test("vacío y sin mutar", () => {
    expect(median([])).toBeNull();
    const input = [3, 1, 2];
    median(input);
    expect(input).toEqual([3, 1, 2]);
  });
});
`,
  },
  solution: {
    "/orden.js": `export function sortContacts(contacts) {
  return contacts.toSorted(
    (a, b) =>
      a.lastName.localeCompare(b.lastName, "es") || b.age - a.age || a.id - b.id,
  );
}

export function topN(items, n, scoreOf) {
  return items.toSorted((a, b) => scoreOf(b) - scoreOf(a)).slice(0, n);
}

export function median(numbers) {
  if (numbers.length === 0) return null;
  const sorted = numbers.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
`,
  },
  hints: [
    "Un comparador debe devolver un número, no un booleano: a > b devuelve true/false (1/0) y nunca negativo. Para texto usa localeCompare(…, \"es\"); para números, a - b.",
    "Para varios criterios encadena con ||: el primer criterio que no empata (resultado distinto de 0) decide. Como sort es estable, no hace falta ningún criterio extra para conservar el orden original en los empates.",
    "sort() muta; toSorted() devuelve una copia. En median, [10, 9, 100].sort() sin comparador da [10, 100, 9] (ordena como texto).",
  ],
};

export const validarYDetectar: ExerciseDef = {
  id: "arrays-metodos-validar-y-detectar",
  title: "some, every, flatMap y duplicados",
  concepts: ["js.metodos-array"],
  instructions:
    "Cuatro funciones que usan métodos de array con cuidado en los bordes. parseIds(rows): cada fila es { id } donde id es un string; devuelve un array con los ids numéricos (Number) de las filas válidas; una fila es válida si su id, sin espacios, es un entero positivo (\"7\", \" 12 \"); ignora el resto; resuélvelo con una sola llamada a flatMap. allDone(tasks): true solo si hay al menos una tarea y todas tienen done === true. hasOverdue(tasks, today): true si alguna tarea no terminada tiene due (string ISO \"YYYY-MM-DD\") anterior a today. findDuplicates(list): los valores que aparecen más de una vez, cada uno una sola vez, en el orden de su primera repetición.",
  starter: {
    "/validar.js": `export function parseIds(rows) {
  return rows.map((row) => Number(row.id));
}

export function allDone(tasks) {
  return tasks.every((t) => t.done);
}

export function hasOverdue(tasks, today) {
  return tasks.find((t) => t.due < today);
}

export function findDuplicates(list) {
  return list.filter((item, i) => list.indexOf(item) !== i);
}
`,
  },
  tests: {
    "/validar.test.js": `import { allDone, findDuplicates, hasOverdue, parseIds } from "./validar";

describe("parseIds", () => {
  test("solo enteros positivos", () => {
    const rows = [{ id: "7" }, { id: " 12 " }, { id: "" }, { id: "abc" }, { id: "0" }, { id: "-3" }, { id: "2.5" }, { id: "40" }];
    expect(parseIds(rows)).toEqual([7, 12, 40]);
  });

  test("filas sin id", () => {
    expect(parseIds([{}, { id: undefined }, { id: null }, { id: "5" }])).toEqual([5]);
    expect(parseIds([])).toEqual([]);
  });
});

describe("allDone", () => {
  test("todas hechas", () => {
    expect(allDone([{ done: true }, { done: true }])).toBe(true);
  });

  test("alguna pendiente", () => {
    expect(allDone([{ done: true }, { done: false }])).toBe(false);
  });

  test("sin tareas no cuenta como completado", () => {
    expect(allDone([])).toBe(false);
  });

  test("solo true estricto", () => {
    expect(allDone([{ done: 1 }])).toBe(false);
  });
});

describe("hasOverdue", () => {
  const tasks = [
    { due: "2026-01-10", done: true },
    { due: "2026-03-01", done: false },
    { due: "2026-02-01", done: false },
  ];

  test("devuelve un booleano", () => {
    expect(hasOverdue(tasks, "2026-02-15")).toBe(true);
    expect(hasOverdue(tasks, "2026-01-20")).toBe(false);
  });

  test("las terminadas no cuentan", () => {
    expect(hasOverdue([{ due: "2020-01-01", done: true }], "2026-01-01")).toBe(false);
  });

  test("vacío", () => {
    expect(hasOverdue([], "2026-01-01")).toBe(false);
  });
});

describe("findDuplicates", () => {
  test("cada duplicado una vez, en orden", () => {
    expect(findDuplicates([1, 2, 2, 3, 1, 2, 4])).toEqual([2, 1]);
    expect(findDuplicates(["a", "b", "a"])).toEqual(["a"]);
  });

  test("sin duplicados", () => {
    expect(findDuplicates([1, 2, 3])).toEqual([]);
  });

  test("NaN también se detecta", () => {
    expect(findDuplicates([NaN, 1, NaN])).toEqual([NaN]);
  });
});
`,
  },
  solution: {
    "/validar.js": `export function parseIds(rows) {
  return rows.flatMap((row) => {
    const text = typeof row.id === "string" ? row.id.trim() : "";
    return /^\\d+$/.test(text) && Number(text) > 0 ? [Number(text)] : [];
  });
}

export function allDone(tasks) {
  return tasks.length > 0 && tasks.every((t) => t.done === true);
}

export function hasOverdue(tasks, today) {
  return tasks.some((t) => !t.done && t.due < today);
}

export function findDuplicates(list) {
  const seen = new Set();
  const duplicates = new Set();
  for (const item of list) {
    if (seen.has(item)) duplicates.add(item);
    seen.add(item);
  }
  return [...duplicates];
}
`,
  },
  hints: [
    "flatMap filtra y transforma a la vez: el callback devuelve [valor] para las filas válidas y [] para descartarlas.",
    "every sobre [] es true y some sobre [] es false. find devuelve un elemento (o undefined), no un booleano: para \"¿alguno?\" usa some.",
    "indexOf nunca encuentra NaN (NaN !== NaN). Un Set usa SameValueZero y sí lo trata como un valor repetible: ve guardando lo visto en un Set y los repetidos en otro.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [prepararLista, resumenPedidos, indexarYUnir, ordenarMulticriterio, validarYDetectar];

