import type { ExerciseDef } from "@/content/types";

/** Tipos mínimos de `react` para los tests de tipos (en el sandbox no hay @types/react). */
const MINI_REACT = `declare module "react" {
  export type SetStateAction<S> = S | ((prev: S) => S);
  export type Dispatch<A> = (value: A) => void;
  export function useState<S>(initial: S | (() => S)): [S, Dispatch<SetStateAction<S>>];
  export function useCallback<F extends (...args: never[]) => unknown>(callback: F, deps: readonly unknown[]): F;
}
`;

export const accionesTipadas: ExerciseDef = {
  id: "ts-acciones-del-carrito",
  title: "Acciones del carrito como unión discriminada",
  language: "ts",
  concepts: ["reactts.estado-reducers"],
  instructions: `El reducer del carrito del ticket acepta cualquier \`{ type: string }\`: un \`"ADD"\` mal escrito compila y se ignora en silencio. Arréglalo en \`/carrito.ts\`.

1. Sustituye \`Action\` por una **unión discriminada** con exactamente estas acciones: \`add\` (con \`sku\`), \`setQty\` (con \`sku\` y \`qty\`), \`remove\` (con \`sku\`), \`applyCoupon\` (con \`code\`) y \`clear\` (sin datos). Cada variante solo lleva sus propios campos.
2. Reescribe el reducer sin \`any\` ni el operador \`!\` (ahora TypeScript sabe qué campos hay en cada \`case\`).
3. Sin rama \`default\` que devuelva \`state\`: si alguien añade una acción nueva y olvida su \`case\`, el compilador debe quejarse (con \`default\` que asigna la acción a \`never\`, o sin \`default\` y con el tipo de retorno \`State\`).

Comportamiento: \`add\` suma 1 a la cantidad si el sku ya está o añade \`{ sku, qty: 1 }\`; \`setQty\` fija la cantidad (si es 0 o menos, elimina la línea); \`remove\` elimina la línea; \`applyCoupon\` guarda el código; \`clear\` vacía las líneas **y** el cupón. El reducer no muta el estado.

El runner comprueba los tipos con el compilador real de TypeScript (strict).`,
  starter: {
    "/carrito.ts": `export type Item = { sku: string; qty: number };
export type State = { items: Item[]; coupon: string | null };

// TODO: sustituye este tipo por una unión discriminada.
export type Action = { type: string; sku?: string; qty?: number; code?: string };

export const initialState: State = { items: [], coupon: null };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add": {
      const sku = action.sku as string;
      const found = state.items.find((i) => i.sku === sku);
      return {
        ...state,
        items: found
          ? state.items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i))
          : [...state.items, { sku, qty: 1 }],
      };
    }
    case "setQty": {
      const sku = action.sku as string;
      const qty = action.qty as number;
      return {
        ...state,
        items:
          qty <= 0
            ? state.items.filter((i) => i.sku !== sku)
            : state.items.map((i) => (i.sku === sku ? { ...i, qty } : i)),
      };
    }
    case "remove":
      return { ...state, items: state.items.filter((i) => i.sku !== action.sku) };
    case "applyCoupon":
      return { ...state, coupon: action.code as string };
    case "clear":
      return { ...state, items: [], coupon: null };
    default:
      return state;
  }
}
`,
  },
  tests: {
    "/carrito.test.ts": `import { initialState, reducer } from "./carrito";

const USO = (linea: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import { reducer, initialState } from "./carrito";\\n' + linea + "\\n",
});
const erroresEnUso = async (linea: string) =>
  (await diagnostics(USO(linea))).filter((d) => d.file === "/uso.ts");

describe("comportamiento (tipos borrados)", () => {
  test("add añade y acumula", () => {
    let s = reducer(initialState, { type: "add", sku: "a" });
    s = reducer(s, { type: "add", sku: "b" });
    s = reducer(s, { type: "add", sku: "a" });
    expect(s.items).toEqual([{ sku: "a", qty: 2 }, { sku: "b", qty: 1 }]);
  });
  test("setQty fija y elimina con 0", () => {
    let s = reducer(initialState, { type: "add", sku: "a" });
    s = reducer(s, { type: "setQty", sku: "a", qty: 5 });
    expect(s.items).toEqual([{ sku: "a", qty: 5 }]);
    s = reducer(s, { type: "setQty", sku: "a", qty: 0 });
    expect(s.items).toEqual([]);
  });
  test("remove, applyCoupon y clear", () => {
    let s = reducer(initialState, { type: "add", sku: "a" });
    s = reducer(s, { type: "add", sku: "b" });
    s = reducer(s, { type: "remove", sku: "a" });
    expect(s.items).toEqual([{ sku: "b", qty: 1 }]);
    s = reducer(s, { type: "applyCoupon", code: "VERANO" });
    expect(s.coupon).toBe("VERANO");
    s = reducer(s, { type: "clear" });
    expect(s).toEqual({ items: [], coupon: null });
  });
  test("no muta el estado anterior", () => {
    const antes = reducer(initialState, { type: "add", sku: "a" });
    const copia = JSON.stringify(antes);
    reducer(antes, { type: "add", sku: "a" });
    reducer(antes, { type: "clear" });
    expect(JSON.stringify(antes)).toBe(copia);
  });
});

describe("tipos", () => {
  test("el archivo compila en strict", async () => {
    await expectNoTypeErrors(studentFiles());
  });
  test("las acciones válidas compilan", async () => {
    expect(
      await erroresEnUso(
        'reducer(initialState, { type: "add", sku: "a" }); reducer(initialState, { type: "setQty", sku: "a", qty: 2 }); reducer(initialState, { type: "remove", sku: "a" }); reducer(initialState, { type: "applyCoupon", code: "X" }); reducer(initialState, { type: "clear" });',
      ),
    ).toEqual([]);
  });
  test("un type inventado es un error", async () => {
    expect((await erroresEnUso('reducer(initialState, { type: "ADD", sku: "a" });')).length).toBeGreaterThan(0);
  });
  test("falta un campo obligatorio: es un error", async () => {
    expect((await erroresEnUso('reducer(initialState, { type: "add" });')).length).toBeGreaterThan(0);
    expect((await erroresEnUso('reducer(initialState, { type: "setQty", sku: "a" });')).length).toBeGreaterThan(0);
    expect((await erroresEnUso('reducer(initialState, { type: "applyCoupon" });')).length).toBeGreaterThan(0);
  });
  test("cada variante solo admite sus campos", async () => {
    expect((await erroresEnUso('reducer(initialState, { type: "clear", sku: "a" });')).length).toBeGreaterThan(0);
    expect((await erroresEnUso('reducer(initialState, { type: "remove", sku: "a", qty: 2 });')).length).toBeGreaterThan(0);
  });
  test("sin any ni !", () => {
    const src = studentFiles()["/carrito.ts"];
    expect(src).not.toMatch(/\\bany\\b/);
    expect(src).not.toMatch(/[\\w)\\]]!(?!=)/);
  });
  test("una acción nueva sin su case rompe la compilación (exhaustividad)", async () => {
    const src = studentFiles()["/carrito.ts"];
    const ampliado = src.replace(/export type Action\\s*=\\s*\\|?\\s*/, 'export type Action = { type: "__nueva" } | ');
    expect(ampliado).not.toBe(src);
    const d = await diagnostics({ ...studentFiles(), "/carrito.ts": ampliado });
    expect(d.filter((x) => x.file === "/carrito.ts").length).toBeGreaterThan(0);
  });
});
`,
  },
  solution: {
    "/carrito.ts": `export type Item = { sku: string; qty: number };
export type State = { items: Item[]; coupon: string | null };

export type Action =
  | { type: "add"; sku: string }
  | { type: "setQty"; sku: string; qty: number }
  | { type: "remove"; sku: string }
  | { type: "applyCoupon"; code: string }
  | { type: "clear" };

export const initialState: State = { items: [], coupon: null };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add": {
      const { sku } = action;
      const found = state.items.find((i) => i.sku === sku);
      return {
        ...state,
        items: found
          ? state.items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i))
          : [...state.items, { sku, qty: 1 }],
      };
    }
    case "setQty": {
      const { sku, qty } = action;
      return {
        ...state,
        items:
          qty <= 0
            ? state.items.filter((i) => i.sku !== sku)
            : state.items.map((i) => (i.sku === sku ? { ...i, qty } : i)),
      };
    }
    case "remove":
      return { ...state, items: state.items.filter((i) => i.sku !== action.sku) };
    case "applyCoupon":
      return { ...state, coupon: action.code };
    case "clear":
      return { ...state, items: [], coupon: null };
    default: {
      const inalcanzable: never = action;
      return inalcanzable;
    }
  }
}
`,
  },
  hints: [
    "Cada variante tiene un `type` literal distinto: `{ type: \"add\"; sku: string }`, etc. Sepáralas con `|`.",
    "Dentro de `case \"setQty\":` TypeScript ya sabe que `action.qty` es un number; no hace falta ningún cast.",
    "Para la exhaustividad, en `default` asigna `action` a una variable de tipo `never`.",
  ],
};

