import type { ExerciseDef } from "@/content/types";

const staleTime: ExerciseDef = {
  id: "cache-ej-stale-time",
  title: "Datos frescos, datos viejos y revalidación",
  concepts: ["query.cache"],
  instructions:
    "Simplificación: un modelo de la caché de TanStack Query con reloj inyectado, no la librería. Implementa `crearCache({ now })`, que devuelve `{ consultar(clave, fn, { staleTime = 0 } = {}) }`. `clave` es un array (compáralo con `JSON.stringify`) y `fn` devuelve una promesa. `consultar` devuelve SIEMPRE y de forma síncrona `{ data, estado, listo }` (y cuando hay que pedir, llama a `fn` dentro de esa misma llamada, no en un microtask posterior): (1) sin entrada en la caché: `estado` es `\"pending\"`, `data` es `undefined` y se lanza `fn`; `listo` es la promesa de esa petición. (2) Con entrada y `now() - actualizadoEn < staleTime`: `estado` es `\"fresh\"`, `data` es el dato guardado, NO se llama a `fn` y `listo` es una promesa ya resuelta con el dato. (3) Con entrada pero vieja (`now() - actualizadoEn >= staleTime`, así que con `staleTime` 0 siempre): `estado` es `\"stale\"`, `data` es el dato viejo (se muestra al instante) y se lanza `fn` para revalidar en segundo plano. Si ya hay una petición en curso para esa clave, se comparte en vez de lanzar otra. `actualizadoEn` es el valor de `now()` en el momento en que la petición TERMINA con éxito.",
  starter: {
    "/cache.js": `export function crearCache({ now }) {
  return {
    consultar(clave, fn, { staleTime = 0 } = {}) {
      // Por ahora siempre pide y nunca guarda
      return { data: undefined, estado: "pending", listo: Promise.resolve().then(fn) };
    },
  };
}
`,
  },
  tests: {
    "/cache.test.js": `import { crearCache } from "./cache";

function montar() {
  const reloj = { t: 0 };
  const cache = crearCache({ now: () => reloj.t });
  let llamadas = 0;
  let version = 0;
  const fn = async () => {
    llamadas++;
    version++;
    return "v" + version;
  };
  return { reloj, cache, fn, llamadas: () => llamadas };
}

describe("crearCache", () => {
  test("sin entrada: pending, sin datos, y se pide", async () => {
    const { cache, fn, llamadas } = montar();
    const r = cache.consultar(["lista"], fn, { staleTime: 1000 });
    expect(r.estado).toBe("pending");
    expect(r.data).toBeUndefined();
    expect(await r.listo).toBe("v1");
    expect(llamadas()).toBe(1);
  });

  test("dentro de staleTime: fresh, sin petición", async () => {
    const { reloj, cache, fn, llamadas } = montar();
    await cache.consultar(["lista"], fn, { staleTime: 1000 }).listo;
    reloj.t = 999;
    const r = cache.consultar(["lista"], fn, { staleTime: 1000 });
    expect(r.estado).toBe("fresh");
    expect(r.data).toBe("v1");
    expect(await r.listo).toBe("v1");
    expect(llamadas()).toBe(1);
  });

  test("al llegar a staleTime está vieja: devuelve el dato viejo y revalida", async () => {
    const { reloj, cache, fn, llamadas } = montar();
    await cache.consultar(["lista"], fn, { staleTime: 1000 }).listo;
    reloj.t = 1000;
    const r = cache.consultar(["lista"], fn, { staleTime: 1000 });
    expect(r.estado).toBe("stale");
    expect(r.data).toBe("v1");
    expect(llamadas()).toBe(2);
    expect(await r.listo).toBe("v2");
    const otra = cache.consultar(["lista"], fn, { staleTime: 1000 });
    expect(otra.estado).toBe("fresh");
    expect(otra.data).toBe("v2");
    expect(llamadas()).toBe(2);
  });

  test("con staleTime 0 (por defecto) los datos están viejos al instante", async () => {
    const { cache, fn, llamadas } = montar();
    await cache.consultar(["lista"], fn).listo;
    const r = cache.consultar(["lista"], fn);
    expect(r.estado).toBe("stale");
    expect(r.data).toBe("v1");
    await r.listo;
    expect(llamadas()).toBe(2);
  });

  test("dos consultas a la vez sobre datos viejos comparten la revalidación", async () => {
    const { cache, fn, llamadas } = montar();
    await cache.consultar(["lista"], fn).listo;
    const a = cache.consultar(["lista"], fn);
    const b = cache.consultar(["lista"], fn);
    await Promise.all([a.listo, b.listo]);
    expect(llamadas()).toBe(2);
  });

  test("actualizadoEn es el momento en que termina la petición, no cuando empieza", async () => {
    const { reloj, cache } = montar();
    const lenta = async () => {
      reloj.t += 500;
      return "lenta";
    };
    await cache.consultar(["x"], lenta, { staleTime: 1000 }).listo; // termina en t = 500
    reloj.t = 1400; // han pasado 900 desde que terminó, 1400 desde que empezó
    expect(cache.consultar(["x"], lenta, { staleTime: 1000 }).estado).toBe("fresh");
  });

  test("las claves son independientes y se comparan por contenido", async () => {
    const { cache, fn, llamadas } = montar();
    await cache.consultar(["usuario", 1], fn, { staleTime: 1000 }).listo;
    expect(cache.consultar(["usuario", 1], fn, { staleTime: 1000 }).estado).toBe("fresh");
    expect(cache.consultar(["usuario", 2], fn, { staleTime: 1000 }).estado).toBe("pending");
    expect(llamadas()).toBe(2);
  });
});
`,
  },
  solution: {
    "/cache.js": `export function crearCache({ now }) {
  const entradas = new Map();
  const enCurso = new Map();

  function lanzar(k, fn) {
    if (enCurso.has(k)) return enCurso.get(k);
    const promesa = new Promise((ok) => ok(fn())) // fn se llama ya, de forma síncrona
      .then(
        (data) => {
          entradas.set(k, { data, actualizadoEn: now() });
          enCurso.delete(k);
          return data;
        },
        (error) => {
          enCurso.delete(k);
          throw error;
        },
      );
    enCurso.set(k, promesa);
    return promesa;
  }

  return {
    consultar(clave, fn, { staleTime = 0 } = {}) {
      const k = JSON.stringify(clave);
      const entrada = entradas.get(k);
      if (!entrada) return { data: undefined, estado: "pending", listo: lanzar(k, fn) };
      if (now() - entrada.actualizadoEn < staleTime) {
        return { data: entrada.data, estado: "fresh", listo: Promise.resolve(entrada.data) };
      }
      return { data: entrada.data, estado: "stale", listo: lanzar(k, fn) };
    },
  };
}
`,
  },
  hints: [
    "Guarda para cada clave el dato y el momento en que terminó la petición.",
    "Compara `now() - actualizadoEn` con `staleTime`: estrictamente menor es fresco, igual o mayor es viejo.",
    "Reutiliza un Map de peticiones en curso, como en el ejercicio de la lección anterior.",
  ],
};

