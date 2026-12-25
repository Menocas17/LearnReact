import type { ExerciseDef } from "@/content/types";

const useFormField: ExerciseDef = {
  id: "ch-use-form-field",
  title: "Extrae useFormField",
  language: "tsx",
  concepts: ["react.custom-hooks"],
  instructions:
    "Tres formularios de la tienda repiten el mismo trío de estado (valor, manejador y \"reiniciar\"). Implementa el custom hook `useFormField(initial = \"\")` en `/use-form-field.ts`. Devuelve `{ value, onChange, reset, dirty }`: `value` es el texto actual; `onChange(e)` recibe el evento de un `input` y guarda `e.target.value`; `reset()` vuelve al valor inicial; `dirty` es `true` cuando el valor actual es distinto del inicial. Cada componente que lo llama debe tener su propio estado (los tests llaman al hook dos veces dentro del mismo componente y comprueban que no se mezclan).",
  starter: {
    "/use-form-field.ts": `export function useFormField(initial = "") {
  return {
    value: initial,
    onChange: (_e: { target: { value: string } }) => {},
    reset: () => {},
    dirty: false,
  };
}
`,
  },
  tests: {
    "/use-form-field.test.ts": `import { renderHook } from "learnreact/dom";
import { useFormField } from "./use-form-field";

const evento = (value: string) => ({ target: { value } });

test("empieza con el valor inicial y sin cambios", async () => {
  const { result } = await renderHook(() => useFormField("Ana"));
  expect(result.current.value).toBe("Ana");
  expect(result.current.dirty).toBe(false);
});

test("onChange actualiza el valor y marca dirty", async () => {
  const { result, act } = await renderHook(() => useFormField("Ana"));
  await act(() => result.current.onChange(evento("Ana María")));
  expect(result.current.value).toBe("Ana María");
  expect(result.current.dirty).toBe(true);
});

test("volver al valor inicial deja de estar dirty", async () => {
  const { result, act } = await renderHook(() => useFormField("Ana"));
  await act(() => result.current.onChange(evento("Luis")));
  await act(() => result.current.onChange(evento("Ana")));
  expect(result.current.dirty).toBe(false);
});

test("reset vuelve al valor inicial", async () => {
  const { result, act } = await renderHook(() => useFormField("Ana"));
  await act(() => result.current.onChange(evento("Luis")));
  await act(() => result.current.reset());
  expect(result.current.value).toBe("Ana");
  expect(result.current.dirty).toBe(false);
});

test("el valor inicial por defecto es la cadena vacía", async () => {
  const { result } = await renderHook(() => useFormField());
  expect(result.current.value).toBe("");
});

test("cada llamada al hook tiene su propio estado", async () => {
  const { result, act } = await renderHook(() => ({
    a: useFormField("uno"),
    b: useFormField("dos"),
  }));
  await act(() => result.current.a.onChange(evento("cambiado")));
  expect(result.current.a.value).toBe("cambiado");
  expect(result.current.b.value).toBe("dos");
  expect(result.current.b.dirty).toBe(false);
});
`,
  },
  solution: {
    "/use-form-field.ts": `import { useState } from "react";

export function useFormField(initial = "") {
  const [value, setValue] = useState(initial);
  return {
    value,
    onChange: (e: { target: { value: string } }) => setValue(e.target.value),
    reset: () => setValue(initial),
    dirty: value !== initial,
  };
}
`,
  },
  hints: [
    "Un custom hook es una función que empieza por `use` y llama a otros hooks: aquí, un `useState`.",
    "`dirty` no necesita su propio estado: se calcula comparando `value` con `initial` en cada render.",
  ],
};

