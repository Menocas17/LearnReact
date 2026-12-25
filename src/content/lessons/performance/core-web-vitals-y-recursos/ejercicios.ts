import type { ExerciseDef } from "@/content/types";

const clasificarVitales: ExerciseDef = {
  id: "wv-clasificar-vitales",
  title: "Clasifica las métricas en el percentil 75",
  concepts: ["perf.web-vitals"],
  instructions: `El informe de campo de la landing trae las muestras de cada visita. Implementa tres funciones en \`/vitales.js\`:

1. \`clasificar(metrica, valor)\` devuelve \`"bueno"\`, \`"mejorable"\` o \`"malo"\` con los umbrales de web.dev: LCP en milisegundos (bueno ≤ 2500, malo > 4000), INP en milisegundos (bueno ≤ 200, malo > 500) y CLS sin unidad (bueno ≤ 0.1, malo > 0.25). Lo que queda en medio es \`"mejorable"\`. Los límites son inclusivos hacia «bueno» y «mejorable». Con una métrica que no sea \`"lcp"\`, \`"inp"\` o \`"cls"\` lanza un \`Error\`.
2. \`percentil75(valores)\` devuelve el percentil 75 por el método del rango más cercano: se ordenan los valores de menor a mayor (sin modificar el array recibido) y se toma el de la posición \`Math.ceil(0.75 * n)\` (contando desde 1). Con un array vacío devuelve \`null\`. Es una definición de este ejercicio: web.dev solo dice «percentil 75» y cada herramienta lo calcula a su manera.
3. \`evaluar(muestras)\` recibe \`{ lcp: number[], inp: number[], cls: number[] }\` (cualquier clave puede faltar o estar vacía) y devuelve un objeto con una entrada por cada métrica presente: \`{ p75, estado }\`. Si no hay muestras, \`{ p75: null, estado: null }\`.`,
  starter: {
    "/vitales.js": `export function clasificar(metrica, valor) {
  // TODO: umbrales de web.dev
  return "bueno";
}

export function percentil75(valores) {
  // TODO: rango más cercano
  return valores[0] ?? null;
}

export function evaluar(muestras) {
  // TODO
  return {};
}
`,
  },
  tests: {
    "/vitales.test.js": `import { clasificar, percentil75, evaluar } from "./vitales";

describe("clasificar", () => {
  test("LCP: 2500 es bueno, 4000 mejorable, 4001 malo", () => {
    expect(clasificar("lcp", 2500)).toBe("bueno");
    expect(clasificar("lcp", 2501)).toBe("mejorable");
    expect(clasificar("lcp", 4000)).toBe("mejorable");
    expect(clasificar("lcp", 4001)).toBe("malo");
  });
  test("INP: 200 es bueno, 500 mejorable, 501 malo", () => {
    expect(clasificar("inp", 200)).toBe("bueno");
    expect(clasificar("inp", 230)).toBe("mejorable");
    expect(clasificar("inp", 500)).toBe("mejorable");
    expect(clasificar("inp", 501)).toBe("malo");
  });
  test("CLS: 0.1 es bueno, 0.25 mejorable, más es malo", () => {
    expect(clasificar("cls", 0.1)).toBe("bueno");
    expect(clasificar("cls", 0.12)).toBe("mejorable");
    expect(clasificar("cls", 0.25)).toBe("mejorable");
    expect(clasificar("cls", 0.26)).toBe("malo");
  });
  test("una métrica desconocida lanza", () => {
    expect(() => clasificar("fid", 100)).toThrow();
  });
});

describe("percentil75", () => {
  test("rango más cercano: ceil(0.75 * n)", () => {
    expect(percentil75([10, 20, 30, 40])).toBe(30);
    expect(percentil75([5])).toBe(5);
    expect(percentil75([1, 2, 3, 4, 5])).toBe(4);
    expect(percentil75([8, 1, 6, 3, 9, 2, 7, 4])).toBe(7);
    expect(percentil75([100, 9, 20, 3])).toBe(20);
    expect(percentil75([950, 1200, 80, 2300, 400, 15])).toBe(1200);
  });
  test("no modifica el array y admite decimales", () => {
    const v = [0.3, 0.01, 0.2, 0.05];
    expect(percentil75(v)).toBe(0.2);
    expect(v).toEqual([0.3, 0.01, 0.2, 0.05]);
  });
  test("array vacío: null", () => {
    expect(percentil75([])).toBeNull();
  });
});

describe("evaluar", () => {
  test("la media engaña, el percentil 75 no", () => {
    // Cuatro visitas rápidas y una muy lenta: el p75 es 1900 (la lenta queda fuera del 75 %)
    const r = evaluar({ lcp: [1200, 1500, 1800, 1900, 9000] });
    expect(r.lcp).toEqual({ p75: 1900, estado: "bueno" });
  });
  test("varias métricas, cada una con su umbral", () => {
    const r = evaluar({
      lcp: [2000, 2200, 2400, 2400],
      inp: [100, 150, 230, 230],
      cls: [0.01, 0.05, 0.12, 0.12],
    });
    expect(r).toEqual({
      lcp: { p75: 2400, estado: "bueno" },
      inp: { p75: 230, estado: "mejorable" },
      cls: { p75: 0.12, estado: "mejorable" },
    });
  });
  test("sin muestras o ausente", () => {
    expect(evaluar({ lcp: [], inp: [300, 800] })).toEqual({
      lcp: { p75: null, estado: null },
      inp: { p75: 800, estado: "malo" },
    });
  });
});
`,
  },
  solution: {
    "/vitales.js": `const UMBRALES = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
};

export function clasificar(metrica, valor) {
  const umbral = UMBRALES[metrica];
  if (!umbral) throw new Error("Métrica desconocida: " + metrica);
  if (valor <= umbral[0]) return "bueno";
  if (valor <= umbral[1]) return "mejorable";
  return "malo";
}

export function percentil75(valores) {
  if (valores.length === 0) return null;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.ceil(0.75 * orden.length) - 1];
}

export function evaluar(muestras) {
  const resultado = {};
  for (const metrica of Object.keys(muestras)) {
    const p75 = percentil75(muestras[metrica]);
    resultado[metrica] = { p75, estado: p75 === null ? null : clasificar(metrica, p75) };
  }
  return resultado;
}
`,
  },
  hints: [
    "Un array de umbrales por métrica, [bueno, mejorable], evita tres if casi iguales.",
    "`sort()` sin comparador ordena como texto: usa `(a, b) => a - b` y copia el array antes.",
    "Con n = 4 el rango es ceil(3) = 3, es decir, el índice 2 del array ordenado.",
  ],
};

