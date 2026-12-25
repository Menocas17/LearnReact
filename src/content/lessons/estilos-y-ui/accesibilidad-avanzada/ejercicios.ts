import type { ExerciseDef } from "@/content/types";

const foco: ExerciseDef = {
  id: "a11yav-gestor-de-foco",
  title: "Devolver el foco al cerrar un diálogo",
  concepts: ["a11y.avanzada"],
  instructions:
    "El runner no simula el foco real del navegador, así que modelas la regla con una función. Implementa crearGestorDeFoco({ existe }), donde existe(elemento) dice si un elemento sigue en el documento. Devuelve un objeto con tres métodos. abrir(invocador, destino) guarda el invocador en una pila y devuelve destino (el elemento dentro del diálogo que recibe el foco); si destino es null o undefined lanza un Error con el mensaje \"Un diálogo necesita un destino de foco inicial\" y no guarda nada. cerrar(respaldo) saca el último invocador de la pila y devuelve a quién hay que devolver el foco: el invocador si existe(invocador) es true y, si ya no está en el documento, el respaldo (por ejemplo el título de la página); si no hay ningún diálogo abierto lanza un Error con el mensaje \"No hay ningún diálogo abierto\". abiertos() devuelve cuántos diálogos hay abiertos. Los diálogos anidados se cierran en orden inverso (el último en abrirse es el primero en cerrarse). Es una simplificación: el navegador real, el árbol de elementos y la restauración nativa de <dialog> no se modelan.",
  starter: {
    "/foco.js": `export function crearGestorDeFoco({ existe }) {
  const pila = [];
  return {
    abrir(invocador, destino) {
      pila.push(invocador);
      return destino;
    },
    cerrar(respaldo) {
      pila.pop();
      return respaldo;
    },
    abiertos() {
      return pila.length;
    },
  };
}
`,
  },
  tests: {
    "/foco.test.js": `import { crearGestorDeFoco } from "./foco";

const activos = new Set(["botonEliminar", "botonEditar", "titulo", "campo", "campo2"]);
const existe = (el) => activos.has(el);

describe("crearGestorDeFoco", () => {
  beforeEach(() => {
    activos.clear();
    for (const id of ["botonEliminar", "botonEditar", "titulo", "campo", "campo2"]) activos.add(id);
  });

  test("abrir devuelve el destino inicial dentro del diálogo", () => {
    const g = crearGestorDeFoco({ existe });
    expect(g.abrir("botonEliminar", "campo")).toBe("campo");
    expect(g.abiertos()).toBe(1);
  });

  test("cerrar devuelve el foco al invocador", () => {
    const g = crearGestorDeFoco({ existe });
    g.abrir("botonEliminar", "campo");
    expect(g.cerrar("titulo")).toBe("botonEliminar");
    expect(g.abiertos()).toBe(0);
  });

  test("si el invocador ya no está en el documento se usa el respaldo", () => {
    const g = crearGestorDeFoco({ existe });
    g.abrir("botonEliminar", "campo");
    activos.delete("botonEliminar");
    expect(g.cerrar("titulo")).toBe("titulo");
    expect(g.abiertos()).toBe(0);
  });

  test("los diálogos anidados se cierran en orden inverso", () => {
    const g = crearGestorDeFoco({ existe });
    g.abrir("botonEliminar", "campo");
    g.abrir("botonEditar", "campo2");
    expect(g.abiertos()).toBe(2);
    expect(g.cerrar("titulo")).toBe("botonEditar");
    expect(g.cerrar("titulo")).toBe("botonEliminar");
  });

  test("un diálogo sin destino inicial es un error y no se apila", () => {
    const g = crearGestorDeFoco({ existe });
    expect(() => g.abrir("botonEliminar", null)).toThrow("Un diálogo necesita un destino de foco inicial");
    expect(() => g.abrir("botonEliminar", undefined)).toThrow("Un diálogo necesita un destino de foco inicial");
    expect(g.abiertos()).toBe(0);
  });

  test("cerrar sin diálogo abierto es un error", () => {
    const g = crearGestorDeFoco({ existe });
    expect(() => g.cerrar("titulo")).toThrow("No hay ningún diálogo abierto");
  });
});
`,
  },
  solution: {
    "/foco.js": `export function crearGestorDeFoco({ existe }) {
  const pila = [];
  return {
    abrir(invocador, destino) {
      if (destino == null) throw new Error("Un diálogo necesita un destino de foco inicial");
      pila.push(invocador);
      return destino;
    },
    cerrar(respaldo) {
      if (pila.length === 0) throw new Error("No hay ningún diálogo abierto");
      const invocador = pila.pop();
      return existe(invocador) ? invocador : respaldo;
    },
    abiertos() {
      return pila.length;
    },
  };
}
`,
  },
  hints: [
    "La pila guarda los invocadores: push al abrir, pop al cerrar.",
    "Al cerrar, comprueba con existe(invocador) antes de devolverlo.",
    "Valida destino == null antes de apilar, para no dejar la pila a medias.",
  ],
};

