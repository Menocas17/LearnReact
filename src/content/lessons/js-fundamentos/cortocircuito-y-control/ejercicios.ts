import type { ExerciseDef } from "@/content/types";

export const withDefaults: ExerciseDef = {
  id: "cortocircuito-with-defaults",
  title: "Valores por defecto que respetan el 0",
  concepts: ["js.cortocircuito"],
  instructions:
    "Implementa withDefaults(options), que devuelve un objeto nuevo { timeout, retries, label, cache, theme } con estos valores por defecto: timeout 3000, retries 3, label \"sin nombre\", cache true y theme \"claro\" (theme se lee de options.ui.theme). Solo se usa el valor por defecto cuando el valor es null o undefined: 0, \"\" y false son valores legítimos. options y options.ui pueden no existir. Implementa también notify(options, message): si options.onError existe, la llama con message y devuelve su resultado; si no existe (o devuelve null/undefined), devuelve \"sin manejador\". Intenta resolverlo sin ningún if.",
  starter: {
    "/config.js": `export function withDefaults(options) {
  return {
    timeout: options.timeout || 3000,
    retries: options.retries || 3,
    label: options.label || "sin nombre",
    cache: options.cache || true,
    theme: options.ui.theme || "claro",
  };
}

export function notify(options, message) {
  return options.onError(message) || "sin manejador";
}
`,
  },
  tests: {
    "/config.test.js": `import { withDefaults, notify } from "./config";

const DEFAULTS = {
  timeout: 3000,
  retries: 3,
  label: "sin nombre",
  cache: true,
  theme: "claro",
};

describe("withDefaults", () => {
  test("rellena todo si no hay opciones", () => {
    expect(withDefaults()).toEqual(DEFAULTS);
    expect(withDefaults(null)).toEqual(DEFAULTS);
    expect(withDefaults({})).toEqual(DEFAULTS);
  });

  test("respeta 0, cadena vacía y false", () => {
    expect(withDefaults({ timeout: 0, retries: 0, label: "", cache: false })).toEqual({
      timeout: 0,
      retries: 0,
      label: "",
      cache: false,
      theme: "claro",
    });
  });

  test("rellena null y undefined explícitos", () => {
    expect(withDefaults({ timeout: null, label: undefined, cache: null })).toEqual(DEFAULTS);
  });

  test("lee theme de ui aunque ui no exista", () => {
    expect(withDefaults({ ui: { theme: "oscuro" } }).theme).toBe("oscuro");
    expect(withDefaults({ ui: {} }).theme).toBe("claro");
    expect(withDefaults({ ui: null }).theme).toBe("claro");
    expect(withDefaults({ ui: { theme: "" } }).theme).toBe("");
  });

  test("no muta el objeto recibido", () => {
    const options = { timeout: 0 };
    withDefaults(options);
    expect(options).toEqual({ timeout: 0 });
  });
});

describe("notify", () => {
  test("llama a onError con el mensaje", () => {
    const received = [];
    const result = notify(
      {
        onError: (m) => {
          received.push(m);
          return "avisado";
        },
      },
      "falló",
    );
    expect(received).toEqual(["falló"]);
    expect(result).toBe("avisado");
  });

  test("respeta resultados falsy que no son null/undefined", () => {
    expect(notify({ onError: () => 0 }, "x")).toBe(0);
    expect(notify({ onError: () => false }, "x")).toBe(false);
  });

  test("sin manejador no lanza", () => {
    expect(notify({}, "x")).toBe("sin manejador");
    expect(notify(undefined, "x")).toBe("sin manejador");
    expect(notify({ onError: () => undefined }, "x")).toBe("sin manejador");
  });
});
`,
  },
  solution: {
    "/config.js": `export function withDefaults(options) {
  return {
    timeout: options?.timeout ?? 3000,
    retries: options?.retries ?? 3,
    label: options?.label ?? "sin nombre",
    cache: options?.cache ?? true,
    theme: options?.ui?.theme ?? "claro",
  };
}

export function notify(options, message) {
  return options?.onError?.(message) ?? "sin manejador";
}
`,
  },
  hints: [
    "|| descarta cualquier valor falsy (0, \"\", false, NaN…). ¿Qué operador descarta solo null y undefined?",
    "options puede ser undefined: options.timeout lanzaría un TypeError. Usa ?. en cada acceso que pueda fallar, también en options?.ui?.theme.",
    "Para llamar a una función que puede no existir, usa ?.() después del nombre: options?.onError?.(message).",
  ],
};

