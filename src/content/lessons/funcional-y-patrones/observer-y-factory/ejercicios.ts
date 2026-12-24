import type { ExerciseDef } from "@/content/types";

const STORE_FILE = `export function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    getState: () => state,
    setState(partial) {
      const next = typeof partial === "function" ? partial(state) : partial;
      if (Object.is(next, state)) return;
      const prev = state;
      state = { ...state, ...next };
      for (const listener of [...listeners]) listener(state, prev);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
`;

const emisor: ExerciseDef = {
  id: "observer-crear-emisor",
  title: "Un emisor de eventos con baja y emisión estable",
  concepts: ["patrones.observer", "js.map-set", "js.closures"],
  instructions:
    "Implementa createEmitter(). on(evento, fn) suscribe fn a ese evento y devuelve una función que la da de baja. emit(evento, ...args) llama a los oyentes de ese evento, en orden de suscripción, con los argumentos. Registrar la misma función dos veces en el mismo evento solo cuenta una vez. listenerCount(evento) devuelve cuántos oyentes tiene. Las altas y bajas que ocurran DURANTE una emisión solo afectan a la siguiente: se emite sobre una instantánea de los oyentes. Un evento sin oyentes no hace nada ni lanza error, y los nombres de evento pueden ser cualquier cadena (también \"constructor\" o \"toString\").",
  starter: {
    "/emitter.js": `export function createEmitter() {
  const listeners = {};
  return {
    on(evento, fn) {
      (listeners[evento] ??= []).push(fn);
      return () => {
        listeners[evento] = listeners[evento].filter((l) => l !== fn);
      };
    },
    emit(evento, ...args) {
      for (const fn of listeners[evento] ?? []) fn(...args);
    },
    listenerCount(evento) {
      return (listeners[evento] ?? []).length;
    },
  };
}
`,
  },
  tests: {
    "/emitter.test.js": `import { createEmitter } from "./emitter";

describe("createEmitter", () => {
  test("avisa en orden de suscripción con los argumentos", () => {
    const e = createEmitter();
    const log = [];
    e.on("x", (a, b) => log.push("A" + a + b));
    e.on("x", (a, b) => log.push("B" + a + b));
    e.emit("x", 1, 2);
    expect(log).toEqual(["A12", "B12"]);
  });

  test("solo avisa a los oyentes de ese evento", () => {
    const e = createEmitter();
    const log = [];
    e.on("x", () => log.push("x"));
    e.on("y", () => log.push("y"));
    e.emit("y");
    expect(log).toEqual(["y"]);
  });

  test("la función devuelta da de baja y es idempotente", () => {
    const e = createEmitter();
    let n = 0;
    const off = e.on("x", () => n++);
    e.emit("x");
    off();
    off();
    e.emit("x");
    expect(n).toBe(1);
    expect(e.listenerCount("x")).toBe(0);
  });

  test("la misma función registrada dos veces cuenta una vez", () => {
    const e = createEmitter();
    let n = 0;
    const fn = () => n++;
    e.on("x", fn);
    e.on("x", fn);
    e.emit("x");
    expect(n).toBe(1);
    expect(e.listenerCount("x")).toBe(1);
  });

  test("darse de baja con la función devuelta no quita las demás", () => {
    const e = createEmitter();
    const log = [];
    const a = () => log.push("a");
    const b = () => log.push("b");
    const offA = e.on("x", a);
    e.on("x", b);
    offA();
    e.emit("x");
    expect(log).toEqual(["b"]);
  });

  test("una alta durante la emisión no se avisa hasta la siguiente", () => {
    const e = createEmitter();
    const log = [];
    let añadido = false;
    e.on("x", () => {
      log.push("A");
      if (!añadido) {
        añadido = true;
        e.on("x", () => log.push("B"));
      }
    });
    e.emit("x");
    expect(log).toEqual(["A"]);
    e.emit("x");
    expect(log).toEqual(["A", "A", "B"]);
  });

  test("una baja durante la emisión solo afecta a la siguiente", () => {
    const e = createEmitter();
    const log = [];
    let offB;
    e.on("x", () => {
      log.push("A");
      offB();
    });
    offB = e.on("x", () => log.push("B"));
    e.emit("x");
    expect(log).toEqual(["A", "B"]);
    e.emit("x");
    expect(log).toEqual(["A", "B", "A"]);
  });

  test("eventos sin oyentes y nombres heredados de Object no fallan", () => {
    const e = createEmitter();
    expect(() => e.emit("nadie")).not.toThrow();
    expect(e.listenerCount("toString")).toBe(0);
    expect(() => e.emit("constructor")).not.toThrow();
  });
});
`,
  },
  solution: {
    "/emitter.js": `export function createEmitter() {
  const listeners = new Map();
  return {
    on(evento, fn) {
      let set = listeners.get(evento);
      if (!set) {
        set = new Set();
        listeners.set(evento, set);
      }
      set.add(fn);
      return () => {
        listeners.get(evento)?.delete(fn);
      };
    },
    emit(evento, ...args) {
      const set = listeners.get(evento);
      if (!set) return;
      for (const fn of [...set]) fn(...args);
    },
    listenerCount(evento) {
      return listeners.get(evento)?.size ?? 0;
    },
  };
}
`,
  },
  hints: [
    "Un Map de evento a Set de funciones resuelve los duplicados y los nombres como \"constructor\".",
    "Para que los cambios durante la emisión no afecten a la actual, recorre una copia: [...set].",
    "La función de baja puede ejecutarse varias veces: delete sobre un Set es inocuo.",
  ],
};