const roving: ExerciseDef = {
  id: "a11yav-teclado-roving",
  title: "Pestañas con roving tabindex",
  concepts: ["a11y.avanzada"],
  instructions:
    "Un grupo de pestañas (role=\"tablist\") ocupa una sola parada del Tab; dentro, se navega con las flechas. Implementa dos funciones. tabindices(activo, total) devuelve un array de longitud total con 0 en la posición activa y -1 en las demás (roving tabindex). teclaTab(tecla, indice, total, orientacion = \"horizontal\") devuelve el nuevo índice según la tecla pulsada, o null si el grupo no gestiona esa tecla. En horizontal: ArrowRight avanza y ArrowLeft retrocede, con vuelta al otro extremo en los límites. En vertical: ArrowDown avanza y ArrowUp retrocede, también con vuelta. En ambas orientaciones, Home va al primero (0) y End al último (total - 1). Con cualquier otra tecla (incluida Tab, que el navegador gestiona fuera del grupo) devuelve null, y también devuelve null para las flechas de la otra orientación. Es un modelo de la lógica del patrón de pestañas de la guía APG del W3C: no toca el DOM.",
  starter: {
    "/tabs.js": `export function tabindices(activo, total) {
  return Array.from({ length: total }, () => 0);
}

export function teclaTab(tecla, indice, total, orientacion = "horizontal") {
  if (tecla === "ArrowRight") return indice + 1;
  if (tecla === "ArrowLeft") return indice - 1;
  return null;
}
`,
  },
  tests: {
    "/tabs.test.js": `import { tabindices, teclaTab } from "./tabs";

describe("tabindices", () => {
  test("solo la pestaña activa está en la secuencia del Tab", () => {
    expect(tabindices(1, 3)).toEqual([-1, 0, -1]);
    expect(tabindices(0, 1)).toEqual([0]);
    expect(tabindices(3, 4)).toEqual([-1, -1, -1, 0]);
  });
});

describe("teclaTab horizontal", () => {
  test("las flechas avanzan y retroceden", () => {
    expect(teclaTab("ArrowRight", 0, 4)).toBe(1);
    expect(teclaTab("ArrowLeft", 2, 4)).toBe(1);
  });

  test("dan la vuelta en los extremos", () => {
    expect(teclaTab("ArrowRight", 3, 4)).toBe(0);
    expect(teclaTab("ArrowLeft", 0, 4)).toBe(3);
  });

  test("Home y End saltan a los extremos", () => {
    expect(teclaTab("Home", 2, 4)).toBe(0);
    expect(teclaTab("End", 1, 4)).toBe(3);
  });

  test("las teclas que no gestiona devuelven null", () => {
    expect(teclaTab("Tab", 1, 4)).toBeNull();
    expect(teclaTab("a", 1, 4)).toBeNull();
    expect(teclaTab("ArrowDown", 1, 4)).toBeNull();
    expect(teclaTab("ArrowUp", 1, 4)).toBeNull();
  });
});

describe("teclaTab vertical", () => {
  test("usa Arriba y Abajo, con vuelta", () => {
    expect(teclaTab("ArrowDown", 0, 3, "vertical")).toBe(1);
    expect(teclaTab("ArrowDown", 2, 3, "vertical")).toBe(0);
    expect(teclaTab("ArrowUp", 0, 3, "vertical")).toBe(2);
    expect(teclaTab("ArrowUp", 2, 3, "vertical")).toBe(1);
  });

  test("ignora las flechas horizontales y conserva Home y End", () => {
    expect(teclaTab("ArrowRight", 0, 3, "vertical")).toBeNull();
    expect(teclaTab("ArrowLeft", 1, 3, "vertical")).toBeNull();
    expect(teclaTab("Home", 2, 3, "vertical")).toBe(0);
    expect(teclaTab("End", 0, 3, "vertical")).toBe(2);
  });
});
`,
  },
  solution: {
    "/tabs.js": `export function tabindices(activo, total) {
  return Array.from({ length: total }, (_, i) => (i === activo ? 0 : -1));
}

export function teclaTab(tecla, indice, total, orientacion = "horizontal") {
  const [siguiente, anterior] = orientacion === "vertical" ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
  if (tecla === siguiente) return (indice + 1) % total;
  if (tecla === anterior) return (indice - 1 + total) % total;
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  return null;
}
`,
  },
  hints: [
    "Para la vuelta usa el resto: (indice + 1) % total y (indice - 1 + total) % total.",
    "En JavaScript, -1 % 4 vale -1: por eso al retroceder se suma total antes del resto.",
    "Elige el par de flechas según la orientación y compáralo con la tecla.",
  ],
};

