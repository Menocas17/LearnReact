import type { ExerciseDef } from "@/content/types";

const normalizar: ExerciseDef = {
  id: "colecciones-normalizar",
  title: "normalize y groupBy",
  concepts: ["js.objetos-avanzado", "js.map-set"],
  instructions:
    "Implementa dos funciones para preparar datos de una API. normalize(items) recibe un array de entidades con id y devuelve { ids, byId }: ids es el array de ids en el orden en que aparecen (sin repetidos) y byId es un objeto id → entidad (si un id se repite, gana la última entidad). groupBy(items, getKey) devuelve un Map cuya clave es getKey(item) (puede ser de cualquier tipo, no solo string) y cuyo valor es el array de items con esa clave, respetando el orden en que aparece cada clave por primera vez.",
  starter: {
    "/colecciones.js": `export function normalize(items) {
  // Tu código aquí
  return { ids: [], byId: {} };
}

export function groupBy(items, getKey) {
  // Tu código aquí
  return new Map();
}
`,
  },
  tests: {
    "/colecciones.test.js": `import { normalize, groupBy } from "./colecciones";

const users = [
  { id: 30, name: "Ana", admin: true },
  { id: 10, name: "Luis", admin: false },
  { id: 20, name: "Eva", admin: true },
];

describe("normalize", () => {
  test("crea el diccionario byId", () => {
    const { byId } = normalize(users);
    expect(byId[10].name).toBe("Luis");
    expect(byId[30]).toBe(users[0]);
  });

  test("ids conserva el orden original (las claves de byId no)", () => {
    const { ids, byId } = normalize(users);
    expect(ids).toEqual([30, 10, 20]);
    expect(Object.keys(byId)).toEqual(["10", "20", "30"]);
  });

  test("ids repetidos: un solo id y gana la última entidad", () => {
    const { ids, byId } = normalize([
      { id: 1, v: "a" },
      { id: 2, v: "b" },
      { id: 1, v: "c" },
    ]);
    expect(ids).toEqual([1, 2]);
    expect(byId[1].v).toBe("c");
  });

  test("array vacío", () => {
    expect(normalize([])).toEqual({ ids: [], byId: {} });
  });
});

describe("groupBy", () => {
  test("devuelve un Map con claves de cualquier tipo", () => {
    const groups = groupBy(users, (u) => u.admin);
    expect(groups).toBeInstanceOf(Map);
    expect(groups.size).toBe(2);
    expect(groups.get(true).map((u) => u.name)).toEqual(["Ana", "Eva"]);
    expect(groups.get(false).map((u) => u.name)).toEqual(["Luis"]);
    expect(groups.has("true")).toBe(false);
  });

  test("las claves siguen el orden de primera aparición", () => {
    const words = ["pera", "uva", "kiwi", "higo", "melón", "té"];
    const byLength = groupBy(words, (w) => w.length);
    expect([...byLength.keys()]).toEqual([4, 3, 5, 2]);
    expect(byLength.get(4)).toEqual(["pera", "kiwi", "higo"]);
  });

  test("puede agrupar por objetos (por referencia)", () => {
    const teamA = { name: "A" };
    const teamB = { name: "B" };
    const players = [
      { name: "p1", team: teamA },
      { name: "p2", team: teamB },
      { name: "p3", team: teamA },
    ];
    const byTeam = groupBy(players, (p) => p.team);
    expect(byTeam.get(teamA).map((p) => p.name)).toEqual(["p1", "p3"]);
    expect(byTeam.get({ name: "A" })).toBeUndefined();
  });
});
`,
  },
  solution: {
    "/colecciones.js": `export function normalize(items) {
  const byId = Object.fromEntries(items.map((item) => [item.id, item]));
  const ids = [...new Set(items.map((item) => item.id))];
  return { ids, byId };
}

export function groupBy(items, getKey) {
  const groups = new Map();
  for (const item of items) {
    const key = getKey(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}
`,
  },
  hints: [
    "Para byId, Object.fromEntries acepta un array de pares [clave, valor]: puedes construirlo con items.map. Si una clave se repite, el último par sobrescribe al anterior.",
    "Para ids sin repetidos y en orden, un Set conserva el orden de inserción e ignora duplicados: [...new Set(...)].",
    "En groupBy no uses un objeto: convertiría true en \"true\" y los objetos en \"[object Object]\". Usa un Map: si la clave no existe (has), créala con un array vacío y luego haz push.",
  ],
};

