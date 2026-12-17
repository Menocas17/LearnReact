import type { ExerciseDef } from "@/content/types";

const actualizarAnidado: ExerciseDef = {
  id: "inmutabilidad-actualizar-anidado",
  title: "Actualizar estado anidado sin mutar",
  concepts: ["js.inmutabilidad", "js.valor-referencia"],
  instructions:
    "Este código actualiza un estado anidado mutándolo, así que React no detectaría los cambios. Reescribe setCity, toggleTodo y removeTodo para que devuelvan un estado nuevo sin tocar el original. Copia solo lo que está en el camino del cambio: las ramas que no cambian deben conservar su referencia (por ejemplo, settings tiene que ser el mismo objeto). Si removeTodo recibe un id que no existe, devuelve el mismo estado.",
  starter: {
    "/estado.js": `// Forma del estado:
// {
//   user: { name: "Ana", address: { city: "Lima", zip: "15001" } },
//   settings: { theme: "claro" },
//   todos: [{ id: 1, text: "Comprar pan", done: false }, ...]
// }

export function setCity(state, city) {
  state.user.address.city = city;
  return state;
}

export function toggleTodo(state, id) {
  const todo = state.todos.find((t) => t.id === id);
  todo.done = !todo.done;
  return { ...state };
}

export function removeTodo(state, id) {
  const index = state.todos.findIndex((t) => t.id === id);
  state.todos.splice(index, 1);
  return { ...state, todos: state.todos };
}
`,
  },
  tests: {
    "/estado.test.js": `import { setCity, toggleTodo, removeTodo } from "./estado";

function createState() {
  return {
    user: { name: "Ana", address: { city: "Lima", zip: "15001" } },
    settings: { theme: "claro" },
    todos: [
      { id: 1, text: "Comprar pan", done: false },
      { id: 2, text: "Llamar a Luis", done: true },
      { id: 3, text: "Estudiar JS", done: false },
    ],
  };
}

describe("setCity", () => {
  test("cambia la ciudad en el estado nuevo", () => {
    const next = setCity(createState(), "Quito");
    expect(next.user.address.city).toBe("Quito");
    expect(next.user.address.zip).toBe("15001");
    expect(next.user.name).toBe("Ana");
  });

  test("no modifica el estado original", () => {
    const state = createState();
    setCity(state, "Quito");
    expect(state).toEqual(createState());
  });

  test("crea objetos nuevos solo en el camino del cambio", () => {
    const state = createState();
    const next = setCity(state, "Quito");
    expect(next).not.toBe(state);
    expect(next.user).not.toBe(state.user);
    expect(next.user.address).not.toBe(state.user.address);
    expect(next.settings).toBe(state.settings);
    expect(next.todos).toBe(state.todos);
  });
});

describe("toggleTodo", () => {
  test("invierte done de la tarea indicada", () => {
    const next = toggleTodo(createState(), 2);
    expect(next.todos.map((t) => t.done)).toEqual([false, false, false]);
  });

  test("no modifica el estado original", () => {
    const state = createState();
    toggleTodo(state, 1);
    expect(state).toEqual(createState());
  });

  test("solo copia el array y la tarea que cambia", () => {
    const state = createState();
    const next = toggleTodo(state, 1);
    expect(next.todos).not.toBe(state.todos);
    expect(next.todos[0]).not.toBe(state.todos[0]);
    expect(next.todos[1]).toBe(state.todos[1]);
    expect(next.todos[2]).toBe(state.todos[2]);
    expect(next.user).toBe(state.user);
    expect(next.settings).toBe(state.settings);
  });
});

describe("removeTodo", () => {
  test("elimina la tarea sin tocar el original", () => {
    const state = createState();
    const next = removeTodo(state, 2);
    expect(next.todos.map((t) => t.id)).toEqual([1, 3]);
    expect(state.todos.length).toBe(3);
    expect(next.todos[0]).toBe(state.todos[0]);
    expect(next.user).toBe(state.user);
  });

  test("si el id no existe devuelve el mismo estado", () => {
    const state = createState();
    expect(removeTodo(state, 99)).toBe(state);
    expect(state.todos.length).toBe(3);
  });
});
`,
  },
  solution: {
    "/estado.js": `export function setCity(state, city) {
  return {
    ...state,
    user: {
      ...state.user,
      address: { ...state.user.address, city },
    },
  };
}

export function toggleTodo(state, id) {
  return {
    ...state,
    todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
  };
}

export function removeTodo(state, id) {
  if (!state.todos.some((t) => t.id === id)) return state;
  return { ...state, todos: state.todos.filter((t) => t.id !== id) };
}
`,
  },
  hints: [
    "Recorre el camino desde la raíz hasta el valor que cambia: cada objeto de ese camino necesita una copia nueva con spread; todo lo demás se reutiliza tal cual.",
    "Para setCity anida tres spreads: el estado, user y address. Para las tareas, map devuelve un array nuevo: copia solo la tarea cuyo id coincide y devuelve las demás sin tocar.",
    "Para eliminar, filter crea un array nuevo sin mutar. Comprueba antes con some si el id existe; si no, devuelve state directamente.",
  ],
};