const tipos: ExerciseDef = {
  id: "a11yav-boton-icono-tipos",
  title: "Un botón de icono siempre con nombre",
  language: "ts",
  concepts: ["a11y.avanzada"],
  instructions:
    "Un botón que solo muestra un icono no tiene texto: su nombre accesible tiene que venir de aria-label o de aria-labelledby. Ahora mismo IconButtonProps deja ambos opcionales y el compilador acepta un botón sin nombre. Cambia el tipo para que sea obligatorio al menos uno de los dos: aria-label (string) o aria-labelledby (string), pudiendo darse también los dos. icono y onClick siguen siendo obligatorios. Un botón sin ninguno de los dos debe dar el error TS2322 al asignarlo a IconButtonProps. No uses any ni unknown. Los .tsx no se comprueban en el sandbox, así que el ejercicio usa solo .ts.",
  starter: {
    "/props.ts": `export type IconButtonProps = {
  icono: string;
  onClick: () => void;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

export function describir(props: IconButtonProps): string {
  return props["aria-labelledby"] ?? props["aria-label"] ?? "";
}
`,
  },
  tests: {
    "/props.test.ts": `import { describir } from "./props";

const base = \`import type { IconButtonProps } from "./props";
const noop = () => {};
\`;

test("el código del alumno no usa any ni unknown", () => {
  const texto = Object.values(studentFiles()).join("\\n");
  expect(texto).not.toMatch(/\\b(any|unknown)\\b/);
});

test("con aria-label compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": base + \`const a: IconButtonProps = { icono: "x", onClick: noop, "aria-label": "Cerrar" };\`,
  });
});

test("con aria-labelledby compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": base + \`const a: IconButtonProps = { icono: "x", onClick: noop, "aria-labelledby": "titulo" };\`,
  });
});

test("con los dos compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": base + \`const a: IconButtonProps = { icono: "x", onClick: noop, "aria-label": "Cerrar", "aria-labelledby": "titulo" };\`,
  });
});

test("sin ninguno de los dos da TS2322", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": base + \`const a: IconButtonProps = { icono: "x", onClick: noop };\`,
    },
    2322,
  );
});

test("icono y onClick siguen siendo obligatorios", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": base + \`const a: IconButtonProps = { "aria-label": "Cerrar", onClick: noop };\`,
    },
    2322,
  );
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": base + \`const a: IconButtonProps = { "aria-label": "Cerrar", icono: "x" };\`,
    },
    2322,
  );
});

test("describir sigue funcionando", () => {
  expect(describir({ icono: "x", onClick: () => {}, "aria-label": "Cerrar" })).toBe("Cerrar");
  expect(describir({ icono: "x", onClick: () => {}, "aria-labelledby": "t" })).toBe("t");
});
`,
  },
  solution: {
    "/props.ts": `type Base = {
  icono: string;
  onClick: () => void;
};

type ConNombre =
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-labelledby": string; "aria-label"?: string };

export type IconButtonProps = Base & ConNombre;

export function describir(props: IconButtonProps): string {
  return props["aria-labelledby"] ?? props["aria-label"] ?? "";
}
`,
  },
  hints: [
    "Necesitas una unión: una rama exige aria-label y la otra aria-labelledby.",
    "En cada rama deja la otra propiedad como opcional para que se puedan dar las dos.",
    "Combina la parte común (icono y onClick) con la unión mediante una intersección.",
  ],
};

