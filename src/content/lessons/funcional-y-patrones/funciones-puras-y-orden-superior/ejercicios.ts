import type { ExerciseDef } from "@/content/types";

const deepFreezeHelper = `
function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}
`;

export const cartReducer: ExerciseDef = {
  id: "fp-puras-cart-reducer",
  title: "Un reducer de carrito puro",
  concepts: ["fp.funciones-puras"],
  instructions:
    "Reescribe cartReducer(state, action) para que sea puro. El estado tiene la forma { items: [{ id, name, qty }] }. Acciones: { type: \"added\", item } (si ya existe un artículo con ese id, suma las cantidades; si no, lo añade al final), { type: \"removed\", id } y { type: \"quantity_changed\", id, qty } (si qty es 0 o menos, el artículo se elimina). Cualquier otra acción devuelve el mismo estado, y los artículos que no cambian conservan su misma referencia. No puedes mutar ni el estado ni la acción: los tests los congelan.",
  starter: {
    "/cart.js": `export function cartReducer(state, action) {
  // Esta versión muta el estado. Hazla pura.
  switch (action.type) {
    case "added": {
      const existing = state.items.find((i) => i.id === action.item.id);
      if (existing) existing.qty += action.item.qty;
      else state.items.push(action.item);
      return state;
    }
    case "removed": {
      const index = state.items.findIndex((i) => i.id === action.id);
      if (index !== -1) state.items.splice(index, 1);
      return state;
    }
    case "quantity_changed": {
      const item = state.items.find((i) => i.id === action.id);
      if (item) item.qty = action.qty;
      return state;
    }
    default:
      return state;
  }
}
`,
  },
  tests: {
    "/cart.test.js": `import { cartReducer } from "./cart";
${deepFreezeHelper}
const pan = { id: "pan", name: "Pan", qty: 1 };
const leche = { id: "leche", name: "Leche", qty: 2 };
const empty = () => deepFreeze({ items: [] });
const withItems = () => deepFreeze({ items: [{ ...pan }, { ...leche }] });

describe("cartReducer", () => {
  test("added: añade un artículo nuevo al final sin mutar", () => {
    const state = withItems();
    const action = deepFreeze({ type: "added", item: { id: "sal", name: "Sal", qty: 1 } });
    const next = cartReducer(state, action);
    expect(next).not.toBe(state);
    expect(next.items.map((i) => i.id)).toEqual(["pan", "leche", "sal"]);
    expect(state.items).toHaveLength(2);
  });

  test("added: si el id ya existe suma las cantidades y deja el resto igual", () => {
    const state = withItems();
    const next = cartReducer(state, deepFreeze({ type: "added", item: { id: "leche", name: "Leche", qty: 3 } }));
    expect(next.items).toEqual([
      { id: "pan", name: "Pan", qty: 1 },
      { id: "leche", name: "Leche", qty: 5 },
    ]);
    expect(state.items[1].qty).toBe(2);
  });

  test("added: los artículos que no cambian conservan su referencia", () => {
    const state = withItems();
    const next = cartReducer(state, deepFreeze({ type: "added", item: { id: "leche", name: "Leche", qty: 1 } }));
    expect(next.items[0]).toBe(state.items[0]);
  });

  test("removed: elimina por id", () => {
    const state = withItems();
    const next = cartReducer(state, deepFreeze({ type: "removed", id: "pan" }));
    expect(next.items).toEqual([{ id: "leche", name: "Leche", qty: 2 }]);
    expect(state.items).toHaveLength(2);
  });

  test("quantity_changed: cambia la cantidad sin mutar", () => {
    const state = withItems();
    const next = cartReducer(state, deepFreeze({ type: "quantity_changed", id: "pan", qty: 7 }));
    expect(next.items[0]).toEqual({ id: "pan", name: "Pan", qty: 7 });
    expect(state.items[0].qty).toBe(1);
  });

  test("quantity_changed con qty <= 0 elimina el artículo", () => {
    const state = withItems();
    expect(cartReducer(state, deepFreeze({ type: "quantity_changed", id: "pan", qty: 0 })).items).toEqual([
      { id: "leche", name: "Leche", qty: 2 },
    ]);
    expect(cartReducer(state, deepFreeze({ type: "quantity_changed", id: "pan", qty: -1 })).items).toHaveLength(1);
  });

  test("una acción desconocida devuelve el mismo estado", () => {
    const state = empty();
    expect(cartReducer(state, deepFreeze({ type: "otra" }))).toBe(state);
  });

  test("es determinista: llamarlo dos veces da el mismo resultado", () => {
    const state = empty();
    const action = deepFreeze({ type: "added", item: { id: "pan", name: "Pan", qty: 1 } });
    expect(cartReducer(state, action)).toEqual(cartReducer(state, action));
    expect(cartReducer(state, action).items).toHaveLength(1);
  });
});
`,
  },
  solution: {
    "/cart.js": `export function cartReducer(state, action) {
  switch (action.type) {
    case "added": {
      const exists = state.items.some((i) => i.id === action.item.id);
      if (exists) {
        return {
          ...state,
          items: state.items.map((i) => (i.id === action.item.id ? { ...i, qty: i.qty + action.item.qty } : i)),
        };
      }
      return { ...state, items: [...state.items, action.item] };
    }
    case "removed":
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    case "quantity_changed": {
      if (action.qty <= 0) {
        return { ...state, items: state.items.filter((i) => i.id !== action.id) };
      }
      return {
        ...state,
        items: state.items.map((i) => (i.id === action.id ? { ...i, qty: action.qty } : i)),
      };
    }
    default:
      return state;
  }
}
`,
  },
  hints: [
    "Los métodos que devuelven un array nuevo (map, filter, concat, spread) son tus aliados; push, splice y la asignación a una propiedad ya existente, no.",
    "Para cambiar un solo elemento: items.map((i) => (i.id === id ? { ...i, qty } : i)). El resto se queda con su misma referencia.",
    "Cada caso devuelve un objeto nuevo: { ...state, items: ... }.",
  ],
};

