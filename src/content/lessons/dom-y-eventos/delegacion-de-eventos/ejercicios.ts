import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

const delegar: ExerciseDef = {
  id: "delegacion-helper-delegar",
  title: "Un helper genérico: delegar(raiz, tipo, selector, fn)",
  concepts: ["dom.delegacion", "dom.propagacion"],
  instructions:
    "delegar(raiz, tipo, selector, fn) registra UN escucha de tipo `tipo` en la raíz. Cuando llega un evento, busca con closest el elemento que cumple `selector` partiendo de evento.target; si existe y pertenece a la raíz (raiz.contains), llama a fn(evento, elemento). Si no, lo ignora. Devuelve una función que quita el escucha. Ahora llama a fn con cualquier evento, sea de donde sea.",
  starter: {
    "/delegar.js": `export function delegar(raiz, tipo, selector, fn) {
  raiz.addEventListener(tipo, (evento) => {
    fn(evento, evento.target);
  });
}
`,
  },
  tests: {
    ...dom,
    "/delegar.test.js": `import { h, Event } from "./mini-dom";
import { delegar } from "./delegar";

function crear() {
  const icono = h("span", { className: "icono" });
  const boton = h("button", { className: "borrar" }, icono);
  const otro = h("button", { className: "otro" });
  const lista = h("ul", { id: "lista" }, boton, otro);
  const envoltorio = h("div", { className: "borrar" }, lista);
  const pagina = h("body", {}, envoltorio);
  return { icono, boton, otro, lista, envoltorio, pagina };
}

describe("delegar", () => {
  test("llama a fn con el evento y el elemento que cumple el selector", () => {
    const { lista, boton } = crear();
    const vistos = [];
    delegar(lista, "click", ".borrar", (evento, el) => vistos.push([evento.type, el]));
    boton.dispatchEvent(new Event("click"));
    expect(vistos).toHaveLength(1);
    expect(vistos[0][0]).toBe("click");
    expect(vistos[0][1]).toBe(boton);
  });

  test("encuentra el elemento aunque el clic caiga en un hijo", () => {
    const { lista, boton, icono } = crear();
    const vistos = [];
    delegar(lista, "click", ".borrar", (_e, el) => vistos.push(el));
    icono.dispatchEvent(new Event("click"));
    expect(vistos).toEqual([boton]);
  });

  test("ignora los eventos de elementos que no cumplen el selector", () => {
    const { lista, otro } = crear();
    let llamadas = 0;
    delegar(lista, "click", ".borrar", () => llamadas++);
    otro.dispatchEvent(new Event("click"));
    lista.dispatchEvent(new Event("click"));
    expect(llamadas).toBe(0);
  });

  test("no reacciona a un elemento que coincide pero está fuera de la raíz", () => {
    const { lista } = crear();
    let llamadas = 0;
    delegar(lista, "click", ".borrar", () => llamadas++);
    lista.dispatchEvent(new Event("click"));
    expect(llamadas).toBe(0);
  });

  test("funciona con elementos añadidos después", () => {
    const { lista } = crear();
    const vistos = [];
    delegar(lista, "click", ".borrar", (_e, el) => vistos.push(el.id));
    const nuevo = h("button", { className: "borrar", id: "nuevo" });
    lista.append(nuevo);
    nuevo.dispatchEvent(new Event("click"));
    expect(vistos).toEqual(["nuevo"]);
  });

  test("devuelve una función que quita el escucha", () => {
    const { lista, boton } = crear();
    let llamadas = 0;
    const quitar = delegar(lista, "click", ".borrar", () => llamadas++);
    boton.dispatchEvent(new Event("click"));
    quitar();
    boton.dispatchEvent(new Event("click"));
    expect(llamadas).toBe(1);
    expect(lista.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/delegar.js": `export function delegar(raiz, tipo, selector, fn) {
  function alEvento(evento) {
    const elemento = evento.target.closest(selector);
    if (elemento && raiz.contains(elemento)) fn(evento, elemento);
  }
  raiz.addEventListener(tipo, alEvento);
  return () => raiz.removeEventListener(tipo, alEvento);
}
`,
  },
  hints: [
    "evento.target.closest(selector) devuelve el primer ancestro (o él mismo) que cumple el selector, o null.",
    "closest puede salirse de la raíz y encontrar un elemento de fuera: comprueba raiz.contains(elemento).",
    "Guarda el escucha en una función con nombre para poder pasarla a removeEventListener y devolver la limpieza.",
  ],
};

const tabla: ExerciseDef = {
  id: "delegacion-tabla-acciones",
  title: "Tabla de usuarios con acciones por data-accion",
  concepts: ["dom.delegacion", "dom.manipulacion"],
  instructions:
    "montarTabla(cuerpo, acciones) conecta una tabla cuyos botones llevan data-accion=\"editar\" o data-accion=\"borrar\" y cuyas filas llevan data-id. Con un único escucha de click en `cuerpo`, busca el botón con closest(\"[data-accion]\"), la fila con closest(\"[data-id]\") y llama a acciones[accion](id). Debe funcionar con las filas que se añadan después y aunque el clic caiga en un hijo del botón. Ignora acciones desconocidas y clics fuera de un botón. Devuelve una función que quita el escucha. Ahora solo engancha escuchas a los botones que existen en el momento de montar.",
  starter: {
    "/tabla.js": `export function montarTabla(cuerpo, acciones) {
  for (const boton of cuerpo.querySelectorAll("[data-accion]")) {
    boton.addEventListener("click", (evento) => {
      const fila = evento.target.closest("[data-id]");
      acciones[evento.target.dataset.accion](fila.dataset.id);
    });
  }
}
`,
  },
  tests: {
    ...dom,
    "/tabla.test.js": `import { h, Event } from "./mini-dom";
import { montarTabla } from "./tabla";

function fila(id) {
  const icono = h("span", { className: "icono" });
  const editar = h("button", { dataset: { accion: "editar" } }, icono);
  const borrar = h("button", { dataset: { accion: "borrar" } });
  const celda = h("td", { className: "nombre" });
  return { tr: h("tr", { dataset: { id } }, celda, h("td", {}, editar, borrar)), icono, editar, borrar, celda };
}

function crear() {
  const a = fila("1");
  const b = fila("2");
  const cuerpo = h("tbody", {}, a.tr, b.tr);
  const pagina = h("table", {}, cuerpo);
  return { a, b, cuerpo, pagina };
}

describe("montarTabla", () => {
  test("llama a la acción con el id de la fila", () => {
    const { a, b, cuerpo } = crear();
    const llamadas = [];
    montarTabla(cuerpo, {
      editar: (id) => llamadas.push("editar:" + id),
      borrar: (id) => llamadas.push("borrar:" + id),
    });
    a.editar.dispatchEvent(new Event("click"));
    b.borrar.dispatchEvent(new Event("click"));
    expect(llamadas).toEqual(["editar:1", "borrar:2"]);
  });

  test("funciona cuando el clic cae en un hijo del botón", () => {
    const { a, cuerpo } = crear();
    const llamadas = [];
    montarTabla(cuerpo, { editar: (id) => llamadas.push(id), borrar: () => {} });
    a.icono.dispatchEvent(new Event("click"));
    expect(llamadas).toEqual(["1"]);
  });

  test("funciona con filas añadidas después", () => {
    const { cuerpo } = crear();
    const llamadas = [];
    montarTabla(cuerpo, { editar: () => {}, borrar: (id) => llamadas.push(id) });
    const nueva = fila("99");
    cuerpo.append(nueva.tr);
    nueva.borrar.dispatchEvent(new Event("click"));
    expect(llamadas).toEqual(["99"]);
  });

  test("usa un único escucha en el cuerpo", () => {
    const { a, cuerpo } = crear();
    montarTabla(cuerpo, { editar: () => {}, borrar: () => {} });
    expect(cuerpo.listeners).toHaveLength(1);
    expect(a.editar.listeners).toHaveLength(0);
  });

  test("ignora clics fuera de los botones y acciones desconocidas", () => {
    const { a, cuerpo } = crear();
    let llamadas = 0;
    montarTabla(cuerpo, { editar: () => llamadas++, borrar: () => llamadas++ });
    a.celda.dispatchEvent(new Event("click"));
    const raro = h("button", { dataset: { accion: "compartir" } });
    a.tr.append(raro);
    expect(() => raro.dispatchEvent(new Event("click"))).not.toThrow();
    expect(llamadas).toBe(0);
  });

  test("devuelve una función que quita el escucha", () => {
    const { a, cuerpo } = crear();
    let llamadas = 0;
    const quitar = montarTabla(cuerpo, { editar: () => llamadas++, borrar: () => llamadas++ });
    quitar();
    a.editar.dispatchEvent(new Event("click"));
    expect(llamadas).toBe(0);
    expect(cuerpo.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/tabla.js": `export function montarTabla(cuerpo, acciones) {
  function alClic(evento) {
    const boton = evento.target.closest("[data-accion]");
    if (!boton || !cuerpo.contains(boton)) return;
    const fila = boton.closest("[data-id]");
    const accion = acciones[boton.dataset.accion];
    if (!fila || typeof accion !== "function") return;
    accion(fila.dataset.id);
  }
  cuerpo.addEventListener("click", alClic);
  return () => cuerpo.removeEventListener("click", alClic);
}
`,
  },
  hints: [
    "En lugar de recorrer los botones, registra un solo escucha de click en `cuerpo`.",
    "evento.target puede ser un hijo del botón: usa evento.target.closest(\"[data-accion]\"). La fila se busca igual desde el botón.",
    "dataset.accion y dataset.id dan los valores de data-accion y data-id. Antes de llamar, comprueba que la acción existe.",
  ],
};

const menu: ExerciseDef = {
  id: "delegacion-menu-anidado",
  title: "Menú anidado que no se sale de su contenedor",
  concepts: ["dom.delegacion", "dom.propagacion"],
  instructions:
    "activarMenu(menu, alElegir) usa un único escucha de click en `menu`. Las opciones son elementos con data-valor; pueden contener iconos y textos (el clic cae en el hijo). Llama a alElegir(opcion.dataset.valor) con la opción encontrada con closest, pero: (1) ignora las opciones deshabilitadas (las que tienen el atributo data-deshabilitado) y (2) ignora cualquier elemento con data-valor que esté FUERA del menú, como la tarjeta que lo contiene, aunque closest lo encuentre. Devuelve una función que quita el escucha. Ahora lee el dataset directamente del target.",
  starter: {
    "/menu.js": `export function activarMenu(menu, alElegir) {
  menu.addEventListener("click", (evento) => {
    alElegir(evento.target.dataset.valor);
  });
}
`,
  },
  tests: {
    ...dom,
    "/menu.test.js": `import { h, Event } from "./mini-dom";
import { activarMenu } from "./menu";

function crear() {
  const icono = h("i", { className: "icono" });
  const rojo = h("li", { dataset: { valor: "rojo" } }, icono);
  const azul = h("li", { dataset: { valor: "azul" } });
  const gris = h("li", { dataset: { valor: "gris", deshabilitado: "" } });
  const separador = h("li", { className: "separador" });
  const menu = h("ul", { id: "menu" }, rojo, azul, gris, separador);
  const tarjeta = h("div", { dataset: { valor: "tarjeta" } }, menu);
  const pagina = h("body", {}, tarjeta);
  return { icono, rojo, azul, gris, separador, menu, tarjeta };
}

describe("activarMenu", () => {
  test("llama a alElegir con el valor de la opción", () => {
    const { menu, azul } = crear();
    const elegidos = [];
    activarMenu(menu, (v) => elegidos.push(v));
    azul.dispatchEvent(new Event("click"));
    expect(elegidos).toEqual(["azul"]);
  });

  test("funciona cuando el clic cae en un hijo de la opción", () => {
    const { menu, icono } = crear();
    const elegidos = [];
    activarMenu(menu, (v) => elegidos.push(v));
    icono.dispatchEvent(new Event("click"));
    expect(elegidos).toEqual(["rojo"]);
  });

  test("ignora las opciones deshabilitadas", () => {
    const { menu, gris } = crear();
    const elegidos = [];
    activarMenu(menu, (v) => elegidos.push(v));
    gris.dispatchEvent(new Event("click"));
    expect(elegidos).toEqual([]);
  });

  test("no sale del menú: un clic en el separador o en el menú no elige la tarjeta", () => {
    const { menu, separador } = crear();
    const elegidos = [];
    activarMenu(menu, (v) => elegidos.push(v));
    separador.dispatchEvent(new Event("click"));
    menu.dispatchEvent(new Event("click"));
    expect(elegidos).toEqual([]);
  });

  test("un solo escucha y se puede quitar", () => {
    const { menu, rojo } = crear();
    const elegidos = [];
    const quitar = activarMenu(menu, (v) => elegidos.push(v));
    expect(menu.listeners).toHaveLength(1);
    expect(rojo.listeners).toHaveLength(0);
    quitar();
    rojo.dispatchEvent(new Event("click"));
    expect(elegidos).toEqual([]);
    expect(menu.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/menu.js": `export function activarMenu(menu, alElegir) {
  function alClic(evento) {
    const opcion = evento.target.closest("[data-valor]");
    if (!opcion || !menu.contains(opcion)) return;
    if (opcion.matches("[data-deshabilitado]")) return;
    alElegir(opcion.dataset.valor);
  }
  menu.addEventListener("click", alClic);
  return () => menu.removeEventListener("click", alClic);
}
`,
  },
  hints: [
    "evento.target.closest(\"[data-valor]\") encuentra la opción aunque el clic sea en un icono; también puede devolver el elemento de fuera.",
    "menu.contains(opcion) descarta lo que esté fuera del contenedor. Ojo: la tarjeta tiene data-valor pero NO está dentro del menú.",
    "opcion.matches(\"[data-deshabilitado]\") te dice si debes ignorarla.",
  ],
};

const foco: ExerciseDef = {
  id: "delegacion-foco-formulario",
  title: "Resaltar el campo con foco con focusin y focusout",
  concepts: ["dom.delegacion", "dom.propagacion"],
  instructions:
    "resaltarCampoActivo(formulario) debe añadir la clase \"activo\" al contenedor .campo del control que recibe el foco y quitarla cuando lo pierde, con escuchas delegados en el formulario. focus y blur no burbujean, así que usa focusin y focusout. Busca el contenedor con closest(\".campo\") y deja intactos los eventos que nazcan fuera de un .campo. Devuelve una función que quita ambos escuchas. Ahora escucha focus y blur, que no llegan al formulario.",
  starter: {
    "/foco.js": `export function resaltarCampoActivo(formulario) {
  formulario.addEventListener("focus", (evento) => {
    evento.target.classList.add("activo");
  });
  formulario.addEventListener("blur", (evento) => {
    evento.target.classList.remove("activo");
  });
}
`,
  },
  tests: {
    ...dom,
    "/foco.test.js": `import { h, Event } from "./mini-dom";
import { resaltarCampoActivo } from "./foco";

function crear() {
  const correo = h("input", { id: "correo" });
  const campoCorreo = h("div", { className: "campo" }, correo);
  const clave = h("input", { id: "clave" });
  const campoClave = h("div", { className: "campo" }, clave);
  const enviar = h("button", {});
  const formulario = h("form", {}, campoCorreo, campoClave, enviar);
  return { correo, clave, enviar, campoCorreo, campoClave, formulario };
}

describe("resaltarCampoActivo", () => {
  test("marca el contenedor del control que recibe el foco", () => {
    const { correo, campoCorreo, campoClave, formulario } = crear();
    resaltarCampoActivo(formulario);
    correo.dispatchEvent(new Event("focusin"));
    expect(campoCorreo.classList.contains("activo")).toBe(true);
    expect(campoClave.classList.contains("activo")).toBe(false);
  });

  test("quita la marca al perder el foco", () => {
    const { correo, campoCorreo, formulario } = crear();
    resaltarCampoActivo(formulario);
    correo.dispatchEvent(new Event("focusin"));
    correo.dispatchEvent(new Event("focusout"));
    expect(campoCorreo.classList.contains("activo")).toBe(false);
  });

  test("al pasar de un campo a otro solo queda uno marcado", () => {
    const { correo, clave, campoCorreo, campoClave, formulario } = crear();
    resaltarCampoActivo(formulario);
    correo.dispatchEvent(new Event("focusin"));
    correo.dispatchEvent(new Event("focusout"));
    clave.dispatchEvent(new Event("focusin"));
    expect(campoCorreo.classList.contains("activo")).toBe(false);
    expect(campoClave.classList.contains("activo")).toBe(true);
  });

  test("ignora los controles que no están dentro de un .campo", () => {
    const { enviar, formulario } = crear();
    resaltarCampoActivo(formulario);
    enviar.dispatchEvent(new Event("focusin"));
    expect(enviar.classList.contains("activo")).toBe(false);
    expect(formulario.classList.contains("activo")).toBe(false);
  });

  test("no escucha focus ni blur y devuelve la limpieza", () => {
    const { correo, campoCorreo, formulario } = crear();
    const quitar = resaltarCampoActivo(formulario);
    expect(formulario.listeners.map((l) => l.type).sort()).toEqual(["focusin", "focusout"]);
    quitar();
    correo.dispatchEvent(new Event("focusin"));
    expect(campoCorreo.classList.contains("activo")).toBe(false);
    expect(formulario.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/foco.js": `export function resaltarCampoActivo(formulario) {
  function alEntrar(evento) {
    const campo = evento.target.closest(".campo");
    if (campo && formulario.contains(campo)) campo.classList.add("activo");
  }
  function alSalir(evento) {
    const campo = evento.target.closest(".campo");
    if (campo && formulario.contains(campo)) campo.classList.remove("activo");
  }
  formulario.addEventListener("focusin", alEntrar);
  formulario.addEventListener("focusout", alSalir);
  return () => {
    formulario.removeEventListener("focusin", alEntrar);
    formulario.removeEventListener("focusout", alSalir);
  };
}
`,
  },
  hints: [
    "focus y blur no burbujean; sus equivalentes que sí burbujean son focusin y focusout.",
    "Busca el contenedor con evento.target.closest(\".campo\") y modifica su classList, no la del control.",
    "Guarda los dos manejadores en funciones con nombre para quitarlos en la función que devuelves.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [delegar, tabla, menu, foco];
