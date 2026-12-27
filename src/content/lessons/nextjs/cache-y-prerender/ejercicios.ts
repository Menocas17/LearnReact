import type { ExerciseDef } from "@/content/types";

/**
 * Los ejercicios del módulo de Next.js no ejecutan Next ni Server Components: modelan el
 * comportamiento con código propio y lo declaran en el enunciado como simplificación.
 */

const vidaDelCache: ExerciseDef = {
  id: "next-cache-vida-del-cache",
  title: "La vida de una entrada: revalidate y expire",
  language: "ts",
  concepts: ["next.cache"],
  instructions:
    "Modelo simplificado de una función con \"use cache\" y cacheLife. Implementa crearCache({ revalidate, expire, ahora }), que devuelve { leer(clave, producir) }. `ahora()` devuelve milisegundos; `revalidate` y `expire` están en la misma unidad (ms). Cada clave (en Next, función + argumentos serializados) tiene su propia entrada { valor, creada }. Al leer una clave, con edad = ahora() - creada: (1) sin entrada: espera a producir(), guarda el valor con creada = ahora() y devuélvelo; (2) edad < revalidate: devuelve el valor guardado sin llamar a producir; (3) revalidate <= edad < expire: devuelve YA el valor guardado (obsoleto) y, si no hay ya una regeneración en curso para esa clave, llama a producir() en segundo plano; cuando termine, guarda el nuevo valor con creada = ahora(); si falla, conserva el valor antiguo (y conviene no dejar la promesa rechazada sin capturar, aunque los tests no lo detectan); (4) edad >= expire: espera a producir() y devuelve el valor nuevo. Si expire <= revalidate, crearCache lanza un RangeError (Next valida que expire sea mayor que revalidate). Simplificación: una sola regeneración en curso por clave es una regla de este modelo, no algo documentado.",
  starter: {
    "/cache.ts": `export type Opciones = { revalidate: number; expire: number; ahora: () => number };

export function crearCache({ revalidate, expire, ahora }: Opciones) {
  // Por ahora no cachea nada
  async function leer<T>(clave: string, producir: () => Promise<T>): Promise<T> {
    return producir();
  }
  return { leer };
}
`,
  },
  tests: {
    "/cache.test.ts": `import { crearCache } from "./cache";

const vaciar = () => new Promise<void>((r) => setTimeout(r, 0));

function montar(revalidate = 60, expire = 300) {
  const reloj = { t: 0 };
  let llamadas = 0;
  const cache = crearCache({ revalidate, expire, ahora: () => reloj.t });
  const producir = async () => ++llamadas;
  return { reloj, cache, producir, llamadas: () => llamadas };
}

describe("crearCache", () => {
  test("la primera lectura produce; las siguientes dentro de revalidate usan la entrada", async () => {
    const { reloj, cache, producir, llamadas } = montar();
    expect(await cache.leer("a", producir)).toBe(1);
    reloj.t = 59;
    expect(await cache.leer("a", producir)).toBe(1);
    expect(llamadas()).toBe(1);
  });

  test("cada clave tiene su propia entrada", async () => {
    const { cache, producir, llamadas } = montar();
    expect(await cache.leer("a", producir)).toBe(1);
    expect(await cache.leer("b", producir)).toBe(2);
    expect(await cache.leer("a", producir)).toBe(1);
    expect(llamadas()).toBe(2);
  });

  test("entre revalidate y expire se sirve el valor obsoleto y se regenera en segundo plano", async () => {
    const { reloj, cache, producir, llamadas } = montar();
    await cache.leer("a", producir);
    reloj.t = 60; // justo en revalidate ya es obsoleto
    expect(await cache.leer("a", producir)).toBe(1);
    await vaciar();
    expect(llamadas()).toBe(2);
    expect(await cache.leer("a", producir)).toBe(2);
  });

  test("no espera a la regeneración: devuelve el obsoleto aunque producir tarde", async () => {
    const reloj = { t: 0 };
    const cache = crearCache({ revalidate: 10, expire: 100, ahora: () => reloj.t });
    await cache.leer("a", async () => "viejo");
    reloj.t = 20;
    const nunca = () => new Promise<string>(() => {});
    expect(await cache.leer("a", nunca)).toBe("viejo");
  });

  test("mientras regenera, otras lecturas no lanzan otra regeneración", async () => {
    const { reloj, cache, producir, llamadas } = montar();
    await cache.leer("a", producir);
    reloj.t = 100;
    await cache.leer("a", producir);
    await cache.leer("a", producir);
    await cache.leer("a", producir);
    await vaciar();
    expect(llamadas()).toBe(2);
  });

  test("una regeneración todavía en curso no se lanza dos veces", async () => {
    const reloj = { t: 0 };
    const cache = crearCache({ revalidate: 10, expire: 100, ahora: () => reloj.t });
    await cache.leer("a", async () => "v1");
    reloj.t = 20;
    let lanzadas = 0;
    const lenta = () => {
      lanzadas++;
      return new Promise<string>(() => {});
    };
    await cache.leer("a", lenta);
    await cache.leer("a", lenta);
    await cache.leer("a", lenta);
    expect(lanzadas).toBe(1);
  });

  test("pasado expire se espera al valor nuevo", async () => {
    const { reloj, cache, producir } = montar();
    await cache.leer("a", producir);
    reloj.t = 300;
    expect(await cache.leer("a", producir)).toBe(2);
  });

  test("la entrada regenerada empieza de nuevo su vida", async () => {
    const { reloj, cache, producir, llamadas } = montar();
    await cache.leer("a", producir);
    reloj.t = 100;
    await cache.leer("a", producir);
    await vaciar();
    reloj.t = 150; // 50 ms después de regenerar: vuelve a estar fresca
    expect(await cache.leer("a", producir)).toBe(2);
    await vaciar();
    expect(llamadas()).toBe(2);
  });

  test("si la regeneración falla, se conserva el valor antiguo y se reintenta después", async () => {
    const reloj = { t: 0 };
    const cache = crearCache({ revalidate: 10, expire: 100, ahora: () => reloj.t });
    await cache.leer("a", async () => "bueno");
    reloj.t = 20;
    expect(await cache.leer("a", async () => { throw new Error("cae"); })).toBe("bueno");
    await vaciar();
    expect(await cache.leer("a", async () => "nuevo")).toBe("bueno");
    await vaciar();
    expect(await cache.leer("a", async () => "otro")).toBe("nuevo");
  });

  test("expire debe ser mayor que revalidate", () => {
    expect(() => crearCache({ revalidate: 100, expire: 100, ahora: () => 0 })).toThrow(RangeError);
    expect(() => crearCache({ revalidate: 100, expire: 50, ahora: () => 0 })).toThrow(RangeError);
  });
});
`,
  },
  solution: {
    "/cache.ts": `export type Opciones = { revalidate: number; expire: number; ahora: () => number };

type Entrada = { valor: unknown; creada: number };

export function crearCache({ revalidate, expire, ahora }: Opciones) {
  if (!(expire > revalidate)) throw new RangeError("expire debe ser mayor que revalidate");
  const entradas = new Map<string, Entrada>();
  const enCurso = new Set<string>();

  async function leer<T>(clave: string, producir: () => Promise<T>): Promise<T> {
    const entrada = entradas.get(clave);
    if (entrada) {
      const edad = ahora() - entrada.creada;
      if (edad < revalidate) return entrada.valor as T;
      if (edad < expire) {
        if (!enCurso.has(clave)) {
          enCurso.add(clave);
          producir()
            .then(
              (valor) => {
                entradas.set(clave, { valor, creada: ahora() });
              },
              () => {},
            )
            .finally(() => enCurso.delete(clave));
        }
        return entrada.valor as T;
      }
    }
    const valor = await producir();
    entradas.set(clave, { valor, creada: ahora() });
    return valor;
  }
  return { leer };
}
`,
  },
  hints: [
    "Guarda { valor, creada } en un Map por clave y calcula la edad con ahora().",
    "Los tres tramos de la edad: < revalidate (fresca), < expire (obsoleta pero servible), y el resto (bloquea).",
    "Un Set de claves en regeneración evita lanzar dos producir() a la vez.",
  ],
};

