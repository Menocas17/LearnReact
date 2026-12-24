import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests de auditoría usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

/** Helper común de los tests: crea un nodo del mini DOM con atributos (id y text van aparte). */
const el = String.raw`import { h } from "./mini-dom";

export function el(tag, attrs = {}, ...hijos) {
  const { id, text, ...resto } = attrs;
  const nodo = h(tag, { id, text });
  for (const [clave, valor] of Object.entries(resto)) nodo.setAttribute(clave, valor);
  return nodo.append(...hijos);
}
`;

const contraste: ExerciseDef = {
  id: "formularios-calcular-contraste",
  title: "Calcular el contraste WCAG entre dos colores",
  concepts: ["a11y.fundamentos"],
  instructions:
    "Implementa con la fórmula de WCAG 2.2: luminanciaRelativa(hex) (canal sRGB: si c <= 0.04045 → c/12.92, si no ((c+0.055)/1.055)^2.4; L = 0.2126 R + 0.7152 G + 0.0722 B), ratioContraste(a, b) = (L1 + 0.05) / (L2 + 0.05) con L1 la luminancia del color más claro, y evaluarContraste(texto, fondo, { grande = false, tipo = \"texto\" }) que devuelve { ratio, minimo, aa }. El mínimo es 4.5 para texto normal y 3 para texto grande y para componentes de interfaz o gráficos (tipo \"componente\"). NO redondees: 4.499 no cumple 4.5. Acepta #rgb y #rrggbb; si el color no es válido, lanza un Error. El código inicial no linealiza los canales y redondea el resultado.",
  starter: {
    "/contraste.js": `function canales(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

export function luminanciaRelativa(hex) {
  const [r, g, b] = canales(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratioContraste(a, b) {
  const [claro, oscuro] = [luminanciaRelativa(a), luminanciaRelativa(b)].sort((x, y) => y - x);
  return Math.round(((claro + 0.05) / (oscuro + 0.05)) * 10) / 10;
}

export function evaluarContraste(texto, fondo, { grande = false } = {}) {
  const ratio = ratioContraste(texto, fondo);
  const minimo = grande ? 3 : 4.5;
  return { ratio, minimo, aa: ratio >= minimo };
}
`,
  },
  tests: {
    ...dom,
    "/contraste.test.js": String.raw`import { luminanciaRelativa, ratioContraste, evaluarContraste } from "./contraste";

describe("luminanciaRelativa", () => {
  test("negro es 0 y blanco es 1", () => {
    expect(luminanciaRelativa("#000000")).toBeCloseTo(0, 6);
    expect(luminanciaRelativa("#ffffff")).toBeCloseTo(1, 6);
  });

  test("acepta la forma corta #rgb", () => {
    expect(luminanciaRelativa("#fff")).toBeCloseTo(1, 6);
    expect(luminanciaRelativa("#f00")).toBeCloseTo(0.2126, 4);
  });

  test("el verde pesa más que el rojo y que el azul", () => {
    expect(luminanciaRelativa("#00ff00")).toBeCloseTo(0.7152, 4);
    expect(luminanciaRelativa("#0000ff")).toBeCloseTo(0.0722, 4);
  });

  test("un gris medio se linealiza (no es 0.5)", () => {
    expect(luminanciaRelativa("#808080")).toBeCloseTo(0.2159, 3);
  });

  test("un color inválido lanza un error", () => {
    expect(() => luminanciaRelativa("rojo")).toThrow();
    expect(() => luminanciaRelativa("#12345")).toThrow();
  });
});

describe("ratioContraste", () => {
  test("negro sobre blanco es 21:1 en cualquier orden", () => {
    expect(ratioContraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(ratioContraste("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  test("dos colores iguales dan 1:1", () => {
    expect(ratioContraste("#336699", "#336699")).toBeCloseTo(1, 6);
  });

  test("no se redondea", () => {
    expect(ratioContraste("#767676", "#ffffff")).toBeCloseTo(4.5422, 3);
    expect(ratioContraste("#777777", "#ffffff")).toBeCloseTo(4.4781, 3);
  });
});

describe("evaluarContraste", () => {
  test("#767676 sobre blanco es el gris más claro que cumple AA para texto normal", () => {
    expect(evaluarContraste("#767676", "#ffffff").aa).toBe(true);
    expect(evaluarContraste("#777777", "#ffffff").aa).toBe(false);
  });

  test("el mínimo depende del tipo de contenido", () => {
    expect(evaluarContraste("#777777", "#ffffff").minimo).toBe(4.5);
    expect(evaluarContraste("#777777", "#ffffff", { grande: true }).minimo).toBe(3);
    expect(evaluarContraste("#777777", "#ffffff", { tipo: "componente" }).minimo).toBe(3);
  });

  test("el texto grande pasa con 3:1", () => {
    expect(evaluarContraste("#777777", "#ffffff", { grande: true }).aa).toBe(true);
    expect(evaluarContraste("#959595", "#ffffff", { grande: true }).aa).toBe(false);
  });

  test("un componente de interfaz pasa con 3:1", () => {
    expect(evaluarContraste("#949494", "#ffffff", { tipo: "componente" }).aa).toBe(true);
    expect(evaluarContraste("#959595", "#ffffff", { tipo: "componente" }).aa).toBe(false);
  });

  test("4.498 no cumple 4.5 aunque redondee a 4.5", () => {
    const r = evaluarContraste("#5f77a5", "#ffffff");
    expect(r.ratio).toBeLessThan(4.5);
    expect(r.aa).toBe(false);
  });

  test("devuelve el ratio sin redondear", () => {
    expect(evaluarContraste("#767676", "#ffffff").ratio).toBeCloseTo(4.5422, 3);
  });
});
`,
  },
  solution: {
    "/contraste.js": `function aRgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error("Color hexadecimal no válido: " + hex);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function canal(valor8bit) {
  const c = valor8bit / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminanciaRelativa(hex) {
  const [r, g, b] = aRgb(hex).map(canal);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratioContraste(a, b) {
  const [claro, oscuro] = [luminanciaRelativa(a), luminanciaRelativa(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

export function evaluarContraste(texto, fondo, { grande = false, tipo = "texto" } = {}) {
  const ratio = ratioContraste(texto, fondo);
  const minimo = tipo === "texto" && !grande ? 4.5 : 3;
  return { ratio, minimo, aa: ratio >= minimo };
}
`,
  },
  hints: [
    "Convierte cada canal de 0–255 a 0–1 y aplica la rama del umbral 0.04045 antes de ponderar con 0.2126, 0.7152 y 0.0722.",
    "Ordena las dos luminancias de mayor a menor: la mayor es L1 y va en el numerador, así el orden de los argumentos no importa.",
    "Compara el ratio SIN redondear con el mínimo: ratio >= minimo.",
  ],
};