const gcTime: ExerciseDef = {
  id: "cache-ej-gc-time",
  title: "Cuándo se tira lo que nadie mira",
  concepts: ["query.cache"],
  instructions:
    "Simplificación: un barrido manual con reloj inyectado, no el recolector con temporizadores de TanStack Query. Implementa `crearCacheConGc({ now, gcTime = 300000 })`, que devuelve `{ guardar(clave, datos), leer(clave), suscribir(clave), recolectar() }`. `clave` es un array (compáralo con `JSON.stringify`). `guardar` crea la entrada si no existe (sin observadores, inactiva desde `now()`) o actualiza sus datos. `leer` devuelve los datos o `undefined`. `suscribir(clave)` añade un observador (creando la entrada vacía si no existía) y devuelve una función `desuscribir`; cuando se quita el ÚLTIMO observador, la entrada queda inactiva desde `now()`. Llamar dos veces a la misma `desuscribir` solo cuenta una vez. `recolectar()` elimina las entradas SIN observadores que llevan inactivas `gcTime` o más (`now() - inactivaDesde >= gcTime`) y devuelve cuántas eliminó; `gcTime: Infinity` no elimina nunca.",
  starter: {
    "/gc.js": `export function crearCacheConGc({ now, gcTime = 300000 }) {
  const datos = new Map();
  return {
    guardar(clave, valor) {
      datos.set(JSON.stringify(clave), valor);
    },
    leer(clave) {
      return datos.get(JSON.stringify(clave));
    },
    suscribir(clave) {
      return () => {};
    },
    recolectar() {
      return 0;
    },
  };
}
`,
  },
  tests: {
    "/gc.test.js": `import { crearCacheConGc } from "./gc";

function montar(gcTime) {
  const reloj = { t: 0 };
  const cache = crearCacheConGc({ now: () => reloj.t, gcTime });
  return { reloj, cache };
}

describe("crearCacheConGc", () => {
  test("una entrada sin observadores se elimina al cumplirse gcTime, no antes", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    reloj.t = 99;
    expect(cache.recolectar()).toBe(0);
    expect(cache.leer(["a"])).toBe(1);
    reloj.t = 100;
    expect(cache.recolectar()).toBe(1);
    expect(cache.leer(["a"])).toBeUndefined();
  });

  test("con observadores no se elimina nunca, por mucho que pase", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    cache.suscribir(["a"]);
    reloj.t = 100000;
    expect(cache.recolectar()).toBe(0);
    expect(cache.leer(["a"])).toBe(1);
  });

  test("el reloj empieza cuando se va el ÚLTIMO observador", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    const quitar1 = cache.suscribir(["a"]);
    const quitar2 = cache.suscribir(["a"]);
    reloj.t = 500;
    quitar1();
    reloj.t = 700;
    expect(cache.recolectar()).toBe(0);
    quitar2(); // inactiva desde 700
    reloj.t = 799;
    expect(cache.recolectar()).toBe(0);
    reloj.t = 800;
    expect(cache.recolectar()).toBe(1);
  });

  test("volver a suscribirse a tiempo cancela la cuenta y la siguiente empieza de cero", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    const quitar = cache.suscribir(["a"]);
    reloj.t = 500;
    quitar(); // inactiva desde 500
    reloj.t = 599;
    expect(cache.recolectar()).toBe(0);
    const quitarOtra = cache.suscribir(["a"]); // vuelve antes de gcTime
    reloj.t = 700;
    quitarOtra(); // inactiva desde 700
    reloj.t = 799;
    expect(cache.recolectar()).toBe(0);
    reloj.t = 800;
    expect(cache.recolectar()).toBe(1);
  });

  test("desuscribir dos veces con la misma función solo cuenta una", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    const quitarA = cache.suscribir(["a"]);
    cache.suscribir(["a"]);
    quitarA();
    quitarA();
    reloj.t = 1000;
    expect(cache.recolectar()).toBe(0);
    expect(cache.leer(["a"])).toBe(1);
  });

  test("gcTime Infinity no elimina nunca", () => {
    const { reloj, cache } = montar(Infinity);
    cache.guardar(["a"], 1);
    reloj.t = 1e12;
    expect(cache.recolectar()).toBe(0);
    expect(cache.leer(["a"])).toBe(1);
  });

  test("por defecto gcTime son 5 minutos", () => {
    const { reloj, cache } = montar(undefined);
    cache.guardar(["a"], 1);
    reloj.t = 299999;
    expect(cache.recolectar()).toBe(0);
    reloj.t = 300000;
    expect(cache.recolectar()).toBe(1);
  });

  test("recolectar cuenta solo lo eliminado y respeta cada clave", () => {
    const { reloj, cache } = montar(100);
    cache.guardar(["a"], 1);
    cache.guardar(["b"], 2);
    cache.suscribir(["b"]);
    reloj.t = 100;
    expect(cache.recolectar()).toBe(1);
    expect(cache.leer(["a"])).toBeUndefined();
    expect(cache.leer(["b"])).toBe(2);
  });
});
`,
  },
  solution: {
    "/gc.js": `export function crearCacheConGc({ now, gcTime = 300000 }) {
  const entradas = new Map();

  function entrada(k) {
    let e = entradas.get(k);
    if (!e) {
      e = { datos: undefined, observadores: 0, inactivaDesde: now() };
      entradas.set(k, e);
    }
    return e;
  }

  return {
    guardar(clave, valor) {
      entrada(JSON.stringify(clave)).datos = valor;
    },
    leer(clave) {
      return entradas.get(JSON.stringify(clave))?.datos;
    },
    suscribir(clave) {
      const e = entrada(JSON.stringify(clave));
      e.observadores++;
      let activo = true;
      return () => {
        if (!activo) return;
        activo = false;
        e.observadores--;
        if (e.observadores === 0) e.inactivaDesde = now();
      };
    },
    recolectar() {
      let eliminadas = 0;
      for (const [k, e] of entradas) {
        if (e.observadores === 0 && now() - e.inactivaDesde >= gcTime) {
          entradas.delete(k);
          eliminadas++;
        }
      }
      return eliminadas;
    },
  };
}
`,
  },
  hints: [
    "Cada entrada necesita tres cosas: los datos, cuántos observadores tiene y desde cuándo está inactiva.",
    "`Infinity` funciona solo: `now() - desde >= Infinity` nunca es cierto.",
    "Guarda un indicador en cada función `desuscribir` para que una segunda llamada no reste otra vez.",
  ],
};

