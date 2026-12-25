/**
 * Mini entorno DOM para probar componentes interactivos de React en los ejercicios:
 * `linkedom` (~160 KB gzip, solo se carga si el test importa "learnreact/dom") + react-dom/client.
 *
 *   import { render, renderHook } from "learnreact/dom";
 *   const view = await render(<Counter />);
 *   await view.click("button");
 *   expect(view.text()).toContain("1");
 */
import "./dom-env"; // debe ir PRIMERO: React lee `window`/`document` al cargarse (ver dom-env.ts)
import { act, createElement, type ReactElement } from "react";
import { installDom } from "./dom-env";

type G = Record<string, unknown>;
type Target = string | Element;
type Field = HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement;

export type View = {
  container: Element;
  /** Texto visible del contenedor. */
  text(): string;
  html(): string;
  query(selector: string): Element | null;
  queryAll(selector: string): Element[];
  /**
   * Clic como en el navegador: marca/desmarca checkbox y radio (y lanza `input`/`change`),
   * envía el formulario si es un botón submit, y activa el control de un `<label>`.
   * No hace nada en elementos deshabilitados.
   */
  click(target: Target): Promise<void>;
  /** Escribe en un input/textarea (sustituye el valor): asigna el valor y lanza `input` y `change`. */
  type(target: Target, value: string): Promise<void>;
  /** Vacía un input/textarea. */
  clear(target: Target): Promise<void>;
  /**
   * Cambia un control: `select` (valor de la opción), checkbox/radio (`true`/`false`, equivale a
   * un clic si el estado difiere) o input/textarea (igual que `type`).
   */
  change(target: Target, value: string | boolean): Promise<void>;
  /** Envía un formulario (o el formulario que contiene el elemento). Devuelve `true` si el handler llamó a `preventDefault()`. */
  submit(target: Target): Promise<boolean>;
  /** Valor actual de un input/textarea/select. */
  value(target: Target): string;
  /** Estado `checked` de un checkbox/radio. */
  checked(target: Target): boolean;
  rerender(ui: ReactElement): Promise<void>;
  unmount(): Promise<void>;
};

/** Asigna con el setter del PROTOTIPO nativo: React envuelve el de la instancia para rastrear cambios. */
function setNative(el: Element, prop: "value" | "checked", v: string | boolean) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el) as object, prop)?.set;
  if (setter) setter.call(el, v);
  else (el as unknown as G)[prop] = v;
}