const useEventListener: ExerciseDef = {
  id: "ch-use-event-listener",
  title: "useEventListener con limpieza",
  language: "tsx",
  concepts: ["react.custom-hooks"],
  instructions:
    "Dos componentes del panel añaden un listener a `window` y uno de ellos se olvida de quitarlo. Escribe el custom hook `useEventListener(target, type, handler)` en `/use-event-listener.ts` (`target` es cualquier objeto con `addEventListener` y `removeEventListener`). Requisitos: añade el listener al montar; lo quita al desmontar; si cambia `type` o `target`, quita el anterior y añade el nuevo; y **no se vuelve a suscribir** cuando solo cambia la identidad de `handler` (un manejador en línea es nuevo en cada render), pero el evento siempre debe llamar a la **última** versión de `handler`.",
  starter: {
    "/use-event-listener.ts": `export interface Target {
  addEventListener(type: string, listener: (event: unknown) => void): void;
  removeEventListener(type: string, listener: (event: unknown) => void): void;
}

export function useEventListener(
  target: Target,
  type: string,
  handler: (event: unknown) => void,
) {
  // TODO
}
`,
  },
  tests: {
    "/use-event-listener.test.tsx": `import { render } from "learnreact/dom";
import { useEventListener, type Target } from "./use-event-listener";

function fakeTarget() {
  const listeners = new Map<string, Set<(e: unknown) => void>>();
  const stats = { adds: 0, removes: 0 };
  const target: Target & { emit(type: string, event?: unknown): void; count(type: string): number } = {
    addEventListener(type, l) {
      stats.adds++;
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(l);
    },
    removeEventListener(type, l) {
      stats.removes++;
      listeners.get(type)?.delete(l);
    },
    emit(type, event) {
      for (const l of [...(listeners.get(type) ?? [])]) l(event);
    },
    count: (type) => listeners.get(type)?.size ?? 0,
  };
  return { target, stats };
}

function Oyente({ target, type, handler }: { target: Target; type: string; handler: (e: unknown) => void }) {
  useEventListener(target, type, handler);
  return null;
}

test("añade el listener al montar y llama al manejador", async () => {
  const { target } = fakeTarget();
  const calls: unknown[] = [];
  await render(<Oyente target={target} type="resize" handler={(e) => calls.push(e)} />);
  expect(target.count("resize")).toBe(1);
  target.emit("resize", 42);
  expect(calls).toEqual([42]);
});

test("lo quita al desmontar", async () => {
  const { target } = fakeTarget();
  const view = await render(<Oyente target={target} type="resize" handler={() => {}} />);
  await view.unmount();
  expect(target.count("resize")).toBe(0);
});

test("si cambia el tipo, quita el anterior y añade el nuevo", async () => {
  const { target } = fakeTarget();
  const handler = () => {};
  const view = await render(<Oyente target={target} type="resize" handler={handler} />);
  await view.rerender(<Oyente target={target} type="scroll" handler={handler} />);
  expect(target.count("resize")).toBe(0);
  expect(target.count("scroll")).toBe(1);
});

test("si cambia el target, se suscribe al nuevo y limpia el viejo", async () => {
  const a = fakeTarget().target;
  const b = fakeTarget().target;
  const handler = () => {};
  const view = await render(<Oyente target={a} type="x" handler={handler} />);
  await view.rerender(<Oyente target={b} type="x" handler={handler} />);
  expect(a.count("x")).toBe(0);
  expect(b.count("x")).toBe(1);
});

test("un manejador nuevo en cada render no provoca resuscripciones, pero se usa el último", async () => {
  const { target, stats } = fakeTarget();
  const calls: string[] = [];
  const view = await render(<Oyente target={target} type="k" handler={() => calls.push("v1")} />);
  await view.rerender(<Oyente target={target} type="k" handler={() => calls.push("v2")} />);
  await view.rerender(<Oyente target={target} type="k" handler={() => calls.push("v3")} />);
  expect(stats.adds).toBe(1);
  expect(stats.removes).toBe(0);
  target.emit("k");
  expect(calls).toEqual(["v3"]);
});
`,
  },
  solution: {
    "/use-event-listener.ts": `import { useEffect, useRef } from "react";

export interface Target {
  addEventListener(type: string, listener: (event: unknown) => void): void;
  removeEventListener(type: string, listener: (event: unknown) => void): void;
}

export function useEventListener(
  target: Target,
  type: string,
  handler: (event: unknown) => void,
) {
  const latest = useRef(handler);

  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const listener = (event: unknown) => latest.current(event);
    target.addEventListener(type, listener);
    return () => target.removeEventListener(type, listener);
  }, [target, type]);
}
`,
  },
  hints: [
    "Un efecto con la suscripción y su función de limpieza; las dependencias son lo que, al cambiar, obliga a suscribirse de nuevo.",
    "Guarda el último manejador en un ref y actualízalo en un efecto aparte (no durante el render).",
  ],
};

