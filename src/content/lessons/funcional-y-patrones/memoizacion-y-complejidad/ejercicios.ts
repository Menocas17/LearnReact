import type { ExerciseDef } from "@/content/types";

const unir: ExerciseDef = {
  id: "memo-unir-pedidos-clientes",
  title: "Unir pedidos y clientes sin recorrer el array cada vez",
  concepts: ["algo.complejidad", "js.map-set"],
  instructions:
    "unirPedidos(pedidos, clientes) devuelve un array nuevo con un objeto por pedido: todas las propiedades del pedido más `cliente`, que es el cliente con id igual a pedido.clienteId o null si no existe. Ahora cada pedido hace un find sobre todos los clientes. Construye UNA vez un Map indexado por id y consúltalo. Si hay dos clientes con el mismo id, gana el primero. No modifiques los arrays recibidos.",
  starter: {
    "/unir.js": `export function unirPedidos(pedidos, clientes) {
  return pedidos.map((pedido) => ({
    ...pedido,
    cliente: clientes.find((c) => c.id === pedido.clienteId) ?? null,
  }));
}
`,
  },
  tests: {
    "/unir.test.js": `import { unirPedidos } from "./unir";

describe("unirPedidos", () => {
  test("añade el cliente de cada pedido", () => {
    const clientes = [{ id: 1, nombre: "Ana" }, { id: 2, nombre: "Luis" }];
    const pedidos = [{ id: "a", clienteId: 2 }, { id: "b", clienteId: 1 }];
    expect(unirPedidos(pedidos, clientes)).toEqual([
      { id: "a", clienteId: 2, cliente: { id: 2, nombre: "Luis" } },
      { id: "b", clienteId: 1, cliente: { id: 1, nombre: "Ana" } },
    ]);
  });

  test("cliente null cuando no existe", () => {
    const resultado = unirPedidos([{ id: "a", clienteId: 99 }], [{ id: 1 }]);
    expect(resultado[0].cliente).toBeNull();
  });

  test("si hay ids repetidos gana el primer cliente", () => {
    const clientes = [{ id: 1, nombre: "primero" }, { id: 1, nombre: "segundo" }];
    const resultado = unirPedidos([{ id: "a", clienteId: 1 }], clientes);
    expect(resultado[0].cliente.nombre).toBe("primero");
  });

  test("no modifica las entradas y devuelve objetos nuevos", () => {
    const pedido = { id: "a", clienteId: 1 };
    const resultado = unirPedidos([pedido], [{ id: 1 }]);
    expect(pedido).toEqual({ id: "a", clienteId: 1 });
    expect(resultado[0]).not.toBe(pedido);
  });

  test("lee el id de cada cliente un número acotado de veces (no pedidos × clientes)", () => {
    let lecturas = 0;
    const clientes = Array.from({ length: 200 }, (_, i) => ({
      get id() {
        lecturas++;
        return i;
      },
    }));
    const pedidos = Array.from({ length: 200 }, (_, i) => ({ id: i, clienteId: 199 - i }));
    const resultado = unirPedidos(pedidos, clientes);
    const totalLecturas = lecturas;
    expect(resultado).toHaveLength(200);
    expect(resultado[0].cliente === clientes[199]).toBe(true);
    expect(totalLecturas).toBeLessThan(clientes.length * 2 + 1);
  });
});
`,
  },
  solution: {
    "/unir.js": `export function unirPedidos(pedidos, clientes) {
  const porId = new Map();
  for (const cliente of clientes) {
    const id = cliente.id;
    if (!porId.has(id)) porId.set(id, cliente);
  }
  return pedidos.map((pedido) => ({
    ...pedido,
    cliente: porId.get(pedido.clienteId) ?? null,
  }));
}
`,
  },
  hints: [
    "Construye el Map fuera del map de los pedidos: un único recorrido de clientes.",
    "Para que gane el primer cliente con un id repetido, no sobrescribas una clave que ya existe (has).",
    "porId.get(id) devuelve undefined si no existe: ?? null lo convierte en null.",
  ],
};

