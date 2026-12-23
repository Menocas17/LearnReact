import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

const cerrarModal: ExerciseDef = {
  id: "eventos-cerrar-modal",
  title: "Cerrar el modal solo al hacer clic en el fondo",
  concepts: ["dom.eventos", "dom.propagacion"],
  instructions:
    "montarModal(overlay, cerrar) debe llamar a cerrar() cuando el clic ocurre en el propio overlay, pero no cuando nace en un elemento de dentro (la ventana, un botón…). No uses stopPropagation: los escuchas de los ancestros (como la analítica) deben seguir enterándose de todos los clics. Ahora cierra con cualquier clic, porque el clic de un hijo burbujea hasta el overlay.",
  starter: {
    "/modal.js": `export function montarModal(overlay, cerrar) {
  overlay.addEventListener("click", () => {
    cerrar();
  });
}
`,
  },
  tests: {
    ...dom,
    "/modal.test.js": `import { h, Event } from "./mini-dom";
import { montarModal } from "./modal";

function crear() {
  const boton = h("button", { id: "boton" });
  const ventana = h("div", { id: "ventana" }, boton);
  const overlay = h("div", { id: "overlay" }, ventana);
  const pagina = h("body", {}, overlay);
  return { boton, ventana, overlay, pagina };
}

describe("montarModal", () => {
  test("cierra al hacer clic en el overlay", () => {
    const { overlay } = crear();
    let cierres = 0;
    montarModal(overlay, () => cierres++);
    overlay.dispatchEvent(new Event("click"));
    expect(cierres).toBe(1);
  });

  test("no cierra con un clic en la ventana", () => {
    const { overlay, ventana } = crear();
    let cierres = 0;
    montarModal(overlay, () => cierres++);
    ventana.dispatchEvent(new Event("click"));
    expect(cierres).toBe(0);
  });

  test("no cierra con un clic en un botón de la ventana", () => {
    const { overlay, boton } = crear();
    let cierres = 0;
    montarModal(overlay, () => cierres++);
    boton.dispatchEvent(new Event("click"));
    expect(cierres).toBe(0);
  });

  test("los ancestros siguen recibiendo los clics de dentro", () => {
    const { overlay, boton, pagina } = crear();
    let vistos = 0;
    pagina.addEventListener("click", () => vistos++);
    montarModal(overlay, () => {});
    boton.dispatchEvent(new Event("click"));
    expect(vistos).toBe(1);
  });
});
`,
  },
  solution: {
    "/modal.js": `export function montarModal(overlay, cerrar) {
  overlay.addEventListener("click", (evento) => {
    if (evento.target === evento.currentTarget) cerrar();
  });
}
`,
  },
  hints: [
    "evento.target es el elemento donde nació el clic; evento.currentTarget es el elemento al que pertenece el escucha (aquí, el overlay).",
    "Cierra solo cuando coinciden: evento.target === evento.currentTarget. No hace falta detener nada.",
  ],
};

