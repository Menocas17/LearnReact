import type { ExerciseDef } from "@/content/types";

const miniRunner: ExerciseDef = {
  id: "tools-mini-test-runner",
  title: "Un mini test runner: describe, test, expect y un informe",
  language: "ts",
  concepts: ["tools.vitest"],
  instructions:
    "Vitest hace bastante más, pero su núcleo es este: registrar tests, ejecutarlos en orden, capturar el fallo de cada uno y mostrar un informe. Implementa crearRunner(), que devuelve { describe, test, expect, ejecutar }. (1) describe(nombre, fn) ejecuta fn en el acto (para registrar lo de dentro) y los describe anidados forman el nombre completo uniéndolos con \" > \" (p. ej. \"Carrito > suma\"). (2) test(nombre, fn) registra un test; fn puede ser síncrona o async. (3) expect(valor) devuelve { toBe, toEqual, toThrow, not }: toBe compara con Object.is; toEqual hace igualdad profunda de arrays y objetos planos (mismas claves y valores, primitivos con Object.is); toThrow(texto?) espera una función que lance un error y, si se da texto, que su mensaje lo contenga; `not` invierte las tres. Un matcher fallido lanza un Error con estos mensajes exactos: toBe/toEqual → `Se esperaba ${fmt(esperado)} y se recibió ${fmt(recibido)}`; con not → `No se esperaba ${fmt(esperado)}`; toThrow sin que lance → `Se esperaba que la función lanzara un error`; con texto que no está en el mensaje → `El error \"${mensaje}\" no contiene \"${texto}\"`; con not y que lance → `No se esperaba que lanzara, pero lanzó \"${mensaje}\"`. fmt(v) es \"undefined\" para undefined y JSON.stringify(v) para el resto. (4) ejecutar() (async) ejecuta los tests en orden de registro, uno tras otro, esperando a los async, y devuelve { total, pasados, fallados, resultados: [{ nombre, ok, error? }] }; un test pasa si no lanza (ni rechaza); si lanza, ok es false y error es el mensaje del Error (o String(valor) si no es un Error). Un test que falla no detiene a los demás. (5) formatearInforme(informe) devuelve el texto: una línea por test (`✓ nombre` o `✗ nombre` seguida de otra línea `    ${error}` si falló) y una última línea `Tests: ${pasados} pasados, ${fallados} fallados, ${total} en total`, separadas por \"\\n\" y sin salto final.",
  starter: {
    "/runner.ts": `export type Resultado = { nombre: string; ok: boolean; error?: string };
export type Informe = { total: number; pasados: number; fallados: number; resultados: Resultado[] };

export function crearRunner() {
  return {
    describe(nombre: string, fn: () => void) {},
    test(nombre: string, fn: () => void | Promise<void>) {},
    expect(valor: unknown): any {
      return {};
    },
    async ejecutar(): Promise<Informe> {
      return { total: 0, pasados: 0, fallados: 0, resultados: [] };
    },
  };
}

export function formatearInforme(informe: Informe): string {
  return "";
}
`,
  },
  tests: {
    "/runner.test.ts": `import { crearRunner, formatearInforme } from "./runner";

describe("crearRunner", () => {
  test("ejecuta los tests en orden y compone el nombre con describe anidados", async () => {
    const r = crearRunner();
    r.describe("Carrito", () => {
      r.test("vacío", () => r.expect(0).toBe(0));
      r.describe("suma", () => {
        r.test("dos y dos", () => r.expect(2 + 2).toBe(4));
      });
    });
    r.test("suelto", () => r.expect(1).toBe(1));
    const informe = await r.ejecutar();
    expect(informe.resultados.map((x) => x.nombre)).toEqual(["Carrito > vacío", "Carrito > suma > dos y dos", "suelto"]);
    expect(informe).toMatchObject({ total: 3, pasados: 3, fallados: 0 });
  });

  test("un test que falla no detiene a los demás y guarda el mensaje", async () => {
    const r = crearRunner();
    r.test("malo", () => r.expect(2).toBe(3));
    r.test("bueno", () => r.expect("a").toBe("a"));
    const informe = await r.ejecutar();
    expect(informe.resultados[0]).toEqual({ nombre: "malo", ok: false, error: "Se esperaba 3 y se recibió 2" });
    expect(informe.resultados[1]).toEqual({ nombre: "bueno", ok: true });
    expect(informe).toMatchObject({ total: 2, pasados: 1, fallados: 1 });
  });

  test("toBe usa Object.is y toEqual compara en profundidad", async () => {
    const r = crearRunner();
    r.test("nan", () => r.expect(NaN).toBe(NaN));
    r.test("cero", () => r.expect(0).toBe(-0));
    r.test("objetos distintos con toBe", () => r.expect({ a: 1 }).toBe({ a: 1 }));
    r.test("igualdad profunda", () => r.expect({ a: [1, { b: 2 }] }).toEqual({ a: [1, { b: 2 }] }));
    r.test("profunda distinta", () => r.expect({ a: [1, 2] }).toEqual({ a: [1, 3] }));
    r.test("claves de más", () => r.expect({ a: 1, b: 2 }).toEqual({ a: 1 }));
    const oks = (await r.ejecutar()).resultados.map((x) => x.ok);
    expect(oks).toEqual([true, false, false, true, false, false]);
  });

  test("mensajes de toEqual, undefined y not", async () => {
    const r = crearRunner();
    r.test("a", () => r.expect({ a: 1 }).toEqual({ a: 2 }));
    r.test("b", () => r.expect(undefined).toBe(null));
    r.test("c", () => r.expect(5).not.toBe(5));
    r.test("d", () => r.expect(5).not.toBe(6));
    r.test("e", () => r.expect([1]).not.toEqual([1]));
    const res = (await r.ejecutar()).resultados;
    expect(res[0].error).toBe('Se esperaba {"a":2} y se recibió {"a":1}');
    expect(res[1].error).toBe("Se esperaba null y se recibió undefined");
    expect(res[2].error).toBe("No se esperaba 5");
    expect(res[3].ok).toBe(true);
    expect(res[4].error).toBe("No se esperaba [1]");
  });

  test("toThrow", async () => {
    const r = crearRunner();
    r.test("lanza", () => r.expect(() => { throw new Error("boom total"); }).toThrow());
    r.test("con texto", () => r.expect(() => { throw new Error("boom total"); }).toThrow("total"));
    r.test("texto distinto", () => r.expect(() => { throw new Error("boom"); }).toThrow("otro"));
    r.test("no lanza", () => r.expect(() => 1).toThrow());
    r.test("not.toThrow ok", () => r.expect(() => 1).not.toThrow());
    r.test("not.toThrow falla", () => r.expect(() => { throw new Error("x"); }).not.toThrow());
    const res = (await r.ejecutar()).resultados;
    expect(res.map((x) => x.ok)).toEqual([true, true, false, false, true, false]);
    expect(res[2].error).toBe('El error "boom" no contiene "otro"');
    expect(res[3].error).toBe("Se esperaba que la función lanzara un error");
    expect(res[5].error).toBe('No se esperaba que lanzara, pero lanzó "x"');
  });

  test("espera a los tests async y recoge los rechazos y los errores no Error", async () => {
    const r = crearRunner();
    const orden: string[] = [];
    r.test("lento", async () => {
      await Promise.resolve();
      await Promise.resolve();
      orden.push("lento");
    });
    r.test("después", () => {
      orden.push("después");
    });
    r.test("rechaza", async () => {
      throw new Error("async mal");
    });
    r.test("lanza texto", () => {
      throw "texto suelto";
    });
    const res = (await r.ejecutar()).resultados;
    expect(orden).toEqual(["lento", "después"]);
    expect(res[2]).toEqual({ nombre: "rechaza", ok: false, error: "async mal" });
    expect(res[3]).toEqual({ nombre: "lanza texto", ok: false, error: "texto suelto" });
  });

  test("formatearInforme", () => {
    const texto = formatearInforme({
      total: 2,
      pasados: 1,
      fallados: 1,
      resultados: [
        { nombre: "suma", ok: true },
        { nombre: "resta", ok: false, error: "Se esperaba 1 y se recibió 2" },
      ],
    });
    expect(texto).toBe(
      ["✓ suma", "✗ resta", "    Se esperaba 1 y se recibió 2", "Tests: 1 pasados, 1 fallados, 2 en total"].join("\\n"),
    );
  });
});
`,
  },
  solution: {
    "/runner.ts": `export type Resultado = { nombre: string; ok: boolean; error?: string };
export type Informe = { total: number; pasados: number; fallados: number; resultados: Resultado[] };

const fmt = (v: unknown) => (v === undefined ? "undefined" : JSON.stringify(v));

function iguales(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && iguales((a as any)[k], (b as any)[k]));
}

function mensajeDe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function crearRunner() {
  const tests: { nombre: string; fn: () => void | Promise<void> }[] = [];
  const pila: string[] = [];

  function matchers(valor: unknown, invertido: boolean) {
    const comprobar = (cumple: boolean, esperado: unknown, ejecutar = true) => {
      void ejecutar;
      if (cumple === invertido) {
        throw new Error(
          invertido
            ? \`No se esperaba \${fmt(esperado)}\`
            : \`Se esperaba \${fmt(esperado)} y se recibió \${fmt(valor)}\`,
        );
      }
    };
    return {
      toBe: (esperado: unknown) => comprobar(Object.is(valor, esperado), esperado),
      toEqual: (esperado: unknown) => comprobar(iguales(valor, esperado), esperado),
      toThrow: (texto?: string) => {
        let error: unknown;
        let lanzo = false;
        try {
          (valor as () => unknown)();
        } catch (e) {
          lanzo = true;
          error = e;
        }
        if (invertido) {
          if (lanzo) throw new Error(\`No se esperaba que lanzara, pero lanzó "\${mensajeDe(error)}"\`);
          return;
        }
        if (!lanzo) throw new Error("Se esperaba que la función lanzara un error");
        if (texto !== undefined && !mensajeDe(error).includes(texto)) {
          throw new Error(\`El error "\${mensajeDe(error)}" no contiene "\${texto}"\`);
        }
      },
    };
  }

  return {
    describe(nombre: string, fn: () => void) {
      pila.push(nombre);
      try {
        fn();
      } finally {
        pila.pop();
      }
    },
    test(nombre: string, fn: () => void | Promise<void>) {
      tests.push({ nombre: [...pila, nombre].join(" > "), fn });
    },
    expect(valor: unknown) {
      return { ...matchers(valor, false), not: matchers(valor, true) };
    },
    async ejecutar(): Promise<Informe> {
      const resultados: Resultado[] = [];
      for (const { nombre, fn } of tests) {
        try {
          await fn();
          resultados.push({ nombre, ok: true });
        } catch (e) {
          resultados.push({ nombre, ok: false, error: mensajeDe(e) });
        }
      }
      const pasados = resultados.filter((r) => r.ok).length;
      return { total: resultados.length, pasados, fallados: resultados.length - pasados, resultados };
    },
  };
}

export function formatearInforme(informe: Informe): string {
  const lineas: string[] = [];
  for (const r of informe.resultados) {
    lineas.push(\`\${r.ok ? "✓" : "✗"} \${r.nombre}\`);
    if (!r.ok && r.error !== undefined) lineas.push(\`    \${r.error}\`);
  }
  lineas.push(\`Tests: \${informe.pasados} pasados, \${informe.fallados} fallados, \${informe.total} en total\`);
  return lineas.join("\\n");
}
`,
  },
  hints: [
    "Guarda los tests en un array con su nombre completo y recorre el array con for...of y await.",
    "Para describe, usa una pila de nombres: push antes de llamar a fn y pop después.",
  ],
};

