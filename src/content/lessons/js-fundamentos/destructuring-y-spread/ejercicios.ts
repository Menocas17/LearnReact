import type { ExerciseDef } from "@/content/types";

export const mergeConfig: ExerciseDef = {
  id: "spread-merge-config",
  title: "mergeConfig(defaults, overrides)",
  concepts: ["js.spread-rest", "js.destructuring"],
  instructions:
    "Implementa mergeConfig(defaults, overrides) que devuelva un objeto nuevo con la configuración combinada. Reglas: (1) las claves de overrides pisan a las de defaults; (2) una clave cuyo valor en overrides es undefined se ignora (no borra el valor por defecto), pero null sí se respeta; (3) si en ambos lados el valor es un objeto plano (no array ni null), se combinan un nivel: { ...seccionPorDefecto, ...seccionOverride }, aplicando también la regla 2 dentro de la sección; (4) overrides puede ser undefined o null; (5) no mutes ninguno de los dos argumentos.",
  starter: {
    "/mergeConfig.js": `export function mergeConfig(defaults, overrides) {
  // Tu código aquí
  return { ...defaults, ...overrides };
}
`,
  },
  tests: {
    "/mergeConfig.test.js": `import { mergeConfig } from "./mergeConfig";

const defaults = {
  retries: 3,
  verbose: false,
  theme: { color: "blue", size: "md" },
  tags: ["base"],
};

describe("mergeConfig", () => {
  test("las claves de overrides pisan a las de defaults", () => {
    expect(mergeConfig(defaults, { retries: 5 })).toEqual({
      retries: 5,
      verbose: false,
      theme: { color: "blue", size: "md" },
      tags: ["base"],
    });
  });

  test("undefined no borra el valor por defecto, null sí se respeta", () => {
    const result = mergeConfig(defaults, { retries: undefined, verbose: null });
    expect(result.retries).toBe(3);
    expect(result.verbose).toBe(null);
  });

  test("combina las secciones anidadas un nivel", () => {
    const result = mergeConfig(defaults, { theme: { color: "red" } });
    expect(result.theme).toEqual({ color: "red", size: "md" });
  });

  test("ignora undefined también dentro de una sección", () => {
    const result = mergeConfig(defaults, { theme: { color: undefined, size: "lg" } });
    expect(result.theme).toEqual({ color: "blue", size: "lg" });
  });

  test("los arrays se reemplazan, no se combinan", () => {
    expect(mergeConfig(defaults, { tags: ["x"] }).tags).toEqual(["x"]);
  });

  test("acepta overrides undefined o null", () => {
    expect(mergeConfig(defaults)).toEqual(defaults);
    expect(mergeConfig(defaults, null)).toEqual(defaults);
  });

  test("no muta los argumentos", () => {
    const overrides = { theme: { color: "red" } };
    const result = mergeConfig(defaults, overrides);
    expect(result).not.toBe(defaults);
    expect(defaults.theme).toEqual({ color: "blue", size: "md" });
    expect(overrides).toEqual({ theme: { color: "red" } });
  });
});
`,
  },
  solution: {
    "/mergeConfig.js": `function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function withoutUndefined(obj) {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) out[key] = value;
  }
  return out;
}

export function mergeConfig(defaults, overrides) {
  const result = { ...defaults };
  for (const [key, value] of Object.entries(withoutUndefined(overrides ?? {}))) {
    result[key] =
      isPlainObject(value) && isPlainObject(defaults[key])
        ? { ...defaults[key], ...withoutUndefined(value) }
        : value;
  }
  return result;
}
`,
  },
  hints: [
    "{ ...defaults, ...overrides } casi funciona, pero tiene dos problemas: una propiedad con valor undefined también se copia (y pisa el valor por defecto), y una sección anidada de overrides reemplaza entera a la de defaults.",
    "Escribe una función auxiliar que devuelva una copia del objeto sin las claves cuyo valor es undefined, y úsala antes de hacer spread.",
    "Object.entries(null) lanza TypeError, aunque { ...null } no falle. Normaliza overrides con ?? {} antes de recorrerlo.",
  ],
};