const planInvalidacion: ExerciseDef = {
  id: "mutaciones-ej-plan-de-invalidacion",
  title: "Qué invalida una mutación",
  concepts: ["query.mutations"],
  instructions:
    "Simplificación del filtrado de `invalidateQueries` de TanStack Query. Implementa `coincide(clave, filtro, { exact = false } = {})` y `planDeInvalidacion(consultas, filtro, opciones)`. `coincide`: por defecto es una coincidencia PARCIAL: `filtro` coincide con `clave` si cada elemento del filtro, en la misma posición, es igual (primitivos con `===`) o, si son objetos o arrays, cada propiedad del filtro coincide parcialmente con la de la clave; así `[\"tareas\"]` coincide con `[\"tareas\", { hechas: true, pagina: 1 }]`, `[\"tareas\", { hechas: true }]` coincide con ella pero no al revés, un filtro más largo que la clave no coincide y `[]` coincide con todo. Con `exact: true` solo coincide si la clave es la misma (mismo contenido, sin importar el orden de las propiedades de los objetos). `planDeInvalidacion(consultas, filtro, opciones)` recibe `[{ clave, activa }]` y devuelve `{ invalidar, refrescar }`: `invalidar` son las claves de las consultas que coinciden (en el orden de entrada), y `refrescar` son las de esas que además están `activa` (las únicas que se vuelven a pedir ya; las inactivas solo se marcan como viejas).",
  starter: {
    "/invalidar.js": `export function coincide(clave, filtro, { exact = false } = {}) {
  return JSON.stringify(clave) === JSON.stringify(filtro);
}

export function planDeInvalidacion(consultas, filtro, opciones) {
  const invalidar = consultas.filter((c) => coincide(c.clave, filtro, opciones)).map((c) => c.clave);
  return { invalidar, refrescar: invalidar };
}
`,
  },
  tests: {
    "/invalidar.test.js": `import { coincide, planDeInvalidacion } from "./invalidar";

describe("coincide", () => {
  test("un filtro es un prefijo de la clave", () => {
    expect(coincide(["tareas"], ["tareas"])).toBe(true);
    expect(coincide(["tareas", { hechas: true, pagina: 1 }], ["tareas"])).toBe(true);
    expect(coincide(["tareas", 7, "detalle"], ["tareas", 7])).toBe(true);
    expect(coincide(["usuarios"], ["tareas"])).toBe(false);
  });

  test("un filtro más largo o más específico no coincide con una clave más corta", () => {
    expect(coincide(["tareas"], ["tareas", 1])).toBe(false);
    expect(coincide(["tareas"], ["tareas", { hechas: true }])).toBe(false);
  });

  test("los objetos coinciden parcialmente", () => {
    expect(coincide(["tareas", { hechas: true, pagina: 1 }], ["tareas", { hechas: true }])).toBe(true);
    expect(coincide(["tareas", { hechas: false, pagina: 1 }], ["tareas", { hechas: true }])).toBe(false);
    expect(coincide(["tareas", { pagina: 1 }], ["tareas", { hechas: true }])).toBe(false);
  });

  test("el filtro vacío coincide con todo", () => {
    expect(coincide(["a", 1], [])).toBe(true);
  });

  test("las posiciones importan", () => {
    expect(coincide(["tareas", "hechas", 1], ["tareas", 1])).toBe(false);
  });

  test("exact exige la misma clave, sin importar el orden de propiedades", () => {
    expect(coincide(["tareas"], ["tareas"], { exact: true })).toBe(true);
    expect(coincide(["tareas", { hechas: true }], ["tareas"], { exact: true })).toBe(false);
    expect(coincide(["tareas", { a: 1, b: 2 }], ["tareas", { b: 2, a: 1 }], { exact: true })).toBe(true);
    expect(coincide(["tareas", { a: 1, b: 2 }], ["tareas", { a: 1 }], { exact: true })).toBe(false);
  });
});

describe("planDeInvalidacion", () => {
  const consultas = [
    { clave: ["tareas"], activa: true },
    { clave: ["tareas", { hechas: true }], activa: true },
    { clave: ["tareas", { hechas: false }], activa: false },
    { clave: ["usuarios"], activa: true },
  ];

  test("marca todas las que coinciden y refresca solo las activas", () => {
    const plan = planDeInvalidacion(consultas, ["tareas"]);
    expect(plan.invalidar).toEqual([["tareas"], ["tareas", { hechas: true }], ["tareas", { hechas: false }]]);
    expect(plan.refrescar).toEqual([["tareas"], ["tareas", { hechas: true }]]);
  });

  test("exact limita el plan a una sola clave", () => {
    const plan = planDeInvalidacion(consultas, ["tareas"], { exact: true });
    expect(plan.invalidar).toEqual([["tareas"]]);
    expect(plan.refrescar).toEqual([["tareas"]]);
  });

  test("un filtro sin coincidencias no hace nada", () => {
    expect(planDeInvalidacion(consultas, ["pedidos"])).toEqual({ invalidar: [], refrescar: [] });
  });

  test("un filtro específico solo toca su consulta", () => {
    const plan = planDeInvalidacion(consultas, ["tareas", { hechas: false }]);
    expect(plan.invalidar).toEqual([["tareas", { hechas: false }]]);
    expect(plan.refrescar).toEqual([]);
  });
});
`,
  },
  solution: {
    "/invalidar.js": `function parcial(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a && b && typeof a === "object" && typeof b === "object") {
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(b) && b.length > a.length) return false;
    return Object.keys(b).every((k) => parcial(a[k], b[k]));
  }
  return false;
}

function ordenar(valor) {
  if (Array.isArray(valor)) return valor.map(ordenar);
  if (valor !== null && typeof valor === "object") {
    return Object.fromEntries(
      Object.keys(valor)
        .sort()
        .map((k) => [k, ordenar(valor[k])]),
    );
  }
  return valor;
}

export function coincide(clave, filtro, { exact = false } = {}) {
  if (exact) return JSON.stringify(ordenar(clave)) === JSON.stringify(ordenar(filtro));
  return parcial(clave, filtro);
}

export function planDeInvalidacion(consultas, filtro, opciones) {
  const coinciden = consultas.filter((c) => coincide(c.clave, filtro, opciones));
  return {
    invalidar: coinciden.map((c) => c.clave),
    refrescar: coinciden.filter((c) => c.activa).map((c) => c.clave),
  };
}
`,
  },
  hints: [
    "La coincidencia parcial es recursiva: compara solo las propiedades (o posiciones) que tiene el filtro; un array solo puede coincidir con otro array, y un filtro más largo que la clave no coincide.",
    "Object.keys del filtro sirve tanto para objetos como para arrays.",
    "Para exact, ordena las propiedades de los objetos antes de serializar.",
  ],
};