const store: ExerciseDef = {
  id: "observer-crear-store",
  title: "Un store como el de Zustand: estado, suscripción y actualización inmutable",
  concepts: ["patrones.observer", "patrones.modulo-factory", "js.inmutabilidad"],
  instructions:
    "Implementa createStore(initial). getState() devuelve el estado actual. setState(parcial) acepta un objeto parcial o una función estado => parcial: si el resultado es el mismo objeto que el estado actual (Object.is) no hace nada; si no, el estado nuevo es un OBJETO NUEVO con { ...estado, ...parcial } (nunca mutes el anterior) y se avisa a los suscriptores con (estadoNuevo, estadoAnterior). subscribe(fn) devuelve la función de baja (llamarla varias veces es inocuo); suscribir dos veces la misma función cuenta una sola vez. Se avisa sobre una instantánea de los suscriptores, y los métodos tienen que funcionar sueltos (sin this).",
  starter: {
    "/store.js": `export function createStore(initial) {
  const store = {
    state: initial,
    listeners: [],
    getState() {
      return this.state;
    },
    setState(partial) {
      const next = typeof partial === "function" ? partial(this.state) : partial;
      Object.assign(this.state, next);
      this.listeners.forEach((l) => l(this.state));
    },
    subscribe(listener) {
      this.listeners.push(listener);
      return () => {
        this.listeners = this.listeners.filter((l) => l !== listener);
      };
    },
  };
  return store;
}
`,
  },
  tests: {
    "/store.test.js": `import { createStore } from "./store";

describe("createStore", () => {
  test("getState devuelve el estado inicial", () => {
    const initial = { n: 0 };
    expect(createStore(initial).getState()).toBe(initial);
  });

  test("setState fusiona un parcial y crea un objeto nuevo", () => {
    const store = createStore({ a: 1, b: 2 });
    const antes = store.getState();
    store.setState({ b: 3 });
    const despues = store.getState();
    expect(despues).toEqual({ a: 1, b: 3 });
    expect(despues).not.toBe(antes);
    expect(antes).toEqual({ a: 1, b: 2 });
  });

  test("acepta una función que recibe el estado", () => {
    const store = createStore({ n: 1 });
    store.setState((s) => ({ n: s.n + 1 }));
    expect(store.getState().n).toBe(2);
  });

  test("avisa a los suscriptores con el estado nuevo y el anterior", () => {
    const store = createStore({ n: 0 });
    const vistos = [];
    store.subscribe((nuevo, anterior) => vistos.push([nuevo.n, anterior.n]));
    store.setState({ n: 1 });
    store.setState({ n: 2 });
    expect(vistos).toEqual([[1, 0], [2, 1]]);
  });

  test("si la función devuelve el mismo estado no hay cambio ni aviso", () => {
    const store = createStore({ n: 0 });
    let avisos = 0;
    store.subscribe(() => avisos++);
    const antes = store.getState();
    store.setState((s) => s);
    expect(avisos).toBe(0);
    expect(store.getState()).toBe(antes);
  });

  test("la función de baja deja de avisar; darse de baja dos veces es inocuo", () => {
    const store = createStore({ n: 0 });
    let avisos = 0;
    const baja = store.subscribe(() => avisos++);
    store.setState({ n: 1 });
    baja();
    baja();
    store.setState({ n: 2 });
    expect(avisos).toBe(1);
  });

  test("las suscripciones durante un aviso se aplican al siguiente", () => {
    const store = createStore({ n: 0 });
    const log = [];
    let añadido = false;
    store.subscribe(() => {
      log.push("A");
      if (!añadido) {
        añadido = true;
        store.subscribe(() => log.push("B"));
      }
    });
    store.setState({ n: 1 });
    expect(log).toEqual(["A"]);
    store.setState({ n: 2 });
    expect(log).toEqual(["A", "A", "B"]);
  });

  test("los métodos funcionan sueltos", () => {
    const { getState, setState, subscribe } = createStore({ n: 0 });
    let avisos = 0;
    subscribe(() => avisos++);
    setState({ n: 5 });
    expect(getState().n).toBe(5);
    expect(avisos).toBe(1);
  });

  test("un mismo oyente suscrito dos veces se avisa una vez", () => {
    const store = createStore({ n: 0 });
    let avisos = 0;
    const l = () => avisos++;
    store.subscribe(l);
    store.subscribe(l);
    store.setState({ n: 1 });
    expect(avisos).toBe(1);
  });
});
`,
  },
  solution: { "/store.js": STORE_FILE },
  hints: [
    "Guarda el estado en una variable de la closure, no en una propiedad del objeto que devuelves: así no necesitas this.",
    "Para el estado nuevo: { ...state, ...next }. Así el anterior no se toca y la identidad cambia.",
    "Un Set evita el duplicado; recorre [...listeners] para avisar sobre una copia.",
  ],
};

