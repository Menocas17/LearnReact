/**
 * Mini entorno DOM para probar componentes interactivos de React en los ejercicios:
 * `linkedom` (~160 KB gzip, solo se carga si el test importa "learnreact/dom") + react-dom/client.
 *
 *   import { render, renderHook } from "learnreact/dom";
 *   const view = await render(<Counter />);
 *   await view.click("button");
 *   expect(view.text()).toContain("1");
 */
import { act, createElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { parseHTML } from "linkedom";

type G = Record<string, unknown>;
let installed = false;

function install() {
  if (installed) return;
  installed = true;
  const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>");
  const g = globalThis as unknown as G;
  const w = window as unknown as G;
  g.IS_REACT_ACT_ENVIRONMENT = true;
  for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "HTMLIFrameElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement"]) {
    if (key === "window") g.window = window;
    else if (key === "document") g.document = document;
    else if (w[key] !== undefined && g[key] === undefined) g[key] = w[key];
  }
  if (g.window !== g) g.window = window;
}

export type View = {
  container: Element;
  /** Texto visible del contenedor. */
  text(): string;
  html(): string;
  query(selector: string): Element | null;
  queryAll(selector: string): Element[];
  click(target: string | Element): Promise<void>;
  /** Escribe en un input/textarea (dispara el evento `input` como lo haría el navegador). */
  type(target: string | Element, value: string): Promise<void>;
  rerender(ui: ReactElement): Promise<void>;
  unmount(): Promise<void>;
};

export async function render(ui: ReactElement): Promise<View> {
  install();
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));

  const find = (target: string | Element) => {
    const el = typeof target === "string" ? container.querySelector(target) : target;
    if (!el) throw new Error(`No se encontró ningún elemento para "${String(target)}"`);
    return el;
  };
  const fire = (el: Element, type: string) => {
    const win = document.defaultView as unknown as G;
    const Ctor = (win.MouseEvent ?? win.Event) as new (t: string, i: object) => Event;
    el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true }));
  };
  return {
    container,
    text: () => container.textContent ?? "",
    html: () => container.innerHTML,
    query: (s) => container.querySelector(s),
    queryAll: (s) => [...container.querySelectorAll(s)],
    click: (t) => act(async () => fire(find(t), "click")),
    type: (t, value) =>
      act(async () => {
        const el = find(t) as HTMLInputElement;
        // React rastrea el valor con un setter propio: se usa el del prototipo nativo.
        const proto = Object.getPrototypeOf(el) as object;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, value);
        else el.value = value;
        fire(el, "input");
      }),
    rerender: (next) => act(async () => root.render(next)),
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

/** Ejecuta un hook dentro de un componente de prueba. `result.current` es su último valor. */
export async function renderHook<T>(hook: () => T) {
  const result = { current: undefined as T };
  const Probe = () => {
    result.current = hook();
    return null;
  };
  const view = await render(createElement(Probe));
  return { result, rerender: () => view.rerender(createElement(Probe)), act: (fn: () => void | Promise<void>) => act(async () => fn()), unmount: view.unmount };
}

export { act };
