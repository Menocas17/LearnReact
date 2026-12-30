import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

const comentariosSeguros: ExerciseDef = {
  id: "dom-comentarios-seguros",
  title: "Pintar comentarios sin interpretar nada",
  concepts: ["dom.manipulacion", "dom.arbol"],
  instructions:
    "pintarComentarios(lista, comentarios) debe dejar en la lista un <li> con la clase \"comentario\" por cada comentario { autor, texto }, con el texto exactamente \"autor: texto\". Si la lista ya tenía contenido, se reemplaza (no se acumulan llamadas). Ahora usa innerHTML y por eso el texto de un usuario se interpreta como HTML: construye los nodos con document.createElement y textContent. Los tests instalan un mini document global.",
  starter: {
    "/comentarios.js": `export function pintarComentarios(lista, comentarios) {
  lista.innerHTML = "";
  for (const c of comentarios) {
    lista.innerHTML += "<li class='comentario'>" + c.autor + ": " + c.texto + "</li>";
  }
}
`,
  },
  tests: {
    ...dom,
    "/comentarios.test.js": `import { Element, document } from "./mini-dom";
import { pintarComentarios } from "./comentarios";

globalThis.document = document;

const ataque = "<img src=x onerror=alert(1)>";

describe("pintarComentarios", () => {
  test("crea un li por comentario con el texto autor: texto", () => {
    const lista = new Element("ul");
    pintarComentarios(lista, [
      { autor: "Ana", texto: "Hola" },
      { autor: "Luis", texto: "Buen artículo" },
    ]);
    expect(lista.children).toHaveLength(2);
    expect(lista.children[0].tagName).toBe("LI");
    expect(lista.children[0].classList.contains("comentario")).toBe(true);
    expect(lista.children[0].textContent).toBe("Ana: Hola");
    expect(lista.children[1].textContent).toBe("Luis: Buen artículo");
  });

  test("el texto de un usuario no se interpreta como HTML", () => {
    const lista = new Element("ul");
    pintarComentarios(lista, [{ autor: "Eve", texto: ataque }]);
    expect(lista.children).toHaveLength(1);
    expect(lista.children[0].textContent).toBe("Eve: " + ataque);
    expect(lista.innerHTML).not.toContain("<img");
  });

  test("al llamar de nuevo reemplaza el contenido", () => {
    const lista = new Element("ul");
    pintarComentarios(lista, [{ autor: "Ana", texto: "1" }, { autor: "Ana", texto: "2" }]);
    pintarComentarios(lista, [{ autor: "Luis", texto: "3" }]);
    expect(lista.children).toHaveLength(1);
    expect(lista.children[0].textContent).toBe("Luis: 3");
  });

  test("con una lista vacía deja la lista vacía", () => {
    const lista = new Element("ul");
    pintarComentarios(lista, [{ autor: "Ana", texto: "1" }]);
    pintarComentarios(lista, []);
    expect(lista.children).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/comentarios.js": `export function pintarComentarios(lista, comentarios) {
  lista.replaceChildren();
  for (const c of comentarios) {
    const li = document.createElement("li");
    li.className = "comentario";
    li.textContent = c.autor + ": " + c.texto;
    lista.append(li);
  }
}
`,
  },
  hints: [
    "innerHTML parsea el texto como HTML: cualquier cosa que escriba el usuario puede convertirse en elementos. textContent pone texto puro.",
    "Crea cada <li> con document.createElement(\"li\"), ponle la clase y el textContent, y cuélgalo con lista.append(li).",
    "Para vaciar la lista sin tocar innerHTML puedes usar lista.replaceChildren() o asignar textContent = \"\".",
  ],
};

const quitarMarcados: ExerciseDef = {
  id: "dom-quitar-marcados",
  title: "Borrar los marcados (todos)",
  concepts: ["dom.arbol", "dom.manipulacion"],
  instructions:
    "borrarMarcados(lista) debe eliminar de la lista todos los hijos con la clase \"marcado\" y dejar los demás en su orden. Con el bucle actual, children es una colección viva: al quitar un elemento los siguientes se desplazan y se salta alguno. Arréglalo recorriendo una foto de los elementos.",
  starter: {
    "/borrar.js": `export function borrarMarcados(lista) {
  for (let i = 0; i < lista.children.length; i++) {
    if (lista.children[i].classList.contains("marcado")) {
      lista.children[i].remove();
    }
  }
}
`,
  },
  tests: {
    ...dom,
    "/borrar.test.js": `import { h } from "./mini-dom";
import { borrarMarcados } from "./borrar";

const ids = (lista) => lista.children.map((c) => c.id);

describe("borrarMarcados", () => {
  test("elimina todos los marcados aunque estén seguidos", () => {
    const lista = h("ul", {},
      h("li", { id: "a", className: "marcado" }),
      h("li", { id: "b", className: "marcado" }),
      h("li", { id: "c", className: "marcado" }),
      h("li", { id: "d", className: "marcado" }),
      h("li", { id: "e" }),
      h("li", { id: "f" }),
    );
    borrarMarcados(lista);
    expect(ids(lista)).toEqual(["e", "f"]);
  });

  test("conserva el orden de los que quedan", () => {
    const lista = h("ul", {},
      h("li", { id: "a" }),
      h("li", { id: "b", className: "marcado" }),
      h("li", { id: "c" }),
      h("li", { id: "d", className: "marcado" }),
      h("li", { id: "e" }),
    );
    borrarMarcados(lista);
    expect(ids(lista)).toEqual(["a", "c", "e"]);
  });

  test("sin marcados no cambia nada", () => {
    const lista = h("ul", {}, h("li", { id: "a" }), h("li", { id: "b" }));
    borrarMarcados(lista);
    expect(ids(lista)).toEqual(["a", "b"]);
  });

  test("con todos marcados deja la lista vacía", () => {
    const lista = h("ul", {}, h("li", { className: "marcado" }), h("li", { className: "marcado" }));
    borrarMarcados(lista);
    expect(lista.children).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/borrar.js": `export function borrarMarcados(lista) {
  for (const li of [...lista.children]) {
    if (li.classList.contains("marcado")) li.remove();
  }
}
`,
  },
  hints: [
    "lista.children se recalcula cada vez que lo lees: al quitar el elemento i, el que era i + 1 pasa a ocupar el índice i y el bucle lo salta.",
    "Recorre una copia: [...lista.children] es un array nuevo que no cambia mientras quitas nodos.",
  ],
};

const ordenarLista: ExerciseDef = {
  id: "dom-ordenar-lista",
  title: "Ordenar una lista moviendo nodos",
  concepts: ["dom.manipulacion", "dom.arbol"],
  instructions:
    "ordenarLista(ul) debe dejar los <li> ordenados alfabéticamente por su textContent (con localeCompare), reutilizando los mismos nodos: no se crean ni se destruyen elementos, solo se mueven (conservan su id, su dataset y cualquier listener). Ahora recrea los nodos y por eso se pierde todo lo que no sea el texto.",
  starter: {
    "/ordenar.js": `export function ordenarLista(ul) {
  const textos = [...ul.children].map((li) => li.textContent).sort();
  ul.textContent = "";
  for (const texto of textos) {
    const li = document.createElement("li");
    li.textContent = texto;
    ul.append(li);
  }
}
`,
  },
  tests: {
    ...dom,
    "/ordenar.test.js": `import { h, document } from "./mini-dom";
import { ordenarLista } from "./ordenar";

globalThis.document = document;

describe("ordenarLista", () => {
  test("ordena alfabéticamente por texto", () => {
    const ul = h("ul", {},
      h("li", { text: "pera" }),
      h("li", { text: "manzana" }),
      h("li", { text: "cereza" }),
    );
    ordenarLista(ul);
    expect(ul.children.map((li) => li.textContent)).toEqual(["cereza", "manzana", "pera"]);
  });

  test("reutiliza los mismos nodos", () => {
    const pera = h("li", { id: "pera", text: "pera", dataset: { id: "3" } });
    const manzana = h("li", { id: "manzana", text: "manzana", dataset: { id: "1" } });
    const ul = h("ul", {}, pera, manzana);
    ordenarLista(ul);
    expect(ul.children[0]).toBe(manzana);
    expect(ul.children[1]).toBe(pera);
    expect(ul.children[0].dataset.id).toBe("1");
  });

  test("no deja nodos duplicados ni perdidos", () => {
    const ul = h("ul", {}, h("li", { text: "b" }), h("li", { text: "a" }), h("li", { text: "c" }));
    ordenarLista(ul);
    expect(ul.children).toHaveLength(3);
  });

  test("con una lista vacía no hace nada", () => {
    const ul = h("ul", {});
    ordenarLista(ul);
    expect(ul.children).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/ordenar.js": `export function ordenarLista(ul) {
  const ordenados = [...ul.children].sort((a, b) => a.textContent.localeCompare(b.textContent));
  for (const li of ordenados) ul.append(li);
}
`,
  },
  hints: [
    "Un nodo solo puede tener un padre: si lo vuelves a colgar con append, se mueve. No necesitas borrar nada antes.",
    "Copia los hijos a un array, ordénalo con sort y recórrelo haciendo ul.append(li) en ese orden.",
  ],
};

const recorrerArbol: ExerciseDef = {
  id: "dom-recorrer-arbol",
  title: "Recorrer el árbol a mano",
  concepts: ["dom.arbol"],
  instructions:
    "Implementa contarPorEtiqueta(raiz), que devuelve un objeto { TAG: cantidad } contando la raíz y todos sus descendientes (por ejemplo { UL: 1, LI: 3 }), y rutaHasta(el), que devuelve las etiquetas desde el ancestro más alto hasta el propio elemento, unidas por \" > \" (por ejemplo \"DIV > UL > LI\"). Usa children y parentNode.",
  starter: {
    "/arbol.js": `export function contarPorEtiqueta(raiz) {
  // Tu código aquí
  return {};
}

export function rutaHasta(el) {
  // Tu código aquí
  return "";
}
`,
  },
  tests: {
    ...dom,
    "/arbol.test.js": `import { h } from "./mini-dom";
import { contarPorEtiqueta, rutaHasta } from "./arbol";

function crearArbol() {
  const li1 = h("li", { id: "uno" });
  const li2 = h("li", { id: "dos" });
  const li3 = h("li", { id: "tres" });
  const ul = h("ul", {}, li1, li2, h("li", {}, li3));
  const raiz = h("div", {}, h("p", {}), ul);
  return { raiz, li1, li3, ul };
}

describe("contarPorEtiqueta", () => {
  test("cuenta la raíz y todos los descendientes", () => {
    const { raiz } = crearArbol();
    expect(contarPorEtiqueta(raiz)).toEqual({ DIV: 1, P: 1, UL: 1, LI: 4 });
  });

  test("un elemento sin hijos se cuenta a sí mismo", () => {
    expect(contarPorEtiqueta(h("span", {}))).toEqual({ SPAN: 1 });
  });
});

describe("rutaHasta", () => {
  test("lista los ancestros hasta el elemento", () => {
    const { li3 } = crearArbol();
    expect(rutaHasta(li3)).toBe("DIV > UL > LI > LI");
  });

  test("el elemento raíz es solo su etiqueta", () => {
    const { raiz } = crearArbol();
    expect(rutaHasta(raiz)).toBe("DIV");
  });
});
`,
  },
  solution: {
    "/arbol.js": `export function contarPorEtiqueta(raiz) {
  const cuentas = {};
  const visitar = (nodo) => {
    cuentas[nodo.tagName] = (cuentas[nodo.tagName] ?? 0) + 1;
    for (const hijo of nodo.children) visitar(hijo);
  };
  visitar(raiz);
  return cuentas;
}

export function rutaHasta(el) {
  const tags = [];
  for (let nodo = el; nodo; nodo = nodo.parentNode) {
    tags.unshift(nodo.tagName);
  }
  return tags.join(" > ");
}
`,
  },
  hints: [
    "Recorre el árbol con una función recursiva: cuenta el nodo actual y se llama a sí misma con cada elemento de children.",
    "Para subir, repite nodo = nodo.parentNode hasta que sea null y ve añadiendo cada tagName al principio del array.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  comentariosSeguros,
  quitarMarcados,
  ordenarLista,
  recorrerArbol,
];
