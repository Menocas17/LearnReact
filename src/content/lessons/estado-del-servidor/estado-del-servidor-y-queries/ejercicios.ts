import type { ExerciseDef } from "@/content/types";

const cachePeticiones: ExerciseDef = {
  id: "query-ej-cache-de-peticiones",
  title: "Una caché que no repite peticiones",
  concepts: ["query.por-que"],
  instructions:
    "Simplificación: esto modela a mano la idea central de una librería de datos, no usa TanStack Query. Implementa `crearCacheDePeticiones()`, que devuelve `{ obtener(clave, fn) }`. `clave` es un array (dos arrays con el mismo contenido son la misma clave: usa `JSON.stringify`) y `fn` es una función que devuelve una promesa con los datos. `obtener` siempre devuelve una promesa y cumple estas reglas: (1) si ya hay una petición en curso para esa clave, la comparte: `fn` no se vuelve a llamar; (2) si la petición ya terminó con éxito, devuelve el dato guardado sin llamar a `fn`; (3) si `fn` falla, el error se propaga y NO se guarda nada: la siguiente llamada vuelve a llamar a `fn`; (4) claves distintas son independientes.",
  starter: {
    "/cache.js": `export function crearCacheDePeticiones() {
  return {
    // Ahora cada llamada lanza su propia petición
    obtener(clave, fn) {
      return Promise.resolve().then(fn);
    },
  };
}
`,
  },
  tests: {
    "/cache.test.js": `import { crearCacheDePeticiones } from "./cache";

function contador(valor, ms = 5) {
  const fn = () => {
    fn.llamadas++;
    return new Promise((ok) => setTimeout(() => ok(valor), ms));
  };
  fn.llamadas = 0;
  return fn;
}

describe("crearCacheDePeticiones", () => {
  test("tres peticiones simultáneas a la misma clave lanzan una sola", async () => {
    const cache = crearCacheDePeticiones();
    const fn = contador({ nombre: "Ana" });
    const resultados = await Promise.all([
      cache.obtener(["usuario", 1], fn),
      cache.obtener(["usuario", 1], fn),
      cache.obtener(["usuario", 1], fn),
    ]);
    expect(fn.llamadas).toBe(1);
    expect(resultados.map((r) => r.nombre)).toEqual(["Ana", "Ana", "Ana"]);
  });

  test("una vez resuelta, devuelve el dato guardado sin llamar de nuevo", async () => {
    const cache = crearCacheDePeticiones();
    const fn = contador("datos");
    expect(await cache.obtener(["lista"], fn)).toBe("datos");
    expect(await cache.obtener(["lista"], fn)).toBe("datos");
    expect(fn.llamadas).toBe(1);
  });

  test("claves con el mismo contenido son la misma; claves distintas, no", async () => {
    const cache = crearCacheDePeticiones();
    const a = contador("A");
    const b = contador("B");
    expect(await cache.obtener(["usuario", 1], a)).toBe("A");
    expect(await cache.obtener(["usuario", 1], b)).toBe("A");
    expect(await cache.obtener(["usuario", 2], b)).toBe("B");
    expect(a.llamadas).toBe(1);
    expect(b.llamadas).toBe(1);
  });

  test("si falla, el error se propaga a todos los que esperaban y no se guarda", async () => {
    const cache = crearCacheDePeticiones();
    let intento = 0;
    const fn = () => {
      intento++;
      return new Promise((ok, fallo) =>
        setTimeout(() => (intento === 1 ? fallo(new Error("500")) : ok("ok")), 5),
      );
    };
    const p1 = cache.obtener(["x"], fn);
    const p2 = cache.obtener(["x"], fn);
    await expect(p1).rejects.toThrow("500");
    await expect(p2).rejects.toThrow("500");
    expect(intento).toBe(1);
    expect(await cache.obtener(["x"], fn)).toBe("ok");
    expect(intento).toBe(2);
  });

  test("devuelve siempre una promesa", () => {
    const cache = crearCacheDePeticiones();
    const p = cache.obtener(["k"], () => Promise.resolve(1));
    expect(typeof p.then).toBe("function");
  });
});
`,
  },
  solution: {
    "/cache.js": `export function crearCacheDePeticiones() {
  const datos = new Map();
  const enCurso = new Map();
  return {
    obtener(clave, fn) {
      const k = JSON.stringify(clave);
      if (datos.has(k)) return Promise.resolve(datos.get(k));
      if (enCurso.has(k)) return enCurso.get(k);
      const promesa = Promise.resolve()
        .then(fn)
        .then(
          (valor) => {
            datos.set(k, valor);
            enCurso.delete(k);
            return valor;
          },
          (error) => {
            enCurso.delete(k);
            throw error;
          },
        );
      enCurso.set(k, promesa);
      return promesa;
    },
  };
}
`,
  },
  hints: [
    "Necesitas dos Map: uno con los datos ya resueltos y otro con las promesas en curso.",
    "Guarda la promesa en curso ANTES de que termine: así la segunda llamada la encuentra.",
    "Al fallar, borra la promesa en curso y relanza el error; no toques el Map de datos.",
  ],
};

