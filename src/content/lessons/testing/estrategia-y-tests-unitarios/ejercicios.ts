import type { ExerciseDef } from "@/content/types";

const espia: ExerciseDef = {
  id: "testunit-espia-tipado",
  title: "Tu propio vi.fn(), con tipos",
  language: "ts",
  concepts: ["test.unitarios"],
  instructions:
    "Vitest no está en el runner, así que vas a construir una versión mínima de vi.fn() y a tiparla. Implementa crearEspia<A extends unknown[], R = undefined>(impl?: (...args: A) => R), que devuelve una función espía con estas propiedades: calls (array con los argumentos de cada llamada, en orden), results (un elemento por llamada: { type: \"return\", value } o, si la implementación lanzó, { type: \"throw\", value }; el error se vuelve a lanzar), mockReturnValue(valor) (a partir de ahora devuelve siempre ese valor en lugar de ejecutar impl), mockImplementationOnce(fn) (la próxima llamada usa fn; se pueden encadenar varias y se consumen por orden), mockClear() (vacía calls y results y conserva el resto) y mockReset() (hace lo de mockClear y además descarta las implementaciones de una sola vez y el valor fijado, de modo que vuelve a ejecutar impl, como hace vi.fn(impl) en Vitest 5). Sin impl, el espía devuelve undefined. Los métodos de configuración devuelven el propio espía. Es una simplificación de vi.fn(): no hay mock.instances, ni mockReturnValueOnce. Los tests ejecutan el código y también comprueban los tipos con el compilador real: un argumento de tipo equivocado debe dar TS2345 y calls debe tener el tipo de los argumentos de impl. No uses any.",
  starter: {
    "/espia.ts": `export function crearEspia(impl?: any): any {
  return impl ?? (() => undefined);
}
`,
  },
  tests: {
    "/espia.test.ts": `import { crearEspia } from "./espia";

describe("comportamiento", () => {
  test("registra argumentos y resultados", () => {
    const suma = crearEspia((a: number, b: number) => a + b);
    expect(suma(1, 2)).toBe(3);
    expect(suma(5, 5)).toBe(10);
    expect(suma.calls).toEqual([[1, 2], [5, 5]]);
    expect(suma.results).toEqual([
      { type: "return", value: 3 },
      { type: "return", value: 10 },
    ]);
  });

  test("sin implementación devuelve undefined", () => {
    const e = crearEspia<[string], number>();
    expect(e("a")).toBeUndefined();
    expect(e.calls).toEqual([["a"]]);
  });

  test("mockReturnValue sustituye a la implementación", () => {
    const e = crearEspia((n: number) => n * 2);
    e.mockReturnValue(99);
    expect(e(1)).toBe(99);
    expect(e(2)).toBe(99);
  });

  test("mockImplementationOnce se consume por orden y luego vuelve a impl", () => {
    const e = crearEspia(() => "base");
    e.mockImplementationOnce(() => "uno").mockImplementationOnce(() => "dos");
    expect([e(), e(), e(), e()]).toEqual(["uno", "dos", "base", "base"]);
  });

  test("si la implementación lanza, se registra y se vuelve a lanzar", () => {
    const e = crearEspia((): number => {
      throw new Error("boom");
    });
    expect(() => e()).toThrow("boom");
    expect(e.results[0].type).toBe("throw");
    expect(e.calls).toHaveLength(1);
  });

  test("mockClear vacía el historial pero conserva el comportamiento", () => {
    const e = crearEspia((n: number) => n);
    e.mockReturnValue(7);
    e(1);
    e.mockClear();
    expect(e.calls).toEqual([]);
    expect(e.results).toEqual([]);
    expect(e(2)).toBe(7);
  });

  test("mockReset vacía el historial y vuelve a impl", () => {
    const e = crearEspia((n: number) => n + 1);
    e.mockReturnValue(7).mockImplementationOnce(() => 100).mockImplementationOnce(() => 200);
    e(1);
    e.mockReset();
    expect(e.calls).toEqual([]);
    expect(e(1)).toBe(2);
  });

  test("los métodos de configuración encadenan", () => {
    const e = crearEspia((n: number) => n);
    expect(e.mockReturnValue(1)).toBe(e);
    expect(e.mockClear()).toBe(e);
  });
});

describe("tipos", () => {
  const cabecera = 'import { crearEspia } from "./espia";\\n';
  const con = (extra: string) => ({ ...studentFiles(), "/uso.ts": cabecera + extra });

  test("el código del alumno compila en modo estricto y no usa any", async () => {
    await expectNoTypeErrors(studentFiles());
    expect(studentFiles()["/espia.ts"]).not.toMatch(/\\bany\\b/);
  });

  test("uso correcto compila y calls conserva el tipo de los argumentos", async () => {
    await expectNoTypeErrors(
      con(\`const e = crearEspia((a: number, b: number) => a + b);
export const r: number | undefined = e(1, 2);
export const llamadas: [number, number][] = e.calls;\`),
    );
  });

  test("un argumento del tipo equivocado es TS2345", async () => {
    await expectTypeError(con('const e = crearEspia((a: number, b: number) => a + b);\\ne("1", 2);'), 2345);
  });

  test("calls no es de strings: TS2322", async () => {
    await expectTypeError(con("const e = crearEspia((a: number) => a);\\nexport const c: string[][] = e.calls;"), 2322);
  });

  test("mockReturnValue exige el tipo de retorno: TS2345", async () => {
    await expectTypeError(con('const e = crearEspia((a: number) => a * 2);\\ne.mockReturnValue("x");'), 2345);
  });
});
`,
  },
  solution: {
    "/espia.ts": `export type Resultado<R> = { type: "return"; value: R | undefined } | { type: "throw"; value: unknown };

export type Espia<A extends unknown[], R> = {
  (...args: A): R | undefined;
  calls: A[];
  results: Resultado<R>[];
  mockReturnValue(valor: R): Espia<A, R>;
  mockImplementationOnce(fn: (...args: A) => R): Espia<A, R>;
  mockClear(): Espia<A, R>;
  mockReset(): Espia<A, R>;
};

export function crearEspia<A extends unknown[], R = undefined>(impl?: (...args: A) => R): Espia<A, R> {
  const colaUnica: Array<(...args: A) => R> = [];
  let fija: { valor: R } | null = null;

  const espia = ((...args: A): R | undefined => {
    espia.calls.push(args);
    try {
      const unica = colaUnica.shift();
      let valor: R | undefined;
      if (unica) valor = unica(...args);
      else if (fija) valor = fija.valor;
      else valor = impl?.(...args);
      espia.results.push({ type: "return", value: valor });
      return valor;
    } catch (error) {
      espia.results.push({ type: "throw", value: error });
      throw error;
    }
  }) as Espia<A, R>;

  espia.calls = [];
  espia.results = [];
  espia.mockReturnValue = (valor) => {
    fija = { valor };
    return espia;
  };
  espia.mockImplementationOnce = (fn) => {
    colaUnica.push(fn);
    return espia;
  };
  espia.mockClear = () => {
    espia.calls = [];
    espia.results = [];
    return espia;
  };
  espia.mockReset = () => {
    espia.mockClear();
    colaUnica.length = 0;
    fija = null;
    return espia;
  };
  return espia;
}
`,
  },
  hints: [
    "Guarda en una cola las implementaciones de una sola vez y consúltala antes que mockReturnValue y que impl.",
    "Tipa los argumentos con un genérico A extends unknown[]: así calls es A[] y los parámetros se comprueban solos.",
  ],
};