const selector: ExerciseDef = {
  id: "observer-suscribir-con-selector",
  title: "Suscribirse solo a la parte que te interesa",
  concepts: ["patrones.observer", "js.closures"],
  instructions:
    "Con el store de /store.js (no lo edites) implementa subscribeWithSelector(store, selector, listener, equal = Object.is) en /selector.js. Calcula selector(estado) con el estado actual al suscribirse (sin avisar). Después, en cada cambio del store, vuelve a calcularlo y, solo si el valor seleccionado ha cambiado según `equal`, llama a listener(nuevoValor, valorAnterior). Devuelve la función que cancela la suscripción al store. Es la idea que hay detrás de los selectores de Zustand y Redux: un componente no se entera de los cambios que no le afectan.",
  starter: {
    "/store.js": STORE_FILE,
    "/selector.js": `export function subscribeWithSelector(store, selector, listener, equal = Object.is) {
  return store.subscribe((state) => {
    listener(selector(state));
  });
}
`,
  },
  tests: {
    "/selector.test.js": `import { createStore } from "./store";
import { subscribeWithSelector } from "./selector";

describe("subscribeWithSelector", () => {
  test("solo avisa cuando cambia lo seleccionado", () => {
    const store = createStore({ a: 1, b: 1 });
    const vistos = [];
    subscribeWithSelector(store, (s) => s.a, (nuevo, anterior) => vistos.push([nuevo, anterior]));
    store.setState({ b: 2 });
    store.setState({ a: 2 });
    store.setState({ b: 3 });
    store.setState({ a: 5 });
    expect(vistos).toEqual([[2, 1], [5, 2]]);
  });

  test("no avisa al suscribirse", () => {
    const store = createStore({ a: 1 });
    let avisos = 0;
    subscribeWithSelector(store, (s) => s.a, () => avisos++);
    expect(avisos).toBe(0);
  });

  test("un cambio a un valor igual no avisa", () => {
    const store = createStore({ a: 1 });
    let avisos = 0;
    subscribeWithSelector(store, (s) => s.a, () => avisos++);
    store.setState({ a: 1 });
    expect(avisos).toBe(0);
  });

  test("devuelve una función que cancela la suscripción", () => {
    const store = createStore({ a: 1 });
    let avisos = 0;
    const baja = subscribeWithSelector(store, (s) => s.a, () => avisos++);
    store.setState({ a: 2 });
    baja();
    store.setState({ a: 3 });
    expect(avisos).toBe(1);
  });

  test("con un selector que crea objetos nuevos, Object.is avisa siempre; equal lo evita", () => {
    const store = createStore({ a: 1, b: 1 });
    let porDefecto = 0;
    let conEqual = 0;
    const seleccion = (s) => ({ a: s.a });
    subscribeWithSelector(store, seleccion, () => porDefecto++);
    subscribeWithSelector(store, seleccion, () => conEqual++, (x, y) => x.a === y.a);
    store.setState({ b: 2 });
    store.setState({ a: 2 });
    expect(porDefecto).toBe(2);
    expect(conEqual).toBe(1);
  });

  test("cada suscripción recuerda su propio valor anterior", () => {
    const store = createStore({ a: 0 });
    const x = [];
    const y = [];
    subscribeWithSelector(store, (s) => s.a, (n, p) => x.push(n + ":" + p));
    store.setState({ a: 1 });
    subscribeWithSelector(store, (s) => s.a, (n, p) => y.push(n + ":" + p));
    store.setState({ a: 2 });
    expect(x).toEqual(["1:0", "2:1"]);
    expect(y).toEqual(["2:1"]);
  });
});
`,
  },
  solution: {
    "/store.js": STORE_FILE,
    "/selector.js": `export function subscribeWithSelector(store, selector, listener, equal = Object.is) {
  let current = selector(store.getState());
  return store.subscribe((state) => {
    const next = selector(state);
    if (equal(next, current)) return;
    const previous = current;
    current = next;
    listener(next, previous);
  });
}
`,
  },
  hints: [
    "Guarda el último valor seleccionado en una variable de la closure.",
    "Actualiza esa variable antes de llamar al listener, así un listener que provoque otro setState compara con el valor correcto.",
    "equal(next, current): por defecto Object.is.",
  ],
};