const reducer: ExerciseDef = {
  id: "inmutabilidad-reducer-tareas",
  title: "Reducer de tareas que no muta",
  concepts: ["js.inmutabilidad", "js.valor-referencia"],
  instructions:
    "Implementa todosReducer(todos, action), que recibe un array de tareas { id, text, done } y una acción, y devuelve el array siguiente sin mutar el recibido (los tests lo congelan en profundidad: cualquier mutación lanza un error). Acciones: { type: \"added\", id, text } añade al final una tarea con done: false; { type: \"toggled\", id } invierte done; { type: \"deleted\", id } la elimina; { type: \"sorted\" } ordena por text (usa localeCompare). Ante una acción desconocida, devuelve el mismo array.",
  starter: {
    "/reducer.js": `export function todosReducer(todos, action) {
  switch (action.type) {
    case "added":
      todos.push({ id: action.id, text: action.text, done: false });
      return todos;
    case "toggled": {
      const todo = todos.find((t) => t.id === action.id);
      todo.done = !todo.done;
      return [...todos];
    }
    case "deleted":
      todos.splice(todos.findIndex((t) => t.id === action.id), 1);
      return todos;
    case "sorted":
      return todos.sort((a, b) => a.text.localeCompare(b.text));
    default:
      return [...todos];
  }
}
`,
  },
  tests: {
    "/reducer.test.js": `import { todosReducer } from "./reducer";

function deepFreeze(value) {
  Object.values(value).forEach((v) => {
    if (typeof v === "object" && v !== null) deepFreeze(v);
  });
  return Object.freeze(value);
}

function createTodos() {
  return deepFreeze([
    { id: 1, text: "Pasear", done: false },
    { id: 2, text: "Comprar", done: true },
    { id: 3, text: "Leer", done: false },
  ]);
}

describe("todosReducer", () => {
  test("added añade una tarea al final", () => {
    const todos = createTodos();
    const next = todosReducer(todos, { type: "added", id: 4, text: "Cocinar" });
    expect(next.length).toBe(4);
    expect(next[3]).toEqual({ id: 4, text: "Cocinar", done: false });
    expect(todos.length).toBe(3);
  });

  test("toggled invierte done y solo copia esa tarea", () => {
    const todos = createTodos();
    const next = todosReducer(todos, { type: "toggled", id: 2 });
    expect(next[1].done).toBe(false);
    expect(todos[1].done).toBe(true);
    expect(next[1]).not.toBe(todos[1]);
    expect(next[0]).toBe(todos[0]);
  });

  test("deleted elimina la tarea", () => {
    const todos = createTodos();
    const next = todosReducer(todos, { type: "deleted", id: 1 });
    expect(next.map((t) => t.id)).toEqual([2, 3]);
    expect(todos.length).toBe(3);
  });

  test("sorted ordena por texto sin tocar el original", () => {
    const todos = createTodos();
    const next = todosReducer(todos, { type: "sorted" });
    expect(next.map((t) => t.text)).toEqual(["Comprar", "Leer", "Pasear"]);
    expect(todos.map((t) => t.text)).toEqual(["Pasear", "Comprar", "Leer"]);
    expect(next).not.toBe(todos);
  });

  test("una acción desconocida devuelve el mismo array", () => {
    const todos = createTodos();
    expect(todosReducer(todos, { type: "desconocida" })).toBe(todos);
  });
});
`,
  },
  solution: {
    "/reducer.js": `export function todosReducer(todos, action) {
  switch (action.type) {
    case "added":
      return [...todos, { id: action.id, text: action.text, done: false }];
    case "toggled":
      return todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case "deleted":
      return todos.filter((t) => t.id !== action.id);
    case "sorted":
      return todos.toSorted((a, b) => a.text.localeCompare(b.text));
    default:
      return todos;
  }
}
`,
  },
  hints: [
    "Identifica los métodos que mutan en el código inicial (push, sort, splice y la asignación a todo.done) y sustitúyelos por equivalentes que devuelvan un array nuevo.",
    "added: spread con el elemento nuevo al final. toggled: map copiando solo la tarea que coincide. deleted: filter. sorted: toSorted.",
    "En la acción desconocida no copies: devolver el mismo array es lo que permite que React (o cualquier comparación con ===) sepa que nada cambió.",
  ],
};

