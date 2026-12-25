import type { ExerciseDef } from "@/content/types";

/** Store sin React que usan los ejercicios de React (mismo núcleo que el del ejercicio de tipos). */
const STORE_TS = `export type Oyente<S> = (estado: S, previo: S) => void;

export type Store<S> = {
  getState: () => S;
  getInitialState: () => S;
  setState: (parcial: Partial<S> | ((estado: S) => Partial<S>)) => void;
  subscribe: (oyente: Oyente<S>) => () => void;
};

export function createStore<S extends object>(
  inicial: (set: Store<S>["setState"], get: () => S) => S,
): Store<S> {
  let estado: S;
  const oyentes = new Set<Oyente<S>>();
  const setState: Store<S>["setState"] = (parcial) => {
    const siguiente = typeof parcial === "function" ? parcial(estado) : parcial;
    if (!Object.is(siguiente, estado)) {
      const previo = estado;
      estado = Object.assign({}, estado, siguiente);
      oyentes.forEach((oyente) => oyente(estado, previo));
    }
  };
  const getState = () => estado;
  const subscribe = (oyente: Oyente<S>) => {
    oyentes.add(oyente);
    return () => {
      oyentes.delete(oyente);
    };
  };
  const estadoInicial = (estado = inicial(setState, getState));
  return { getState, getInitialState: () => estadoInicial, setState, subscribe };
}
`;

/**
 * 1) state.cuando: Context renderiza a todos sus lectores; dividirlo.
 */