const mock: ExerciseDef = {
  id: "tools-vi-fn-propio",
  title: "Tu propio vi.fn: mock.calls, mockReturnValue y un espía",
  language: "ts",
  concepts: ["tools.vitest"],
  instructions:
    "Modelas el comportamiento básico de los mocks de Vitest con código propio (no es Vitest real). Implementa fn(impl?), que devuelve una función con: `mock.calls` (array con los argumentos de cada llamada) y `mock.results` (array de { type: \"return\" | \"throw\", value } por llamada, en el mismo orden). Qué hace al llamarla, por prioridad: (1) si hay valores en la cola de `mockReturnValueOnce(v)`, devuelve el primero y lo consume; (2) si no, usa la última configuración con `mockReturnValue(v)` o `mockImplementation(f)` (la más reciente sustituye a la anterior); (3) si no, la implementación `impl` dada a fn; (4) si no, devuelve undefined. Las llamadas se registran antes de ejecutar; si la implementación lanza, se guarda { type: \"throw\", value: error } y se relanza el error. `mockReturnValue`, `mockReturnValueOnce` y `mockImplementation` devuelven el propio mock para encadenar. `mockClear()` borra calls y results pero conserva la configuración. Además, espiar(objeto, nombre) sustituye objeto[nombre] por un mock que por defecto llama al método original (con el mismo this) y añade `mockRestore()`, que vuelve a poner el original.",
  starter: {
    "/mock.ts": `export function fn(impl?: (...args: any[]) => any): any {
  // Por ahora una función que no registra nada
  return () => undefined;
}

export function espiar(objeto: any, nombre: string): any {
  return fn();
}
`,
  },
  tests: {
    "/mock.test.ts": `import { fn, espiar } from "./mock";

describe("fn", () => {
  test("sin implementación devuelve undefined y registra los argumentos", () => {
    const f = fn();
    expect(f(1, "a")).toBeUndefined();
    f();
    expect(f.mock.calls).toEqual([[1, "a"], []]);
    expect(f.mock.results).toEqual([
      { type: "return", value: undefined },
      { type: "return", value: undefined },
    ]);
  });

  test("usa la implementación inicial", () => {
    const f = fn((a: number, b: number) => a + b);
    expect(f(2, 3)).toBe(5);
    expect(f.mock.results[0]).toEqual({ type: "return", value: 5 });
  });

  test("mockReturnValue sustituye a la implementación y es encadenable", () => {
    const f = fn((a: number) => a * 2);
    expect(f.mockReturnValue(7)).toBe(f);
    expect(f(10)).toBe(7);
    expect(f(10)).toBe(7);
  });

  test("la configuración más reciente gana", () => {
    const f = fn();
    f.mockReturnValue(1);
    f.mockImplementation((x: number) => x + 100);
    expect(f(1)).toBe(101);
    f.mockReturnValue(9);
    expect(f(1)).toBe(9);
  });

  test("mockReturnValueOnce tiene prioridad y se consume en orden", () => {
    const f = fn(() => "base");
    f.mockReturnValueOnce("uno").mockReturnValueOnce("dos");
    expect([f(), f(), f(), f()]).toEqual(["uno", "dos", "base", "base"]);
  });

  test("si la implementación lanza, se registra el throw y se relanza", () => {
    const error = new Error("boom");
    const f = fn(() => {
      throw error;
    });
    expect(() => f(1)).toThrow("boom");
    expect(f.mock.calls).toEqual([[1]]);
    expect(f.mock.results[0].type).toBe("throw");
    expect(f.mock.results[0].value).toBe(error);
  });

  test("los argumentos se registran aunque falle la llamada", () => {
    const f = fn(() => {
      throw new Error("x");
    });
    try {
      f("a", "b");
    } catch {}
    expect(f.mock.calls[0]).toEqual(["a", "b"]);
  });

  test("mockClear borra el historial y conserva la configuración", () => {
    const f = fn();
    f.mockReturnValue("v");
    f(1);
    f.mockClear();
    expect(f.mock.calls).toEqual([]);
    expect(f.mock.results).toEqual([]);
    expect(f()).toBe("v");
  });
});

describe("espiar", () => {
  test("llama al original con su this y registra", () => {
    const caja = {
      valor: 10,
      suma(n: number) {
        return this.valor + n;
      },
    };
    const espia = espiar(caja, "suma");
    expect(caja.suma(5)).toBe(15);
    expect(espia.mock.calls).toEqual([[5]]);
  });

  test("se puede sustituir el resultado y restaurar el original", () => {
    const api = { ahora: () => "real" };
    const espia = espiar(api, "ahora").mockReturnValue("falso");
    expect(api.ahora()).toBe("falso");
    espia.mockRestore();
    expect(api.ahora()).toBe("real");
  });
});
`,
  },
  solution: {
    "/mock.ts": `type Impl = (...args: any[]) => any;

export function fn(impl?: Impl): any {
  const once: unknown[] = [];
  let actual: Impl | undefined = impl;
  const mock = {
    calls: [] as unknown[][],
    results: [] as { type: "return" | "throw"; value: unknown }[],
  };
  const m: any = function (this: unknown, ...args: unknown[]) {
    mock.calls.push(args);
    try {
      const valor = once.length > 0 ? once.shift() : actual ? actual.apply(this, args) : undefined;
      mock.results.push({ type: "return", value: valor });
      return valor;
    } catch (error) {
      mock.results.push({ type: "throw", value: error });
      throw error;
    }
  };
  m.mock = mock;
  m.mockReturnValue = (v: unknown) => {
    actual = () => v;
    return m;
  };
  m.mockImplementation = (f: Impl) => {
    actual = f;
    return m;
  };
  m.mockReturnValueOnce = (v: unknown) => {
    once.push(v);
    return m;
  };
  m.mockClear = () => {
    mock.calls.length = 0;
    mock.results.length = 0;
    return m;
  };
  return m;
}

export function espiar(objeto: any, nombre: string): any {
  const original = objeto[nombre];
  const m = fn(function (this: unknown, ...args: unknown[]) {
    return original.apply(this, args);
  });
  objeto[nombre] = m;
  m.mockRestore = () => {
    objeto[nombre] = original;
  };
  return m;
}
`,
  },
  hints: [
    "Guarda la cola de valores 'once' aparte de la implementación actual.",
    "Para el this del espía usa una función normal (no flecha) y apply.",
  ],
};