const etiquetas: ExerciseDef = {
  id: "next-cache-etiquetas",
  title: "cacheTag: updateTag frente a revalidateTag",
  language: "ts",
  concepts: ["next.cache"],
  instructions:
    "Modelo simplificado de las etiquetas de caché (cacheTag) y las dos formas de invalidarlas desde una Server Action. Implementa crearCacheConEtiquetas(), que devuelve { leer, updateTag, revalidateTag }. leer(clave, etiquetas, producir): sin entrada, espera a producir(), guarda { valor, etiquetas } y devuelve el valor; con entrada fresca, devuelve el valor guardado sin producir; con entrada obsoleta, devuelve YA el valor antiguo y, si no hay ya una regeneración en curso para esa clave, llama a producir() en segundo plano y, al terminar, deja la entrada fresca con el valor nuevo (si falla, la entrada sigue obsoleta). updateTag(tag) elimina todas las entradas con esa etiqueta: la siguiente lectura espera a producir() (read-your-own-writes). revalidateTag(tag) marca como obsoletas todas las entradas con esa etiqueta sin borrarlas: es stale-while-revalidate (en Next, con el perfil \"max\"). Una entrada puede tener varias etiquetas; una etiqueta desconocida no hace nada; si una entrada se elimina con updateTag mientras se regenera, el resultado tardío no debe resucitarla. Simplificación: el modelo no incluye tiempos de vida (eso es el ejercicio anterior).",
  starter: {
    "/etiquetas.ts": `export function crearCacheConEtiquetas() {
  async function leer<T>(clave: string, etiquetas: string[], producir: () => Promise<T>): Promise<T> {
    // Por ahora no cachea nada
    return producir();
  }
  function updateTag(tag: string): void {}
  function revalidateTag(tag: string): void {}
  return { leer, updateTag, revalidateTag };
}
`,
  },
  tests: {
    "/etiquetas.test.ts": `import { crearCacheConEtiquetas } from "./etiquetas";

const vaciar = () => new Promise<void>((r) => setTimeout(r, 0));

function montar() {
  const cache = crearCacheConEtiquetas();
  let n = 0;
  const productor = () => async () => ++n;
  return { cache, productor, llamadas: () => n };
}

describe("crearCacheConEtiquetas", () => {
  test("sin invalidar, la entrada se reutiliza", async () => {
    const { cache, productor, llamadas } = montar();
    expect(await cache.leer("lista", ["posts"], productor())).toBe(1);
    expect(await cache.leer("lista", ["posts"], productor())).toBe(1);
    expect(llamadas()).toBe(1);
  });

  test("updateTag: la siguiente lectura espera al valor nuevo", async () => {
    const { cache, productor } = montar();
    await cache.leer("lista", ["posts"], productor());
    cache.updateTag("posts");
    expect(await cache.leer("lista", ["posts"], productor())).toBe(2);
  });

  test("revalidateTag: la primera lectura sirve el valor antiguo y la siguiente el nuevo", async () => {
    const { cache, productor } = montar();
    await cache.leer("lista", ["posts"], productor());
    cache.revalidateTag("posts");
    expect(await cache.leer("lista", ["posts"], productor())).toBe(1);
    await vaciar();
    expect(await cache.leer("lista", ["posts"], productor())).toBe(2);
  });

  test("revalidateTag no espera a la regeneración", async () => {
    const cache = crearCacheConEtiquetas();
    await cache.leer("a", ["t"], async () => "viejo");
    cache.revalidateTag("t");
    expect(await cache.leer("a", ["t"], () => new Promise<string>(() => {}))).toBe("viejo");
  });

  test("solo se invalidan las entradas con esa etiqueta", async () => {
    const { cache, productor, llamadas } = montar();
    await cache.leer("posts", ["posts"], productor()); // 1
    await cache.leer("perfil", ["perfil"], productor()); // 2
    cache.updateTag("posts");
    expect(await cache.leer("perfil", ["perfil"], productor())).toBe(2);
    expect(llamadas()).toBe(2);
    expect(await cache.leer("posts", ["posts"], productor())).toBe(3);
  });

  test("una entrada con varias etiquetas se invalida por cualquiera de ellas", async () => {
    const { cache, productor } = montar();
    await cache.leer("detalle", ["posts", "post-7"], productor());
    cache.updateTag("post-7");
    expect(await cache.leer("detalle", ["posts", "post-7"], productor())).toBe(2);
    cache.updateTag("posts");
    expect(await cache.leer("detalle", ["posts", "post-7"], productor())).toBe(3);
  });

  test("una etiqueta desconocida no hace nada", async () => {
    const { cache, productor, llamadas } = montar();
    await cache.leer("a", ["x"], productor());
    cache.updateTag("nada");
    cache.revalidateTag("nada");
    await cache.leer("a", ["x"], productor());
    await vaciar();
    expect(llamadas()).toBe(1);
  });

  test("mientras regenera, otras lecturas no lanzan otra regeneración", async () => {
    const { cache, productor, llamadas } = montar();
    await cache.leer("a", ["t"], productor());
    cache.revalidateTag("t");
    await cache.leer("a", ["t"], productor());
    await cache.leer("a", ["t"], productor());
    await vaciar();
    expect(llamadas()).toBe(2);
  });

  test("una regeneración todavía en curso no se lanza dos veces", async () => {
    const cache = crearCacheConEtiquetas();
    await cache.leer("a", ["t"], async () => "v1");
    cache.revalidateTag("t");
    let lanzadas = 0;
    const lenta = () => {
      lanzadas++;
      return new Promise<string>(() => {});
    };
    await cache.leer("a", ["t"], lenta);
    await cache.leer("a", ["t"], lenta);
    expect(lanzadas).toBe(1);
  });

  test("updateTag durante una regeneración: el resultado tardío no resucita la entrada", async () => {
    const cache = crearCacheConEtiquetas();
    await cache.leer("a", ["t"], async () => "v1");
    cache.revalidateTag("t");
    let terminar!: (v: string) => void;
    await cache.leer("a", ["t"], () => new Promise<string>((r) => { terminar = r; })); // regeneración en curso
    cache.updateTag("t");
    terminar("tardio");
    await vaciar();
    expect(await cache.leer("a", ["t"], async () => "v2")).toBe("v2");
  });

  test("si la regeneración falla, la entrada sigue obsoleta y se reintenta", async () => {
    const cache = crearCacheConEtiquetas();
    await cache.leer("a", ["t"], async () => "v1");
    cache.revalidateTag("t");
    expect(await cache.leer("a", ["t"], async () => { throw new Error("cae"); })).toBe("v1");
    await vaciar();
    expect(await cache.leer("a", ["t"], async () => "v2")).toBe("v1");
    await vaciar();
    expect(await cache.leer("a", ["t"], async () => "v3")).toBe("v2");
  });
});
`,
  },
  solution: {
    "/etiquetas.ts": `type Entrada = { valor: unknown; etiquetas: Set<string>; obsoleta: boolean };

export function crearCacheConEtiquetas() {
  const entradas = new Map<string, Entrada>();
  const enCurso = new Set<string>();

  async function leer<T>(clave: string, etiquetas: string[], producir: () => Promise<T>): Promise<T> {
    const entrada = entradas.get(clave);
    if (entrada && !entrada.obsoleta) return entrada.valor as T;
    if (entrada) {
      if (!enCurso.has(clave)) {
        enCurso.add(clave);
        producir()
          .then(
            (valor) => {
              // Si la entrada se eliminó (updateTag) o se sustituyó mientras tanto, se ignora
              if (entradas.get(clave) === entrada) {
                entradas.set(clave, { valor, etiquetas: new Set(etiquetas), obsoleta: false });
              }
            },
            () => {},
          )
          .finally(() => enCurso.delete(clave));
      }
      return entrada.valor as T;
    }
    const valor = await producir();
    entradas.set(clave, { valor, etiquetas: new Set(etiquetas), obsoleta: false });
    return valor;
  }

  function updateTag(tag: string): void {
    for (const [clave, entrada] of entradas) if (entrada.etiquetas.has(tag)) entradas.delete(clave);
  }

  function revalidateTag(tag: string): void {
    for (const entrada of entradas.values()) if (entrada.etiquetas.has(tag)) entrada.obsoleta = true;
  }

  return { leer, updateTag, revalidateTag };
}
`,
  },
  hints: [
    "Cada entrada guarda su Set de etiquetas y un booleano obsoleta.",
    "updateTag borra del Map; revalidateTag solo marca obsoleta = true.",
    "Al terminar una regeneración, comprueba que la entrada que regeneraste sigue siendo la del Map.",
  ],
};