export const contextoDelCarrito: ExerciseDef = {
  id: "tsx-contexto-del-carrito",
  title: "Un contexto de carrito sin null!",
  language: "tsx",
  concepts: ["reactts.estado-reducers"],
  instructions: `En \`/cart-context.tsx\` el contexto se crea con \`createContext<CartContextValue>(null!)\`: compila, pero un componente que se monta fuera del proveedor revienta con un \`TypeError\` sin pistas. Corrígelo siguiendo el patrón de react.dev:

1. Crea el contexto con \`createContext<CartContextValue | null>(null)\`: el tipo dice la verdad sobre el valor por defecto.
2. \`CartProvider\` mantiene el estado con \`useReducer(reducer, initialState)\` (el reducer de \`/cart-reducer.ts\` ya está hecho; no lo toques) y ofrece \`{ state, dispatch }\` con \`<CartContext value={...}>\` (React 19).
3. \`useCart()\` lee el contexto y, si es \`null\`, lanza un \`Error\` cuyo mensaje mencione \`CartProvider\`. Así el tipo de retorno ya no incluye \`null\`.

Prohibido \`null!\` y \`as any\`. Simplificación: el runner no comprueba tipos de archivos \`.tsx\` (no hay \`@types/react\` en el sandbox), así que los tests comprueban el comportamiento y el texto del código, no los tipos.`,
  starter: {
    "/cart-reducer.ts": `export type Action = { type: "add"; sku: string } | { type: "clear" };
export type State = { items: string[] };
export const initialState: State = { items: [] };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return { items: [...state.items, action.sku] };
    case "clear":
      return { items: [] };
  }
}
`,
    "/cart-context.tsx": `import { createContext, useContext, type ReactNode } from "react";
import { initialState, type Action, type State } from "./cart-reducer";

type CartContextValue = { state: State; dispatch: (action: Action) => void };

const CartContext = createContext<CartContextValue>(null!);

export function CartProvider({ children }: { children: ReactNode }) {
  // TODO: estado con useReducer y proveedor con value
  return <>{children}</>;
}

export function useCart() {
  return useContext(CartContext);
}
`,
  },
  tests: {
    "/cart-context.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { CartProvider, useCart } from "./cart-context";

function Resumen() {
  const { state, dispatch } = useCart();
  return (
    <div>
      <p>{state.items.length} productos: {state.items.join(",")}</p>
      <button onClick={() => dispatch({ type: "add", sku: "a" })}>añadir</button>
      <button onClick={() => dispatch({ type: "clear" })}>vaciar</button>
    </div>
  );
}

test("fuera del proveedor lanza un error que nombra a CartProvider", () => {
  const original = console.error;
  console.error = () => {};
  try {
    expect(() => renderToStaticMarkup(<Resumen />)).toThrow(/CartProvider/);
  } finally {
    console.error = original;
  }
});

test("dentro del proveedor muestra el estado inicial", () => {
  expect(
    renderToStaticMarkup(
      <CartProvider>
        <Resumen />
      </CartProvider>,
    ),
  ).toContain("0 productos");
});

test("dispatch actualiza a todos los consumidores", async () => {
  const view = await render(
    <CartProvider>
      <Resumen />
    </CartProvider>,
  );
  const [anadir, vaciar] = view.queryAll("button");
  await view.click(anadir);
  await view.click(anadir);
  expect(view.text()).toContain("2 productos: a,a");
  await view.click(vaciar);
  expect(view.text()).toContain("0 productos");
});

test("el código no usa null! ni as any, y el contexto admite null", () => {
  const src = studentFiles()["/cart-context.tsx"];
  expect(src).not.toMatch(/null!/);
  expect(src).not.toMatch(/as any/);
  expect(src).toMatch(/createContext<[^>]*\\|\\s*null>\\(null\\)/);
});
`,
  },
  solution: {
    "/cart-reducer.ts": `export type Action = { type: "add"; sku: string } | { type: "clear" };
export type State = { items: string[] };
export const initialState: State = { items: [] };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return { items: [...state.items, action.sku] };
    case "clear":
      return { items: [] };
  }
}
`,
    "/cart-context.tsx": `import { createContext, useContext, useReducer, type ReactNode } from "react";
