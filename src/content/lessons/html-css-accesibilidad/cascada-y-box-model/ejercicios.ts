import type { ExerciseDef } from "@/content/types";

const especificidad: ExerciseDef = {
  id: "css-cascada-calculadora-especificidad",
  title: "Calculadora de especificidad",
  concepts: ["css.cascada"],
  instructions:
    "Implementa especificidad(selector), que devuelve [a, b, c] (ids, clases/atributos/pseudoclases, elementos/pseudoelementos) de un selector, e indiceGanador(selectores), que devuelve el índice del selector que gana la cascada si todos apuntan al mismo elemento y a la misma propiedad (en un empate gana el último). Reglas: #id suma a; .clase, [atributo] y :pseudoclase suman b; el elemento y ::pseudoelemento suman c; * y los combinadores (espacio, >, +, ~) no suman. :where(...) vale siempre [0,0,0]; :is(...), :not(...) y :has(...) valen lo que su argumento más específico (separados por comas); cualquier otra pseudoclase con paréntesis, como :nth-child(2), cuenta como una clase y su contenido se ignora (simplificación: la forma :nth-child(2n of .x) de la especificación sumaría además el selector de la lista). Los atributos cuentan como clase aunque apunten a un id.",
  starter: {
    "/especificidad.js": `export function especificidad(selector) {
  // Devuelve [a, b, c]
  return [0, 0, 0];
}

export function indiceGanador(selectores) {
  // Devuelve el índice del selector que gana (empate: el último)
  return 0;
}
`,
  },
  tests: {
    "/especificidad.test.js": `import { especificidad, indiceGanador } from "./especificidad";

describe("especificidad", () => {
  test("elementos, clases e ids simples", () => {
    expect(especificidad("p")).toEqual([0, 0, 1]);
    expect(especificidad(".card")).toEqual([0, 1, 0]);
    expect(especificidad("#hero")).toEqual([1, 0, 0]);
    expect(especificidad("*")).toEqual([0, 0, 0]);
  });

  test("combinadores y mezclas", () => {
    expect(especificidad("#nav .menu a:hover")).toEqual([1, 2, 1]);
    expect(especificidad("ul > li.item + li")).toEqual([0, 1, 3]);
    expect(especificidad("footer a")).toEqual([0, 0, 2]);
  });

  test("pseudoelementos suman como elementos y atributos como clases", () => {
    expect(especificidad("li::before")).toEqual([0, 0, 2]);
    expect(especificidad("a[href^='https']")).toEqual([0, 1, 1]);
    expect(especificidad('[id="myElement"]')).toEqual([0, 1, 0]);
  });

  test("pseudoclases con paréntesis que no son de selectores cuentan como clase", () => {
    expect(especificidad("h2:nth-last-of-type(n + 2)")).toEqual([0, 1, 1]);
    expect(especificidad("li:nth-child(2)")).toEqual([0, 1, 1]);
  });

  test(":is, :not y :has toman su argumento más específico", () => {
    expect(especificidad(":is(p)")).toEqual([0, 0, 1]);
    expect(especificidad(":is(p, #fakeId)")).toEqual([1, 0, 0]);
    expect(especificidad("div:not(.inner) p")).toEqual([0, 1, 2]);
    expect(especificidad("p:not(#fakeId)")).toEqual([1, 0, 1]);
    expect(especificidad("div:not(.inner, #fakeId) p")).toEqual([1, 0, 2]);
    expect(especificidad("h2:has(~ h2)")).toEqual([0, 0, 2]);
    expect(especificidad("h1:has(+ h2, > #fakeId)")).toEqual([1, 0, 1]);
  });

  test(":where vale siempre cero", () => {
    expect(especificidad(":where(#defaultTheme) a")).toEqual([0, 0, 1]);
    expect(especificidad(":where(.a, #b)")).toEqual([0, 0, 0]);
  });
});

describe("indiceGanador", () => {
  test("gana la columna de ids sin importar cuántas clases haya", () => {
    expect(indiceGanador(["#hero p", ".intro.lead.big"])).toBe(0);
    expect(indiceGanador([".intro.lead.big", "#hero p"])).toBe(1);
  });

  test("en un empate gana el último", () => {
    expect(indiceGanador([":where(.card) a", "a"])).toBe(1);
    expect(indiceGanador(["a", ":where(.card) a"])).toBe(1);
    expect(indiceGanador([".a", ".b", ".c"])).toBe(2);
  });

  test("elige entre varios", () => {
    expect(indiceGanador(["p", "div p", "div .x", "article p:hover", "li"])).toBe(3);
  });
});
`,
  },
  solution: {
    "/especificidad.js": `function fin(s, i) {
  while (i < s.length && /[\\w-]/.test(s[i])) i++;
  return i;
}

function cierre(s, abre) {
  let profundidad = 0;
  for (let i = abre; i < s.length; i++) {
    if (s[i] === "(") profundidad++;
    if (s[i] === ")") {
      profundidad--;
      if (profundidad === 0) return i;
    }
  }
  return s.length;
}

function dividirComas(texto) {
  const partes = [];
  let profundidad = 0;
  let actual = "";
  for (const ch of texto) {
    if (ch === "(") profundidad++;
    if (ch === ")") profundidad--;
    if (ch === "," && profundidad === 0) {
      partes.push(actual);
      actual = "";
    } else {
      actual += ch;
    }
  }
  partes.push(actual);
  return partes;
}

function mayor(x, y) {
  for (let k = 0; k < 3; k++) {
    if (x[k] !== y[k]) return x[k] > y[k] ? x : y;
  }
  return x;
}

export function especificidad(selector) {
  const s = selector.trim();
  let a = 0;
  let b = 0;
  let c = 0;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "#") {
      a++;
      i = fin(s, i + 1);
    } else if (ch === ".") {
      b++;
      i = fin(s, i + 1);
    } else if (ch === "[") {
      b++;
      let comilla = null;
      i++;
      while (i < s.length && (comilla || s[i] !== "]")) {
        if (!comilla && (s[i] === '"' || s[i] === "'")) comilla = s[i];
        else if (comilla && s[i] === comilla) comilla = null;
        i++;
      }
      i++;
    } else if (ch === ":") {
      if (s[i + 1] === ":") {
        c++;
        i = fin(s, i + 2);
      } else {
        const inicio = i + 1;
        i = fin(s, inicio);
        const nombre = s.slice(inicio, i).toLowerCase();
        if (s[i] === "(") {
          const fuera = cierre(s, i);
          const interior = s.slice(i + 1, fuera);
          i = fuera + 1;
          if (nombre === "where") continue;
          if (nombre === "is" || nombre === "not" || nombre === "has") {
            const max = dividirComas(interior)
              .map(especificidad)
              .reduce(mayor, [0, 0, 0]);
            a += max[0];
            b += max[1];
            c += max[2];
            continue;
          }
        }
        b++;
      }
    } else if (/[a-zA-Z]/.test(ch)) {
      c++;
      i = fin(s, i);
    } else {
      i++; // *, espacios y combinadores
    }
  }
  return [a, b, c];
}

export function indiceGanador(selectores) {
  let mejor = 0;
  let mejorEsp = especificidad(selectores[0]);
  for (let i = 1; i < selectores.length; i++) {
    const esp = especificidad(selectores[i]);
    let gana = true;
    for (let k = 0; k < 3; k++) {
      if (esp[k] !== mejorEsp[k]) {
        gana = esp[k] > mejorEsp[k];
        break;
      }
    }
    if (gana) {
      mejor = i;
      mejorEsp = esp;
    }
  }
  return mejor;
}
`,
  },
  hints: [
    "Recorre el selector carácter a carácter: # suma a, . y [ suman b, : (una sola) suma b, :: suma c, y una letra inicia un elemento que suma c.",
    "Para :is/:not/:has, divide el contenido del paréntesis por las comas del primer nivel, calcula la especificidad de cada trozo con la misma función y quédate con la mayor, comparando columna a columna (no sumes las ramas).",
    "Compara [a,b,c] de izquierda a derecha y para en la primera columna distinta. Con >= en la comparación, el último gana los empates.",
  ],
};