export const sortBy: ExerciseDef = {
  id: "fp-puras-sort-by",
  title: "sortBy sin mutar",
  concepts: ["fp.funciones-puras", "fp.orden-superior"],
  instructions:
    "Implementa sortBy(list, keyFn, order = \"asc\"): devuelve un array NUEVO ordenado según la clave que devuelve keyFn(item). Debe comparar las claves con < y > (valen números y cadenas) y ser estable: los elementos con la misma clave conservan su orden relativo. Con order = \"desc\" invierte el orden de las claves, pero los empates siguen en su orden original. No puede modificar el array recibido (los tests lo congelan).",
  starter: {
    "/sortBy.js": `export function sortBy(list, keyFn, order = "asc") {
  // Esta versión ordena el array original. Ordena una copia.
  const sign = order === "desc" ? -1 : 1;
  return list.sort((a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    return ka < kb ? -sign : ka > kb ? sign : 0;
  });
}
`,
  },
  tests: {
    "/sortBy.test.js": `import { sortBy } from "./sortBy";

const tasks = () =>
  Object.freeze([
    Object.freeze({ id: 1, title: "Tests", priority: 2 }),
    Object.freeze({ id: 2, title: "Deploy", priority: 1 }),
    Object.freeze({ id: 3, title: "Docs", priority: 2 }),
    Object.freeze({ id: 4, title: "Bug", priority: 1 }),
  ]);

describe("sortBy", () => {
  test("ordena ascendente por la clave", () => {
    const result = sortBy(tasks(), (t) => t.priority);
    expect(result.map((t) => t.id)).toEqual([2, 4, 1, 3]);
  });

  test("devuelve un array nuevo y no muta el original", () => {
    const list = tasks();
    const result = sortBy(list, (t) => t.title);
    expect(result).not.toBe(list);
    expect(list.map((t) => t.id)).toEqual([1, 2, 3, 4]);
    expect(result.map((t) => t.title)).toEqual(["Bug", "Deploy", "Docs", "Tests"]);
  });

  test("desc invierte las claves pero respeta el orden de los empates", () => {
    const result = sortBy(tasks(), (t) => t.priority, "desc");
    expect(result.map((t) => t.id)).toEqual([1, 3, 2, 4]);
  });

  test("compara números como números (10 va después de 9)", () => {
    expect(sortBy([10, 9, 80, 1], (n) => n)).toEqual([1, 9, 10, 80]);
  });

  test("un array vacío da un array vacío", () => {
    expect(sortBy([], (x) => x)).toEqual([]);
  });
});
`,
  },
  solution: {
    "/sortBy.js": `export function sortBy(list, keyFn, order = "asc") {
  const sign = order === "desc" ? -1 : 1;
  return [...list].sort((a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    return ka < kb ? -sign : ka > kb ? sign : 0;
  });
}
`,
  },
  hints: [
    "sort ordena en el sitio. Si lo llamas sobre una copia ([...list] o list.slice()), el original queda intacto.",
    "Si prefieres un método que ya devuelva una copia, existe Array.prototype.toSorted.",
    "La estabilidad la garantiza el motor: devuelve 0 en los empates y no hagas nada más.",
  ],
};

