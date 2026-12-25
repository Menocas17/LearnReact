import type { ExerciseDef } from "@/content/types";

const cartTypes = `export type CartItem = { sku: string; qty: number };
export type CartState = { items: CartItem[]; coupon: string | null };
export type CartAction =
  | { type: "added"; sku: string; qty: number }
  | { type: "removed"; sku: string }
  | { type: "quantity_set"; sku: string; qty: number }
  | { type: "coupon_applied"; code: string }
  | { type: "cleared" };

export const emptyCart: CartState = { items: [], coupon: null };
`;

const reducerCarrito: ExerciseDef = {
  id: "rc-reducer-carrito",
  title: "El reducer del carrito (ticket #1187)",
  language: "ts",
  concepts: ["react.usereducer"],
  instructions:
    "El reducer del carrito muta el estado y `cleared` se olvida del cupón: es el bug del ticket. Reescribe `cartReducer(state, action)` en `/cart.ts` como función pura. Reglas: `added` suma `qty` a la línea del mismo `sku` o crea una línea nueva al final; `removed` quita la línea (si el `sku` no existe devuelve **el mismo objeto** `state`); `quantity_set` fija la cantidad de una línea y, si `qty` es 0 o menor, la elimina (si el `sku` no existe devuelve el mismo `state`); `coupon_applied` guarda el código; `cleared` devuelve el carrito vacío, **sin cupón**; cualquier otra acción lanza `Error(\"Acción desconocida: <type>\")`. No debe modificar ni `state` ni sus líneas: los tests pasan el estado congelado con `Object.freeze` (profundo).",
  starter: {
    "/cart.ts": `${cartTypes}
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added": {
      const line = state.items.find((i) => i.sku === action.sku);
      if (line) line.qty += action.qty;
      else state.items.push({ sku: action.sku, qty: action.qty });
      return state;
    }
    case "removed":
      state.items = state.items.filter((i) => i.sku !== action.sku);
      return state;
    case "quantity_set": {
      const line = state.items.find((i) => i.sku === action.sku);
      if (line) line.qty = action.qty;
      return state;
    }
    case "coupon_applied":
      state.coupon = action.code;
      return state;
    case "cleared":
      state.items = [];
      return state;
    default:
      return state;
  }
}
`,
  },
  tests: {
    "/cart.test.ts": `import { cartReducer, emptyCart, type CartState } from "./cart";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

const base = (): CartState =>
  deepFreeze({ items: [{ sku: "pan", qty: 2 }, { sku: "leche", qty: 1 }], coupon: "VERANO" });

describe("cartReducer", () => {
  test("added crea una línea nueva al final", () => {
    const next = cartReducer(base(), { type: "added", sku: "queso", qty: 3 });
    expect(next.items).toEqual([
      { sku: "pan", qty: 2 },
      { sku: "leche", qty: 1 },
      { sku: "queso", qty: 3 },
    ]);
    expect(next.coupon).toBe("VERANO");
  });

  test("added suma a la línea existente sin mutar nada", () => {
    const state = base();
    const next = cartReducer(state, { type: "added", sku: "pan", qty: 5 });
    expect(next.items[0]).toEqual({ sku: "pan", qty: 7 });
    expect(state.items[0]).toEqual({ sku: "pan", qty: 2 });
    expect(next).not.toBe(state);
  });

  test("removed quita la línea; si no existe devuelve el mismo objeto", () => {
    const state = base();
    expect(cartReducer(state, { type: "removed", sku: "pan" }).items).toEqual([{ sku: "leche", qty: 1 }]);
    expect(cartReducer(state, { type: "removed", sku: "nada" })).toBe(state);
  });

  test("quantity_set fija la cantidad y elimina la línea con 0 o menos", () => {
    const state = base();
    expect(cartReducer(state, { type: "quantity_set", sku: "leche", qty: 4 }).items[1]).toEqual({ sku: "leche", qty: 4 });
    expect(cartReducer(state, { type: "quantity_set", sku: "pan", qty: 0 }).items).toEqual([{ sku: "leche", qty: 1 }]);
    expect(cartReducer(state, { type: "quantity_set", sku: "pan", qty: -1 }).items).toEqual([{ sku: "leche", qty: 1 }]);
    expect(cartReducer(state, { type: "quantity_set", sku: "nada", qty: 3 })).toBe(state);
  });

  test("coupon_applied guarda el código", () => {
    const next = cartReducer(emptyCart, { type: "coupon_applied", code: "OTOÑO" });
    expect(next).toEqual({ items: [], coupon: "OTOÑO" });
    expect(emptyCart).toEqual({ items: [], coupon: null });
  });

  test("cleared vacía el carrito Y el cupón (el bug del ticket)", () => {
    expect(cartReducer(base(), { type: "cleared" })).toEqual({ items: [], coupon: null });
  });

  test("es determinista: mismas entradas, misma salida", () => {
    const action = { type: "added", sku: "pan", qty: 1 } as const;
    expect(cartReducer(base(), action)).toEqual(cartReducer(base(), action));
  });

  test("una acción desconocida lanza un error con su type", () => {
    expect(() => cartReducer(base(), { type: "oops" } as never)).toThrow("Acción desconocida: oops");
  });
});
`,
  },
  solution: {
    "/cart.ts": `${cartTypes}
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added": {
      const exists = state.items.some((i) => i.sku === action.sku);
      const items = exists
        ? state.items.map((i) => (i.sku === action.sku ? { ...i, qty: i.qty + action.qty } : i))
        : [...state.items, { sku: action.sku, qty: action.qty }];
      return { ...state, items };
    }
    case "removed": {
      if (!state.items.some((i) => i.sku === action.sku)) return state;
      return { ...state, items: state.items.filter((i) => i.sku !== action.sku) };
    }
    case "quantity_set": {
      if (!state.items.some((i) => i.sku === action.sku)) return state;
      const items =
        action.qty <= 0
          ? state.items.filter((i) => i.sku !== action.sku)
          : state.items.map((i) => (i.sku === action.sku ? { ...i, qty: action.qty } : i));
      return { ...state, items };
    }
    case "coupon_applied":
      return { ...state, coupon: action.code };
    case "cleared":
      return emptyCart;
    default:
      throw new Error("Acción desconocida: " + (action as { type: string }).type);
  }
}
`,
  },
  hints: [
    "Cada \"case\" debe devolver un objeto nuevo con { ...state, ... } y arrays nuevos (map, filter, spread).",
    "Para devolver el mismo state cuando no hay nada que cambiar, comprueba antes si la línea existe.",
    "En el \"default\" lanza un Error en vez de devolver state en silencio.",
  ],
};