const contextoDividido: ExerciseDef = {
  id: "czu-contexto-dividido",
  title: "El botón que se renderiza sin motivo: dividir el contexto",
  language: "tsx",
  concepts: ["state.cuando"],
  instructions: `En el panel del ticket, \`BotonAnadir\` solo **llama** a \`anadir\`, pero se vuelve a renderizar cada vez que cambia la lista, porque el proveedor guarda todo en **un único contexto** cuyo valor es un objeto nuevo en cada render. Arréglalo en \`/carrito.tsx\` sin usar \`memo\`:

1. Separa el contexto en dos: uno con \`items\` y otro con la función \`anadir\`.
2. \`anadir\` debe tener **la misma identidad** en todos los renders (usa la forma funcional de \`setItems\` y \`useCallback\`).
3. Exporta los hooks \`useItems()\` y \`useAnadir()\`; \`Contador\` usa el primero y \`BotonAnadir\` el segundo. Quita \`useCarrito\`.
4. \`BotonAnadir\` sigue llamando a \`onRender?.()\` en su cuerpo (es solo para contar renders en los tests) y \`anadir("camiseta")\` añade el elemento.

Es una simplificación a propósito: en una app real mides con las DevTools de React antes de optimizar, y esta división solo merece la pena si hay muchos consumidores o renders caros.`,
  starter: {
    "/carrito.tsx": `import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Valor = { items: string[]; anadir: (nombre: string) => void };
const CarritoContext = createContext<Valor | null>(null);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const anadir = (nombre: string) => setItems((actual) => [...actual, nombre]);
  return <CarritoContext value={{ items, anadir }}>{children}</CarritoContext>;
}

export function useCarrito() {
  const valor = useContext(CarritoContext);
  if (!valor) throw new Error("Falta CarritoProvider");
  return valor;
}

export function Contador() {
  const { items } = useCarrito();
  return <p>Elementos: {items.length}</p>;
}

export function BotonAnadir({ onRender }: { onRender?: () => void }) {
  const { anadir } = useCarrito();
  onRender?.();
  return <button onClick={() => anadir("camiseta")}>Añadir</button>;
}
`,
  },
  tests: {
    "/carrito.test.tsx": `import { render } from "learnreact/dom";
import * as Carrito from "./carrito";
import { CarritoProvider, Contador, BotonAnadir } from "./carrito";

test("añadir actualiza al contador", async () => {
  const view = await render(
    <CarritoProvider>
      <Contador />
      <BotonAnadir />
    </CarritoProvider>,
  );
  expect(view.text()).toContain("Elementos: 0");
  await view.click("button");
  await view.click("button");
  expect(view.text()).toContain("Elementos: 2");
});

test("el botón no se vuelve a renderizar al cambiar la lista", async () => {
  let rendersBoton = 0;
  const view = await render(
    <CarritoProvider>
      <Contador />
      <BotonAnadir onRender={() => rendersBoton++} />
    </CarritoProvider>,
  );
  expect(rendersBoton).toBe(1);
  await view.click("button");
  await view.click("button");
  await view.click("button");
  expect(view.text()).toContain("Elementos: 3");
  expect(rendersBoton).toBe(1);
});

test("el contador sí se renderiza con cada cambio", async () => {
  let rendersContador = 0;
  function ContadorEspia() {
    const items = Carrito.useItems();
    rendersContador++;
    return <p>Total: {items.length}</p>;
  }
  const view = await render(
    <CarritoProvider>
      <ContadorEspia />
      <BotonAnadir />
    </CarritoProvider>,
  );
  await view.click("button");
  await view.click("button");
  expect(view.text()).toContain("Total: 2");
  expect(rendersContador).toBe(3);
});

test("anadir mantiene su identidad entre renders", async () => {
  const vistas = new Set();
  function Espia() {
    vistas.add(Carrito.useAnadir());
    return null;
  }
  function Boton() {
    const anadir = Carrito.useAnadir();
    return <button onClick={() => anadir("x")}>+</button>;
  }
  function Lista() {
    return <p>{Carrito.useItems().join(",")}</p>;
  }
  const view = await render(
    <CarritoProvider>
      <Espia />
      <Boton />
      <Lista />
    </CarritoProvider>,
  );
  await view.click("button");
  await view.click("button");
  expect(view.text()).toContain("x,x");
  expect(vistas.size).toBe(1);
});

test("useCarrito ya no existe", () => {
  expect("useCarrito" in Carrito).toBe(false);
});
`,
  },
  solution: {
    "/carrito.tsx": `import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

const ItemsContext = createContext<string[] | null>(null);
const AnadirContext = createContext<((nombre: string) => void) | null>(null);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const anadir = useCallback((nombre: string) => setItems((actual) => [...actual, nombre]), []);
  return (
    <ItemsContext value={items}>
      <AnadirContext value={anadir}>{children}</AnadirContext>
    </ItemsContext>
  );
}

export function useItems() {
  const valor = useContext(ItemsContext);
  if (!valor) throw new Error("Falta CarritoProvider");
  return valor;
}

export function useAnadir() {
  const valor = useContext(AnadirContext);
  if (!valor) throw new Error("Falta CarritoProvider");
  return valor;
}

export function Contador() {
  const items = useItems();
  return <p>Elementos: {items.length}</p>;
}

export function BotonAnadir({ onRender }: { onRender?: () => void }) {
  const anadir = useAnadir();
  onRender?.();
  return <button onClick={() => anadir("camiseta")}>Añadir</button>;
}
`,
  },
  hints: [
    "Dos \`createContext\`: uno para \`items\` y otro para la función.",
    "Si \`anadir\` se crea de nuevo en cada render, el contexto que la contiene cambia aunque nada más lo haga: usa \`useCallback\` con \`[]\`.",
    "Anida los dos proveedores: el orden no importa para el resultado.",
  ],
};

/**
 * 2) state.cuando: levantar el estado y derivar en lugar de duplicar.
 */
