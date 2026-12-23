import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

const reductorTareas: ExerciseDef = {
  id: "ui-reductor-tareas",
  title: "Transiciones de estado sin mutar",
  concepts: ["dom.render-desde-estado", "js.inmutabilidad"],
  instructions:
    "reducir(estado, accion) devuelve el estado siguiente de la lista de tareas. El estado es { tareas: [{ id, texto, hecha }] } y las acciones son { tipo: \"agregar\", tarea }, { tipo: \"alternar\", id }, { tipo: \"quitar\", id } y { tipo: \"vaciar\" }. Nunca debe mutar el estado recibido: si algo cambia, devuelve un objeto nuevo (y un array nuevo); las tareas que no cambian conservan su referencia; y si la acción no cambia nada (id inexistente, vaciar una lista vacía, acción desconocida) devuelve el MISMO estado, para que quien lo reciba pueda comparar con Object.is. Ahora muta el estado recibido.",
  starter: {
    "/reductor.js": `export function reducir(estado, accion) {
  switch (accion.tipo) {
    case "agregar":
      estado.tareas.push(accion.tarea);
      return estado;
    case "alternar": {
      const tarea = estado.tareas.find((t) => t.id === accion.id);
      if (tarea) tarea.hecha = !tarea.hecha;
      return estado;
    }
    case "quitar":
      estado.tareas = estado.tareas.filter((t) => t.id !== accion.id);
      return estado;
    case "vaciar":
      estado.tareas.length = 0;
      return estado;
    default:
      return estado;
  }
}
`,
  },
  tests: {
    "/reductor.test.js": `import { reducir } from "./reductor";

function congelar(valor) {
  if (valor && typeof valor === "object") {
    Object.values(valor).forEach(congelar);
    Object.freeze(valor);
  }
  return valor;
}

const inicial = () =>
  congelar({
    tareas: [
      { id: 1, texto: "Leer", hecha: false },
      { id: 2, texto: "Escribir", hecha: true },
    ],
  });

describe("reducir", () => {
  test("agregar devuelve un estado y un array nuevos", () => {
    const antes = inicial();
    const despues = reducir(antes, { tipo: "agregar", tarea: { id: 3, texto: "Probar", hecha: false } });
    expect(despues).not.toBe(antes);
    expect(despues.tareas).not.toBe(antes.tareas);
    expect(despues.tareas.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(antes.tareas).toHaveLength(2);
  });

  test("alternar cambia solo esa tarea y reutiliza las demás", () => {
    const antes = inicial();
    const despues = reducir(antes, { tipo: "alternar", id: 1 });
    expect(despues.tareas[0].hecha).toBe(true);
    expect(antes.tareas[0].hecha).toBe(false);
    expect(despues.tareas[0]).not.toBe(antes.tareas[0]);
    expect(despues.tareas[1]).toBe(antes.tareas[1]);
  });

  test("quitar elimina la tarea sin tocar el estado anterior", () => {
    const antes = inicial();
    const despues = reducir(antes, { tipo: "quitar", id: 1 });
    expect(despues.tareas.map((t) => t.id)).toEqual([2]);
    expect(despues.tareas[0]).toBe(antes.tareas[1]);
    expect(antes.tareas).toHaveLength(2);
  });

  test("vaciar deja la lista vacía en un estado nuevo", () => {
    const antes = inicial();
    const despues = reducir(antes, { tipo: "vaciar" });
    expect(despues.tareas).toHaveLength(0);
    expect(despues).not.toBe(antes);
    expect(antes.tareas).toHaveLength(2);
  });

  test("si nada cambia devuelve exactamente el mismo estado", () => {
    const antes = inicial();
    expect(reducir(antes, { tipo: "alternar", id: 99 })).toBe(antes);
    expect(reducir(antes, { tipo: "quitar", id: 99 })).toBe(antes);
    expect(reducir(antes, { tipo: "desconocida" })).toBe(antes);
    const vacio = congelar({ tareas: [] });
    expect(reducir(vacio, { tipo: "vaciar" })).toBe(vacio);
  });
});
`,
  },
  solution: {
    "/reductor.js": `export function reducir(estado, accion) {
  switch (accion.tipo) {
    case "agregar":
      return { ...estado, tareas: [...estado.tareas, accion.tarea] };
    case "alternar":
      if (!estado.tareas.some((t) => t.id === accion.id)) return estado;
      return {
        ...estado,
        tareas: estado.tareas.map((t) => (t.id === accion.id ? { ...t, hecha: !t.hecha } : t)),
      };
    case "quitar":
      if (!estado.tareas.some((t) => t.id === accion.id)) return estado;
      return { ...estado, tareas: estado.tareas.filter((t) => t.id !== accion.id) };
    case "vaciar":
      if (estado.tareas.length === 0) return estado;
      return { ...estado, tareas: [] };
    default:
      return estado;
  }
}
`,
  },
  hints: [
    "Las copias se hacen con spread: { ...estado, tareas: [...] } crea un objeto nuevo que reutiliza todo lo que no cambias.",
    "map devuelve siempre un array nuevo, pero puedes devolver la misma tarea (t) cuando no es la que buscas y una copia ({ ...t, hecha: !t.hecha }) cuando sí.",
    "Antes de construir el estado nuevo, comprueba con some si el id existe: si no, return estado.",
  ],
};