const clsVentanas: ExerciseDef = {
  id: "wv-cls-ventanas",
  title: "CLS: la mayor ventana de sesión",
  concepts: ["perf.web-vitals"],
  instructions: `Implementa \`calcularCls(cambios)\` en \`/cls.js\`. Recibe los desplazamientos de diseño (\`layout-shift\`) de una visita, ordenados por \`startTime\`: \`{ startTime, value, hadRecentInput }\` (\`startTime\` en ms). Devuelve el CLS siguiendo web.dev:

- Los desplazamientos con \`hadRecentInput: true\` (a menos de 500 ms de una entrada del usuario) no cuentan y no afectan a la agrupación.
- Los demás se agrupan en ventanas de sesión: un desplazamiento entra en la ventana abierta si pasó **menos de 1000 ms** desde el anterior que contó y **menos de 5000 ms** desde el primero de la ventana; si no, abre una ventana nueva (con exactamente 1000 ms o 5000 ms, abre una nueva).
- El CLS es la suma de la ventana mayor (0 si no hay desplazamientos).

Simplificación: trabajas con los datos ya recogidos; en el navegador se obtienen con un \`PerformanceObserver\` de tipo \`layout-shift\`.`,
  starter: {
    "/cls.js": `export function calcularCls(cambios) {
  // Ahora suma todos los desplazamientos, como se medía el CLS antes de las ventanas de sesión
  return cambios.reduce((suma, c) => suma + c.value, 0);
}
`,
  },
  tests: {
    "/cls.test.js": `import { calcularCls } from "./cls";

const s = (startTime, value, hadRecentInput = false) => ({ startTime, value, hadRecentInput });

describe("calcularCls", () => {
  test("sin desplazamientos es 0", () => {
    expect(calcularCls([])).toBe(0);
  });
  test("una sola ventana suma todos", () => {
    expect(calcularCls([s(100, 0.25), s(600, 0.5)])).toBeCloseTo(0.75, 10);
  });
  test("gana la ventana mayor, no la suma total", () => {
    const r = calcularCls([s(1000, 0.05), s(1500, 0.05), s(2800, 0.08), s(3200, 0.07), s(4100, 0.02), s(5900, 0.01)]);
    expect(r).toBeCloseTo(0.17, 10);
  });
  test("con exactamente 1000 ms de hueco se abre una ventana nueva", () => {
    expect(calcularCls([s(0, 0.1), s(1000, 0.2)])).toBeCloseTo(0.2, 10);
    expect(calcularCls([s(0, 0.1), s(999, 0.2)])).toBeCloseTo(0.3, 10);
  });
  test("tope de 5000 ms desde el primero de la ventana", () => {
    const cadena = Array.from({ length: 8 }, (_, i) => s(i * 900, 0.01));
    expect(calcularCls(cadena)).toBeCloseTo(0.06, 10);
    expect(calcularCls([s(0, 0.1), s(900, 0.1), s(1800, 0.1), s(2700, 0.1), s(3600, 0.1), s(4500, 0.1), s(4999, 0.1)])).toBeCloseTo(0.7, 10);
    expect(calcularCls([s(0, 0.1), s(900, 0.1), s(1800, 0.1), s(2700, 0.1), s(3600, 0.1), s(4500, 0.1), s(5000, 0.1)])).toBeCloseTo(0.6, 10);
  });
  test("los desplazamientos con entrada reciente se ignoran y no unen ventanas", () => {
    expect(calcularCls([s(0, 0.1), s(500, 5, true), s(1400, 0.1)])).toBeCloseTo(0.1, 10);
    expect(calcularCls([s(0, 0.1), s(900, 0.2, true), s(1800, 0.1)])).toBeCloseTo(0.1, 10);
    expect(calcularCls([s(0, 0.1), s(900, 0.2, true), s(950, 0.1)])).toBeCloseTo(0.2, 10);
  });
  test("no modifica la entrada", () => {
    const e = [s(0, 0.1), s(100, 0.1)];
    calcularCls(e);
    expect(e).toEqual([s(0, 0.1), s(100, 0.1)]);
  });
});
`,
  },
  solution: {
    "/cls.js": `export function calcularCls(cambios) {
  let max = 0;
  let suma = 0;
  let inicio = 0;
  let previo = 0;
  let abierta = false;
  for (const { startTime, value, hadRecentInput } of cambios) {
    if (hadRecentInput) continue;
    if (abierta && startTime - previo < 1000 && startTime - inicio < 5000) {
      suma += value;
    } else {
      suma = value;
      inicio = startTime;
      abierta = true;
    }
    previo = startTime;
    max = Math.max(max, suma);
  }
  return max;
}
`,
  },
  hints: [
    "Necesitas recordar tres cosas de la ventana abierta: su suma, el inicio y el último desplazamiento que contó.",
    "Los ignorados por entrada reciente se saltan antes de mirar los huecos: no actualizan «el último».",
    "Lleva el máximo de las sumas mientras recorres la lista.",
  ],
};