const cascada: ExerciseDef = {
  id: "css-cascada-resolver-propiedad",
  title: "Resolver la cascada de una propiedad",
  concepts: ["css.cascada"],
  instructions:
    "Implementa valorFinal(declaraciones, propiedad). Cada declaración es { propiedad, valor, especificidad: [a,b,c], importante?, capa?, enLinea? }, y su posición en el array es su orden de aparición. capa es el índice de la capa según el orden de @layer (0 = la primera declarada); si no hay capa, es una declaración sin capa. Considera solo estilos de autor. Orden de comparación, de menor a mayor: (1) importante frente a normal: gana cualquiera con !important; (2) a igual importancia, un estilo en línea (enLinea) gana a los que no lo son; (3) la capa: en declaraciones normales, sin capa gana a todas las capas y entre capas gana la de índice mayor; en declaraciones importantes se invierte: gana la capa de índice menor y cualquier capa gana a lo que no tiene capa; (4) especificidad columna a columna; (5) orden de aparición (gana la última). Devuelve el valor ganador, o undefined si ninguna declaración da valor a la propiedad.",
  starter: {
    "/cascada.js": `export function valorFinal(declaraciones, propiedad) {
  // Por ahora gana la última que coincida
  let valor;
  for (const d of declaraciones) {
    if (d.propiedad === propiedad) valor = d.valor;
  }
  return valor;
}
`,
  },
  tests: {
    "/cascada.test.js": `import { valorFinal } from "./cascada";

const d = (valor, extra = {}) => ({ propiedad: "color", valor, especificidad: [0, 0, 1], ...extra });

describe("valorFinal", () => {
  test("sin declaraciones para la propiedad devuelve undefined", () => {
    expect(valorFinal([], "color")).toBeUndefined();
    expect(valorFinal([{ propiedad: "margin", valor: "0", especificidad: [0, 0, 1] }], "color")).toBeUndefined();
  });

  test("ignora las declaraciones de otras propiedades", () => {
    const reglas = [d("red"), { propiedad: "margin", valor: "0", especificidad: [1, 0, 0] }];
    expect(valorFinal(reglas, "color")).toBe("red");
  });

  test("a igual especificidad gana la última", () => {
    expect(valorFinal([d("red"), d("blue")], "color")).toBe("blue");
  });

  test("la especificidad gana al orden, columna a columna", () => {
    const reglas = [
      d("navy", { especificidad: [1, 0, 1] }),
      d("crimson", { especificidad: [0, 3, 0] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("navy");
    const reglas2 = [
      d("a", { especificidad: [0, 2, 0] }),
      d("b", { especificidad: [0, 1, 5] }),
    ];
    expect(valorFinal(reglas2, "color")).toBe("a");
  });

  test("!important gana a la especificidad", () => {
    const reglas = [
      d("gris", { especificidad: [0, 1, 0], importante: true }),
      d("azul", { especificidad: [1, 0, 0] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("gris");
  });

  test("entre dos !important decide la especificidad y luego el orden", () => {
    expect(
      valorFinal(
        [d("x", { importante: true, especificidad: [0, 0, 1] }), d("y", { importante: true, especificidad: [0, 1, 0] })],
        "color",
      ),
    ).toBe("y");
    expect(valorFinal([d("x", { importante: true }), d("y", { importante: true })], "color")).toBe("y");
  });

  test("el estilo en línea gana a lo normal, sea cual sea la especificidad", () => {
    const reglas = [
      d("enlinea", { enLinea: true, especificidad: [0, 0, 0] }),
      d("id", { especificidad: [1, 0, 0] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("enlinea");
  });

  test("un !important de hoja gana al estilo en línea normal", () => {
    const reglas = [d("enlinea", { enLinea: true }), d("fuerte", { importante: true })];
    expect(valorFinal(reglas, "color")).toBe("fuerte");
  });

  test("en declaraciones normales, sin capa gana a cualquier capa", () => {
    const reglas = [
      d("capa", { capa: 2, especificidad: [1, 0, 0] }),
      d("suelta", { especificidad: [0, 0, 1] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("suelta");
  });

  test("en declaraciones normales gana la capa declarada más tarde, antes que la especificidad", () => {
    const reglas = [
      d("components", { capa: 1, especificidad: [1, 0, 0] }),
      d("utilities", { capa: 2, especificidad: [0, 1, 0] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("utilities");
  });

  test("con !important el orden de las capas se invierte y las capas ganan a lo suelto", () => {
    const reglas = [
      d("a", { capa: 0, importante: true }),
      d("b", { capa: 1, importante: true }),
      d("suelta", { importante: true, especificidad: [1, 0, 0] }),
    ];
    expect(valorFinal(reglas, "color")).toBe("a");
  });
});
`,
  },
  solution: {
    "/cascada.js": `function claveNormal(d) {
  return [
    d.enLinea ? 1 : 0,
    d.capa === undefined ? Infinity : d.capa,
    ...d.especificidad,
  ];
}

function claveImportante(d) {
  return [
    d.enLinea ? 1 : 0,
    d.capa === undefined ? -Infinity : -d.capa,
    ...d.especificidad,
  ];
}

function comparar(x, y) {
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  }
  return 0;
}

export function valorFinal(declaraciones, propiedad) {
  let mejor;
  let mejorImportante = false;
  let mejorClave;
  declaraciones.forEach((d) => {
    if (d.propiedad !== propiedad) return;
    const importante = Boolean(d.importante);
    const clave = importante ? claveImportante(d) : claveNormal(d);
    let gana;
    if (mejor === undefined) gana = true;
    else if (importante !== mejorImportante) gana = importante;
    else gana = comparar(clave, mejorClave) >= 0;
    if (gana) {
      mejor = d;
      mejorImportante = importante;
      mejorClave = clave;
    }
  });
  return mejor === undefined ? undefined : mejor.valor;
}
`,
  },
  hints: [
    "Convierte cada declaración en una clave comparable: [enLinea, rangoDeCapa, a, b, c]. El orden de aparición se resuelve recorriendo el array y quedándote con la nueva si es mayor o igual.",
    "Primero decide si hay alguna importante: si la declaración actual y la mejor difieren en importancia, gana la importante.",
    "El rango de capa cambia con la importancia: normal, sin capa = Infinity y mayor índice = mayor rango; importante, sin capa = -Infinity y mayor índice = menor rango (usa el índice negado).",
  ],
};

