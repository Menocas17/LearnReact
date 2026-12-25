import type { ExerciseDef } from "@/content/types";

/** Auditor simplificado compartido por el ejercicio de «arreglar» (no es axe: es un modelo de tres reglas). */
const auditorAyuda = `export function nombreDe(el: Element): string {
  const aria = el.getAttribute("aria-label")?.trim();
  if (aria) return aria;
  const ref = el.getAttribute("aria-labelledby");
  if (ref) {
    const doc = el.ownerDocument;
    const txt = ref
      .split(/\\s+/)
      .map((id) => doc.getElementById(id)?.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    if (txt) return txt;
  }
  if (el.id) {
    const doc = el.ownerDocument;
    for (const l of Array.from(doc.querySelectorAll("label"))) {
      if (l.getAttribute("for") === el.id) return (l.textContent ?? "").trim();
    }
  }
  const envolvente = el.closest("label");
  if (envolvente) return (envolvente.textContent ?? "").trim();
  return visible(el).trim();
}

function visible(el: Element): string {
  let out = "";
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3) out += n.textContent ?? "";
    else if (n.nodeType === 1 && (n as Element).getAttribute("aria-hidden") !== "true") out += visible(n as Element);
  }
  return out.replace(/\\s+/g, " ");
}

export function auditar(raiz: Element): string[] {
  const out: string[] = [];
  for (const b of Array.from(raiz.querySelectorAll("button"))) if (!nombreDe(b)) out.push("button-name");
  for (const i of Array.from(raiz.querySelectorAll("img"))) {
    const ok = i.hasAttribute("alt") || i.getAttribute("aria-label") || i.getAttribute("role") === "presentation";
    if (!ok) out.push("image-alt");
  }
  for (const c of Array.from(raiz.querySelectorAll("input, select, textarea"))) {
    const t = c.getAttribute("type");
    if (t === "hidden" || t === "submit" || t === "button") continue;
    if (!nombreDe(c)) out.push("label");
  }
  return out;
}
`;