const imgTipos: ExerciseDef = {
  id: "wv-img-props-tipos",
  title: "Un tipo que impide la imagen hero perezosa",
  language: "ts",
  concepts: ["perf.imagenes-fuentes"],
  instructions: `Tu equipo tiene un componente \`<Img>\` y quiere que el compilador cace los dos errores que más cuestan en Web Vitals. Escribe el tipo \`ImgProps\` en \`/img.ts\` (sin \`any\`):

- Toda imagen lleva \`src\` y \`alt\` (texto) y **\`width\` y \`height\` obligatorios** (números): así el navegador reserva el hueco y no hay CLS.
- Una unión discriminada por \`rol\`:
  - \`rol: "hero"\` (el candidato a LCP): \`fetchPriority\` es **obligatorio y solo puede ser \`"high"\`**, y \`loading\`, si se escribe, solo puede ser \`"eager"\`. Una hero perezosa debe dar el error TS2322.
  - \`rol: "contenido"\` (debajo del pliegue): \`loading\` es **obligatorio y solo puede ser \`"lazy"\`**, y \`fetchPriority\`, si se escribe, solo puede ser \`"auto"\` o \`"low"\`.

El enunciado fija una regla de equipo, no una limitación de HTML: el navegador acepta otras combinaciones.`,
  starter: {
    "/img.ts": `export type ImgProps = {
  src: string;
  alt: string;
};
`,
  },
  tests: {
    "/img.test.ts": `const files = () => studentFiles();
const con = (extra: string) =>
  ({ ...files(), "/main.ts": 'import type { ImgProps } from "./img";\\n' + extra });

const H = '{ rol: "hero", src: "/h", alt: "", width: 8, height: 4, fetchPriority: "high"';
const C = '{ rol: "contenido", src: "/c", alt: "", width: 8, height: 4, loading: "lazy"';

describe("ImgProps", () => {
  test("no usa any", () => {
    for (const texto of Object.values(files())) expect(texto).not.toMatch(/\\bany\\b/);
  });
  test("los usos válidos compilan", async () => {
    await expectNoTypeErrors(
      con(
        "export const a: ImgProps = " + H + " };\\n" +
        "export const b: ImgProps = " + C + " };\\n" +
        "export const c: ImgProps = " + H + ', loading: "eager" };\\n' +
        "export const d: ImgProps = " + C + ', fetchPriority: "low" };\\n' +
        "export const e: ImgProps = " + C + ', fetchPriority: "auto" };',
      ),
    );
  });
  test("una hero con loading lazy da TS2322", async () => {
    await expectTypeError(con("export const a: ImgProps = " + H + ', loading: "lazy" };'), 2322);
  });
  test("una hero sin fetchPriority da TS2322", async () => {
    await expectTypeError(con('export const a: ImgProps = { rol: "hero", src: "/h", alt: "", width: 8, height: 4 };'), 2322);
  });
  test("un contenido con loading eager o sin loading da TS2322", async () => {
    await expectTypeError(con('export const a: ImgProps = { rol: "contenido", src: "/c", alt: "", width: 8, height: 4, loading: "eager" };'), 2322);
    await expectTypeError(con('export const a: ImgProps = { rol: "contenido", src: "/c", alt: "", width: 8, height: 4 };'), 2322);
  });
  test("un contenido con fetchPriority high da TS2322", async () => {
    await expectTypeError(con("export const a: ImgProps = " + C + ', fetchPriority: "high" };'), 2322);
  });
  test("width y height son obligatorios y numéricos", async () => {
    await expectTypeError(con('export const a: ImgProps = { rol: "hero", src: "/h", alt: "", height: 4, fetchPriority: "high" };'), 2322);
    await expectTypeError(con('export const a: ImgProps = { rol: "hero", src: "/h", alt: "", width: "8", height: 4, fetchPriority: "high" };'), 2322);
  });
  test("alt es obligatorio", async () => {
    await expectTypeError(con('export const a: ImgProps = { rol: "hero", src: "/h", width: 8, height: 4, fetchPriority: "high" };'), 2322);
  });
  test("rol es obligatorio", async () => {
    await expectTypeError(con('export const a: ImgProps = { src: "/h", alt: "", width: 8, height: 4, fetchPriority: "high" };'), 2322);
  });
});
`,
  },
  solution: {
    "/img.ts": `type Comun = { src: string; alt: string; width: number; height: number };

export type ImgProps =
  | (Comun & { rol: "hero"; loading?: "eager"; fetchPriority: "high" })
  | (Comun & { rol: "contenido"; loading: "lazy"; fetchPriority?: "auto" | "low" });
`,
  },
  hints: [
    "Define primero lo común (src, alt, width, height) y combina con `&` cada variante.",
    "Una unión discriminada necesita una propiedad con tipo literal distinto en cada miembro: `rol`.",
    "Una propiedad opcional con un literal (`loading?: \"eager\"`) acepta omitirla o ese valor, nada más.",
  ],
};

