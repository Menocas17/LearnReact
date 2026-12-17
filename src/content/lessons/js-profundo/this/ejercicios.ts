import type { ExerciseDef } from "@/content/types";

const carrito: ExerciseDef = {
  id: "this-carrito-callbacks",
  title: "Métodos que no pierden this",
  concepts: ["js.this", "js.modo-estricto"],
  instructions:
    "La clase Cart funciona cuando llamas cart.add(item), pero se rompe al pasar sus métodos como callbacks (como haría onClick={cart.add} o items.forEach(cart.add)). Arréglala para que add, remove y total funcionen aunque se extraigan del objeto, sin cambiar cómo se usan. Cada carrito debe seguir teniendo sus propios items.",
  starter: {
    "/cart.js": `export class Cart {
  items = [];

  add(item) {
    this.items.push(item);
    return this.items.length;
  }

  remove(name) {
    this.items = this.items.filter((item) => item.name !== name);
    return this.items.length;
  }

  total() {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  }
}
`,
  },
  tests: {
    "/cart.test.js": `import { Cart } from "./cart";

describe("Cart", () => {
  test("funciona llamando a los métodos sobre la instancia", () => {
    const cart = new Cart();
    cart.add({ name: "pan", price: 2 });
    cart.add({ name: "leche", price: 1 });
    expect(cart.total()).toBe(3);
    expect(cart.remove("pan")).toBe(1);
  });

  test("los métodos funcionan desestructurados", () => {
    const cart = new Cart();
    const { add, remove, total } = cart;
    add({ name: "pan", price: 2 });
    add({ name: "queso", price: 5 });
    remove("pan");
    expect(total()).toBe(5);
  });

  test("add funciona como callback de forEach", () => {
    const cart = new Cart();
    [
      { name: "a", price: 1 },
      { name: "b", price: 2 },
    ].forEach((item) => cart.add(item));
    const otro = new Cart();
    [
      { name: "c", price: 3 },
      { name: "d", price: 4 },
    ].forEach(otro.add);
    expect(cart.total()).toBe(3);
    expect(otro.total()).toBe(7);
  });

  test("funciona como si fuera un handler llamado por otro código", () => {
    const cart = new Cart();
    const button = { onClick: null };
    button.onClick = cart.add;
    button.onClick({ name: "x", price: 10 });
    expect(cart.total()).toBe(10);
    expect(button.items).toBeUndefined();
  });

  test("cada carrito es independiente", () => {
    const a = new Cart();
    const b = new Cart();
    const addA = a.add;
    addA({ name: "x", price: 1 });
    expect(a.items.length).toBe(1);
    expect(b.items.length).toBe(0);
  });
});
`,
  },
  solution: {
    "/cart.js": `export class Cart {
  items = [];

  // Un campo con arrow function se crea por instancia y captura
  // el this de esa instancia: no depende de cómo se llame.
  add = (item) => {
    this.items.push(item);
    return this.items.length;
  };

  remove = (name) => {
    this.items = this.items.filter((item) => item.name !== name);
    return this.items.length;
  };

  total = () => {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  };
}
`,
  },
  hints: [
    "Cuando haces const { add } = cart y luego add(…), es una llamada simple. El cuerpo de una clase es siempre estricto, así que this es undefined y this.items lanza TypeError.",
    "Necesitas que cada instancia tenga funciones cuyo this no dependa de la llamada. Hay dos formas: enlazarlas en el constructor (this.add = this.add.bind(this)) o declararlas como campos con arrow function.",
    "Ojo con el test del button: si add usa el this de quien lo llama, escribirá en button.items. Con bind o con arrow, this siempre es el carrito.",
  ],
};

