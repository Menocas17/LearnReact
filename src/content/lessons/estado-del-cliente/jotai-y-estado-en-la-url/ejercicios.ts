import type { ExerciseDef } from "@/content/types";

/** Mini Jotai de referencia: la solución del primer ejercicio y la base del segundo. */
const MINI_ATOMOS = `export type Get = <V>(a: Atomo<V>) => V;
export type Atomo<V> = {
  init?: V;
  read?: (get: Get) => V;
  write?: (get: Get, set: (a: Atomo<any>, ...args: any[]) => void, ...args: any[]) => void;
};

export function atom(valorOLectura: any, escritura?: Atomo<any>["write"]): Atomo<any> {
  if (typeof valorOLectura === "function") return { read: valorOLectura, write: escritura };
  return { init: valorOLectura, write: escritura };
}

export function createStore() {
  const valores = new Map<Atomo<any>, any>();
  const cache = new Map<Atomo<any>, { valor: any; deps: Map<Atomo<any>, any> }>();
  const subs = new Map<Atomo<any>, { ultimo: any; listeners: Set<() => void> }>();

  function get(a: Atomo<any>): any {
    if (!a.read) {
      if (!valores.has(a)) valores.set(a, a.init);
      return valores.get(a);
    }
    const c = cache.get(a);
    if (c && [...c.deps].every(([dep, v]) => Object.is(get(dep), v))) return c.valor;
    const deps = new Map<Atomo<any>, any>();
    const valor = a.read((dep) => {
      const v = get(dep);
      deps.set(dep, v);
      return v;
    });
    cache.set(a, { valor, deps });
    return valor;
  }

  function setInterno(a: Atomo<any>, ...args: any[]): void {
    if (a.write) return a.write(get, setInterno, ...args);
    if (a.read) throw new Error("Este átomo es de solo lectura");
    const [v] = args;
    valores.set(a, typeof v === "function" ? v(get(a)) : v);
  }

  function set(a: Atomo<any>, ...args: any[]): void {
    setInterno(a, ...args);
    for (const [atomo, s] of [...subs]) {
      const nuevo = get(atomo);
      if (!Object.is(nuevo, s.ultimo)) {
        s.ultimo = nuevo;
        for (const l of [...s.listeners]) l();
      }
    }
  }

  function sub(a: Atomo<any>, listener: () => void): () => void {
    let s = subs.get(a);
    if (!s) subs.set(a, (s = { ultimo: get(a), listeners: new Set() }));
    s.listeners.add(listener);
    return () => {
      s.listeners.delete(listener);
      if (s.listeners.size === 0 && subs.get(a) === s) subs.delete(a);
    };
  }

  return { get, set, sub };
}
`;