const spyOn: ExerciseDef = {
  id: "testunit-espiar-metodo",
  title: "Tu propio vi.spyOn(): espiar y restaurar",
  concepts: ["test.unitarios"],
  instructions:
    "Modelas vi.spyOn(objeto, \"metodo\"). Implementa espiarMetodo(objeto, nombre): sustituye objeto[nombre] por un espía y lo devuelve. Si objeto[nombre] no es una función, lanza un TypeError con el mensaje \"No se puede espiar \\\"\" + nombre + \"\\\": no es una función\" y no toca el objeto. El espía, por defecto, llama al método original conservando this y los argumentos, y devuelve su resultado; registra en espia.calls los argumentos de cada llamada. espia.mockImplementation(fn) hace que, a partir de ese momento, se ejecute fn en lugar del original (con el mismo this y argumentos) y devuelve el espía. espia.mockRestore() vuelve a dejar el método original en el objeto (mismo valor que antes de espiar) y deja de espiar. Es una simplificación: no gestiona getters ni setters, ni espiar un método dos veces.",
  starter: {
    "/espiar.js": `export function espiarMetodo(objeto, nombre) {
  const espia = (...args) => objeto[nombre](...args);
  espia.calls = [];
  return espia;
}
`,
  },
  tests: {
    "/espiar.test.js": `import { espiarMetodo } from "./espiar";

function crearCuenta() {
  return {
    saldo: 100,
    consultar(extra = 0) {
      return this.saldo + extra;
    },
    nombre: "cuenta",
  };
}

test("el espía llama al original con this y argumentos y registra la llamada", () => {
  const cuenta = crearCuenta();
  const espia = espiarMetodo(cuenta, "consultar");
  expect(cuenta.consultar(5)).toBe(105);
  expect(espia.calls).toEqual([[5]]);
  expect(cuenta.consultar).toBe(espia);
});

test("mockImplementation sustituye el comportamiento, con el mismo this", () => {
  const cuenta = crearCuenta();
  const espia = espiarMetodo(cuenta, "consultar");
  expect(espia.mockImplementation(function (x) { return this.saldo * 2 + (x ?? 0); })).toBe(espia);
  expect(cuenta.consultar(1)).toBe(201);
  expect(espia.calls).toEqual([[1]]);
});

test("mockRestore deja el original y deja de registrar", () => {
  const cuenta = crearCuenta();
  const original = cuenta.consultar;
  const espia = espiarMetodo(cuenta, "consultar");
  espia.mockImplementation(() => -1);
  espia.mockRestore();
  expect(cuenta.consultar).toBe(original);
  expect(cuenta.consultar(1)).toBe(101);
  expect(espia.calls).toEqual([]);
});

test("no se puede espiar lo que no es una función", () => {
  const cuenta = crearCuenta();
  expect(() => espiarMetodo(cuenta, "nombre")).toThrow('No se puede espiar "nombre": no es una función');
  expect(() => espiarMetodo(cuenta, "nada")).toThrow(TypeError);
  expect(cuenta.nombre).toBe("cuenta");
});

test("cada objeto tiene su propio espía", () => {
  const a = crearCuenta();
  const b = crearCuenta();
  const ea = espiarMetodo(a, "consultar");
  b.consultar(1);
  expect(ea.calls).toEqual([]);
});
`,
  },
  solution: {
    "/espiar.js": `export function espiarMetodo(objeto, nombre) {
  const original = objeto[nombre];
  if (typeof original !== "function") {
    throw new TypeError('No se puede espiar "' + nombre + '": no es una función');
  }
  let implementacion = original;
  let activo = true;
  const espia = function (...args) {
    if (activo) espia.calls.push(args);
    return implementacion.apply(this, args);
  };
  espia.calls = [];
  espia.mockImplementation = (fn) => {
    implementacion = fn;
    return espia;
  };
  espia.mockRestore = () => {
    objeto[nombre] = original;
    activo = false;
    espia.calls = [];
  };
  objeto[nombre] = espia;
  return espia;
}
`,
  },
  hints: [
    "Guarda el original antes de sustituirlo y usa function (no flecha) para conservar this.",
    "implementation.apply(this, args) llama con el this de quien invoca.",
  ],
};