const auditor: ExerciseDef = {
  id: "test-a11y-auditor-dom",
  title: "Un mini auditor de accesibilidad",
  language: "tsx",
  concepts: ["test.a11y-visual"],
  instructions:
    "Modelo simplificado de lo que hace axe: no hay `axe-core` en el sandbox, así que vas a escribir un auditor propio de TRES reglas y a usarlo como se usa axe en un test (renderizar y auditar el DOM). Implementa `auditar(raiz)` en `/auditor.ts`: devuelve un array de `{ regla, elemento }` en orden de documento. (1) `button-name`: cada `<button>` debe tener nombre accesible: `aria-label` no vacío, o `aria-labelledby` que apunte a un elemento con texto, o texto visible (el texto de descendientes con `aria-hidden=\"true\"` NO cuenta). (2) `image-alt`: cada `<img>` debe tener el atributo `alt` (aunque sea vacío: una imagen decorativa con `alt=\"\"` es válida), o `aria-label`, o `role=\"presentation\"`/`\"none\"`. (3) `label`: cada `input` (salvo `type` hidden, submit, button), `select` y `textarea` debe tener nombre: `<label for>` que apunte a su `id`, un `<label>` que lo envuelva, `aria-label` o `aria-labelledby` válido. Es una simplificación: el axe real tiene muchas más reglas y casos.",
  starter: {
    "/auditor.ts": `export type Violacion = {
  regla: "button-name" | "image-alt" | "label";
  elemento: Element;
};

export function auditar(raiz: Element): Violacion[] {
  return [];
}
`,
  },
  solution: {
    "/auditor.ts": `export type Violacion = {
  regla: "button-name" | "image-alt" | "label";
  elemento: Element;
};

function textoVisible(el: Element): string {
  let out = "";
  for (const nodo of Array.from(el.childNodes)) {
    if (nodo.nodeType === 3) out += nodo.textContent ?? "";
    else if (nodo.nodeType === 1 && (nodo as Element).getAttribute("aria-hidden") !== "true") {
      out += textoVisible(nodo as Element);
    }
  }
  return out;
}

function porIds(el: Element): string {
  const ref = el.getAttribute("aria-labelledby");
  if (!ref) return "";
  return ref
    .split(/\\s+/)
    .map((id) => el.ownerDocument.getElementById(id)?.textContent?.trim() ?? "")
    .join(" ")
    .trim();
}

function tieneNombre(el: Element, conTexto: boolean): boolean {
  if (el.getAttribute("aria-label")?.trim()) return true;
  if (porIds(el)) return true;
  if (conTexto && textoVisible(el).trim()) return true;
  if (!conTexto) {
    if (el.id) {
      for (const l of Array.from(el.ownerDocument.querySelectorAll("label"))) {
        if (l.getAttribute("for") === el.id && (l.textContent ?? "").trim()) return true;
      }
    }
    const envolvente = el.closest("label");
    if (envolvente && (envolvente.textContent ?? "").trim()) return true;
  }
  return false;
}

export function auditar(raiz: Element): Violacion[] {
  const out: Violacion[] = [];
  for (const el of Array.from(raiz.querySelectorAll("button, img, input, select, textarea"))) {
    const tag = el.tagName.toLowerCase();
    if (tag === "button") {
      if (!tieneNombre(el, true)) out.push({ regla: "button-name", elemento: el });
    } else if (tag === "img") {
      const rol = el.getAttribute("role");
      const ok =
        el.hasAttribute("alt") ||
        !!el.getAttribute("aria-label")?.trim() ||
        rol === "presentation" ||
        rol === "none";
      if (!ok) out.push({ regla: "image-alt", elemento: el });
    } else {
      const tipo = el.getAttribute("type");
      if (tipo === "hidden" || tipo === "submit" || tipo === "button") continue;
      if (!tieneNombre(el, false)) out.push({ regla: "label", elemento: el });
    }
  }
  return out;
}
`,
  },
  tests: {
    "/auditor.test.tsx": `import { render } from "learnreact/dom";
import { auditar } from "./auditor";

const reglas = (v: { regla: string }[]) => v.map((x) => x.regla);

test("un botón de icono sin nombre incumple button-name", async () => {
  const view = await render(<button id="x"><svg width="10" height="10" /></button>);
  const v = auditar(view.container);
  expect(reglas(v)).toEqual(["button-name"]);
  expect(v[0].elemento.id).toBe("x");
});

test("aria-label, texto visible y aria-labelledby dan nombre al botón", async () => {
  const view = await render(
    <div>
      <button aria-label="Cerrar"><svg /></button>
      <button>Guardar</button>
      <span id="t">Enviar pedido</span>
      <button aria-labelledby="t"><svg /></button>
    </div>,
  );
  expect(auditar(view.container)).toHaveLength(0);
});

test("el texto de un descendiente aria-hidden no cuenta como nombre", async () => {
  const view = await render(<button><span aria-hidden="true">x</span></button>);
  expect(reglas(auditar(view.container))).toEqual(["button-name"]);
});

test("aria-label vacío o de espacios no cuenta", async () => {
  const view = await render(<button aria-label="  "><svg /></button>);
  expect(reglas(auditar(view.container))).toEqual(["button-name"]);
});

test("image-alt: sin alt incumple; alt vacío (decorativa) y alt con texto, no", async () => {
  const sin = await render(<img src="a.png" />);
  expect(reglas(auditar(sin.container))).toEqual(["image-alt"]);
  const vacio = await render(<img src="a.png" alt="" />);
  expect(auditar(vacio.container)).toHaveLength(0);
  const con = await render(<img src="a.png" alt="Logo de Acme" />);
  expect(auditar(con.container)).toHaveLength(0);
  const pres = await render(<img src="a.png" role="presentation" />);
  expect(auditar(pres.container)).toHaveLength(0);
});

test("label: input sin nombre incumple; for/id, label envolvente y aria-label lo arreglan", async () => {
  const mal = await render(<input type="text" />);
  expect(reglas(auditar(mal.container))).toEqual(["label"]);
  const porFor = await render(
    <div>
      <label htmlFor="q">Buscar</label>
      <input id="q" type="text" />
    </div>,
  );
  expect(auditar(porFor.container)).toHaveLength(0);
  const envolvente = await render(<label>Correo <input type="email" /></label>);
  expect(auditar(envolvente.container)).toHaveLength(0);
  const aria = await render(<input type="text" aria-label="Nombre" />);
  expect(auditar(aria.container)).toHaveLength(0);
});

test("un label for que apunta a otro id no sirve; los input hidden y submit se ignoran", async () => {
  const view = await render(
    <form>
      <label htmlFor="otro">Otro</label>
      <input id="sin-etiqueta" type="text" />
      <input type="hidden" name="h" />
      <input type="submit" value="Enviar" />
    </form>,
  );
  expect(reglas(auditar(view.container))).toEqual(["label"]);
});

test("devuelve las violaciones en orden de documento", async () => {
  const view = await render(
    <div>
      <img src="a.png" />
      <button><svg /></button>
      <textarea />
    </div>,
  );
  expect(reglas(auditar(view.container))).toEqual(["image-alt", "button-name", "label"]);
});
`,
  },
  hints: [
    "Recorre raiz.querySelectorAll(\"button, img, input, select, textarea\"): ya vienen en orden de documento.",
    "Para el texto visible, recorre childNodes: nodeType 3 es texto y nodeType 1, elemento; salta los aria-hidden=\"true\".",
    "Para label: busca un <label> cuyo atributo for coincida con el id del control, o un ancestro <label> (closest).",
  ],
};