const galeria: ExerciseDef = {
  id: "wv-galeria-react",
  title: "Una galería que cuida LCP y CLS",
  language: "tsx",
  concepts: ["perf.imagenes-fuentes"],
  instructions: `Arregla \`<Galeria>\` en \`/galeria.tsx\`. Recibe \`fotos\` (\`{ src, alt, width, height, srcSet?, sizes? }[]\`) y pinta un \`<img>\` por foto, en el mismo orden. Reglas:

- Todas las imágenes llevan \`src\`, \`alt\`, \`width\` y \`height\` (para reservar el hueco y evitar el CLS). \`srcSet\` y \`sizes\` solo se escriben si la foto los trae.
- La **primera** es el candidato a LCP: \`fetchPriority="high"\` y **sin** \`loading\`.
- Las demás son perezosas: \`loading="lazy"\` y sin \`fetchPriority\`.

Simplificación: aquí solo compruebas atributos del DOM (el runner no tiene diseño ni red, así que no mide LCP ni CLS reales).`,
  starter: {
    "/galeria.tsx": `export type Foto = {
  src: string;
  alt: string;
  width: number;
  height: number;
  srcSet?: string;
  sizes?: string;
};

export function Galeria({ fotos }: { fotos: Foto[] }) {
  return (
    <div>
      {fotos.map((f) => (
        <img key={f.src} src={f.src} />
      ))}
    </div>
  );
}
`,
  },
  tests: {
    "/galeria.test.tsx": `import { render } from "learnreact/dom";
import { Galeria } from "./galeria";

// En un navegador getAttribute no distingue mayúsculas; en el DOM de linkedom sí.
const attr = (el: Element, nombre: string) =>
  [...el.attributes].find((a) => a.name.toLowerCase() === nombre)?.value ?? null;

const fotos = [
  { src: "/a.avif", alt: "Portada", width: 800, height: 400, srcSet: "/a-480.avif 480w, /a.avif 800w", sizes: "(width <= 600px) 480px, 800px" },
  { src: "/b.avif", alt: "Curso B", width: 300, height: 200 },
  { src: "/c.avif", alt: "", width: 300, height: 200 },
];

describe("Galeria", () => {
  test("la primera: prioridad alta y no perezosa", async () => {
    const view = await render(<Galeria fotos={fotos} />);
    const [a] = view.queryAll("img");
    expect(attr(a, "fetchpriority")).toBe("high");
    expect(attr(a, "loading")).toBeNull();
  });
  test("las demás: perezosas y sin prioridad", async () => {
    const view = await render(<Galeria fotos={fotos} />);
    const imgs = view.queryAll("img");
    expect(imgs).toHaveLength(3);
    for (const img of imgs.slice(1)) {
      expect(attr(img, "loading")).toBe("lazy");
      expect(attr(img, "fetchpriority")).toBeNull();
    }
  });
  test("todas reservan su hueco y conservan alt y src (también alt vacío)", async () => {
    const view = await render(<Galeria fotos={fotos} />);
    view.queryAll("img").forEach((img, i) => {
      expect(attr(img, "src")).toBe(fotos[i].src);
      expect(attr(img, "alt")).toBe(fotos[i].alt);
      expect(attr(img, "width")).toBe(String(fotos[i].width));
      expect(attr(img, "height")).toBe(String(fotos[i].height));
    });
  });
  test("srcset y sizes solo si la foto los trae", async () => {
    const view = await render(<Galeria fotos={fotos} />);
    const [a, b] = view.queryAll("img");
    expect(attr(a, "srcset")).toBe("/a-480.avif 480w, /a.avif 800w");
    expect(attr(a, "sizes")).toBe("(width <= 600px) 480px, 800px");
    expect(attr(b, "srcset")).toBeNull();
    expect(attr(b, "sizes")).toBeNull();
  });
  test("una sola foto es la hero; sin fotos no hay imágenes", async () => {
    const una = await render(<Galeria fotos={[fotos[1]]} />);
    expect(attr(una.queryAll("img")[0], "fetchpriority")).toBe("high");
    expect(attr(una.queryAll("img")[0], "loading")).toBeNull();
    const ninguna = await render(<Galeria fotos={[]} />);
    expect(ninguna.queryAll("img")).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/galeria.tsx": `export type Foto = {
  src: string;
  alt: string;
  width: number;
  height: number;
  srcSet?: string;
  sizes?: string;
};

export function Galeria({ fotos }: { fotos: Foto[] }) {
  return (
    <div>
      {fotos.map((f, i) => (
        <img
          key={f.src}
          src={f.src}
          alt={f.alt}
          width={f.width}
          height={f.height}
          srcSet={f.srcSet}
          sizes={f.sizes}
          fetchPriority={i === 0 ? "high" : undefined}
          loading={i === 0 ? undefined : "lazy"}
        />
      ))}
    </div>
  );
}
`,
  },
  hints: [
    "En React un atributo con valor `undefined` no se escribe en el DOM.",
    "`fetchPriority` en JSX se convierte en el atributo `fetchpriority`.",
    "El índice de `map` te dice si es la primera.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [clasificarVitales, clsVentanas, imgTipos, galeria];