const servicio: ExerciseDef = {
  id: "testunit-servicio-inyectable",
  title: "Diseñar para poder probar: cupones con dependencias inyectadas",
  concepts: ["test.unitarios", "test.estrategia"],
  instructions:
    "La función que calcula el total con cupón llamaba directamente a fetch y a Date.now(), y por eso nadie la probaba. Sepáralas: implementa crearCarrito({ obtenerCupon, ahora }), donde obtenerCupon(codigo) es una función asíncrona que devuelve { descuento, caduca } o null, y ahora() devuelve un número (milisegundos). Devuelve un objeto con total(subtotal, codigo), asíncrona, que resuelve { total, aviso }. Reglas, en este orden: (1) si codigo es undefined o una cadena vacía, devuelve { total: subtotal, aviso: null } sin llamar a obtenerCupon; (2) llama a obtenerCupon(codigo); si lanza o rechaza, devuelve { total: subtotal, aviso: \"No pudimos comprobar el cupón\" }; (3) si devuelve null, o un descuento que no esté entre 0 y 1 (ambos incluidos), aviso \"Cupón no válido\"; (4) si caduca (número en ms) es menor que ahora(), aviso \"Cupón caducado\"; (5) en otro caso, total = subtotal * (1 - descuento) redondeado a 2 decimales con Math.round(x * 100) / 100 y aviso null. En los casos con aviso, total es el subtotal sin cambios. Es un diseño por inyección de dependencias: los tests usan funciones falsas en lugar de la red y el reloj reales.",
  starter: {
    "/carrito.js": `export function crearCarrito({ obtenerCupon, ahora }) {
  return {
    async total(subtotal, codigo) {
      return { total: subtotal, aviso: null };
    },
  };
}
`,
  },
  tests: {
    "/carrito.test.js": `import { crearCarrito } from "./carrito";

const AHORA = 1_000_000;

function montar(cupones) {
  const llamadas = [];
  const obtenerCupon = async (codigo) => {
    llamadas.push(codigo);
    const c = cupones[codigo];
    if (c instanceof Error) throw c;
    return c ?? null;
  };
  return { carrito: crearCarrito({ obtenerCupon, ahora: () => AHORA }), llamadas };
}

test("sin código no consulta y devuelve el subtotal", async () => {
  const { carrito, llamadas } = montar({});
  expect(await carrito.total(80)).toEqual({ total: 80, aviso: null });
  expect(await carrito.total(80, "")).toEqual({ total: 80, aviso: null });
  expect(llamadas).toEqual([]);
});

test("aplica el descuento y redondea a 2 decimales", async () => {
  const { carrito, llamadas } = montar({ HALF: { descuento: 0.5, caduca: AHORA + 1 }, DIEZ: { descuento: 0.1, caduca: AHORA } });
  expect(await carrito.total(100, "HALF")).toEqual({ total: 50, aviso: null });
  expect(await carrito.total(19.99, "DIEZ")).toEqual({ total: 17.99, aviso: null });
  expect(llamadas).toEqual(["HALF", "DIEZ"]);
});

test("cupón caducado", async () => {
  const { carrito } = montar({ VIEJO: { descuento: 0.5, caduca: AHORA - 1 } });
  expect(await carrito.total(100, "VIEJO")).toEqual({ total: 100, aviso: "Cupón caducado" });
});

test("cupón inexistente o con descuento fuera de rango", async () => {
  const { carrito } = montar({ RARO: { descuento: 1.5, caduca: AHORA + 5 }, NEG: { descuento: -0.1, caduca: AHORA + 5 }, TODO: { descuento: 1, caduca: AHORA + 5 }, CERO: { descuento: 0, caduca: AHORA + 5 } });
  expect(await carrito.total(100, "NOEXISTE")).toEqual({ total: 100, aviso: "Cupón no válido" });
  expect(await carrito.total(100, "RARO")).toEqual({ total: 100, aviso: "Cupón no válido" });
  expect(await carrito.total(100, "NEG")).toEqual({ total: 100, aviso: "Cupón no válido" });
  expect(await carrito.total(100, "TODO")).toEqual({ total: 0, aviso: null });
  expect(await carrito.total(100, "CERO")).toEqual({ total: 100, aviso: null });
});

test("si la consulta falla no se rompe el carrito", async () => {
  const { carrito } = montar({ CAIDO: new Error("503") });
  expect(await carrito.total(60, "CAIDO")).toEqual({ total: 60, aviso: "No pudimos comprobar el cupón" });
});
`,
  },
  solution: {
    "/carrito.js": `export function crearCarrito({ obtenerCupon, ahora }) {
  return {
    async total(subtotal, codigo) {
      if (!codigo) return { total: subtotal, aviso: null };
      let cupon;
      try {
        cupon = await obtenerCupon(codigo);
      } catch {
        return { total: subtotal, aviso: "No pudimos comprobar el cupón" };
      }
      if (!cupon || !(cupon.descuento >= 0 && cupon.descuento <= 1)) {
        return { total: subtotal, aviso: "Cupón no válido" };
      }
      if (cupon.caduca < ahora()) return { total: subtotal, aviso: "Cupón caducado" };
      return { total: Math.round(subtotal * (1 - cupon.descuento) * 100) / 100, aviso: null };
    },
  };
}
`,
  },
  hints: [
    "Evalúa las reglas en el orden indicado; una vez que sabes el aviso, el total es el subtotal.",
    "Envuelve solo la llamada a obtenerCupon en try/catch.",
  ],
};