import { initialState, reducer, type Action, type State } from "./cart-reducer";

type CartContextValue = { state: State; dispatch: (action: Action) => void };

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <CartContext value={{ state, dispatch }}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("useCart debe usarse dentro de <CartProvider>");
  }
  return value;
}
`,
  },
  hints: [
    "El contexto se crea con `createContext<CartContextValue | null>(null)`; el `| null` se elimina dentro de `useCart`.",
    "`const [state, dispatch] = useReducer(reducer, initialState);` y `<CartContext value={{ state, dispatch }}>`.",
    "`if (value === null) throw new Error(\"... CartProvider ...\")` y después `return value`.",
  ],
};

export const useLocalStorageGenerico: ExerciseDef = {
  id: "ts-use-local-storage-generico",
  title: "useLocalStorage<T> que conserva el tipo",
  language: "ts",
  concepts: ["reactts.hooks-genericos"],
  instructions: `El hook \`useLocalStorage\` del ticket devuelve \`any\`: da igual qué guardes, el componente pierde el tipo. En \`/use-local-storage.ts\` escríbelo como un hook **genérico**:

- \`useLocalStorage<T>(key: string, initial: T, storage: Almacen)\` devuelve un par \`[valor, setValor]\` donde \`valor\` es \`T\` y \`setValor\` acepta \`T\` o una función \`(prev: T) => T\`.
- El par debe ser una **tupla** (no un array de unión): desestructurar debe dar \`T\` y el setter con sus tipos propios.
- Sin \`any\`. \`Almacen\` ya está declarado (en el navegador sería \`localStorage\`; aquí se recibe por parámetro para poder probarlo).

La lógica ya funciona; solo hay que tiparla. Simplificación: en el sandbox no hay \`@types/react\`, así que los tests de tipos usan una declaración mínima de \`useState\`, \`useCallback\`, \`Dispatch\` y \`SetStateAction\`; el hook real que ejecutan los tests es el de React 19.`,
  starter: {
    "/use-local-storage.ts": `import { useState } from "react";

export type Almacen = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function useLocalStorage(key: string, initial: any, storage: Almacen): any {
  const [value, setValue] = useState(() => {
    const raw = storage.getItem(key);
    if (raw === null) return initial;
    try {
      return JSON.parse(raw);
    } catch {
      return initial;
    }
  });

  function set(next: any) {
    setValue((prev: any) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      storage.setItem(key, JSON.stringify(resolved));
      return resolved;
    });
  }

  return [value, set];
}
`,
  },
  tests: {
    "/use-local-storage.test.ts": `import { renderHook } from "learnreact/dom";
import { useLocalStorage } from "./use-local-storage";

const MINI_REACT = ${JSON.stringify(MINI_REACT)};

function almacen(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
  };
}

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/react-mini.d.ts": MINI_REACT,
  "/uso.ts":
    'import { useLocalStorage } from "./use-local-storage";\\ndeclare const st: import("./use-local-storage").Almacen;\\n' + cuerpo + "\\n",
});
const erroresEnUso = async (cuerpo: string) =>
  (await diagnostics(uso(cuerpo))).filter((d) => d.file === "/uso.ts");

describe("comportamiento", () => {
  test("lee el valor guardado o usa el inicial", async () => {
    const a = almacen({ n: "41" });
    const { result } = await renderHook(() => useLocalStorage("n", 0, a));
    expect(result.current[0]).toBe(41);
    const { result: r2 } = await renderHook(() => useLocalStorage("otro", "hola", a));
    expect(r2.current[0]).toBe("hola");
  });
  test("guarda en el almacén (valor y función)", async () => {
    const a = almacen();
    const { result, act } = await renderHook(() => useLocalStorage("n", 1, a));
    await act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    expect(a.datos.get("n")).toBe("5");
    await act(() => result.current[1]((p: number) => p + 1));
    expect(result.current[0]).toBe(6);
    expect(a.datos.get("n")).toBe("6");
  });
  test("JSON corrupto: usa el valor inicial", async () => {
    const a = almacen({ n: "{no es json" });
    const { result } = await renderHook(() => useLocalStorage("n", 7, a));
    expect(result.current[0]).toBe(7);
  });
});

describe("tipos", () => {
  test("el archivo compila en strict", async () => {
    await expectNoTypeErrors({ ...studentFiles(), "/react-mini.d.ts": MINI_REACT });
  });
  test("sin any", () => {
    expect(studentFiles()["/use-local-storage.ts"]).not.toMatch(/\\bany\\b/);
  });
  test("T se infiere del valor inicial y el par es una tupla", async () => {
    expect(
      await erroresEnUso(
        'const [n, setN] = useLocalStorage("n", 0, st); const x: number = n; n.toFixed(); setN(n + 1); setN((p) => p + 1);',
      ),
    ).toEqual([]);
  });
  test("el setter rechaza otro tipo", async () => {
    expect(
      (await erroresEnUso('const [, setN] = useLocalStorage("n", 0, st); setN("a");')).length,
    ).toBeGreaterThan(0);
  });
  test("el valor no es any ni unión con el setter", async () => {
    expect(
      (await erroresEnUso('const [n] = useLocalStorage("n", 0, st); const s: string = n;')).length,
    ).toBeGreaterThan(0);
  });
  test("con un tipo explícito se restringe al tipo", async () => {
    expect(
      await erroresEnUso(
        'type Tema = "claro" | "oscuro"; const [t, setT] = useLocalStorage<Tema>("t", "claro", st); const x: Tema = t; setT("oscuro");',
      ),
    ).toEqual([]);
    expect(
      (await erroresEnUso('type Tema = "claro" | "oscuro"; const [, setT] = useLocalStorage<Tema>("t", "claro", st); setT("azul");')).length,
    ).toBeGreaterThan(0);
  });
  test("con T = string | null el valor puede ser null", async () => {
    expect(
      (await erroresEnUso('const [u] = useLocalStorage<string | null>("u", null, st); const s: string = u;')).length,
    ).toBeGreaterThan(0);
  });
});
`,
  },
  solution: {
    "/use-local-storage.ts": `import { useState } from "react";

export type Almacen = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function useLocalStorage<T>(
  key: string,
  initial: T,
  storage: Almacen,
): readonly [value: T, setValue: (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    const raw = storage.getItem(key);
    if (raw === null) return initial;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initial;
    }
  });

  function set(next: T | ((prev: T) => T)) {
    setValue((prev) => {
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(prev) : next;
      storage.setItem(key, JSON.stringify(resolved));
      return resolved;
    });
  }

  return [value, set] as const;
}
`,
  },
  hints: [
    "Declara el parámetro de tipo en la función: `useLocalStorage<T>(key: string, initial: T, storage: Almacen)`.",
    "El tipo de retorno: `readonly [T, (next: T | ((prev: T) => T)) => void]`; y devuelve `[value, set] as const`.",
    "`useState<T>(...)`; `JSON.parse` devuelve `any`, así que necesita un `as T` (es una promesa, no una comprobación).",
  ],
};