const rangeTake: ExerciseDef = {
  id: "iteradores-range-take",
  title: "range y take con generadores",
  concepts: ["js.iteradores-generadores"],
  instructions:
    "Implementa dos generadores. range(start, end = Infinity, step = 1) produce start, start + step, … mientras el valor sea menor que end (step siempre es positivo). take(iterable, n) produce como mucho los n primeros valores de cualquier iterable (array, Set, generador…). take debe ser perezoso: no puede pedirle al iterable más valores de los que necesita, para que funcione con range infinitos.",
  starter: {
    "/iter.js": `export function range(start, end = Infinity, step = 1) {
  // Tu código aquí
  return [];
}

export function take(iterable, n) {
  // Tu código aquí
  return [];
}
`,
  },
  tests: {
    "/iter.test.js": `import { range, take } from "./iter";

describe("range", () => {
  test("produce valores de start a end (sin incluir end)", () => {
    expect([...range(0, 5)]).toEqual([0, 1, 2, 3, 4]);
  });

  test("respeta step", () => {
    expect([...range(1, 10, 3)]).toEqual([1, 4, 7]);
  });

  test("es un iterador, no un array", () => {
    const r = range(0, 3);
    expect(Array.isArray(r)).toBe(false);
    expect(r.next()).toEqual({ value: 0, done: false });
  });

  test("se puede recorrer con for...of", () => {
    let sum = 0;
    for (const n of range(1, 4)) sum += n;
    expect(sum).toBe(6);
  });
});

describe("take", () => {
  test("funciona con arrays y Sets", () => {
    expect([...take(["a", "b", "c"], 2)]).toEqual(["a", "b"]);
    expect([...take(new Set([1, 1, 2, 3]), 5)]).toEqual([1, 2, 3]);
  });

  test("funciona con range infinito", () => {
    expect([...take(range(10), 3)]).toEqual([10, 11, 12]);
    expect([...take(range(0, Infinity, 5), 4)]).toEqual([0, 5, 10, 15]);
  });

  test("no pide más valores de los necesarios", () => {
    let pulled = 0;
    function* source() {
      let i = 0;
      while (true) {
        pulled++;
        yield i++;
      }
    }
    expect([...take(source(), 3)]).toEqual([0, 1, 2]);
    expect(pulled).toBe(3);
  });

  test("take(x, 0) no produce nada ni consume nada", () => {
    let pulled = 0;
    function* source() {
      pulled++;
      yield 1;
    }
    expect([...take(source(), 0)]).toEqual([]);
    expect(pulled).toBe(0);
  });

  test("es perezoso: no hace nada hasta que lo recorres", () => {
    let pulled = 0;
    function* source() {
      pulled++;
      yield 1;
    }
    const t = take(source(), 1);
    expect(pulled).toBe(0);
    expect([...t]).toEqual([1]);
  });
});
`,
  },
  solution: {
    "/iter.js": `export function* range(start, end = Infinity, step = 1) {
  for (let i = start; i < end; i += step) {
    yield i;
  }
}

export function* take(iterable, n) {
  if (n <= 0) return;
  let count = 0;
  for (const value of iterable) {
    yield value;
    count++;
    if (count >= n) return;
  }
}
`,
  },
  hints: [
    "Convierte ambas funciones en generadores con function* y usa yield en vez de construir arrays. Un array con end = Infinity nunca terminaría de llenarse; un generador solo calcula el siguiente valor cuando se lo piden.",
    "En take, recorre el iterable con for...of y haz yield de cada valor. Para cortar, return dentro de un generador lo termina (y for...of cierra el iterable de origen).",
    "Cuidado con el orden: si compruebas el límite antes del yield, el for...of ya habrá pedido un valor de más. Haz yield, cuenta y, si ya llegaste a n, return. Y trata n <= 0 antes de empezar el bucle.",
  ],
};