const formTypes = `export type FormState = { name: string; email: string; submitted: boolean };
export const initialForm: FormState = { name: "", email: "", submitted: false };
`;

const accionesTipadas: ExerciseDef = {
  id: "rc-acciones-tipadas",
  title: "Acciones como unión discriminada",
  language: "ts",
  concepts: ["react.usereducer"],
  instructions:
    "En `/form.ts`, `FormAction` es `any`, así que el reducer compila con cualquier cosa. Escribe el tipo como una unión discriminada por `type` con exactamente tres acciones: `{ type: \"field_changed\"; field: \"name\" | \"email\"; value: string }`, `{ type: \"submitted\" }` y `{ type: \"reset\" }`. Después haz el reducer exhaustivo: en el `default`, asigna `action` a una variable de tipo `never` (así, si mañana se añade una acción y se olvida un `case`, el compilador avisa). No uses `any`. Los tests comprueban con el compilador real que el tipo es exactamente esa unión, que las acciones inválidas dan TS2322 y que un `switch` exhaustivo sobre `FormAction` compila.",
  starter: {
    "/form.ts": `${formTypes}
// TODO: escribe la unión discriminada
export type FormAction = any;

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "field_changed":
      return { ...state, [action.field]: action.value };
    case "submitted":
      return { ...state, submitted: true };
    case "reset":
      return initialForm;
    default:
      return state;
  }
}
`,
  },
  tests: {
    "/form.test.ts": `import { formReducer, initialForm } from "./form";

const equalityHelper = \`
type Eq<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
\`;

test("el archivo del alumno compila en modo estricto", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("no se usa any (ni en el tipo ni en el reducer)", () => {
  expect(studentFiles()["/form.ts"]).not.toMatch(/\\bany\\b/);
});

test("FormAction es exactamente la unión pedida", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/check.ts": \`import type { FormAction } from "./form";
\${equalityHelper}
export const tipos: Eq<FormAction["type"], "field_changed" | "submitted" | "reset"> = true;
export const campo: Eq<Extract<FormAction, { type: "field_changed" }>["field"], "name" | "email"> = true;
export const valor: Eq<Extract<FormAction, { type: "field_changed" }>["value"], string> = true;
export const sinDatos: Eq<Extract<FormAction, { type: "reset" }>, { type: "reset" }> = true;
\`,
  });
});

test("una acción con un campo inexistente da TS2322", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import type { FormAction } from "./form";
export const a: FormAction = { type: "field_changed", field: "age", value: "3" };
\`,
    },
    2322,
  );
});

test("una acción sin su dato obligatorio da TS2322", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import type { FormAction } from "./form";
export const a: FormAction = { type: "field_changed", field: "name" };
\`,
    },
    2322,
  );
});

test("un type desconocido da TS2322", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": \`import type { FormAction } from "./form";
export const a: FormAction = { type: "borrar" };
\`,
    },
    2322,
  );
});

test("un switch exhaustivo sobre FormAction compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/switch.ts": \`import type { FormAction } from "./form";
export function etiqueta(a: FormAction): string {
  switch (a.type) {
    case "field_changed":
      return a.field + "=" + a.value;
    case "submitted":
      return "enviado";
    case "reset":
      return "reset";
    default: {
      const n: never = a;
      return n;
    }
  }
}
\`,
  });
});

test("el reducer termina en una comprobación con never", () => {
  expect(studentFiles()["/form.ts"]).toMatch(/:\\s*never\\s*=/);
});

test("el reducer sigue funcionando", () => {
  const s1 = formReducer(initialForm, { type: "field_changed", field: "email", value: "a@b.c" });
  expect(s1).toEqual({ name: "", email: "a@b.c", submitted: false });
  const s2 = formReducer(s1, { type: "submitted" });
  expect(s2.submitted).toBe(true);
  expect(formReducer(s2, { type: "reset" })).toEqual(initialForm);
});
`,
  },
  solution: {
    "/form.ts": `${formTypes}
export type FormAction =
  | { type: "field_changed"; field: "name" | "email"; value: string }
  | { type: "submitted" }
  | { type: "reset" };

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "field_changed":
      return { ...state, [action.field]: action.value };
    case "submitted":
      return { ...state, submitted: true };
    case "reset":
      return initialForm;
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
`,
  },
  hints: [
    "Cada miembro de la unión tiene su propio literal en `type`; los datos van en el mismo objeto.",
    "`field` no es string: es una unión de literales con los dos campos que existen.",
    "`const _x: never = action;` falla si `action` todavía puede ser algo en el `default`.",
  ],
};

