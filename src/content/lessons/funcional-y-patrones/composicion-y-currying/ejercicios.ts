import type { ExerciseDef } from "@/content/types";

export const pipeCompose: ExerciseDef = {
  id: "fp-composicion-pipe-compose",
  title: "pipe y compose",
  concepts: ["fp.composicion"],
  instructions:
    "Implementa pipe(...fns) y compose(...fns). Ambas devuelven una función que recibe un único valor. pipe aplica las funciones de izquierda a derecha (pipe(f, g)(x) es g(f(x))); compose, de derecha a izquierda (compose(f, g)(x) es f(g(x))). Sin ninguna función, devuelven el valor tal cual. No deben modificar la lista de funciones recibida.",
  starter: {
    "/compose.js": `// Las dos están al revés. Arréglalas.
export const pipe =
  (...fns) =>
  (x) =>
    fns.reduceRight((acc, f) => f(acc), x);

export const compose =
  (...fns) =>
  (x) =>
    fns.reduce((acc, f) => f(acc), x);
`,
  },
  tests: {
    "/compose.test.js": `import { pipe, compose } from "./compose";

const masUno = (n) => n + 1;
const doble = (n) => n * 2;
const alCuadrado = (n) => n * n;

describe("pipe", () => {
  test("aplica de izquierda a derecha", () => {
    expect(pipe(masUno, doble)(5)).toBe(12);
    expect(pipe(doble, masUno)(5)).toBe(11);
  });

  test("encadena tres o más funciones", () => {
    expect(pipe(masUno, doble, alCuadrado)(2)).toBe(36);
  });

  test("sin funciones devuelve el valor tal cual", () => {
    expect(pipe()(7)).toBe(7);
    const obj = {};
    expect(pipe()(obj)).toBe(obj);
  });

  test("con una sola función es esa función", () => {
    expect(pipe(doble)(4)).toBe(8);
  });

  test("funciona con cadenas y arrays", () => {
    const limpiar = (s) => s.trim();
    const palabras = (s) => s.split(" ");
    const contar = (ws) => ws.length;
    expect(pipe(limpiar, palabras, contar)("  hola mundo cruel ")).toBe(3);
  });
});

describe("compose", () => {
  test("aplica de derecha a izquierda", () => {
    expect(compose(masUno, doble)(5)).toBe(11);
    expect(compose(doble, masUno)(5)).toBe(12);
  });

  test("encadena tres o más funciones", () => {
    expect(compose(alCuadrado, doble, masUno)(2)).toBe(36);
  });

  test("sin funciones devuelve el valor tal cual", () => {
    expect(compose()(7)).toBe(7);
  });

  test("es la misma composición que pipe con la lista invertida", () => {
    const fns = [masUno, doble, alCuadrado];
    expect(compose(...fns)(3)).toBe(pipe(...[...fns].reverse())(3));
  });

  test("no modifica la lista de funciones recibida", () => {
    const fns = Object.freeze([masUno, doble]);
    expect(compose(...fns)(1)).toBe(3);
    expect(fns[0]).toBe(masUno);
  });
});
`,
  },
  solution: {
    "/compose.js": `export const pipe =
  (...fns) =>
  (x) =>
    fns.reduce((acc, f) => f(acc), x);

export const compose =
  (...fns) =>
  (x) =>
    fns.reduceRight((acc, f) => f(acc), x);
`,
  },
  hints: [
    "reduce recorre de izquierda a derecha y reduceRight de derecha a izquierda. El valor inicial es x.",
    "El acumulador es el valor que va pasando de una función a la siguiente: acc = f(acc).",
  ],
};

