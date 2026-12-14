import type { ExerciseDef } from "@/content/types";

export const utilidadesRotas: ExerciseDef = {
  id: "funciones-utilidades-rotas",
  title: "Arregla las utilidades",
  concepts: ["js.funciones", "js.variables"],
  instructions:
    "Este módulo tiene tres funciones pequeñas, cada una con un bug típico. toOptions debe convertir usuarios en opciones { value, label } para un <select>. createTask debe devolver una tarea cuyas etiquetas sean las recibidas (o [\"nuevo\"] si no se pasan) más \"pendiente\", sin modificar ningún array existente. makeButton debe devolver un botón cuyo onClick, al llamarse, invoque handler(id), y no antes. Arregla los bugs sin cambiar las firmas.",
  starter: {
    "/utils.js": `export const toOptions = (users) =>
  users.map((user) => {
    const label = user.name.trim();
    ({ value: user.id, label });
  });

const DEFAULT_TAGS = ["nuevo"];

export function createTask(title, tags = DEFAULT_TAGS) {
  tags.push("pendiente");
  return { title, tags };
}

export const makeButton = (id, handler) => ({
  id,
  onClick: handler(id),
});
`,
  },
  tests: {
    "/utils.test.js": `import { toOptions, createTask, makeButton } from "./utils";

describe("toOptions", () => {
  test("devuelve un objeto por usuario", () => {
    const users = [
      { id: 1, name: " Ana " },
      { id: 2, name: "Luis" },
    ];
    expect(toOptions(users)).toEqual([
      { value: 1, label: "Ana" },
      { value: 2, label: "Luis" },
    ]);
  });
});

describe("createTask", () => {
  test("usa las etiquetas por defecto", () => {
    expect(createTask("a").tags).toEqual(["nuevo", "pendiente"]);
  });

  test("las llamadas sin etiquetas no se contaminan entre sí", () => {
    createTask("a");
    createTask("b");
    expect(createTask("c").tags).toEqual(["nuevo", "pendiente"]);
  });

  test("no modifica el array que recibe", () => {
    const tags = ["urgente"];
    const task = createTask("a", tags);
    expect(task.tags).toEqual(["urgente", "pendiente"]);
    expect(tags).toEqual(["urgente"]);
  });
});

describe("makeButton", () => {
  test("no llama al handler al crear el botón", () => {
    let calls = 0;
    makeButton(3, () => {
      calls++;
    });
    expect(calls).toBe(0);
  });

  test("onClick llama al handler con el id", () => {
    const received = [];
    const button = makeButton(3, (id) => {
      received.push(id);
    });
    button.onClick();
    button.onClick();
    expect(received).toEqual([3, 3]);
  });
});
`,
  },
  solution: {
    "/utils.js": `export const toOptions = (users) =>
  users.map((user) => {
    const label = user.name.trim();
    return { value: user.id, label };
  });

const DEFAULT_TAGS = ["nuevo"];

export function createTask(title, tags = DEFAULT_TAGS) {
  return { title, tags: tags.concat("pendiente") };
}

export const makeButton = (id, handler) => ({
  id,
  onClick: () => handler(id),
});
`,
  },
  hints: [
    "toOptions: un callback con llaves necesita return. Ese objeto entre paréntesis se evalúa y se descarta.",
    "createTask: const DEFAULT_TAGS no impide hacerle push, y todas las llamadas sin tags reciben ese mismo array. Crea un array nuevo en vez de mutar (concat devuelve uno nuevo).",
    "makeButton: handler(id) se ejecuta en el momento y guarda su resultado. Guarda una función que lo llame más tarde.",
  ],
};