const useMutation: ExerciseDef = {
  id: "mutaciones-ej-usemutation-minimo",
  title: "Un useMutation mínimo",
  language: "tsx",
  concepts: ["query.mutations"],
  instructions:
    "Simplificación: un `useMutation` casero con la parte esencial de su comportamiento, no el de TanStack Query. Implementa `useMutationMini({ mutationFn, onSuccess, onError, onSettled })`, que devuelve `{ status, data, error, mutate, mutateAsync }`. `status` empieza en `\"idle\"`; al llamar a `mutate(variables)` pasa a `\"pending\"`. Si `mutationFn(variables)` resuelve, se llama a `onSuccess(data, variables)` y después a `onSettled(data, null, variables)`; si devuelven una promesa, se ESPERA a cada una, y solo cuando terminan ambas el estado pasa a `\"success\"` (con `data`), igual que en TanStack Query. Si falla, se llama a `onError(error, variables)` y después a `onSettled(undefined, error, variables)` (esperando también a las promesas) y entonces el estado pasa a `\"error\"` (con `error`). Un fallo dentro de `onSuccess` o `onSettled` cuenta como fallo de la mutación. `mutate` devuelve `undefined` y nunca lanza ni deja un rechazo sin manejar; `mutateAsync` devuelve una promesa que resuelve con los datos o rechaza con el error. Los callbacks son los de la última renderización.",
  starter: {
    "/use-mutation.tsx": `import { useState } from "react";

export function useMutationMini({ mutationFn, onSuccess, onError, onSettled }) {
  const [estado] = useState({ status: "idle", data: undefined, error: null });
  return { ...estado, mutate() {}, mutateAsync: async () => undefined };
}
`,
  },
  tests: {
    "/use-mutation.test.tsx": `import { renderHook } from "learnreact/dom";
import { useMutationMini } from "./use-mutation";

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => {
    resolve = ok;
    reject = fallo;
  });
  return { promise, resolve, reject };
}

test("empieza en idle", async () => {
  const { result } = await renderHook(() => useMutationMini({ mutationFn: async () => 1 }));
  expect(result.current.status).toBe("idle");
  expect(result.current.data).toBeUndefined();
});

test("mutate pasa por pending y termina en success con los datos", async () => {
  const d = deferred();
  const recibido = [];
  const { result, act } = await renderHook(() =>
    useMutationMini({ mutationFn: (v) => { recibido.push(v); return d.promise; } }),
  );
  let devuelto = "x";
  await act(async () => {
    devuelto = result.current.mutate({ texto: "hola" });
  });
  expect(devuelto).toBeUndefined();
  expect(result.current.status).toBe("pending");
  expect(recibido).toEqual([{ texto: "hola" }]);
  await act(async () => {
    d.resolve("creada");
    await d.promise;
  });
  expect(result.current.status).toBe("success");
  expect(result.current.data).toBe("creada");
});

test("espera a la promesa de onSuccess antes de pasar a success y onSettled va después", async () => {
  const mutacion = deferred();
  const invalidacion = deferred();
  const orden = [];
  const { result, act } = await renderHook(() =>
    useMutationMini({
      mutationFn: () => mutacion.promise,
      onSuccess: (data, v) => { orden.push("onSuccess:" + data + ":" + v); return invalidacion.promise; },
      onSettled: (data, error, v) => { orden.push("onSettled:" + data + ":" + error + ":" + v); },
    }),
  );
  await act(async () => {
    result.current.mutate(7);
  });
  await act(async () => {
    mutacion.resolve("ok");
    await mutacion.promise;
  });
  expect(orden).toEqual(["onSuccess:ok:7"]);
  expect(result.current.status).toBe("pending");
  await act(async () => {
    invalidacion.resolve();
    await invalidacion.promise;
  });
  expect(result.current.status).toBe("success");
  expect(orden).toEqual(["onSuccess:ok:7", "onSettled:ok:null:7"]);
});

test("el estado final se fija cuando terminan onSuccess y onSettled", async () => {
  const asentada = deferred();
  const { result, act } = await renderHook(() =>
    useMutationMini({
      mutationFn: async () => "ok",
      onSettled: () => asentada.promise,
    }),
  );
  await act(async () => {
    result.current.mutate();
  });
  expect(result.current.status).toBe("pending");
  await act(async () => {
    asentada.resolve();
    await asentada.promise;
  });
  expect(result.current.status).toBe("success");
});

test("usa los callbacks de la última renderización", async () => {
  const vistos = [];
  let etiqueta = "a";
  const { result, rerender, act } = await renderHook(() => {
    const e = etiqueta;
    return useMutationMini({
      mutationFn: async () => "ok",
      onSuccess: () => { vistos.push(e); },
    });
  });
  etiqueta = "b";
  await rerender();
  await act(async () => {
    result.current.mutate();
  });
  expect(vistos).toEqual(["b"]);
});

test("un fallo da status error, llama a onError y onSettled, y mutate no lanza", async () => {
  const llamadas = [];
  const { result, act } = await renderHook(() =>
    useMutationMini({
      mutationFn: async () => { throw new Error("500"); },
      onSuccess: () => llamadas.push("onSuccess"),
      onError: (error, v) => llamadas.push("onError:" + error.message + ":" + v),
      onSettled: (data, error, v) => llamadas.push("onSettled:" + data + ":" + error.message + ":" + v),
    }),
  );
  await act(async () => {
    result.current.mutate(3);
  });
  expect(result.current.status).toBe("error");
  expect(result.current.error.message).toBe("500");
  expect(llamadas).toEqual(["onError:500:3", "onSettled:undefined:500:3"]);
});

test("mutateAsync resuelve con los datos o rechaza con el error", async () => {
  let fallar = false;
  const { result, act } = await renderHook(() =>
    useMutationMini({
      mutationFn: async (v) => {
        if (fallar) throw new Error("mal");
        return v * 2;
      },
    }),
  );
  let valor;
  await act(async () => {
    valor = await result.current.mutateAsync(21);
  });
  expect(valor).toBe(42);
  fallar = true;
  let error;
  await act(async () => {
    try {
      await result.current.mutateAsync(1);
    } catch (e) {
      error = e;
    }
  });
  expect(error.message).toBe("mal");
  expect(result.current.status).toBe("error");
});
`,
  },
  solution: {
    "/use-mutation.tsx": `import { useRef, useState } from "react";

export function useMutationMini(opciones) {
  const ultimas = useRef(opciones);
  ultimas.current = opciones;
  const [estado, setEstado] = useState({ status: "idle", data: undefined, error: null });

  async function ejecutar(variables) {
    const { mutationFn, onSuccess, onError, onSettled } = ultimas.current;
    setEstado({ status: "pending", data: undefined, error: null });
    let data;
    try {
      data = await mutationFn(variables);
      await onSuccess?.(data, variables);
      await onSettled?.(data, null, variables);
    } catch (error) {
      await onError?.(error, variables);
      await onSettled?.(undefined, error, variables);
      setEstado({ status: "error", data: undefined, error });
      throw error;
    }
    setEstado({ status: "success", data, error: null });
    return data;
  }

  return {
    ...estado,
    mutate(variables) {
      ejecutar(variables).catch(() => {});
    },
    mutateAsync: ejecutar,
  };
}
`,
  },
  hints: [
    "Una función async interna que haga todo el recorrido sirve para mutate y mutateAsync.",
    "mutate la llama y descarta el rechazo; mutateAsync devuelve la promesa tal cual.",
    "Pon el estado en success DESPUÉS de await onSuccess(...).",
    "Guarda las opciones en un ref para usar siempre las de la última renderización.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [staleTime, gcTime, planInvalidacion, useMutation];