const memoize: ExerciseDef = {
  id: "memo-memoize-con-clave",
  title: "memoize con función de clave",
  concepts: ["fp.memoizacion", "js.closures", "js.map-set"],
  instructions:
    "Implementa memoize(fn, resolver). Devuelve una función que, para cada clave, llama a fn como mucho una vez y reutiliza el resultado. La clave es resolver(...args); si no pasas resolver, la clave es el primer argumento. Un resultado undefined también cuenta como guardado. Si fn lanza un error, el error se propaga y NO se guarda nada. La función devuelta conserva `this` (se pasa a fn).",
  starter: {
    "/memoize.js": `export function memoize(fn, resolver = (...args) => args[0]) {
  return function (...args) {
    // Falta la caché: ahora se ejecuta fn siempre.
    return fn.apply(this, args);
  };
}
`,
  },
  tests: {
    "/memoize.test.js": `import { memoize } from "./memoize";

describe("memoize", () => {
  test("no vuelve a llamar a fn con el mismo primer argumento", () => {
    let llamadas = 0;
    const doble = memoize((n) => {
      llamadas++;
      return n * 2;
    });
    expect(doble(4)).toBe(8);
    expect(doble(4)).toBe(8);
    expect(doble(5)).toBe(10);
    expect(llamadas).toBe(2);
  });

  test("la clave por defecto es solo el primer argumento", () => {
    const suma = memoize((a, b) => a + b);
    expect(suma(1, 2)).toBe(3);
    expect(suma(1, 100)).toBe(3);
  });

  test("usa el resolver para construir la clave", () => {
    let llamadas = 0;
    const suma = memoize(
      (a, b) => {
        llamadas++;
        return a + b;
      },
      (a, b) => a + "," + b,
    );
    expect(suma(1, 2)).toBe(3);
    expect(suma(1, 100)).toBe(101);
    expect(suma(1, 2)).toBe(3);
    expect(llamadas).toBe(2);
  });

  test("guarda también los resultados undefined y null", () => {
    let llamadas = 0;
    const nada = memoize((x) => {
      llamadas++;
      return x === "u" ? undefined : null;
    });
    nada("u");
    nada("u");
    nada("n");
    nada("n");
    expect(llamadas).toBe(2);
  });

  test("distingue claves de distinto tipo", () => {
    const tipo = memoize((x) => typeof x);
    expect(tipo(1)).toBe("number");
    expect(tipo("1")).toBe("string");
  });

  test("si fn lanza, el error se propaga y no se guarda", () => {
    let llamadas = 0;
    const fragil = memoize((x) => {
      llamadas++;
      if (llamadas === 1) throw new Error("fallo");
      return x;
    });
    expect(() => fragil("k")).toThrow("fallo");
    expect(fragil("k")).toBe("k");
    expect(fragil("k")).toBe("k");
    expect(llamadas).toBe(2);
  });

  test("conserva this", () => {
    const objeto = {
      factor: 3,
      por: memoize(function (n) {
        return n * this.factor;
      }),
    };
    expect(objeto.por(2)).toBe(6);
  });
});
`,
  },
  solution: {
    "/memoize.js": `export function memoize(fn, resolver = (...args) => args[0]) {
  const cache = new Map();
  return function (...args) {
    const key = resolver(...args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}
`,
  },
  hints: [
    "Usa cache.has(key) en lugar de comprobar si cache.get(key) es truthy: así los resultados undefined, null o 0 también se reutilizan.",
    "Guarda en la caché DESPUÉS de llamar a fn: si fn lanza, nunca llega a cache.set.",
    "Para conservar this usa una function normal (no una flecha) y fn.apply(this, args).",
  ],
};

const lru: ExerciseDef = {
  id: "memo-cache-lru",
  title: "Memoización con límite: caché LRU",
  concepts: ["fp.memoizacion", "js.map-set"],
  instructions:
    "Implementa memoizeLRU(fn, max). Funciona como memoize con el primer argumento como clave, pero la caché guarda como mucho `max` resultados: al guardar uno nuevo y superar el límite se expulsa el usado hace más tiempo (LRU). Un acierto cuenta como uso: debe refrescar esa entrada. Pista: un Map recorre sus claves en orden de inserción. Lanza un RangeError si max no es un entero mayor o igual que 1.",
  starter: {
    "/lru.js": `export function memoizeLRU(fn, max) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError("max debe ser un entero >= 1");
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const value = fn(key);
    cache.set(key, value);
    return value;
  };
}
`,
  },
  tests: {
    "/lru.test.js": `import { memoizeLRU } from "./lru";

function contar() {
  const llamadas = [];
  const fn = memoizeLRU((x) => {
    llamadas.push(x);
    return x * 10;
  }, 2);
  return { fn, llamadas };
}

describe("memoizeLRU", () => {
  test("reutiliza resultados dentro del límite", () => {
    const { fn, llamadas } = contar();
    expect(fn(1)).toBe(10);
    expect(fn(1)).toBe(10);
    expect(fn(2)).toBe(20);
    expect(fn(2)).toBe(20);
    expect(llamadas).toEqual([1, 2]);
  });

  test("expulsa la entrada usada hace más tiempo", () => {
    const { fn, llamadas } = contar();
    fn(1);
    fn(2);
    fn(3); // expulsa 1
    fn(2); // sigue en caché
    fn(1); // hay que recalcular
    expect(llamadas).toEqual([1, 2, 3, 1]);
  });

  test("un acierto refresca la entrada", () => {
    const { fn, llamadas } = contar();
    fn(1);
    fn(2);
    fn(1); // refresca 1: ahora el más antiguo es 2
    fn(3); // expulsa 2
    fn(1); // sigue en caché
    fn(2); // recalcula
    expect(llamadas).toEqual([1, 2, 3, 2]);
  });

  test("guarda resultados undefined", () => {
    let llamadas = 0;
    const fn = memoizeLRU(() => {
      llamadas++;
    }, 2);
    fn("a");
    fn("a");
    expect(llamadas).toBe(1);
  });

  test("valida max", () => {
    expect(() => memoizeLRU((x) => x, 0)).toThrow(RangeError);
    expect(() => memoizeLRU((x) => x, 1.5)).toThrow(RangeError);
    expect(() => memoizeLRU((x) => x)).toThrow(RangeError);
  });

  test("con max 1 solo recuerda el último", () => {
    const llamadas = [];
    const fn = memoizeLRU((x) => {
      llamadas.push(x);
      return x;
    }, 1);
    fn("a");
    fn("a");
    fn("b");
    fn("a");
    expect(llamadas).toEqual(["a", "b", "a"]);
  });
});
`,
  },
  solution: {
    "/lru.js": `export function memoizeLRU(fn, max) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError("max debe ser un entero >= 1");
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) {
      const value = cache.get(key);
      cache.delete(key);
      cache.set(key, value);
      return value;
    }
    const value = fn(key);
    cache.set(key, value);
    if (cache.size > max) cache.delete(cache.keys().next().value);
    return value;
  };
}
`,
  },
  hints: [
    "Para refrescar una entrada: bórrala y vuelve a insertarla, así pasa al final del orden.",
    "La clave más antigua es cache.keys().next().value.",
    "Expulsa después de insertar y solo cuando cache.size > max.",
  ],
};