const myBind: ExerciseDef = {
  id: "this-my-bind",
  title: "Tu propio bind",
  concepts: ["js.call-apply-bind", "js.this"],
  instructions:
    "Implementa myBind(fn, thisArg, ...presetArgs) sin usar Function.prototype.bind. Debe devolver una función nueva que, al llamarse, ejecute fn con this igual a thisArg y con los argumentos presetArgs seguidos de los que reciba, y que devuelva el resultado de fn. Como el bind real, el this enlazado no debe poder cambiarse después (ni con call ni con otro myBind).",
  starter: {
    "/myBind.js": `export function myBind(fn, thisArg, ...presetArgs) {
  // Tu código aquí
  return fn;
}
`,
  },
  tests: {
    "/myBind.test.js": `import { myBind } from "./myBind";

function describir(saludo, signo) {
  return saludo + ", soy " + this.name + signo;
}

describe("myBind", () => {
  test("fija this", () => {
    const ana = { name: "Ana" };
    const f = myBind(describir, ana);
    expect(f("Hola", "!")).toBe("Hola, soy Ana!");
  });

  test("devuelve una función nueva", () => {
    const f = myBind(describir, { name: "Ana" });
    expect(typeof f).toBe("function");
    expect(f).not.toBe(describir);
  });

  test("aplicación parcial: antepone los argumentos fijados", () => {
    const sumar = (a, b, c) => a + b + c;
    const mas10 = myBind(sumar, null, 10);
    expect(mas10(1, 2)).toBe(13);
    const mas10y20 = myBind(sumar, null, 10, 20);
    expect(mas10y20(3)).toBe(33);
  });

  test("call no cambia el this enlazado", () => {
    const f = myBind(describir, { name: "Ana" }, "Hola");
    expect(f.call({ name: "Luis" }, "?")).toBe("Hola, soy Ana?");
  });

  test("volver a enlazar no cambia el this", () => {
    const f = myBind(describir, { name: "Ana" });
    const g = myBind(f, { name: "Luis" }, "Hey");
    expect(g(".")).toBe("Hey, soy Ana.");
  });

  test("funciona con un método extraído", () => {
    const counter = {
      count: 0,
      inc() {
        this.count++;
        return this.count;
      },
    };
    const inc = myBind(counter.inc, counter);
    inc();
    expect(inc()).toBe(2);
    expect(counter.count).toBe(2);
  });

  test("no usa Function.prototype.bind", () => {
    const original = Function.prototype.bind;
    Function.prototype.bind = function () {
      throw new Error("No uses bind");
    };
    try {
      const f = myBind(describir, { name: "Ana" }, "Hola");
      expect(f("!")).toBe("Hola, soy Ana!");
    } finally {
      Function.prototype.bind = original;
    }
  });
});
`,
  },
  solution: {
    "/myBind.js": `export function myBind(fn, thisArg, ...presetArgs) {
  // La función devuelta ignora su propio this: siempre llama a fn
  // con thisArg. Por eso call o un segundo myBind no pueden cambiarlo.
  return function (...args) {
    return fn.apply(thisArg, [...presetArgs, ...args]);
  };
}
`,
  },
  hints: [
    "myBind debe devolver una función nueva. Dentro de ella, llama a fn fijando this a mano: call y apply te permiten hacerlo.",
    "Combina los argumentos guardados con los nuevos: [...presetArgs, ...args]. apply los recibe como array; con call usarías spread.",
    "¿Por qué no se puede re-enlazar? La función que devuelves nunca usa su propio this, solo thisArg (que recuerda por closure). Da igual con qué this la llames.",
  ],
};