const arreglar: ExerciseDef = {
  id: "test-a11y-arreglar-cabecera",
  title: "Arregla lo que el auditor señala",
  language: "tsx",
  concepts: ["test.a11y-visual"],
  instructions:
    "Un auditor de accesibilidad (versión simplificada, ya incluida en los tests) marca tres problemas en `Cabecera`: la imagen del logo no tiene `alt`, el input de búsqueda no tiene nombre y el botón con solo un icono tampoco. Arréglalos sin romper el comportamiento: el logo es la marca \"Acme\" (su `alt` debe ser \"Acme\"), el input debe llamarse \"Buscar productos\" mediante un `<label>` asociado con `htmlFor`/`id`, el botón debe llamarse \"Buscar\" y el icono, que es decorativo, debe ocultarse a las tecnologías de apoyo con `aria-hidden=\"true\"`. Al pulsar el botón se llama a `onBuscar` con el texto escrito. Recuerda que un auditor automático solo comprueba que HAY nombre, no que sea bueno: los tests también exigen los nombres exactos.",
  starter: {
    "/cabecera.tsx": `import { useState } from "react";

export function Cabecera({ onBuscar }: { onBuscar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  return (
    <header>
      <img src="/logo.png" />
      <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button onClick={() => onBuscar(texto)}>
        <svg width="16" height="16" />
      </button>
    </header>
  );
}
`,
  },
  solution: {
    "/cabecera.tsx": `import { useState } from "react";

export function Cabecera({ onBuscar }: { onBuscar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  return (
    <header>
      <img src="/logo.png" alt="Acme" />
      <label htmlFor="buscar">Buscar productos</label>
      <input id="buscar" type="text" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button onClick={() => onBuscar(texto)}>
        <svg width="16" height="16" aria-hidden="true" />
        <span className="sr-only">Buscar</span>
      </button>
    </header>
  );
}
`,
  },
  tests: {
    "/auditor.ts": auditorAyuda,
    "/cabecera.test.tsx": `import { render } from "learnreact/dom";
import { auditar, nombreDe } from "./auditor";
import { Cabecera } from "./cabecera";

test("el auditor no encuentra violaciones", async () => {
  const view = await render(<Cabecera onBuscar={() => {}} />);
  expect(auditar(view.container)).toEqual([]);
});

test("los nombres son los pedidos, no cualquier texto", async () => {
  const view = await render(<Cabecera onBuscar={() => {}} />);
  expect(view.query("img")?.getAttribute("alt")).toBe("Acme");
  expect(nombreDe(view.query("input") as Element)).toBe("Buscar productos");
  expect(nombreDe(view.query("button") as Element)).toBe("Buscar");
});

test("el icono queda oculto para las tecnologías de apoyo", async () => {
  const view = await render(<Cabecera onBuscar={() => {}} />);
  expect(view.query("button svg")?.getAttribute("aria-hidden")).toBe("true");
});

test("sigue funcionando: escribir y pulsar llama a onBuscar con el texto", async () => {
  const llamadas: string[] = [];
  const view = await render(<Cabecera onBuscar={(t) => llamadas.push(t)} />);
  await view.type("input", "teclado");
  await view.click("button");
  expect(llamadas).toEqual(["teclado"]);
});
`,
  },
  hints: [
    "Un label asociado: <label htmlFor=\"buscar\">…</label> y el input con id=\"buscar\".",
    "El botón puede llevar aria-label=\"Buscar\" o un texto visible; el svg decorativo, aria-hidden=\"true\".",
    "En React el atributo for se escribe htmlFor.",
  ],
};