const cartReducerFile = `import type { CartAction, CartState } from "./cart-types";

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added":
      return { ...state, count: state.count + action.qty };
    case "cleared":
      return { count: 0 };
    default:
      throw new Error("Acción desconocida");
  }
}
`;

const cartTypesFile = `export type CartState = { count: number };
export type CartAction = { type: "added"; qty: number } | { type: "cleared" };
`;

const contextoDividido: ExerciseDef = {
  id: "rc-contexto-dividido",
  title: "Estado y dispatch en contextos separados",
  language: "tsx",
  concepts: ["react.usereducer", "react.context"],
  instructions:
    "En la tienda, el botón \"Añadir\" solo necesita despachar, pero se vuelve a renderizar cada vez que cambia el carrito porque `CartProvider` publica `{ state, dispatch }` en un único contexto. Modifica `/cart-context.tsx` para que `CartProvider` use `useReducer` y publique el estado en un contexto y el `dispatch` en otro, y que `useCart()` (devuelve el estado) y `useCartDispatch()` (devuelve `dispatch`) lean cada uno el suyo. Mantén los nombres exportados: los tests montan `<CartProvider><Lector /><Boton /></CartProvider>` y comprueban cuántas veces se renderiza cada componente. (El reducer y los tipos ya están hechos.)",
  starter: {
    "/cart-types.ts": cartTypesFile,
    "/cart-reducer.ts": cartReducerFile,
    "/cart-context.tsx": `import { createContext, useContext, useReducer, type ReactNode } from "react";
import { cartReducer } from "./cart-reducer";
import type { CartAction, CartState } from "./cart-types";

const CartContext = createContext<{ state: CartState; dispatch: (a: CartAction) => void } | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { count: 0 });
  return <CartContext value={{ state, dispatch }}>{children}</CartContext>;
}

export function useCart(): CartState {
  return useContext(CartContext)!.state;
}

export function useCartDispatch(): (a: CartAction) => void {
  return useContext(CartContext)!.dispatch;
}
`,
  },
  tests: {
    "/cart-context.test.tsx": `import { render } from "learnreact/dom";
import { CartProvider, useCart, useCartDispatch } from "./cart-context";

test("el lector ve los cambios y el botón no se vuelve a renderizar", async () => {
  const renders = { lector: 0, boton: 0 };

  function Lector() {
    renders.lector++;
    const { count } = useCart();
    return <output>{count}</output>;
  }

  function Boton() {
    renders.boton++;
    const dispatch = useCartDispatch();
    return <button onClick={() => dispatch({ type: "added", qty: 2 })}>Añadir</button>;
  }

  const view = await render(
    <CartProvider>
      <Lector />
      <Boton />
    </CartProvider>,
  );
  expect(view.text()).toContain("0");
  expect(renders).toEqual({ lector: 1, boton: 1 });

  await view.click("button");
  expect(view.query("output")!.textContent).toBe("2");
  await view.click("button");
  expect(view.query("output")!.textContent).toBe("4");
  expect(renders.lector).toBe(3);
  expect(renders.boton).toBe(1);
});

test("el reducer sigue conectado: cleared vuelve a 0", async () => {
  function Panel() {
    const { count } = useCart();
    const dispatch = useCartDispatch();
    return (
      <div>
        <output>{count}</output>
        <button id="mas" onClick={() => dispatch({ type: "added", qty: 1 })}>+</button>
        <button id="limpiar" onClick={() => dispatch({ type: "cleared" })}>x</button>
      </div>
    );
  }
  const view = await render(<CartProvider><Panel /></CartProvider>);
  await view.click("#mas");
  await view.click("#mas");
  expect(view.query("output")!.textContent).toBe("2");
  await view.click("#limpiar");
  expect(view.query("output")!.textContent).toBe("0");
});
`,
  },
  solution: {
    "/cart-types.ts": cartTypesFile,
    "/cart-reducer.ts": cartReducerFile,
    "/cart-context.tsx": `import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { cartReducer } from "./cart-reducer";
import type { CartAction, CartState } from "./cart-types";

const CartStateContext = createContext<CartState | null>(null);
const CartDispatchContext = createContext<Dispatch<CartAction> | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { count: 0 });
  return (
    <CartStateContext value={state}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartStateContext>
  );
}

export function useCart(): CartState {
  return useContext(CartStateContext)!;
}

export function useCartDispatch(): Dispatch<CartAction> {
  return useContext(CartDispatchContext)!;
}
`,
  },
  hints: [
    "Crea dos contextos con createContext: uno para el estado y otro para el dispatch.",
    "`dispatch` tiene la misma identidad en todos los renders, así que su contexto nunca cambia.",
    "El provider debe recibir `children` desde fuera: son los mismos elementos en cada render y React no los vuelve a llamar.",
  ],
};