export const guardClauses: ExerciseDef = {
  id: "control-guard-clauses",
  title: "De ifs anidados a guard clauses",
  concepts: ["js.control-flujo", "js.cortocircuito"],
  instructions:
    "shippingCost(order) tiene bugs y es difícil de leer. Reescríbela con guard clauses (returns tempranos), un switch y for...of para que cumpla esta especificación, en este orden: 1) si order es null o undefined, devuelve null; 2) si order.status es \"cancelled\", devuelve 0; 3) si no hay items (no existe o está vacío), devuelve 0; 4) si el subtotal (suma de price * qty) es 100 o más, el envío es gratis (0); 5) el costo base depende de order.country: \"ES\" 5; \"MX\", \"AR\" y \"CO\" 10; \"US\" 15; cualquier otro, 25; 6) si order.express es true, el costo se duplica.",
  starter: {
    "/shipping.js": `export function shippingCost(order) {
  if (order) {
    if (order.status != "cancelled") {
      if (order.items.length) {
        let subtotal = 0;
        for (const i in order.items) {
          subtotal += order.items[i].price * order.items[i].qty;
        }
        if (subtotal > 100) {
          return 0;
        } else {
          let cost = 25;
          if (order.country == "ES") {
            cost = 5;
          } else {
            if (order.country == "MX" || order.country == "AR") {
              cost = 10;
            } else {
              if (order.country == "US") cost = 15;
            }
          }
          return order.express ? cost * 2 : cost;
        }
      } else {
        return 0;
      }
    } else {
      return 0;
    }
  }
  return null;
}
`,
  },
  tests: {
    "/shipping.test.js": `import { shippingCost } from "./shipping";

const item = (price, qty = 1) => ({ price, qty });

describe("shippingCost", () => {
  test("sin pedido devuelve null", () => {
    expect(shippingCost(null)).toBe(null);
    expect(shippingCost(undefined)).toBe(null);
  });

  test("pedidos cancelados no pagan envío", () => {
    expect(shippingCost({ status: "cancelled", country: "US", items: [item(10)] })).toBe(0);
  });

  test("sin items no paga envío (aunque falte la propiedad)", () => {
    expect(shippingCost({ country: "ES", items: [] })).toBe(0);
    expect(shippingCost({ country: "ES" })).toBe(0);
  });

  test("envío gratis desde 100 (incluido)", () => {
    expect(shippingCost({ country: "US", items: [item(50, 2)] })).toBe(0);
    expect(shippingCost({ country: "US", items: [item(60), item(40)] })).toBe(0);
    expect(shippingCost({ country: "US", items: [item(99.5)] })).toBe(15);
  });

  test("costo base por país", () => {
    const cost = (country) => shippingCost({ country, items: [item(10)] });
    expect(cost("ES")).toBe(5);
    expect(cost("MX")).toBe(10);
    expect(cost("AR")).toBe(10);
    expect(cost("CO")).toBe(10);
    expect(cost("US")).toBe(15);
    expect(cost("FR")).toBe(25);
    expect(cost(undefined)).toBe(25);
  });

  test("express duplica el costo", () => {
    expect(shippingCost({ country: "CO", express: true, items: [item(10)] })).toBe(20);
    expect(shippingCost({ country: "ES", express: true, items: [item(200)] })).toBe(0);
  });
});
`,
  },
  solution: {
    "/shipping.js": `function baseCost(country) {
  switch (country) {
    case "ES":
      return 5;
    case "MX":
    case "AR":
    case "CO":
      return 10;
    case "US":
      return 15;
    default:
      return 25;
  }
}

export function shippingCost(order) {
  if (order == null) return null;
  if (order.status === "cancelled") return 0;
  if (!order.items?.length) return 0;

  let subtotal = 0;
  for (const { price, qty } of order.items) {
    subtotal += price * qty;
  }
  if (subtotal >= 100) return 0;

  const cost = baseCost(order.country);
  return order.express ? cost * 2 : cost;
}
`,
  },
  hints: [
    "Empieza por los casos que terminan pronto: cada condición de la especificación que devuelve algo fijo es un if con return al principio de la función.",
    "order.items puede no existir: order.items?.length es undefined en ese caso, y !undefined es true.",
    "En el switch, varios case seguidos sin código entre ellos comparten el mismo bloque (fallthrough intencionado). Si cada case hace return, no necesitas break.",
  ],
};