const reloj: ExerciseDef = {
  id: "tools-reloj-falso",
  title: "Un reloj falso: advanceTimersByTime sin esperar de verdad",
  language: "ts",
  concepts: ["tools.vitest"],
  instructions:
    "Los fake timers de Vitest sustituyen setTimeout, setInterval y Date por un reloj que tú controlas, para que un test no dependa del tiempo real. Modelas la idea con código propio (no es Vitest real). Implementa crearRelojFalso(inicio = 0), que devuelve { setTimeout, setInterval, clearTimeout, clearInterval, advanceTimersByTime, runAllTimers, now, getTimerCount }. (1) `now()` es la hora falsa (empieza en `inicio`). (2) setTimeout(cb, ms) y setInterval(cb, ms) devuelven un id numérico (1, 2, 3…) y programan para now()+ms; como hace Node, un retraso menor que 1 o NaN se trata como 1 y los decimales se truncan. clearTimeout/clearInterval cancelan por id (ignora ids desconocidos). (3) advanceTimersByTime(ms) ejecuta, en orden de hora y, a igualdad de hora, en orden de programación, todos los timers cuya hora sea ≤ now()+ms; mientras se ejecuta cada callback, now() vale la hora de ese timer; al terminar, now() vale el instante de partida más ms. Los timers que un callback programa dentro de la ventana también se ejecutan. Un interval se reprograma sumando su retraso y, a efectos de desempate, cuenta como programado de nuevo. (4) runAllTimers() ejecuta todo lo pendiente hasta que no quede nada, avanzando now() hasta cada hora; si se ejecutan más de 10000 callbacks lanza Error con el texto \"bucle infinito\". (5) getTimerCount() son los timers pendientes.",
  starter: {
    "/reloj.ts": `export function crearRelojFalso(inicio = 0) {
  let ahora = inicio;
  return {
    setTimeout(cb: () => void, ms: number): number {
      return 0;
    },
    setInterval(cb: () => void, ms: number): number {
      return 0;
    },
    clearTimeout(id: number): void {},
    clearInterval(id: number): void {},
    advanceTimersByTime(ms: number): void {},
    runAllTimers(): void {},
    now: () => ahora,
    getTimerCount: () => 0,
  };
}
`,
  },
  tests: {
    "/reloj.test.ts": `import { crearRelojFalso } from "./reloj";

describe("crearRelojFalso", () => {
  test("un timeout no se ejecuta hasta que llega su hora", () => {
    const reloj = crearRelojFalso();
    const llamadas: number[] = [];
    reloj.setTimeout(() => llamadas.push(reloj.now()), 1000);
    reloj.advanceTimersByTime(999);
    expect(llamadas).toEqual([]);
    reloj.advanceTimersByTime(1);
    expect(llamadas).toEqual([1000]);
    reloj.advanceTimersByTime(5000);
    expect(llamadas).toEqual([1000]);
  });

  test("ejecuta por orden de hora y, a igualdad, por orden de programación", () => {
    const reloj = crearRelojFalso();
    const log: string[] = [];
    reloj.setTimeout(() => log.push("b"), 10);
    reloj.setTimeout(() => log.push("a"), 5);
    reloj.setTimeout(() => log.push("c"), 10);
    reloj.advanceTimersByTime(10);
    expect(log).toEqual(["a", "b", "c"]);
  });

  test("now() vale la hora del timer dentro del callback y el destino al terminar", () => {
    const reloj = crearRelojFalso(100);
    const horas: number[] = [];
    reloj.setTimeout(() => horas.push(reloj.now()), 30);
    reloj.advanceTimersByTime(50);
    expect(horas).toEqual([130]);
    expect(reloj.now()).toBe(150);
  });

  test("setInterval se repite mientras avanza el reloj", () => {
    const reloj = crearRelojFalso();
    const horas: number[] = [];
    reloj.setInterval(() => horas.push(reloj.now()), 10);
    reloj.advanceTimersByTime(35);
    expect(horas).toEqual([10, 20, 30]);
    reloj.advanceTimersByTime(5);
    expect(horas).toEqual([10, 20, 30, 40]);
  });

  test("los timers que programa un callback dentro de la ventana también se ejecutan", () => {
    const reloj = crearRelojFalso();
    const log: string[] = [];
    reloj.setTimeout(() => {
      log.push("primero@" + reloj.now());
      reloj.setTimeout(() => log.push("segundo@" + reloj.now()), 20);
      reloj.setTimeout(() => log.push("tercero@" + reloj.now()), 200);
    }, 10);
    reloj.advanceTimersByTime(40);
    expect(log).toEqual(["primero@10", "segundo@30"]);
    expect(reloj.getTimerCount()).toBe(1);
  });

  test("clearTimeout y clearInterval cancelan, también desde otro callback", () => {
    const reloj = crearRelojFalso();
    const log: string[] = [];
    const id = reloj.setTimeout(() => log.push("no"), 10);
    reloj.clearTimeout(id);
    const intervalo = reloj.setInterval(() => log.push("tic"), 10);
    reloj.setTimeout(() => reloj.clearInterval(intervalo), 25);
    reloj.advanceTimersByTime(100);
    expect(log).toEqual(["tic", "tic"]);
    expect(reloj.getTimerCount()).toBe(0);
    reloj.clearTimeout(999);
  });

  test("los ids son números crecientes", () => {
    const reloj = crearRelojFalso();
    const a = reloj.setTimeout(() => {}, 1);
    const b = reloj.setInterval(() => {}, 1);
    expect(a).toBe(1);
    expect(b).toBe(2);
  });

  test("un retraso menor que 1 se trata como 1", () => {
    const reloj = crearRelojFalso();
    const log: number[] = [];
    reloj.setTimeout(() => log.push(reloj.now()), 0);
    reloj.setTimeout(() => log.push(reloj.now()), -5);
    reloj.advanceTimersByTime(0);
    expect(log).toEqual([]);
    reloj.advanceTimersByTime(1);
    expect(log).toEqual([1, 1]);
  });

  test("runAllTimers vacía la cola avanzando el reloj", () => {
    const reloj = crearRelojFalso();
    const log: string[] = [];
    reloj.setTimeout(() => log.push("a@" + reloj.now()), 300);
    reloj.setTimeout(() => {
      log.push("b@" + reloj.now());
      reloj.setTimeout(() => log.push("c@" + reloj.now()), 50);
    }, 100);
    reloj.runAllTimers();
    expect(log).toEqual(["b@100", "c@150", "a@300"]);
    expect(reloj.getTimerCount()).toBe(0);
  });

  test("runAllTimers con un interval no termina nunca: debe cortar con un error", () => {
    const reloj = crearRelojFalso();
    let n = 0;
    reloj.setInterval(() => n++, 10);
    expect(() => reloj.runAllTimers()).toThrow("bucle infinito");
    expect(n).toBeGreaterThan(1000);
  });
});
`,
  },
  solution: {
    "/reloj.ts": `type Timer = { id: number; hora: number; seq: number; cb: () => void; intervalo?: number };

export function crearRelojFalso(inicio = 0) {
  let ahora = inicio;
  let siguienteId = 1;
  let seq = 0;
  const timers = new Map<number, Timer>();

  const retraso = (ms: number) => (Number.isNaN(ms) || ms < 1 ? 1 : Math.trunc(ms));

  function programar(cb: () => void, ms: number, repetir: boolean): number {
    const d = retraso(ms);
    const id = siguienteId++;
    timers.set(id, { id, hora: ahora + d, seq: seq++, cb, intervalo: repetir ? d : undefined });
    return id;
  }

  function siguiente(limite: number): Timer | undefined {
    let mejor: Timer | undefined;
    for (const t of timers.values()) {
      if (t.hora > limite) continue;
      if (!mejor || t.hora < mejor.hora || (t.hora === mejor.hora && t.seq < mejor.seq)) mejor = t;
    }
    return mejor;
  }

  function ejecutar(t: Timer) {
    ahora = t.hora;
    if (t.intervalo !== undefined) {
      t.hora += t.intervalo;
      t.seq = seq++;
    } else {
      timers.delete(t.id);
    }
    t.cb();
  }

  const cancelar = (id: number) => {
    timers.delete(id);
  };

  return {
    setTimeout: (cb: () => void, ms: number) => programar(cb, ms, false),
    setInterval: (cb: () => void, ms: number) => programar(cb, ms, true),
    clearTimeout: cancelar,
    clearInterval: cancelar,
    advanceTimersByTime(ms: number): void {
      const destino = ahora + ms;
      for (let t = siguiente(destino); t; t = siguiente(destino)) ejecutar(t);
      ahora = destino;
    },
    runAllTimers(): void {
      let ejecutados = 0;
      for (let t = siguiente(Infinity); t; t = siguiente(Infinity)) {
        if (++ejecutados > 10000) throw new Error("Se superaron 10000 callbacks: posible bucle infinito");
        ejecutar(t);
      }
    },
    now: () => ahora,
    getTimerCount: () => timers.size,
  };
}
`,
  },
  hints: [
    "Guarda los timers en un Map por id y busca siempre el siguiente por (hora, orden de programación).",
    "Un interval no se borra al ejecutarse: se reprograma sumando su retraso.",
  ],
};