const clasificarRuta: ExerciseDef = {
  id: "next-prerender-clasificar-ruta",
  title: "¿Estática, parcial o error?",
  language: "ts",
  concepts: ["next.prerender"],
  instructions:
    "Modelo simplificado de lo que decide `next build` con Cache Components para una ruta. Implementa clasificarRuta(raiz), que recorre el árbol (en preorden) y devuelve { tipo, errores } con tipo \"estatica\" (○), \"parcial\" (◐) o \"error\" (build roto). Cada nodo tiene un nombre y, opcionalmente: suspense (el nodo y sus descendientes están dentro de un <Suspense>), cache (el nodo es un componente o función con \"use cache\"; un objeto con stale/revalidate/expire en segundos, con los valores del perfil default si faltan: stale 300, revalidate 900, expire Infinity), usa (lista de lo que lee: \"cookies\" | \"headers\" | \"searchParams\" | \"params\" | \"fetch\" | \"connection\" | \"random\" | \"time\") e hijos. Reglas: (1) fuera de una caché, cookies, headers, searchParams, params, fetch (sin caché) y connection son accesos de petición: dejan un hueco dinámico en la ruta y necesitan un Suspense en el propio nodo o en un ancestro; si no lo hay, error \"<nombre>: bloqueante\" (como mucho uno por nodo). (2) random y time fuera de una caché: si el mismo nodo también usa connection, es un hueco dinámico como en (1); si no, error \"<nombre>: aleatorio\". (3) Un nodo con cache entra en el shell, y todo su subárbol queda dentro de la caché: dentro, fetch, random, time, params y connection son válidos, pero cookies, headers y searchParams dan error \"<nombre>: runtime-en-cache\" (en el nodo que los usa). (4) Una caché de vida corta (revalidate 0, o expire < 300 s, o stale < 30 s) no entra en el shell: es un hueco dinámico que necesita Suspense (error \"<nombre>: bloqueante\" si no lo tiene), y las reglas de (3) siguen valiendo dentro. (5) tipo: \"error\" si hay algún error; si no, \"parcial\" si hay algún hueco dinámico; si no, \"estatica\". errores va en el orden del recorrido. Es un modelo: no incluye generateStaticParams, use cache: private ni otras variantes.",
  starter: {
    "/ruta.ts": `export type Uso = "cookies" | "headers" | "searchParams" | "params" | "fetch" | "connection" | "random" | "time";
export type Vida = { stale?: number; revalidate?: number; expire?: number };
export type Nodo = {
  nombre: string;
  suspense?: boolean;
  cache?: Vida;
  usa?: readonly Uso[];
  hijos?: readonly Nodo[];
};
export type Resultado = { tipo: "estatica" | "parcial" | "error"; errores: string[] };

export function clasificarRuta(raiz: Nodo): Resultado {
  // Por ahora todo es estático
  return { tipo: "estatica", errores: [] };
}
`,
  },
  tests: {
    "/ruta.test.ts": `import { clasificarRuta } from "./ruta";

describe("clasificarRuta", () => {
  test("contenido sin accesos dinámicos: estática", () => {
    expect(clasificarRuta({ nombre: "inicio", hijos: [{ nombre: "titulo" }] })).toEqual({ tipo: "estatica", errores: [] });
  });

  test("cookies() dentro de un Suspense: parcial", () => {
    const ruta = {
      nombre: "inicio",
      hijos: [
        { nombre: "catalogo", cache: { revalidate: 3600, expire: 86400 } },
        { nombre: "visitante", suspense: true, usa: ["cookies"] as const },
      ],
    };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "parcial", errores: [] });
  });

  test("cookies() sin Suspense en ningún ancestro: ruta bloqueante", () => {
    const ruta = { nombre: "pagina", hijos: [{ nombre: "saludo", usa: ["cookies"] as const }] };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "error", errores: ["saludo: bloqueante"] });
  });

  test("el Suspense puede estar en un ancestro lejano", () => {
    const ruta = {
      nombre: "pagina",
      hijos: [{ nombre: "zona", suspense: true, hijos: [{ nombre: "a", hijos: [{ nombre: "b", usa: ["headers", "fetch"] as const }] }] }],
    };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "parcial", errores: [] });
  });

  test("Math.random sin protección es un error aunque esté dentro de un Suspense", () => {
    const sin = { nombre: "pagina", hijos: [{ nombre: "azar", usa: ["random"] as const }] };
    const con = { nombre: "pagina", hijos: [{ nombre: "azar", suspense: true, usa: ["random"] as const }] };
    expect(clasificarRuta(sin)).toEqual({ tipo: "error", errores: ["azar: aleatorio"] });
    expect(clasificarRuta(con)).toEqual({ tipo: "error", errores: ["azar: aleatorio"] });
  });

  test("random con connection() y Suspense: parcial; sin Suspense: bloqueante", () => {
    const bien = { nombre: "p", hijos: [{ nombre: "azar", suspense: true, usa: ["connection", "random"] as const }] };
    const mal = { nombre: "p", hijos: [{ nombre: "azar", usa: ["connection", "time"] as const }] };
    expect(clasificarRuta(bien)).toEqual({ tipo: "parcial", errores: [] });
    expect(clasificarRuta(mal)).toEqual({ tipo: "error", errores: ["azar: bloqueante"] });
  });

  test("random dentro de una caché se calcula una vez y entra en el shell", () => {
    const ruta = { nombre: "p", hijos: [{ nombre: "id", cache: {}, usa: ["random"] as const }] };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "estatica", errores: [] });
  });

  test("fetch dentro de una caché es válido; leerlo fuera necesita Suspense", () => {
    const dentro = { nombre: "p", hijos: [{ nombre: "lista", cache: { revalidate: 3600 }, usa: ["fetch"] as const }] };
    const fuera = { nombre: "p", hijos: [{ nombre: "lista", usa: ["fetch"] as const }] };
    expect(clasificarRuta(dentro)).toEqual({ tipo: "estatica", errores: [] });
    expect(clasificarRuta(fuera)).toEqual({ tipo: "error", errores: ["lista: bloqueante"] });
  });

  test("cookies() dentro de una caché es un error (se pasa como argumento)", () => {
    const ruta = { nombre: "p", hijos: [{ nombre: "perfil", suspense: true, cache: { revalidate: 3600 }, usa: ["cookies"] as const }] };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "error", errores: ["perfil: runtime-en-cache"] });
  });

  test("el error de runtime en caché se atribuye al descendiente que lo usa", () => {
    const ruta = {
      nombre: "p",
      hijos: [{ nombre: "externa", cache: {}, hijos: [{ nombre: "interna", usa: ["searchParams"] as const }] }],
    };
    expect(clasificarRuta(ruta)).toEqual({ tipo: "error", errores: ["interna: runtime-en-cache"] });
  });

  test("una caché de vida corta (seconds) es un hueco dinámico", () => {
    const seconds = { stale: 30, revalidate: 1, expire: 60 };
    const sin = { nombre: "p", hijos: [{ nombre: "vivo", cache: seconds }] };
    const con = { nombre: "p", hijos: [{ nombre: "vivo", suspense: true, cache: seconds }] };
    expect(clasificarRuta(sin)).toEqual({ tipo: "error", errores: ["vivo: bloqueante"] });
    expect(clasificarRuta(con)).toEqual({ tipo: "parcial", errores: [] });
  });

  test("los umbrales de vida corta: revalidate 0, expire < 300 o stale < 30", () => {
    const corto = (cache: object) => clasificarRuta({ nombre: "p", hijos: [{ nombre: "c", suspense: true, cache }] }).tipo;
    expect(corto({ revalidate: 0 })).toBe("parcial");
    expect(corto({ revalidate: 10, expire: 299 })).toBe("parcial");
    expect(corto({ stale: 29 })).toBe("parcial");
    // minutes: stale 300, revalidate 60, expire 3600
    expect(corto({ stale: 300, revalidate: 60, expire: 3600 })).toBe("estatica");
    expect(corto({ revalidate: 10, expire: 300 })).toBe("estatica");
    expect(corto({ stale: 30 })).toBe("estatica");
  });

  test("la caché sin cacheLife usa el perfil default y es estática", () => {
    expect(clasificarRuta({ nombre: "p", hijos: [{ nombre: "c", cache: {} }] }).tipo).toBe("estatica");
  });

  test("varios errores salen en el orden del recorrido, uno por nodo y motivo", () => {
    const ruta = {
      nombre: "p",
      hijos: [
        { nombre: "a", usa: ["cookies", "headers"] as const },
        { nombre: "b", usa: ["random"] as const },
        { nombre: "c", cache: {}, usa: ["headers"] as const },
      ],
    };
    expect(clasificarRuta(ruta)).toEqual({
      tipo: "error",
      errores: ["a: bloqueante", "b: aleatorio", "c: runtime-en-cache"],
    });
  });
});
`,
  },
  solution: {
    "/ruta.ts": `export type Uso = "cookies" | "headers" | "searchParams" | "params" | "fetch" | "connection" | "random" | "time";
export type Vida = { stale?: number; revalidate?: number; expire?: number };
export type Nodo = {
  nombre: string;
  suspense?: boolean;
  cache?: Vida;
  usa?: readonly Uso[];
  hijos?: readonly Nodo[];
};
export type Resultado = { tipo: "estatica" | "parcial" | "error"; errores: string[] };

const SOLO_PETICION: readonly Uso[] = ["cookies", "headers", "searchParams"];
const DE_PETICION: readonly Uso[] = ["cookies", "headers", "searchParams", "params", "fetch", "connection"];

function esVidaCorta(vida: Vida): boolean {
  const stale = vida.stale ?? 300;
  const revalidate = vida.revalidate ?? 900;
  const expire = vida.expire ?? Infinity;
  return revalidate === 0 || expire < 300 || stale < 30;
}

export function clasificarRuta(raiz: Nodo): Resultado {
  const errores: string[] = [];
  let huecos = 0;

  const visitar = (nodo: Nodo, enSuspense: boolean, enCache: boolean): void => {
    const cubierto = enSuspense || Boolean(nodo.suspense);
    const usa = nodo.usa ?? [];
    let dentroDeCache = enCache;

    if (nodo.cache && !enCache) {
      dentroDeCache = true;
      if (esVidaCorta(nodo.cache)) {
        huecos++;
        if (!cubierto) errores.push(nodo.nombre + ": bloqueante");
      }
    }

    if (dentroDeCache) {
      if (usa.some((u) => SOLO_PETICION.includes(u))) errores.push(nodo.nombre + ": runtime-en-cache");
    } else {
      const esAzar = usa.includes("random") || usa.includes("time");
      if (esAzar && !usa.includes("connection")) errores.push(nodo.nombre + ": aleatorio");
      const hayHueco = usa.some((u) => DE_PETICION.includes(u));
      if (hayHueco) {
        huecos++;
        if (!cubierto) errores.push(nodo.nombre + ": bloqueante");
      }
    }

    for (const hijo of nodo.hijos ?? []) visitar(hijo, cubierto, dentroDeCache);
  };

  visitar(raiz, false, false);
  const tipo = errores.length > 0 ? "error" : huecos > 0 ? "parcial" : "estatica";
  return { tipo, errores };
}
`,
  },
  hints: [
    "Recorre el árbol llevando dos banderas: «hay un Suspense arriba» y «estoy dentro de una caché».",
    "Una caché de vida corta cuenta como hueco dinámico (necesita Suspense) pero su subárbol sigue siendo una caché.",
    "El tipo final se decide al terminar: error > parcial > estática.",
  ],
};