const renderDesdeEstado: ExerciseDef = {
  id: "ui-render-desde-estado",
  title: "render(raiz, estado): la pantalla es una función",
  concepts: ["dom.render-desde-estado", "dom.manipulacion"],
  instructions:
    "render(raiz, estado) debe dejar en raiz exactamente esto, y nada más: (1) un <p class=\"contador\"> con el texto \"N pendientes\" (N = tareas sin hacer); (2) si no hay tareas, un <p class=\"vacio\"> con \"No hay tareas\"; si las hay, un <ul> con un <li> por tarea, con su texto, data-id igual al id y la clase \"hecha\" solo si está hecha. El resultado solo puede depender del estado, no de lo que hubiera antes en raiz: dos llamadas seguidas con estados distintos deben dejar solo el último. Ahora cada llamada añade más nodos sin quitar los anteriores. Construye los nodos con document.createElement y textContent.",
  starter: {
    "/render.js": `export function render(raiz, estado) {
  const contador = document.createElement("p");
  contador.className = "contador";
  contador.textContent = estado.tareas.filter((t) => !t.hecha).length + " pendientes";
  raiz.append(contador);

  const ul = document.createElement("ul");
  for (const t of estado.tareas) {
    const li = document.createElement("li");
    li.dataset.id = String(t.id);
    li.textContent = t.texto;
    if (t.hecha) li.className = "hecha";
    ul.append(li);
  }
  raiz.append(ul);
}
`,
  },
  tests: {
    ...dom,
    "/render.test.js": `import { Element, document } from "./mini-dom";
import { render } from "./render";

globalThis.document = document;

const foto = (el) => ({
  tag: el.tagName,
  clase: el.className,
  id: el.dataset.id ?? null,
  texto: el.children.length === 0 ? el.textContent : null,
  hijos: el.children.map(foto),
});

const e1 = { tareas: [{ id: 1, texto: "Leer", hecha: false }, { id: 2, texto: "Escribir", hecha: true }] };
const e2 = { tareas: [{ id: 3, texto: "Probar", hecha: false }] };

describe("render", () => {
  test("dibuja el contador y la lista", () => {
    const raiz = new Element("div");
    render(raiz, e1);
    expect(raiz.children).toHaveLength(2);
    const contador = raiz.querySelector(".contador");
    expect(contador.tagName).toBe("P");
    expect(contador.textContent).toBe("1 pendientes");
    const lis = raiz.querySelectorAll("li");
    expect(lis.map((li) => li.textContent)).toEqual(["Leer", "Escribir"]);
    expect(lis.map((li) => li.dataset.id)).toEqual(["1", "2"]);
    expect(lis[0].classList.contains("hecha")).toBe(false);
    expect(lis[1].classList.contains("hecha")).toBe(true);
  });

  test("sin tareas muestra el mensaje y no la lista", () => {
    const raiz = new Element("div");
    render(raiz, { tareas: [] });
    expect(raiz.querySelector(".contador").textContent).toBe("0 pendientes");
    expect(raiz.querySelector(".vacio").textContent).toBe("No hay tareas");
    expect(raiz.querySelector("ul")).toBeNull();
  });

  test("tras dos renders el DOM refleja solo el último estado", () => {
    const raiz = new Element("div");
    render(raiz, e1);
    render(raiz, e2);
    expect(raiz.children).toHaveLength(2);
    expect(raiz.querySelectorAll("li")).toHaveLength(1);
    expect(raiz.querySelector(".contador").textContent).toBe("1 pendientes");
  });

  test("el resultado no depende del historial", () => {
    const a = new Element("div");
    const b = new Element("div");
    render(a, e1);
    render(a, { tareas: [] });
    render(a, e2);
    render(b, e2);
    expect(foto(a)).toEqual(foto(b));
  });

  test("pasar de vacío a con tareas quita el mensaje", () => {
    const raiz = new Element("div");
    render(raiz, { tareas: [] });
    render(raiz, e1);
    expect(raiz.querySelector(".vacio")).toBeNull();
    expect(raiz.querySelectorAll("li")).toHaveLength(2);
  });
});
`,
  },
  solution: {
    "/render.js": `export function render(raiz, estado) {
  const contador = document.createElement("p");
  contador.className = "contador";
  contador.textContent = estado.tareas.filter((t) => !t.hecha).length + " pendientes";

  let cuerpo;
  if (estado.tareas.length === 0) {
    cuerpo = document.createElement("p");
    cuerpo.className = "vacio";
    cuerpo.textContent = "No hay tareas";
  } else {
    cuerpo = document.createElement("ul");
    for (const t of estado.tareas) {
      const li = document.createElement("li");
      li.dataset.id = String(t.id);
      li.textContent = t.texto;
      if (t.hecha) li.className = "hecha";
      cuerpo.append(li);
    }
  }

  raiz.replaceChildren(contador, cuerpo);
}
`,
  },
  hints: [
    "El render es una función del estado: lo primero que hace es descartar lo que hubiera. raiz.replaceChildren(...) vacía y rellena en una sola llamada.",
    "Construye primero los nodos nuevos (contador y cuerpo) y al final pásalos a replaceChildren.",
    "Hay dos ramas para el cuerpo: <p class=\"vacio\"> si tareas.length es 0, o el <ul> con los <li> si no.",
  ],
};