const caja: ExerciseDef = {
  id: "css-box-model-tamano-caja",
  title: "Tamaño total de una caja: content-box frente a border-box",
  concepts: ["css.box-model"],
  instructions:
    "Implementa tamanoCaja({ width, height, padding = 0, border = 0, margin = 0, boxSizing = \"content-box\" }), donde padding, border y margin son un número aplicado a los cuatro lados. Devuelve { contenido: { ancho, alto }, cajaBorde: { ancho, alto }, cajaMargen: { ancho, alto } }. Con content-box, width y height son el contenido; con border-box incluyen padding y borde (el contenido nunca baja de 0). cajaBorde es contenido + padding + borde, y cajaMargen suma además el margen. Implementa también desborda(anchoContenedor, caja), que devuelve true si el ancho de la cajaMargen es mayor que el del contenedor (el caso de un campo con width: 100% y padding).",
  starter: {
    "/caja.js": `export function tamanoCaja({ width, height, padding = 0, border = 0, margin = 0, boxSizing = "content-box" }) {
  // Por ahora trata siempre width y height como el tamaño total
  return {
    contenido: { ancho: width, alto: height },
    cajaBorde: { ancho: width, alto: height },
    cajaMargen: { ancho: width, alto: height },
  };
}

export function desborda(anchoContenedor, caja) {
  return false;
}
`,
  },
  tests: {
    "/caja.test.js": `import { tamanoCaja, desborda } from "./caja";

const base = { width: 160, height: 80, padding: 20, border: 8 };

describe("tamanoCaja", () => {
  test("content-box: width es el contenido y el resto se suma", () => {
    const t = tamanoCaja({ ...base, boxSizing: "content-box" });
    expect(t.contenido).toEqual({ ancho: 160, alto: 80 });
    expect(t.cajaBorde).toEqual({ ancho: 216, alto: 136 });
  });

  test("content-box es el valor por defecto", () => {
    expect(tamanoCaja(base).cajaBorde).toEqual({ ancho: 216, alto: 136 });
  });

  test("border-box: width incluye padding y borde", () => {
    const t = tamanoCaja({ ...base, boxSizing: "border-box" });
    expect(t.cajaBorde).toEqual({ ancho: 160, alto: 80 });
    expect(t.contenido).toEqual({ ancho: 104, alto: 24 });
  });

  test("el margen se suma por fuera en ambos modelos", () => {
    expect(tamanoCaja({ ...base, margin: 10 }).cajaMargen).toEqual({ ancho: 236, alto: 156 });
    expect(tamanoCaja({ ...base, margin: 10, boxSizing: "border-box" }).cajaMargen).toEqual({
      ancho: 180,
      alto: 100,
    });
  });

  test("el contenido no puede ser negativo con border-box", () => {
    const t = tamanoCaja({ width: 20, height: 20, padding: 15, border: 5, boxSizing: "border-box" });
    expect(t.contenido).toEqual({ ancho: 0, alto: 0 });
    expect(t.cajaBorde).toEqual({ ancho: 40, alto: 40 });
  });
});

describe("desborda", () => {
  test("un campo con width igual al contenedor y padding se sale con content-box", () => {
    const campo = { width: 360, height: 40, padding: 16, border: 1 };
    expect(desborda(360, campo)).toBe(true);
  });

  test("con border-box el mismo campo cabe", () => {
    const campo = { width: 360, height: 40, padding: 16, border: 1, boxSizing: "border-box" };
    expect(desborda(360, campo)).toBe(false);
  });

  test("el margen también cuenta", () => {
    const campo = { width: 360, height: 40, boxSizing: "border-box", margin: 8 };
    expect(desborda(360, campo)).toBe(true);
    expect(desborda(376, campo)).toBe(false);
  });
});
`,
  },
  solution: {
    "/caja.js": `export function tamanoCaja({ width, height, padding = 0, border = 0, margin = 0, boxSizing = "content-box" }) {
  const extra = 2 * (padding + border);
  const contenidoAncho = boxSizing === "border-box" ? Math.max(0, width - extra) : width;
  const contenidoAlto = boxSizing === "border-box" ? Math.max(0, height - extra) : height;
  const bordeAncho = contenidoAncho + extra;
  const bordeAlto = contenidoAlto + extra;
  return {
    contenido: { ancho: contenidoAncho, alto: contenidoAlto },
    cajaBorde: { ancho: bordeAncho, alto: bordeAlto },
    cajaMargen: { ancho: bordeAncho + 2 * margin, alto: bordeAlto + 2 * margin },
  };
}

export function desborda(anchoContenedor, caja) {
  return tamanoCaja(caja).cajaMargen.ancho > anchoContenedor;
}
`,
  },
  hints: [
    "Los lados horizontales (o verticales) aportan 2 * (padding + border) al tamaño de la caja de borde.",
    "Con border-box el contenido es width menos ese extra, con un mínimo de 0 (Math.max). La caja de borde es entonces contenido + extra, que puede superar a width si no cabe.",
    "desborda solo necesita el ancho de cajaMargen, que ya calcula tamanoCaja.",
  ],
};