const igualdadProfunda: ExerciseDef = {
  id: "referencias-igualdad-profunda",
  title: "Comparar el contenido, no la ficha",
  concepts: ["js.valor-referencia"],
  instructions:
    "Implementa igualProfunda(a, b): true si a y b tienen el mismo contenido. Los primitivos se comparan con Object.is (así NaN es igual a NaN y 0 distinto de -0); los arrays son iguales si tienen la misma longitud y sus elementos son profundamente iguales en el mismo orden; los objetos planos, si tienen las mismas claves propias y valores profundamente iguales. Un array nunca es igual a un objeto. No hace falta soportar ciclos, fechas ni mapas.",
  starter: {
    "/igual.js": `export function igualProfunda(a, b) {
  return a === b;
}
`,
  },
  tests: {
    "/igual.test.js": `import { igualProfunda } from "./igual";

describe("igualProfunda", () => {
  test("primitivos", () => {
    expect(igualProfunda(1, 1)).toBe(true);
    expect(igualProfunda("a", "b")).toBe(false);
    expect(igualProfunda(NaN, NaN)).toBe(true);
    expect(igualProfunda(0, -0)).toBe(false);
    expect(igualProfunda(null, undefined)).toBe(false);
  });

  test("objetos con el mismo contenido son iguales", () => {
    expect(igualProfunda({ a: 1, b: { c: 2 } }, { b: { c: 2 }, a: 1 })).toBe(true);
  });

  test("objetos con distinto contenido no lo son", () => {
    expect(igualProfunda({ a: 1 }, { a: 2 })).toBe(false);
    expect(igualProfunda({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(igualProfunda({ a: 1, b: 2 }, { a: 1 })).toBe(false);
  });

  test("arrays", () => {
    expect(igualProfunda([1, [2, 3]], [1, [2, 3]])).toBe(true);
    expect(igualProfunda([1, 2], [2, 1])).toBe(false);
    expect(igualProfunda([1], [1, 2])).toBe(false);
  });

  test("un array no es igual a un objeto", () => {
    expect(igualProfunda([], {})).toBe(false);
    expect(igualProfunda({ 0: "a" }, ["a"])).toBe(false);
  });

  test("null no se trata como un objeto con claves", () => {
    expect(igualProfunda(null, {})).toBe(false);
    expect(igualProfunda({ a: null }, { a: null })).toBe(true);
  });
});
`,
  },
  solution: {
    "/igual.js": `export function igualProfunda(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const clavesA = Object.keys(a);
  const clavesB = Object.keys(b);
  if (clavesA.length !== clavesB.length) return false;

  return clavesA.every(
    (clave) => Object.hasOwn(b, clave) && igualProfunda(a[clave], b[clave]),
  );
}
`,
  },
  hints: [
    "Empieza por Object.is(a, b): cubre primitivos iguales, NaN y la misma referencia. Si no son objetos (o alguno es null), ya no pueden ser iguales.",
    "Antes de comparar claves, comprueba que ambos sean arrays o ninguno lo sea; así [] y {} no se confunden.",
    "Compara el número de claves y luego, para cada clave de a, comprueba que b la tenga como propia y que los valores sean profundamente iguales (recursión).",
  ],
};