const miniAtomos: ExerciseDef = {
  id: "jotai-mini-atomos",
  title: "Átomos y stores desde cero",
  language: "ts",
  concepts: ["state.jotai"],
  instructions:
    "Implementa un mini Jotai (simplificación didáctica, no la librería). `atom(valor)` crea un átomo primitivo; `atom(lectura, escritura?)` con una función como primer argumento crea uno derivado (la lectura recibe `get`); `atom(null, escritura)` es de solo escritura. `createStore()` devuelve `{ get, set, sub }`: (1) El átomo es solo una descripción: cada store guarda sus propios valores. (2) `get` de un primitivo devuelve su valor (el inicial si no se escribió); `get` de un derivado se calcula de forma PEREZOSA y se cachea: solo se vuelve a ejecutar la lectura si alguna dependencia cambió (compara con `Object.is`). (3) `set(primitivo, valor)` escribe; si el valor es una función, se llama con el valor anterior (como `useState`). (4) `set(átomo, ...args)` con `escritura` la ejecuta como `escritura(get, set, ...args)`; sin escritura, un derivado lanza un `Error`. (5) `sub(átomo, listener)` avisa tras cada `set` solo si el valor del átomo cambió (`Object.is`) y devuelve una función para darse de baja.",
  starter: {
    "/mini-atomos.ts": `export function atom(valorOLectura: any, escritura?: any): any {
  return { valorOLectura, escritura };
}

export function createStore() {
  // TODO: valores por store, derivados perezosos con caché, escritura y suscripciones
  return {
    get: (_a: any): any => undefined,
    set: (_a: any, ..._args: any[]): void => {},
    sub: (_a: any, _listener: () => void): (() => void) => () => {},
  };
}
`,
  },
  tests: {
    "/mini-atomos.test.ts": `import { atom, createStore } from "./mini-atomos";

describe("átomos", () => {
  test("primitivo: valor inicial y escritura (con función actualizadora)", () => {
    const store = createStore();
    const n = atom(1);
    expect(store.get(n)).toBe(1);
    store.set(n, 5);
    expect(store.get(n)).toBe(5);
    store.set(n, (x: number) => x + 1);
    expect(store.get(n)).toBe(6);
  });

  test("el átomo no guarda valores: cada store tiene los suyos", () => {
    const n = atom(0);
    const a = createStore();
    const b = createStore();
    a.set(n, 10);
    expect(a.get(n)).toBe(10);
    expect(b.get(n)).toBe(0);
  });

  test("un derivado es perezoso y se cachea mientras no cambian sus dependencias", () => {
    const store = createStore();
    let evaluaciones = 0;
    const precio = atom(10);
    const cantidad = atom(2);
    const total = atom((get: any) => {
      evaluaciones++;
      return get(precio) * get(cantidad);
    });
    expect(evaluaciones).toBe(0);
    expect(store.get(total)).toBe(20);
    expect(store.get(total)).toBe(20);
    expect(evaluaciones).toBe(1);
    store.set(cantidad, 5);
    expect(evaluaciones).toBe(1);
    expect(store.get(total)).toBe(50);
    expect(evaluaciones).toBe(2);
    store.set(precio, 10);
    expect(store.get(total)).toBe(50);
    expect(evaluaciones).toBe(2);
  });

  test("los derivados se encadenan", () => {
    const store = createStore();
    const base = atom(2);
    const doble = atom((get: any) => get(base) * 2);
    const masUno = atom((get: any) => get(doble) + 1);
    expect(store.get(masUno)).toBe(5);
    store.set(base, 10);
    expect(store.get(masUno)).toBe(21);
  });

  test("solo escritura y lectura/escritura", () => {
    const store = createStore();
    const celsius = atom(20);
    const fahr = atom(
      (get: any) => (get(celsius) * 9) / 5 + 32,
      (_get: any, set: any, f: number) => set(celsius, ((f - 32) * 5) / 9),
    );
    const sumar = atom(null, (get: any, set: any, n: number) => set(celsius, get(celsius) + n));
    store.set(fahr, 212);
    expect(store.get(celsius)).toBe(100);
    expect(store.get(fahr)).toBe(212);
    store.set(sumar, 5);
    expect(store.get(celsius)).toBe(105);
    expect(store.get(sumar)).toBe(null);
  });

  test("escribir en un derivado de solo lectura lanza", () => {
    const store = createStore();
    const base = atom(1);
    const doble = atom((get: any) => get(base) * 2);
    expect(() => store.set(doble, 4)).toThrow();
  });

  test("sub avisa solo cuando cambia el valor del átomo y se puede dar de baja", () => {
    const store = createStore();
    const n = atom(1);
    const par = atom((get: any) => get(n) % 2 === 0);
    const vistos: boolean[] = [];
    const baja = store.sub(par, () => vistos.push(store.get(par)));
    store.set(n, 3);
    store.set(n, 3);
    store.set(n, 4);
    store.set(n, 6);
    store.set(n, 7);
    expect(vistos).toEqual([true, false]);
    baja();
    store.set(n, 8);
    expect(vistos).toEqual([true, false]);
  });
});
`,
  },
  solution: { "/mini-atomos.ts": MINI_ATOMOS },
  hints: [
    "Guarda los valores primitivos en un Map dentro de createStore: así cada store tiene los suyos.",
    "Para el caché de un derivado, apunta qué dependencias leyó y con qué valores; al volver a leerlo, compara cada una con Object.is antes de re-ejecutar.",
    "En sub, guarda el último valor visto y compáralo tras cada set.",
  ],
};