const estadoDerivado: ExerciseDef = {
  id: "czu-levantar-y-derivar",
  title: "Un solo dueño para el filtro y la lista derivada",
  language: "tsx",
  concepts: ["state.cuando"],
  instructions: `En \`/buscador.tsx\`, \`Filtro\` guarda el texto en su propio estado, de modo que \`Lista\` no se entera y sigue mostrando todo. No hace falta ninguna librería: el estado lo usan dos hermanos, y su padre común es \`Buscador\`.

1. **Levanta** el texto a \`Buscador\` (un único \`useState\`).
2. \`Filtro\` pasa a ser controlado: recibe \`texto\` y \`onChange(nuevoTexto)\` por props y renderiza \`<input>\` con ese valor.
3. \`Buscador\` **calcula** durante el render la lista visible (productos cuyo nombre contiene el texto sin distinguir mayúsculas) y se la pasa a \`Lista\`, que recibe \`productos\`. No guardes la lista filtrada ni el número de resultados en el estado ni uses \`useEffect\`: se derivan.
4. Debajo de la lista, \`Buscador\` muestra \`N resultado(s)\`: \`1 resultado\` o \`N resultados\` (también \`0 resultados\`).

\`Lista\` renderiza un \`<ul>\` con un \`<li>\` por producto.`,
  starter: {
    "/buscador.tsx": `import { useState } from "react";

export function Filtro() {
  const [texto, setTexto] = useState("");
  return <input aria-label="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} />;
}

export function Lista({ productos }: { productos: string[] }) {
  return (
    <ul>
      {productos.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

export function Buscador({ productos }: { productos: string[] }) {
  return (
    <div>
      <Filtro />
      <Lista productos={productos} />
    </div>
  );
}
`,
  },
  tests: {
    "/buscador.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Buscador, Filtro, Lista } from "./buscador";

const productos = ["Camiseta roja", "Camiseta azul", "Taza", "Gorra roja"];
const nombres = (view: { queryAll: (s: string) => { textContent: string | null }[] }) =>
  view.queryAll("li").map((li) => li.textContent);

test("Filtro es controlado por props", () => {
  const html = renderToStaticMarkup(<Filtro texto="abc" onChange={() => {}} />);
  expect(html).toContain('value="abc"');
});

test("Filtro avisa con el texto nuevo", async () => {
  const vistos: string[] = [];
  const view = await render(<Filtro texto="" onChange={(t: string) => vistos.push(t)} />);
  await view.type("input", "ta");
  expect(vistos).toEqual(["ta"]);
});

test("Lista pinta lo que recibe", () => {
  expect(renderToStaticMarkup(<Lista productos={["a", "b"]} />)).toBe("<ul><li>a</li><li>b</li></ul>");
});

test("sin texto, se ven todos y el contador los cuenta", async () => {
  const view = await render(<Buscador productos={productos} />);
  expect(nombres(view)).toEqual(productos);
  expect(view.text()).toContain("4 resultados");
});

test("escribir filtra sin distinguir mayúsculas", async () => {
  const view = await render(<Buscador productos={productos} />);
  await view.type("input", "ROJA");
  expect(nombres(view)).toEqual(["Camiseta roja", "Gorra roja"]);
  expect(view.text()).toContain("2 resultados");
  expect(view.value("input")).toBe("ROJA");
});

test("singular y cero", async () => {
  const view = await render(<Buscador productos={productos} />);
  await view.type("input", "taza");
  expect(view.text()).toContain("1 resultado");
  expect(view.text()).not.toContain("1 resultados");
  await view.type("input", "zzz");
  expect(nombres(view)).toEqual([]);
  expect(view.text()).toContain("0 resultados");
});

test("borrar el texto restaura la lista", async () => {
  const view = await render(<Buscador productos={productos} />);
  await view.type("input", "taza");
  await view.clear("input");
  expect(nombres(view)).toEqual(productos);
});

test("si cambian los productos, la lista visible se actualiza", async () => {
  const view = await render(<Buscador productos={productos} />);
  await view.type("input", "roja");
  await view.rerender(<Buscador productos={["Bufanda roja", "Taza"]} />);
  expect(nombres(view)).toEqual(["Bufanda roja"]);
});

test("el estado se levanta y se deriva: un solo useState y ningún useEffect", () => {
  const fuente = studentFiles()["/buscador.tsx"];
  expect(fuente.match(/useState\\s*(?:<[^>]*>)?\\s*\\(/g) ?? []).toHaveLength(1);
  expect(fuente).not.toMatch(/useEffect/);
});
`,
  },
  solution: {
    "/buscador.tsx": `import { useState } from "react";

export function Filtro({ texto, onChange }: { texto: string; onChange: (texto: string) => void }) {
  return <input aria-label="Buscar" value={texto} onChange={(e) => onChange(e.target.value)} />;
}

export function Lista({ productos }: { productos: string[] }) {
  return (
    <ul>
      {productos.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

export function Buscador({ productos }: { productos: string[] }) {
  const [texto, setTexto] = useState("");
  const visibles = productos.filter((p) => p.toLowerCase().includes(texto.toLowerCase()));
  return (
    <div>
      <Filtro texto={texto} onChange={setTexto} />
      <Lista productos={visibles} />
      <p>{visibles.length === 1 ? "1 resultado" : visibles.length + " resultados"}</p>
    </div>
  );
}
`,
  },
  hints: [
    "El estado vive en `Buscador`; `Filtro` solo lo muestra y avisa del cambio.",
    "`const visibles = productos.filter(...)` en el cuerpo del componente: es un valor derivado, no un estado.",
    "Para la comparación sin mayúsculas, pasa los dos textos por `toLowerCase()`.",
  ],
};

/**
 * 3) state.zustand: el núcleo de un store, con tipos.
 */
const crearStore: ExerciseDef = {
  id: "czu-crear-store",
  title: "Escribe el núcleo de un store (tipado)",
  language: "ts",
  concepts: ["state.zustand"],
  instructions: `Zustand por dentro es un objeto con \`getState\`, \`setState\` y \`subscribe\`, y un hook que lo conecta con React. Escribe en \`/store.ts\` el núcleo tipado, con la semántica del \`zustand/vanilla\` de la versión 5.1.1 (simplificación: no hay la opción \`replace\` ni middleware).

\`createStore<S>(inicial)\` recibe \`inicial(set, get)\`, que devuelve el estado inicial (datos y acciones), y devuelve \`{ getState, getInitialState, setState, subscribe }\`:

- \`setState(parcial)\` acepta un objeto parcial o una función \`(estado) => parcial\`. Hace un **merge superficial**: \`estado = Object.assign({}, estado, siguiente)\`.
- Si lo que se pasa (o devuelve la función) es **el mismo objeto** que el estado actual (\`Object.is\`), no hace nada y no avisa. Un objeto nuevo siempre genera estado nuevo y avisa, aunque los valores no cambien.
- \`subscribe(oyente)\` registra \`oyente(estadoNuevo, estadoPrevio)\` y devuelve la función que lo da de baja.
- \`getInitialState()\` devuelve siempre el estado con el que se creó el store.
- \`set\` y \`get\` también se pueden usar desde dentro de las acciones.

**Tipos:** \`setState\` debe rechazar una clave que no existe en \`S\` y un valor del tipo equivocado (error de TypeScript), y \`getState()\` debe tener el tipo \`S\`. Sin \`any\` en el archivo (ni en comentarios). Usa \`createStore<S>(...)\` con el tipo explícito, como hace la forma curried de Zustand (\`create<S>()(...)\`) para que TypeScript no tenga que inferirlo de sí mismo.`,
  starter: {
    "/store.ts": `// TODO: define los tipos y la implementación.
export type Store<S> = {
  getState: () => S;
};

export function createStore<S>(inicial: (set: (parcial: unknown) => void, get: () => S) => S): Store<S> {
  const estado = inicial(() => {}, () => estado);
  return { getState: () => estado };
}
`,
  },
  tests: {
    "/store.test.ts": `import { createStore } from "./store";

type Estado = { count: number; name: string; inc: () => void };
const nuevo = () =>
  createStore<Estado>((set) => ({
    count: 0,
    name: "Ana",
    inc: () => set((s) => ({ count: s.count + 1 })),
  }));

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts":
    'import { createStore } from "./store";\\n' +
    "type Estado = { count: number; name: string };\\n" +
    "const store = createStore<Estado>(() => ({ count: 0, name: 'Ana' }));\\n" +
    cuerpo +
    "\\nexport {};\\n",
});
const errores = async (cuerpo: string) => (await diagnostics(uso(cuerpo))).filter((d) => d.file === "/uso.ts");

describe("comportamiento", () => {
  test("estado inicial y acciones", () => {
    const s = nuevo();
    expect(s.getState().count).toBe(0);
    s.getState().inc();
    s.getState().inc();
    expect(s.getState().count).toBe(2);
    expect(s.getState().name).toBe("Ana");
  });
  test("setState mezcla en el primer nivel", () => {
    const s = createStore<{ user: { name: string; age: number }; tema: string }>(() => ({
      user: { name: "Ana", age: 30 },
      tema: "claro",
    }));
    s.setState({ user: { name: "Ana", age: 31 } });
    expect(s.getState()).toEqual({ user: { name: "Ana", age: 31 }, tema: "claro" });
  });
  test("setState con función recibe el estado actual", () => {
    const s = nuevo();
    s.setState((e) => ({ count: e.count + 10 }));
    expect(s.getState().count).toBe(10);
  });
  test("subscribe recibe estado nuevo y previo y se da de baja", () => {
    const s = nuevo();
    const vistos: string[] = [];
    const baja = s.subscribe((n, p) => vistos.push(p.count + ">" + n.count));
    s.setState({ count: 1 });
    s.setState({ count: 5 });
    baja();
    s.setState({ count: 9 });
    expect(vistos).toEqual(["0>1", "1>5"]);
    expect(s.getState().count).toBe(9);
  });
  test("mismo objeto: no avisa; objeto nuevo con los mismos valores: sí", () => {
    const s = nuevo();
    let avisos = 0;
    s.subscribe(() => avisos++);
    s.setState(s.getState());
    s.setState((e) => e);
    expect(avisos).toBe(0);
    s.setState({ count: 0 });
    expect(avisos).toBe(1);
  });
  test("cada estado nuevo es un objeto nuevo y el anterior no se muta", () => {
    const s = nuevo();
    const antes = s.getState();
    s.setState({ count: 3 });
    expect(s.getState()).not.toBe(antes);
    expect(antes.count).toBe(0);
  });
  test("getInitialState no cambia", () => {
    const s = nuevo();
    const inicial = s.getInitialState();
    s.setState({ count: 7 });
    expect(s.getInitialState()).toBe(inicial);
    expect(s.getInitialState().count).toBe(0);
  });
  test("get dentro de las acciones ve el estado actual", () => {
    const s = createStore<{ n: number; doble: () => number; sube: () => void }>((set, get) => ({
      n: 1,
      doble: () => get().n * 2,
      sube: () => set({ n: 4 }),
    }));
    s.getState().sube();
    expect(s.getState().doble()).toBe(8);
  });
});

describe("tipos", () => {
  test("el archivo compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });
  test("uso correcto compila y getState tiene el tipo del estado", async () => {
    const d = await errores(
      "const n: number = store.getState().count;\\nconst t: string = store.getState().name;\\nstore.setState({ count: 1 });\\nstore.setState((e) => ({ name: e.name + '!' }));\\nstore.subscribe((nuevo, previo) => nuevo.count - previo.count);\\nconst baja: () => void = store.subscribe(() => {});\\nbaja();",
    );
    expect(d).toEqual([]);
  });
  test("valor del tipo equivocado", async () => {
    const d = await errores("store.setState({ count: 'uno' });");
    expect(d.length).toBeGreaterThan(0);
  });
  test("clave que no existe en el estado", async () => {
    const d = await errores("store.setState({ nombre: 'Luis' });");
    expect(d.length).toBeGreaterThan(0);
  });
  test("la función de setState también se comprueba", async () => {
    const d = await errores("store.setState((e) => ({ count: e.name }));");
    expect(d.length).toBeGreaterThan(0);
  });
  test("leer una clave que no existe", async () => {
    const d = await errores("store.getState().edad;");
    expect(d.map((x) => x.code)).toContain(2339);
  });
  test("sin any en el archivo", () => {
    expect(studentFiles()["/store.ts"]).not.toMatch(/\\bany\\b/);
  });
});
`,
  },
  solution: {
    "/store.ts": `export type Oyente<S> = (estado: S, previo: S) => void;

export type Store<S> = {
  getState: () => S;
  getInitialState: () => S;
  setState: (parcial: Partial<S> | ((estado: S) => Partial<S>)) => void;
  subscribe: (oyente: Oyente<S>) => () => void;
};

export function createStore<S extends object>(
  inicial: (set: Store<S>["setState"], get: () => S) => S,
): Store<S> {
  let estado: S;
  const oyentes = new Set<Oyente<S>>();
  const setState: Store<S>["setState"] = (parcial) => {
    const siguiente = typeof parcial === "function" ? parcial(estado) : parcial;
    if (!Object.is(siguiente, estado)) {
      const previo = estado;
      estado = Object.assign({}, estado, siguiente);
      oyentes.forEach((oyente) => oyente(estado, previo));
    }
  };
  const getState = () => estado;
  const subscribe = (oyente: Oyente<S>) => {
    oyentes.add(oyente);
    return () => {
      oyentes.delete(oyente);
    };
  };
  const estadoInicial = (estado = inicial(setState, getState));
  return { getState, getInitialState: () => estadoInicial, setState, subscribe };
}
`,
  },
  hints: [
    "`Partial<S> | ((estado: S) => Partial<S>)` describe lo que acepta `setState`.",
    "`typeof parcial === \"function\"` distingue las dos formas (el estado es un objeto, nunca una función, porque `S extends object` y las funciones del estado son propiedades).",
    "Guarda el estado inicial en una constante antes de que `estado` cambie.",
  ],
};

/**
 * 4) state.zustand: conectar el store con React (useSyncExternalStore + selector).
 */
const hookDeStore: ExerciseDef = {
  id: "czu-hook-de-store",
  title: "El hook de un store: selectores con useSyncExternalStore",
  language: "tsx",
  concepts: ["state.zustand"],
  instructions: `El store de \`/store.ts\` (ya escrito, no lo cambies) vive fuera de React. En \`/use-store.ts\` escribe lo que hace Zustand en su \`react.mjs\`:

1. \`useStore(store, selector = identidad)\`: con \`useSyncExternalStore\` devuelve \`selector(store.getState())\` y se suscribe con \`store.subscribe\`. Pasa también el tercer argumento (la foto del servidor, \`selector(store.getInitialState())\`) para que el componente se pueda renderizar en el servidor.
2. \`create(inicial)\`: crea el store con \`createStore\` y devuelve un **hook** \`useBound(selector?)\` que llama a \`useStore\`; además le copia al hook \`getState\`, \`setState\`, \`getInitialState\` y \`subscribe\` (\`Object.assign\`), como hace Zustand.

Lo importante: un componente que selecciona \`count\` no debe volver a renderizarse cuando cambia \`name\`, y debe darse de baja al desmontarse. (Simplificación: sin \`useShallow\` ni middleware.)`,
  starter: {
    "/store.ts": STORE_TS,
    "/use-store.ts": `import { createStore, type Store } from "./store";

export function useStore<S, U = S>(store: Store<S>, selector: (estado: S) => U = (s) => s as unknown as U): U {
  // TODO: conecta el store con React
  return selector(store.getState());
}

export function create<S extends object>(inicial: Parameters<typeof createStore<S>>[0]) {
  const store = createStore<S>(inicial);
  // TODO: devuelve un hook con la API del store
  return store;
}
`,
  },
  tests: {
    "/use-store.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render, act } from "learnreact/dom";
import { createStore } from "./store";
import { create, useStore } from "./use-store";

type Estado = { count: number; name: string; inc: () => void };
const inicial = (set: (p: (s: Estado) => Partial<Estado>) => void) => ({
  count: 0,
  name: "Ana",
  inc: () => set((s) => ({ count: s.count + 1 })),
});

test("el componente se actualiza cuando cambia lo que selecciona", async () => {
  const store = createStore<Estado>(inicial as never);
  function Contador() {
    const count = useStore(store, (s) => s.count);
    return <button onClick={() => store.getState().inc()}>{count}</button>;
  }
  const view = await render(<Contador />);
  expect(view.text()).toBe("0");
  await view.click("button");
  await view.click("button");
  expect(view.text()).toBe("2");
});

test("un componente no se renderiza si cambia otra parte del estado", async () => {
  const useBound = create<Estado>(inicial as never);
  let rendersCount = 0;
  let rendersName = 0;
  function Count() {
    const c = useBound((s) => s.count);
    rendersCount++;
    return <i>c{c}</i>;
  }
  function Name() {
    const n = useBound((s) => s.name);
    rendersName++;
    return <i>n{n}</i>;
  }
  const view = await render(
    <div>
      <Count />
      <Name />
    </div>,
  );
  expect([rendersCount, rendersName]).toEqual([1, 1]);
  await act(async () => useBound.getState().inc());
  expect(view.text()).toBe("c1nAna");
  expect([rendersCount, rendersName]).toEqual([2, 1]);
  await act(async () => useBound.setState({ name: "Luis" }));
  expect(view.text()).toBe("c1nLuis");
  expect([rendersCount, rendersName]).toEqual([2, 2]);
});

test("set con el mismo valor seleccionado no renderiza", async () => {
  const useBound = create<Estado>(inicial as never);
  let renders = 0;
  function Name() {
    const n = useBound((s) => s.name);
    renders++;
    return <i>{n}</i>;
  }
  await render(<Name />);
  await act(async () => useBound.setState({ name: "Ana" }));
  expect(renders).toBe(1);
});

test("sin selector devuelve todo el estado", async () => {
  const useBound = create<Estado>(inicial as never);
  function Todo() {
    const s = useBound();
    return <i>{s.name + s.count}</i>;
  }
  const view = await render(<Todo />);
  expect(view.text()).toBe("Ana0");
});

test("la API del store cuelga del hook", () => {
  const useBound = create<Estado>(inicial as never);
  expect(typeof useBound.getState).toBe("function");
  expect(typeof useBound.setState).toBe("function");
  expect(typeof useBound.subscribe).toBe("function");
  expect(useBound.getInitialState().count).toBe(0);
});

test("se da de baja al desmontar", async () => {
  const store = createStore<Estado>(inicial as never);
  let altas = 0;
  let bajas = 0;
  const original = store.subscribe;
  store.subscribe = (oyente) => {
    altas++;
    const baja = original(oyente);
    return () => {
      bajas++;
      baja();
    };
  };
  function C() {
    return <i>{useStore(store, (s) => s.count)}</i>;
  }
  const view = await render(<C />);
  expect(altas).toBeGreaterThan(0);
  await view.unmount();
  expect(bajas).toBe(altas);
});

test("conecta con React mediante useSyncExternalStore", () => {
  expect(studentFiles()["/use-store.ts"]).toMatch(/useSyncExternalStore/);
});

test("se puede renderizar en el servidor (getServerSnapshot)", () => {
  const useBound = create<Estado>(inicial as never);
  function C() {
    return <i>{useBound((s) => s.name)}</i>;
  }
  expect(renderToStaticMarkup(<C />)).toBe("<i>Ana</i>");
});
`,
  },
  solution: {
    "/store.ts": STORE_TS,
    "/use-store.ts": `import { useSyncExternalStore } from "react";
import { createStore, type Store } from "./store";

export function useStore<S, U = S>(store: Store<S>, selector: (estado: S) => U = (s) => s as unknown as U): U {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getInitialState()),
  );
}

export function create<S extends object>(inicial: Parameters<typeof createStore<S>>[0]) {
  const store = createStore<S>(inicial);
  const useBound = <U = S>(selector?: (estado: S) => U) => useStore(store, selector);
  return Object.assign(useBound, store);
}
`,
  },
  hints: [
    "`useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)`: el segundo argumento aplica el selector al estado actual.",
    "El selector por defecto es la identidad: devuelve el estado entero.",
    "`Object.assign(hook, store)` copia las cuatro funciones del store al hook.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [contextoDividido, estadoDerivado, crearStore, hookDeStore];