const pickOmit: ExerciseDef = {
  id: "objetos-pick-omit",
  title: "pick y omit sin colar herencia",
  concepts: ["js.objetos-avanzado"],
  instructions:
    "Implementa pick(obj, keys), que devuelve un objeto nuevo solo con las claves pedidas que el objeto tenga como propias (ignora las heredadas y las que no existan), y omit(obj, keys), que devuelve un objeto nuevo con todas las propiedades propias enumerables salvo las indicadas. Ninguna de las dos modifica el original.",
  starter: {
    "/utils.js": `export function pick(obj, keys) {
  const resultado = {};
  for (const key of keys) {
    if (key in obj) resultado[key] = obj[key];
  }
  return resultado;
}

export function omit(obj, keys) {
  // Tu código aquí
  return {};
}
`,
  },
  tests: {
    "/utils.test.js": `import { pick, omit } from "./utils";

describe("pick", () => {
  test("toma solo las claves pedidas", () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c"])).toEqual({ a: 1, c: 3 });
  });

  test("ignora las claves que no existen", () => {
    expect(pick({ a: 1 }, ["a", "z"])).toEqual({ a: 1 });
  });

  test("ignora las propiedades heredadas", () => {
    const base = { heredada: 1 };
    const obj = Object.create(base);
    obj.propia = 2;
    expect(pick(obj, ["heredada", "propia", "toString"])).toEqual({ propia: 2 });
  });
});

describe("omit", () => {
  test("quita las claves indicadas", () => {
    expect(omit({ a: 1, b: 2, c: 3 }, ["b"])).toEqual({ a: 1, c: 3 });
  });

  test("no modifica el original", () => {
    const original = { a: 1, b: 2 };
    omit(original, ["a"]);
    expect(original).toEqual({ a: 1, b: 2 });
  });

  test("ignora las claves que no existen", () => {
    expect(omit({ a: 1 }, ["z"])).toEqual({ a: 1 });
  });
});
`,
  },
  solution: {
    "/utils.js": `export function pick(obj, keys) {
  const resultado = {};
  for (const key of keys) {
    if (Object.hasOwn(obj, key)) resultado[key] = obj[key];
  }
  return resultado;
}

export function omit(obj, keys) {
  const excluidas = new Set(keys);
  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => !excluidas.has(key)),
  );
}
`,
  },
  hints: [
    "key in obj mira también detrás del panel trasero: toString o una propiedad heredada darían true. Usa Object.hasOwn(obj, key).",
    "Para omit, el patrón es entries → filter → fromEntries. Object.entries ya solo devuelve las propias y enumerables.",
    "Un Set con las claves a excluir hace que has() sea directo en lugar de recorrer el array en cada comprobación.",
  ],
};