export const queryBuilder: ExerciseDef = {
  id: "this-query-builder",
  title: "Encadenar métodos con this",
  concepts: ["js.this"],
  instructions:
    "Implementa la clase QueryBuilder con los métodos where(condición), orderBy(campo) y limit(n), todos encadenables (cada uno devuelve la propia instancia), y build() que devuelve el SQL. Formato: \"SELECT * FROM <tabla>\" + (\" WHERE c1 AND c2\" si hay condiciones) + (\" ORDER BY campo\" si lo hay) + (\" LIMIT n\" si lo hay). El constructor recibe el nombre de la tabla.",
  starter: {
    "/query.js": `export class QueryBuilder {
  constructor(table) {
    this.table = table;
  }

  // Tu código aquí: where, orderBy, limit y build
}
`,
  },
  tests: {
    "/query.test.js": `import { QueryBuilder } from "./query";

describe("QueryBuilder", () => {
  test("sin condiciones", () => {
    expect(new QueryBuilder("users").build()).toBe("SELECT * FROM users");
  });

  test("cada método devuelve la misma instancia", () => {
    const q = new QueryBuilder("users");
    expect(q.where("age > 18")).toBe(q);
    expect(q.orderBy("name")).toBe(q);
    expect(q.limit(5)).toBe(q);
  });

  test("encadena todo en orden", () => {
    const sql = new QueryBuilder("users")
      .where("age > 18")
      .where("active = 1")
      .orderBy("name")
      .limit(10)
      .build();
    expect(sql).toBe("SELECT * FROM users WHERE age > 18 AND active = 1 ORDER BY name LIMIT 10");
  });

  test("el orden de las llamadas no cambia el formato", () => {
    const sql = new QueryBuilder("t").limit(1).orderBy("id").where("x = 1").build();
    expect(sql).toBe("SELECT * FROM t WHERE x = 1 ORDER BY id LIMIT 1");
  });

  test("limit(0) también se incluye", () => {
    expect(new QueryBuilder("t").limit(0).build()).toBe("SELECT * FROM t LIMIT 0");
  });

  test("dos builders no comparten condiciones", () => {
    const a = new QueryBuilder("a").where("x");
    const b = new QueryBuilder("b");
    expect(b.build()).toBe("SELECT * FROM b");
    expect(a.build()).toBe("SELECT * FROM a WHERE x");
  });
});
`,
  },
  solution: {
    "/query.js": `export class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.conditions = [];
    this.order = null;
    this.max = null;
  }

  where(condition) {
    this.conditions.push(condition);
    return this;
  }

  orderBy(field) {
    this.order = field;
    return this;
  }

  limit(n) {
    this.max = n;
    return this;
  }

  build() {
    let sql = "SELECT * FROM " + this.table;
    if (this.conditions.length > 0) sql += " WHERE " + this.conditions.join(" AND ");
    if (this.order !== null) sql += " ORDER BY " + this.order;
    if (this.max !== null) sql += " LIMIT " + this.max;
    return sql;
  }
}
`,
  },
  hints: [
    "Para que se pueda encadenar, cada método termina con return this: this es la instancia que está antes del punto.",
    "Guarda el estado en propiedades de la instancia (un array para las condiciones, un campo para cada opción).",
    "limit(0) es un valor válido: comprueba !== null, no la veracidad.",
  ],
};

