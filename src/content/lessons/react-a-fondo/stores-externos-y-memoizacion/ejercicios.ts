import type { ExerciseDef } from "@/content/types";

/** 1) Un store propio y su hook con useSyncExternalStore. */
const store: ExerciseDef = {
  id: "uses-ejercicio-store",
  title: "Un store propio y useStore",
  language: "tsx",
  concepts: ["react.usesyncexternalstore"],
  instructions:
    "El ticket #901: la campana de notificaciones no se actualizaba. Completa dos piezas. (1) /store.ts: `createStore(inicial)` devuelve `{ getState, setState, subscribe }`, sin usar `this`. `setState(siguiente)` acepta un valor o una función `(previo) => valor`; reemplaza el estado (no lo muta) y avisa a los oyentes solo si el nuevo valor es distinto según `Object.is`. `subscribe(oyente)` devuelve una función que cancela la suscripción. (2) /use-store.ts: `useStore(store, selector = (s) => s)` usa `useSyncExternalStore` (con su tercer argumento para el servidor) y devuelve `selector(store.getState())`. Debe renderizar de nuevo solo cuando cambie el valor seleccionado, cancelar la suscripción al desmontar y no volver a suscribirse en cada render. Nota: el selector debe devolver valores estables (un primitivo o una parte del estado), nunca un objeto nuevo en cada llamada.",
  starter: {
    "/store.ts": `export function createStore<T>(inicial: T) {
  let estado = inicial;
  return {
    getState: () => estado,
    // TODO: debe aceptar funciones, reemplazar y avisar a los oyentes.
    setState: (siguiente: T) => {
      estado = siguiente;
    },
    // TODO: registrar el oyente y devolver la función para cancelarlo.
    subscribe: (_oyente: () => void) => () => {},
  };
}
`,
    "/use-store.ts": `// TODO: leer el store con useSyncExternalStore.
export function useStore<T, S = T>(store: { getState: () => T }, selector: (estado: T) => S = (s) => s as unknown as S): S {
  return selector(store.getState());
}
`,
  },
  tests: {
    "/store.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render, act } from "learnreact/dom";
import { createStore } from "./store";
import { useStore } from "./use-store";

describe("createStore", () => {
  test("setState reemplaza el estado y avisa a los oyentes", () => {
    const store = createStore({ n: 0 });
    const llamadas: number[] = [];
    store.subscribe(() => llamadas.push(store.getState().n));
    store.setState({ n: 1 });
    store.setState((previo) => ({ n: previo.n + 1 }));
    expect(llamadas).toEqual([1, 2]);
  });

  test("no avisa si el valor es el mismo según Object.is", () => {
    const store = createStore({ n: 0 });
    let avisos = 0;
    store.subscribe(() => avisos++);
    store.setState(store.getState());
    store.setState((previo) => previo);
    expect(avisos).toBe(0);
    store.setState({ n: 0 }); // objeto nuevo: sí es un cambio
    expect(avisos).toBe(1);
  });

  test("no muta el estado anterior", () => {
    const store = createStore({ n: 0 });
    const antes = store.getState();
    store.setState((p) => ({ n: p.n + 1 }));
    expect(antes.n).toBe(0);
    expect(store.getState().n).toBe(1);
  });

  test("subscribe devuelve la función para cancelar", () => {
    const store = createStore(0);
    let avisos = 0;
    const cancelar = store.subscribe(() => avisos++);
    store.setState(1);
    cancelar();
    store.setState(2);
    expect(avisos).toBe(1);
  });
});

describe("useStore", () => {
  function conContador() {
    const store = createStore({ a: 0, b: 0 });
    const original = store.subscribe;
    const cuenta = { suscripciones: 0, vivas: 0 };
    store.subscribe = (oyente: () => void) => {
      cuenta.suscripciones++;
      cuenta.vivas++;
      const cancelar = original(oyente);
      return () => {
        cuenta.vivas--;
        cancelar();
      };
    };
    return { store, cuenta };
  }

  test("muestra el valor y se actualiza cuando el store cambia", async () => {
    const { store } = conContador();
    function Campana() {
      const a = useStore(store, (s) => s.a);
      return <p>{a}</p>;
    }
    const view = await render(<Campana />);
    expect(view.html()).toBe("<p>0</p>");
    await act(async () => store.setState((p) => ({ ...p, a: 5 })));
    expect(view.html()).toBe("<p>5</p>");
  });

  test("sin selector devuelve todo el estado", async () => {
    const store = createStore(3);
    function Valor() {
      return <p>{useStore(store)}</p>;
    }
    const view = await render(<Valor />);
    expect(view.html()).toBe("<p>3</p>");
  });

  test("solo renderiza de nuevo cuando cambia lo seleccionado", async () => {
    const { store } = conContador();
    let renders = 0;
    function SoloA() {
      renders++;
      return <p>{useStore(store, (s) => s.a)}</p>;
    }
    await render(<SoloA />);
    await act(async () => store.setState((p) => ({ ...p, b: 1 })));
    expect(renders).toBe(1);
    await act(async () => store.setState((p) => ({ ...p, a: 1 })));
    expect(renders).toBe(2);
  });

  test("dos componentes ven el mismo valor", async () => {
    const { store } = conContador();
    function A() {
      return <i>{useStore(store, (s) => s.a)}</i>;
    }
    function B() {
      return <b>{useStore(store, (s) => s.a * 2)}</b>;
    }
    const view = await render(<div><A /><B /></div>);
    await act(async () => store.setState((p) => ({ ...p, a: 4 })));
    expect(view.html()).toBe("<div><i>4</i><b>8</b></div>");
  });

  test("se suscribe una sola vez aunque el componente se renderice varias veces, y se desuscribe al desmontar", async () => {
    const { store, cuenta } = conContador();
    function C() {
      return <p>{useStore(store, (s) => s.a)}</p>;
    }
    const view = await render(<C />);
    await view.rerender(<C />);
    await view.rerender(<C />);
    expect(cuenta.suscripciones).toBe(1);
    expect(cuenta.vivas).toBe(1);
    await view.unmount();
    expect(cuenta.vivas).toBe(0);
  });

  test("usa useSyncExternalStore, no un useEffect que copia el valor en un estado", () => {
    const fuente = studentFiles()["/use-store.ts"];
    expect(fuente).toMatch(/useSyncExternalStore\\s*\\(/);
    expect(fuente).not.toMatch(/useEffect|useState/);
  });

  test("se puede renderizar en el servidor (necesita getServerSnapshot)", () => {
    const store = createStore({ a: 7 });
    function S() {
      return <p>{useStore(store, (s) => s.a)}</p>;
    }
    expect(renderToStaticMarkup(<S />)).toBe("<p>7</p>");
  });
});
`,
  },
  solution: {
    "/store.ts": `export type Store<T> = {
  getState: () => T;
  setState: (siguiente: T | ((previo: T) => T)) => void;
  subscribe: (oyente: () => void) => () => void;
};

export function createStore<T>(inicial: T): Store<T> {
  let estado = inicial;
  const oyentes = new Set<() => void>();
  return {
    getState: () => estado,
    setState: (siguiente) => {
      const nuevo = typeof siguiente === "function" ? (siguiente as (previo: T) => T)(estado) : siguiente;
      if (Object.is(nuevo, estado)) return;
      estado = nuevo;
      oyentes.forEach((oyente) => oyente());
    },
    subscribe: (oyente) => {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
  };
}
`,
    "/use-store.ts": `import { useSyncExternalStore } from "react";
import type { Store } from "./store";

export function useStore<T, S = T>(store: Store<T>, selector: (estado: T) => S = (s) => s as unknown as S): S {
  const getSnapshot = () => selector(store.getState());
  // store.subscribe es estable: no se vuelve a suscribir en cada render.
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}
`,
  },
  hints: [
    "setState: calcula el valor nuevo (si siguiente es una función, llámala con el estado actual), compara con Object.is y solo entonces avisa.",
    "useSyncExternalStore(store.subscribe, () => selector(store.getState()), () => selector(store.getState())).",
    "Pasa store.subscribe tal cual (no una flecha nueva): así React no se vuelve a suscribir en cada render.",
  ],
};

/** 2) memo + useCallback con conteo de renders. */
const lista: ExerciseDef = {
  id: "memo-ejercicio-lista",
  title: "La lista que se re-renderiza entera",
  language: "tsx",
  concepts: ["react.memo"],
  instructions:
    "El ticket #902: en la lista de tareas, pulsar «Notas» (un contador del padre) re-renderiza todas las filas, y marcar una tarea también. Cada `Fila` llama a `registrarRender(id)` al renderizarse (/metricas.ts, no lo toques ni lo quites). Edita /lista.tsx para que: (1) pulsar «Notas» no vuelva a renderizar ninguna fila; (2) marcar o desmarcar una tarea renderice de nuevo solo esa fila. Debe seguir funcionando igual (la marca ✓ aparece). Pista de medición: usa `memo` en `Fila` y una función estable para `alternar`; ojo, una función que lee `hechas` cambia cada vez que cambia `hechas`, así que actualiza con la forma funcional de `setState`. Los datos (`tareas`) llegan por props con la misma referencia entre renderizados.",
  starter: {
    "/metricas.ts": `export const renders = new Map<number, number>();

export function registrarRender(id: number) {
  renders.set(id, (renders.get(id) ?? 0) + 1);
}

export function reiniciar() {
  renders.clear();
}
`,
    "/lista.tsx": `import { useState } from "react";
import { registrarRender } from "./metricas";

export type Tarea = { id: number; titulo: string };

type FilaProps = { tarea: Tarea; hecha: boolean; onToggle: (id: number) => void };

function Fila({ tarea, hecha, onToggle }: FilaProps) {
  registrarRender(tarea.id);
  return (
    <li>
      <button onClick={() => onToggle(tarea.id)}>
        {tarea.titulo}
        {hecha ? " ✓" : ""}
      </button>
    </li>
  );
}

export function Lista({ tareas }: { tareas: Tarea[] }) {
  const [hechas, setHechas] = useState<number[]>([]);
  const [notas, setNotas] = useState(0);

  const alternar = (id: number) =>
    setHechas(hechas.includes(id) ? hechas.filter((x) => x !== id) : [...hechas, id]);

  return (
    <div>
      <button id="notas" onClick={() => setNotas(notas + 1)}>
        Notas: {notas}
      </button>
      <ul>
        {tareas.map((tarea) => (
          <Fila key={tarea.id} tarea={tarea} hecha={hechas.includes(tarea.id)} onToggle={alternar} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/lista.test.tsx": `import { render } from "learnreact/dom";
import { Lista, type Tarea } from "./lista";
import { renders, reiniciar } from "./metricas";

const tareas: Tarea[] = [1, 2, 3, 4, 5].map((id) => ({ id, titulo: "Tarea " + id }));
const cuentas = () => [1, 2, 3, 4, 5].map((id) => renders.get(id) ?? 0);

beforeEach(() => reiniciar());

test("cada fila se renderiza una vez al montar", async () => {
  await render(<Lista tareas={tareas} />);
  expect(cuentas()).toEqual([1, 1, 1, 1, 1]);
});

test("pulsar «Notas» no renderiza ninguna fila de nuevo", async () => {
  const view = await render(<Lista tareas={tareas} />);
  await view.click("#notas");
  await view.click("#notas");
  expect(view.query("#notas")?.textContent).toBe("Notas: 2");
  expect(cuentas()).toEqual([1, 1, 1, 1, 1]);
});

test("marcar una tarea renderiza solo esa fila", async () => {
  const view = await render(<Lista tareas={tareas} />);
  const botones = view.queryAll("li button");
  await view.click(botones[2]);
  expect(view.queryAll("li button").map((b) => b.textContent)).toEqual([
    "Tarea 1",
    "Tarea 2",
    "Tarea 3 ✓",
    "Tarea 4",
    "Tarea 5",
  ]);
  expect(cuentas()).toEqual([1, 1, 2, 1, 1]);
});

test("marcar varias y desmarcar sigue tocando solo la fila pulsada", async () => {
  const view = await render(<Lista tareas={tareas} />);
  await view.click(view.queryAll("li button")[0]);
  await view.click(view.queryAll("li button")[4]);
  await view.click(view.queryAll("li button")[0]); // desmarca la primera
  expect(view.queryAll("li button").map((b) => b.textContent)).toEqual([
    "Tarea 1",
    "Tarea 2",
    "Tarea 3",
    "Tarea 4",
    "Tarea 5 ✓",
  ]);
  expect(cuentas()).toEqual([3, 1, 1, 1, 2]);
});
`,
  },
  solution: {
    "/metricas.ts": `export const renders = new Map<number, number>();

export function registrarRender(id: number) {
  renders.set(id, (renders.get(id) ?? 0) + 1);
}

export function reiniciar() {
  renders.clear();
}
`,
    "/lista.tsx": `import { memo, useCallback, useState } from "react";
import { registrarRender } from "./metricas";

export type Tarea = { id: number; titulo: string };

type FilaProps = { tarea: Tarea; hecha: boolean; onToggle: (id: number) => void };

const Fila = memo(function Fila({ tarea, hecha, onToggle }: FilaProps) {
  registrarRender(tarea.id);
  return (
    <li>
      <button onClick={() => onToggle(tarea.id)}>
        {tarea.titulo}
        {hecha ? " ✓" : ""}
      </button>
    </li>
  );
});

export function Lista({ tareas }: { tareas: Tarea[] }) {
  const [hechas, setHechas] = useState<number[]>([]);
  const [notas, setNotas] = useState(0);

  // Forma funcional: la función no depende de \`hechas\` y su identidad es estable.
  const alternar = useCallback(
    (id: number) => setHechas((actuales) => (actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id])),
    [],
  );

  return (
    <div>
      <button id="notas" onClick={() => setNotas(notas + 1)}>
        Notas: {notas}
      </button>
      <ul>
        {tareas.map((tarea) => (
          <Fila key={tarea.id} tarea={tarea} hecha={hechas.includes(tarea.id)} onToggle={alternar} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: [
    "const Fila = memo(function Fila(props) { … }) hace que React compare las props con Object.is antes de renderizar.",
    "La función alternar es una prop: si cambia de identidad en cada render, memo no sirve. Envuélvela en useCallback.",
    "Si alternar lee hechas, necesitaría hechas en las dependencias y cambiaría con cada marca. Usa setHechas((actuales) => …) y dependencias [].",
  ],
};

/** 3) Tipos del store: genérico, sin any. */
const tipos: ExerciseDef = {
  id: "uses-ejercicio-tipos-store",
  title: "Tipar el store con un genérico",
  language: "ts",
  concepts: ["react.usesyncexternalstore"],
  instructions:
    "El store de la lección debe conservar el tipo de su estado. En /store.ts exporta `interface Store<T>` con `getState(): T`, `setState(siguiente: T | ((previo: T) => T)): void` y `subscribe(oyente: () => void): () => void`, y `createStore<T>(inicial: T): Store<T>` que lo implemente (reemplaza el estado y avisa a los oyentes). No uses `any` (ni `as any`): debe compilar en modo estricto. Los tests comprueban con el compilador que `getState().n` es un `number`, que `setState({ n: \"2\" })` es un error de tipos y que el callback de `setState` recibe el estado previo tipado.",
  starter: {
    "/store.ts": `export function createStore(inicial: any) {
  let estado = inicial;
  const oyentes = new Set<() => void>();
  return {
    getState: () => estado,
    setState(siguiente: any) {
      estado = typeof siguiente === "function" ? siguiente(estado) : siguiente;
      oyentes.forEach((o) => o());
    },
    subscribe(oyente: () => void) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
  };
}
`,
  },
  tests: {
    "/store.test.ts": `import { createStore } from "./store";

const base = \`
import { createStore, type Store } from "./store";
const s: Store<{ n: number; nombre: string }> = createStore({ n: 1, nombre: "ana" });
\`;

test("funciona en ejecución: reemplaza y avisa", () => {
  const store = createStore({ n: 1 });
  let avisos = 0;
  const baja = store.subscribe(() => avisos++);
  store.setState({ n: 2 });
  store.setState((p) => ({ n: p.n + 1 }));
  baja();
  store.setState({ n: 9 });
  expect(store.getState().n).toBe(9);
  expect(avisos).toBe(2);
});

test("el uso correcto compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": base + \`
const n: number = s.getState().n;
const nombre: string = s.getState().nombre;
s.setState({ n: 2, nombre: "beto" });
s.setState((previo) => ({ ...previo, n: previo.n + 1 }));
const baja: () => void = s.subscribe(() => {});
baja();
export { n, nombre };
\`,
  });
});

test("el tipo del estado se infiere de createStore", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/inferido.ts": \`
import { createStore } from "./store";
const s = createStore({ activo: true });
const activo: boolean = s.getState().activo;
s.setState((previo) => ({ activo: !previo.activo }));
export { activo };
\`,
  });
});

test("setState con un tipo incorrecto es un error (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/mal1.ts": base + 's.setState({ n: "2", nombre: "x" });' }, 2322);
});

test("getState devuelve el tipo real, no any (TS2322)", async () => {
  await expectTypeError({ ...studentFiles(), "/mal2.ts": base + "const x: string = s.getState().n;" }, 2322);
});

test("el estado previo del callback está tipado", async () => {
  const errores = await diagnostics({
    ...studentFiles(),
    "/mal3.ts": base + "s.setState((previo) => ({ ...previo, n: previo.nombre }));",
  });
  expect(errores.length).toBeGreaterThan(0);
});

test("subscribe devuelve una función de cancelación (TS2322 si se trata como número)", async () => {
  await expectTypeError(
    { ...studentFiles(), "/mal4.ts": base + "const baja: number = s.subscribe(() => {});" },
    2322,
  );
});

test("no usa any", () => {
  expect(studentFiles()["/store.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/store.ts": `export interface Store<T> {
  getState(): T;
  setState(siguiente: T | ((previo: T) => T)): void;
  subscribe(oyente: () => void): () => void;
}

export function createStore<T>(inicial: T): Store<T> {
  let estado = inicial;
  const oyentes = new Set<() => void>();
  return {
    getState: () => estado,
    setState(siguiente) {
      estado = typeof siguiente === "function" ? (siguiente as (previo: T) => T)(estado) : siguiente;
      oyentes.forEach((oyente) => oyente());
    },
    subscribe(oyente) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
  };
}
`,
  },
  hints: [
    "createStore<T>(inicial: T): Store<T>: el genérico T se infiere del argumento.",
    "setState recibe T | ((previo: T) => T). Para llamarlo cuando es una función, un as (previo: T) => T es suficiente: no hace falta any.",
  ],
};

/** 4) Modelo de memo/useMemo: comparación con Object.is. */
const modelo: ExerciseDef = {
  id: "memo-ejercicio-modelo",
  title: "Modelar memo y useMemo con Object.is",
  concepts: ["react.memo"],
  instructions:
    "Modelo simplificado (no es React): las tres piezas de la memoización comparan por identidad. En /memo.js exporta: (1) `propsIguales(a, b)`: true si ambos objetos tienen exactamente las mismas claves y cada valor es igual según `Object.is` (comparación superficial: NaN es igual a NaN, +0 y -0 son distintos, dos objetos con el mismo contenido no son iguales). (2) `memoizar(render)`: devuelve un objeto `{ renderizar(props), renders }`; `renderizar` ejecuta `render(props)` solo si las props no son iguales (según `propsIguales`) a las de la ÚLTIMA llamada, y en caso contrario devuelve el resultado guardado; `renders` es la cantidad de veces que se ejecutó `render`. (3) `crearUseMemo()`: devuelve una función `useMemoModelo(calcular, deps)` que recuerda solo las dependencias anteriores y el valor: recalcula si no hay anteriores, si cambia la longitud o si alguna dependencia difiere según `Object.is`; si `deps` es `undefined`, recalcula siempre. Es una simplificación: React puede además descartar la caché.",
  starter: {
    "/memo.js": `export function propsIguales(a, b) {
  return a === b;
}

export function memoizar(render) {
  return {
    renders: 0,
    renderizar(props) {
      this.renders++;
      return render(props);
    },
  };
}

export function crearUseMemo() {
  return (calcular, deps) => calcular();
}
`,
  },
  tests: {
    "/memo.test.js": `import { propsIguales, memoizar, crearUseMemo } from "./memo";

describe("propsIguales", () => {
  test("mismos valores primitivos", () => {
    expect(propsIguales({ a: 1, b: "x" }, { a: 1, b: "x" })).toBe(true);
    expect(propsIguales({ a: 1 }, { a: 2 })).toBe(false);
  });

  test("objetos con el mismo contenido NO son iguales; la misma referencia sí", () => {
    const o = { c: 1 };
    expect(propsIguales({ o }, { o })).toBe(true);
    expect(propsIguales({ o: { c: 1 } }, { o: { c: 1 } })).toBe(false);
    const f = () => {};
    expect(propsIguales({ f }, { f })).toBe(true);
    expect(propsIguales({ f: () => {} }, { f: () => {} })).toBe(false);
  });

  test("Object.is: NaN es igual a NaN, +0 y -0 son distintos", () => {
    expect(propsIguales({ n: NaN }, { n: NaN })).toBe(true);
    expect(propsIguales({ n: 0 }, { n: -0 })).toBe(false);
  });

  test("distinto número de claves o claves distintas", () => {
    expect(propsIguales({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(propsIguales({ a: 1, b: 2 }, { a: 1 })).toBe(false);
    expect(propsIguales({ a: undefined }, { b: undefined })).toBe(false);
  });

  test("el orden de las claves no importa", () => {
    expect(propsIguales({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
  });
});

describe("memoizar", () => {
  test("no vuelve a renderizar con las mismas props", () => {
    const m = memoizar((p) => "Hola " + p.nombre);
    expect(m.renderizar({ nombre: "Ana" })).toBe("Hola Ana");
    expect(m.renderizar({ nombre: "Ana" })).toBe("Hola Ana");
    expect(m.renders).toBe(1);
  });

  test("solo recuerda la última llamada: A, B, A son tres renders", () => {
    const m = memoizar((p) => p.n * 2);
    m.renderizar({ n: 1 });
    m.renderizar({ n: 2 });
    expect(m.renderizar({ n: 1 })).toBe(2);
    expect(m.renders).toBe(3);
  });

  test("una prop objeto nueva rompe la memoización; la misma referencia no", () => {
    const m = memoizar((p) => p.opciones.color);
    const opciones = { color: "rojo" };
    m.renderizar({ opciones });
    m.renderizar({ opciones });
    expect(m.renders).toBe(1);
    m.renderizar({ opciones: { color: "rojo" } });
    expect(m.renders).toBe(2);
  });

  test("devuelve el resultado guardado, no uno nuevo", () => {
    const m = memoizar(() => ({ valor: 1 }));
    const a = m.renderizar({ x: 1 });
    const b = m.renderizar({ x: 1 });
    expect(a).toBe(b);
  });
});

describe("crearUseMemo", () => {
  test("recalcula solo cuando cambian las dependencias", () => {
    const useMemoModelo = crearUseMemo();
    let calculos = 0;
    const calcular = () => ++calculos;
    expect(useMemoModelo(calcular, [1, "a"])).toBe(1);
    expect(useMemoModelo(calcular, [1, "a"])).toBe(1);
    expect(useMemoModelo(calcular, [2, "a"])).toBe(2);
    expect(calculos).toBe(2);
  });

  test("las dependencias se comparan con Object.is", () => {
    const useMemoModelo = crearUseMemo();
    let calculos = 0;
    const calcular = () => ++calculos;
    useMemoModelo(calcular, [NaN]);
    useMemoModelo(calcular, [NaN]);
    expect(calculos).toBe(1);
    useMemoModelo(calcular, [{}]);
    useMemoModelo(calcular, [{}]);
    expect(calculos).toBe(3);
  });

  test("recuerda solo las dependencias anteriores", () => {
    const useMemoModelo = crearUseMemo();
    let calculos = 0;
    const calcular = () => ++calculos;
    useMemoModelo(calcular, [1]);
    useMemoModelo(calcular, [2]);
    useMemoModelo(calcular, [1]);
    expect(calculos).toBe(3);
  });

  test("cada hook tiene su propia caché", () => {
    const a = crearUseMemo();
    const b = crearUseMemo();
    let calculos = 0;
    a(() => ++calculos, [1]);
    b(() => ++calculos, [1]);
    expect(calculos).toBe(2);
  });

  test("sin deps recalcula siempre; con deps de distinta longitud recalcula", () => {
    const useMemoModelo = crearUseMemo();
    let calculos = 0;
    const calcular = () => ++calculos;
    useMemoModelo(calcular);
    useMemoModelo(calcular);
    expect(calculos).toBe(2);
    useMemoModelo(calcular, [1]);
    useMemoModelo(calcular, [1, 2]);
    expect(calculos).toBe(4);
  });
});
`,
  },
  solution: {
    "/memo.js": `export function propsIguales(a, b) {
  const clavesA = Object.keys(a);
  const clavesB = Object.keys(b);
  if (clavesA.length !== clavesB.length) return false;
  return clavesA.every((clave) => Object.hasOwn(b, clave) && Object.is(a[clave], b[clave]));
}

export function memoizar(render) {
  let ultimas;
  let resultado;
  const memo = {
    renders: 0,
    renderizar(props) {
      if (ultimas === undefined || !propsIguales(ultimas, props)) {
        memo.renders++;
        resultado = render(props);
        ultimas = props;
      }
      return resultado;
    },
  };
  return memo;
}

export function crearUseMemo() {
  let anteriores;
  let valor;
  return (calcular, deps) => {
    const igual =
      deps !== undefined &&
      anteriores !== undefined &&
      deps.length === anteriores.length &&
      deps.every((dep, i) => Object.is(dep, anteriores[i]));
    if (!igual) {
      valor = calcular();
      anteriores = deps;
    }
    return valor;
  };
}
`,
  },
  hints: [
    "propsIguales: compara Object.keys de ambos y usa Object.is por cada clave.",
    "memoizar guarda las últimas props y el último resultado; renders sube solo cuando llama a render.",
    "crearUseMemo guarda las deps anteriores y el valor en variables de su cierre.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [store, tipos, lista, modelo];