const EMAIL_SPEC = String.raw`/^[a-zA-Z0-9.!#$%&'*+\/=?^_\x60{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/`;

const validacion: ExerciseDef = {
  id: "formularios-validar-campo",
  title: "Reproducir la Constraint Validation de un campo",
  concepts: ["html.formularios"],
  instructions:
    "validarCampo(campo, valor) simula el ValidityState de un control cuyo valor ha escrito el usuario. campo puede tener: type (\"text\", \"email\", \"url\", \"number\"…), required, minLength, maxLength, pattern, min, max. Devuelve SIEMPRE las claves valueMissing, typeMismatch, patternMismatch, tooShort, tooLong, badInput, rangeUnderflow, rangeOverflow y valid. Reglas: valueMissing = required y valor vacío. Con valor vacío, todas las demás banderas son false. typeMismatch: email no cumple la expresión de la especificación HTML; url no es una URL absoluta válida (usa new URL en try/catch). patternMismatch: el patrón se envuelve como ^(?:patrón)$ con flag v y debe coincidir con TODO el valor; un patrón inválido se ignora; solo para text, search, url, tel, email y password. tooShort/tooLong cuentan unidades de código UTF-16 (valor.length), como indica MDN. type number: si Number(valor) no es un número, badInput (y no se miran min/max); si lo es, rangeUnderflow (< min) y rangeOverflow (> max). valid = ninguna bandera activa. El código inicial solo calcula valueMissing.",
  starter: {
    "/validar.js": `export function validarCampo(campo, valor) {
  const valueMissing = Boolean(campo.required) && valor === "";
  return {
    valueMissing,
    typeMismatch: false,
    patternMismatch: false,
    tooShort: false,
    tooLong: false,
    badInput: false,
    rangeUnderflow: false,
    rangeOverflow: false,
    valid: !valueMissing,
  };
}
`,
  },
  tests: {
    ...dom,
    "/validar.test.js": String.raw`import { validarCampo } from "./validar";

const limpio = {
  valueMissing: false,
  typeMismatch: false,
  patternMismatch: false,
  tooShort: false,
  tooLong: false,
  badInput: false,
  rangeUnderflow: false,
  rangeOverflow: false,
  valid: true,
};
const con = (...claves) => ({ ...limpio, ...Object.fromEntries(claves.map((k) => [k, true])), valid: false });

describe("validarCampo: obligatorio y vacío", () => {
  test("un campo opcional vacío es válido", () => {
    expect(validarCampo({ type: "email" }, "")).toEqual(limpio);
  });

  test("un campo obligatorio vacío solo tiene valueMissing", () => {
    const campo = { type: "email", required: true, minLength: 5, pattern: "[a-z]+" };
    expect(validarCampo(campo, "")).toEqual(con("valueMissing"));
  });
});

describe("validarCampo: tipos", () => {
  test("email válido e inválido", () => {
    expect(validarCampo({ type: "email" }, "ana@ejemplo.com")).toEqual(limpio);
    expect(validarCampo({ type: "email" }, "ana@")).toEqual(con("typeMismatch"));
    expect(validarCampo({ type: "email" }, "ana ejemplo.com")).toEqual(con("typeMismatch"));
  });

  test("la especificación admite un host sin punto", () => {
    expect(validarCampo({ type: "email" }, "ana@localhost")).toEqual(limpio);
  });

  test("url debe ser absoluta", () => {
    expect(validarCampo({ type: "url" }, "https://ejemplo.com/a")).toEqual(limpio);
    expect(validarCampo({ type: "url" }, "ejemplo.com")).toEqual(con("typeMismatch"));
  });
});

describe("validarCampo: pattern, minLength y maxLength", () => {
  test("el patrón debe coincidir con todo el valor", () => {
    const campo = { type: "text", pattern: "[0-9]{5}" };
    expect(validarCampo(campo, "28001")).toEqual(limpio);
    expect(validarCampo(campo, "28001x")).toEqual(con("patternMismatch"));
    expect(validarCampo(campo, "x28001")).toEqual(con("patternMismatch"));
  });

  test("un patrón inválido se ignora", () => {
    expect(validarCampo({ type: "text", pattern: "[" }, "cualquier cosa")).toEqual(limpio);
  });

  test("tooShort y tooLong", () => {
    const campo = { type: "text", minLength: 3, maxLength: 5 };
    expect(validarCampo(campo, "ab")).toEqual(con("tooShort"));
    expect(validarCampo(campo, "abc")).toEqual(limpio);
    expect(validarCampo(campo, "abcdef")).toEqual(con("tooLong"));
  });

  test("la longitud cuenta unidades de código UTF-16 (un emoji ocupa dos)", () => {
    const dos = String.fromCodePoint(0x1f600, 0x1f600);
    expect(validarCampo({ type: "text", minLength: 4, maxLength: 4 }, dos)).toEqual(limpio);
    expect(validarCampo({ type: "text", maxLength: 3 }, dos)).toEqual(con("tooLong"));
  });

  test("varias banderas a la vez", () => {
    const campo = { type: "text", minLength: 4, pattern: "[0-9]+" };
    expect(validarCampo(campo, "a1")).toEqual(con("tooShort", "patternMismatch"));
  });
});

describe("validarCampo: números", () => {
  const campo = { type: "number", min: 1, max: 10 };

  test("dentro del rango", () => {
    expect(validarCampo(campo, "5")).toEqual(limpio);
    expect(validarCampo(campo, "1")).toEqual(limpio);
    expect(validarCampo(campo, "10")).toEqual(limpio);
  });

  test("fuera del rango", () => {
    expect(validarCampo(campo, "0")).toEqual(con("rangeUnderflow"));
    expect(validarCampo(campo, "11")).toEqual(con("rangeOverflow"));
  });

  test("texto que no es un número es badInput y no se mira el rango", () => {
    expect(validarCampo(campo, "abc")).toEqual(con("badInput"));
  });
});
`,
  },
  solution: {
    "/validar.js": String.raw`const EMAIL = ${EMAIL_SPEC};
const CON_PATRON = new Set(["text", "search", "url", "tel", "email", "password"]);

function esUrlAbsoluta(valor) {
  try {
    new URL(valor);
    return true;
  } catch {
    return false;
  }
}

function noCoincideConElPatron(patron, valor) {
  let regex;
  try {
    regex = new RegExp("^(?:" + patron + ")$", "v");
  } catch {
    return false; // un patrón inválido se ignora, como hacen los navegadores
  }
  return !regex.test(valor);
}

export function validarCampo(campo, valor) {
  const tipo = campo.type ?? "text";
  const r = {
    valueMissing: Boolean(campo.required) && valor === "",
    typeMismatch: false,
    patternMismatch: false,
    tooShort: false,
    tooLong: false,
    badInput: false,
    rangeUnderflow: false,
    rangeOverflow: false,
  };

  if (valor !== "") {
    if (tipo === "email") r.typeMismatch = !EMAIL.test(valor);
    if (tipo === "url") r.typeMismatch = !esUrlAbsoluta(valor);

    if (campo.pattern !== undefined && CON_PATRON.has(tipo)) {
      r.patternMismatch = noCoincideConElPatron(campo.pattern, valor);
    }

    const largo = valor.length;
    if (campo.minLength !== undefined) r.tooShort = largo < campo.minLength;
    if (campo.maxLength !== undefined) r.tooLong = largo > campo.maxLength;

    if (tipo === "number") {
      const n = Number(valor);
      if (Number.isNaN(n)) {
        r.badInput = true;
      } else {
        if (campo.min !== undefined) r.rangeUnderflow = n < campo.min;
        if (campo.max !== undefined) r.rangeOverflow = n > campo.max;
      }
    }
  }

  return { ...r, valid: !Object.values(r).some(Boolean) };
}
`,
  },
  hints: [
    "Haz todo el análisis dentro de un if (valor !== \"\"): con el campo vacío, solo puede activarse valueMissing.",
    "El patrón se compila con new RegExp(\"^(?:\" + patron + \")$\", \"v\") dentro de try/catch; si lanza, no hay patternMismatch.",
    "Number(\"abc\") es NaN: úsalo para badInput. La longitud es valor.length (unidades de código UTF-16).",
  ],
};

