import type { ExerciseDef } from "@/content/types";

const tabsCompound: ExerciseDef = {
  id: "rtp-tabs-compound",
  title: "Tabs como compound component",
  language: "tsx",
  concepts: ["patrones.compound"],
  instructions:
    "El ticket #1342 pide pestañas con un icono en una, un contador en otra y la tercera envuelta en un componente propio. La API de array (`tabs={[{ label, content }]}`) no da para tanto: pasa a **compound components**. En `/tabs.tsx` implementa `Tabs`, `TabList`, `Tab` y `TabPanel`, que cooperan por **contexto** (nada de `Children.map` ni `cloneElement`):\n\n- `Tabs` recibe `defaultValue` (valor de la pestaña inicial) y `onValueChange?` (se llama con el valor al elegir otra pestaña). Guarda el valor seleccionado y un id base creado con `useId`.\n- `TabList` renderiza `div role=\"tablist\"`.\n- `Tab` (`value`) renderiza `button type=\"button\" role=\"tab\"` con `id`, `aria-selected` (`true`/`false`), `aria-controls` (el id de su panel) y `tabIndex` 0 si está seleccionada y -1 si no. Al hacer clic selecciona su valor.\n- `TabPanel` (`value`) renderiza `div role=\"tabpanel\"` con `id`, `aria-labelledby` (el id de su pestaña) y el atributo `hidden` si no está seleccionado (sus hijos se montan siempre).\n- Los ids deben salir del id base y del `value`, de modo que dos `Tabs` en la misma página no repitan ids.\n- `Tab` o `TabPanel` fuera de `Tabs` lanzan un `Error` cuyo mensaje contiene `<Tabs>`.\n\nTeclado (flechas, Home y End) queda fuera de este ejercicio: lo resuelve el siguiente.",
  starter: {
    "/tabs.tsx": `import type { ReactNode } from "react";

// Ahora cada pieza es independiente: no comparten qué pestaña está activa.
export function Tabs({ children }: { defaultValue: string; onValueChange?: (value: string) => void; children: ReactNode }) {
  return <div>{children}</div>;
}

export function TabList({ children }: { children: ReactNode }) {
  return <div role="tablist">{children}</div>;
}

export function Tab({ children }: { value: string; children: ReactNode }) {
  return <button type="button" role="tab">{children}</button>;
}

export function TabPanel({ children }: { value: string; children: ReactNode }) {
  return <div role="tabpanel">{children}</div>;
}
`,
  },
  tests: {
    "/tabs.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Tabs, TabList, Tab, TabPanel } from "./tabs";

function Ejemplo({ onValueChange }: { onValueChange?: (v: string) => void }) {
  return (
    <Tabs defaultValue="a" onValueChange={onValueChange}>
      <TabList>
        <Tab value="a">Uno</Tab>
        <Tab value="b">Dos</Tab>
      </TabList>
      <TabPanel value="a">Panel uno</TabPanel>
      <TabPanel value="b">Panel dos</TabPanel>
    </Tabs>
  );
}

const tabs = (view: { queryAll(s: string): Element[] }) => view.queryAll('[role="tab"]');
const panels = (view: { queryAll(s: string): Element[] }) => view.queryAll('[role="tabpanel"]');
const visibles = (view: { queryAll(s: string): Element[] }) => panels(view).filter((p) => !p.hasAttribute("hidden"));

test("la pestaña inicial es la de defaultValue y solo su panel es visible", async () => {
  const view = await render(<Ejemplo />);
  const [a, b] = tabs(view);
  expect(a.getAttribute("aria-selected")).toBe("true");
  expect(b.getAttribute("aria-selected")).toBe("false");
  expect(visibles(view)).toHaveLength(1);
  expect(visibles(view)[0].textContent).toBe("Panel uno");
});

test("un clic cambia de pestaña y avisa con onValueChange", async () => {
  const calls: string[] = [];
  const view = await render(<Ejemplo onValueChange={(v: string) => { calls.push(v); }} />);
  await view.click(tabs(view)[1]);
  expect(tabs(view)[1].getAttribute("aria-selected")).toBe("true");
  expect(tabs(view)[0].getAttribute("aria-selected")).toBe("false");
  expect(visibles(view)[0].textContent).toBe("Panel dos");
  expect(calls).toEqual(["b"]);
});

test("tabIndex: 0 en la activa y -1 en las demás", async () => {
  const view = await render(<Ejemplo />);
  expect(tabs(view).map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1"]);
  await view.click(tabs(view)[1]);
  expect(tabs(view).map((t) => t.getAttribute("tabindex"))).toEqual(["-1", "0"]);
});

test("aria-controls y aria-labelledby apuntan a elementos existentes", async () => {
  const view = await render(<Ejemplo />);
  tabs(view).forEach((tab, i) => {
    const panel = panels(view)[i];
    expect(tab.id).not.toBe("");
    expect(panel.id).not.toBe("");
    expect(tab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
  });
});

test("dos Tabs en la misma página no repiten ids y son independientes", async () => {
  const view = await render(
    <>
      <Ejemplo />
      <Ejemplo />
    </>,
  );
  const ids = [...tabs(view), ...panels(view)].map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  await view.click(tabs(view)[1]);
  expect(tabs(view).map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "true", "false"]);
});

test("una pestaña envuelta en un componente propio sigue funcionando (el contexto atraviesa)", async () => {
  function ConIcono({ value, children }: { value: string; children: string }) {
    return (
      <Tab value={value}>
        <span aria-hidden="true">★</span> {children}
      </Tab>
    );
  }
  const view = await render(
    <Tabs defaultValue="a">
      <TabList>
        <ConIcono value="a">Uno</ConIcono>
        <ConIcono value="b">Dos</ConIcono>
      </TabList>
      <TabPanel value="a">Panel uno</TabPanel>
      <TabPanel value="b">Panel dos</TabPanel>
    </Tabs>,
  );
  await view.click(tabs(view)[1]);
  expect(visibles(view)[0].textContent).toBe("Panel dos");
});

test("Tab y TabPanel fuera de Tabs lanzan un error que nombra <Tabs>", () => {
  const prev = console.error;
  console.error = () => {};
  try {
    expect(() => renderToStaticMarkup(<Tab value="a">x</Tab>)).toThrow(/<Tabs>/);
    expect(() => renderToStaticMarkup(<TabPanel value="a">x</TabPanel>)).toThrow(/<Tabs>/);
  } finally {
    console.error = prev;
  }
});
`,
  },
  solution: {
    "/tabs.tsx": `import { createContext, useContext, useId, useState, type ReactNode } from "react";

type TabsContextValue = {
  baseId: string;
  selected: string;
  select: (value: string) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(componente: string): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (ctx === null) throw new Error(\`<\${componente}> debe usarse dentro de <Tabs>\`);
  return ctx;
}

export function Tabs({
  defaultValue,
  onValueChange,
  children,
}: {
  defaultValue: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
}) {
  const baseId = useId();
  const [selected, setSelected] = useState(defaultValue);
  function select(value: string) {
    setSelected(value);
    onValueChange?.(value);
  }
  return <TabsContext value={{ baseId, selected, select }}>{children}</TabsContext>;
}

export function TabList({ children }: { children: ReactNode }) {
  return <div role="tablist">{children}</div>;
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { baseId, selected, select } = useTabsContext("Tab");
  const active = selected === value;
  return (
    <button
      type="button"
      role="tab"
      id={\`\${baseId}-tab-\${value}\`}
      aria-selected={active}
      aria-controls={\`\${baseId}-panel-\${value}\`}
      tabIndex={active ? 0 : -1}
      onClick={() => select(value)}
    >
      {children}
    </button>
  );
}

export function TabPanel({ value, children }: { value: string; children: ReactNode }) {
  const { baseId, selected } = useTabsContext("TabPanel");
  return (
    <div
      role="tabpanel"
      id={\`\${baseId}-panel-\${value}\`}
      aria-labelledby={\`\${baseId}-tab-\${value}\`}
      hidden={selected !== value}
    >
      {children}
    </div>
  );
}
`,
  },
  hints: [
    "Crea el contexto con `createContext<TabsContextValue | null>(null)` y un hook `useTabsContext` que lance el error si el valor es `null`. En React 19 se provee con `<TabsContext value={...}>`.",
    "Los ids: `${baseId}-tab-${value}` para la pestaña y `${baseId}-panel-${value}` para su panel; `baseId` viene de `useId()`.",
  ],
};

const menuCompound: ExerciseDef = {
  id: "rtp-menu-compound",
  title: "Menu como compound component",
  language: "tsx",
  concepts: ["patrones.compound"],
  instructions:
    "Segundo componente de la librería con el mismo patrón: un menú desplegable. En `/menu.tsx` implementa `Menu`, `MenuButton`, `MenuList` y `MenuItem`, que comparten por contexto si el menú está abierto:\n\n- `Menu` guarda `open` (cerrado al principio) y un id base de `useId`.\n- `MenuButton` renderiza `button type=\"button\"` con `aria-haspopup=\"menu\"`, `aria-expanded` (`true`/`false`) y `aria-controls` (el id de la lista). Un clic abre o cierra.\n- `MenuList` renderiza `div role=\"menu\"` con ese `id` solo si el menú está abierto; si no, no renderiza nada.\n- `MenuItem` (`onSelect?: () => void`) renderiza `button type=\"button\" role=\"menuitem\"`; al hacer clic llama a `onSelect` y cierra el menú.\n- Las piezas fuera de `Menu` lanzan un `Error` cuyo mensaje contiene `<Menu>`.\n\nQuedan fuera (y un menú real los necesita): cerrar con Escape o al hacer clic fuera, y la navegación con flechas.",
  starter: {
    "/menu.tsx": `import type { ReactNode } from "react";

// Ahora el menú no se abre ni se cierra: las piezas no comparten estado.
export function Menu({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function MenuButton({ children }: { children: ReactNode }) {
  return <button type="button">{children}</button>;
}

export function MenuList({ children }: { children: ReactNode }) {
  return <div role="menu">{children}</div>;
}

export function MenuItem({ children }: { onSelect?: () => void; children: ReactNode }) {
  return <button type="button" role="menuitem">{children}</button>;
}
`,
  },
  tests: {
    "/menu.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Menu, MenuButton, MenuList, MenuItem } from "./menu";

function Ejemplo({ onSelect }: { onSelect?: () => void }) {
  return (
    <Menu>
      <MenuButton>Acciones</MenuButton>
      <MenuList>
        <MenuItem onSelect={onSelect}>Editar</MenuItem>
        <MenuItem>Borrar</MenuItem>
      </MenuList>
    </Menu>
  );
}

const BOTON = "button[aria-haspopup]";

test("empieza cerrado: sin lista y con aria-expanded false", async () => {
  const view = await render(<Ejemplo />);
  expect(view.query('[role="menu"]')).toBeNull();
  const boton = view.query(BOTON)!;
  expect(boton.getAttribute("aria-haspopup")).toBe("menu");
  expect(boton.getAttribute("aria-expanded")).toBe("false");
});

test("el botón abre y cierra; aria-controls apunta a la lista", async () => {
  const view = await render(<Ejemplo />);
  await view.click(BOTON);
  const lista = view.query('[role="menu"]')!;
  expect(lista).not.toBeNull();
  expect(lista.id).not.toBe("");
  expect(view.query(BOTON)!.getAttribute("aria-expanded")).toBe("true");
  expect(view.query(BOTON)!.getAttribute("aria-controls")).toBe(lista.id);
  expect(view.queryAll('[role="menuitem"]')).toHaveLength(2);
  await view.click(BOTON);
  expect(view.query('[role="menu"]')).toBeNull();
});

test("elegir un elemento llama a onSelect y cierra el menú", async () => {
  let n = 0;
  const view = await render(<Ejemplo onSelect={() => { n += 1; }} />);
  await view.click(BOTON);
  await view.click(view.queryAll('[role="menuitem"]')[0]);
  expect(n).toBe(1);
  expect(view.query('[role="menu"]')).toBeNull();
});

test("dos menús son independientes y no repiten ids", async () => {
  const view = await render(
    <>
      <Ejemplo />
      <Ejemplo />
    </>,
  );
  const botones = view.queryAll(BOTON);
  await view.click(botones[0]);
  await view.click(botones[1]);
  const ids = view.queryAll('[role="menu"]').map((e) => e.id);
  expect(ids).toHaveLength(2);
  expect(ids[0]).not.toBe(ids[1]);
  await view.click(view.queryAll('[role="menuitem"]')[0]);
  expect(view.queryAll('[role="menu"]')).toHaveLength(1);
});

test("un elemento envuelto en un componente propio funciona", async () => {
  function Borrar() {
    return <MenuItem>🗑 Borrar</MenuItem>;
  }
  const view = await render(
    <Menu>
      <MenuButton>Más</MenuButton>
      <MenuList>
        <Borrar />
      </MenuList>
    </Menu>,
  );
  await view.click(BOTON);
  await view.click('[role="menuitem"]');
  expect(view.query('[role="menu"]')).toBeNull();
});

test("las piezas fuera de Menu lanzan un error que nombra <Menu>", () => {
  const prev = console.error;
  console.error = () => {};
  try {
    expect(() => renderToStaticMarkup(<MenuButton>x</MenuButton>)).toThrow(/<Menu>/);
    expect(() => renderToStaticMarkup(<MenuItem>x</MenuItem>)).toThrow(/<Menu>/);
    expect(() => renderToStaticMarkup(<MenuList>x</MenuList>)).toThrow(/<Menu>/);
  } finally {
    console.error = prev;
  }
});
`,
  },
  solution: {
    "/menu.tsx": `import { createContext, useContext, useId, useState, type ReactNode } from "react";

type MenuContextValue = {
  listId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenuContext(componente: string): MenuContextValue {
  const ctx = useContext(MenuContext);
  if (ctx === null) throw new Error(\`<\${componente}> debe usarse dentro de <Menu>\`);
  return ctx;
}

export function Menu({ children }: { children: ReactNode }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  return <MenuContext value={{ listId, open, setOpen }}>{children}</MenuContext>;
}

export function MenuButton({ children }: { children: ReactNode }) {
  const { listId, open, setOpen } = useMenuContext("MenuButton");
  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={listId}
      onClick={() => setOpen(!open)}
    >
      {children}
    </button>
  );
}

export function MenuList({ children }: { children: ReactNode }) {
  const { listId, open } = useMenuContext("MenuList");
  if (!open) return null;
  return (
    <div role="menu" id={listId}>
      {children}
    </div>
  );
}

export function MenuItem({ onSelect, children }: { onSelect?: () => void; children: ReactNode }) {
  const { setOpen } = useMenuContext("MenuItem");
  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        onSelect?.();
        setOpen(false);
      }}
    >
      {children}
    </button>
  );
}
`,
  },
  hints: [
    "Es el mismo esqueleto que `Tabs`: un contexto con `null` por defecto, un hook que lanza si es `null`, y cada pieza lee lo que necesita.",
    "`MenuList` puede devolver `null` cuando el menú está cerrado: los hooks (`useMenuContext`) se llaman antes de ese `return`.",
  ],
};

const siguientePestana: ExerciseDef = {
  id: "rtp-siguiente-pestana",
  title: "El teclado de las pestañas, sin React",
  language: "ts",
  concepts: ["patrones.headless"],
  instructions:
    "Lo primero que se separa en un componente headless es la lógica pura. En `/siguiente-pestana.ts` implementa `siguientePestana(values, actual, tecla, opciones?)`, que decide qué pestaña debe activarse al pulsar una tecla sobre la pestaña `actual`, siguiendo el patrón de pestañas de la guía WAI-ARIA Authoring Practices:\n\n- Horizontal (por defecto): `ArrowRight` pasa a la siguiente y `ArrowLeft` a la anterior; vertical (`orientation: \"vertical\"`): `ArrowDown` y `ArrowUp`. Desde la última, la siguiente es la primera, y desde la primera, la anterior es la última.\n- `Home` va a la primera y `End` a la última.\n- Cualquier otra tecla, o una flecha del eje contrario, devuelve `null` (la tecla no es cosa de las pestañas).\n- Simplificación propia de este ejercicio: las pestañas de `opciones.disabled` se saltan en todos los movimientos.\n- Si `actual` no está en `values`, o no queda ninguna pestaña habilitada, devuelve `null`. Si `actual` es la única habilitada, una flecha devuelve `actual`.\n\nSin `any`. El tipo de retorno es `string | null`.",
  starter: {
    "/siguiente-pestana.ts": `export type Opciones = {
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
};

export function siguientePestana(
  values: readonly string[],
  actual: string,
  tecla: string,
  opciones: Opciones = {},
): string | null {
  void values;
  void tecla;
  void opciones;
  return actual;
}
`,
  },
  tests: {
    "/siguiente-pestana.test.ts": `import { siguientePestana } from "./siguiente-pestana";

const V = ["a", "b", "c"];

test("flechas horizontales con vuelta al principio y al final", () => {
  expect(siguientePestana(V, "a", "ArrowRight")).toBe("b");
  expect(siguientePestana(V, "c", "ArrowRight")).toBe("a");
  expect(siguientePestana(V, "b", "ArrowLeft")).toBe("a");
  expect(siguientePestana(V, "a", "ArrowLeft")).toBe("c");
});

test("Home y End", () => {
  expect(siguientePestana(V, "b", "Home")).toBe("a");
  expect(siguientePestana(V, "b", "End")).toBe("c");
  expect(siguientePestana(V, "a", "Home")).toBe("a");
});

test("la orientación decide qué flechas cuentan", () => {
  expect(siguientePestana(V, "a", "ArrowDown")).toBeNull();
  expect(siguientePestana(V, "a", "ArrowUp")).toBeNull();
  expect(siguientePestana(V, "a", "ArrowDown", { orientation: "vertical" })).toBe("b");
  expect(siguientePestana(V, "a", "ArrowUp", { orientation: "vertical" })).toBe("c");
  expect(siguientePestana(V, "a", "ArrowRight", { orientation: "vertical" })).toBeNull();
  expect(siguientePestana(V, "a", "Home", { orientation: "vertical" })).toBe("a");
});

test("otras teclas no se gestionan", () => {
  expect(siguientePestana(V, "a", "Enter")).toBeNull();
  expect(siguientePestana(V, "a", "Tab")).toBeNull();
  expect(siguientePestana(V, "a", "x")).toBeNull();
});

test("las pestañas deshabilitadas se saltan", () => {
  expect(siguientePestana(V, "a", "ArrowRight", { disabled: ["b"] })).toBe("c");
  expect(siguientePestana(V, "c", "ArrowRight", { disabled: ["a"] })).toBe("b");
  expect(siguientePestana(V, "c", "ArrowLeft", { disabled: ["b"] })).toBe("a");
  expect(siguientePestana(V, "b", "Home", { disabled: ["a"] })).toBe("b");
  expect(siguientePestana(V, "a", "End", { disabled: ["c"] })).toBe("b");
});

test("casos límite", () => {
  expect(siguientePestana(V, "z", "ArrowRight")).toBeNull();
  expect(siguientePestana([], "a", "ArrowRight")).toBeNull();
  expect(siguientePestana(V, "a", "ArrowRight", { disabled: ["a", "b", "c"] })).toBeNull();
  expect(siguientePestana(V, "a", "ArrowRight", { disabled: ["b", "c"] })).toBe("a");
});

test("no modifica los argumentos", () => {
  const values = ["a", "b"];
  const disabled = ["b"];
  siguientePestana(values, "a", "ArrowRight", { disabled });
  expect(values).toEqual(["a", "b"]);
  expect(disabled).toEqual(["b"]);
});

test("tipado: sin any y devuelve string | null", async () => {
  expect(studentFiles()["/siguiente-pestana.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": 'import { siguientePestana } from "./siguiente-pestana";\\nconst r: string | null = siguientePestana(["a"], "a", "Home");\\nexport { r };\\n',
  });
  await expectTypeError({
    ...studentFiles(),
    "/uso2.ts": 'import { siguientePestana } from "./siguiente-pestana";\\nconst r: string = siguientePestana(["a"], "a", "Home");\\nexport { r };\\n',
  }, 2322);
});
`,
  },
  solution: {
    "/siguiente-pestana.ts": `export type Opciones = {
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
};

export function siguientePestana(
  values: readonly string[],
  actual: string,
  tecla: string,
  opciones: Opciones = {},
): string | null {
  const { orientation = "horizontal", disabled = [] } = opciones;
  const habilitadas = values.filter((v) => !disabled.includes(v));
  if (habilitadas.length === 0 || !values.includes(actual)) return null;

  const avanza = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  const retrocede = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

  if (tecla === "Home") return habilitadas[0];
  if (tecla === "End") return habilitadas[habilitadas.length - 1];
  if (tecla !== avanza && tecla !== retrocede) return null;

  const paso = tecla === avanza ? 1 : -1;
  const n = values.length;
  const desde = values.indexOf(actual);
  for (let i = 1; i <= n; i++) {
    const candidata = values[(((desde + paso * i) % n) + n) % n];
    if (!disabled.includes(candidata)) return candidata;
  }
  return null;
}
`,
  },
  hints: [
    "Calcula primero la lista de pestañas habilitadas: si está vacía, o `actual` no existe, devuelve `null` sin más.",
    "Para recorrer con vuelta usa el módulo, con cuidado de los negativos: `((i % n) + n) % n`. Avanza de uno en uno hasta encontrar una pestaña no deshabilitada.",
  ],
};

const useTabs: ExerciseDef = {
  id: "rtp-use-tabs-headless",
  title: "useTabs: el comportamiento sin la presentación",
  language: "tsx",
  concepts: ["patrones.headless"],
  instructions:
    "Ahora el hook headless que usan las dos pantallas del ticket (pestañas arriba y menú lateral). En `/use-tabs.ts` implementa `useTabs({ values, defaultValue?, orientation?, disabled?, onChange? })` usando `siguientePestana` (ya la tienes en `/siguiente-pestana.ts`, no la cambies). Devuelve `{ selected, select, getTabListProps, getTabProps, getPanelProps }`:\n\n- `selected` parte de `defaultValue` (por defecto `values[0]`). `select(value)` cambia la selección y llama a `onChange(value)` si el valor es distinto del actual y no está deshabilitado.\n- `getTabListProps()` devuelve `{ role: \"tablist\", \"aria-orientation\": orientation }`.\n- `getTabProps(value)` devuelve `role: \"tab\"`, `id`, `aria-selected`, `aria-controls`, `tabIndex` (0 la activa, -1 el resto), `disabled`, `onClick`, `onKeyDown` y `ref`. Los ids salen de un `useId` del hook y del `value`. `onKeyDown(e)` calcula la siguiente pestaña con `siguientePestana`; si hay una, llama a `e.preventDefault()`, la selecciona y le da el foco (`element.focus()`, con el elemento que registró la función `ref`); si es `null`, no hace nada. `ref(el)` guarda o borra el elemento de esa pestaña.\n- `getPanelProps(value)` devuelve `role: \"tabpanel\"`, `id`, `aria-labelledby`, `hidden` (si no está seleccionado) y `tabIndex: 0`.\n\nEl hook no crea ningún elemento: la misma lógica sirve para una barra de pestañas o una lista vertical. Cada llamada al hook tiene su propio estado.",
  starter: {
    "/siguiente-pestana.ts": `export type Opciones = {
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
};

export function siguientePestana(
  values: readonly string[],
  actual: string,
  tecla: string,
  opciones: Opciones = {},
): string | null {
  const { orientation = "horizontal", disabled = [] } = opciones;
  const habilitadas = values.filter((v) => !disabled.includes(v));
  if (habilitadas.length === 0 || !values.includes(actual)) return null;

  const avanza = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  const retrocede = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

  if (tecla === "Home") return habilitadas[0];
  if (tecla === "End") return habilitadas[habilitadas.length - 1];
  if (tecla !== avanza && tecla !== retrocede) return null;

  const paso = tecla === avanza ? 1 : -1;
  const n = values.length;
  const desde = values.indexOf(actual);
  for (let i = 1; i <= n; i++) {
    const candidata = values[(((desde + paso * i) % n) + n) % n];
    if (!disabled.includes(candidata)) return candidata;
  }
  return null;
}
`,
    "/use-tabs.ts": `import { useState } from "react";

type Options = {
  values: readonly string[];
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
  onChange?: (value: string) => void;
};

// Esqueleto: ahora no hay ids, ni aria, ni teclado.
export function useTabs({ values, defaultValue = values[0] }: Options) {
  const [selected] = useState(defaultValue);
  return {
    selected,
    select: (value: string) => void value,
    getTabListProps: () => ({ role: "tablist" }),
    getTabProps: (value: string) => ({ role: "tab", "aria-selected": value === selected }),
    getPanelProps: (value: string) => ({ role: "tabpanel", hidden: value !== selected }),
  };
}
`,
  },
  tests: {
    "/use-tabs.test.tsx": `import { render, renderHook } from "learnreact/dom";
import { useTabs } from "./use-tabs";

const V = ["a", "b", "c"];

function tecla(key: string) {
  const e = { key, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; } };
  return e;
}

test("selected parte de defaultValue o del primer valor", async () => {
  const a = await renderHook(() => useTabs({ values: V }));
  expect(a.result.current.selected).toBe("a");
  const b = await renderHook(() => useTabs({ values: V, defaultValue: "c" }));
  expect(b.result.current.selected).toBe("c");
});

test("props de la lista, las pestañas y los paneles", async () => {
  const { result } = await renderHook(() => useTabs({ values: V, defaultValue: "b", orientation: "vertical" }));
  const h = result.current;
  expect(h.getTabListProps()).toEqual({ role: "tablist", "aria-orientation": "vertical" });
  const ta = h.getTabProps("a");
  const tb = h.getTabProps("b");
  const pa = h.getPanelProps("a");
  const pb = h.getPanelProps("b");
  expect(ta.role).toBe("tab");
  expect(ta["aria-selected"]).toBe(false);
  expect(tb["aria-selected"]).toBe(true);
  expect(ta.tabIndex).toBe(-1);
  expect(tb.tabIndex).toBe(0);
  expect(pa.role).toBe("tabpanel");
  expect(pa.hidden).toBe(true);
  expect(pb.hidden).toBe(false);
  expect(pb.tabIndex).toBe(0);
  expect(ta["aria-controls"]).toBe(pa.id);
  expect(pa["aria-labelledby"]).toBe(ta.id);
  expect(typeof ta.id).toBe("string");
  expect(ta.id).not.toBe(tb.id);
  expect(pa.id).not.toBe(pb.id);
});

test("onClick selecciona y avisa solo si cambia", async () => {
  const calls: string[] = [];
  const { result, act } = await renderHook(() => useTabs({ values: V, onChange: (v: string) => { calls.push(v); } }));
  await act(() => result.current.getTabProps("b").onClick());
  expect(result.current.selected).toBe("b");
  await act(() => result.current.getTabProps("b").onClick());
  expect(calls).toEqual(["b"]);
});

test("una pestaña deshabilitada no se selecciona", async () => {
  const { result, act } = await renderHook(() => useTabs({ values: V, disabled: ["b"] }));
  expect(result.current.getTabProps("b").disabled).toBe(true);
  expect(result.current.getTabProps("a").disabled).toBe(false);
  await act(() => result.current.select("b"));
  expect(result.current.selected).toBe("a");
});

test("el teclado selecciona, evita el comportamiento por defecto y mueve el foco", async () => {
  const focos: string[] = [];
  const { result, act } = await renderHook(() => useTabs({ values: V }));
  for (const v of V) result.current.getTabProps(v).ref({ focus: () => { focos.push(v); } });
  const e = tecla("ArrowRight");
  await act(() => result.current.getTabProps("a").onKeyDown(e));
  expect(e.defaultPrevented).toBe(true);
  expect(result.current.selected).toBe("b");
  expect(focos).toEqual(["b"]);
  const fin = tecla("End");
  await act(() => result.current.getTabProps("b").onKeyDown(fin));
  expect(result.current.selected).toBe("c");
  expect(focos).toEqual(["b", "c"]);
});

test("las teclas que no son suyas no hacen nada y no se cancelan", async () => {
  const { result, act } = await renderHook(() => useTabs({ values: V }));
  const e = tecla("Tab");
  await act(() => result.current.getTabProps("a").onKeyDown(e));
  expect(e.defaultPrevented).toBe(false);
  expect(result.current.selected).toBe("a");
  const abajo = tecla("ArrowDown");
  await act(() => result.current.getTabProps("a").onKeyDown(abajo));
  expect(abajo.defaultPrevented).toBe(false);
});

test("orientación vertical y pestañas deshabilitadas saltadas", async () => {
  const { result, act } = await renderHook(() => useTabs({ values: V, orientation: "vertical", disabled: ["b"] }));
  await act(() => result.current.getTabProps("a").onKeyDown(tecla("ArrowDown")));
  expect(result.current.selected).toBe("c");
});

test("ref guarda y borra el elemento (null al desmontar)", async () => {
  let focoB = 0;
  const { result, act } = await renderHook(() => useTabs({ values: V }));
  result.current.getTabProps("b").ref({ focus: () => { focoB += 1; } });
  await act(() => result.current.getTabProps("a").onKeyDown(tecla("ArrowRight")));
  expect(focoB).toBe(1);
  result.current.getTabProps("b").ref(null);
  await act(() => result.current.getTabProps("b").onKeyDown(tecla("ArrowLeft")));
  await act(() => result.current.getTabProps("a").onKeyDown(tecla("ArrowRight")));
  expect(focoB).toBe(1);
});

test("dos llamadas al hook tienen estado independiente", async () => {
  const a = await renderHook(() => useTabs({ values: V }));
  const b = await renderHook(() => useTabs({ values: V }));
  await a.act(() => a.result.current.select("c"));
  expect(a.result.current.selected).toBe("c");
  expect(b.result.current.selected).toBe("a");
  expect(a.result.current.getTabProps("a").id).not.toBe(b.result.current.getTabProps("a").id);
  expect(a.result.current.getPanelProps("a").id).not.toBe(b.result.current.getPanelProps("a").id);
});

test("la misma lógica sirve para dos presentaciones distintas", async () => {
  function Barra() {
    const t = useTabs({ values: ["x", "y"] });
    return (
      <div>
        <div {...t.getTabListProps()}>
          <button {...t.getTabProps("x")}>X</button>
          <button {...t.getTabProps("y")}>Y</button>
        </div>
        <p {...t.getPanelProps("x")}>Panel X</p>
        <p {...t.getPanelProps("y")}>Panel Y</p>
      </div>
    );
  }
  function Lateral() {
    const t = useTabs({ values: ["x", "y"], orientation: "vertical" });
    return (
      <section>
        <ul {...t.getTabListProps()}>
          <li><a href="#x" {...t.getTabProps("x")}>X</a></li>
          <li><a href="#y" {...t.getTabProps("y")}>Y</a></li>
        </ul>
        <article {...t.getPanelProps("x")}>Panel X</article>
        <article {...t.getPanelProps("y")}>Panel Y</article>
      </section>
    );
  }
  for (const Ui of [Barra, Lateral]) {
    const view = await render(<Ui />);
    const visibles = () => view.queryAll('[role="tabpanel"]').filter((p) => !p.hasAttribute("hidden")).map((p) => p.textContent);
    expect(visibles()).toEqual(["Panel X"]);
    await view.click('[role="tab"][aria-selected="false"]');
    expect(visibles()).toEqual(["Panel Y"]);
    await view.unmount();
  }
});
`,
  },
  solution: {
    "/siguiente-pestana.ts": `export type Opciones = {
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
};

export function siguientePestana(
  values: readonly string[],
  actual: string,
  tecla: string,
  opciones: Opciones = {},
): string | null {
  const { orientation = "horizontal", disabled = [] } = opciones;
  const habilitadas = values.filter((v) => !disabled.includes(v));
  if (habilitadas.length === 0 || !values.includes(actual)) return null;

  const avanza = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  const retrocede = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

  if (tecla === "Home") return habilitadas[0];
  if (tecla === "End") return habilitadas[habilitadas.length - 1];
  if (tecla !== avanza && tecla !== retrocede) return null;

  const paso = tecla === avanza ? 1 : -1;
  const n = values.length;
  const desde = values.indexOf(actual);
  for (let i = 1; i <= n; i++) {
    const candidata = values[(((desde + paso * i) % n) + n) % n];
    if (!disabled.includes(candidata)) return candidata;
  }
  return null;
}
`,
    "/use-tabs.ts": `import { useId, useRef, useState } from "react";
import { siguientePestana } from "./siguiente-pestana";

type Options = {
  values: readonly string[];
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  disabled?: readonly string[];
  onChange?: (value: string) => void;
};

type Focusable = { focus: () => void };

export function useTabs({ values, defaultValue = values[0], orientation = "horizontal", disabled = [], onChange }: Options) {
  const baseId = useId();
  const [selected, setSelected] = useState(defaultValue);
  const elements = useRef(new Map<string, Focusable>());

  const tabId = (value: string) => \`\${baseId}-tab-\${value}\`;
  const panelId = (value: string) => \`\${baseId}-panel-\${value}\`;

  function select(value: string) {
    if (value === selected || disabled.includes(value)) return;
    setSelected(value);
    onChange?.(value);
  }

  return {
    selected,
    select,
    getTabListProps: () => ({ role: "tablist" as const, "aria-orientation": orientation }),
    getTabProps: (value: string) => ({
      role: "tab" as const,
      id: tabId(value),
      "aria-selected": value === selected,
      "aria-controls": panelId(value),
      tabIndex: value === selected ? 0 : -1,
      disabled: disabled.includes(value),
      onClick: () => select(value),
      onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        const next = siguientePestana(values, value, e.key, { orientation, disabled });
        if (next === null) return;
        e.preventDefault();
        select(next);
        elements.current.get(next)?.focus();
      },
      ref: (el: Focusable | null) => {
        if (el) elements.current.set(value, el);
        else elements.current.delete(value);
      },
    }),
    getPanelProps: (value: string) => ({
      role: "tabpanel" as const,
      id: panelId(value),
      "aria-labelledby": tabId(value),
      hidden: value !== selected,
      tabIndex: 0,
    }),
  };
}
`,
  },
  hints: [
    "Guarda los elementos de las pestañas en un `useRef(new Map())` y que `ref(el)` los añada o los borre; así `onKeyDown` puede dar el foco a la que ha elegido `siguientePestana`.",
    "`getTabProps` y `getPanelProps` solo devuelven objetos: no hace falta ningún `useEffect`. Los ids salen de `useId()` más el `value`.",
    "Si `siguientePestana` devuelve `null`, no llames a `preventDefault`: así la tecla `Tab` sigue sacando el foco de la lista.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [tabsCompound, menuCompound, siguientePestana, useTabs];