const miniHooks: ExerciseDef = {
  id: "ch-mini-hooks",
  title: "Un mini React de hooks",
  language: "ts",
  concepts: ["react.reglas-hooks"],
  instructions:
    "Modelo simplificado (no es el código de React) de por qué importa el orden de los hooks. En `/mini-hooks.ts` implementa `createComponent(fn)` y `useState(initial)`. `createComponent` devuelve `{ render(props) }`: cada instancia tiene su propia lista de celdas y un puntero que se pone a 0 al empezar cada `render` (que devuelve lo que devuelve `fn`). `useState` toma la celda que señala el puntero y lo avanza: en el primer uso de una celda la crea con `initial` (si `initial` es una función, la llama una sola vez) y en los siguientes renders ignora `initial`. Devuelve `[valor, setValue]`; `setValue` acepta un valor o una función `(prev) => next`, es la **misma función** en todos los renders y no vuelve a renderizar nada (se llama a `render` de nuevo a mano). Reglas que debe vigilar: llamar a `useState` fuera de un `render` lanza `Error` con el texto \"Invalid hook call\"; si un render ejecuta **más** hooks que el primero, lanza al ejecutar el hook sobrante un `Error` que contenga \"más hooks\"; si ejecuta **menos**, lanza al terminar el render un `Error` que contenga \"menos hooks\". El primer render fija cuántos hooks tiene el componente.",
  starter: {
    "/mini-hooks.ts": `export function createComponent<P, R>(fn: (props: P) => R) {
  return {
    render(props: P): R {
      return fn(props);
    },
  };
}

export function useState<T>(initial: T | (() => T)): [T, (v: T | ((prev: T) => T)) => void] {
  throw new Error("Sin implementar");
}
`,
  },
  tests: {
    "/mini-hooks.test.ts": `import { createComponent, useState } from "./mini-hooks";

test("el estado persiste entre renders y el valor inicial se ignora después", () => {
  const Contador = createComponent((props: { inicial: number }) => {
    const [n, setN] = useState(props.inicial);
    return { n, setN };
  });
  const a = Contador.render({ inicial: 5 });
  expect(a.n).toBe(5);
  a.setN(6);
  expect(Contador.render({ inicial: 99 }).n).toBe(6);
});

test("setValue acepta una función y es estable entre renders", () => {
  const C = createComponent(() => {
    const [n, setN] = useState(1);
    return { n, setN };
  });
  const r1 = C.render(undefined);
  r1.setN((p) => p + 10);
  const r2 = C.render(undefined);
  expect(r2.n).toBe(11);
  expect(r2.setN).toBe(r1.setN);
});

test("un inicializador perezoso se llama una sola vez", () => {
  let llamadas = 0;
  const C = createComponent(() => {
    const [n] = useState(() => {
      llamadas++;
      return 7;
    });
    return n;
  });
  expect(C.render(undefined)).toBe(7);
  expect(C.render(undefined)).toBe(7);
  expect(llamadas).toBe(1);
});

test("cada instancia tiene sus propias celdas", () => {
  const make = () =>
    createComponent(() => {
      const [n, setN] = useState(0);
      return { n, setN };
    });
  const a = make();
  const b = make();
  a.render(undefined).setN(3);
  expect(a.render(undefined).n).toBe(3);
  expect(b.render(undefined).n).toBe(0);
});

test("varios hooks se emparejan por orden de llamada", () => {
  const C = createComponent(() => {
    const [nombre, setNombre] = useState("Ana");
    const [edad] = useState(30);
    return { nombre, edad, setNombre };
  });
  C.render(undefined).setNombre("Luis");
  const r = C.render(undefined);
  expect(r.nombre).toBe("Luis");
  expect(r.edad).toBe(30);
});

test("más hooks que en el render anterior: error al ejecutar el sobrante", () => {
  const C = createComponent((p: { extra: boolean }) => {
    const [a] = useState("a");
    if (p.extra) useState("b");
    return a;
  });
  C.render({ extra: false });
  expect(() => C.render({ extra: true })).toThrow(/más hooks/);
});

test("menos hooks que en el render anterior: error al terminar el render", () => {
  const C = createComponent((p: { cargando: boolean }) => {
    const [a] = useState("a");
    if (p.cargando) return a;
    const [b] = useState("b");
    return a + b;
  });
  C.render({ cargando: false });
  expect(() => C.render({ cargando: true })).toThrow(/menos hooks/);
});

test("mismo número de hooks en distinto orden: no hay error y los valores se cruzan", () => {
  const C = createComponent((p: { invertido: boolean }) => {
    let nombre;
    let apellido;
    if (p.invertido) {
      apellido = useState("Pérez");
      nombre = useState("Ana");
    } else {
      nombre = useState("Ana");
      apellido = useState("Pérez");
    }
    return nombre[0] + " " + apellido[0];
  });
  expect(C.render({ invertido: false })).toBe("Ana Pérez");
  expect(C.render({ invertido: true })).toBe("Pérez Ana");
});

test("fuera de un render, useState es una llamada inválida", () => {
  expect(() => useState(0)).toThrow(/Invalid hook call/);
});

test("tras un error durante el render no se queda 'dentro' de un componente", () => {
  const C = createComponent(() => {
    useState(1);
    throw new Error("boom");
  });
  expect(() => C.render(undefined)).toThrow("boom");
  expect(() => useState(0)).toThrow(/Invalid hook call/);
});
`,
  },
  solution: {
    "/mini-hooks.ts": `type Cell = { value: unknown; set: (v: unknown) => void };
type Instance = { cells: Cell[]; cursor: number; count: number | null };

let current: Instance | null = null;

export function createComponent<P, R>(fn: (props: P) => R) {
  const instance: Instance = { cells: [], cursor: 0, count: null };
  return {
    render(props: P): R {
      const previous = current;
      current = instance;
      instance.cursor = 0;
      try {
        const result = fn(props);
        if (instance.count === null) instance.count = instance.cursor;
        else if (instance.cursor < instance.count) {
          throw new Error("Se ejecutaron menos hooks que en el render anterior");
        }
        return result;
      } finally {
        current = previous;
      }
    },
  };
}

export function useState<T>(initial: T | (() => T)): [T, (v: T | ((prev: T) => T)) => void] {
  const instance = current;
  if (!instance) throw new Error("Invalid hook call: los hooks solo se llaman durante un render");
  const i = instance.cursor++;
  if (instance.count !== null && i >= instance.count) {
    throw new Error("Se ejecutaron más hooks que en el render anterior");
  }
  if (!instance.cells[i]) {
    const cell: Cell = {
      value: typeof initial === "function" ? (initial as () => T)() : initial,
      set: (v) => {
        cell.value = typeof v === "function" ? (v as (p: unknown) => unknown)(cell.value) : v;
      },
    };
    instance.cells[i] = cell;
  }
  const cell = instance.cells[i];
  return [cell.value as T, cell.set as (v: T | ((prev: T) => T)) => void];
}
`,
  },
  hints: [
    "Guarda el estado en una lista de celdas por instancia y un puntero que vuelve a 0 en cada render.",
    "El primer render fija cuántos hooks hay; compara el puntero con ese número en cada hook y al terminar.",
  ],
};