const porObjeto: ExerciseDef = {
  id: "memo-weakmap-por-objeto",
  title: "Caché por identidad de objeto con WeakMap",
  concepts: ["fp.memoizacion", "js.map-set", "js.valor-referencia"],
  instructions:
    "Implementa memoizeByObject(fn): memoiza una función de UN argumento que es un objeto. La clave es la identidad del objeto (no su contenido): dos objetos distintos con el mismo contenido se calculan por separado, y el mismo objeto reutiliza el resultado. Usa un WeakMap para no retener los objetos. Si el argumento no es un objeto, debe lanzar un TypeError (sin llamar a fn).",
  starter: {
    "/por-objeto.js": `export function memoizeByObject(fn) {
  const cache = new Map();
  return (obj) => {
    const key = JSON.stringify(obj);
    if (cache.has(key)) return cache.get(key);
    const value = fn(obj);
    cache.set(key, value);
    return value;
  };
}
`,
  },
  tests: {
    "/por-objeto.test.js": `import { memoizeByObject } from "./por-objeto";

describe("memoizeByObject", () => {
  test("reutiliza el resultado para el mismo objeto", () => {
    let llamadas = 0;
    const nombres = memoizeByObject((o) => {
      llamadas++;
      return Object.keys(o).join(",");
    });
    const config = { a: 1, b: 2 };
    expect(nombres(config)).toBe("a,b");
    expect(nombres(config)).toBe("a,b");
    expect(llamadas).toBe(1);
  });

  test("objetos distintos con el mismo contenido se calculan por separado", () => {
    let llamadas = 0;
    const f = memoizeByObject(() => ++llamadas);
    expect(f({ x: 1 })).toBe(1);
    expect(f({ x: 1 })).toBe(2);
  });

  test("distingue objetos que JSON.stringify confundiría", () => {
    const f = memoizeByObject((o) => o.id);
    const a = { id: 1, fn() {} };
    const b = { id: 2, fn() {} };
    expect(f(a)).toBe(1);
    expect(f(b)).toBe(2);
  });

  test("guarda resultados undefined", () => {
    let llamadas = 0;
    const f = memoizeByObject(() => {
      llamadas++;
    });
    const o = {};
    f(o);
    f(o);
    expect(llamadas).toBe(1);
  });

  test("lanza TypeError con argumentos que no son objetos, sin llamar a fn", () => {
    let llamadas = 0;
    const f = memoizeByObject(() => llamadas++);
    expect(() => f(5)).toThrow(TypeError);
    expect(() => f("texto")).toThrow(TypeError);
    expect(() => f(undefined)).toThrow(TypeError);
    expect(llamadas).toBe(0);
  });

  test("funciona con funciones y arrays como claves", () => {
    const f = memoizeByObject((x) => typeof x);
    const lista = [1, 2];
    const cb = () => {};
    expect(f(lista)).toBe("object");
    expect(f(cb)).toBe("function");
  });
});
`,
  },
  solution: {
    "/por-objeto.js": `export function memoizeByObject(fn) {
  const cache = new WeakMap();
  return (obj) => {
    if (obj === null || (typeof obj !== "object" && typeof obj !== "function")) {
      throw new TypeError("memoizeByObject necesita un objeto");
    }
    if (cache.has(obj)) return cache.get(obj);
    const value = fn(obj);
    cache.set(obj, value);
    return value;
  };
}
`,
  },
  hints: [
    "WeakMap.prototype.has devuelve false con claves que no son objetos, pero set lanza un TypeError: valida antes de llamar a fn.",
    "Recuerda que typeof null es \"object\" y que las funciones también pueden ser claves.",
    "JSON.stringify descarta las funciones y no distingue identidades: por eso el starter falla.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [unir, memoize, lru, porObjeto];