export const splitProps: ExerciseDef = {
  id: "destructuring-split-props",
  title: "splitProps y getButtonProps",
  concepts: ["js.destructuring", "js.spread-rest"],
  instructions:
    "Implementa dos funciones como las que usan las librerías de componentes. splitProps(props, keys) devuelve un array [picked, rest]: picked con solo las claves de keys que existen en props y rest con todas las demás; no debe mutar props. getButtonProps(options) recibe las props de un botón y devuelve las props finales para el <button>: variant (por defecto \"primary\") y size (por defecto \"md\") no se pasan al DOM; className es \"btn btn-<variant> btn-<size>\" seguido del className del padre si lo hay; el resto de props se pasan tal cual. Debe funcionar si se llama sin argumentos.",
  starter: {
    "/props.js": `export function splitProps(props, keys) {
  // Tu código aquí
  return [{}, props];
}

export function getButtonProps(options) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/props.test.js": `import { getButtonProps, splitProps } from "./props";

describe("splitProps", () => {
  test("separa las claves pedidas del resto", () => {
    const onClick = () => {};
    const [picked, rest] = splitProps(
      { id: "a", title: "Hola", onClick, disabled: true },
      ["title", "disabled"],
    );
    expect(picked).toEqual({ title: "Hola", disabled: true });
    expect(rest).toEqual({ id: "a", onClick });
  });

  test("ignora claves que no existen en props", () => {
    const [picked, rest] = splitProps({ a: 1 }, ["b"]);
    expect(picked).toEqual({});
    expect(rest).toEqual({ a: 1 });
  });

  test("conserva claves presentes aunque valgan undefined", () => {
    const [picked] = splitProps({ a: undefined }, ["a"]);
    expect("a" in picked).toBe(true);
  });

  test("no muta props y devuelve objetos nuevos", () => {
    const props = { a: 1, b: 2 };
    const [, rest] = splitProps(props, ["a"]);
    expect(props).toEqual({ a: 1, b: 2 });
    expect(rest).not.toBe(props);
  });
});

describe("getButtonProps", () => {
  test("funciona sin argumentos", () => {
    expect(getButtonProps()).toEqual({ className: "btn btn-primary btn-md" });
  });

  test("usa variant y size sin pasarlos al DOM", () => {
    expect(getButtonProps({ variant: "danger", size: "sm" })).toEqual({
      className: "btn btn-danger btn-sm",
    });
  });

  test("undefined activa los valores por defecto", () => {
    expect(getButtonProps({ variant: undefined }).className).toBe("btn btn-primary btn-md");
  });

  test("añade el className del padre en vez de perderlo", () => {
    expect(getButtonProps({ className: "w-full" }).className).toBe(
      "btn btn-primary btn-md w-full",
    );
  });

  test("pasa el resto de props tal cual", () => {
    const onClick = () => {};
    const result = getButtonProps({ onClick, type: "submit", "aria-label": "Guardar" });
    expect(result.onClick).toBe(onClick);
    expect(result.type).toBe("submit");
    expect(result["aria-label"]).toBe("Guardar");
  });
});
`,
  },
  solution: {
    "/props.js": `export function splitProps(props, keys) {
  const picked = {};
  let rest = { ...props };
  for (const key of keys) {
    if (Object.hasOwn(rest, key)) {
      const { [key]: value, ...others } = rest;
      picked[key] = value;
      rest = others;
    }
  }
  return [picked, rest];
}

export function getButtonProps({ variant = "primary", size = "md", className, ...rest } = {}) {
  const classes = ["btn", "btn-" + variant, "btn-" + size];
  if (className) classes.push(className);
  return { ...rest, className: classes.join(" ") };
}
`,
  },
  hints: [
    "En splitProps puedes usar destructuring con clave calculada y rest: const { [key]: value, ...others } = obj saca una clave dinámica y deja el resto en others.",
    "Para saber si una clave existe aunque valga undefined, usa Object.hasOwn(obj, key) en vez de comparar con undefined (key in obj también encuentra las claves heredadas, como toString).",
    "En getButtonProps destructura en la firma: ({ variant = \"primary\", size = \"md\", className, ...rest } = {}). El = {} final es lo que permite llamarla sin argumentos.",
  ],
};


export const parsearOpciones: ExerciseDef = {
  id: "destructuring-parsear-opciones",
  title: "Destructuring en parámetros, arrays y rest",
  concepts: ["js.destructuring", "js.spread-rest"],
  instructions:
    "Implementa tres funciones apoyándote en destructuring. normalizeListOptions(options) devuelve { page, pageSize, sort, filters, offset }: page vale 1 por defecto, pageSize 20, sort \"name\"; todas las demás propiedades de options van a filters (un objeto nuevo). Debe funcionar sin argumentos, y un valor null (por ejemplo { page: null }) se trata como ausente. Además, page nunca baja de 1, pageSize se limita al rango [1, 100] y offset es (page - 1) * pageSize. parseCoords(text) recibe \"40.4, -3.7\" (latitud y longitud separadas por coma) y devuelve { lat, lng } con números, o null si el texto no tiene exactamente dos números finitos. headAndTail(list) devuelve { head, tail }: el primer elemento y el resto (head es undefined y tail [] si la lista está vacía); no muta list.",
  starter: {
    "/opciones.js": `export function normalizeListOptions(options) {
  const page = options.page || 1;
  const pageSize = options.pageSize || 20;
  return { page, pageSize, sort: options.sort || "name", filters: options, offset: page * pageSize };
}

export function parseCoords(text) {
  const parts = text.split(",");
  return { lat: parts[0], lng: parts[1] };
}

export function headAndTail(list) {
  return { head: list[0], tail: list.splice(1) };
}
`,
  },
  tests: {
    "/opciones.test.js": `import { headAndTail, normalizeListOptions, parseCoords } from "./opciones";

describe("normalizeListOptions", () => {
  test("sin argumentos", () => {
    expect(normalizeListOptions()).toEqual({
      page: 1,
      pageSize: 20,
      sort: "name",
      filters: {},
      offset: 0,
    });
  });

  test("el resto de propiedades van a filters", () => {
    const result = normalizeListOptions({ page: 3, pageSize: 10, status: "open", q: "ana" });
    expect(result.filters).toEqual({ status: "open", q: "ana" });
    expect(result.page).toBe(3);
    expect(result.offset).toBe(20);
    expect(result).not.toHaveProperty("status");
  });

  test("null cuenta como ausente", () => {
    const result = normalizeListOptions({ page: null, pageSize: null, sort: null });
    expect(result).toMatchObject({ page: 1, pageSize: 20, sort: "name" });
  });

  test("límites", () => {
    expect(normalizeListOptions({ page: 0 }).page).toBe(1);
    expect(normalizeListOptions({ page: -4 }).page).toBe(1);
    expect(normalizeListOptions({ pageSize: 1000 }).pageSize).toBe(100);
    expect(normalizeListOptions({ pageSize: 0 }).pageSize).toBe(1);
  });

  test("no comparte ni muta el objeto de entrada", () => {
    const input = { page: 2, tag: "x" };
    const result = normalizeListOptions(input);
    expect(result.filters).not.toBe(input);
    expect(input).toEqual({ page: 2, tag: "x" });
  });
});

describe("parseCoords", () => {
  test("coordenadas válidas", () => {
    expect(parseCoords("40.4, -3.7")).toEqual({ lat: 40.4, lng: -3.7 });
    expect(parseCoords("0,0")).toEqual({ lat: 0, lng: 0 });
  });

  test("inválidas", () => {
    expect(parseCoords("40.4")).toBeNull();
    expect(parseCoords("1,2,3")).toBeNull();
    expect(parseCoords("a,b")).toBeNull();
    expect(parseCoords("")).toBeNull();
    expect(parseCoords("1,")).toBeNull();
  });
});

describe("headAndTail", () => {
  test("separa el primero", () => {
    expect(headAndTail([1, 2, 3])).toEqual({ head: 1, tail: [2, 3] });
    expect(headAndTail([1])).toEqual({ head: 1, tail: [] });
  });

  test("lista vacía", () => {
    const { head, tail } = headAndTail([]);
    expect(head).toBeUndefined();
    expect(tail).toEqual([]);
  });

  test("no muta", () => {
    const list = [1, 2, 3];
    headAndTail(list);
    expect(list).toEqual([1, 2, 3]);
  });
});
`,
  },
  solution: {
    "/opciones.js": `export function normalizeListOptions({
  page = 1,
  pageSize = 20,
  sort = "name",
  ...filters
} = {}) {
  const safePage = Math.max(1, page ?? 1);
  const safeSize = Math.min(100, Math.max(1, pageSize ?? 20));
  return {
    page: safePage,
    pageSize: safeSize,
    sort: sort ?? "name",
    filters,
    offset: (safePage - 1) * safeSize,
  };
}

export function parseCoords(text) {
  const parts = text.split(",");
  if (parts.length !== 2) return null;
  const [lat, lng] = parts.map((part) => (part.trim() === "" ? NaN : Number(part)));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

export function headAndTail(list) {
  const [head, ...tail] = list;
  return { head, tail };
}
`,
  },
  hints: [
    "El destructuring en la firma, con `= {}` al final, cubre las llamadas sin argumentos; el `...filters` del final recoge todo lo que no nombraste (y es un objeto nuevo).",
    "Un valor por defecto en el destructuring solo salta con undefined. Para que null también cuente como ausente añade `?? valorPorDefecto` al usarlo.",
    "parseCoords: Number(\"\") es 0, no NaN. Trata los strings vacíos aparte y valida con Number.isFinite sobre los dos valores.",
    "list.splice(1) muta la lista; `const [head, ...tail] = list` no.",
  ],
};

export const actualizarInmutable: ExerciseDef = {
  id: "spread-actualizar-inmutable",
  title: "Actualizar estado anidado sin mutar (como en React)",
  concepts: ["js.spread-rest", "js.objetos", "js.arrays"],
  instructions:
    "Escribe las funciones de actualización de un estado como el de una app de React: { user: { name, address: { city, zip } }, todos: [{ id, text, done }], filters: { status } }. Todas devuelven un estado nuevo sin modificar el recibido (en los tests el estado original está congelado: mutarlo lanza un error) y reutilizan, con la misma referencia, todo lo que no cambia. toggleTodo(state, id): invierte done de esa tarea; si no existe, devuelve el mismo state. addTodo(state, todo): añade al final. removeTodo(state, id): la quita. setCity(state, city): cambia user.address.city. renameUser(state, name): cambia user.name. setStatus(state, status): cambia filters.status.",
  starter: {
    "/reducers.js": `export function toggleTodo(state, id) {
  const todo = state.todos.find((t) => t.id === id);
  if (todo) todo.done = !todo.done;
  return state;
}

export function addTodo(state, todo) {
  state.todos.push(todo);
  return state;
}

export function removeTodo(state, id) {
  state.todos = state.todos.filter((t) => t.id !== id);
  return state;
}

export function setCity(state, city) {
  state.user.address.city = city;
  return state;
}

export function renameUser(state, name) {
  state.user.name = name;
  return state;
}

export function setStatus(state, status) {
  state.filters.status = status;
  return state;
}
`,
  },
  tests: {
    "/reducers.test.js": `import { addTodo, removeTodo, renameUser, setCity, setStatus, toggleTodo } from "./reducers";

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

const makeState = () =>
  deepFreeze({
    user: { name: "Ana", address: { city: "Lima", zip: "15001" } },
    todos: [
      { id: 1, text: "uno", done: false },
      { id: 2, text: "dos", done: true },
      { id: 3, text: "tres", done: false },
    ],
    filters: { status: "all" },
  });

describe("toggleTodo", () => {
  test("invierte solo esa tarea", () => {
    const state = makeState();
    const next = toggleTodo(state, 1);
    expect(next.todos.map((t) => t.done)).toEqual([true, true, false]);
    expect(next).not.toBe(state);
    expect(next.todos).not.toBe(state.todos);
  });

  test("reutiliza lo que no cambia", () => {
    const state = makeState();
    const next = toggleTodo(state, 1);
    expect(next.todos[1]).toBe(state.todos[1]);
    expect(next.todos[2]).toBe(state.todos[2]);
    expect(next.user).toBe(state.user);
    expect(next.filters).toBe(state.filters);
  });

  test("id inexistente devuelve el mismo estado", () => {
    const state = makeState();
    expect(toggleTodo(state, 99)).toBe(state);
  });
});

describe("addTodo y removeTodo", () => {
  test("addTodo añade al final", () => {
    const state = makeState();
    const next = addTodo(state, { id: 4, text: "cuatro", done: false });
    expect(next.todos.map((t) => t.id)).toEqual([1, 2, 3, 4]);
    expect(next.todos[0]).toBe(state.todos[0]);
    expect(next.user).toBe(state.user);
  });

  test("removeTodo quita y conserva las demás", () => {
    const state = makeState();
    const next = removeTodo(state, 2);
    expect(next.todos.map((t) => t.id)).toEqual([1, 3]);
    expect(next.todos[0]).toBe(state.todos[0]);
    expect(next.filters).toBe(state.filters);
  });
});

describe("actualizaciones anidadas", () => {
  test("setCity cambia un nivel profundo y copia solo la ruta", () => {
    const state = makeState();
    const next = setCity(state, "Cusco");
    expect(next.user.address.city).toBe("Cusco");
    expect(next.user.address.zip).toBe("15001");
    expect(next.user.name).toBe("Ana");
    expect(next.user).not.toBe(state.user);
    expect(next.user.address).not.toBe(state.user.address);
    expect(next.todos).toBe(state.todos);
    expect(state.user.address.city).toBe("Lima");
  });

  test("renameUser conserva la dirección", () => {
    const state = makeState();
    const next = renameUser(state, "Luis");
    expect(next.user.name).toBe("Luis");
    expect(next.user.address).toBe(state.user.address);
  });

  test("setStatus", () => {
    const state = makeState();
    const next = setStatus(state, "done");
    expect(next.filters).toEqual({ status: "done" });
    expect(next.filters).not.toBe(state.filters);
    expect(next.user).toBe(state.user);
    expect(next.todos).toBe(state.todos);
  });
});
`,
  },
  solution: {
    "/reducers.js": `export function toggleTodo(state, id) {
  if (!state.todos.some((t) => t.id === id)) return state;
  return {
    ...state,
    todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
  };
}

export function addTodo(state, todo) {
  return { ...state, todos: [...state.todos, todo] };
}

export function removeTodo(state, id) {
  return { ...state, todos: state.todos.filter((t) => t.id !== id) };
}

export function setCity(state, city) {
  return {
    ...state,
    user: { ...state.user, address: { ...state.user.address, city } },
  };
}

export function renameUser(state, name) {
  return { ...state, user: { ...state.user, name } };
}

export function setStatus(state, status) {
  return { ...state, filters: { ...state.filters, status } };
}
`,
  },
  hints: [
    "La regla: por cada nivel que cambia, un spread. Para setCity son tres: el estado, user y address. Todo lo que no cambia se queda con su referencia original.",
    "Para cambiar un elemento de un array sin mutar: array.map((x) => (x.id === id ? { ...x, campo: nuevo } : x)). Los demás elementos se devuelven tal cual, sin copiar.",
    "toggleTodo con un id que no existe debe devolver el mismo state: compruébalo antes con some para no crear un objeto nuevo sin necesidad (en React, un estado nuevo = re-render).",
    "Si el test falla con \"Cannot assign to read only property\", estás mutando el estado original (está congelado).",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [mergeConfig, splitProps, parsearOpciones, actualizarInmutable];