const actualizarPorId: ExerciseDef = {
  id: "inmutabilidad-actualizar-por-id",
  title: "Actualizar un elemento compartiendo el resto",
  concepts: ["js.inmutabilidad", "js.valor-referencia"],
  instructions:
    "Implementa actualizarPorId(lista, id, cambios): devuelve un array nuevo donde el elemento con ese id es un objeto nuevo con los cambios aplicados, y todos los demás elementos son exactamente las mismas referencias que en la lista original. Si ningún elemento tiene ese id, devuelve la misma lista (misma referencia), no una copia. No modifiques la lista ni los elementos originales.",
  starter: {
    "/lista.js": `export function actualizarPorId(lista, id, cambios) {
  const elemento = lista.find((x) => x.id === id);
  if (elemento) Object.assign(elemento, cambios);
  return lista;
}
`,
  },
  tests: {
    "/lista.test.js": `import { actualizarPorId } from "./lista";

const base = [
  { id: 1, texto: "a", hecho: false },
  { id: 2, texto: "b", hecho: false },
  { id: 3, texto: "c", hecho: false },
];

describe("actualizarPorId", () => {
  test("aplica los cambios al elemento indicado", () => {
    const lista = actualizarPorId(base, 2, { hecho: true });
    expect(lista[1]).toEqual({ id: 2, texto: "b", hecho: true });
  });

  test("no modifica la lista ni los elementos originales", () => {
    const original = JSON.parse(JSON.stringify(base));
    actualizarPorId(base, 2, { hecho: true });
    expect(base).toEqual(original);
  });

  test("devuelve un array nuevo y un elemento nuevo", () => {
    const lista = actualizarPorId(base, 2, { hecho: true });
    expect(lista).not.toBe(base);
    expect(lista[1]).not.toBe(base[1]);
  });

  test("los demás elementos conservan su referencia", () => {
    const lista = actualizarPorId(base, 2, { hecho: true });
    expect(lista[0]).toBe(base[0]);
    expect(lista[2]).toBe(base[2]);
  });

  test("si el id no existe devuelve la misma lista", () => {
    expect(actualizarPorId(base, 99, { hecho: true })).toBe(base);
  });
});
`,
  },
  solution: {
    "/lista.js": `export function actualizarPorId(lista, id, cambios) {
  if (!lista.some((x) => x.id === id)) return lista;
  return lista.map((x) => (x.id === id ? { ...x, ...cambios } : x));
}
`,
  },
  hints: [
    "Object.assign sobre un elemento lo muta: es la caja compartida. Necesitas un objeto nuevo { ...x, ...cambios } solo para el elemento afectado.",
    "map ya devuelve un array nuevo. Para los elementos que no cambian, devuelve x tal cual, sin copiarlo.",
    "Antes de mapear, comprueba con some si existe el id; si no, devuelve la lista original.",
  ],
};

const setIn: ExerciseDef = {
  id: "inmutabilidad-set-in",
  title: "setIn: copiar solo el camino",
  concepts: ["js.inmutabilidad"],
  instructions:
    "Implementa setIn(raiz, camino, valor), donde camino es un array de claves o índices (por ejemplo [\"usuario\", \"direcciones\", 0, \"ciudad\"]). Devuelve una copia de raiz con ese valor cambiado, copiando únicamente las cajas del camino (objetos o arrays) y compartiendo todo lo demás. No mutes raiz. Con un camino vacío devuelve el valor.",
  starter: {
    "/setin.js": `export function setIn(raiz, camino, valor) {
  const copia = structuredClone(raiz);
  let actual = copia;
  for (let i = 0; i < camino.length - 1; i++) {
    actual = actual[camino[i]];
  }
  actual[camino[camino.length - 1]] = valor;
  return copia;
}
`,
  },
  tests: {
    "/setin.test.js": `import { setIn } from "./setin";

const estado = {
  usuario: {
    nombre: "Ana",
    direcciones: [
      { ciudad: "Madrid", cp: "28001" },
      { ciudad: "Lima", cp: "15001" },
    ],
  },
  ajustes: { tema: "claro" },
};

describe("setIn", () => {
  test("cambia el valor en el camino indicado", () => {
    const nuevo = setIn(estado, ["usuario", "direcciones", 1, "ciudad"], "Quito");
    expect(nuevo.usuario.direcciones[1].ciudad).toBe("Quito");
    expect(nuevo.usuario.direcciones[0]).toEqual({ ciudad: "Madrid", cp: "28001" });
  });

  test("no muta la raíz", () => {
    const copiaOriginal = JSON.parse(JSON.stringify(estado));
    setIn(estado, ["usuario", "nombre"], "Luis");
    expect(estado).toEqual(copiaOriginal);
  });

  test("las cajas del camino son nuevas", () => {
    const nuevo = setIn(estado, ["usuario", "direcciones", 1, "ciudad"], "Quito");
    expect(nuevo).not.toBe(estado);
    expect(nuevo.usuario).not.toBe(estado.usuario);
    expect(nuevo.usuario.direcciones).not.toBe(estado.usuario.direcciones);
    expect(Array.isArray(nuevo.usuario.direcciones)).toBe(true);
    expect(nuevo.usuario.direcciones[1]).not.toBe(estado.usuario.direcciones[1]);
  });

  test("el resto se comparte por referencia", () => {
    const nuevo = setIn(estado, ["usuario", "direcciones", 1, "ciudad"], "Quito");
    expect(nuevo.ajustes).toBe(estado.ajustes);
    expect(nuevo.usuario.direcciones[0]).toBe(estado.usuario.direcciones[0]);
  });

  test("puede crear una clave nueva en el último nivel", () => {
    const nuevo = setIn(estado, ["ajustes", "idioma"], "es");
    expect(nuevo.ajustes).toEqual({ tema: "claro", idioma: "es" });
  });

  test("con un camino vacío devuelve el valor", () => {
    expect(setIn(estado, [], 42)).toBe(42);
  });
});
`,
  },
  solution: {
    "/setin.js": `export function setIn(raiz, camino, valor) {
  if (camino.length === 0) return valor;
  const [clave, ...resto] = camino;
  const hijo = raiz[clave];
  const nuevoHijo = setIn(hijo, resto, valor);
  if (Array.isArray(raiz)) {
    const copia = [...raiz];
    copia[clave] = nuevoHijo;
    return copia;
  }
  return { ...raiz, [clave]: nuevoHijo };
}
`,
  },
  hints: [
    "structuredClone copia todo, incluidas las cajas que no cambian: se pierde la compartición y los tests de referencia fallan.",
    "Piensa recursivo: con un camino vacío devuelves el valor; si no, separas la primera clave del resto y le pides a setIn que actualice el hijo.",
    "Al reconstruir cada nivel, copia como array ([...raiz]) si era un array y como objeto ({ ...raiz }) si no, y sustituye solo la clave del camino.",
  ],
};