export const accionesDesdeUnMapa: ExerciseDef = {
  id: "ts-acciones-desde-un-mapa",
  title: "Derivar la unión de acciones de un mapa de payloads",
  language: "ts",
  concepts: ["reactts.estado-reducers"],
  instructions: `Mantener a mano \`type Action = | { type: "add"; ... } | ...\` se desincroniza. Escribe en \`/acciones.ts\` el tipo \`ActionsFrom<P>\` que **derive** la unión desde un mapa de payloads:

- \`ActionsFrom<{ add: { sku: string }; clear: undefined }>\` es \`{ type: "add"; payload: { sku: string } } | { type: "clear" }\`.
- Cuando el payload es \`undefined\`, la acción **no** lleva la propiedad \`payload\`.
- Debe ser un tipo genérico: sirve para cualquier mapa \`P extends Record<string, unknown>\`.
- La unión resultante debe poder estrecharse por \`type\` (acceder a \`payload\` tras comparar \`type\`).

Pista de herramientas: tipos mapeados \`{ [K in keyof P & string]: … }[keyof P & string]\` y un condicional con \`undefined extends P[K]\`. Sin \`any\`.`,
  starter: {
    "/acciones.ts": `export type CartPayloads = {
  add: { sku: string };
  setQty: { sku: string; qty: number };
  clear: undefined;
};

// TODO: derivar la unión de acciones desde el mapa de payloads.
export type ActionsFrom<P extends Record<string, unknown>> = P extends never ? never : never;

export type CartAction = ActionsFrom<CartPayloads>;
`,
  },
  tests: {
    "/acciones.test.ts": `const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import type { ActionsFrom, CartAction } from "./acciones";\\n' + cuerpo + "\\n",
});
const erroresEnUso = async (cuerpo: string) =>
  (await diagnostics(uso(cuerpo))).filter((d) => d.file === "/uso.ts");

test("el archivo compila y no usa any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/acciones.ts"]).not.toMatch(/\\bany\\b/);
});

test("las acciones válidas compilan", async () => {
  expect(
    await erroresEnUso(
      'const a: CartAction = { type: "add", payload: { sku: "x" } }; const b: CartAction = { type: "setQty", payload: { sku: "x", qty: 2 } }; const c: CartAction = { type: "clear" };',
    ),
  ).toEqual([]);
});

test("falta el payload, type inventado o payload de más: errores", async () => {
  expect((await erroresEnUso('const a: CartAction = { type: "add" };')).length).toBeGreaterThan(0);
  expect((await erroresEnUso('const a: CartAction = { type: "zzz" };')).length).toBeGreaterThan(0);
  expect((await erroresEnUso('const a: CartAction = { type: "clear", payload: 1 };')).length).toBeGreaterThan(0);
  expect((await erroresEnUso('const a: CartAction = { type: "add", payload: { sku: 1 } };')).length).toBeGreaterThan(0);
});

test("el payload se estrecha al comparar type", async () => {
  expect(
    await erroresEnUso(
      'function f(a: CartAction) { if (a.type === "setQty") { const q: number = a.payload.qty; return q; } return 0; }',
    ),
  ).toEqual([]);
  expect(
    (await erroresEnUso('function f(a: CartAction) { if (a.type === "add") { return a.payload.qty; } return 0; }')).length,
  ).toBeGreaterThan(0);
});

test("es genérico: funciona con otro mapa", async () => {
  expect(
    await erroresEnUso(
      'type M = { ping: undefined; save: { id: number } }; const a: ActionsFrom<M> = { type: "ping" }; const b: ActionsFrom<M> = { type: "save", payload: { id: 1 } };',
    ),
  ).toEqual([]);
  expect(
    (await erroresEnUso('type M = { ping: undefined; save: { id: number } }; const a: ActionsFrom<M> = { type: "save" };')).length,
  ).toBeGreaterThan(0);
});
`,
  },
  solution: {
    "/acciones.ts": `export type CartPayloads = {
  add: { sku: string };
  setQty: { sku: string; qty: number };
  clear: undefined;
};

export type ActionsFrom<P extends Record<string, unknown>> = {
  [K in keyof P & string]: undefined extends P[K] ? { type: K } : { type: K; payload: P[K] };
}[keyof P & string];

export type CartAction = ActionsFrom<CartPayloads>;
`,
  },
  hints: [
    "Un tipo mapeado construye un objeto con una propiedad por acción; indexarlo con `[keyof P & string]` convierte los valores en una unión.",
    "`undefined extends P[K]` es verdadero solo cuando el payload es `undefined` (o lo admite).",
    "Rama verdadera: `{ type: K }`; rama falsa: `{ type: K; payload: P[K] }`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  accionesTipadas,
  contextoDelCarrito,
  useLocalStorageGenerico,
  accionesDesdeUnMapa,
];