const renderConClaves: ExerciseDef = {
  id: "ui-render-con-claves",
  title: "Reutilizar nodos con claves",
  concepts: ["dom.render-desde-estado", "dom.manipulacion"],
  instructions:
    "renderConClaves(ul, tareas) debe dejar en el ul un <li> por tarea { id, texto, hecha }, en el mismo orden, con data-id igual al id, su texto y la clase \"hecha\" solo si procede. Pero ahora debe reutilizar los <li> que ya existen para el mismo id (la misma identidad de nodo, aunque cambie su posición o su texto), crear solo los que faltan y quitar los que sobran. Así se conservan el foco, lo escrito y los listeners de los nodos que sobreviven. Ahora recrea todos los nodos en cada llamada.",
  starter: {
    "/claves.js": `export function renderConClaves(ul, tareas) {
  ul.replaceChildren();
  for (const t of tareas) {
    const li = document.createElement("li");
    li.dataset.id = String(t.id);
    li.textContent = t.texto;
    if (t.hecha) li.className = "hecha";
    ul.append(li);
  }
}
`,
  },
  tests: {
    ...dom,
    "/claves.test.js": `import { Element, document } from "./mini-dom";
import { renderConClaves } from "./claves";

globalThis.document = document;

const t = (id, texto, hecha = false) => ({ id, texto, hecha });
const ids = (ul) => ul.children.map((li) => li.dataset.id);

describe("renderConClaves", () => {
  test("crea un li por tarea con id, texto y clase", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "Leer"), t(2, "Escribir", true)]);
    expect(ids(ul)).toEqual(["1", "2"]);
    expect(ul.children.map((li) => li.textContent)).toEqual(["Leer", "Escribir"]);
    expect(ul.children[0].classList.contains("hecha")).toBe(false);
    expect(ul.children[1].classList.contains("hecha")).toBe(true);
  });

  test("al reordenar conserva la identidad de cada nodo", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A"), t(2, "B"), t(3, "C")]);
    const [n1, n2, n3] = ul.children;
    renderConClaves(ul, [t(3, "C"), t(1, "A"), t(2, "B")]);
    expect(ul.children[0]).toBe(n3);
    expect(ul.children[1]).toBe(n1);
    expect(ul.children[2]).toBe(n2);
  });

  test("al añadir reutiliza los existentes y crea solo el nuevo", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A"), t(2, "B")]);
    const [n1, n2] = ul.children;
    renderConClaves(ul, [t(1, "A"), t(3, "nueva"), t(2, "B")]);
    expect(ids(ul)).toEqual(["1", "3", "2"]);
    expect(ul.children[0]).toBe(n1);
    expect(ul.children[2]).toBe(n2);
    expect(ul.children[1].textContent).toBe("nueva");
  });

  test("al quitar elimina solo los que sobran", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A"), t(2, "B"), t(3, "C")]);
    const [n1, , n3] = ul.children;
    renderConClaves(ul, [t(1, "A"), t(3, "C")]);
    expect(ul.children).toHaveLength(2);
    expect(ul.children[0]).toBe(n1);
    expect(ul.children[1]).toBe(n3);
  });

  test("actualiza texto y clase en el mismo nodo", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A")]);
    const n1 = ul.children[0];
    renderConClaves(ul, [t(1, "A editada", true)]);
    expect(ul.children[0]).toBe(n1);
    expect(n1.textContent).toBe("A editada");
    expect(n1.classList.contains("hecha")).toBe(true);
    renderConClaves(ul, [t(1, "A editada", false)]);
    expect(n1.classList.contains("hecha")).toBe(false);
  });

  test("conserva lo que no depende del estado (listeners y propiedades)", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A"), t(2, "B")]);
    let clics = 0;
    ul.children[1].addEventListener("click", () => clics++);
    renderConClaves(ul, [t(2, "B"), t(1, "A")]);
    expect(ul.children[0].listeners).toHaveLength(1);
    expect(clics).toBe(0);
  });

  test("con una lista vacía deja el ul vacío", () => {
    const ul = new Element("ul");
    renderConClaves(ul, [t(1, "A")]);
    renderConClaves(ul, []);
    expect(ul.children).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/claves.js": `export function renderConClaves(ul, tareas) {
  const porClave = new Map();
  for (const li of [...ul.children]) porClave.set(li.dataset.id, li);

  const vivas = new Set(tareas.map((t) => String(t.id)));
  for (const [clave, li] of porClave) {
    if (!vivas.has(clave)) li.remove();
  }

  for (const t of tareas) {
    const clave = String(t.id);
    let li = porClave.get(clave);
    if (!li) {
      li = document.createElement("li");
      li.dataset.id = clave;
    }
    if (li.textContent !== t.texto) li.textContent = t.texto;
    li.classList.toggle("hecha", Boolean(t.hecha));
    ul.append(li);
  }
}
`,
  },
  hints: [
    "Antes de tocar nada, construye un Map de clave a nodo con los li que ya hay: es el equivalente a \"las keys\" de React.",
    "Quita los nodos cuya clave ya no está en la lista nueva; para el resto, busca el nodo en el Map y solo crea uno si no existe.",
    "ul.append(li) con un nodo que ya está dentro lo mueve (no lo copia), así que recorrer las tareas en orden y hacer append de cada nodo deja el orden correcto sin recrear nada.",
    "Usa classList.toggle(\"hecha\", Boolean(t.hecha)) con el segundo argumento para fijar el estado en vez de invertirlo.",
  ],
};

const storeMinimo: ExerciseDef = {
  id: "ui-store-minimo",
  title: "Un store mínimo que no re-renderiza sin cambios",
  concepts: ["dom.render-desde-estado", "js.inmutabilidad"],
  instructions:
    "createStore(inicial) devuelve { getState, setState, subscribe }. setState recibe una función que calcula el estado siguiente a partir del actual: setState((estado) => nuevoEstado). Si el resultado es el mismo objeto (comparado con Object.is), no se guarda nada ni se avisa a nadie; si es distinto, se guarda y se llama a cada suscriptor con el estado nuevo. subscribe(fn) registra fn y devuelve una función que la desuscribe. Ahora avisa a los suscriptores en cada setState, aunque no haya cambiado nada.",
  starter: {
    "/store.js": `export function createStore(inicial) {
  let estado = inicial;
  const suscriptores = new Set();

  return {
    getState() {
      return estado;
    },
    setState(actualizar) {
      estado = actualizar(estado);
      for (const fn of suscriptores) fn(estado);
    },
    subscribe(fn) {
      suscriptores.add(fn);
      return () => suscriptores.delete(fn);
    },
  };
}
`,
  },
  tests: {
    "/store.test.js": `import { createStore } from "./store";

describe("createStore", () => {
  test("getState devuelve el estado inicial", () => {
    const inicial = { n: 0 };
    expect(createStore(inicial).getState()).toBe(inicial);
  });

  test("setState guarda el estado nuevo y avisa con él", () => {
    const store = createStore({ n: 0 });
    const vistos = [];
    store.subscribe((e) => vistos.push(e.n));
    store.setState((e) => ({ ...e, n: e.n + 1 }));
    store.setState((e) => ({ ...e, n: e.n + 1 }));
    expect(store.getState().n).toBe(2);
    expect(vistos).toEqual([1, 2]);
  });

  test("si la referencia no cambia no avisa a nadie", () => {
    const store = createStore({ items: [] });
    let avisos = 0;
    store.subscribe(() => avisos++);
    store.setState((e) => e);
    expect(avisos).toBe(0);
  });

  test("mutar y devolver el mismo objeto tampoco avisa (por eso se exige inmutabilidad)", () => {
    const store = createStore({ items: [] });
    let avisos = 0;
    store.subscribe(() => avisos++);
    store.setState((e) => {
      e.items.push("a");
      return e;
    });
    expect(avisos).toBe(0);
    store.setState((e) => ({ ...e, items: [...e.items, "b"] }));
    expect(avisos).toBe(1);
    expect(store.getState().items).toEqual(["a", "b"]);
  });

  test("avisa a todos los suscriptores", () => {
    const store = createStore(0);
    const a = [];
    const b = [];
    store.subscribe((e) => a.push(e));
    store.subscribe((e) => b.push(e));
    store.setState((e) => e + 1);
    expect(a).toEqual([1]);
    expect(b).toEqual([1]);
  });

  test("subscribe devuelve una función para desuscribirse", () => {
    const store = createStore(0);
    const vistos = [];
    const baja = store.subscribe((e) => vistos.push(e));
    store.setState((e) => e + 1);
    baja();
    store.setState((e) => e + 1);
    expect(vistos).toEqual([1]);
    expect(store.getState()).toBe(2);
  });

  test("NaN no cuenta como cambio (Object.is)", () => {
    const store = createStore(NaN);
    let avisos = 0;
    store.subscribe(() => avisos++);
    store.setState(() => NaN);
    expect(avisos).toBe(0);
  });
});
`,
  },
  solution: {
    "/store.js": `export function createStore(inicial) {
  let estado = inicial;
  const suscriptores = new Set();

  return {
    getState() {
      return estado;
    },
    setState(actualizar) {
      const siguiente = actualizar(estado);
      if (Object.is(siguiente, estado)) return;
      estado = siguiente;
      for (const fn of [...suscriptores]) fn(estado);
    },
    subscribe(fn) {
      suscriptores.add(fn);
      return () => {
        suscriptores.delete(fn);
      };
    },
  };
}
`,
  },
  hints: [
    "Calcula el estado siguiente en una variable antes de asignarlo, para poder compararlo con el actual.",
    "Object.is(a, b) compara por referencia para objetos (y trata NaN como igual a NaN). Si son iguales, return sin avisar a nadie.",
    "Guarda los suscriptores en un Set: add para suscribir y delete dentro de la función que devuelve subscribe.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  reductorTareas,
  renderDesdeEstado,
  renderConClaves,
  storeMinimo,
];
