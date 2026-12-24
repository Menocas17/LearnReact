import type { ExerciseDef } from "@/content/types";

const boton: ExerciseDef = {
  id: "cprops-boton",
  title: "Un Boton con variantes y props reenviadas",
  language: "tsx",
  concepts: ["react.componentes-props"],
  instructions:
    "Implementa el componente `Boton` de /boton.tsx. Recibe `variante` (por defecto `\"primario\"`), `className` (opcional), `children` y cualquier otra prop. Debe pintar un `<button>` cuyo atributo `class` sea `btn btn-<variante>` seguido de `className` si existe (separados por un espacio, sin espacios sobrantes), con `children` dentro, y reenviar al `<button>` el resto de las props (`type`, `disabled`, `aria-label`, `data-*`…). La prop `variante` no debe acabar como atributo del DOM, y el componente no debe modificar el objeto de props que recibe.",
  starter: {
    "/boton.tsx": `export function Boton({ children }: { children?: unknown }) {
  return <button>{children as string}</button>;
}
`,
  },
  tests: {
    "/boton.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { Boton } from "./boton";

function atributos(html: string): Record<string, string> {
  const abre = html.match(/^<button([^>]*)>/);
  if (!abre) throw new Error("No empieza por <button>: " + html);
  const out: Record<string, string> = {};
  for (const m of abre[1].matchAll(/ ([\\w-]+)(?:="([^"]*)")?/g)) out[m[1]] = m[2] ?? "";
  return out;
}

describe("Boton", () => {
  test("variante por defecto y children", () => {
    const html = renderToStaticMarkup(<Boton>Guardar</Boton>);
    expect(html.startsWith("<button")).toBe(true);
    expect(html.endsWith(">Guardar</button>")).toBe(true);
    expect(atributos(html)).toEqual({ class: "btn btn-primario" });
  });

  test("variante explícita", () => {
    expect(atributos(renderToStaticMarkup(<Boton variante="peligro">x</Boton>)).class).toBe("btn btn-peligro");
  });

  test("className se añade al final, sin espacios sobrantes", () => {
    expect(atributos(renderToStaticMarkup(<Boton className="grande">x</Boton>)).class).toBe("btn btn-primario grande");
    expect(atributos(renderToStaticMarkup(<Boton className="">x</Boton>)).class).toBe("btn btn-primario");
  });

  test("reenvía el resto de props y no deja pasar variante", () => {
    const html = renderToStaticMarkup(
      <Boton variante="secundario" type="submit" disabled aria-label="Enviar" data-id={7}>
        Enviar
      </Boton>,
    );
    expect(atributos(html)).toEqual({
      class: "btn btn-secundario",
      type: "submit",
      disabled: "",
      "aria-label": "Enviar",
      "data-id": "7",
    });
    expect(html).not.toContain("variante");
  });

  test("los hijos pueden ser elementos", () => {
    const html = renderToStaticMarkup(
      <Boton>
        <b>Ok</b>
      </Boton>,
    );
    expect(html).toContain("><b>Ok</b></button>");
  });

  test("el orden en que se pasan las props no altera la clase", () => {
    const html = renderToStaticMarkup(<Boton className="x" variante="peligro" />);
    expect(atributos(html).class).toBe("btn btn-peligro x");
  });

  test("no modifica el objeto de props", () => {
    const props = Object.freeze({ variante: "peligro", className: "x", children: "a" });
    expect(() => renderToStaticMarkup(<Boton {...props} />)).not.toThrow();
    expect(props).toEqual({ variante: "peligro", className: "x", children: "a" });
  });
});
`,
  },
  solution: {
    "/boton.tsx": `export function Boton({
  variante = "primario",
  className,
  children,
  ...resto
}: {
  variante?: string;
  className?: string;
  children?: unknown;
  [prop: string]: unknown;
}) {
  const clases = ["btn", "btn-" + variante, className].filter(Boolean).join(" ");
  return (
    <button {...resto} className={clases}>
      {children as string}
    </button>
  );
}
`,
  },
  hints: [
    "Desestructura lo que necesitas por nombre y recoge el resto con ...resto.",
    "Construye la clase con un array y filter(Boolean) antes de unirlo con join(\" \"): así className vacío o ausente no deja espacios.",
    "Escribe {...resto} ANTES de className=…: en JSX gana la última, y así nadie puede pisar la clase calculada.",
  ],
};

const panel: ExerciseDef = {
  id: "cprops-panel",
  title: "Panel con huecos y su versión especializada",
  language: "tsx",
  concepts: ["react.composicion"],
  instructions:
    "En /panel.tsx implementa dos componentes. `Panel({ titulo, acciones, clase, children })` devuelve exactamente `<section class=\"panel\"><header><h2>TÍTULO</h2>ACCIONES</header><div class=\"panel-cuerpo\">CHILDREN</div></section>`; `acciones` y `children` son JSX opcionales que se colocan donde indica el esquema (si faltan, no se pinta nada en su sitio); si se pasa `clase`, el atributo de la `section` pasa a ser `panel <clase>`. `ZonaPeligro({ acciones, children })` es una especialización: renderiza un `Panel` con el título `Zona de peligro`, la clase `panel-peligro` y le pasa sus `acciones` y `children`. Ninguno de los dos debe ejecutar ni inspeccionar lo que recibe en `children`.",
  starter: {
    "/panel.tsx": `export function Panel({ titulo }: { titulo: string }) {
  return (
    <section className="panel">
      <h2>{titulo}</h2>
    </section>
  );
}

export function ZonaPeligro(_: { acciones?: unknown; children?: unknown }) {
  return null;
}
`,
  },
  tests: {
    "/panel.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { Panel, ZonaPeligro } from "./panel";

describe("Panel", () => {
  test("título y contenido", () => {
    expect(
      renderToStaticMarkup(
        <Panel titulo="Tareas">
          <p>Hola</p>
        </Panel>,
      ),
    ).toBe('<section class="panel"><header><h2>Tareas</h2></header><div class="panel-cuerpo"><p>Hola</p></div></section>');
  });

  test("las acciones se colocan en la cabecera", () => {
    expect(renderToStaticMarkup(<Panel titulo="Tareas" acciones={<button>Nueva</button>} />)).toBe(
      '<section class="panel"><header><h2>Tareas</h2><button>Nueva</button></header><div class="panel-cuerpo"></div></section>',
    );
  });

  test("clase extra", () => {
    expect(renderToStaticMarkup(<Panel titulo="X" clase="panel-azul" />)).toBe(
      '<section class="panel panel-azul"><header><h2>X</h2></header><div class="panel-cuerpo"></div></section>',
    );
  });

  test("admite varios hijos y no los ejecuta por su cuenta", () => {
    let veces = 0;
    function Fila({ n }: { n: number }) {
      veces++;
      return <li>{n}</li>;
    }
    const html = renderToStaticMarkup(
      <Panel titulo="Lista">
        <ul>
          <Fila n={1} />
          <Fila n={2} />
        </ul>
      </Panel>,
    );
    expect(html).toContain("<ul><li>1</li><li>2</li></ul>");
    expect(veces).toBe(2);
  });
});

describe("ZonaPeligro", () => {
  test("es un Panel con título y clase fijos", () => {
    expect(
      renderToStaticMarkup(
        <ZonaPeligro acciones={<button>Borrar</button>}>
          <p>Irreversible</p>
        </ZonaPeligro>,
      ),
    ).toBe(
      '<section class="panel panel-peligro"><header><h2>Zona de peligro</h2><button>Borrar</button></header><div class="panel-cuerpo"><p>Irreversible</p></div></section>',
    );
  });

  test("sin acciones ni contenido", () => {
    expect(renderToStaticMarkup(<ZonaPeligro />)).toBe(
      '<section class="panel panel-peligro"><header><h2>Zona de peligro</h2></header><div class="panel-cuerpo"></div></section>',
    );
  });

  test("los paneles son independientes entre sí", () => {
    const html = renderToStaticMarkup(
      <>
        <Panel titulo="A">uno</Panel>
        <ZonaPeligro>dos</ZonaPeligro>
      </>,
    );
    expect(html.match(/<section/g)?.length).toBe(2);
    expect(html).toContain('<section class="panel"><header><h2>A</h2>');
  });
});
`,
  },
  solution: {
    "/panel.tsx": `import type { ReactNode } from "react";

export function Panel({
  titulo,
  acciones,
  clase,
  children,
}: {
  titulo: string;
  acciones?: ReactNode;
  clase?: string;
  children?: ReactNode;
}) {
  return (
    <section className={clase ? "panel " + clase : "panel"}>
      <header>
        <h2>{titulo}</h2>
        {acciones}
      </header>
      <div className="panel-cuerpo">{children}</div>
    </section>
  );
}

export function ZonaPeligro({ acciones, children }: { acciones?: ReactNode; children?: ReactNode }) {
  return (
    <Panel titulo="Zona de peligro" clase="panel-peligro" acciones={acciones}>
      {children}
    </Panel>
  );
}
`,
  },
  hints: [
    "Los huecos son props con JSX (acciones) y children. Colócalos con llaves: {acciones} y {children}; si son undefined no pintan nada.",
    "ZonaPeligro no repite el marcado: usa <Panel …> y le pasa titulo, clase, acciones y sus propios children.",
  ],
};

const resumenPuro: ExerciseDef = {
  id: "cprops-resumen-puro",
  title: "Un resumen que no toca sus props",
  language: "tsx",
  concepts: ["react.componentes-props"],
  instructions:
    "El componente `Resumen({ titulo, etiquetas })` de /resumen.tsx pinta `<h3>` con el título en mayúsculas y una lista `<ul>` con las etiquetas ordenadas alfabéticamente; si no hay etiquetas, la lista contiene un único `<li>` con `(sin etiquetas)`. Funciona en una sola renderización, pero ordena y rellena el array que recibe del padre, y las props son de solo lectura: renderizarlo dos veces con las mismas props no da lo mismo y puede lanzar errores con arrays congelados. Corrígelo sin cambiar el resultado visible: no debe modificar ni el array de entrada ni ninguna otra cosa que existiera antes del renderizado.",
  starter: {
    "/resumen.tsx": `export function Resumen({ titulo, etiquetas }: { titulo: string; etiquetas: string[] }) {
  if (etiquetas.length === 0) etiquetas.push("(sin etiquetas)");
  etiquetas.sort();
  return (
    <div>
      <h3>{titulo.toUpperCase()}</h3>
      <ul>
        {etiquetas.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/resumen.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { Resumen } from "./resumen";

describe("Resumen", () => {
  test("título en mayúsculas y etiquetas ordenadas", () => {
    expect(renderToStaticMarkup(<Resumen titulo="Bugs" etiquetas={["b", "c", "a"]} />)).toBe(
      "<div><h3>BUGS</h3><ul><li>a</li><li>b</li><li>c</li></ul></div>",
    );
  });

  test("sin etiquetas muestra el marcador", () => {
    expect(renderToStaticMarkup(<Resumen titulo="Vacío" etiquetas={[]} />)).toBe(
      "<div><h3>VACÍO</h3><ul><li>(sin etiquetas)</li></ul></div>",
    );
  });

  test("no modifica el array de entrada", () => {
    const etiquetas = ["b", "a"];
    renderToStaticMarkup(<Resumen titulo="x" etiquetas={etiquetas} />);
    expect(etiquetas).toEqual(["b", "a"]);
    const vacio: string[] = [];
    renderToStaticMarkup(<Resumen titulo="x" etiquetas={vacio} />);
    expect(vacio).toEqual([]);
  });

  test("funciona con arrays congelados", () => {
    const etiquetas = Object.freeze(["b", "a"]) as unknown as string[];
    expect(() => renderToStaticMarkup(<Resumen titulo="x" etiquetas={etiquetas} />)).not.toThrow();
    const vacio = Object.freeze([]) as unknown as string[];
    expect(renderToStaticMarkup(<Resumen titulo="x" etiquetas={vacio} />)).toContain("(sin etiquetas)");
  });

  test("mismas props, mismo resultado, las veces que haga falta", () => {
    const etiquetas = ["z", "y"];
    const a = renderToStaticMarkup(<Resumen titulo="t" etiquetas={etiquetas} />);
    const b = renderToStaticMarkup(<Resumen titulo="t" etiquetas={etiquetas} />);
    expect(a).toBe(b);
  });
});
`,
  },
  solution: {
    "/resumen.tsx": `export function Resumen({ titulo, etiquetas }: { titulo: string; etiquetas: string[] }) {
  const visibles = etiquetas.length === 0 ? ["(sin etiquetas)"] : [...etiquetas].sort();
  return (
    <div>
      <h3>{titulo.toUpperCase()}</h3>
      <ul>
        {visibles.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: [
    "push y sort modifican el array en el sitio. Trabaja con una copia: [...etiquetas].",
    "Calcula una variable nueva (por ejemplo `visibles`) y renderiza esa; mutar lo que tú acabas de crear en el renderizado es legítimo.",
  ],
};

const componenteFuera: ExerciseDef = {
  id: "cprops-componente-fuera",
  title: "Saca la Fila de la lista",
  language: "tsx",
  concepts: ["react.composicion"],
  instructions:
    "El bug 4 del ticket #1311: en /tareas.tsx, `Fila` está declarada dentro de `ListaTareas`, y cuando el padre vuelve a renderizar con datos nuevos, el input de cada fila se reemplaza por otro nuevo y pierde lo que el usuario estaba escribiendo. Arréglalo sin cambiar el resultado visible: `ListaTareas({ titulo, tareas })` sigue pintando `<section><h2>{titulo}</h2><ul>…</ul></section>` con un `<li>` por tarea que contiene un `<input>` cuyo valor inicial es el título de la tarea. Declara `Fila` en el nivel superior del archivo y pásale lo que necesite por props.",
  starter: {
    "/tareas.tsx": `export type Tarea = { id: number; titulo: string };

export function ListaTareas({ titulo, tareas }: { titulo: string; tareas: Tarea[] }) {
  function Fila({ tarea }: { tarea: Tarea }) {
    return (
      <li>
        <input defaultValue={tarea.titulo} />
      </li>
    );
  }

  return (
    <section>
      <h2>{titulo}</h2>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} tarea={t} />
        ))}
      </ul>
    </section>
  );
}
`,
  },
  tests: {
    "/tareas.test.tsx": `import { render } from "learnreact/dom";
import { ListaTareas } from "./tareas";

const tareas = [
  { id: 1, titulo: "Revisar PR" },
  { id: 2, titulo: "Escribir tests" },
];

describe("ListaTareas", () => {
  test("pinta el título y una fila por tarea con su valor inicial", async () => {
    const v = await render(<ListaTareas titulo="Hoy" tareas={tareas} />);
    expect(v.query("h2")?.textContent).toBe("Hoy");
    const inputs = v.queryAll("li input") as HTMLInputElement[];
    expect(inputs.map((i) => i.value)).toEqual(["Revisar PR", "Escribir tests"]);
  });

  test("al renderizar de nuevo, los inputs son los mismos nodos y conservan lo escrito", async () => {
    const v = await render(<ListaTareas titulo="Hoy" tareas={tareas} />);
    const antes = v.queryAll("li input") as HTMLInputElement[];
    await v.type(antes[0], "Revisar PR (urgente)");
    await v.rerender(<ListaTareas titulo="Mañana" tareas={tareas} />);
    const despues = v.queryAll("li input") as HTMLInputElement[];
    expect(v.query("h2")?.textContent).toBe("Mañana");
    expect(despues[0]).toBe(antes[0]);
    expect(despues[1]).toBe(antes[1]);
    expect(despues[0].value).toBe("Revisar PR (urgente)");
  });

  test("al llegar datos nuevos con otra tarea añadida, las existentes se conservan", async () => {
    const v = await render(<ListaTareas titulo="Hoy" tareas={tareas} />);
    const antes = v.queryAll("li input") as HTMLInputElement[];
    await v.type(antes[1], "otro texto");
    await v.rerender(<ListaTareas titulo="Hoy" tareas={[...tareas, { id: 3, titulo: "Desplegar" }]} />);
    const despues = v.queryAll("li input") as HTMLInputElement[];
    expect(despues.length).toBe(3);
    expect(despues[1]).toBe(antes[1]);
    expect(despues[1].value).toBe("otro texto");
    expect(despues[2].value).toBe("Desplegar");
  });
});
`,
  },
  solution: {
    "/tareas.tsx": `export type Tarea = { id: number; titulo: string };

function Fila({ tarea }: { tarea: Tarea }) {
  return (
    <li>
      <input defaultValue={tarea.titulo} />
    </li>
  );
}

export function ListaTareas({ titulo, tareas }: { titulo: string; tareas: Tarea[] }) {
  return (
    <section>
      <h2>{titulo}</h2>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} tarea={t} />
        ))}
      </ul>
    </section>
  );
}
`,
  },
  hints: [
    "Mueve la función Fila fuera de ListaTareas, al nivel del archivo. No necesita nada del padre salvo la tarea, que ya le llega por props.",
    "No cambies key ni el marcado: el bug no está en lo que se pinta, sino en dónde se declara el componente.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [boton, panel, resumenPuro, componenteFuera];