const lruCache: ExerciseDef = {
  id: "colecciones-lru-cache",
  title: "Una caché LRU con Map",
  concepts: ["js.map-set"],
  instructions:
    "Implementa crearLRU(capacidad), que devuelve { get(clave), set(clave, valor), size() }. Es una caché que, al superar la capacidad, expulsa la entrada usada hace más tiempo. Leer con get (si existe) cuenta como uso, y set sobre una clave existente también. get de una clave ausente devuelve undefined. Pista de diseño: un Map recuerda el orden de inserción, y borrar y volver a insertar una clave la mueve al final.",
  starter: {
    "/lru.js": `export function crearLRU(capacidad) {
  const cache = new Map();

  return {
    get(clave) {
      return cache.get(clave);
    },
    set(clave, valor) {
      cache.set(clave, valor);
    },
    size() {
      return cache.size;
    },
  };
}
`,
  },
  tests: {
    "/lru.test.js": `import { crearLRU } from "./lru";

describe("crearLRU", () => {
  test("guarda y devuelve valores", () => {
    const lru = crearLRU(2);
    lru.set("a", 1);
    expect(lru.get("a")).toBe(1);
    expect(lru.get("zzz")).toBeUndefined();
  });

  test("expulsa la entrada menos usada al superar la capacidad", () => {
    const lru = crearLRU(2);
    lru.set("a", 1);
    lru.set("b", 2);
    lru.set("c", 3);
    expect(lru.get("a")).toBeUndefined();
    expect(lru.get("b")).toBe(2);
    expect(lru.get("c")).toBe(3);
    expect(lru.size()).toBe(2);
  });

  test("leer una clave la marca como reciente", () => {
    const lru = crearLRU(2);
    lru.set("a", 1);
    lru.set("b", 2);
    lru.get("a");
    lru.set("c", 3);
    expect(lru.get("b")).toBeUndefined();
    expect(lru.get("a")).toBe(1);
  });

  test("actualizar una clave existente no expulsa a nadie y la marca como reciente", () => {
    const lru = crearLRU(2);
    lru.set("a", 1);
    lru.set("b", 2);
    lru.set("a", 10);
    expect(lru.size()).toBe(2);
    lru.set("c", 3);
    expect(lru.get("b")).toBeUndefined();
    expect(lru.get("a")).toBe(10);
  });

  test("admite claves que no son strings", () => {
    const lru = crearLRU(2);
    const clave = { id: 1 };
    lru.set(clave, "obj");
    lru.set(1, "uno");
    expect(lru.get(clave)).toBe("obj");
    expect(lru.get("1")).toBeUndefined();
  });
});
`,
  },
  solution: {
    "/lru.js": `export function crearLRU(capacidad) {
  const cache = new Map();

  return {
    get(clave) {
      if (!cache.has(clave)) return undefined;
      const valor = cache.get(clave);
      cache.delete(clave);
      cache.set(clave, valor);
      return valor;
    },
    set(clave, valor) {
      if (cache.has(clave)) cache.delete(clave);
      cache.set(clave, valor);
      if (cache.size > capacidad) {
        const masAntigua = cache.keys().next().value;
        cache.delete(masAntigua);
      }
    },
    size() {
      return cache.size;
    },
  };
}
`,
  },
  hints: [
    "El Map ya guarda el orden de inserción: la primera clave es la usada hace más tiempo y la última, la más reciente.",
    "Para marcar una clave como reciente, bórrala y vuélvela a insertar: así pasa al final. Hazlo tanto en get como en set.",
    "La clave más antigua es cache.keys().next().value. Expúlsala cuando cache.size supere la capacidad.",
  ],
};

const operacionesSet: ExerciseDef = {
  id: "colecciones-operaciones-set",
  title: "Unión, intersección y diferencia",
  concepts: ["js.map-set"],
  instructions:
    "Implementa union(a, b), interseccion(a, b) y diferencia(a, b), que reciben dos Set y devuelven un Set nuevo sin modificar los originales. diferencia(a, b) contiene lo que está en a y no en b. Usa has() en lugar de includes(), para no recorrer un array por cada elemento.",
  starter: {
    "/sets.js": `export function union(a, b) {
  // Tu código aquí
  return new Set();
}

export function interseccion(a, b) {
  // Tu código aquí
  return new Set();
}

export function diferencia(a, b) {
  // Tu código aquí
  return new Set();
}
`,
  },
  tests: {
    "/sets.test.js": `import { union, interseccion, diferencia } from "./sets";

const a = new Set([1, 2, 3]);
const b = new Set([3, 4]);

describe("operaciones de conjuntos", () => {
  test("union", () => {
    expect(union(a, b)).toEqual(new Set([1, 2, 3, 4]));
  });

  test("interseccion", () => {
    expect(interseccion(a, b)).toEqual(new Set([3]));
  });

  test("diferencia", () => {
    expect(diferencia(a, b)).toEqual(new Set([1, 2]));
    expect(diferencia(b, a)).toEqual(new Set([4]));
  });

  test("devuelven un Set nuevo y no tocan los originales", () => {
    const u = union(a, b);
    expect(u).not.toBe(a);
    expect([...a]).toEqual([1, 2, 3]);
    expect([...b]).toEqual([3, 4]);
  });

  test("con conjuntos vacíos", () => {
    expect(interseccion(a, new Set())).toEqual(new Set());
    expect(diferencia(a, new Set())).toEqual(a);
    expect(union(new Set(), new Set())).toEqual(new Set());
  });
});
`,
  },
  solution: {
    "/sets.js": `export function union(a, b) {
  return new Set([...a, ...b]);
}

export function interseccion(a, b) {
  return new Set([...a].filter((x) => b.has(x)));
}

export function diferencia(a, b) {
  return new Set([...a].filter((x) => !b.has(x)));
}
`,
  },
  hints: [
    "Un Set se puede expandir con el spread y construir desde un array: new Set([...a, ...b]) ya elimina los repetidos.",
    "Para interseccion y diferencia, convierte a en array con [...a], filtra preguntando a b con has() y vuelve a envolver el resultado en un Set.",
  ],
};