const deepFreeze: ExerciseDef = {
  id: "inmutabilidad-deep-freeze",
  title: "Congelar en profundidad",
  concepts: ["js.inmutabilidad"],
  instructions:
    "Object.freeze es superficial. Implementa deepFreeze(valor), que congela el objeto o array y, recursivamente, todo objeto o array anidado, y devuelve el mismo valor. Los primitivos se devuelven tal cual. Debe funcionar aunque haya referencias circulares (un objeto que se contiene a sí mismo) sin entrar en un bucle infinito.",
  starter: {
    "/freeze.js": `export function deepFreeze(valor) {
  return Object.freeze(valor);
}
`,
  },
  tests: {
    "/freeze.test.js": `import { deepFreeze } from "./freeze";

describe("deepFreeze", () => {
  test("congela todos los niveles", () => {
    const obj = deepFreeze({ a: { b: { c: 1 } }, lista: [{ x: 1 }] });
    expect(Object.isFrozen(obj)).toBe(true);
    expect(Object.isFrozen(obj.a)).toBe(true);
    expect(Object.isFrozen(obj.a.b)).toBe(true);
    expect(Object.isFrozen(obj.lista)).toBe(true);
    expect(Object.isFrozen(obj.lista[0])).toBe(true);
  });

  test("devuelve el mismo valor", () => {
    const obj = { a: 1 };
    expect(deepFreeze(obj)).toBe(obj);
  });

  test("los primitivos pasan sin error", () => {
    expect(deepFreeze(5)).toBe(5);
    expect(deepFreeze(null)).toBeNull();
    expect(deepFreeze("x")).toBe("x");
  });

  test("soporta referencias circulares", () => {
    const a = { nombre: "a" };
    a.self = a;
    const resultado = deepFreeze(a);
    expect(Object.isFrozen(resultado)).toBe(true);
    expect(resultado.self).toBe(resultado);
  });

  test("las mutaciones en profundidad ya no son posibles", () => {
    const obj = deepFreeze({ a: { n: 1 } });
    expect(() => {
      "use strict";
      obj.a.n = 2;
    }).toThrow();
  });
});
`,
  },
  solution: {
    "/freeze.js": `export function deepFreeze(valor) {
  if (valor === null || typeof valor !== "object" || Object.isFrozen(valor)) {
    return valor;
  }
  Object.freeze(valor);
  for (const hijo of Object.values(valor)) {
    deepFreeze(hijo);
  }
  return valor;
}
`,
  },
  hints: [
    "Object.freeze solo precinta la caja que recibe. Hay que recorrer sus valores y repetir en cada objeto o array.",
    "Los primitivos y null no se pueden congelar: devuélvelos antes de llamar a freeze.",
    "Congela antes de recorrer los hijos y sal pronto si el valor ya está congelado con Object.isFrozen: así un ciclo termina en la segunda vuelta.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [igualdadProfunda, actualizarAnidado, actualizarPorId, setIn, reducer, deepFreeze];