const tipoResultado: ExerciseDef = {
  id: "query-ej-tipo-resultado",
  title: "El tipo del resultado de una query",
  language: "ts",
  concepts: ["query.queries"],
  instructions:
    "Escribe en `/resultado.ts` el tipo `QueryResult<T>` como una unión discriminada por `status`, con tres variantes y las tres propiedades `status`, `data` y `error` en todas: `\"pending\"` (`data` es `undefined` y `error` es `null`), `\"error\"` (`data` es `undefined` y `error` es un `Error`) y `\"success\"` (`data` es `T` y `error` es `null`). Así, tras comprobar `q.status === \"success\"`, TypeScript sabe que `q.data` es `T` sin `undefined`, y sin comprobar el estado `q.data.length` da error. No uses `any` (es una simplificación del tipo de resultado de `useQuery`, no el tipo real de la librería).",
  starter: {
    "/resultado.ts": `export type QueryResult<T> = {
  status: string;
  data: T | undefined;
  error: Error | null;
};
`,
  },
  tests: {
    "/resultado.test.ts": `const uso = \`
import type { QueryResult } from "./resultado";

export function titulo(q: QueryResult<string[]>): string {
  if (q.status === "pending") return "Cargando…";
  if (q.status === "error") return q.error.message;
  return q.data.join(", ");
}

export function nulo(q: QueryResult<number>): null | undefined {
  if (q.status === "success") {
    const e: null = q.error;
    return e;
  }
  return undefined;
}

export const a: QueryResult<number> = { status: "pending", data: undefined, error: null };
export const b: QueryResult<number> = { status: "error", data: undefined, error: new Error("x") };
export const c: QueryResult<number> = { status: "success", data: 1, error: null };
\`;

const sinNarrowing = \`
import type { QueryResult } from "./resultado";
export function largo(q: QueryResult<string[]>) {
  return q.data.length;
}
\`;

test("el tipo permite estrechar con status y acceder a data/error sin comprobaciones extra", async () => {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
});

test("sin comprobar status, data puede ser undefined (TS18048)", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": sinNarrowing }, 18048);
});

test("un success con un data del tipo equivocado da TS2322", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": 'import type { QueryResult } from "./resultado";\\nexport const x: QueryResult<number> = { status: "success", data: "no", error: null };',
    },
    2322,
  );
});

test("un error sin Error no es válido (TS2322)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": 'import type { QueryResult } from "./resultado";\\nexport const x: QueryResult<number> = { status: "error", data: undefined, error: null };',
    },
    2322,
  );
});

test("un pending con datos no es válido (TS2322)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": 'import type { QueryResult } from "./resultado";\\nexport const x: QueryResult<number> = { status: "pending", data: 1, error: null };',
    },
    2322,
  );
});

test("no usa any", () => {
  expect(studentFiles()["/resultado.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/resultado.ts": `export type QueryResult<T> =
  | { status: "pending"; data: undefined; error: null }
  | { status: "error"; data: undefined; error: Error }
  | { status: "success"; data: T; error: null };
`,
  },
  hints: [
    "Cada variante lleva un `status` con un tipo literal distinto: eso es lo que permite estrechar.",
    "Las tres variantes declaran las mismas propiedades; cambia lo que vale cada una.",
  ],
};

const hookMinimo: ExerciseDef = {
  id: "query-ej-usequery-minimo",
  title: "Un useQuery mínimo (y sin carreras)",
  language: "tsx",
  concepts: ["query.queries"],
  instructions:
    "Simplificación: es un `useQuery` casero sin caché, solo para ver qué hace falta por dentro; no es el de TanStack Query. Implementa `useQueryMini({ queryKey, queryFn })`, que devuelve `{ status, data, error }`. `status` es `\"pending\"` (sin datos aún), `\"success\"` o `\"error\"`. La consulta se vuelve a lanzar cuando cambia el CONTENIDO de `queryKey` (no su identidad: el array se crea en cada render), `queryFn` se llama una vez por clave y se ignora la respuesta de una clave anterior que llega tarde. Al cambiar la clave, el primer render con la clave nueva ya debe devolver `pending` con `data` `undefined`: nunca se pinta el dato de la clave anterior, ni por un instante.",
  starter: {
    "/use-query.tsx": `import { useEffect, useState } from "react";

export function useQueryMini({ queryKey, queryFn }) {
  const [state, setState] = useState({ status: "pending", data: undefined, error: null });

  useEffect(() => {
    queryFn().then(
      (data) => setState({ status: "success", data, error: null }),
      (error) => setState({ status: "error", data: undefined, error }),
    );
  }, []);

  return state;
}
`,
  },
  tests: {
    "/use-query.test.tsx": `import { render, act } from "learnreact/dom";
import { useQueryMini } from "./use-query";

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => {
    resolve = ok;
    reject = fallo;
  });
  return { promise, resolve, reject };
}

function montar() {
  const pedidos = {};
  const pintados = [];
  const fn = (id) => {
    pedidos[id] = pedidos[id] ?? [];
    const d = deferred();
    pedidos[id].push(d);
    return d.promise;
  };
  function Perfil({ id }) {
    const q = useQueryMini({ queryKey: ["usuario", id], queryFn: () => fn(id) });
    const texto = q.status + ":" + (q.status === "success" ? q.data : q.status === "error" ? q.error.message : "-");
    pintados.push(texto);
    return <p>{texto}</p>;
  }
  return { Perfil, pedidos, pintados };
}

test("empieza en pending sin datos y pasa a success", async () => {
  const { Perfil, pedidos } = montar();
  const view = await render(<Perfil id={1} />);
  expect(view.text()).toBe("pending:-");
  expect(pedidos[1].length).toBe(1);
  await act(async () => {
    pedidos[1][0].resolve("Ana");
    await pedidos[1][0].promise;
  });
  expect(view.text()).toBe("success:Ana");
});

test("un rechazo deja status error con el error", async () => {
  const { Perfil, pedidos } = montar();
  const view = await render(<Perfil id={1} />);
  await act(async () => {
    pedidos[1][0].reject(new Error("500"));
    await pedidos[1][0].promise.catch(() => {});
  });
  expect(view.text()).toBe("error:500");
});

test("cambiar el contenido de la clave vuelve a pedir y nunca pinta el dato anterior", async () => {
  const { Perfil, pedidos, pintados } = montar();
  const view = await render(<Perfil id={1} />);
  await act(async () => {
    pedidos[1][0].resolve("Ana");
    await pedidos[1][0].promise;
  });
  expect(view.text()).toBe("success:Ana");
  const antes = pintados.length;
  await view.rerender(<Perfil id={2} />);
  expect(view.text()).toBe("pending:-");
  expect(pintados.slice(antes).includes("success:Ana")).toBe(false);
  expect(pedidos[2].length).toBe(1);
});

test("la misma clave con otro array equivalente no relanza la petición", async () => {
  const { Perfil, pedidos } = montar();
  const view = await render(<Perfil id={1} />);
  await view.rerender(<Perfil id={1} />);
  await view.rerender(<Perfil id={1} />);
  expect(pedidos[1].length).toBe(1);
});

test("una respuesta tardía de la clave anterior se ignora", async () => {
  const { Perfil, pedidos } = montar();
  const view = await render(<Perfil id={1} />);
  await view.rerender(<Perfil id={2} />);
  await act(async () => {
    pedidos[2][0].resolve("Bea");
    await pedidos[2][0].promise;
  });
  expect(view.text()).toBe("success:Bea");
  await act(async () => {
    pedidos[1][0].resolve("Ana");
    await pedidos[1][0].promise;
  });
  expect(view.text()).toBe("success:Bea");
});
`,
  },
  solution: {
    "/use-query.tsx": `import { useEffect, useState } from "react";

const PENDIENTE = { status: "pending", data: undefined, error: null };

export function useQueryMini({ queryKey, queryFn }) {
  const hash = JSON.stringify(queryKey);
  const [resultado, setResultado] = useState({ hash: "", ...PENDIENTE });

  useEffect(() => {
    let ignorar = false;
    queryFn().then(
      (data) => {
        if (!ignorar) setResultado({ hash, status: "success", data, error: null });
      },
      (error) => {
        if (!ignorar) setResultado({ hash, status: "error", data: undefined, error });
      },
    );
    return () => {
      ignorar = true;
    };
  }, [hash]);

  // Si el resultado guardado es de otra clave, esta clave aún no tiene datos
  if (resultado.hash !== hash) return PENDIENTE;
  return { status: resultado.status, data: resultado.data, error: resultado.error };
}
`,
  },
  hints: [
    "Usa JSON.stringify(queryKey) como dependencia del efecto: el contenido, no la identidad del array.",
    "Guarda en el estado la clave a la que pertenece cada resultado.",
    "En el render, si la clave guardada no es la actual, devuelve pending sin tocar el estado.",
    "Limpia el efecto con una bandera para ignorar respuestas que llegan tarde.",
  ],
};

const hashClave: ExerciseDef = {
  id: "query-ej-hash-de-clave",
  title: "Claves de consulta deterministas",
  concepts: ["query.queries"],
  instructions:
    "Simplificación del hash de claves de TanStack Query. Implementa `hashKey(clave)`: lanza un `TypeError` si `clave` no es un array; si lo es, devuelve un string que coincide para dos claves equivalentes y difiere en caso contrario. El ORDEN de las propiedades de un objeto (a cualquier profundidad) no importa; el orden de los elementos de un array SÍ; una propiedad con valor `undefined` en un objeto equivale a no tenerla (como en `JSON.stringify`). Pista de comportamiento: `[\"todos\", { estado, pagina }]` y `[\"todos\", { pagina, estado }]` son la misma consulta; `[\"todos\", estado, pagina]` y `[\"todos\", pagina, estado]` no.",
  starter: {
    "/hash.js": `export function hashKey(clave) {
  return JSON.stringify(clave);
}
`,
  },
  tests: {
    "/hash.test.js": `import { hashKey } from "./hash";

describe("hashKey", () => {
  test("el orden de propiedades de un objeto no importa", () => {
    expect(hashKey(["todos", { estado: "hechas", pagina: 1 }])).toBe(
      hashKey(["todos", { pagina: 1, estado: "hechas" }]),
    );
  });

  test("tampoco en objetos anidados", () => {
    expect(hashKey(["x", { a: { b: 1, c: 2 }, d: [{ e: 1, f: 2 }] }])).toBe(
      hashKey(["x", { d: [{ f: 2, e: 1 }], a: { c: 2, b: 1 } }]),
    );
  });

  test("el orden de los elementos del array sí importa", () => {
    expect(hashKey(["todos", "hechas", 1])).not.toBe(hashKey(["todos", 1, "hechas"]));
  });

  test("una propiedad undefined equivale a no tenerla", () => {
    expect(hashKey(["t", { a: 1, b: undefined }])).toBe(hashKey(["t", { a: 1 }]));
  });

  test("un undefined como elemento del array sí cambia la clave", () => {
    expect(hashKey(["t", undefined, 1])).not.toBe(hashKey(["t", 1]));
  });

  test("valores distintos dan hashes distintos", () => {
    expect(hashKey(["usuario", 1])).not.toBe(hashKey(["usuario", 2]));
    expect(hashKey(["usuario", 1])).not.toBe(hashKey(["usuario", "1"]));
    expect(hashKey(["usuario"])).not.toBe(hashKey(["usuarios"]));
  });

  test("devuelve un string y lanza TypeError si no es un array", () => {
    expect(typeof hashKey(["a"])).toBe("string");
    expect(() => hashKey("usuario")).toThrow(TypeError);
    expect(() => hashKey({ a: 1 })).toThrow(TypeError);
  });
});
`,
  },
  solution: {
    "/hash.js": `function ordenar(valor) {
  if (Array.isArray(valor)) return valor.map(ordenar);
  if (valor !== null && typeof valor === "object" && Object.getPrototypeOf(valor) === Object.prototype) {
    return Object.fromEntries(
      Object.keys(valor)
        .sort()
        .map((k) => [k, ordenar(valor[k])]),
    );
  }
  return valor;
}

export function hashKey(clave) {
  if (!Array.isArray(clave)) throw new TypeError("La clave debe ser un array");
  return JSON.stringify(ordenar(clave));
}
`,
  },
  hints: [
    "JSON.stringify respeta el orden de inserción de las propiedades: ordénalas antes.",
    "Hazlo recursivo: los objetos pueden estar dentro de arrays y de otros objetos.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cachePeticiones, tipoResultado, hookMinimo, hashClave];
