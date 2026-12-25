import type { ExerciseDef } from "@/content/types";

const toggleRenderProp: ExerciseDef = {
  id: "rh-toggle-render-prop",
  title: "Toggle con render prop (el ticket del panel)",
  language: "tsx",
  concepts: ["patrones.render-props-hoc"],
  instructions:
    "En el panel heredado hay varios sitios que repiten `const [on, setOn] = useState(false)` para abrir y cerrar cosas. Extrae esa lógica a un componente `Toggle` en `/toggle.tsx` que use una **render prop** con `children` como función. `Toggle` recibe `children` (una función) y `initial` (por defecto `false`), guarda su propio estado y devuelve `children({ on, toggle })`, donde `toggle` invierte `on`. Cada `<Toggle>` tiene su estado independiente. Este ejercicio usa React real.",
  starter: {
    "/toggle.tsx": `import type { ReactNode } from "react";

type ToggleState = { on: boolean; toggle: () => void };

export function Toggle({ children }: { children: (state: ToggleState) => ReactNode; initial?: boolean }) {
  // TODO: guarda el estado aquí y pásalo a children
  return children({ on: false, toggle: () => {} });
}
`,
  },
  tests: {
    "/toggle.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Toggle } from "./toggle";

test("render inicial: apagado por defecto y encendido con initial", () => {
  const ui = (initial?: boolean) => (
    <Toggle initial={initial}>{({ on }) => <b>{on ? "ON" : "OFF"}</b>}</Toggle>
  );
  expect(renderToStaticMarkup(ui())).toBe("<b>OFF</b>");
  expect(renderToStaticMarkup(ui(true))).toBe("<b>ON</b>");
});

test("toggle invierte el estado en cada clic", async () => {
  const view = await render(
    <Toggle>{({ on, toggle }) => <button onClick={toggle}>{on ? "ON" : "OFF"}</button>}</Toggle>,
  );
  expect(view.text()).toBe("OFF");
  await view.click("button");
  expect(view.text()).toBe("ON");
  await view.click("button");
  expect(view.text()).toBe("OFF");
});

test("cada Toggle tiene su propio estado", async () => {
  const row = (id: string) => (
    <Toggle>{({ on, toggle }) => <button id={id} onClick={toggle}>{id + (on ? ":ON" : ":OFF")}</button>}</Toggle>
  );
  const view = await render(<div>{row("a")}{row("b")}</div>);
  await view.click("#a");
  expect(view.text()).toBe("a:ONb:OFF");
  await view.click("#b");
  await view.click("#b");
  expect(view.text()).toBe("a:ONb:OFF");
});
`,
  },
  solution: {
    "/toggle.tsx": `import { useState, type ReactNode } from "react";

type ToggleState = { on: boolean; toggle: () => void };

export function Toggle({
  children,
  initial = false,
}: {
  children: (state: ToggleState) => ReactNode;
  initial?: boolean;
}) {
  const [on, setOn] = useState(initial);
  return children({ on, toggle: () => setOn((value) => !value) });
}
`,
  },
  hints: [
    "Un componente que devuelve `children(...)` es un componente normal: puede llamar a `useState`.",
    "Usa la forma funcional `setOn((value) => !value)` para invertir.",
  ],
};

const hocLoading: ExerciseDef = {
  id: "rh-hoc-with-loading",
  title: "withLoading: un HOC bien educado",
  language: "tsx",
  concepts: ["patrones.render-props-hoc"],
  instructions:
    "En `/with-loading.tsx` escribe el HOC `withLoading(Component)`. El componente nuevo acepta una prop `loading` (por defecto `false`): si es `true` renderiza `<p role=\"status\">Cargando…</p>`; si no, renderiza `Component` pasándole **todas las demás props** (sin `loading`). Convenciones de la doc de React sobre HOCs que debes cumplir: no modificar `Component` (compón, no mutes), propagar las props que no son de su incumbencia, y `displayName` con la forma `withLoading(NombreOriginal)` usando `displayName`, si no `name`, y si ninguno existe `Component`. Debe poder anidarse: `withLoading(withLoading(X))` tiene `displayName` `withLoading(withLoading(X))`.",
  starter: {
    "/with-loading.tsx": `import type { ComponentType } from "react";

export function withLoading<P extends object>(Component: ComponentType<P>) {
  // TODO
  return Component;
}
`,
  },
  tests: {
    "/with-loading.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { withLoading } from "./with-loading";

function Lista(props: { items: string[]; titulo?: string }) {
  return <ul data-keys={Object.keys(props).sort().join(",")}>{props.items.map((i) => <li key={i}>{i}</li>)}</ul>;
}

test("sin loading renderiza el componente con todas las props, menos loading", () => {
  const Wrapped = withLoading(Lista);
  expect(renderToStaticMarkup(<Wrapped items={["a", "b"]} titulo="t" />)).toBe(
    '<ul data-keys="items,titulo"><li>a</li><li>b</li></ul>',
  );
  expect(renderToStaticMarkup(<Wrapped loading={false} items={["a"]} />)).toBe(
    '<ul data-keys="items"><li>a</li></ul>',
  );
});

test("con loading muestra el estado de carga", () => {
  const Wrapped = withLoading(Lista);
  expect(renderToStaticMarkup(<Wrapped loading items={["a"]} />)).toBe('<p role="status">Cargando…</p>');
});

test("no muta el componente original y devuelve otro componente", () => {
  const Wrapped = withLoading(Lista);
  expect(Wrapped).not.toBe(Lista);
  expect((Lista as { displayName?: string }).displayName).toBeUndefined();
});

test("displayName: displayName > name > Component, y anidado", () => {
  const Wrapped = withLoading(Lista);
  expect(Wrapped.displayName).toBe("withLoading(Lista)");
  expect(withLoading(Wrapped).displayName).toBe("withLoading(withLoading(Lista))");
  const Con = Object.assign(() => null, { displayName: "Bonito" });
  expect(withLoading(Con).displayName).toBe("withLoading(Bonito)");
  expect(withLoading(() => null).displayName).toBe("withLoading(Component)");
});

test("llamar al HOC dos veces da componentes distintos (por eso se aplica fuera del render)", () => {
  expect(withLoading(Lista)).not.toBe(withLoading(Lista));
});
`,
  },
  solution: {
    "/with-loading.tsx": `import type { ComponentType } from "react";

export function withLoading<P extends object>(Component: ComponentType<P>) {
  function WithLoading({ loading = false, ...rest }: P & { loading?: boolean }) {
    if (loading) return <p role="status">Cargando…</p>;
    return <Component {...(rest as unknown as P)} />;
  }
  WithLoading.displayName = "withLoading(" + (Component.displayName || Component.name || "Component") + ")";
  return WithLoading;
}
`,
  },
  hints: [
    "Desestructura `{ loading = false, ...rest }` y pasa `rest` al componente envuelto.",
    "`Component.displayName || Component.name || \"Component\"`: una función anónima pasada como argumento tiene `name` vacío.",
  ],
};

const hookPuente: ExerciseDef = {
  id: "rh-hook-y-puente",
  title: "De HOC a hook, y un puente para la clase heredada",
  language: "tsx",
  concepts: ["patrones.render-props-hoc"],
  instructions:
    "El proyecto tiene un `withCounter` antiguo y una clase `Vidas` que no puedes reescribir ahora. En `/counter.tsx` exporta (1) el hook `useCounter(initial = 0, step = 1)` que devuelve `{ count, inc, dec, reset }` (`inc` suma `step`, `dec` resta `step`, `reset` vuelve a `initial`) y (2) `withCounter(Component, initial = 0)`, un HOC **puente** que llama a `useCounter(initial)` y pasa el resultado como prop `counter` al componente envuelto, además de sus demás props. Las clases no pueden usar hooks, pero el puente sí: es un componente de función que envuelve a la clase. Cada instancia del hook tiene su propio estado.",
  starter: {
    "/counter.tsx": `import type { ComponentType } from "react";

export type Counter = { count: number; inc: () => void; dec: () => void; reset: () => void };

export function useCounter(initial = 0, step = 1): Counter {
  // TODO
  return { count: initial, inc() {}, dec() {}, reset() {} };
}

export function withCounter<P extends object>(Component: ComponentType<P & { counter: Counter }>, initial = 0) {
  // TODO
  return Component;
}
`,
  },
  tests: {
    "/counter.test.tsx": `import { Component } from "react";
import { render, renderHook } from "learnreact/dom";
import { useCounter, withCounter, type Counter } from "./counter";

test("useCounter: inc, dec y reset con paso", async () => {
  const { result, act } = await renderHook(() => useCounter(5, 2));
  expect(result.current.count).toBe(5);
  await act(() => result.current.inc());
  await act(() => result.current.inc());
  expect(result.current.count).toBe(9);
  await act(() => result.current.dec());
  expect(result.current.count).toBe(7);
  await act(() => result.current.reset());
  expect(result.current.count).toBe(5);
});

test("useCounter: valores por defecto 0 y paso 1", async () => {
  const { result, act } = await renderHook(() => useCounter());
  await act(() => result.current.inc());
  expect(result.current.count).toBe(1);
});

test("cada llamada al hook tiene su propio estado", async () => {
  function Dos() {
    const a = useCounter();
    const b = useCounter();
    return <button onClick={a.inc}>{a.count + "/" + b.count}</button>;
  }
  const view = await render(<Dos />);
  await view.click("button");
  expect(view.text()).toBe("1/0");
});

class Vidas extends Component<{ counter: Counter; titulo: string }> {
  render() {
    const { counter, titulo } = this.props;
    return <button onClick={counter.inc}>{titulo + ":" + counter.count}</button>;
  }
}

test("withCounter da a una clase el estado del hook y conserva sus props", async () => {
  const Envuelta = withCounter(Vidas, 10);
  const view = await render(<Envuelta titulo="Vidas" />);
  expect(view.text()).toBe("Vidas:10");
  await view.click("button");
  expect(view.text()).toBe("Vidas:11");
});

test("dos instancias del puente no comparten estado", async () => {
  const Envuelta = withCounter(Vidas);
  const view = await render(<div><Envuelta titulo="A" /><Envuelta titulo="B" /></div>);
  await view.click("button");
  expect(view.text()).toBe("A:1B:0");
});
`,
  },
  solution: {
    "/counter.tsx": `import { useState, type ComponentType } from "react";

export type Counter = { count: number; inc: () => void; dec: () => void; reset: () => void };

export function useCounter(initial = 0, step = 1): Counter {
  const [count, setCount] = useState(initial);
  return {
    count,
    inc: () => setCount((c) => c + step),
    dec: () => setCount((c) => c - step),
    reset: () => setCount(initial),
  };
}

export function withCounter<P extends object>(Component: ComponentType<P & { counter: Counter }>, initial = 0) {
  function WithCounter(props: P) {
    const counter = useCounter(initial);
    return <Component {...props} counter={counter} />;
  }
  WithCounter.displayName = "withCounter(" + (Component.displayName || Component.name || "Component") + ")";
  return WithCounter;
}
`,
  },
  hints: [
    "El HOC es un componente de función: ahí sí puedes llamar al hook y pasar el resultado por props.",
    "`<Component {...props} counter={counter} />`",
  ],
};

const tokensYStories: ExerciseDef = {
  id: "rh-tokens-y-stories",
  title: "Tokens como variables CSS y un mini catálogo de stories",
  language: "tsx",
  concepts: ["patrones.design-system"],
  instructions:
    "Tres piezas en `/design-system.tsx`. (1) `toCssVars(tokens, prefix?)`: aplana un objeto anidado de tokens en un objeto de variables CSS: `{ color: { brand: { 500: \"#3b5bdb\" } } }` → `{ \"--color-brand-500\": \"#3b5bdb\" }`; si hay `prefix` (`\"ds\"`) se antepone: `--ds-color-brand-500`; los valores numéricos pasan a texto. (2) `ThemeProvider({ tokens, prefix, children })`: renderiza `<div className=\"ds-theme\" style={…}>` con esas variables, de modo que todo lo de dentro las hereda (las propiedades personalizadas CSS se heredan). (3) **Modelo simplificado de Storybook** (no se usa Storybook real): `storyArgs(meta, story)` devuelve los args del componente (`meta.args`) mezclados con los de la story (`story.args`), ganando la story, y `renderStory(meta, story)` devuelve el HTML estático de `meta.component` con esos args.",
  starter: {
    "/design-system.tsx": `import type { ReactNode } from "react";

export type Tokens = { [key: string]: string | number | Tokens };

export function toCssVars(tokens: Tokens, prefix?: string): Record<string, string> {
  // TODO
  return {};
}

export function ThemeProvider({ tokens, prefix, children }: { tokens: Tokens; prefix?: string; children: ReactNode }) {
  // TODO
  return <div>{children}</div>;
}

type Meta<P> = { component: (props: P) => ReactNode; args?: Partial<P> };
type Story<P> = { args?: Partial<P> };

export function storyArgs<P>(meta: Meta<P>, story: Story<P>): Partial<P> {
  // TODO
  return {};
}

export function renderStory<P>(meta: Meta<P>, story: Story<P>): string {
  // TODO
  return "";
}
`,
  },
  tests: {
    "/design-system.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { toCssVars, ThemeProvider, storyArgs, renderStory } from "./design-system";

test("toCssVars aplana los tokens anidados", () => {
  expect(toCssVars({ color: { brand: { 500: "#3b5bdb", 700: "#2f4ab8" } }, space: { 4: "1rem" }, radius: 8 })).toEqual({
    "--color-brand-500": "#3b5bdb",
    "--color-brand-700": "#2f4ab8",
    "--space-4": "1rem",
    "--radius": "8",
  });
});

test("toCssVars antepone el prefijo y no muta la entrada", () => {
  const tokens = Object.freeze({ color: Object.freeze({ fg: "#111" }) });
  expect(toCssVars(tokens, "ds")).toEqual({ "--ds-color-fg": "#111" });
  expect(toCssVars({})).toEqual({});
});

test("ThemeProvider expone las variables en un contenedor", () => {
  expect(
    renderToStaticMarkup(
      <ThemeProvider tokens={{ color: { brand: "#3b5bdb" } }}>
        <p>hola</p>
      </ThemeProvider>,
    ),
  ).toBe('<div class="ds-theme" style="--color-brand:#3b5bdb"><p>hola</p></div>');
  expect(
    renderToStaticMarkup(
      <ThemeProvider tokens={{ space: { 2: "0.5rem" } }} prefix="ds">x</ThemeProvider>,
    ),
  ).toBe('<div class="ds-theme" style="--ds-space-2:0.5rem">x</div>');
});

type BadgeProps = { label: string; tone?: "info" | "danger" };
const Badge = ({ label, tone = "info" }: BadgeProps) => <span data-tone={tone}>{label}</span>;
const meta = { component: Badge, args: { label: "Nuevo", tone: "info" as const } };

test("storyArgs: los args de la story ganan a los del componente", () => {
  expect(storyArgs(meta, {})).toEqual({ label: "Nuevo", tone: "info" });
  expect(storyArgs(meta, { args: { tone: "danger" } })).toEqual({ label: "Nuevo", tone: "danger" });
  expect(storyArgs({ component: Badge }, { args: { label: "x" } })).toEqual({ label: "x" });
});

test("storyArgs no modifica meta.args", () => {
  storyArgs(meta, { args: { label: "Otro" } });
  expect(meta.args).toEqual({ label: "Nuevo", tone: "info" });
});

test("renderStory pinta el componente con los args combinados", () => {
  expect(renderStory(meta, {})).toBe('<span data-tone="info">Nuevo</span>');
  expect(renderStory(meta, { args: { tone: "danger", label: "Error" } })).toBe('<span data-tone="danger">Error</span>');
});
`,
  },
  solution: {
    "/design-system.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";

export type Tokens = { [key: string]: string | number | Tokens };

export function toCssVars(tokens: Tokens, prefix?: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (node: Tokens, path: string[]) => {
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === "object") walk(value, [...path, key]);
      else out["--" + [...path, key].join("-")] = String(value);
    }
  };
  walk(tokens, prefix ? [prefix] : []);
  return out;
}

export function ThemeProvider({ tokens, prefix, children }: { tokens: Tokens; prefix?: string; children: ReactNode }) {
  return (
    <div className="ds-theme" style={toCssVars(tokens, prefix)}>
      {children}
    </div>
  );
}

type Meta<P> = { component: (props: P) => ReactNode; args?: Partial<P> };
type Story<P> = { args?: Partial<P> };

export function storyArgs<P>(meta: Meta<P>, story: Story<P>): Partial<P> {
  return { ...meta.args, ...story.args };
}

export function renderStory<P>(meta: Meta<P>, story: Story<P>): string {
  const Component = meta.component;
  return renderToStaticMarkup(<Component {...(storyArgs(meta, story) as P & object)} />);
}
`,
  },
  hints: [
    "Recorre `Object.entries` de forma recursiva acumulando la ruta; une la ruta con `-` y antepón `--`.",
    "Para los args, el orden del spread decide quién gana: `{ ...meta.args, ...story.args }`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [toggleRenderProp, hocLoading, hookPuente, tokensYStories];