const mutantes: ExerciseDef = {
  id: "testunit-mutantes-supervivientes",
  title: "¿Esta suite detecta errores? Mini mutation testing",
  concepts: ["test.estrategia"],
  instructions:
    "Una suite con cobertura del 100% puede no comprobar nada. Una forma de medir si de verdad protege es introducir pequeños errores (mutantes) y ver si algún test falla. Implementa dos funciones. mutantesSupervivientes(mutantes, casos): mutantes es un objeto { nombre: función } y casos un array de { args, esperado }; devuelve, en el orden de las claves de mutantes, los nombres de los mutantes que pasan TODOS los casos (los que sobreviven). Un mutante pasa un caso si fn(...args) devuelve un valor igual a esperado según Object.is; si lanza una excepción, ese caso lo mata. esSuiteFuerte(original, mutantes, casos) devuelve true solo si el original pasa todos los casos Y no sobrevive ningún mutante. Es un modelo muy reducido de herramientas como Stryker: no hay análisis de código ni generación de mutantes.",
  starter: {
    "/mutantes.js": `export function mutantesSupervivientes(mutantes, casos) {
  return [];
}

export function esSuiteFuerte(original, mutantes, casos) {
  return true;
}
`,
  },
  tests: {
    "/mutantes.test.js": `import { mutantesSupervivientes, esSuiteFuerte } from "./mutantes";

const original = (subtotal, socio) => (socio ? subtotal * 0.5 : subtotal);
const mutantes = {
  sinDescuento: (s) => s,
  descuentoMayor: (s, socio) => (socio ? s * 0.25 : s),
  siempreDescuento: (s) => s * 0.5,
  explota: () => {
    throw new Error("x");
  },
};

const soloNoSocio = [{ args: [100, false], esperado: 100 }];
const soloSocio = [{ args: [100, true], esperado: 50 }];
const ambos = [...soloNoSocio, ...soloSocio];

test("una suite que solo prueba el caso sin descuento deja pasar mutantes", () => {
  expect(mutantesSupervivientes(mutantes, soloNoSocio)).toEqual(["sinDescuento", "descuentoMayor"]);
});

test("probar solo el caso de socio deja sobrevivir otros", () => {
  expect(mutantesSupervivientes(mutantes, soloSocio)).toEqual(["siempreDescuento"]);
});

test("con los dos casos no sobrevive ninguno", () => {
  expect(mutantesSupervivientes(mutantes, ambos)).toEqual([]);
});

test("sin casos sobreviven todos, también el que lanza", () => {
  expect(mutantesSupervivientes(mutantes, [])).toEqual(["sinDescuento", "descuentoMayor", "siempreDescuento", "explota"]);
});

test("usa Object.is: NaN coincide con NaN y 0 no coincide con -0", () => {
  const m = { devuelveNaN: () => NaN, devuelveCero: () => 0 };
  expect(mutantesSupervivientes(m, [{ args: [], esperado: NaN }])).toEqual(["devuelveNaN"]);
  expect(mutantesSupervivientes(m, [{ args: [], esperado: -0 }])).toEqual([]);
});

test("esSuiteFuerte exige original correcto y cero supervivientes", () => {
  expect(esSuiteFuerte(original, mutantes, ambos)).toBe(true);
  expect(esSuiteFuerte(original, mutantes, soloNoSocio)).toBe(false);
  expect(esSuiteFuerte(original, {}, [{ args: [100, true], esperado: 49 }])).toBe(false);
  expect(esSuiteFuerte(original, {}, ambos)).toBe(true);
});
`,
  },
  solution: {
    "/mutantes.js": `function pasaCaso(fn, caso) {
  try {
    return Object.is(fn(...caso.args), caso.esperado);
  } catch {
    return false;
  }
}

const pasaTodos = (fn, casos) => casos.every((caso) => pasaCaso(fn, caso));

export function mutantesSupervivientes(mutantes, casos) {
  return Object.keys(mutantes).filter((nombre) => pasaTodos(mutantes[nombre], casos));
}

export function esSuiteFuerte(original, mutantes, casos) {
  return pasaTodos(original, casos) && mutantesSupervivientes(mutantes, casos).length === 0;
}
`,
  },
  hints: [
    "Un mutante sobrevive si every(caso => pasa) es true; un throw cuenta como no pasar.",
    "Object.keys respeta el orden de inserción para claves de texto.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [espia, spyOn, servicio, mutantes];