const stack: ExerciseDef = {
  id: "tools-parsear-stack-trace",
  title: "Leer un stack trace: parsearlo y traducirlo con un source map simplificado",
  language: "ts",
  concepts: ["tools.debugging"],
  instructions:
    "Un stack trace de V8 (Node y Chrome) tiene una línea de mensaje y después una línea `    at …` por cada frame. Implementa tres funciones. (1) parsearStack(stack) → { mensaje, frames }: `mensaje` son las líneas anteriores al primer frame (unidas con \"\\n\"); cada frame es { funcion, archivo, linea, columna, asincrono }. Un frame con función se escribe `at nombre (ruta:linea:columna)` y uno anónimo `at ruta:linea:columna` (funcion: null); un prefijo `async ` marca asincrono: true y no forma parte del nombre; `new Foo` se conserva tal cual como nombre. La ruta puede contener `:` (URLs, `file:///…`). Los frames sin posición (p. ej. `at Array.map (<anonymous>)`) se omiten. (2) aOriginal(frame, mapas): traduce un frame del código empaquetado al original con un source map simplificado: mapas[archivoGenerado] es una lista de segmentos { gen: { linea, columna }, orig: { archivo, linea, columna, nombre? } } (posiciones de 1, como en el stack; en un source map real el formato es distinto y está codificado). Se usa el segmento de la misma línea con la mayor columna generada ≤ la columna del frame; devuelve un frame nuevo con archivo, linea y columna originales y, si el segmento trae `nombre`, ese nombre como funcion. Si no hay segmento aplicable, devuelve el frame tal cual. (3) formatearFrame(frame): `nombre (archivo:linea:columna)` o, si es anónimo, `archivo:linea:columna`.",
  starter: {
    "/stack.ts": `export type Frame = {
  funcion: string | null;
  archivo: string;
  linea: number;
  columna: number;
  asincrono: boolean;
};
export type Posicion = { linea: number; columna: number };
export type Segmento = {
  gen: Posicion;
  orig: { archivo: string; linea: number; columna: number; nombre?: string };
};

export function parsearStack(stack: string): { mensaje: string; frames: Frame[] } {
  return { mensaje: stack, frames: [] };
}

export function aOriginal(frame: Frame, mapas: Record<string, Segmento[]>): Frame {
  return frame;
}

export function formatearFrame(frame: Frame): string {
  return "";
}
`,
  },
  tests: {
    "/stack.test.ts": `import { parsearStack, aOriginal, formatearFrame, type Frame, type Segmento } from "./stack";

const stack = [
  "TypeError: Cannot read properties of undefined (reading 'precio')",
  "    at total (/app/src/carrito.js:12:21)",
  "    at new Carrito (/app/src/carrito.js:5:10)",
  "    at async cargar (file:///app/src/pagina.js:30:9)",
  "    at Array.map (<anonymous>)",
  "    at https://miapp.com/assets/main.8f3a1c.js:1:20931",
].join("\\n");

describe("parsearStack", () => {
  test("separa el mensaje de los frames", () => {
    const r = parsearStack(stack);
    expect(r.mensaje).toBe("TypeError: Cannot read properties of undefined (reading 'precio')");
    expect(r.frames).toHaveLength(4);
  });

  test("frames con nombre, new y async", () => {
    const [a, b, c] = parsearStack(stack).frames;
    expect(a).toEqual({ funcion: "total", archivo: "/app/src/carrito.js", linea: 12, columna: 21, asincrono: false });
    expect(b.funcion).toBe("new Carrito");
    expect(c).toEqual({ funcion: "cargar", archivo: "file:///app/src/pagina.js", linea: 30, columna: 9, asincrono: true });
  });

  test("frame anónimo con URL que contiene dos puntos", () => {
    const f = parsearStack(stack).frames[3];
    expect(f).toEqual({ funcion: null, archivo: "https://miapp.com/assets/main.8f3a1c.js", linea: 1, columna: 20931, asincrono: false });
  });

  test("un mensaje de varias líneas se conserva", () => {
    const r = parsearStack("Error: línea 1\\nlínea 2\\n    at f (/a.js:1:1)");
    expect(r.mensaje).toBe("Error: línea 1\\nlínea 2");
    expect(r.frames).toHaveLength(1);
  });

  test("un stack sin frames", () => {
    expect(parsearStack("Error: nada")).toEqual({ mensaje: "Error: nada", frames: [] });
  });
});

describe("aOriginal", () => {
  const mapas: Record<string, Segmento[]> = {
    "https://miapp.com/assets/main.8f3a1c.js": [
      { gen: { linea: 1, columna: 100 }, orig: { archivo: "src/util.ts", linea: 3, columna: 1, nombre: "formatear" } },
      { gen: { linea: 1, columna: 20000 }, orig: { archivo: "src/carrito.ts", linea: 41, columna: 17, nombre: "total" } },
      { gen: { linea: 1, columna: 21500 }, orig: { archivo: "src/carrito.ts", linea: 60, columna: 3 } },
      { gen: { linea: 2, columna: 0 }, orig: { archivo: "src/otro.ts", linea: 1, columna: 1 } },
    ],
  };
  const frame: Frame = { funcion: "a", archivo: "https://miapp.com/assets/main.8f3a1c.js", linea: 1, columna: 20931, asincrono: false };

  test("usa el segmento de la misma línea con la mayor columna menor o igual", () => {
    expect(aOriginal(frame, mapas)).toEqual({ funcion: "total", archivo: "src/carrito.ts", linea: 41, columna: 17, asincrono: false });
  });

  test("sin nombre en el segmento conserva la función del frame", () => {
    const f = aOriginal({ ...frame, columna: 21600 }, mapas);
    expect(f).toEqual({ funcion: "a", archivo: "src/carrito.ts", linea: 60, columna: 3, asincrono: false });
  });

  test("la columna exacta de un segmento también vale", () => {
    expect(aOriginal({ ...frame, columna: 100 }, mapas).archivo).toBe("src/util.ts");
  });

  test("sin segmento aplicable devuelve el frame tal cual", () => {
    expect(aOriginal({ ...frame, columna: 50 }, mapas)).toEqual({ ...frame, columna: 50 });
    expect(aOriginal({ ...frame, linea: 3 }, mapas)).toEqual({ ...frame, linea: 3 });
    expect(aOriginal({ ...frame, archivo: "otro.js" }, mapas)).toEqual({ ...frame, archivo: "otro.js" });
  });

  test("no modifica el frame original", () => {
    const copia = { ...frame };
    aOriginal(frame, mapas);
    expect(frame).toEqual(copia);
  });
});

describe("formatearFrame", () => {
  test("con y sin nombre", () => {
    expect(formatearFrame({ funcion: "total", archivo: "src/c.ts", linea: 41, columna: 17, asincrono: false })).toBe("total (src/c.ts:41:17)");
    expect(formatearFrame({ funcion: null, archivo: "src/c.ts", linea: 1, columna: 2, asincrono: false })).toBe("src/c.ts:1:2");
  });
});
`,
  },
  solution: {
    "/stack.ts": `export type Frame = {
  funcion: string | null;
  archivo: string;
  linea: number;
  columna: number;
  asincrono: boolean;
};
export type Posicion = { linea: number; columna: number };
export type Segmento = {
  gen: Posicion;
  orig: { archivo: string; linea: number; columna: number; nombre?: string };
};

const POSICION = /^(.*):(\\d+):(\\d+)$/;

export function parsearStack(stack: string): { mensaje: string; frames: Frame[] } {
  const lineas = stack.split("\\n");
  const primero = lineas.findIndex((l) => /^\\s+at /.test(l));
  const fin = primero === -1 ? lineas.length : primero;
  const frames: Frame[] = [];
  for (const linea of lineas.slice(fin)) {
    const m = /^\\s+at (.+)$/.exec(linea);
    if (!m) continue;
    let resto = m[1];
    const asincrono = resto.startsWith("async ");
    if (asincrono) resto = resto.slice("async ".length);
    let funcion: string | null = null;
    let ubicacion = resto;
    if (resto.endsWith(")") && resto.includes(" (")) {
      const i = resto.lastIndexOf(" (");
      funcion = resto.slice(0, i);
      ubicacion = resto.slice(i + 2, -1);
    }
    const p = POSICION.exec(ubicacion);
    if (!p) continue;
    frames.push({ funcion, archivo: p[1], linea: Number(p[2]), columna: Number(p[3]), asincrono });
  }
  return { mensaje: lineas.slice(0, fin).join("\\n"), frames };
}

export function aOriginal(frame: Frame, mapas: Record<string, Segmento[]>): Frame {
  const candidatos = (mapas[frame.archivo] ?? []).filter(
    (s) => s.gen.linea === frame.linea && s.gen.columna <= frame.columna,
  );
  if (candidatos.length === 0) return frame;
  const mejor = candidatos.reduce((a, b) => (b.gen.columna > a.gen.columna ? b : a));
  return {
    ...frame,
    archivo: mejor.orig.archivo,
    linea: mejor.orig.linea,
    columna: mejor.orig.columna,
    funcion: mejor.orig.nombre ?? frame.funcion,
  };
}

export function formatearFrame(frame: Frame): string {
  const pos = \`\${frame.archivo}:\${frame.linea}:\${frame.columna}\`;
  return frame.funcion ? \`\${frame.funcion} (\${pos})\` : pos;
}
`,
  },
  hints: [
    "Busca la primera línea que empiece por espacios y 'at ' para separar el mensaje.",
    "La posición son los dos últimos números: una expresión regular con (.*) voraz al principio la aísla.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniRunner, mock, reloj, stack];