export const groupBy: ExerciseDef = {
  id: "fp-orden-superior-group-by",
  title: "groupBy con reduce",
  concepts: ["fp.orden-superior"],
  instructions:
    "Implementa groupBy(items, keyFn): devuelve un objeto cuyas claves son los valores que devuelve keyFn(item, index) y cuyos valores son arrays con los elementos de esa clave, en el orden original. Úsalo con reduce. Cuidado: la clave puede ser una cadena como \"constructor\" o \"toString\", que un objeto literal ya tiene heredadas. No debes mutar el array recibido.",
  starter: {
    "/groupBy.js": `export function groupBy(items, keyFn) {
  return items.reduce((groups, item, index) => {
    const key = keyFn(item, index);
    groups[key] ??= [];
    groups[key].push(item);
    return groups;
  }, {});
}
`,
  },
  tests: {
    "/groupBy.test.js": `import { groupBy } from "./groupBy";

describe("groupBy", () => {
  test("agrupa por la clave manteniendo el orden", () => {
    const words = ["manzana", "pera", "melón", "piña", "mango"];
    expect(groupBy(words, (w) => w[0])).toEqual({
      m: ["manzana", "melón", "mango"],
      p: ["pera", "piña"],
    });
  });

  test("keyFn recibe también el índice", () => {
    expect(groupBy(["a", "b", "c", "d"], (_, i) => (i % 2 === 0 ? "par" : "impar"))).toEqual({
      par: ["a", "c"],
      impar: ["b", "d"],
    });
  });

  test("un array vacío da un objeto vacío", () => {
    expect(groupBy([], (x) => x)).toEqual({});
  });

  test("no muta la entrada", () => {
    const input = Object.freeze([1, 2, 3, 4]);
    expect(groupBy(input, (n) => String(n % 2))).toEqual({ "1": [1, 3], "0": [2, 4] });
  });

  test("funciona con claves que coinciden con propiedades heredadas", () => {
    const result = groupBy(["constructor", "toString", "constructor"], (s) => s);
    expect(Array.isArray(result.constructor)).toBe(true);
    expect(result.constructor).toEqual(["constructor", "constructor"]);
    expect(result.toString).toEqual(["toString"]);
  });
});
`,
  },
  solution: {
    "/groupBy.js": `export function groupBy(items, keyFn) {
  return items.reduce((groups, item, index) => {
    const key = keyFn(item, index);
    if (!Object.hasOwn(groups, key)) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {});
}
`,
  },
  hints: [
    "En un objeto literal, groups[\"constructor\"] no es undefined: es la función Object heredada.",
    "Pregunta por propiedades propias con Object.hasOwn(groups, key) en lugar de comprobar el valor.",
    "El acumulador del reduce se crea dentro de la llamada, así que mutarlo es una mutación local: sigue siendo una función pura.",
  ],
};

export const countCalls: ExerciseDef = {
  id: "fp-orden-superior-count-calls",
  title: "Una función que envuelve funciones",
  concepts: ["fp.orden-superior"],
  instructions:
    "Implementa countCalls(fn): devuelve una función que hace exactamente lo mismo que fn (mismos argumentos, mismo valor de retorno, mismo this; si fn lanza, la llamada también cuenta y el error se propaga), pero que además lleva la cuenta: tiene una propiedad calls con el número de veces que se ha llamado y un método reset() que la pone a 0. Cada llamada a countCalls crea un contador independiente.",
  starter: {
    "/countCalls.js": `export function countCalls(fn) {
  // Devuelve algo que haga lo mismo que fn pero cuente las llamadas.
  return fn;
}
`,
  },
  tests: {
    "/countCalls.test.js": `import { countCalls } from "./countCalls";

describe("countCalls", () => {
  test("se comporta como la función original", () => {
    const sum = countCalls((a, b) => a + b);
    expect(sum(2, 3)).toBe(5);
    expect(sum(10, 5)).toBe(15);
  });

  test("calls empieza en 0 y cuenta cada llamada", () => {
    const f = countCalls(() => "x");
    expect(f.calls).toBe(0);
    f();
    f();
    f();
    expect(f.calls).toBe(3);
  });

  test("reset vuelve a poner la cuenta a 0", () => {
    const f = countCalls((n) => n);
    f(1);
    f(2);
    f.reset();
    expect(f.calls).toBe(0);
    f(3);
    expect(f.calls).toBe(1);
  });

  test("conserva this", () => {
    const obj = { factor: 3, mult: countCalls(function (n) { return this.factor * n; }) };
    expect(obj.mult(4)).toBe(12);
    expect(obj.mult.calls).toBe(1);
  });

  test("pasa todos los argumentos", () => {
    const f = countCalls((...args) => args.length);
    expect(f(1, 2, 3, 4)).toBe(4);
  });

  test("cada contador es independiente", () => {
    const a = countCalls(() => 1);
    const b = countCalls(() => 2);
    a();
    a();
    b();
    expect(a.calls).toBe(2);
    expect(b.calls).toBe(1);
  });

  test("si fn lanza, la llamada cuenta y el error se propaga", () => {
    const f = countCalls(() => {
      throw new Error("boom");
    });
    expect(() => f()).toThrow("boom");
    expect(f.calls).toBe(1);
  });
});
`,
  },
  solution: {
    "/countCalls.js": `export function countCalls(fn) {
  function wrapper(...args) {
    wrapper.calls++;
    return fn.apply(this, args);
  }
  wrapper.calls = 0;
  wrapper.reset = () => {
    wrapper.calls = 0;
  };
  return wrapper;
}
`,
  },
  hints: [
    "Las funciones son objetos: puedes colgarles propiedades (wrapper.calls = 0).",
    "Para pasar this y los argumentos tal cual, usa una función normal (no flecha) con ...args y fn.apply(this, args).",
    "Incrementa la cuenta antes de llamar a fn: así también cuenta si fn lanza.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cartReducer, sortBy, groupBy, countCalls];