const unidades: ExerciseDef = {
  id: "css-box-model-conversor-unidades",
  title: "Conversor de unidades a píxeles",
  concepts: ["css.box-model"],
  instructions:
    "Implementa aPx(valor, unidad, contexto) para las unidades px, rem, em, %, vw y vh, y aRem(px, raiz = 16), que devuelve una cadena como \"1.5rem\". El contexto tiene { raiz = 16, fontSize = 16, fontSizeDelPadre = fontSize, propiedad = \"\", viewport = { ancho: 1280, alto: 800 }, contenedor = 0 }. rem se mide contra raiz (el font-size del elemento raíz); em contra fontSize, salvo cuando propiedad es \"font-size\", donde se mide contra fontSizeDelPadre; % se mide contra contenedor (el ancho del bloque contenedor, como en width); vw y vh son el 1 % del ancho y del alto del viewport. Una unidad desconocida debe lanzar un Error con el mensaje \"Unidad no soportada: <unidad>\".",
  starter: {
    "/unidades.js": `export function aPx(valor, unidad, contexto = {}) {
  // Por ahora devuelve el valor tal cual
  return valor;
}

export function aRem(px, raiz = 16) {
  return px + "px";
}
`,
  },
  tests: {
    "/unidades.test.js": `import { aPx, aRem } from "./unidades";

describe("aPx", () => {
  test("px se queda igual", () => {
    expect(aPx(24, "px")).toBe(24);
  });

  test("rem usa el tamaño de la raíz, no el del elemento", () => {
    expect(aPx(1.5, "rem")).toBe(24);
    expect(aPx(1.5, "rem", { raiz: 20, fontSize: 40 })).toBe(30);
  });

  test("em usa el font-size del propio elemento", () => {
    expect(aPx(2, "em", { fontSize: 18 })).toBe(36);
  });

  test("em dentro de font-size usa el tamaño del padre y se compone", () => {
    const nivel1 = aPx(1.5, "em", { propiedad: "font-size", fontSizeDelPadre: 16 });
    expect(nivel1).toBe(24);
    const nivel2 = aPx(1.5, "em", { propiedad: "font-size", fontSizeDelPadre: nivel1 });
    expect(nivel2).toBe(36);
  });

  test("% se mide contra el contenedor", () => {
    expect(aPx(50, "%", { contenedor: 640 })).toBe(320);
  });

  test("vw y vh miden el 1 % del viewport", () => {
    expect(aPx(50, "vw", { viewport: { ancho: 390, alto: 844 } })).toBe(195);
    expect(aPx(10, "vh", { viewport: { ancho: 390, alto: 844 } })).toBeCloseTo(84.4);
  });

  test("una unidad desconocida lanza un error", () => {
    expect(() => aPx(1, "furlong")).toThrow("Unidad no soportada: furlong");
  });
});

describe("aRem", () => {
  test("convierte píxeles a rem con raíz de 16px", () => {
    expect(aRem(24)).toBe("1.5rem");
    expect(aRem(16)).toBe("1rem");
    expect(aRem(10)).toBe("0.625rem");
  });

  test("admite otra raíz", () => {
    expect(aRem(30, 20)).toBe("1.5rem");
  });
});
`,
  },
  solution: {
    "/unidades.js": `export function aPx(valor, unidad, contexto = {}) {
  const {
    raiz = 16,
    fontSize = 16,
    fontSizeDelPadre = fontSize,
    propiedad = "",
    viewport = { ancho: 1280, alto: 800 },
    contenedor = 0,
  } = contexto;
  switch (unidad) {
    case "px":
      return valor;
    case "rem":
      return valor * raiz;
    case "em":
      return valor * (propiedad === "font-size" ? fontSizeDelPadre : fontSize);
    case "%":
      return (valor / 100) * contenedor;
    case "vw":
      return (valor / 100) * viewport.ancho;
    case "vh":
      return (valor / 100) * viewport.alto;
    default:
      throw new Error("Unidad no soportada: " + unidad);
  }
}

export function aRem(px, raiz = 16) {
  return px / raiz + "rem";
}
`,
  },
  hints: [
    "Un switch sobre la unidad deja cada fórmula en una línea; el caso por defecto lanza el error.",
    "em depende de la propiedad: en font-size mira al padre, en cualquier otra al propio elemento.",
    "aRem es una división; String(24 / 16) ya es \"1.5\".",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [especificidad, cascada, caja, unidades];