const calcularEnvio: ExerciseDef = {
  id: "test-tdd-calcular-envio",
  title: "TDD: calcula el envío ciclo a ciclo",
  language: "ts",
  concepts: ["test.tdd"],
  instructions:
    "Sigue el ritmo rojo-verde-refactor con una función de la tienda: `calcularEnvio({ subtotal, pesoKg, express })` devuelve el coste de envío en euros. Los tests ya están escritos y agrupados en cuatro ciclos, en el orden en que los habrías escrito. Hazlos pasar de uno en uno: (1) un pedido de 50 € o más tiene envío gratis; si no, cuesta 4,99 €. (2) Cada kilo (o fracción) por encima de 5 kg añade 1,50 €: 6,2 kg son 2 kilos de más. (3) `express: true` suma 7,50 € a todo lo anterior. (4) El resultado se redondea a céntimos y entradas inválidas (`subtotal` o `pesoKg` negativos o no finitos) lanzan `RangeError`. Fíjate en que algunos tests están escritos para que un `return 4.99` literal no baste: es triangulación, la razón de escribir varios ejemplos.",
  starter: {
    "/envio.ts": `export type Pedido = { subtotal: number; pesoKg: number; express?: boolean };

export function calcularEnvio(pedido: Pedido): number {
  return 0;
}
`,
  },
  solution: {
    "/envio.ts": `export type Pedido = { subtotal: number; pesoKg: number; express?: boolean };

const GRATIS_DESDE = 50;
const TARIFA_BASE = 4.99;
const KILOS_INCLUIDOS = 5;
const POR_KILO_EXTRA = 1.5;
const RECARGO_EXPRESS = 7.5;

export function calcularEnvio({ subtotal, pesoKg, express = false }: Pedido): number {
  if (!Number.isFinite(subtotal) || subtotal < 0) throw new RangeError("subtotal inválido");
  if (!Number.isFinite(pesoKg) || pesoKg < 0) throw new RangeError("pesoKg inválido");

  const base = subtotal >= GRATIS_DESDE ? 0 : TARIFA_BASE;
  const kilosExtra = Math.max(0, Math.ceil(pesoKg - KILOS_INCLUIDOS));
  const total = base + kilosExtra * POR_KILO_EXTRA + (express ? RECARGO_EXPRESS : 0);
  return Math.round(total * 100) / 100;
}
`,
  },
  tests: {
    "/envio.test.ts": `import { calcularEnvio } from "./envio";

describe("ciclo 1: envío gratis desde 50 €", () => {
  test("un pedido de 50 € o más no paga envío", () => {
    expect(calcularEnvio({ subtotal: 50, pesoKg: 1 })).toBe(0);
    expect(calcularEnvio({ subtotal: 120, pesoKg: 1 })).toBe(0);
  });
  test("por debajo de 50 € paga la tarifa base", () => {
    expect(calcularEnvio({ subtotal: 49.99, pesoKg: 1 })).toBe(4.99);
    expect(calcularEnvio({ subtotal: 10, pesoKg: 2 })).toBe(4.99);
  });
});

describe("ciclo 2: kilos extra", () => {
  test("hasta 5 kg incluidos no suman nada", () => {
    expect(calcularEnvio({ subtotal: 10, pesoKg: 5 })).toBe(4.99);
  });
  test("cada kilo o fracción por encima de 5 kg suma 1,50 €", () => {
    expect(calcularEnvio({ subtotal: 10, pesoKg: 5.1 })).toBe(6.49);
    expect(calcularEnvio({ subtotal: 10, pesoKg: 6.2 })).toBe(7.99);
    expect(calcularEnvio({ subtotal: 10, pesoKg: 8 })).toBe(9.49);
  });
  test("los kilos extra también se pagan con envío base gratis", () => {
    expect(calcularEnvio({ subtotal: 80, pesoKg: 7 })).toBe(3);
  });
});

describe("ciclo 3: express", () => {
  test("suma 7,50 € a lo anterior", () => {
    expect(calcularEnvio({ subtotal: 10, pesoKg: 1, express: true })).toBe(12.49);
    expect(calcularEnvio({ subtotal: 80, pesoKg: 7, express: true })).toBe(10.5);
  });
  test("express: false es igual que no indicarlo", () => {
    expect(calcularEnvio({ subtotal: 10, pesoKg: 1, express: false })).toBe(4.99);
  });
});

describe("ciclo 4: redondeo y entradas inválidas", () => {
  test("el resultado no arrastra errores de coma flotante", () => {
    expect(calcularEnvio({ subtotal: 10, pesoKg: 6, express: true })).toBe(13.99);
    expect(String(calcularEnvio({ subtotal: 10, pesoKg: 6.5, express: true }))).toBe("15.49");
    expect(calcularEnvio({ subtotal: 10, pesoKg: 8, express: true })).toBe(16.99);
  });
  test("subtotal o peso negativos lanzan RangeError", () => {
    expect(() => calcularEnvio({ subtotal: -1, pesoKg: 1 })).toThrow(RangeError);
    expect(() => calcularEnvio({ subtotal: 10, pesoKg: -0.5 })).toThrow(RangeError);
  });
  test("NaN e Infinity también lanzan RangeError", () => {
    expect(() => calcularEnvio({ subtotal: NaN, pesoKg: 1 })).toThrow(RangeError);
    expect(() => calcularEnvio({ subtotal: 10, pesoKg: Infinity })).toThrow(RangeError);
  });
  test("peso 0 y subtotal 0 son válidos", () => {
    expect(calcularEnvio({ subtotal: 0, pesoKg: 0 })).toBe(4.99);
  });
});
`,
  },
  hints: [
    "Haz pasar el ciclo 1, luego el 2, y así: escribe solo el código que pide el test rojo actual.",
    "Math.ceil(pesoKg - 5) da los kilos (o fracciones) por encima de 5; Math.max(0, …) evita negativos.",
    "Redondea al final: Math.round(total * 100) / 100.",
  ],
};