const hooksAtomos: ExerciseDef = {
  id: "jotai-hooks-suscripcion",
  title: "useAtomValue y useSetAtom con useSyncExternalStore",
  language: "tsx",
  concepts: ["state.jotai"],
  instructions:
    "El store de átomos de `/mini-atomos.ts` ya está hecho (no lo toques). En `/hooks.ts` implementa tres hooks que reciben el store como primer argumento (simplificación: Jotai real lo toma de `<Provider>`): `useAtomValue(store, atomo)` se suscribe con `useSyncExternalStore` y devuelve el valor (el componente se re-renderiza cuando cambia); `useSetAtom(store, atomo)` devuelve una función de escritura ESTABLE entre renders y NO suscribe al componente; `useAtom(store, atomo)` devuelve `[valor, escribir]`.",
  starter: {
    "/mini-atomos.ts": MINI_ATOMOS,
    "/hooks.ts": `import type { Atomo } from "./mini-atomos";

export function useAtomValue(store: any, atomo: Atomo<any>) {
  return store.get(atomo);
}

export function useSetAtom(store: any, atomo: Atomo<any>) {
  return (...args: any[]) => store.set(atomo, ...args);
}

export function useAtom(store: any, atomo: Atomo<any>) {
  return [useAtomValue(store, atomo), useSetAtom(store, atomo)] as const;
}
`,
  },
  tests: {
    "/hooks.test.tsx": `import { render } from "learnreact/dom";
import { atom, createStore } from "./mini-atomos";
import { useAtom, useAtomValue, useSetAtom } from "./hooks";

function montar() {
  const store = createStore();
  const contador = atom(0);
  const doble = atom((get: any) => get(contador) * 2);
  const renders = { valor: 0, escritor: 0, completo: 0 };
  const setters: any[] = [];

  function Valor() {
    renders.valor++;
    const v = useAtomValue(store, doble);
    return <p id="valor">{v}</p>;
  }
  function Escritor() {
    renders.escritor++;
    const set = useSetAtom(store, contador);
    setters.push(set);
    return <button id="mas" onClick={() => set((c: number) => c + 1)}>+1</button>;
  }
  function Completo() {
    renders.completo++;
    const [c, set] = useAtom(store, contador);
    return (
      <button id="completo" onClick={() => set(c + 10)}>
        {c}
      </button>
    );
  }
  function App() {
    return (
      <div>
        <Valor />
        <Escritor />
        <Completo />
      </div>
    );
  }
  return { store, contador, renders, setters, App };
}

describe("hooks de átomos", () => {
  test("el valor inicial se lee del store", async () => {
    const { App } = montar();
    const view = await render(<App />);
    expect(view.query("#valor")!.textContent).toBe("0");
  });

  test("al escribir, los componentes suscritos se actualizan (también el derivado)", async () => {
    const { App } = montar();
    const view = await render(<App />);
    await view.click("#mas");
    await view.click("#mas");
    expect(view.query("#valor")!.textContent).toBe("4");
    expect(view.query("#completo")!.textContent).toBe("2");
    await view.click("#completo");
    expect(view.query("#valor")!.textContent).toBe("24");
  });

  test("useSetAtom no suscribe: el escritor no se re-renderiza al cambiar el átomo", async () => {
    const { App, renders } = montar();
    const view = await render(<App />);
    const antes = renders.escritor;
    await view.click("#mas");
    expect(renders.escritor).toBe(antes);
    expect(renders.valor).toBeGreaterThan(1);
  });

  test("la función de escritura es estable entre renders", async () => {
    const { App, setters } = montar();
    const view = await render(<App />);
    await view.rerender(<App />);
    expect(setters.length).toBeGreaterThan(1);
    expect(new Set(setters).size).toBe(1);
  });
});
`,
  },
  solution: {
    "/mini-atomos.ts": MINI_ATOMOS,
    "/hooks.ts": `import { useCallback, useSyncExternalStore } from "react";
import type { Atomo } from "./mini-atomos";

export function useAtomValue(store: any, atomo: Atomo<any>) {
  return useSyncExternalStore(
    useCallback((avisar: () => void) => store.sub(atomo, avisar), [store, atomo]),
    () => store.get(atomo),
  );
}

export function useSetAtom(store: any, atomo: Atomo<any>) {
  return useCallback((...args: any[]) => store.set(atomo, ...args), [store, atomo]);
}

export function useAtom(store: any, atomo: Atomo<any>) {
  return [useAtomValue(store, atomo), useSetAtom(store, atomo)] as const;
}
`,
  },
  hints: [
    "useSyncExternalStore(suscribir, obtenerSnapshot): suscribir debe ser estable (useCallback) y devolver la baja.",
    "El snapshot es store.get(atomo); si el valor no cambia, React no re-renderiza.",
    "useSetAtom solo necesita useCallback: no llama a ningún hook de suscripción.",
  ],
};

