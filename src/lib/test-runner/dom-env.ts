/**
 * Entorno DOM mínimo para `learnreact/dom`: `linkedom` + los retoques necesarios para que
 * React 19 se comporte como en un navegador. Se instala UNA vez (idempotente) como efecto
 * secundario de importar este módulo o llamando a `installDom()`.
 *
 * Por qué hace falta (causas raíz, comprobadas con scripts):
 *
 * 1. React decide al CARGAR `react-dom/client` si hay DOM (`canUseDOM`) y si el navegador
 *    soporta el evento `input` (`isEventSupported("input")` => `"oninput" in document`).
 *    Ambos valores se calculan una sola vez, a nivel de módulo. Si `window`/`document` aún no
 *    existen al importar react-dom/client, React se queda para siempre en la ruta HEREDADA
 *    (IE9: focusin/keyup/selectionchange) y `onChange` de inputs de texto/textarea jamás se
 *    dispara con un evento `input`. Por eso el DOM se instala antes de importar react-dom/client.
 * 2. linkedom no define `document.oninput` (ni ningún `on…`): aunque el DOM exista, React
 *    concluiría que `input` no está soportado. Se define `document.oninput = null`.
 * 3. Los controles de formulario de linkedom son envoltorios finos de atributos: `input.type`
 *    es null sin atributo, `value` es el atributo `value` (no hay valor "sucio" separado del
 *    valor por defecto), no existe `checked`, `select.value` es solo un getter (undefined sin
 *    `selected`) y `textarea.defaultValue` no existe, así que React no podía fijar el valor
 *    inicial de un textarea controlado. Se reemplazan por una implementación fiel a la
 *    especificación HTML (valor sucio vs. valor por defecto, grupos de radio, etc.).
 */
import { parseHTML } from "linkedom";

type G = Record<string, unknown>;
type Ctor = { prototype: object };
type El = Element & Record<string, unknown>;
let installed = false;

const define = (proto: object, props: Record<string, { get?: (this: El) => unknown; set?: (this: El, v: never) => void }>) => {
  for (const [name, desc] of Object.entries(props)) Object.defineProperty(proto, name, { ...desc, configurable: true, enumerable: true });
};

const attr = (el: Element, name: string) => el.getAttribute(name);
const typeOf = (el: Element) => (attr(el, "type") ?? "text").toLowerCase();
const isCheckable = (el: Element) => ["checkbox", "radio"].includes(typeOf(el));
const children = (el: Element, tag: string) => [...el.querySelectorAll(tag)] as El[];

export function installDom() {
  if (installed) return;
  installed = true;
  const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>");
  const g = globalThis as unknown as G;
  const w = window as unknown as G;
  g.IS_REACT_ACT_ENVIRONMENT = true;
  g.window = window;
  g.document = document;
  for (const key of ["navigator", "Node", "Element", "HTMLElement", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "HTMLIFrameElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "HTMLFormElement"]) {
    if (w[key] !== undefined && g[key] === undefined) g[key] = w[key];
  }

  // (2) React comprueba `"oninput" in document` para saber si el evento `input` existe.
  (document as unknown as G).oninput = null;

  // (3) Controles de formulario con el comportamiento del navegador.
  const dirtyValue = new WeakMap<Element, string>();
  const dirtyChecked = new WeakMap<Element, boolean>();
  const input = (w.HTMLInputElement as Ctor).prototype;
  const textarea = (w.HTMLTextAreaElement as Ctor).prototype;
  const select = (w.HTMLSelectElement as Ctor).prototype;
  const option = (w.HTMLOptionElement as Ctor).prototype;
  const form = (w.HTMLFormElement as Ctor).prototype;
  const button = (w.HTMLButtonElement as Ctor | undefined)?.prototype;

  const formOf = function (this: El) {
    return this.closest("form");
  };
  for (const proto of [input, textarea, select, button]) if (proto) define(proto, { form: { get: formOf } });

  define(input, {
    type: { get() { return typeOf(this); }, set(v: string) { this.setAttribute("type", v); } },
    // Valor por defecto = atributo `value`; el valor "sucio" (el que escribe el usuario) lo tapa.
    defaultValue: { get() { return attr(this, "value") ?? ""; }, set(v: string) { this.setAttribute("value", String(v)); } },
    value: {
      get() {
        if (isCheckable(this)) return attr(this, "value") ?? "on";
        return dirtyValue.get(this) ?? attr(this, "value") ?? "";
      },
      set(v: string) {
        if (isCheckable(this)) this.setAttribute("value", String(v));
        else dirtyValue.set(this, String(v));
      },
    },
    defaultChecked: {
      get() { return this.hasAttribute("checked"); },
      set(v: boolean) { if (v) this.setAttribute("checked", ""); else this.removeAttribute("checked"); },
    },
    checked: {
      get() { return dirtyChecked.get(this) ?? this.hasAttribute("checked"); },
      set(v: boolean) {
        dirtyChecked.set(this, !!v);
        if (v && typeOf(this) === "radio" && attr(this, "name")) {
          // Marcar un radio desmarca al resto de su grupo (mismo name y mismo formulario/raíz).
          const root = this.closest("form") ?? this.ownerDocument;
          for (const other of children(root as unknown as Element, "input") as El[]) {
            if (other !== this && typeOf(other) === "radio" && attr(other, "name") === attr(this, "name") && other.closest("form") === this.closest("form")) dirtyChecked.set(other, false);
          }
        }
      },
    },
  });

  define(textarea, {
    type: { get() { return "textarea"; } },
    defaultValue: { get() { return this.textContent ?? ""; }, set(v: string) { this.textContent = String(v); } },
    value: {
      get() { return dirtyValue.get(this) ?? this.textContent ?? ""; },
      set(v: string) { dirtyValue.set(this, String(v)); },
    },
  });

  const optionValue = (o: El) => (o.hasAttribute("value") ? attr(o, "value")! : (o.textContent ?? "").replace(/\s+/g, " ").trim());
  const optionsOf = (s: Element) => children(s, "option");
  const selectedOption = (s: Element) => {
    const opts = optionsOf(s);
    return opts.find((o) => o.hasAttribute("selected")) ?? opts.find((o) => !o.hasAttribute("disabled"));
  };
  define(option, {
    value: { get() { return optionValue(this); }, set(v: string) { this.setAttribute("value", String(v)); } },
    text: { get() { return (this.textContent ?? "").replace(/\s+/g, " ").trim(); } },
  });
  define(select, {
    type: { get() { return "select-one"; } },
    value: {
      get() { const o = selectedOption(this); return o ? optionValue(o) : ""; },
      set(v: string) {
        let found = false;
        for (const o of optionsOf(this)) {
          if (!found && optionValue(o) === String(v)) { o.setAttribute("selected", ""); found = true; }
          else o.removeAttribute("selected");
        }
      },
    },
    selectedIndex: {
      get() { const o = selectedOption(this); return o ? optionsOf(this).indexOf(o) : -1; },
      set(i: number) { optionsOf(this).forEach((o, k) => (k === i ? o.setAttribute("selected", "") : o.removeAttribute("selected"))); },
    },
  });

  // Formularios: `requestSubmit()` lanza un evento `submit` cancelable; `submit()` no lo lanza.
  define(form, {
    elements: { get() { return children(this, "input,select,textarea,button"); } },
    requestSubmit: {
      get() {
        return () => { this.dispatchEvent(new (w.Event as new (t: string, i: object) => Event)("submit", { bubbles: true, cancelable: true })); };
      },
    },
    submit: { get() { return () => {}; } },
  });
}

installDom();