const campoConError: ExerciseDef = {
  id: "formularios-campo-con-error",
  title: "Generar un campo con etiqueta, ayuda y error accesibles",
  concepts: ["html.formularios", "a11y.fundamentos"],
  instructions:
    "campoHtml({ id, etiqueta, tipo = \"text\", valor = \"\", ayuda, error, autocomplete, requerido }) devuelve el HTML de un campo: un <label for=id> con la etiqueta seguido de un <input> con id, name (igual que id), type, value y, solo si se piden, required y autocomplete. Si hay ayuda, un <p id=\"<id>-ayuda\">; si hay error, un <p id=\"<id>-error\"> y aria-invalid=\"true\" en el input (sin error no debe aparecer aria-invalid). El input lleva aria-describedby con los ids que existan, por ese orden (ayuda, error), separados por un espacio; si no hay ninguno, no lleva el atributo. Escapa & < > \" en todos los textos y valores. No uses placeholder. El código inicial usa el placeholder como etiqueta y solo cambia una clase para el error.",
  starter: {
    "/campo.js": `export function campoHtml({ id, etiqueta, tipo = "text", valor = "", error }) {
  return (
    '<input id="' + id + '" type="' + tipo + '" value="' + valor + '" placeholder="' + etiqueta + '"' +
    (error ? ' class="rojo"' : "") + ">"
  );
}
`,
  },
  tests: {
    ...dom,
    "/campo.test.js": String.raw`import { campoHtml } from "./campo";

const base = { id: "correo", etiqueta: "Correo electrónico", tipo: "email" };

function atributos(html) {
  const m = /<input\b([^>]*)>/.exec(html);
  const attrs = {};
  if (!m) return attrs;
  for (const [, nombre, valor] of m[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[nombre] = valor ?? true;
  return attrs;
}

describe("campoHtml: nombre accesible", () => {
  test("lleva un label asociado con for/id", () => {
    const html = campoHtml(base);
    expect(html).toMatch(/<label for="correo">Correo electrónico<\/label>/);
    expect(html.indexOf("<label")).toBeLessThan(html.indexOf("<input"));
  });

  test("el input tiene id, name, type y value", () => {
    const a = atributos(campoHtml({ ...base, valor: "ana@ejemplo.com" }));
    expect(a.id).toBe("correo");
    expect(a.name).toBe("correo");
    expect(a.type).toBe("email");
    expect(a.value).toBe("ana@ejemplo.com");
  });

  test("no usa placeholder como etiqueta", () => {
    expect(campoHtml(base)).not.toMatch(/placeholder/);
  });

  test("required y autocomplete solo si se piden", () => {
    const sin = atributos(campoHtml(base));
    expect(sin.required).toBeUndefined();
    expect(sin.autocomplete).toBeUndefined();
    const con = atributos(campoHtml({ ...base, requerido: true, autocomplete: "email" }));
    expect(con.required).toBe(true);
    expect(con.autocomplete).toBe("email");
  });
});

describe("campoHtml: ayuda y error", () => {
  test("sin ayuda ni error no hay aria-describedby ni aria-invalid", () => {
    const a = atributos(campoHtml(base));
    expect(a["aria-describedby"]).toBeUndefined();
    expect(a["aria-invalid"]).toBeUndefined();
  });

  test("la ayuda se asocia con aria-describedby", () => {
    const html = campoHtml({ ...base, ayuda: "Usaremos este correo para avisarte." });
    expect(atributos(html)["aria-describedby"]).toBe("correo-ayuda");
    expect(html).toMatch(/<p id="correo-ayuda">Usaremos este correo para avisarte\.<\/p>/);
  });

  test("el error pone aria-invalid y se asocia con aria-describedby", () => {
    const html = campoHtml({ ...base, error: "Escribe un correo con formato nombre@dominio." });
    const a = atributos(html);
    expect(a["aria-invalid"]).toBe("true");
    expect(a["aria-describedby"]).toBe("correo-error");
    expect(html).toMatch(/<p id="correo-error">Escribe un correo con formato nombre@dominio\.<\/p>/);
  });

  test("con ayuda y error, describedby lista ayuda primero y error después", () => {
    const html = campoHtml({ ...base, ayuda: "Ayuda", error: "Error" });
    expect(atributos(html)["aria-describedby"]).toBe("correo-ayuda correo-error");
  });

  test("escapa los textos y el valor", () => {
    const html = campoHtml({ ...base, etiqueta: "A & B", valor: 'x" onfocus="alert(1)', error: "<b>mal</b>" });
    expect(html).toContain("A &amp; B");
    expect(html).toContain("&lt;b&gt;mal&lt;/b&gt;");
    expect(html).toContain('value="x&quot; onfocus=&quot;alert(1)"');
    expect(html).not.toContain("<b>");
  });
});
`,
  },
  solution: {
    "/campo.js": `function esc(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function campoHtml({ id, etiqueta, tipo = "text", valor = "", ayuda, error, autocomplete, requerido }) {
  const ids = [];
  if (ayuda) ids.push(id + "-ayuda");
  if (error) ids.push(id + "-error");

  let input = '<input id="' + esc(id) + '" name="' + esc(id) + '" type="' + esc(tipo) + '" value="' + esc(valor) + '"';
  if (requerido) input += " required";
  if (autocomplete) input += ' autocomplete="' + esc(autocomplete) + '"';
  if (error) input += ' aria-invalid="true"';
  if (ids.length > 0) input += ' aria-describedby="' + ids.join(" ") + '"';
  input += ">";

  return (
    '<label for="' + esc(id) + '">' + esc(etiqueta) + "</label>" +
    input +
    (ayuda ? '<p id="' + esc(id) + '-ayuda">' + esc(ayuda) + "</p>" : "") +
    (error ? '<p id="' + esc(id) + '-error">' + esc(error) + "</p>" : "")
  );
}
`,
  },
  hints: [
    "Construye primero la lista de ids que describen el campo (ayuda y luego error) y úsala para aria-describedby.",
    "aria-invalid=\"true\" solo se escribe cuando hay error; en un campo sin errores no debe aparecer.",
    "Escapa & primero, luego <, > y \", y aplícalo también a value y a los atributos.",
  ],
};