const pipelinePerezoso: ExerciseDef = {
  id: "iteradores-pipeline-perezoso",
  title: "Un pipeline perezoso con generadores",
  concepts: ["js.iteradores-generadores"],
  instructions:
    "Implementa tres generadores que funcionen con cualquier iterable, incluso infinito: mapear(iterable, fn), filtrar(iterable, pred) y primeros(iterable, n). Deben ser perezosos: encadenarlos no puede pedir al iterable de origen más valores de los necesarios para producir el resultado final.",
  starter: {
    "/pipeline.js": `export function mapear(iterable, fn) {
  // Tu código aquí
  return [];
}

export function filtrar(iterable, pred) {
  // Tu código aquí
  return [];
}

export function primeros(iterable, n) {
  // Tu código aquí
  return [];
}
`,
  },
  tests: {
    "/pipeline.test.js": `import { mapear, filtrar, primeros } from "./pipeline";

function* naturales() {
  let n = 1;
  while (true) yield n++;
}

describe("pipeline perezoso", () => {
  test("mapear transforma cada valor", () => {
    expect([...mapear([1, 2, 3], (x) => x * 2)]).toEqual([2, 4, 6]);
  });

  test("filtrar deja pasar solo lo que cumple", () => {
    expect([...filtrar(new Set([1, 2, 3, 4]), (x) => x % 2 === 0)]).toEqual([2, 4]);
  });

  test("primeros toma como mucho n", () => {
    expect([...primeros([1, 2, 3], 2)]).toEqual([1, 2]);
    expect([...primeros([1], 5)]).toEqual([1]);
    expect([...primeros([1, 2], 0)]).toEqual([]);
  });

  test("se pueden encadenar sobre una secuencia infinita", () => {
    const cuadradosPares = mapear(
      filtrar(naturales(), (n) => n % 2 === 0),
      (n) => n * n,
    );
    expect([...primeros(cuadradosPares, 3)]).toEqual([4, 16, 36]);
  });

  test("no pide más valores de los necesarios", () => {
    let pedidos = 0;
    function* contador() {
      let n = 1;
      while (true) {
        pedidos++;
        yield n++;
      }
    }
    const resultado = [...primeros(mapear(contador(), (x) => x + 1), 3)];
    expect(resultado).toEqual([2, 3, 4]);
    expect(pedidos).toBe(3);
  });
});
`,
  },
  solution: {
    "/pipeline.js": `export function* mapear(iterable, fn) {
  for (const x of iterable) yield fn(x);
}

export function* filtrar(iterable, pred) {
  for (const x of iterable) {
    if (pred(x)) yield x;
  }
}

export function* primeros(iterable, n) {
  if (n <= 0) return;
  let tomados = 0;
  for (const x of iterable) {
    yield x;
    tomados++;
    if (tomados >= n) return;
  }
}
`,
  },
  hints: [
    "Cada función es un function* que recorre el iterable con for...of y hace yield de lo que corresponda: nada de construir arrays intermedios.",
    "En primeros, haz yield, cuenta y detente con return al llegar a n. Si comprobaras el límite antes del yield, el for...of ya habría pedido un valor de más.",
    "Trata n <= 0 antes del bucle: no debes pedir ni un valor.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [normalizar, pickOmit, lruCache, operacionesSet, rangeTake, pipelinePerezoso];