export async function render(ui: ReactElement): Promise<View> {
  installDom();
  // Import dinámico: react-dom/client solo puede evaluarse DESPUÉS de instalar el DOM.
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));

  const win = () => document.defaultView as unknown as G;
  const find = (target: Target) => {
    const el = typeof target === "string" ? container.querySelector(target) : target;
    if (!el) throw new Error(`No se encontró ningún elemento para "${String(target)}"`);
    return el;
  };
  /** Lanza un evento burbujeante y cancelable; devuelve `true` si NO se canceló (como dispatchEvent). */
  const fire = (el: Element, type: string, ctor: "Event" | "MouseEvent" = "Event") => {
    const Ctor = (win()[ctor] ?? win().Event) as new (t: string, i: object) => Event;
    return el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true }));
  };
  const tag = (el: Element) => el.tagName.toLowerCase();
  const kind = (el: Element) => ((el.getAttribute("type") ?? "text") as string).toLowerCase();
  const disabled = (el: Element) => el.hasAttribute("disabled");
  const isCheckable = (el: Element) => tag(el) === "input" && (kind(el) === "checkbox" || kind(el) === "radio");

  const submitForm = (form: Element) => {
    // En el navegador, un submit no cancelado navegaría; aquí no hay nada más que hacer.
    const proceeded = fire(form, "submit");
    return !proceeded;
  };

  const doClick = (el: Element): void => {
    if (disabled(el)) return;
    if (isCheckable(el)) {
      const field = el as Field;
      const before = field.checked;
      // Activación previa: el navegador cambia el estado ANTES de lanzar `click` (React lo lee ahí).
      const radios = kind(el) === "radio" ? [...(el.closest("form") ?? document).querySelectorAll("input")].filter((r) => kind(r) === "radio" && r.getAttribute("name") === el.getAttribute("name") && r.closest("form") === el.closest("form")) as Field[] : [];
      const radiosBefore = radios.map((r) => r.checked);
      setNative(el, "checked", kind(el) === "radio" ? true : !before);
      if (!fire(el, "click", "MouseEvent")) {
        // preventDefault en el clic revierte el cambio.
        radios.forEach((r, i) => setNative(r, "checked", radiosBefore[i]));
        setNative(el, "checked", before);
        return;
      }
      if (field.checked !== before) {
        fire(el, "input");
        fire(el, "change");
      }
      return;
    }
    const proceeded = fire(el, "click", "MouseEvent");
    if (!proceeded) return;
    const submitter = (tag(el) === "button" && kind(el) !== "button" && kind(el) !== "reset" && el.getAttribute("type") !== "button") || (tag(el) === "input" && (kind(el) === "submit" || kind(el) === "image"));
    if (submitter) {
      const form = el.closest("form");
      if (form) submitForm(form);
      return;
    }
    // Clic en un <label>: activa su control asociado.
    if (tag(el) === "label" || el.closest("label")) {
      const label = tag(el) === "label" ? el : el.closest("label")!;
      const forId = label.getAttribute("for");
      const control = forId ? container.querySelector(`[id="${forId}"]`) : label.querySelector("input,select,textarea,button");
      if (control && control !== el && !control.contains(el)) doClick(control);
    }
  };

  const doType = (el: Element, value: string) => {
    if (!["input", "textarea"].includes(tag(el)) || isCheckable(el)) throw new Error(`view.type solo escribe en input de texto o textarea (recibió <${tag(el)}${tag(el) === "input" ? ` type="${kind(el)}"` : ""}>)`);
    if (disabled(el)) throw new Error("No se puede escribir en un elemento deshabilitado");
    setNative(el, "value", value);
    fire(el, "input");
    fire(el, "change");
  };

  const doChange = (el: Element, value: string | boolean) => {
    if (disabled(el)) throw new Error("No se puede cambiar un elemento deshabilitado");
    if (tag(el) === "select") {
      if (typeof value !== "string") throw new Error("view.change en un select espera el valor (string) de una opción");
      const opts = [...el.querySelectorAll("option")] as HTMLOptionElement[];
      if (!opts.some((o) => o.value === value)) throw new Error(`El select no tiene ninguna opción con valor "${value}"`);
      setNative(el, "value", value);
      fire(el, "input");
      fire(el, "change");
    } else if (isCheckable(el)) {
      if (typeof value !== "boolean") throw new Error("view.change en un checkbox/radio espera true o false");
      if (kind(el) === "radio" && !value) throw new Error("Un radio no se desmarca directamente: marca otro del grupo");
      if ((el as Field).checked !== value) doClick(el);
    } else doType(el, String(value));
  };

  return {
    container,
    text: () => container.textContent ?? "",
    html: () => container.innerHTML,
    query: (s) => container.querySelector(s),
    queryAll: (s) => [...container.querySelectorAll(s)],
    click: (t) => act(async () => doClick(find(t))),
    type: (t, value) => act(async () => doType(find(t), value)),
    clear: (t) => act(async () => doType(find(t), "")),
    change: (t, value) => act(async () => doChange(find(t), value)),
    submit: async (t) => {
      const el = find(t);
      const form = tag(el) === "form" ? el : el.closest("form");
      if (!form) throw new Error("view.submit necesita un <form> (o un elemento dentro de uno)");
      let prevented = false;
      await act(async () => {
        prevented = submitForm(form);
      });
      return prevented;
    },
    value: (t) => (find(t) as Field).value,
    checked: (t) => (find(t) as Field).checked,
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