export const leerRespuesta: ExerciseDef = {
  id: "cortocircuito-leer-respuesta",
  title: "Leer una respuesta de API sin romper nada",
  concepts: ["js.cortocircuito"],
  instructions:
    "Una API devuelve respuestas con muchos campos opcionales, y la UI se rompe cuando falta alguno. Implementa readProfile(response) que devuelva { name, city, followers, lastPost, theme }. name sale de response.data.user.name (por defecto \"Anónimo\" solo si es null/undefined: un string vacío se respeta); city, de response.data.user.address.city (por defecto \"—\"); followers, de response.data.user.stats.followers (por defecto 0); lastPost, el title del último elemento de response.data.user.posts (por defecto null) y theme, de response.data.user.settings.theme (por defecto \"claro\"). response, y cualquier nivel intermedio, pueden ser null o undefined. Implementa también callIfFunction(maybeFn, ...args): llama a maybeFn con args si es una función y devuelve su resultado; si es null o undefined devuelve undefined; si es de otro tipo (un string, por ejemplo) lanza el TypeError normal de JavaScript, sin esconderlo.",
  starter: {
    "/profile.js": `export function readProfile(response) {
  const user = response.data.user;
  return {
    name: user.name || "Anónimo",
    city: user.address.city || "—",
    followers: user.stats.followers || 0,
    lastPost: user.posts[user.posts.length - 1].title,
    theme: user.settings.theme || "claro",
  };
}

export function callIfFunction(maybeFn, ...args) {
  return maybeFn(...args);
}
`,
  },
  tests: {
    "/profile.test.js": `import { callIfFunction, readProfile } from "./profile";

const full = () => ({
  data: {
    user: {
      name: "Ana",
      address: { city: "Lima" },
      stats: { followers: 120 },
      posts: [{ title: "Primero" }, { title: "Último" }],
      settings: { theme: "oscuro" },
    },
  },
});

describe("readProfile", () => {
  test("respuesta completa", () => {
    expect(readProfile(full())).toEqual({
      name: "Ana",
      city: "Lima",
      followers: 120,
      lastPost: "Último",
      theme: "oscuro",
    });
  });

  test("valores por defecto cuando falta todo", () => {
    const defaults = {
      name: "Anónimo",
      city: "—",
      followers: 0,
      lastPost: null,
      theme: "claro",
    };
    expect(readProfile(undefined)).toEqual(defaults);
    expect(readProfile(null)).toEqual(defaults);
    expect(readProfile({})).toEqual(defaults);
    expect(readProfile({ data: { user: null } })).toEqual(defaults);
    expect(readProfile({ data: { user: { posts: [] } } })).toEqual(defaults);
  });

  test("0 y \\"\\" son valores legítimos", () => {
    const res = full();
    res.data.user.name = "";
    res.data.user.stats.followers = 0;
    res.data.user.address.city = "";
    const profile = readProfile(res);
    expect(profile.name).toBe("");
    expect(profile.followers).toBe(0);
    expect(profile.city).toBe("");
  });

  test("niveles intermedios nulos no explotan", () => {
    const res = full();
    res.data.user.address = null;
    res.data.user.stats = undefined;
    const profile = readProfile(res);
    expect(profile.city).toBe("—");
    expect(profile.followers).toBe(0);
  });
});

describe("callIfFunction", () => {
  test("llama a la función con los argumentos", () => {
    expect(callIfFunction((a, b) => a + b, 2, 3)).toBe(5);
  });

  test("null y undefined devuelven undefined", () => {
    expect(callIfFunction(null)).toBeUndefined();
    expect(callIfFunction(undefined, 1)).toBeUndefined();
  });

  test("otros tipos no se esconden", () => {
    expect(() => callIfFunction("hola")).toThrow(TypeError);
  });
});
`,
  },
  solution: {
    "/profile.js": `export function readProfile(response) {
  const user = response?.data?.user;
  return {
    name: user?.name ?? "Anónimo",
    city: user?.address?.city ?? "—",
    followers: user?.stats?.followers ?? 0,
    lastPost: user?.posts?.at(-1)?.title ?? null,
    theme: user?.settings?.theme ?? "claro",
  };
}

export function callIfFunction(maybeFn, ...args) {
  return maybeFn?.(...args);
}
`,
  },
  hints: [
    "El starter tiene dos fallos: || descarta 0 y \"\" (que sí son válidos) y el acceso sin ?. lanza TypeError en cuanto un nivel falta.",
    "Extrae `const user = response?.data?.user;` una vez y reutilízalo: cada lectura es user?.campo ?? valorPorDefecto.",
    "Para el último elemento usa at(-1) con ?. (posts?.at(-1)?.title), no posts[posts.length - 1], que revienta si posts no existe y no cubre [] bien.",
    "maybeFn?.(…) solo protege de null/undefined: con un string sigue lanzando TypeError, justo lo que piden los tests.",
  ],
};