const auditoriaFormulario: ExerciseDef = {
  id: "formularios-auditar-nombres",
  title: "Auditar los nombres accesibles de un formulario",
  concepts: ["html.formularios", "a11y.fundamentos"],
  instructions:
    "auditarFormulario(raiz) devuelve un array de { tipo, nodo } con un problema por control sin nombre, en orden de documento. Controles: <input> (menos los de type hidden, submit, button, reset e image), <select> y <textarea> → tipo \"sin-nombre\"; <button> → tipo \"boton-sin-nombre\". Un control tiene nombre si (a) existe un <label> con for igual a su id (id no vacío) y texto no vacío, (b) está dentro de un <label> con texto no vacío, (c) tiene aria-label no vacío o (d) tiene aria-labelledby y alguno de los ids a los que apunta existe en la raíz con texto no vacío. Un <button> también tiene nombre si su propio texto no está vacío. El placeholder NO cuenta como nombre. Es una simplificación del cálculo real del nombre accesible, que tiene más fuentes. El código inicial acepta el placeholder y no reconoce las etiquetas que envuelven al control.",
  starter: {
    "/auditar.js": `function todos(nodo, salida = []) {
  for (const hijo of nodo.children) {
    salida.push(hijo);
    todos(hijo, salida);
  }
  return salida;
}

export function auditarFormulario(raiz) {
  const nodos = todos(raiz);
  const etiquetas = nodos.filter((n) => n.tagName === "LABEL");
  const problemas = [];
  for (const control of nodos.filter((n) => ["INPUT", "SELECT", "TEXTAREA"].includes(n.tagName))) {
    const conLabel = etiquetas.some((l) => l.getAttribute("for") === control.id);
    if (!conLabel && control.getAttribute("placeholder") === null) {
      problemas.push({ tipo: "sin-nombre", nodo: control });
    }
  }
  return problemas;
}
`,
  },
  tests: {
    ...dom,
    "/el.js": el,
    "/auditar.test.js": String.raw`import { el } from "./el";
import { auditarFormulario } from "./auditar";

const form = (...hijos) => el("form", {}, ...hijos);

describe("auditarFormulario: controles con nombre", () => {
  test("label con for", () => {
    const raiz = form(el("label", { for: "a", text: "Correo" }), el("input", { id: "a", type: "email" }));
    expect(auditarFormulario(raiz)).toEqual([]);
  });

  test("label que envuelve el control", () => {
    const raiz = form(el("label", { text: "Nombre" }, el("input", { type: "text" })));
    expect(auditarFormulario(raiz)).toEqual([]);
  });

  test("aria-label y aria-labelledby", () => {
    const raiz = form(
      el("input", { "aria-label": "Buscar" }),
      el("span", { id: "t", text: "Talla" }),
      el("select", { "aria-labelledby": "t" }),
    );
    expect(auditarFormulario(raiz)).toEqual([]);
  });

  test("no se comprueban los input hidden ni los de envío", () => {
    const raiz = form(
      el("input", { type: "hidden" }),
      el("input", { type: "submit" }),
      el("input", { type: "button" }),
      el("input", { type: "reset" }),
      el("input", { type: "image" }),
    );
    expect(auditarFormulario(raiz)).toEqual([]);
  });

  test("un button con texto tiene nombre", () => {
    expect(auditarFormulario(form(el("button", { text: "Enviar" })))).toEqual([]);
  });
});

describe("auditarFormulario: problemas", () => {
  test("input sin etiqueta", () => {
    const campo = el("input", { id: "a", type: "text" });
    const r = auditarFormulario(form(campo));
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("sin-nombre");
    expect(r[0].nodo).toBe(campo);
  });

  test("el placeholder no cuenta como nombre", () => {
    const campo = el("input", { id: "a", placeholder: "Correo" });
    const r = auditarFormulario(form(campo));
    expect(r).toHaveLength(1);
    expect(r[0].nodo).toBe(campo);
  });

  test("un label con for a otro id, o vacío, no sirve", () => {
    const a = el("input", { id: "a" });
    const b = el("input", { id: "b" });
    const raiz = form(el("label", { for: "zzz", text: "Otro" }), a, el("label", { for: "b", text: "" }), b);
    const r = auditarFormulario(raiz);
    expect(r.map((p) => p.nodo)[0]).toBe(a);
    expect(r.map((p) => p.nodo)[1]).toBe(b);
    expect(r).toHaveLength(2);
  });

  test("aria-labelledby apuntando a un id que no existe", () => {
    const campo = el("textarea", { "aria-labelledby": "no-existe" });
    const r = auditarFormulario(form(campo));
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("sin-nombre");
  });

  test("un button vacío es boton-sin-nombre, salvo con aria-label", () => {
    const vacio = el("button", {}, el("span", { class: "icono" }));
    const conAria = el("button", { "aria-label": "Cerrar" });
    const r = auditarFormulario(form(vacio, conAria));
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("boton-sin-nombre");
    expect(r[0].nodo).toBe(vacio);
  });

  test("los problemas salen en orden de documento", () => {
    const a = el("input", { id: "a" });
    const boton = el("button", {});
    const b = el("select", { id: "b" });
    const r = auditarFormulario(el("main", {}, form(a), el("div", {}, boton, b)));
    expect(r.map((p) => p.tipo)).toEqual(["sin-nombre", "boton-sin-nombre", "sin-nombre"]);
    expect(r[0].nodo).toBe(a);
    expect(r[1].nodo).toBe(boton);
    expect(r[2].nodo).toBe(b);
  });
});
`,
  },
  solution: {
    "/auditar.js": `const SIN_NOMBRE = new Set(["hidden", "submit", "button", "reset", "image"]);

function todos(nodo, salida = []) {
  for (const hijo of nodo.children) {
    salida.push(hijo);
    todos(hijo, salida);
  }
  return salida;
}

const conTexto = (nodo) => nodo.textContent.trim() !== "";

export function auditarFormulario(raiz) {
  const nodos = todos(raiz);
  const etiquetas = nodos.filter((n) => n.tagName === "LABEL");
  const porId = (id) => nodos.find((n) => n.id === id);

  function tieneNombre(control) {
    if (control.id !== "" && etiquetas.some((l) => l.getAttribute("for") === control.id && conTexto(l))) return true;
    const envolvente = control.closest("label");
    if (envolvente && conTexto(envolvente)) return true;
    const aria = control.getAttribute("aria-label");
    if (aria !== null && aria.trim() !== "") return true;
    const ids = (control.getAttribute("aria-labelledby") ?? "").split(/\\s+/).filter(Boolean);
    if (ids.some((id) => porId(id) && conTexto(porId(id)))) return true;
    return false;
  }

  const problemas = [];
  for (const nodo of nodos) {
    if (nodo.tagName === "BUTTON") {
      if (!conTexto(nodo) && !tieneNombre(nodo)) problemas.push({ tipo: "boton-sin-nombre", nodo });
      continue;
    }
    const esControl =
      nodo.tagName === "SELECT" ||
      nodo.tagName === "TEXTAREA" ||
      (nodo.tagName === "INPUT" && !SIN_NOMBRE.has((nodo.getAttribute("type") ?? "text").toLowerCase()));
    if (esControl && !tieneNombre(nodo)) problemas.push({ tipo: "sin-nombre", nodo });
  }
  return problemas;
}
`,
  },
  hints: [
    "Recoge todos los descendientes en orden de documento una vez y reutiliza esa lista para buscar labels y ids.",
    "control.closest(\"label\") encuentra el label que envuelve al control (el mini DOM entiende selectores de etiqueta).",
    "Descarta los textos vacíos con trim(): un label vacío no da nombre a nadie.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [contraste, validacion, campoConError, auditoriaFormulario];