const auditor: ExerciseDef = {
  id: "a11yav-mini-auditor",
  title: "Un mini axe: nombre accesible y reglas básicas",
  concepts: ["a11y.avanzada"],
  instructions:
    "axe-core no se puede ejecutar en el sandbox del runner, así que modelas una pequeña parte de su comportamiento con tu propio código (es una simplificación, no es axe). Un nodo es { tag, attrs, hijos }, donde attrs es un objeto (puede faltar) e hijos es un array de nodos o de cadenas de texto (puede faltar). Implementa nombreAccesible(nodo, raiz) y auditar(raiz). nombreAccesible sigue este orden y devuelve la primera cadena no vacía tras recortar espacios: (1) aria-labelledby: ids separados por espacios; se busca cada id en el árbol de raiz (atributo id) y se concatenan sus textos con un espacio; (2) aria-label; (3) el contenido: el texto de los descendientes unido y con espacios normalizados, donde un img aporta su alt y un descendiente con aria-hidden=\"true\" no aporta nada; (4) el atributo title. Si no hay nada, devuelve \"\". auditar(raiz) recorre todo el árbol y devuelve un array de { regla, tag } con estas reglas: \"image-alt\" para un img que no tiene el atributo alt (alt=\"\" es válido) ni role=\"presentation\"; \"button-name\" para un button sin nombre accesible; \"link-name\" para un a con href sin nombre accesible; \"aria-hidden-focus\" para cualquier elemento enfocable dentro de un ancestro con aria-hidden=\"true\" (o con él mismo) que sea tabulable: button no disabled, a con href, input no disabled, o cualquier elemento con tabindex, siempre que su tabindex no sea -1. Los resultados salen en el orden del recorrido en profundidad (primero el nodo, luego sus hijos). Un div con onClick, un modal sin foco y un contraste bajo NO se detectan: este modelo (y axe en jsdom) no los ve.",
  starter: {
    "/auditor.js": `export function nombreAccesible(nodo, raiz) {
  return "";
}

export function auditar(raiz) {
  return [];
}
`,
  },
  tests: {
    "/auditor.test.js": `import { nombreAccesible, auditar } from "./auditor";

const el = (tag, attrs = {}, hijos = []) => ({ tag, attrs, hijos });

describe("nombreAccesible", () => {
  test("aria-labelledby manda sobre aria-label y el contenido", () => {
    const titulo = el("span", { id: "t" }, ["Eliminar proyecto"]);
    const boton = el("button", { "aria-labelledby": "t", "aria-label": "Cerrar" }, ["X"]);
    const raiz = el("main", {}, [titulo, boton]);
    expect(nombreAccesible(boton, raiz)).toBe("Eliminar proyecto");
  });

  test("aria-labelledby admite varios ids", () => {
    const a = el("span", { id: "a" }, ["Borrar"]);
    const b = el("span", { id: "b" }, ["tarea"]);
    const boton = el("button", { "aria-labelledby": "a b" });
    expect(nombreAccesible(boton, el("div", {}, [a, b, boton]))).toBe("Borrar tarea");
  });

  test("aria-label manda sobre el contenido; uno vacío se ignora", () => {
    expect(nombreAccesible(el("button", { "aria-label": "Cerrar" }, ["X"]))).toBe("Cerrar");
    expect(nombreAccesible(el("button", { "aria-label": "  " }, ["Hola"]))).toBe("Hola");
  });

  test("el contenido suma textos y el alt de las imágenes", () => {
    const boton = el("button", {}, [el("img", { alt: "Guardar" }), " ahora"]);
    expect(nombreAccesible(boton)).toBe("Guardar ahora");
  });

  test("el contenido aria-hidden no cuenta", () => {
    const boton = el("button", {}, ["Texto ", el("svg", { "aria-hidden": "true" }, ["decoración"])]);
    expect(nombreAccesible(boton)).toBe("Texto");
  });

  test("title es el último recurso", () => {
    expect(nombreAccesible(el("button", { title: "Ayuda" }))).toBe("Ayuda");
    expect(nombreAccesible(el("button", { title: "Ayuda" }, ["?"]))).toBe("?");
    expect(nombreAccesible(el("button"))).toBe("");
  });
});

describe("auditar", () => {
  const reglas = (raiz) => auditar(raiz).map((p) => p.regla);

  test("image-alt: falta el atributo, no el valor vacío", () => {
    expect(reglas(el("main", {}, [el("img", { src: "a.png" })]))).toEqual(["image-alt"]);
    expect(reglas(el("main", {}, [el("img", { src: "a.png", alt: "" })]))).toEqual([]);
    expect(reglas(el("main", {}, [el("img", { role: "presentation" })]))).toEqual([]);
  });

  test("button-name y link-name", () => {
    const raiz = el("main", {}, [
      el("button"),
      el("button", { "aria-label": "Cerrar" }),
      el("a", { href: "/x" }),
      el("a", { href: "/x" }, ["Inicio"]),
      el("a", {}),
    ]);
    expect(auditar(raiz)).toEqual([
      { regla: "button-name", tag: "button" },
      { regla: "link-name", tag: "a" },
    ]);
  });

  test("un botón con solo un img con alt vacío no tiene nombre", () => {
    expect(reglas(el("main", {}, [el("button", {}, [el("img", { alt: "" })])]))).toEqual(["button-name"]);
  });

  test("un img sin alt no aporta nombre", () => {
    expect(nombreAccesible(el("button", {}, [el("img", { src: "a.png" })]))).toBe("");
  });

  test("aria-hidden-focus: enfocables dentro de aria-hidden", () => {
    const oculto = el("div", { "aria-hidden": "true" }, [
      el("button", {}, ["Ok"]),
      el("a", { href: "/x" }, ["x"]),
      el("input", {}),
      el("div", { tabindex: "0" }, ["x"]),
      el("button", { tabindex: "-1" }, ["fuera del Tab"]),
      el("button", { disabled: true }, ["deshabilitado"]),
      el("span", {}, ["texto"]),
    ]);
    expect(auditar(el("main", {}, [oculto])).map((p) => p.tag)).toEqual(["button", "a", "input", "div"]);
    expect(reglas(el("main", {}, [oculto])).every((r) => r === "aria-hidden-focus")).toBe(true);
  });

  test("el propio elemento con aria-hidden también cuenta", () => {
    expect(reglas(el("main", {}, [el("button", { "aria-hidden": "true" }, ["x"])]))).toEqual(["aria-hidden-focus"]);
  });

  test("lo que no se ve: div con onClick, modal sin foco, contraste", () => {
    const raiz = el("main", {}, [
      el("div", { onClick: "borrar()" }, ["Eliminar"]),
      el("div", { role: "dialog", "aria-modal": "true", "aria-label": "Aviso" }, [el("button", {}, ["Cerrar"])]),
      el("p", { style: "color:#ccc;background:#fff" }, ["gris claro"]),
    ]);
    expect(auditar(raiz)).toEqual([]);
  });

  test("el orden es el del recorrido en profundidad", () => {
    const raiz = el("main", {}, [el("section", {}, [el("img", {})]), el("button")]);
    expect(reglas(raiz)).toEqual(["image-alt", "button-name"]);
  });
});
`,
  },
  solution: {
    "/auditor.js": `const hijosDe = (nodo) => (typeof nodo === "string" ? [] : nodo.hijos ?? []);
const atributos = (nodo) => nodo.attrs ?? {};

function buscarPorId(raiz, id) {
  if (typeof raiz === "string") return null;
  if (atributos(raiz).id === id) return raiz;
  for (const h of hijosDe(raiz)) {
    const r = buscarPorId(h, id);
    if (r) return r;
  }
  return null;
}

function texto(nodo) {
  if (typeof nodo === "string") return nodo;
  const attrs = atributos(nodo);
  if (attrs["aria-hidden"] === "true") return "";
  if (nodo.tag === "img") return attrs.alt ?? "";
  return hijosDe(nodo).map(texto).join("");
}

const limpiar = (s) => s.replace(/\\s+/g, " ").trim();

export function nombreAccesible(nodo, raiz = nodo) {
  const attrs = atributos(nodo);
  if (attrs["aria-labelledby"]) {
    const nombre = limpiar(
      attrs["aria-labelledby"]
        .split(/\\s+/)
        .map((id) => buscarPorId(raiz, id))
        .filter(Boolean)
        .map((n) => texto({ ...n, attrs: { ...atributos(n), "aria-hidden": undefined } }))
        .join(" "),
    );
    if (nombre) return nombre;
  }
  if (attrs["aria-label"] && attrs["aria-label"].trim()) return attrs["aria-label"].trim();
  const contenido = limpiar(hijosDe(nodo).map(texto).join(""));
  if (contenido) return contenido;
  return limpiar(attrs.title ?? "");
}

function enfocable(nodo) {
  const attrs = atributos(nodo);
  if (attrs.tabindex !== undefined) return Number(attrs.tabindex) !== -1;
  if (nodo.tag === "button" || nodo.tag === "input") return !attrs.disabled;
  if (nodo.tag === "a") return attrs.href !== undefined;
  return false;
}

export function auditar(raiz) {
  const problemas = [];
  function visitar(nodo, ocultoPorAncestro) {
    if (typeof nodo === "string") return;
    const attrs = atributos(nodo);
    const oculto = ocultoPorAncestro || attrs["aria-hidden"] === "true";
    if (nodo.tag === "img" && attrs.alt === undefined && attrs.role !== "presentation") {
      problemas.push({ regla: "image-alt", tag: "img" });
    }
    if (nodo.tag === "button" && !nombreAccesible(nodo, raiz)) {
      problemas.push({ regla: "button-name", tag: "button" });
    }
    if (nodo.tag === "a" && attrs.href !== undefined && !nombreAccesible(nodo, raiz)) {
      problemas.push({ regla: "link-name", tag: "a" });
    }
    if (oculto && enfocable(nodo)) {
      problemas.push({ regla: "aria-hidden-focus", tag: nodo.tag });
    }
    for (const h of hijosDe(nodo)) visitar(h, oculto);
  }
  visitar(raiz, false);
  return problemas;
}
`,
  },
  hints: [
    "Haz una función auxiliar texto(nodo) que ignore aria-hidden y use el alt de las imágenes.",
    "nombreAccesible prueba las fuentes en orden y se queda con la primera que no queda vacía.",
    "En auditar, arrastra un booleano 'oculto' mientras desciendes por el árbol.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [foco, roving, tipos, auditor];
