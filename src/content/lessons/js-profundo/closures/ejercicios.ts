import type { ExerciseDef } from "@/content/types";

export const once: ExerciseDef = {
  id: "closures-once",
  title: "once(fn)",
  concepts: ["js.closures"],
  instructions:
    "Implementa once(fn): devuelve una función que ejecuta fn solo la primera vez que se llama (con los argumentos de esa llamada) y, en las siguientes, devuelve el mismo resultado sin volver a ejecutar fn.",
  starter: {
    "/once.js": `export function once(fn) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/once.test.js": `import { once } from "./once";

describe("once", () => {
  test("ejecuta fn una sola vez", () => {
    let calls = 0;
    const init = once(() => {
      calls++;
      return "listo";
    });
    expect(init()).toBe("listo");
    expect(init()).toBe("listo");
    expect(calls).toBe(1);
  });

  test("usa los argumentos de la primera llamada", () => {
    const sum = once((a, b) => a + b);
    expect(sum(1, 2)).toBe(3);
    expect(sum(10, 20)).toBe(3);
  });

  test("cada once() es independiente", () => {
    const a = once(() => "a");
    const b = once(() => "b");
    expect(a()).toBe("a");
    expect(b()).toBe("b");
  });

  test("recuerda también resultados undefined", () => {
    let calls = 0;
    const log = once(() => {
      calls++;
    });
    log();
    log();
    expect(calls).toBe(1);
  });
});
`,
  },
  solution: {
    "/once.js": `export function once(fn) {
  let called = false;
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}
`,
  },
  hints: [
    "Necesitas recordar dos cosas entre llamadas: si ya se ejecutó y qué devolvió. ¿Dónde puedes guardar variables que sobrevivan entre llamadas?",
    "Declara las variables dentro de once (fuera de la función que devuelves): la función devuelta las verá gracias al closure.",
    "No uses result === undefined para saber si ya se llamó: fn podría devolver undefined. Usa un booleano aparte.",
  ],
};

export const contador: ExerciseDef = {
  id: "closures-contador",
  title: "Contador con historial",
  concepts: ["js.closures", "patrones.modulo-factory"],
  instructions:
    "Implementa createCounter(initial = 0) que devuelva un objeto con increment(), decrement(), undo() y value(). undo() deshace la última operación (puede llamarse varias veces). El estado debe ser privado: no debe existir ninguna propiedad con el valor en el objeto devuelto.",
  starter: {
    "/counter.js": `export function createCounter(initial = 0) {
  // Tu código aquí
  return {
    increment() {},
    decrement() {},
    undo() {},
    value() {},
  };
}
`,
  },
  tests: {
    "/counter.test.js": `import { createCounter } from "./counter";

describe("createCounter", () => {
  test("incrementa y decrementa", () => {
    const c = createCounter(5);
    c.increment();
    c.increment();
    c.decrement();
    expect(c.value()).toBe(6);
  });

  test("usa 0 como valor inicial por defecto", () => {
    expect(createCounter().value()).toBe(0);
  });

  test("undo deshace operaciones en orden inverso", () => {
    const c = createCounter();
    c.increment();
    c.increment();
    c.decrement();
    c.undo();
    expect(c.value()).toBe(2);
    c.undo();
    c.undo();
    expect(c.value()).toBe(0);
  });

  test("undo sin historial no hace nada", () => {
    const c = createCounter(3);
    c.undo();
    expect(c.value()).toBe(3);
  });

  test("los contadores no comparten estado", () => {
    const a = createCounter();
    const b = createCounter();
    a.increment();
    expect(b.value()).toBe(0);
  });

  test("el estado es privado", () => {
    const c = createCounter(7);
    const values = Object.values(c).filter((v) => typeof v !== "function");
    expect(values).toEqual([]);
  });
});
`,
  },
  solution: {
    "/counter.js": `export function createCounter(initial = 0) {
  let count = initial;
  const history = [];

  return {
    increment() {
      history.push(count);
      count++;
    },
    decrement() {
      history.push(count);
      count--;
    },
    undo() {
      if (history.length > 0) count = history.pop();
    },
    value() {
      return count;
    },
  };
}
`,
  },
  hints: [
    "Guarda el valor actual y una pila (array) con los valores anteriores en variables locales de createCounter.",
    "Antes de cambiar el valor, apila el valor actual; undo saca el último de la pila.",
  ],
};

export const memoize: ExerciseDef = {
  id: "closures-memoize",
  title: "memoize(fn)",
  concepts: ["js.closures"],
  instructions:
    "Implementa memoize(fn) para funciones de un solo argumento: devuelve una función que guarda en una caché el resultado de cada argumento y, si se vuelve a llamar con el mismo, lo devuelve sin ejecutar fn. Usa una caché distinta para cada memoize(). Recuerda también los resultados undefined y falsy (0, \"\", false).",
  starter: {
    "/memoize.js": `export function memoize(fn) {
  // Tu código aquí
  return fn;
}
`,
  },
  tests: {
    "/memoize.test.js": `import { memoize } from "./memoize";

describe("memoize", () => {
  test("no repite el cálculo para el mismo argumento", () => {
    let calls = 0;
    const square = memoize((n) => {
      calls++;
      return n * n;
    });
    expect(square(4)).toBe(16);
    expect(square(4)).toBe(16);
    expect(calls).toBe(1);
  });

  test("calcula cada argumento distinto", () => {
    let calls = 0;
    const square = memoize((n) => {
      calls++;
      return n * n;
    });
    square(2);
    square(3);
    square(2);
    expect(calls).toBe(2);
  });

  test("recuerda resultados falsy", () => {
    let calls = 0;
    const zero = memoize(() => {
      calls++;
      return 0;
    });
    zero("a");
    zero("a");
    const empty = memoize(() => {
      calls++;
      return undefined;
    });
    empty("a");
    empty("a");
    expect(calls).toBe(2);
  });

  test("cada memoize tiene su propia caché", () => {
    const a = memoize((x) => "a" + x);
    const b = memoize((x) => "b" + x);
    expect(a(1)).toBe("a1");
    expect(b(1)).toBe("b1");
  });

  test("distingue 1 de \\"1\\"", () => {
    const type = memoize((x) => typeof x);
    expect(type(1)).toBe("number");
    expect(type("1")).toBe("string");
  });
});
`,
  },
  solution: {
    "/memoize.js": `export function memoize(fn) {
  const cache = new Map();
  return (arg) => {
    if (!cache.has(arg)) cache.set(arg, fn(arg));
    return cache.get(arg);
  };
}
`,
  },
  hints: [
    "La caché tiene que vivir entre llamadas, pero ser distinta para cada memoize(). ¿En qué habitación la declaras?",
    "Un objeto normal convierte las claves en strings (1 y \"1\" chocan). Un Map conserva el tipo de la clave.",
    "Comprueba con cache.has(arg), no con cache.get(arg) === undefined: el resultado guardado podría ser undefined o 0.",
  ],
};

export const debounce: ExerciseDef = {
  id: "closures-debounce",
  title: "debounce(fn, ms)",
  concepts: ["js.closures", "patrones.modulo-factory"],
  instructions:
    "Implementa debounce(fn, ms): devuelve una función que retrasa la ejecución de fn hasta que pasen ms milisegundos sin que se vuelva a llamar. Cada llamada nueva reinicia la espera, y fn recibe los argumentos de la última llamada. La función devuelta tiene un método cancel() que anula la ejecución pendiente.",
  starter: {
    "/debounce.js": `export function debounce(fn, ms) {
  // Tu código aquí
  return fn;
}
`,
  },
  tests: {
    "/debounce.test.js": `import { debounce } from "./debounce";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe("debounce", () => {
  test("no ejecuta fn de inmediato", async () => {
    const calls = [];
    const d = debounce((x) => calls.push(x), 30);
    d("a");
    expect(calls).toEqual([]);
    await wait(80);
    expect(calls).toEqual(["a"]);
  });

  test("varias llamadas seguidas ejecutan fn una vez, con la última", async () => {
    const calls = [];
    const d = debounce((x) => calls.push(x), 40);
    d(1);
    d(2);
    d(3);
    await wait(100);
    expect(calls).toEqual([3]);
  });

  test("cada llamada reinicia la espera", async () => {
    const calls = [];
    const d = debounce((x) => calls.push(x), 60);
    d("a");
    await wait(35);
    d("b");
    await wait(35);
    expect(calls).toEqual([]);
    await wait(60);
    expect(calls).toEqual(["b"]);
  });

  test("cancel anula la ejecución pendiente", async () => {
    const calls = [];
    const d = debounce((x) => calls.push(x), 30);
    d("a");
    d.cancel();
    await wait(80);
    expect(calls).toEqual([]);
  });

  test("dos debounce no se interfieren", async () => {
    const calls = [];
    const a = debounce(() => calls.push("a"), 30);
    const b = debounce(() => calls.push("b"), 30);
    a();
    b();
    await wait(80);
    expect(calls.sort()).toEqual(["a", "b"]);
  });
});
`,
  },
  solution: {
    "/debounce.js": `export function debounce(fn, ms) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}
`,
  },
  hints: [
    "Necesitas recordar entre llamadas el identificador del timer pendiente. ¿Dónde guardas una variable que sobreviva entre llamadas?",
    "Al empezar cada llamada, cancela el timer anterior con clearTimeout y crea uno nuevo.",
    "Una función también es un objeto: puedes asignarle una propiedad (debounced.cancel = …) antes de devolverla.",
  ],
};

export const handlersBucle: ExerciseDef = {
  id: "closures-handlers-bucle",
  title: "Un handler por elemento",
  concepts: ["js.closures", "js.scope"],
  instructions:
    "createHandlers(items) debe devolver un array con una función por elemento: al llamarla devuelve \"Borrar <nombre>\" con el nombre de SU elemento. El código inicial usa var y todos los handlers acaban borrando el último. Arréglalo sin cambiar el contrato (cada item es un objeto con name).",
  starter: {
    "/handlers.js": `export function createHandlers(items) {
  const handlers = [];
  for (var i = 0; i < items.length; i++) {
    handlers.push(() => "Borrar " + items[i].name);
  }
  return handlers;
}
`,
  },
  tests: {
    "/handlers.test.js": `import { createHandlers } from "./handlers";

describe("createHandlers", () => {
  test("cada handler usa su elemento", () => {
    const handlers = createHandlers([{ name: "ana" }, { name: "luis" }, { name: "eva" }]);
    expect(handlers.map((h) => h())).toEqual(["Borrar ana", "Borrar luis", "Borrar eva"]);
  });

  test("devuelve un handler por elemento", () => {
    expect(createHandlers([{ name: "a" }, { name: "b" }])).toHaveLength(2);
    expect(createHandlers([])).toEqual([]);
  });

  test("los handlers se pueden llamar en cualquier orden y más de una vez", () => {
    const handlers = createHandlers([{ name: "x" }, { name: "y" }]);
    expect(handlers[1]()).toBe("Borrar y");
    expect(handlers[0]()).toBe("Borrar x");
    expect(handlers[1]()).toBe("Borrar y");
  });

  test("ve el nombre del elemento al llamar, no al crear", () => {
    const item = { name: "antes" };
    const [handler] = createHandlers([item]);
    item.name = "después";
    expect(handler()).toBe("Borrar después");
  });
});
`,
  },
  solution: {
    "/handlers.js": `export function createHandlers(items) {
  const handlers = [];
  for (let i = 0; i < items.length; i++) {
    handlers.push(() => "Borrar " + items[i].name);
  }
  return handlers;
}
`,
  },
  hints: [
    "Todos los handlers leen la misma variable i, que vale items.length cuando por fin se ejecutan.",
    "Con let en el bucle for, cada iteración tiene su propia i.",
    "Otra opción: items.map((item) => () => ...), donde cada callback recibe su item como parámetro.",
  ],
};

export const miniStore: ExerciseDef = {
  id: "closures-mini-store",
  title: "Mini store con suscripciones",
  concepts: ["js.closures", "patrones.observer"],
  instructions:
    "Implementa createStore(initialState) con getState(), setState(updater) y subscribe(listener). setState recibe una función (state) => nuevoEstado, guarda el resultado y avisa a todos los listeners con el nuevo estado. subscribe devuelve una función que cancela esa suscripción. El estado y la lista de listeners deben quedar privados en el closure.",
  starter: {
    "/store.js": `export function createStore(initialState) {
  // Tu código aquí
  return {
    getState() {},
    setState(updater) {},
    subscribe(listener) {},
  };
}
`,
  },
  tests: {
    "/store.test.js": `import { createStore } from "./store";

describe("createStore", () => {
  test("getState devuelve el estado inicial", () => {
    const store = createStore({ count: 0 });
    expect(store.getState()).toEqual({ count: 0 });
  });

  test("setState aplica el updater al estado actual", () => {
    const store = createStore({ count: 0 });
    store.setState((s) => ({ count: s.count + 1 }));
    store.setState((s) => ({ count: s.count + 1 }));
    expect(store.getState()).toEqual({ count: 2 });
  });

  test("los listeners reciben el estado nuevo", () => {
    const store = createStore(0);
    const seen = [];
    store.subscribe((state) => seen.push(state));
    store.setState((n) => n + 1);
    store.setState((n) => n + 10);
    expect(seen).toEqual([1, 11]);
  });

  test("varios listeners reciben el aviso", () => {
    const store = createStore("a");
    const calls = [];
    store.subscribe(() => calls.push("uno"));
    store.subscribe(() => calls.push("dos"));
    store.setState(() => "b");
    expect(calls).toEqual(["uno", "dos"]);
  });

  test("subscribe devuelve una función para cancelar", () => {
    const store = createStore(0);
    const seen = [];
    const unsubscribe = store.subscribe((s) => seen.push(s));
    store.setState(() => 1);
    unsubscribe();
    store.setState(() => 2);
    expect(seen).toEqual([1]);
  });

  test("cancelar uno no afecta a los demás", () => {
    const store = createStore(0);
    const a = [];
    const b = [];
    const offA = store.subscribe((s) => a.push(s));
    store.subscribe((s) => b.push(s));
    offA();
    store.setState(() => 5);
    expect(a).toEqual([]);
    expect(b).toEqual([5]);
  });

  test("el estado es privado y cada store tiene el suyo", () => {
    const one = createStore(1);
    const two = createStore(2);
    one.setState(() => 10);
    expect(two.getState()).toBe(2);
    expect(Object.keys(one).sort()).toEqual(["getState", "setState", "subscribe"]);
  });
});
`,
  },
  solution: {
    "/store.js": `export function createStore(initialState) {
  let state = initialState;
  const listeners = new Set();
  return {
    getState: () => state,
    setState(updater) {
      state = updater(state);
      for (const listener of [...listeners]) listener(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
`,
  },
  hints: [
    "Declara state y la colección de listeners dentro de createStore: las tres funciones del objeto devuelto comparten esa habitación.",
    "Un Set evita duplicados y permite borrar un listener con delete. Devuelve desde subscribe una función que lo borre.",
    "Recorre una copia ([...listeners]) por si un listener se cancela mientras se notifica.",
  ],
};