export const formatterYPipe: ExerciseDef = {
  id: "funciones-formatter-pipe",
  title: "createFormatter y pipe",
  concepts: ["js.funciones"],
  instructions:
    "Implementa dos funciones que devuelven funciones. createFormatter(currency = \"USD\", decimals = 2) devuelve una función que recibe un número y lo formatea con toFixed(decimals) seguido de un espacio y la moneda (\"5.00 USD\"). Si currency es null significa \"sin moneda\": devuelve solo el número formateado. pipe(...fns) devuelve una función que recibe un valor y le aplica las funciones de izquierda a derecha; sin funciones, devuelve el valor tal cual.",
  starter: {
    "/format.js": `export function createFormatter(currency = "USD", decimals = 2) {
  // Tu código aquí
}

export function pipe(...fns) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/format.test.js": `import { createFormatter, pipe } from "./format";

describe("createFormatter", () => {
  test("usa los valores por defecto", () => {
    expect(createFormatter()(5)).toBe("5.00 USD");
  });

  test("undefined activa el valor por defecto", () => {
    expect(createFormatter(undefined, 0)(5.4)).toBe("5 USD");
  });

  test("null significa sin moneda", () => {
    expect(createFormatter(null)(3)).toBe("3.00");
  });

  test("cada formatter es independiente", () => {
    const eur = createFormatter("EUR", 1);
    const usd = createFormatter();
    expect(eur(2)).toBe("2.0 EUR");
    expect(usd(2)).toBe("2.00 USD");
  });
});

describe("pipe", () => {
  test("aplica las funciones de izquierda a derecha", () => {
    const double = (n) => n * 2;
    const inc = (n) => n + 1;
    expect(pipe(double, inc)(5)).toBe(11);
    expect(pipe(inc, double)(5)).toBe(12);
  });

  test("acepta cualquier número de funciones", () => {
    const inc = (n) => n + 1;
    expect(pipe(inc, inc, inc, inc)(0)).toBe(4);
  });

  test("sin funciones devuelve el valor", () => {
    expect(pipe()("hola")).toBe("hola");
  });

  test("se combina con createFormatter", () => {
    const withTax = (n) => n * 1.5;
    expect(pipe(withTax, createFormatter("EUR"))(10)).toBe("15.00 EUR");
  });
});
`,
  },
  solution: {
    "/format.js": `export function createFormatter(currency = "USD", decimals = 2) {
  return (amount) => {
    const fixed = amount.toFixed(decimals);
    return currency === null ? fixed : fixed + " " + currency;
  };
}

export function pipe(...fns) {
  return (value) => {
    let result = value;
    for (const fn of fns) {
      result = fn(result);
    }
    return result;
  };
}
`,
  },
  hints: [
    "Ambas funciones devuelven otra función: return (amount) => … y return (value) => ….",
    "El valor por defecto de currency no se aplica con null: compruébalo tú con currency === null.",
    "En pipe, fns ya es un array: recórrelo con for…of pasando el resultado de cada función a la siguiente.",
  ],
};


export const handlersDiferidos: ExerciseDef = {
  id: "funciones-handlers-diferidos",
  title: "La función, no su resultado",
  concepts: ["js.funciones"],
  instructions:
    "Tres utilidades para trabajar con callbacks. createDeleteHandlers(ids, onDelete) devuelve un array con un handler por id: cada handler, al llamarse (sin argumentos), ejecuta onDelete(id) y devuelve su resultado. Nada debe ejecutarse al crear los handlers. partial(fn, ...fixed) devuelve una función que, al llamarse con más argumentos, ejecuta fn(...fixed, ...rest). runAll(fns) llama a cada función de fns en orden y devuelve el array con sus resultados.",
  starter: {
    "/callbacks.js": `export function createDeleteHandlers(ids, onDelete) {
  return ids.map((id) => onDelete(id));
}

export function partial(fn, ...fixed) {
  return fn(...fixed);
}

export function runAll(fns) {
  return fns.map((fn) => fn);
}
`,
  },
  tests: {
    "/callbacks.test.js": `import { createDeleteHandlers, partial, runAll } from "./callbacks";

describe("createDeleteHandlers", () => {
  test("no ejecuta nada al crearlos", () => {
    const deleted = [];
    createDeleteHandlers([1, 2], (id) => deleted.push(id));
    expect(deleted).toEqual([]);
  });

  test("cada handler borra su propio id", () => {
    const deleted = [];
    const handlers = createDeleteHandlers([10, 20, 30], (id) => {
      deleted.push(id);
      return "ok-" + id;
    });
    expect(handlers).toHaveLength(3);
    expect(handlers[1]()).toBe("ok-20");
    handlers[0]();
    expect(deleted).toEqual([20, 10]);
  });

  test("devuelve funciones", () => {
    const handlers = createDeleteHandlers([1], () => {});
    expect(typeof handlers[0]).toBe("function");
  });
});

describe("partial", () => {
  test("fija los primeros argumentos", () => {
    const add3 = partial((a, b, c) => a + b + c, 1, 2);
    expect(typeof add3).toBe("function");
    expect(add3(10)).toBe(13);
  });

  test("sin argumentos fijos ni nuevos", () => {
    const f = partial(() => "listo");
    expect(f()).toBe("listo");
  });

  test("puede llamarse varias veces", () => {
    const greet = partial((saludo, nombre) => saludo + ", " + nombre, "Hola");
    expect(greet("Ana")).toBe("Hola, Ana");
    expect(greet("Luis")).toBe("Hola, Luis");
  });
});

describe("runAll", () => {
  test("ejecuta en orden y devuelve los resultados", () => {
    const order = [];
    const fns = [
      () => { order.push("a"); return 1; },
      () => { order.push("b"); return 2; },
    ];
    expect(runAll(fns)).toEqual([1, 2]);
    expect(order).toEqual(["a", "b"]);
  });

  test("lista vacía", () => {
    expect(runAll([])).toEqual([]);
  });
});
`,
  },
  solution: {
    "/callbacks.js": `export function createDeleteHandlers(ids, onDelete) {
  return ids.map((id) => () => onDelete(id));
}

export function partial(fn, ...fixed) {
  return (...rest) => fn(...fixed, ...rest);
}

export function runAll(fns) {
  return fns.map((fn) => fn());
}
`,
  },
  hints: [
    "Los tres fallos del starter son el mismo: llamar a la función (con paréntesis) donde había que devolverla, o devolverla donde había que llamarla.",
    "Un handler es una función que se llama más tarde: ids.map((id) => () => onDelete(id)) tiene dos flechas, la del map y la que devuelves.",
    "partial devuelve una función con rest params: (...rest) => fn(...fixed, ...rest). Para runAll, esta vez sí hay que llamar: fn().",
  ],
};

export const opcionesYRest: ExerciseDef = {
  id: "funciones-opciones-y-rest",
  title: "Parámetros por defecto, rest y arrows que devuelven objetos",
  concepts: ["js.funciones", "js.objetos"],
  instructions:
    "Tres funciones donde importan los detalles de la firma. joinPath(...parts) une segmentos de una ruta con un único \"/\" entre ellos, ignorando los segmentos vacíos y las barras repetidas en los empalmes; si el primer segmento (no vacío) empieza por \"/\", el resultado también; nunca termina en \"/\" salvo que sea solo \"/\". createUser(name, { role = \"viewer\", tags = [] } = {}) devuelve { name, role, tags }: debe funcionar sin segundo argumento, cada usuario recibe su propio array de tags (una copia: ni compartido entre llamadas ni el mismo que le pasaron), y un role null se respeta tal cual. toUserObjects(names) devuelve un array de { name } a partir de un array de strings, con una arrow function de una sola expresión.",
  starter: {
    "/usuarios.js": `const DEFAULT_TAGS = [];

export function joinPath(...parts) {
  return parts.join("/");
}

export function createUser(name, options) {
  return { name, role: options.role, tags: options.tags || DEFAULT_TAGS };
}

export const toUserObjects = (names) => names.map((name) => { name });
`,
  },
  tests: {
    "/usuarios.test.js": `import { createUser, joinPath, toUserObjects } from "./usuarios";

describe("joinPath", () => {
  test("une segmentos simples", () => {
    expect(joinPath("a", "b", "c")).toBe("a/b/c");
    expect(joinPath("a")).toBe("a");
  });

  test("no duplica barras", () => {
    expect(joinPath("/a/", "/b/", "c")).toBe("/a/b/c");
    expect(joinPath("a/", "b/")).toBe("a/b");
  });

  test("ignora segmentos vacíos", () => {
    expect(joinPath("/a", "", "b")).toBe("/a/b");
    expect(joinPath("", "a", "")).toBe("a");
  });

  test("casos límite", () => {
    expect(joinPath()).toBe("");
    expect(joinPath("/")).toBe("/");
  });
});

describe("createUser", () => {
  test("sin opciones", () => {
    expect(createUser("Ana")).toEqual({ name: "Ana", role: "viewer", tags: [] });
  });

  test("con opciones parciales", () => {
    expect(createUser("Ana", { role: "admin" })).toEqual({ name: "Ana", role: "admin", tags: [] });
    expect(createUser("Ana", { tags: ["a"] })).toEqual({ name: "Ana", role: "viewer", tags: ["a"] });
  });

  test("null no activa el valor por defecto", () => {
    expect(createUser("Ana", { role: null }).role).toBeNull();
  });

  test("cada usuario tiene su propio array de tags", () => {
    const a = createUser("Ana");
    const b = createUser("Luis");
    a.tags.push("x");
    expect(b.tags).toEqual([]);
    expect(createUser("Eva").tags).toEqual([]);
  });

  test("no comparte el array que le pasan", () => {
    const tags = ["a"];
    const user = createUser("Ana", { tags });
    user.tags.push("b");
    expect(tags).toEqual(["a"]);
  });
});

describe("toUserObjects", () => {
  test("devuelve objetos", () => {
    expect(toUserObjects(["Ana", "Luis"])).toEqual([{ name: "Ana" }, { name: "Luis" }]);
    expect(toUserObjects([])).toEqual([]);
  });
});
`,
  },
  solution: {
    "/usuarios.js": `export function joinPath(...parts) {
  const nonEmpty = parts.filter((part) => part !== "");
  const leading = nonEmpty[0]?.startsWith("/") ? "/" : "";
  const segments = nonEmpty
    .map((part) => part.replace(/^\\/+|\\/+$/g, ""))
    .filter((part) => part !== "");
  return leading + segments.join("/");
}

export function createUser(name, { role = "viewer", tags = [] } = {}) {
  return { name, role, tags: [...tags] };
}

export const toUserObjects = (names) => names.map((name) => ({ name }));
`,
  },
  hints: [
    "createUser: el destructuring en la firma con `= {}` cubre las dos cosas a la vez, el segundo argumento ausente y cada propiedad ausente. El valor por defecto `[]` se evalúa en cada llamada.",
    "toUserObjects: las llaves después de => abren un bloque. Para devolver un objeto con return implícito, envuélvelo en paréntesis: ({ name }).",
    "joinPath: quita las barras de los extremos de cada segmento con replace(/^\\/+|\\/+$/g, \"\"), descarta los que queden vacíos y recuerda si el primer segmento original empezaba por \"/\".",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [utilidadesRotas, formatterYPipe, handlersDiferidos, opcionesYRest];