export const curry: ExerciseDef = {
  id: "fp-currying-curry",
  title: "Un curry genérico",
  concepts: ["fp.currying"],
  instructions:
    "Implementa curry(fn): devuelve una función que acepta los argumentos de fn de uno en uno o en grupos, y llama a fn, pasándole todos los argumentos acumulados, en cuanto ha acumulado fn.length argumentos o más. Con curry(f), f(a, b, c) puede llamarse como c(a)(b)(c), c(a, b)(c), c(a)(b, c) o c(a, b, c). Cada función intermedia es reutilizable: llamarla dos veces no debe compartir argumentos entre las dos llamadas. Si fn no espera argumentos (length 0), curry(fn)() ejecuta fn.",
  starter: {
    "/curry.js": `export function curry(fn) {
  // Devuelve fn tal cual: no es currying.
  return fn;
}
`,
  },
  tests: {
    "/curry.test.js": `import { curry } from "./curry";

const add3 = (a, b, c) => a + b + c;

describe("curry", () => {
  test("acepta los argumentos de uno en uno", () => {
    expect(curry(add3)(1)(2)(3)).toBe(6);
  });

  test("acepta los argumentos en grupos", () => {
    const f = curry(add3);
    expect(f(1, 2)(3)).toBe(6);
    expect(f(1)(2, 3)).toBe(6);
    expect(f(1, 2, 3)).toBe(6);
  });

  test("las funciones parciales son reutilizables e independientes", () => {
    const f = curry(add3);
    const sumaDiez = f(10);
    expect(sumaDiez(1)(2)).toBe(13);
    expect(sumaDiez(5)(5)).toBe(20);
    const sumaDiezYUno = sumaDiez(1);
    expect(sumaDiezYUno(1)).toBe(12);
    expect(sumaDiezYUno(2)).toBe(13);
  });

  test("una función de un solo argumento se ejecuta en la primera llamada", () => {
    expect(curry((x) => x * 2)(21)).toBe(42);
  });

  test("una función sin parámetros se ejecuta al llamarla", () => {
    expect(curry(() => "ok")()).toBe("ok");
  });

  test("conserva los tipos de los valores (objetos, funciones)", () => {
    const apply = curry((fn, x) => fn(x));
    expect(apply((n) => n + 1)(1)).toBe(2);
    const obj = {};
    const id = curry((a, b) => a)(obj);
    expect(id("ignorado")).toBe(obj);
  });

  test("pasa a fn todos los argumentos recibidos, también los sobrantes", () => {
    const count = curry(function (a, b) {
      return arguments.length;
    });
    expect(count(1, 2, 3)).toBe(3);
  });

  test("se puede usar en map con una función de dos argumentos", () => {
    const prefijar = curry((prefijo, texto) => prefijo + texto);
    expect(["a", "b"].map(prefijar("x-"))).toEqual(["x-a", "x-b"]);
  });
});
`,
  },
  solution: {
    "/curry.js": `export function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}
`,
  },
  hints: [
    "fn.length es el número de parámetros formales que espera fn.",
    "Si ya tienes suficientes argumentos, llama a fn. Si no, devuelve una función que reciba más y vuelva a llamar a la versión curriada con todos juntos.",
    "No guardes los argumentos en una variable compartida: pásalos de una llamada a la siguiente para que cada rama sea independiente.",
  ],
};

export const partial: ExerciseDef = {
  id: "fp-currying-partial",
  title: "Aplicación parcial a ambos lados",
  concepts: ["fp.currying"],
  instructions:
    "Implementa partial(fn, ...preset) y partialRight(fn, ...preset). partial fija los primeros argumentos: partial(fn, a)(b, c) llama a fn(a, b, c). partialRight fija los últimos: partialRight(fn, c)(a, b) llama a fn(a, b, c). Ambas conservan el valor de retorno de fn y pasan this tal cual. La función devuelta puede llamarse varias veces sin que se acumulen argumentos.",
  starter: {
    "/partial.js": `export function partial(fn, ...preset) {
  return (...later) => fn(...later);
}

export function partialRight(fn, ...preset) {
  return (...later) => fn(...later);
}
`,
  },
  tests: {
    "/partial.test.js": `import { partial, partialRight } from "./partial";

const greet = (saludo, nombre, signo) => saludo + ", " + nombre + signo;

describe("partial", () => {
  test("fija los primeros argumentos", () => {
    expect(partial(greet, "Hola")("Ana", "!")).toBe("Hola, Ana!");
    expect(partial(greet, "Hola", "Ana")("?")).toBe("Hola, Ana?");
  });

  test("sin argumentos fijos es equivalente a la función original", () => {
    expect(partial(greet)("Hola", "Ana", ".")).toBe("Hola, Ana.");
  });

  test("se puede llamar varias veces sin acumular argumentos", () => {
    const hola = partial(greet, "Hola");
    expect(hola("Ana", "!")).toBe("Hola, Ana!");
    expect(hola("Eva", "?")).toBe("Hola, Eva?");
  });

  test("pasa this", () => {
    const obj = { base: 10, sumar: partial(function (a, b) { return this.base + a + b; }, 1) };
    expect(obj.sumar(2)).toBe(13);
  });

  test("se puede usar como callback de map", () => {
    const elevar = (exp, base) => base ** exp;
    expect([1, 2, 3].map(partial(elevar, 2))).toEqual([1, 4, 9]);
  });
});

describe("partialRight", () => {
  test("fija los últimos argumentos", () => {
    expect(partialRight(greet, "!")("Hola", "Ana")).toBe("Hola, Ana!");
    expect(partialRight(greet, "Ana", "!")("Hola")).toBe("Hola, Ana!");
  });

  test("se puede llamar varias veces sin acumular argumentos", () => {
    const f = partialRight(greet, "!");
    expect(f("Hola", "Ana")).toBe("Hola, Ana!");
    expect(f("Adiós", "Eva")).toBe("Adiós, Eva!");
  });

  test("pasa this", () => {
    const obj = { base: 100, f: partialRight(function (a, b) { return this.base + a + b; }, 1) };
    expect(obj.f(2)).toBe(103);
  });

  test("no modifica la lista de argumentos fijados", () => {
    const preset = Object.freeze(["!"]);
    expect(partialRight(greet, ...preset)("Hola", "Ana")).toBe("Hola, Ana!");
  });
});
`,
  },
  solution: {
    "/partial.js": `export function partial(fn, ...preset) {
  return function (...later) {
    return fn.apply(this, [...preset, ...later]);
  };
}

export function partialRight(fn, ...preset) {
  return function (...later) {
    return fn.apply(this, [...later, ...preset]);
  };
}
`,
  },
  hints: [
    "La diferencia entre las dos es solo el orden en el que juntas los dos grupos de argumentos.",
    "Usa una función normal (no flecha) y fn.apply(this, args) para conservar this.",
  ],
};