const carrito: ExerciseDef = {
  id: "factory-carrito-privado",
  title: "Una factory con estado privado: createCarrito",
  concepts: ["patrones.modulo-factory", "patrones.observer", "js.closures"],
  instructions:
    "Implementa createCarrito(). Cada llamada crea un carrito independiente con el estado PRIVADO (ninguna propiedad pública con las líneas). agregar(id, cantidad = 1) suma cantidad a la línea de ese id (la crea si no existe) y lanza un RangeError si cantidad no es un entero mayor que 0. quitar(id) elimina la línea y devuelve true, o false si no existía. items() devuelve una COPIA: un array nuevo de objetos { id, cantidad } en orden de alta; modificarla no afecta al carrito. cantidadTotal() suma las cantidades. subscribe(fn) devuelve la función de baja; fn() se llama (sin argumentos) tras cada cambio efectivo (agregar o quitar algo que existía). Los métodos deben funcionar sueltos, sin this.",
  starter: {
    "/carrito.js": `export function createCarrito() {
  return {
    lineas: [],
    oyentes: [],
    agregar(id, cantidad = 1) {
      const linea = this.lineas.find((l) => l.id === id);
      if (linea) linea.cantidad += cantidad;
      else this.lineas.push({ id, cantidad });
      this.oyentes.forEach((fn) => fn());
    },
    quitar(id) {
      const antes = this.lineas.length;
      this.lineas = this.lineas.filter((l) => l.id !== id);
      this.oyentes.forEach((fn) => fn());
      return this.lineas.length < antes;
    },
    items() {
      return this.lineas;
    },
    cantidadTotal() {
      return this.lineas.reduce((n, l) => n + l.cantidad, 0);
    },
    subscribe(fn) {
      this.oyentes.push(fn);
      return () => {
        this.oyentes = this.oyentes.filter((o) => o !== fn);
      };
    },
  };
}
`,
  },
  tests: {
    "/carrito.test.js": `import { createCarrito } from "./carrito";

describe("createCarrito", () => {
  test("agrega, acumula cantidades y conserva el orden de alta", () => {
    const c = createCarrito();
    c.agregar("a");
    c.agregar("b", 2);
    c.agregar("a", 3);
    expect(c.items()).toEqual([
      { id: "a", cantidad: 4 },
      { id: "b", cantidad: 2 },
    ]);
    expect(c.cantidadTotal()).toBe(6);
  });

  test("valida la cantidad", () => {
    const c = createCarrito();
    expect(() => c.agregar("a", 0)).toThrow(RangeError);
    expect(() => c.agregar("a", -1)).toThrow(RangeError);
    expect(() => c.agregar("a", 1.5)).toThrow(RangeError);
    expect(c.items()).toEqual([]);
  });

  test("quitar devuelve si existía", () => {
    const c = createCarrito();
    c.agregar("a");
    expect(c.quitar("a")).toBe(true);
    expect(c.quitar("a")).toBe(false);
    expect(c.items()).toEqual([]);
  });

  test("items devuelve una copia que no afecta al carrito", () => {
    const c = createCarrito();
    c.agregar("a", 2);
    const copia = c.items();
    copia.push({ id: "z", cantidad: 9 });
    copia[0].cantidad = 100;
    expect(c.items()).toEqual([{ id: "a", cantidad: 2 }]);
    expect(c.cantidadTotal()).toBe(2);
  });

  test("el estado es privado: no hay propiedades con las líneas", () => {
    const c = createCarrito();
    c.agregar("a");
    for (const valor of Object.values(c)) {
      expect(typeof valor).toBe("function");
    }
  });

  test("las instancias son independientes", () => {
    const uno = createCarrito();
    const dos = createCarrito();
    uno.agregar("a");
    expect(dos.items()).toEqual([]);
  });

  test("los métodos funcionan sueltos", () => {
    const { agregar, items, cantidadTotal } = createCarrito();
    agregar("a", 2);
    expect(items()).toEqual([{ id: "a", cantidad: 2 }]);
    expect(cantidadTotal()).toBe(2);
  });

  test("avisa tras cada cambio efectivo y permite darse de baja", () => {
    const c = createCarrito();
    let avisos = 0;
    const baja = c.subscribe(() => avisos++);
    c.agregar("a");
    c.quitar("no-existe");
    c.quitar("a");
    expect(avisos).toBe(2);
    baja();
    c.agregar("b");
    expect(avisos).toBe(2);
  });

  test("agregar con cantidad inválida no avisa", () => {
    const c = createCarrito();
    let avisos = 0;
    c.subscribe(() => avisos++);
    expect(() => c.agregar("a", 0)).toThrow();
    expect(avisos).toBe(0);
  });
});
`,
  },
  solution: {
    "/carrito.js": `export function createCarrito() {
  const lineas = new Map();
  const oyentes = new Set();

  const avisar = () => {
    for (const fn of [...oyentes]) fn();
  };

  function agregar(id, cantidad = 1) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new RangeError("cantidad debe ser un entero mayor que 0");
    }
    lineas.set(id, (lineas.get(id) ?? 0) + cantidad);
    avisar();
  }

  function quitar(id) {
    const existia = lineas.delete(id);
    if (existia) avisar();
    return existia;
  }

  function items() {
    return [...lineas].map(([id, cantidad]) => ({ id, cantidad }));
  }

  function cantidadTotal() {
    let total = 0;
    for (const cantidad of lineas.values()) total += cantidad;
    return total;
  }

  function subscribe(fn) {
    oyentes.add(fn);
    return () => {
      oyentes.delete(fn);
    };
  }

  return { agregar, quitar, items, cantidadTotal, subscribe };
}
`,
  },
  hints: [
    "Declara las líneas y los oyentes como variables dentro de createCarrito y devuelve solo las funciones: eso es el estado privado.",
    "Un Map de id a cantidad conserva el orden de inserción y evita buscar con find.",
    "Si las funciones no usan this, se pueden desestructurar sin problema.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [emisor, store, selector, carrito];