const contextoRequerido: ExerciseDef = {
  id: "rc-contexto-requerido",
  title: "Un contexto que avisa si falta el provider",
  language: "tsx",
  concepts: ["react.context"],
  instructions:
    "Con `createContext(null)`, olvidar el provider produce un `null` que revienta lejos del error. Implementa `createRequiredContext<T>(name)` en `/required-context.tsx`: devuelve `{ Provider, useRequired }`. `Provider` recibe `value` y `children`; `useRequired()` devuelve el valor del provider más cercano y, si no hay ninguno, lanza `Error(\"use\" + name + \" debe usarse dentro de <\" + name + \"Provider>\")`. Un provider con `value={null}` o `value={undefined}` es válido y debe devolver ese valor sin lanzar: no uses `null` como valor por defecto para detectar la ausencia (usa un valor centinela propio).",
  starter: {
    "/required-context.tsx": `import { createContext, useContext, type ReactNode } from "react";

export function createRequiredContext<T>(name: string) {
  const Ctx = createContext<T | null>(null);

  function Provider({ value, children }: { value: T; children: ReactNode }) {
    return <Ctx value={value}>{children}</Ctx>;
  }

  function useRequired(): T {
    return useContext(Ctx) as T;
  }

  return { Provider, useRequired };
}
`,
  },
  tests: {
    "/required-context.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { createRequiredContext } from "./required-context";

const Tema = createRequiredContext<string>("Tema");

function Etiqueta() {
  return <p>{String(Tema.useRequired())}</p>;
}

test("devuelve el valor del provider más cercano", () => {
  const html = renderToStaticMarkup(
    <Tema.Provider value="claro">
      <Tema.Provider value="oscuro">
        <Etiqueta />
      </Tema.Provider>
    </Tema.Provider>,
  );
  expect(html).toBe("<p>oscuro</p>");
});

test("sin provider lanza un error que nombra el contexto", () => {
  expect(() => renderToStaticMarkup(<Etiqueta />)).toThrow("useTema debe usarse dentro de <TemaProvider>");
});

test("un provider con null es válido y devuelve null", () => {
  const Nulo = createRequiredContext<string | null>("Nulo");
  function Lee() {
    return <p>{String(Nulo.useRequired())}</p>;
  }
  expect(renderToStaticMarkup(<Nulo.Provider value={null}><Lee /></Nulo.Provider>)).toBe("<p>null</p>");
});

test("un provider con undefined es válido y devuelve undefined", () => {
  const Vacio = createRequiredContext<string | undefined>("Vacio");
  function Lee() {
    return <p>{String(Vacio.useRequired())}</p>;
  }
  expect(renderToStaticMarkup(<Vacio.Provider value={undefined}><Lee /></Vacio.Provider>)).toBe("<p>undefined</p>");
});

test("dos contextos creados con la fábrica son independientes", () => {
  const Otro = createRequiredContext<number>("Otro");
  function Dos() {
    return <p>{Tema.useRequired() + Otro.useRequired()}</p>;
  }
  expect(renderToStaticMarkup(<Tema.Provider value="n="><Otro.Provider value={3}><Dos /></Otro.Provider></Tema.Provider>)).toBe("<p>n=3</p>");
  expect(() => renderToStaticMarkup(<Tema.Provider value="n="><Dos /></Tema.Provider>)).toThrow("useOtro");
});
`,
  },
  solution: {
    "/required-context.tsx": `import { createContext, useContext, type ReactNode } from "react";

const MISSING = Symbol("missing");

export function createRequiredContext<T>(name: string) {
  const Ctx = createContext<T | typeof MISSING>(MISSING);

  function Provider({ value, children }: { value: T; children: ReactNode }) {
    return <Ctx value={value}>{children}</Ctx>;
  }

  function useRequired(): T {
    const value = useContext(Ctx);
    if (value === MISSING) {
      throw new Error("use" + name + " debe usarse dentro de <" + name + "Provider>");
    }
    return value;
  }

  return { Provider, useRequired };
}
`,
  },
  hints: [
    "Crea el contexto con un valor por defecto que nadie más pueda pasar, por ejemplo un Symbol.",
    "Compara con === contra ese centinela dentro del hook, no uses un if (!value).",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [reducerCarrito, accionesTipadas, contextoDividido, contextoRequerido];