const tiposParsers: ExerciseDef = {
  id: "nuqs-estado-tipado",
  title: "El tipo del estado según el parser",
  language: "ts",
  concepts: ["state.url-nuqs"],
  instructions:
    "En `/parsers.ts` hay parsers mínimos al estilo nuqs (los search params son strings; un parser los convierte a otro tipo o devuelve `null` si no son válidos) y `withDefault`. Escribe el tipo `Estado<M>`: dado un objeto de parsers `M`, un objeto con la misma forma donde cada propiedad es `T` si su parser es `ParserConDefecto<T>` (nunca `null`, porque hay valor por defecto) y `T | null` si es un `Parser<T>` sin valor por defecto. Sin `any`.",
  starter: {
    "/parsers.ts": `export type Parser<T> = {
  parse(valor: string): T | null;
  serialize(valor: T): string;
};
export type ParserConDefecto<T> = Parser<T> & { defaultValue: T };

export const parseAsString: Parser<string> = {
  parse: (v) => v,
  serialize: (v) => v,
};
export const parseAsInteger: Parser<number> = {
  parse: (v) => {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  },
  serialize: (n) => String(n),
};

export function withDefault<T>(parser: Parser<T>, defaultValue: T): ParserConDefecto<T> {
  return { ...parser, defaultValue };
}

// TODO: el tipo del estado que produce un objeto de parsers
export type Estado<M extends Record<string, Parser<unknown>>> = unknown;
`,
  },
  tests: {
    "/parsers.test.ts": `const CABECERA = \`import { parseAsInteger, parseAsString, withDefault, type Estado } from "./parsers";
const filtros = { page: withDefault(parseAsInteger, 1), q: parseAsString };
declare const estado: Estado<typeof filtros>;
\`;

function con(codigo: string) {
  return { ...studentFiles(), "/uso.ts": CABECERA + codigo };
}

describe("Estado<M>", () => {
  test("el código del alumno compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("con valor por defecto el estado es T, sin null", async () => {
    await expectNoTypeErrors(con("export const p: number = estado.page;\\n"));
  });

  test("sin valor por defecto el estado es T | null", async () => {
    await expectNoTypeErrors(con("export const q: string | null = estado.q;\\n"));
  });

  test("sin valor por defecto no se puede tratar como string a secas (TS2322)", async () => {
    await expectTypeError(con("export const q: string = estado.q;\\n"), 2322);
  });

  test("page no es un string (TS2322)", async () => {
    await expectTypeError(con("export const p: string = estado.page;\\n"), 2322);
  });

  test("solo existen las claves de los parsers (TS2339)", async () => {
    await expectTypeError(con("export const x = estado.otra;\\n"), 2339);
  });

  test("un parser con valor por defecto de otro tipo sigue dando error en withDefault (TS2345)", async () => {
    await expectTypeError(con('export const mal = withDefault(parseAsInteger, "uno");\\n'), 2345);
  });

  test("el tipo se infiere para otros parsers, también de ParserConDefecto", async () => {
    await expectNoTypeErrors({
      ...studentFiles(),
      "/otro.ts": \`import { parseAsString, withDefault, type Estado } from "./parsers";
const ps = { orden: withDefault(parseAsString, "nombre") };
declare const e: Estado<typeof ps>;
export const o: string = e.orden;
\`,
    });
  });

  test("no usa any", () => {
    expect(studentFiles()["/parsers.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/parsers.ts": `export type Parser<T> = {
  parse(valor: string): T | null;
  serialize(valor: T): string;
};
export type ParserConDefecto<T> = Parser<T> & { defaultValue: T };

export const parseAsString: Parser<string> = {
  parse: (v) => v,
  serialize: (v) => v,
};
export const parseAsInteger: Parser<number> = {
  parse: (v) => {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  },
  serialize: (n) => String(n),
};

export function withDefault<T>(parser: Parser<T>, defaultValue: T): ParserConDefecto<T> {
  return { ...parser, defaultValue };
}

export type Estado<M extends Record<string, Parser<unknown>>> = {
  [K in keyof M]: M[K] extends ParserConDefecto<infer T> ? T : M[K] extends Parser<infer T> ? T | null : never;
};
`,
  },
  hints: [
    "Un tipo mapeado recorre las claves de M: `{ [K in keyof M]: ... }`.",
    "Un tipo condicional con `infer` extrae T: `M[K] extends ParserConDefecto<infer T> ? T : ...`.",
    "Comprueba primero el caso con valor por defecto: un ParserConDefecto también es un Parser.",
  ],
};

const urlEstado: ExerciseDef = {
  id: "nuqs-leer-y-escribir",
  title: "Leer y escribir el estado en la URL",
  language: "ts",
  concepts: ["state.url-nuqs"],
  instructions:
    "En `/estado.ts` hay mini parsers al estilo nuqs (simplificación, no la librería). Implementa `leerEstado(search, parsers)` y `escribirEstado(search, cambios, parsers, { clearOnDefault = true } = {})`. `search` puede traer o no el `?` inicial. `leerEstado` devuelve un objeto con una clave por parser: si el parámetro falta o el parser lo rechaza (`null`), el valor por defecto del parser (`defaultValue`) o `null` si no tiene. `escribirEstado` devuelve la query nueva (`\"?a=1&b=2\"`, o `\"\"` si queda vacía): para cada clave de `cambios`, un valor `null` elimina el parámetro, un valor igual al `defaultValue` también lo elimina (salvo con `clearOnDefault: false`), y el resto se escribe con `parser.serialize`. Un valor que es una función se llama con el valor actual ya parseado de esa clave. Los parámetros que no aparecen en `cambios` se conservan; usa `URLSearchParams` (`set`/`delete`), así los espacios salen como `+`.",
  starter: {
    "/estado.ts": `export type Parser<T> = {
  parse(valor: string): T | null;
  serialize(valor: T): string;
  defaultValue?: T;
};

export const parseAsString: Parser<string> = { parse: (v) => v, serialize: (v) => v };
export const parseAsInteger: Parser<number> = {
  parse: (v) => {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  },
  serialize: (n) => String(n),
};
export function parseAsStringLiteral<T extends string>(validos: readonly T[]): Parser<T> {
  return { parse: (v) => ((validos as readonly string[]).includes(v) ? (v as T) : null), serialize: (v) => v };
}
export function withDefault<T>(parser: Parser<T>, defaultValue: T): Parser<T> {
  return { ...parser, defaultValue };
}

type Parsers = Record<string, Parser<any>>;

export function leerEstado(search: string, parsers: Parsers): Record<string, unknown> {
  // TODO
  return {};
}

export function escribirEstado(
  search: string,
  cambios: Record<string, unknown>,
  parsers: Parsers,
  opciones: { clearOnDefault?: boolean } = {},
): string {
  // TODO
  return search;
}
`,
  },
  tests: {
    "/estado.test.ts": `import { escribirEstado, leerEstado, parseAsInteger, parseAsString, parseAsStringLiteral, withDefault } from "./estado";

const parsers = {
  page: withDefault(parseAsInteger, 1),
  q: parseAsString,
  orden: parseAsStringLiteral(["precio", "nombre"] as const),
};

describe("leerEstado", () => {
  test("lee y convierte los parámetros presentes", () => {
    expect(leerEstado("?page=3&q=rojo&orden=precio", parsers)).toEqual({ page: 3, q: "rojo", orden: "precio" });
  });

  test("funciona con o sin el ? inicial", () => {
    expect(leerEstado("page=2", parsers).page).toBe(2);
  });

  test("lo ausente es el valor por defecto o null", () => {
    expect(leerEstado("", parsers)).toEqual({ page: 1, q: null, orden: null });
  });

  test("un valor inválido cae al valor por defecto o a null", () => {
    expect(leerEstado("?page=abc&orden=zzz", parsers)).toEqual({ page: 1, q: null, orden: null });
  });

  test("parseInt: 3.5 se lee como 3", () => {
    expect(leerEstado("?page=3.5", parsers).page).toBe(3);
  });
});

describe("escribirEstado", () => {
  test("escribe y conserva los demás parámetros", () => {
    expect(escribirEstado("?page=2&x=1", { page: 4 }, parsers)).toBe("?page=4&x=1");
  });

  test("el valor por defecto se quita de la URL", () => {
    expect(escribirEstado("?page=2&x=1", { page: 1 }, parsers)).toBe("?x=1");
    expect(escribirEstado("?page=2", { page: 1 }, parsers)).toBe("");
  });

  test("clearOnDefault: false lo conserva", () => {
    expect(escribirEstado("?page=2", { page: 1 }, parsers, { clearOnDefault: false })).toBe("?page=1");
  });

  test("null quita el parámetro", () => {
    expect(escribirEstado("?q=rojo&page=2", { q: null }, parsers)).toBe("?page=2");
  });

  test("una cadena vacía se escribe (no es null)", () => {
    expect(escribirEstado("", { q: "" }, parsers)).toBe("?q=");
  });

  test("codifica con URLSearchParams", () => {
    expect(escribirEstado("", { q: "a b&c" }, parsers)).toBe("?q=a+b%26c");
  });

  test("varios cambios a la vez", () => {
    expect(escribirEstado("?orden=zz", { page: 3, orden: "precio" }, parsers)).toBe("?orden=precio&page=3");
  });

  test("un valor función recibe el valor actual ya parseado", () => {
    expect(escribirEstado("", { page: (p: number) => p + 1 }, parsers)).toBe("?page=2");
    expect(escribirEstado("?page=4", { page: (p: number) => p + 1 }, parsers)).toBe("?page=5");
  });

  test("lo escrito se puede volver a leer", () => {
    const search = escribirEstado("", { page: 7, q: "a b", orden: "nombre" }, parsers);
    expect(leerEstado(search, parsers)).toEqual({ page: 7, q: "a b", orden: "nombre" });
  });
});
`,
  },
  solution: {
    "/estado.ts": `export type Parser<T> = {
  parse(valor: string): T | null;
  serialize(valor: T): string;
  defaultValue?: T;
};

export const parseAsString: Parser<string> = { parse: (v) => v, serialize: (v) => v };
export const parseAsInteger: Parser<number> = {
  parse: (v) => {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  },
  serialize: (n) => String(n),
};
export function parseAsStringLiteral<T extends string>(validos: readonly T[]): Parser<T> {
  return { parse: (v) => ((validos as readonly string[]).includes(v) ? (v as T) : null), serialize: (v) => v };
}
export function withDefault<T>(parser: Parser<T>, defaultValue: T): Parser<T> {
  return { ...parser, defaultValue };
}

type Parsers = Record<string, Parser<any>>;

function leerUno(params: URLSearchParams, clave: string, parser: Parser<any>) {
  const crudo = params.get(clave);
  const parseado = crudo === null ? null : parser.parse(crudo);
  return parseado ?? parser.defaultValue ?? null;
}

export function leerEstado(search: string, parsers: Parsers): Record<string, unknown> {
  const params = new URLSearchParams(search);
  const estado: Record<string, unknown> = {};
  for (const clave of Object.keys(parsers)) estado[clave] = leerUno(params, clave, parsers[clave]);
  return estado;
}

export function escribirEstado(
  search: string,
  cambios: Record<string, unknown>,
  parsers: Parsers,
  { clearOnDefault = true }: { clearOnDefault?: boolean } = {},
): string {
  const params = new URLSearchParams(search);
  for (const [clave, pedido] of Object.entries(cambios)) {
    const parser = parsers[clave];
    const valor = typeof pedido === "function" ? pedido(leerUno(params, clave, parser)) : pedido;
    if (valor === null || (clearOnDefault && parser.defaultValue !== undefined && valor === parser.defaultValue)) {
      params.delete(clave);
    } else {
      params.set(clave, parser.serialize(valor));
    }
  }
  const query = params.toString();
  return query ? "?" + query : "";
}
`,
  },
  hints: [
    "new URLSearchParams(\"?a=1\") acepta el ? inicial; toString() no lo incluye.",
    "Reutiliza una función que lea un parámetro con su parser y su valor por defecto: sirve para leerEstado y para los valores función.",
    "Primero decide si hay que borrar (null, o igual al defecto con clearOnDefault) y si no, serializa con el parser.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniAtomos, hooksAtomos, tiposParsers, urlEstado];