export const prestarMetodos: ExerciseDef = {
  id: "this-prestar-metodos",
  title: "Prestar métodos con call y apply",
  concepts: ["js.this", "js.call-apply-bind"],
  instructions:
    "Implementa tres funciones sin convertir antes a array real: (1) lengths(arrayLike) devuelve un array con la longitud de cada elemento de un objeto tipo array ({ 0: \"a\", 1: \"bb\", length: 2 }); (2) joinAll(arrayLike, sep) une sus elementos con sep; (3) maxOf(list) devuelve el mayor de un array pasándolo como argumentos a Math.max con apply. Usa los métodos de Array.prototype con call, no Array.from ni spread.",
  starter: {
    "/prestar.js": `export function lengths(arrayLike) {
  // Tu código aquí
}

export function joinAll(arrayLike, sep) {
  // Tu código aquí
}

export function maxOf(list) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/prestar.test.js": `import { lengths, joinAll, maxOf } from "./prestar";

describe("lengths", () => {
  test("recorre un objeto tipo array", () => {
    expect(lengths({ 0: "a", 1: "bb", 2: "ccc", length: 3 })).toEqual([1, 2, 3]);
  });

  test("también funciona con strings y arrays", () => {
    expect(lengths(["x", "yy"])).toEqual([1, 2]);
  });

  test("objeto vacío", () => {
    expect(lengths({ length: 0 })).toEqual([]);
  });
});

describe("joinAll", () => {
  test("une con el separador", () => {
    expect(joinAll({ 0: "a", 1: "b", 2: "c", length: 3 }, "-")).toBe("a-b-c");
  });

  test("un solo elemento", () => {
    expect(joinAll({ 0: "solo", length: 1 }, ",")).toBe("solo");
  });

  test("también con strings (son tipo array)", () => {
    expect(joinAll("abc", "+")).toBe("a+b+c");
  });
});

describe("maxOf", () => {
  test("devuelve el mayor", () => {
    expect(maxOf([3, 9, 2])).toBe(9);
  });

  test("con negativos", () => {
    expect(maxOf([-5, -1, -9])).toBe(-1);
  });

  test("un solo elemento", () => {
    expect(maxOf([7])).toBe(7);
  });
});
`,
  },
  solution: {
    "/prestar.js": `export function lengths(arrayLike) {
  return Array.prototype.map.call(arrayLike, (item) => item.length);
}

export function joinAll(arrayLike, sep) {
  return Array.prototype.join.call(arrayLike, sep);
}

export function maxOf(list) {
  return Math.max.apply(null, list);
}
`,
  },
  hints: [
    "Los métodos de Array.prototype funcionan con cualquier objeto que tenga length y claves numéricas: lo único que necesitan es un this. Pásalo con call.",
    "Array.prototype.map.call(arrayLike, fn) es como arrayLike.map(fn), si arrayLike tuviera map.",
    "apply recibe los argumentos como un array: Math.max.apply(null, list). Math.max no usa this, así que null da igual.",
  ],
};

export const eventEmitter: ExerciseDef = {
  id: "this-event-emitter",
  title: "Un EventEmitter con this",
  concepts: ["js.this", "js.call-apply-bind"],
  instructions:
    "Implementa la clase Emitter con on(evento, handler), once(evento, handler) y emit(evento, ...args). Los handlers se llaman en el orden en que se registraron, con los args dados y con this apuntando al emisor (para que un handler escrito con function pueda usar this.on o this.emit). Un handler de once se ejecuta solo la primera vez. emit devuelve true si había al menos un handler y false si no.",
  starter: {
    "/emitter.js": `export class Emitter {
  // Tu código aquí
}
`,
  },
  tests: {
    "/emitter.test.js": `import { Emitter } from "./emitter";

describe("Emitter", () => {
  test("on registra y emit llama con los argumentos", () => {
    const e = new Emitter();
    const seen = [];
    e.on("msg", (a, b) => seen.push(a + b));
    e.emit("msg", 1, 2);
    expect(seen).toEqual([3]);
  });

  test("this es el emisor en handlers con function", () => {
    const e = new Emitter();
    let received;
    e.on("x", function () {
      received = this;
    });
    e.emit("x");
    expect(received).toBe(e);
  });

  test("respeta el orden de registro", () => {
    const e = new Emitter();
    const order = [];
    e.on("x", () => order.push("a"));
    e.on("x", () => order.push("b"));
    e.emit("x");
    expect(order).toEqual(["a", "b"]);
  });

  test("once solo se ejecuta la primera vez", () => {
    const e = new Emitter();
    let calls = 0;
    e.once("x", () => calls++);
    e.emit("x");
    e.emit("x");
    expect(calls).toBe(1);
  });

  test("emit devuelve si había handlers", () => {
    const e = new Emitter();
    expect(e.emit("nada")).toBe(false);
    e.on("algo", () => {});
    expect(e.emit("algo")).toBe(true);
  });

  test("un handler puede encadenar usando this", () => {
    const e = new Emitter();
    const log = [];
    e.on("a", function () {
      log.push("a");
      this.emit("b");
    });
    e.on("b", () => log.push("b"));
    e.emit("a");
    expect(log).toEqual(["a", "b"]);
  });

  test("cada emisor tiene sus handlers", () => {
    const one = new Emitter();
    const two = new Emitter();
    let calls = 0;
    one.on("x", () => calls++);
    two.emit("x");
    expect(calls).toBe(0);
  });
});
`,
  },
  solution: {
    "/emitter.js": `export class Emitter {
  #handlers = new Map();

  on(event, handler) {
    const list = this.#handlers.get(event) ?? [];
    list.push(handler);
    this.#handlers.set(event, list);
    return this;
  }

  once(event, handler) {
    const wrapper = (...args) => {
      const list = this.#handlers.get(event);
      this.#handlers.set(
        event,
        list.filter((h) => h !== wrapper),
      );
      return handler.apply(this, args);
    };
    return this.on(event, wrapper);
  }

  emit(event, ...args) {
    const list = this.#handlers.get(event) ?? [];
    for (const handler of [...list]) handler.apply(this, args);
    return list.length > 0;
  }
}
`,
  },
  hints: [
    "Guarda los handlers por evento (un Map de arrays). Si es un campo de la instancia, cada emisor tiene el suyo.",
    "Para fijar this a mano al llamar un handler usa handler.apply(this, args) o handler.call(this, ...args).",
    "once: registra una función envoltorio que se quite a sí misma de la lista antes de llamar al handler original.",
  ],
};

export const partialThis: ExerciseDef = {
  id: "this-partial-conserva-this",
  title: "partial que respeta this",
  concepts: ["js.this", "js.call-apply-bind"],
  instructions:
    "Implementa partial(fn, ...preset): devuelve una función que, al llamarla con más argumentos, ejecuta fn con los argumentos preset primero y los nuevos después. A diferencia de bind, no fija this: la función devuelta debe pasar a fn el this con el que ella misma se llame (útil para asignarla como método).",
  starter: {
    "/partial.js": `export function partial(fn, ...preset) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/partial.test.js": `import { partial } from "./partial";

describe("partial", () => {
  test("aplica los argumentos fijados primero", () => {
    const add3 = partial((a, b, c) => a + b + c, 1, 2);
    expect(add3(3)).toBe(6);
  });

  test("sin argumentos fijados se comporta como la original", () => {
    const f = partial((a, b) => a - b);
    expect(f(5, 2)).toBe(3);
  });

  test("admite varias llamadas con los mismos fijados", () => {
    const greet = partial((saludo, nombre) => saludo + ", " + nombre, "Hola");
    expect(greet("Ana")).toBe("Hola, Ana");
    expect(greet("Luis")).toBe("Hola, Luis");
  });

  test("conserva el this de la llamada", () => {
    function describe(prefijo, sufijo) {
      return prefijo + this.nombre + sufijo;
    }
    const persona = { nombre: "Ana", describir: partial(describe, "<") };
    expect(persona.describir(">")).toBe("<Ana>");
  });

  test("el this cambia según quién llama", () => {
    const f = partial(function (x) {
      return this.id + x;
    }, 10);
    expect(f.call({ id: 1 })).toBe(11);
    expect(f.call({ id: 2 })).toBe(12);
  });

  test("no modifica el array de argumentos fijados entre llamadas", () => {
    const f = partial((...args) => args.length, 1, 2);
    expect(f(3)).toBe(3);
    expect(f(3)).toBe(3);
  });
});
`,
  },
  solution: {
    "/partial.js": `export function partial(fn, ...preset) {
  return function (...rest) {
    return fn.apply(this, [...preset, ...rest]);
  };
}
`,
  },
  hints: [
    "Si devuelves una arrow function, su this será el de partial, no el de quien llame. ¿Qué tipo de función necesitas?",
    "Devuelve una function normal: this se decide en cada llamada.",
    "fn.apply(this, [...preset, ...rest]) pasa ese this y los argumentos combinados.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [carrito, queryBuilder, myBind, prestarMetodos, partialThis, eventEmitter];