const perfilesTipados: ExerciseDef = {
  id: "next-cache-perfiles-tipados",
  title: "cacheLife con perfiles tipados",
  language: "ts",
  concepts: ["next.cache"],
  instructions:
    "En Next, `cacheLife` acepta el nombre de un perfil (los predefinidos o los que declares en next.config) o un perfil en línea con { stale, revalidate, expire } en segundos; Next genera sus tipos a partir de la configuración. Modela esa idea. Exporta el tipo Perfil = { stale?: number; revalidate?: number; expire?: number } y la función crearCacheLife(perfiles) que recibe un objeto de perfiles y devuelve una función que acepta el NOMBRE de uno de ellos (solo los que existen: \"horas\" mal escrito debe dar error TS2345) o un Perfil en línea, y devuelve el Perfil resuelto (el del nombre, o el propio objeto). crearCacheLife solo admite perfiles bien formados (un valor que no sea number debe dar TS2322). Sin any ni asserts (as). El runtime y los tipos se comprueban por separado.",
  starter: {
    "/perfiles.ts": `export type Perfil = { stale?: number; revalidate?: number; expire?: number };

// Tipa esta función: nombres válidos solo los que existan en \`perfiles\`
export function crearCacheLife(perfiles: any) {
  return (perfil: any): Perfil => (typeof perfil === "string" ? perfiles[perfil] : perfil);
}
`,
  },
  tests: {
    "/perfiles.test.ts": `const fuente = () => studentFiles()["/perfiles.ts"].replace(/\\/\\/.*$/gm, "");
const con = (uso: string) => ({ ...studentFiles(), "/uso.ts": uso });
const CABECERA = 'import { crearCacheLife } from "./perfiles";\\n' +
  'const cacheLife = crearCacheLife({ hours: { revalidate: 3600 }, days: { revalidate: 86400, expire: 604800 } });\\n';

test("sin any ni asserts de tipo", () => {
  expect(fuente()).not.toMatch(/\\bany\\b/);
  expect(fuente()).not.toMatch(/\\bas\\b/);
});

test("en ejecución devuelve el perfil del nombre o el perfil en línea", async () => {
  const { crearCacheLife } = await import("./perfiles");
  const cl = crearCacheLife({ hours: { revalidate: 3600 }, days: { revalidate: 86400, expire: 604800 } });
  expect(cl("days")).toEqual({ revalidate: 86400, expire: 604800 });
  expect(cl("hours")).toEqual({ revalidate: 3600 });
  const enLinea = { stale: 60, revalidate: 120 };
  expect(cl(enLinea)).toBe(enLinea);
});

test("los nombres existentes y los perfiles en línea compilan", async () => {
  await expectNoTypeErrors(con(CABECERA + 'cacheLife("hours"); cacheLife("days"); cacheLife({ revalidate: 60, expire: 600 });'));
});

test("un nombre que no existe es un error (TS2345)", async () => {
  await expectTypeError(con(CABECERA + 'cacheLife("horas");'), 2345);
});

test("un perfil en línea con una propiedad desconocida es un error (TS2561)", async () => {
  await expectTypeError(con(CABECERA + "cacheLife({ revalidar: 60 });"), 2561);
});

test("un perfil mal formado en la definición es un error (TS2322)", async () => {
  await expectTypeError(con('import { crearCacheLife } from "./perfiles";\\ncrearCacheLife({ malo: { revalidate: "3600" } });'), 2322);
});

test("el resultado es un Perfil con sus campos opcionales", async () => {
  await expectNoTypeErrors(con(CABECERA + "const r: number | undefined = cacheLife('hours').revalidate; void r;"));
  await expectTypeError(con(CABECERA + "const r: string = cacheLife('hours').revalidate; void r;"), 2322);
});
`,
  },
  solution: {
    "/perfiles.ts": `export type Perfil = { stale?: number; revalidate?: number; expire?: number };

export function crearCacheLife<P extends Record<string, Perfil>>(perfiles: P) {
  return (perfil: (keyof P & string) | Perfil): Perfil => (typeof perfil === "string" ? perfiles[perfil] : perfil);
}
`,
  },
  hints: [
    "Hace falta un parámetro de tipo P extends Record<string, Perfil>.",
    "El nombre válido es keyof P & string.",
    "Con una unión (nombre | Perfil), typeof perfil === \"string\" estrecha cuál de los dos es.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [vidaDelCache, etiquetas, clasificarRuta, perfilesTipados];