export const selectores: ExerciseDef = {
  id: "fp-composicion-selector-pipeline",
  title: "Un selector como tubería",
  concepts: ["fp.composicion", "fp.currying"],
  instructions:
    "Construye un selector con piezas pequeñas curriadas con los datos al final (data-last): map(fn), filter(pred) y sortBy(keyFn) devuelven cada una una función que recibe el array. Ninguna modifica su entrada: sortBy ordena una copia, de menor a mayor clave y de forma estable. Después define pendingTitles con pipe: de una lista de tareas { id, title, priority, done }, descarta las hechas, ordena por priority ascendente y devuelve solo los títulos. pipe ya está implementada.",
  starter: {
    "/selectors.js": `const pipe =
  (...fns) =>
  (x) =>
    fns.reduce((acc, f) => f(acc), x);

export const map = (fn) => (list) => list;
export const filter = (pred) => (list) => list;
export const sortBy = (keyFn) => (list) => list;

// Compón las tres piezas con pipe.
export const pendingTitles = (tasks) => tasks;
`,
  },
  tests: {
    "/selectors.test.js": `import { map, filter, sortBy, pendingTitles } from "./selectors";

const tasks = () =>
  Object.freeze([
    Object.freeze({ id: 1, title: "Tests", priority: 3, done: false }),
    Object.freeze({ id: 2, title: "Deploy", priority: 1, done: false }),
    Object.freeze({ id: 3, title: "Docs", priority: 2, done: true }),
    Object.freeze({ id: 4, title: "Bug", priority: 1, done: false }),
    Object.freeze({ id: 5, title: "Refactor", priority: 3, done: false }),
  ]);

describe("piezas", () => {
  test("map(fn) transforma sin mutar", () => {
    const list = Object.freeze([1, 2, 3]);
    expect(map((n) => n * 2)(list)).toEqual([2, 4, 6]);
  });

  test("filter(pred) filtra sin mutar", () => {
    const list = Object.freeze([1, 2, 3, 4]);
    expect(filter((n) => n % 2 === 0)(list)).toEqual([2, 4]);
  });

  test("sortBy(keyFn) ordena una copia de menor a mayor", () => {
    const list = Object.freeze([10, 9, 80, 1]);
    const result = sortBy((n) => n)(list);
    expect(result).toEqual([1, 9, 10, 80]);
    expect(result).not.toBe(list);
  });

  test("sortBy es estable", () => {
    const result = sortBy((t) => t.priority)(tasks());
    expect(result.map((t) => t.id)).toEqual([2, 4, 3, 1, 5]);
  });

  test("las piezas se reutilizan: cada llamada es independiente", () => {
    const double = map((n) => n * 2);
    expect(double([1, 2])).toEqual([2, 4]);
    expect(double([3])).toEqual([6]);
  });
});

describe("pendingTitles", () => {
  test("descarta hechas, ordena por prioridad y devuelve los títulos", () => {
    expect(pendingTitles(tasks())).toEqual(["Deploy", "Bug", "Tests", "Refactor"]);
  });

  test("no muta la entrada", () => {
    const list = tasks();
    pendingTitles(list);
    expect(list.map((t) => t.id)).toEqual([1, 2, 3, 4, 5]);
  });

  test("una lista vacía da una lista vacía", () => {
    expect(pendingTitles([])).toEqual([]);
  });

  test("si todo está hecho no queda nada", () => {
    expect(pendingTitles([{ id: 1, title: "A", priority: 1, done: true }])).toEqual([]);
  });
});
`,
  },
  solution: {
    "/selectors.js": `const pipe =
  (...fns) =>
  (x) =>
    fns.reduce((acc, f) => f(acc), x);

export const map = (fn) => (list) => list.map((item) => fn(item));
export const filter = (pred) => (list) => list.filter((item) => pred(item));
export const sortBy = (keyFn) => (list) =>
  [...list].sort((a, b) => {
    const ka = keyFn(a);
    const kb = keyFn(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });

export const pendingTitles = pipe(
  filter((t) => !t.done),
  sortBy((t) => t.priority),
  map((t) => t.title),
);
`,
  },
  hints: [
    "Cada pieza tiene la forma (configuración) => (lista) => resultado. La configuración va primero y los datos al final, para que encajen en pipe.",
    "Pasa map(fn) a la lista envolviendo fn en una flecha de un solo argumento, para no recibir el índice por accidente.",
    "pendingTitles = pipe(filter(…), sortBy(…), map(…)): es una función que espera la lista.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [pipeCompose, curry, partial, selectores];