export const buscarYRecorrer: ExerciseDef = {
  id: "control-buscar-y-recorrer",
  title: "Recorrer, buscar y paginar",
  concepts: ["js.control-flujo", "js.coercion"],
  instructions:
    "Tres tareas de control de flujo. findCell(grid, target): recorre una matriz (array de filas) y devuelve { row, col } de la primera celda === target, o null; sal en cuanto la encuentres (un return, no seguir recorriendo). sumOwn(obj): suma los valores numéricos de las propiedades PROPIAS de obj, ignorando las heredadas y las que no sean number (un for...in sin protección suma las heredadas). collectAll(getPage): getPage(n) devuelve { items, hasMore } para la página n (empezando en 1); recoge los items de todas las páginas con un do...while, pidiendo siempre al menos la primera, y devuelve un array con todo en orden.",
  starter: {
    "/recorrer.js": `export function findCell(grid, target) {
  let found = null;
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col] == target) found = { row, col };
    }
  }
  return found;
}

export function sumOwn(obj) {
  let total = 0;
  for (const key in obj) {
    total += obj[key];
  }
  return total;
}

export function collectAll(getPage) {
  return getPage(1).items;
}
`,
  },
  tests: {
    "/recorrer.test.js": `import { collectAll, findCell, sumOwn } from "./recorrer";

describe("findCell", () => {
  const grid = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 5, 9],
  ];

  test("encuentra la PRIMERA coincidencia", () => {
    expect(findCell(grid, 5)).toEqual({ row: 1, col: 1 });
    expect(findCell(grid, 9)).toEqual({ row: 2, col: 2 });
  });

  test("no encontrada devuelve null", () => {
    expect(findCell(grid, 10)).toBeNull();
    expect(findCell([], 1)).toBeNull();
  });

  test("compara con ===, sin convertir", () => {
    expect(findCell([["5"], [5]], 5)).toEqual({ row: 1, col: 0 });
  });

  test("deja de recorrer al encontrarla", () => {
    let reads = 0;
    const spy = [1, 2, 3].map((n) => ({
      get value() {
        reads++;
        return n;
      },
    }));
    const rows = spy.map((cell) => ({
      length: 1,
      get 0() {
        return cell.value;
      },
    }));
    findCell(rows, 1);
    expect(reads).toBe(1);
  });
});

describe("sumOwn", () => {
  test("suma números propios", () => {
    expect(sumOwn({ a: 1, b: 2, c: 3 })).toBe(6);
  });

  test("ignora lo que no es número", () => {
    expect(sumOwn({ a: 1, b: "2", c: null, d: true, e: 4 })).toBe(5);
  });

  test("ignora las propiedades heredadas", () => {
    const base = { heredada: 100 };
    const obj = Object.create(base);
    obj.propia = 5;
    expect(sumOwn(obj)).toBe(5);
  });
});

describe("collectAll", () => {
  const pages = {
    1: { items: ["a", "b"], hasMore: true },
    2: { items: ["c"], hasMore: true },
    3: { items: ["d", "e"], hasMore: false },
  };

  function counted(fn) {
    const calls = [];
    const wrapped = (n) => {
      calls.push(n);
      return fn(n);
    };
    return { wrapped, calls };
  }

  test("junta todas las páginas en orden", () => {
    const { wrapped, calls } = counted((n) => pages[n]);
    expect(collectAll(wrapped)).toEqual(["a", "b", "c", "d", "e"]);
    expect(calls).toEqual([1, 2, 3]);
  });

  test("una sola página", () => {
    const { wrapped, calls } = counted(() => ({ items: ["x"], hasMore: false }));
    expect(collectAll(wrapped)).toEqual(["x"]);
    expect(calls).toEqual([1]);
  });

  test("primera página vacía sigue pidiéndose", () => {
    const { wrapped, calls } = counted(() => ({ items: [], hasMore: false }));
    expect(collectAll(wrapped)).toEqual([]);
    expect(calls).toEqual([1]);
  });
});
`,
  },
  solution: {
    "/recorrer.js": `export function findCell(grid, target) {
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col] === target) return { row, col };
    }
  }
  return null;
}

export function sumOwn(obj) {
  let total = 0;
  for (const value of Object.values(obj)) {
    if (typeof value === "number") total += value;
  }
  return total;
}

export function collectAll(getPage) {
  const all = [];
  let page = 1;
  let hasMore;
  do {
    const result = getPage(page);
    all.push(...result.items);
    hasMore = result.hasMore;
    page++;
  } while (hasMore);
  return all;
}
`,
  },
  hints: [
    "En findCell el starter no corta: sigue recorriendo y se queda con la ÚLTIMA coincidencia, y usa == en vez de ===. Un return dentro del bucle interno resuelve las dos cosas.",
    "Object.values(obj) solo da las propiedades propias enumerables, así que ya excluye las heredadas; después filtra con typeof value === \"number\".",
    "do...while ejecuta el cuerpo antes de comprobar la condición: pide la página, acumula sus items, guarda hasMore y avanza el contador. El while (hasMore) va al final.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [withDefaults, guardClauses, leerRespuesta, buscarYRecorrer];