const arreglaOrden: ExerciseDef = {
  id: "ch-arregla-orden-hooks",
  title: "El error \"Rendered more hooks…\" (ticket #1342)",
  language: "tsx",
  concepts: ["react.reglas-hooks"],
  instructions:
    "Al cargar el perfil, `ProfileCard` revienta con \"Rendered more hooks than during the previous render\". Arregla `/profile-card.tsx` para que respete las reglas de los hooks: todos los hooks antes de cualquier `return` condicional. No cambies lo que se ve (\"Cargando…\" sin usuario; con usuario, el nombre y los dos botones) ni conviertas la tarjeta en dos componentes: `expanded` y `tab` deben conservarse aunque `user` vuelva a ser `null` y luego llegue otra vez.",
  starter: {
    "/profile-card.tsx": `import { useState } from "react";

export type User = { name: string };

export function ProfileCard({ user }: { user: User | null }) {
  const [expanded, setExpanded] = useState(false);

  if (!user) return <p>Cargando…</p>;

  const [tab, setTab] = useState<"info" | "pedidos">("info");

  return (
    <section>
      <h2>{user.name}</h2>
      <button id="expand" onClick={() => setExpanded(!expanded)}>
        {expanded ? "Menos" : "Más"}
      </button>
      <button id="tab" onClick={() => setTab(tab === "info" ? "pedidos" : "info")}>
        {tab}
      </button>
    </section>
  );
}
`,
  },
  tests: {
    "/profile-card.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { ProfileCard } from "./profile-card";

test("sin usuario muestra Cargando…", () => {
  expect(renderToStaticMarkup(<ProfileCard user={null} />)).toBe("<p>Cargando…</p>");
});

test("con usuario muestra el nombre y los botones", () => {
  const html = renderToStaticMarkup(<ProfileCard user={{ name: "Ana" }} />);
  expect(html).toContain("<h2>Ana</h2>");
  expect(html).toContain("Más");
  expect(html).toContain("info");
});

test("pasar de null a un usuario no rompe", async () => {
  const view = await render(<ProfileCard user={null} />);
  expect(view.text()).toBe("Cargando…");
  await view.rerender(<ProfileCard user={{ name: "Ana" }} />);
  expect(view.query("h2")!.textContent).toBe("Ana");
});

test("el estado se conserva al volver a null y llegar otra vez el usuario", async () => {
  const view = await render(<ProfileCard user={{ name: "Ana" }} />);
  await view.click("#expand");
  await view.click("#tab");
  expect(view.query("#expand")!.textContent).toBe("Menos");
  expect(view.query("#tab")!.textContent).toBe("pedidos");
  await view.rerender(<ProfileCard user={null} />);
  expect(view.text()).toBe("Cargando…");
  await view.rerender(<ProfileCard user={{ name: "Luis" }} />);
  expect(view.query("h2")!.textContent).toBe("Luis");
  expect(view.query("#expand")!.textContent).toBe("Menos");
  expect(view.query("#tab")!.textContent).toBe("pedidos");
});
`,
  },
  solution: {
    "/profile-card.tsx": `import { useState } from "react";

export type User = { name: string };

export function ProfileCard({ user }: { user: User | null }) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<"info" | "pedidos">("info");

  if (!user) return <p>Cargando…</p>;

  return (
    <section>
      <h2>{user.name}</h2>
      <button id="expand" onClick={() => setExpanded(!expanded)}>
        {expanded ? "Menos" : "Más"}
      </button>
      <button id="tab" onClick={() => setTab(tab === "info" ? "pedidos" : "info")}>
        {tab}
      </button>
    </section>
  );
}
`,
  },
  hints: [
    "React empareja cada hook con su celda por el orden de las llamadas; un `return` temprano hace que a veces se ejecuten menos.",
    "Sube el segundo `useState` por encima del `if`: un estado que no se usa cuando no hay usuario no cuesta nada.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [useFormField, useEventListener, miniHooks, arreglaOrden];