const mutantes: ExerciseDef = {
  id: "test-tdd-mutantes",
  title: "¿Atrapan tus tests los bugs? Caza mutantes",
  language: "ts",
  concepts: ["test.tdd"],
  instructions:
    "Un test en verde no prueba que el código esté bien: prueba que los casos que escribiste no lo rompen. Aquí escribes tú los casos. `descuentoPorCantidad(cantidad, precioCents)` devuelve el total en céntimos: de 1 a 9 unidades no hay descuento, de 10 a 49 hay un 10 %, de 50 en adelante un 20 %; el resultado se redondea al céntimo con `Math.round`; una cantidad que no sea un entero mayor o igual que 1 lanza `RangeError`. En `/casos.ts` completa `casos` (ejemplos `{ cantidad, precioCents, esperado }`) y `invalidas` (cantidades que deben lanzar `RangeError`). Los tests comprueban dos cosas: que tus casos pasan con la implementación correcta, y que cada uno de varios «mutantes» (la misma función con un bug sutil) hace fallar al menos uno de tus casos. Pista: los bugs viven en los límites.",
  starter: {
    "/casos.ts": `export type Caso = { cantidad: number; precioCents: number; esperado: number };

export const casos: Caso[] = [];

export const invalidas: number[] = [];
`,
  },
  solution: {
    "/casos.ts": `export type Caso = { cantidad: number; precioCents: number; esperado: number };

export const casos: Caso[] = [
  { cantidad: 1, precioCents: 1000, esperado: 1000 },
  { cantidad: 9, precioCents: 1000, esperado: 9000 },
  { cantidad: 10, precioCents: 1000, esperado: 9000 },
  { cantidad: 49, precioCents: 1000, esperado: 44100 },
  { cantidad: 50, precioCents: 1000, esperado: 40000 },
  { cantidad: 100, precioCents: 333, esperado: 26640 },
  { cantidad: 15, precioCents: 37, esperado: 500 },
];

export const invalidas: number[] = [0, -3, 2.5];
`,
  },
  tests: {
    "/impl.ts": `export function descuentoPorCantidad(cantidad: number, precioCents: number): number {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new RangeError("cantidad inválida");
  const tasa = cantidad >= 50 ? 0.8 : cantidad >= 10 ? 0.9 : 1;
  return Math.round(cantidad * precioCents * tasa);
}

type Impl = (cantidad: number, precioCents: number) => number;

export const mutantes: Record<string, Impl> = {
  "límite del 10 %: > 10 en lugar de >= 10": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return Math.round(c * p * (c >= 50 ? 0.8 : c > 10 ? 0.9 : 1));
  },
  "límite del 20 %: > 50 en lugar de >= 50": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return Math.round(c * p * (c > 50 ? 0.8 : c >= 10 ? 0.9 : 1));
  },
  "tasa del tramo 10-49 incorrecta (15 %)": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return Math.round(c * p * (c >= 50 ? 0.8 : c >= 10 ? 0.85 : 1));
  },
  "tasa del tramo 50+ incorrecta (25 %)": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return Math.round(c * p * (c >= 50 ? 0.75 : c >= 10 ? 0.9 : 1));
  },
  "sin descuento nunca": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return c * p;
  },
  "no valida el cero": (c, p) => {
    if (!Number.isInteger(c) || c < 0) throw new RangeError("x");
    return Math.round(c * p * (c >= 50 ? 0.8 : c >= 10 ? 0.9 : 1));
  },
  "acepta cantidades no enteras": (c, p) => {
    if (c < 1) throw new RangeError("x");
    return Math.round(c * p * (c >= 50 ? 0.8 : c >= 10 ? 0.9 : 1));
  },
  "no redondea (trunca)": (c, p) => {
    if (!Number.isInteger(c) || c < 1) throw new RangeError("x");
    return Math.floor(c * p * (c >= 50 ? 0.8 : c >= 10 ? 0.9 : 1));
  },
};
`,
    "/casos.test.ts": `import { casos, invalidas } from "./casos";
import { descuentoPorCantidad, mutantes } from "./impl";

function mata(impl: (c: number, p: number) => number): boolean {
  for (const caso of casos) {
    let obtenido: unknown;
    try {
      obtenido = impl(caso.cantidad, caso.precioCents);
    } catch {
      return true;
    }
    if (obtenido !== caso.esperado) return true;
  }
  for (const c of invalidas) {
    try {
      impl(c, 100);
    } catch (e) {
      if (!(e instanceof RangeError)) return true;
      continue;
    }
    return true;
  }
  return false;
}

describe("tus casos describen el comportamiento correcto", () => {
  test("hay casos", () => {
    expect(casos.length).toBeGreaterThanOrEqual(3);
    expect(invalidas.length).toBeGreaterThanOrEqual(1);
  });
  test("cada caso pasa con la implementación correcta", () => {
    for (const caso of casos) {
      expect(descuentoPorCantidad(caso.cantidad, caso.precioCents)).toBe(caso.esperado);
    }
  });
  test("cada cantidad inválida lanza RangeError con la implementación correcta", () => {
    for (const c of invalidas) {
      expect(() => descuentoPorCantidad(c, 100)).toThrow(RangeError);
    }
  });
});

describe("tus casos detectan los bugs", () => {
  for (const [nombre, impl] of Object.entries(mutantes)) {
    test("mata al mutante: " + nombre, () => {
      expect(mata(impl)).toBe(true);
    });
  }
});
`,
  },
  hints: [
    "Los bugs más comunes están en los límites: prueba 9 y 10, 49 y 50.",
    "Necesitas al menos un caso por tramo, y uno en cada frontera entre tramos.",
    "Para el redondeo busca un precio y una cantidad cuyo total con descuento no sea un entero.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [auditor, arreglar, calcularEnvio, mutantes];