const clicFuera: ExerciseDef = {
  id: "eventos-clic-fuera",
  title: "Cerrar un menú al hacer clic fuera (y limpiar)",
  concepts: ["dom.eventos", "dom.propagacion"],
  instructions:
    "cerrarAlClicFuera(raiz, menu, cerrar) registra un escucha de clic en la raíz que llama a cerrar() cuando el clic nace fuera del menú (menu.contains(evento.target) sirve para saberlo), y devuelve una función que quita ese escucha. Después de llamarla, los clics ya no hacen nada. Ahora no ignora los clics de dentro y no devuelve nada.",
  starter: {
    "/clic-fuera.js": `export function cerrarAlClicFuera(raiz, menu, cerrar) {
  raiz.addEventListener("click", () => {
    cerrar();
  });
}
`,
  },
  tests: {
    ...dom,
    "/clic-fuera.test.js": `import { h, Event } from "./mini-dom";
import { cerrarAlClicFuera } from "./clic-fuera";

function crear() {
  const opcion = h("button", { id: "opcion" });
  const menu = h("ul", { id: "menu" }, opcion);
  const otro = h("p", { id: "otro" });
  const raiz = h("body", {}, menu, otro);
  return { opcion, menu, otro, raiz };
}

describe("cerrarAlClicFuera", () => {
  test("cierra con un clic fuera del menú", () => {
    const { raiz, menu, otro } = crear();
    let cierres = 0;
    cerrarAlClicFuera(raiz, menu, () => cierres++);
    otro.dispatchEvent(new Event("click"));
    expect(cierres).toBe(1);
  });

  test("no cierra con un clic dentro del menú ni en un hijo", () => {
    const { raiz, menu, opcion } = crear();
    let cierres = 0;
    cerrarAlClicFuera(raiz, menu, () => cierres++);
    menu.dispatchEvent(new Event("click"));
    opcion.dispatchEvent(new Event("click"));
    expect(cierres).toBe(0);
  });

  test("devuelve una función que quita el escucha", () => {
    const { raiz, menu, otro } = crear();
    let cierres = 0;
    const dejar = cerrarAlClicFuera(raiz, menu, () => cierres++);
    expect(typeof dejar).toBe("function");
    otro.dispatchEvent(new Event("click"));
    dejar();
    otro.dispatchEvent(new Event("click"));
    expect(cierres).toBe(1);
  });

  test("no deja escuchas acumulados en la raíz tras limpiar", () => {
    const { raiz, menu } = crear();
    const dejar = cerrarAlClicFuera(raiz, menu, () => {});
    dejar();
    expect(raiz.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/clic-fuera.js": `export function cerrarAlClicFuera(raiz, menu, cerrar) {
  function alClic(evento) {
    if (!menu.contains(evento.target)) cerrar();
  }
  raiz.addEventListener("click", alClic);
  return () => raiz.removeEventListener("click", alClic);
}
`,
  },
  hints: [
    "menu.contains(evento.target) es true si el clic nació en el menú o en cualquier descendiente suyo.",
    "Para poder quitar el escucha tienes que guardar la función en una variable y pasar esa misma referencia a removeEventListener.",
    "Devuelve una función que haga el removeEventListener: así quien llame decide cuándo limpiar.",
  ],
};

const atajos: ExerciseDef = {
  id: "eventos-atajos-teclado",
  title: "Atajos de teclado que respetan el campo de texto",
  concepts: ["dom.eventos"],
  instructions:
    "activarAtajos(raiz, atajos) escucha keydown en la raíz. atajos es un objeto cuyas claves son combinaciones como \"k\", \"/\" o \"ctrl+k\" (en minúsculas) y cuyos valores son funciones. Para cada tecla calcula la combinación: \"ctrl+\" delante si evento.ctrlKey, seguido de evento.key en minúsculas. Si existe en atajos, cancela la acción por defecto del navegador (preventDefault) y llama a la función. Ignora las teclas que nacen en un INPUT o TEXTAREA (el usuario está escribiendo), y no canceles las que no tienen atajo. Devuelve una función que quita el escucha.",
  starter: {
    "/atajos.js": `export function activarAtajos(raiz, atajos) {
  raiz.addEventListener("keydown", (evento) => {
    const combinacion = (evento.ctrlKey ? "ctrl+" : "") + evento.key.toLowerCase();
    const accion = atajos[combinacion];
    if (accion) accion(evento);
  });
}
`,
  },
  tests: {
    ...dom,
    "/atajos.test.js": `import { h, Event } from "./mini-dom";
import { activarAtajos } from "./atajos";

function tecla(destino, key, extra = {}) {
  const evento = Object.assign(new Event("keydown"), { key, ctrlKey: false, ...extra });
  destino.dispatchEvent(evento);
  return evento;
}

function crear() {
  const input = h("input", {});
  const raiz = h("body", {}, input, h("main", { id: "main" }));
  return { raiz, input, main: raiz.querySelector("#main") };
}

describe("activarAtajos", () => {
  test("ejecuta la función del atajo y cancela la acción por defecto", () => {
    const { raiz, main } = crear();
    const llamadas = [];
    activarAtajos(raiz, { k: () => llamadas.push("k") });
    const evento = tecla(main, "K");
    expect(llamadas).toEqual(["k"]);
    expect(evento.defaultPrevented).toBe(true);
  });

  test("entiende ctrl+tecla", () => {
    const { raiz, main } = crear();
    const llamadas = [];
    activarAtajos(raiz, { "ctrl+k": () => llamadas.push("buscar") });
    tecla(main, "k");
    tecla(main, "k", { ctrlKey: true });
    expect(llamadas).toEqual(["buscar"]);
  });

  test("no cancela las teclas sin atajo", () => {
    const { raiz, main } = crear();
    activarAtajos(raiz, { k: () => {} });
    const evento = tecla(main, "x");
    expect(evento.defaultPrevented).toBe(false);
  });

  test("ignora las teclas escritas en un input", () => {
    const { raiz, input } = crear();
    const llamadas = [];
    activarAtajos(raiz, { k: () => llamadas.push("k") });
    const evento = tecla(input, "k");
    expect(llamadas).toEqual([]);
    expect(evento.defaultPrevented).toBe(false);
  });

  test("devuelve una función que desactiva los atajos", () => {
    const { raiz, main } = crear();
    const llamadas = [];
    const desactivar = activarAtajos(raiz, { k: () => llamadas.push("k") });
    desactivar();
    tecla(main, "k");
    expect(llamadas).toEqual([]);
  });
});
`,
  },
  solution: {
    "/atajos.js": `export function activarAtajos(raiz, atajos) {
  function alTeclear(evento) {
    const etiqueta = evento.target.tagName;
    if (etiqueta === "INPUT" || etiqueta === "TEXTAREA") return;
    const combinacion = (evento.ctrlKey ? "ctrl+" : "") + evento.key.toLowerCase();
    const accion = atajos[combinacion];
    if (!accion) return;
    evento.preventDefault();
    accion(evento);
  }
  raiz.addEventListener("keydown", alTeclear);
  return () => raiz.removeEventListener("keydown", alTeclear);
}
`,
  },
  hints: [
    "evento.target.tagName te dice dónde nació la tecla: si es INPUT o TEXTAREA, sal sin hacer nada.",
    "Cancela con evento.preventDefault() solo cuando exista una acción para esa combinación.",
    "Guarda el manejador en una función con nombre para poder pasarlo a removeEventListener y devolver la limpieza.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cerrarModal, clicFuera, atajos];
