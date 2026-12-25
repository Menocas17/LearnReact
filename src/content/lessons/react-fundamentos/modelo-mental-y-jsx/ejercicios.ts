import type { ExerciseDef } from "@/content/types";

const elementos: ExerciseDef = {
  id: "mmjsx-elementos",
  title: "Escribe h(): lo que hace JSX por dentro",
  language: "ts",
  concepts: ["react.jsx"],
  instructions:
    "El compilador convierte cada etiqueta JSX en una llamada a función que devuelve un elemento. Implementa `h(type, props, ...children)` en /h.ts con las mismas reglas que `createElement` de React: (1) devuelve `{ type, key, props }`; (2) `props` puede ser `null` y se trata como `{}`; la copia de props que devuelves es un objeto nuevo (no modifiques ni reutilices el objeto de entrada); (3) si `props` trae `key`, sale de `props` y pasa a `element.key` convertida a cadena (`String(key)`); sin key, `key` es `null`; (4) con un solo hijo, `props.children` es ese hijo; con varios, un array con todos; sin hijos, la prop `children` no existe (los hijos pasados como argumentos pisan a un `children` que viniera en props); (5) como hace React en desarrollo, el elemento y su objeto `props` quedan congelados con `Object.freeze` (superficialmente). Los tests comparan tu `h` con el `createElement` real.",
  starter: {
    "/h.ts": `export type Elemento = {
  type: unknown;
  key: string | null;
  props: Record<string, unknown>;
};

export function h(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): Elemento {
  // Por ahora ignora key, hijos y congelado
  return { type, key: null, props: props ?? {} };
}
`,
  },
  tests: {
    "/h.test.ts": `import { createElement } from "react";
import { h } from "./h";

function Boton() {
  return null;
}

const casos: [string, unknown, Record<string, unknown> | null, unknown[]][] = [
  ["sin props ni hijos", "div", null, []],
  ["un hijo de texto", "p", { className: "t" }, ["Hola"]],
  ["varios hijos", "p", null, ["Hola, ", "Ana", 3]],
  ["un array como único hijo", "ul", null, [["a", "b"]]],
  ["un componente como tipo", Boton, { color: "rojo" }, ["Guardar"]],
  ["props con hijos y atributos", "a", { href: "/x", "data-id": 3 }, ["x", null]],
];

describe("h se comporta como createElement", () => {
  for (const [nombre, type, props, children] of casos) {
    test(nombre, () => {
      const real = createElement(type as string, props, ...children);
      const mio = h(type, props, ...children);
      expect(mio.type).toBe(real.type);
      expect(mio.props).toEqual(real.props);
      expect("children" in mio.props).toBe("children" in real.props);
      expect(mio.key).toBe(real.key);
    });
  }

  test("sin hijos no existe la prop children", () => {
    expect("children" in h("div", { id: "a" }).props).toBe(false);
  });

  test("un hijo no se envuelve en un array y varios sí", () => {
    expect(h("p", null, "a").props.children).toBe("a");
    expect(h("p", null, "a", "b").props.children).toEqual(["a", "b"]);
    expect(h("p", null, ["a", "b"]).props.children).toEqual(["a", "b"]);
  });

  test("los hijos como argumentos pisan a children de las props", () => {
    expect(h("p", { children: "x" }, "y").props.children).toBe("y");
    expect(h("p", { children: "x" }).props.children).toBe("x");
  });

  test("key sale de las props, se convierte en cadena y vale null si falta", () => {
    const e = h("li", { key: 7, id: "a" }, "x");
    expect(e.key).toBe("7");
    expect(e.props).toEqual({ id: "a", children: "x" });
    expect("key" in e.props).toBe(false);
    expect(h("li", { id: "a" }).key).toBeNull();
  });

  test("no modifica ni reutiliza el objeto de props de entrada", () => {
    const entrada = { id: "a", key: "k" };
    const e = h("li", entrada, "x");
    expect(entrada).toEqual({ id: "a", key: "k" });
    expect(e.props).not.toBe(entrada);
    expect(Object.isFrozen(entrada)).toBe(false);
  });

  test("el elemento y sus props quedan congelados", () => {
    const e = h("p", { id: "a" }, "x");
    expect(Object.isFrozen(e)).toBe(true);
    expect(Object.isFrozen(e.props)).toBe(true);
  });
});
`,
  },
  solution: {
    "/h.ts": `export type Elemento = {
  type: unknown;
  key: string | null;
  props: Record<string, unknown>;
};

export function h(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): Elemento {
  const copia: Record<string, unknown> = { ...props };
  let key: string | null = null;
  if (copia.key !== undefined) key = String(copia.key);
  delete copia.key;
  if (children.length === 1) copia.children = children[0];
  else if (children.length > 1) copia.children = children;
  return Object.freeze({ type, key, props: Object.freeze(copia) });
}
`,
  },
  hints: [
    "Copia las props con { ...props } (si props es null, el spread da un objeto vacío) para no tocar el original.",
    "Saca key de la copia con delete antes de añadir children. Con un solo hijo, children es el hijo; con más de uno, el array children.",
    "Object.freeze(copia) y Object.freeze del elemento entero.",
  ],
};

const arreglaCabecera: ExerciseDef = {
  id: "mmjsx-arregla-cabecera",
  title: "Arregla la cabecera migrada",
  language: "tsx",
  concepts: ["react.jsx"],
  instructions:
    "Corrige /cabecera.tsx (el componente del ticket #1043) con las reglas de JSX: (1) debe devolver `<header>` y `<nav>` como hermanos SIN un elemento envoltorio (un Fragment); (2) usa los nombres de React para los atributos (`className`, `htmlFor`) para que la consola no emita avisos; (3) `style` recibe un objeto: el input debe tener un ancho de 200px; (4) `usuario` es un objeto: el saludo es `Hola, Ana` (usa su nombre); (5) pon en `<header>` el atributo `data-rol` con el rol del usuario; (6) la insignia (`span` con clase `insignia`) solo aparece cuando `pendientes` es mayor que 0; con 0 no debe pintarse nada (ni siquiera un 0).",
  starter: {
    "/cabecera.tsx": `export type Usuario = { nombre: string; rol: string };

export function Cabecera({ usuario, pendientes }: { usuario: Usuario; pendientes: number }) {
  return (
    <div>
      <header class="cabecera">
        <h1>Hola, {usuario}</h1>
        <label for="buscar">Buscar</label>
        <input id="buscar" style="width: 200px" />
        {pendientes && <span class="insignia">{pendientes}</span>}
      </header>
      <nav>
        <a href="/tareas">Tareas</a>
      </nav>
    </div>
  );
}
`,
  },
  tests: {
    "/cabecera.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { Cabecera } from "./cabecera";

const ana = { nombre: "Ana", rol: "admin" };

function conAvisos(fn: () => string) {
  const avisos: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    avisos.push(args.map(String).join(" "));
  };
  try {
    return { html: fn(), avisos };
  } finally {
    console.error = original;
  }
}

describe("Cabecera", () => {
  test("usa className y htmlFor en el código (los avisos de React solo existen en desarrollo)", () => {
    const src = studentFiles()["/cabecera.tsx"];
    expect(src).not.toMatch(/\\bclass=/);
    expect(src).not.toMatch(/\\bfor=/);
  });

  test("renderiza sin lanzar errores ni emitir avisos de React", () => {
    const { html, avisos } = conAvisos(() => renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />));
    expect(html).toContain("<header");
    expect(avisos).toEqual([]);
  });

  test("header y nav son hermanos, sin envoltorio", () => {
    const html = renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />);
    expect(html.startsWith("<header")).toBe(true);
    expect(html.endsWith("</nav>")).toBe(true);
    expect(html).toContain("</header><nav>");
  });

  test("atributos con los nombres de React", () => {
    const html = renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />);
    expect(html).toMatch(/<header[^>]*class="cabecera"/);
    expect(html).toMatch(/<header[^>]*data-rol="admin"/);
    expect(html).toContain('<label for="buscar">Buscar</label>');
    expect(html).toMatch(/<input[^>]*id="buscar"/);
  });

  test("style como objeto: ancho de 200px", () => {
    const html = renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />);
    expect(html).toMatch(/<input[^>]*style="width:\\s*200px;?"/);
  });

  test("saluda con el nombre del usuario", () => {
    expect(renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />)).toContain("<h1>Hola, Ana</h1>");
    expect(renderToStaticMarkup(<Cabecera usuario={{ nombre: "Luis", rol: "lector" }} pendientes={3} />)).toContain(
      "<h1>Hola, Luis</h1>",
    );
  });

  test("la insignia muestra los pendientes", () => {
    const html = renderToStaticMarkup(<Cabecera usuario={ana} pendientes={3} />);
    expect(html).toContain('<span class="insignia">3</span>');
  });

  test("con 0 pendientes no se pinta la insignia ni un 0", () => {
    const html = renderToStaticMarkup(<Cabecera usuario={ana} pendientes={0} />);
    expect(html).not.toContain("insignia");
    expect(html).not.toMatch(/>0</);
  });
});
`,
  },
  solution: {
    "/cabecera.tsx": `export type Usuario = { nombre: string; rol: string };

export function Cabecera({ usuario, pendientes }: { usuario: Usuario; pendientes: number }) {
  return (
    <>
      <header className="cabecera" data-rol={usuario.rol}>
        <h1>Hola, {usuario.nombre}</h1>
        <label htmlFor="buscar">Buscar</label>
        <input id="buscar" style={{ width: 200 }} />
        {pendientes > 0 ? <span className="insignia">{pendientes}</span> : null}
      </header>
      <nav>
        <a href="/tareas">Tareas</a>
      </nav>
    </>
  );
}
`,
  },
  hints: [
    "Los cinco primeros fallos son de sintaxis JSX: Fragment (<>…</>), className, htmlFor, style={{ … }} y la propiedad nombre del objeto.",
    "Con 0, la expresión `pendientes && …` devuelve 0, y React sí pinta el número 0. Compara con `pendientes > 0` para que el resultado sea un booleano.",
    "React no pinta `null`: `{pendientes > 0 ? <span …>…</span> : null}`.",
  ],
};

const vistaCarrito: ExerciseDef = {
  id: "mmjsx-vista-carrito",
  title: "El carrito como vista de sus datos",
  language: "tsx",
  concepts: ["react.modelo-mental"],
  instructions:
    "El ticket #640 del carrito (el contador que dice 3 con 2 productos) desaparece cuando la pantalla es una función de los datos. Escribe en /carrito.tsx el componente `Carrito({ productos, onQuitar })`: no tiene estado ni toca el DOM; solo describe la pantalla para los productos que recibe. Debe devolver `<section id=\"carrito\">` con: (1) `<span id=\"contador\">` con el número de productos; (2) si hay productos, un `<ul>` con un `<li>` por producto (con `key={producto.id}`) que contiene el nombre y un `<button>` con el texto `Quitar` que llama a `onQuitar(producto.id)`; (3) si no hay productos, NO hay `<ul>` y aparece `<p id=\"vacio\">Tu carrito está vacío</p>`. Quien guarda el estado es el padre (en los tests, un componente con useState).",
  starter: {
    "/carrito.tsx": `export type Producto = { id: number; nombre: string };

export function Carrito({ productos, onQuitar }: { productos: Producto[]; onQuitar: (id: number) => void }) {
  return (
    <section id="carrito">
      <ul>
        {productos.map((p) => (
          <li>{p.nombre}</li>
        ))}
      </ul>
    </section>
  );
}
`,
  },
  tests: {
    "/carrito.test.tsx": `import { useState } from "react";
import { render } from "learnreact/dom";
import { Carrito, type Producto } from "./carrito";

const A = { id: 1, nombre: "Teclado" };
const B = { id: 2, nombre: "Ratón" };
const C = { id: 3, nombre: "Monitor" };

function Tienda({ inicial }: { inicial: Producto[] }) {
  const [productos, setProductos] = useState(inicial);
  return <Carrito productos={productos} onQuitar={(id) => setProductos((ps) => ps.filter((p) => p.id !== id))} />;
}

function sinAvisos<T>(fn: () => Promise<T>) {
  return async () => {
    const avisos: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      avisos.push(args.map(String).join(" "));
    };
    try {
      await fn();
    } finally {
      console.error = original;
    }
    expect(avisos).toEqual([]);
  };
}

describe("Carrito", () => {
  test("con productos: contador, lista y sin mensaje de vacío", async () => {
    const v = await render(<Carrito productos={[A, B]} onQuitar={() => {}} />);
    expect(v.query("section#carrito")).not.toBeNull();
    expect(v.query("#contador")?.textContent).toBe("2");
    expect(v.queryAll("li").map((li) => li.textContent?.replace("Quitar", "").trim())).toEqual(["Teclado", "Ratón"]);
    expect(v.query("#vacio")).toBeNull();
  });

  test("vacío: contador a 0, sin ul y con el mensaje", async () => {
    const v = await render(<Carrito productos={[]} onQuitar={() => {}} />);
    expect(v.query("#contador")?.textContent).toBe("0");
    expect(v.query("ul")).toBeNull();
    expect(v.query("#vacio")?.textContent).toBe("Tu carrito está vacío");
  });

  test("cada botón Quitar avisa con el id de su producto", async () => {
    const quitados: number[] = [];
    const v = await render(<Carrito productos={[A, B]} onQuitar={(id) => quitados.push(id)} />);
    const botones = v.queryAll("li button");
    expect(botones.map((b) => b.textContent)).toEqual(["Quitar", "Quitar"]);
    await v.click(botones[1]);
    await v.click(botones[0]);
    expect(quitados).toEqual([2, 1]);
  });

  test("con el estado en el padre, contador y lista nunca discrepan (ticket #640)", async () => {
    const v = await render(<Tienda inicial={[A, B, C]} />);
    await v.click("li:nth-child(2) button");
    expect(v.query("#contador")?.textContent).toBe("2");
    expect(v.queryAll("li").length).toBe(2);
    await v.click("li button");
    await v.click("li button");
    expect(v.query("#contador")?.textContent).toBe("0");
    expect(v.query("#vacio")?.textContent).toBe("Tu carrito está vacío");
    expect(v.query("ul")).toBeNull();
  });

  test("UI = f(estado): llegar a unos datos por cualquier camino da el mismo HTML", async () => {
    const secuencia = [[A, B, C], [B], [], [C, A], [A, B, C]];
    const vivo = await render(<Carrito productos={secuencia[0]} onQuitar={() => {}} />);
    for (const productos of secuencia) {
      await vivo.rerender(<Carrito productos={productos} onQuitar={() => {}} />);
      const nuevo = await render(<Carrito productos={productos} onQuitar={() => {}} />);
      expect(vivo.html()).toBe(nuevo.html());
    }
  });

  test(
    "con key, quitar un producto conserva los nodos de los demás y no hay avisos",
    sinAvisos(async () => {
      const v = await render(<Tienda inicial={[A, B, C]} />);
      const filaB = v.queryAll("li")[1];
      const filaC = v.queryAll("li")[2];
      await v.click("li button");
      const filas = v.queryAll("li");
      expect(filas.length).toBe(2);
      expect(filas[0]).toBe(filaB);
      expect(filas[1]).toBe(filaC);
    }),
  );
});
`,
  },
  solution: {
    "/carrito.tsx": `export type Producto = { id: number; nombre: string };

export function Carrito({ productos, onQuitar }: { productos: Producto[]; onQuitar: (id: number) => void }) {
  return (
    <section id="carrito">
      <span id="contador">{productos.length}</span>
      {productos.length > 0 ? (
        <ul>
          {productos.map((p) => (
            <li key={p.id}>
              {p.nombre} <button onClick={() => onQuitar(p.id)}>Quitar</button>
            </li>
          ))}
        </ul>
      ) : (
        <p id="vacio">Tu carrito está vacío</p>
      )}
    </section>
  );
}
`,
  },
  hints: [
    "El componente no recuerda nada: todo lo que muestra sale de `productos`. El contador es `productos.length`, no una variable aparte.",
    "Un ternario en el JSX elige entre dos planos: el `<ul>` con productos o el `<p id=\"vacio\">`.",
    "Cada `<li>` necesita `key={p.id}` y el botón `onClick={() => onQuitar(p.id)}`: pasas una función, no la llamas.",
  ],
};

const estadosDePantalla: ExerciseDef = {
  id: "mmjsx-estados-de-pantalla",
  title: "Estados de pantalla que no pueden mentir",
  language: "ts",
  concepts: ["react.modelo-mental"],
  instructions:
    "La pantalla de tareas tiene tres planos: cargando, error y lista. En /pantalla.ts el tipo `Pantalla` está modelado con campos opcionales y permite combinaciones imposibles (y `vista` no compila con `strict`). Reescribe `Pantalla` como una unión discriminada por `status`: `{ status: \"cargando\" }`, `{ status: \"error\"; mensaje: string }` y `{ status: \"listo\"; tareas: string[] }`, y haz que `vista` compile sin errores, devuelva `Cargando…`, `Error: <mensaje>` o las tareas separadas por `, ` (o `Sin tareas` si la lista está vacía) y sea exhaustiva: debe tener un `default` que asigne el valor a una variable de tipo `never`, de modo que añadir un estado nuevo al tipo provoque un error de compilación. No uses `any`.",
  starter: {
    "/pantalla.ts": `export type Pantalla = {
  status: string;
  mensaje?: string;
  tareas?: string[];
};

export function vista(p: Pantalla): string {
  switch (p.status) {
    case "cargando":
      return "Cargando…";
    case "error":
      return "Error: " + p.mensaje;
    default:
      return p.tareas.join(", ");
  }
}
`,
  },
  tests: {
    "/pantalla.test.ts": `const origen = (): string => studentFiles()["/pantalla.ts"];

function conMain(main: string) {
  return { ...studentFiles(), "/main.ts": 'import { vista, type Pantalla } from "./pantalla";\\n' + main };
}

describe("Pantalla y vista", () => {
  test("el código del alumno compila con strict", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("vista devuelve el texto de cada estado", async () => {
    const { vista } = await import("./pantalla");
    expect(vista({ status: "cargando" })).toBe("Cargando…");
    expect(vista({ status: "error", mensaje: "Sin red" })).toBe("Error: Sin red");
    expect(vista({ status: "listo", tareas: ["a", "b"] })).toBe("a, b");
    expect(vista({ status: "listo", tareas: [] })).toBe("Sin tareas");
  });

  test("los tres estados válidos compilan y se pueden estrechar por status", async () => {
    await expectNoTypeErrors(
      conMain(
        [
          'export const a: Pantalla = { status: "cargando" };',
          'export const b: Pantalla = { status: "error", mensaje: "x" };',
          'export const c: Pantalla = { status: "listo", tareas: [] };',
          "export function f(p: Pantalla): string {",
          '  if (p.status === "listo") { const t: string[] = p.tareas; return t.join(); }',
          '  if (p.status === "error") { const m: string = p.mensaje; return m; }',
          "  return vista(p);",
          "}",
        ].join("\\n"),
      ),
    );
  });

  test("un estado cargando no puede llevar tareas", async () => {
    await expectTypeError(conMain('export const x: Pantalla = { status: "cargando", tareas: ["a"] };'), 2353);
  });

  test("un estado listo sin tareas es un error de asignación", async () => {
    await expectTypeError(conMain('export const x: Pantalla = { status: "listo" };'), 2322);
  });

  test("un estado error no puede llevar tareas en lugar de mensaje", async () => {
    await expectTypeError(conMain('export const x: Pantalla = { status: "error", tareas: [] };'), 2353);
  });

  test("un status inventado no es válido", async () => {
    await expectTypeError(conMain('export const x: Pantalla = { status: "otro" };'), 2322);
  });

  test("fuera del if no se puede acceder a tareas (TS2339)", async () => {
    await expectTypeError(conMain("export const f = (p: Pantalla) => p.tareas;"), 2339);
  });

  test("no usa any", () => {
    expect(origen()).not.toMatch(/:\\s*any\\b|<any>|\\bas\\s+any\\b|any\\[\\]/);
  });

  test("vista es exhaustiva: añadir un estado nuevo al tipo rompe la compilación", async () => {
    const src = origen();
    expect(src).toMatch(/\\bnever\\b/);
    const ampliado =
      src.replace(/export\\s+type\\s+Pantalla\\s*=/, "type PantallaBase =") +
      '\\nexport type Pantalla = PantallaBase | { status: "vacio" };\\n';
    expect((await diagnostics({ "/pantalla.ts": ampliado })).length).toBeGreaterThan(0);
  });
});
`,
  },
  solution: {
    "/pantalla.ts": `export type Pantalla =
  | { status: "cargando" }
  | { status: "error"; mensaje: string }
  | { status: "listo"; tareas: string[] };

export function vista(p: Pantalla): string {
  switch (p.status) {
    case "cargando":
      return "Cargando…";
    case "error":
      return "Error: " + p.mensaje;
    case "listo":
      return p.tareas.length === 0 ? "Sin tareas" : p.tareas.join(", ");
    default: {
      const imposible: never = p;
      return imposible;
    }
  }
}
`,
  },
  hints: [
    "Cada variante de la unión tiene su propio literal en status y solo los campos que le corresponden.",
    "Dentro de cada case, TypeScript ya sabe qué variante tienes: p.mensaje solo existe en \"error\" y p.tareas en \"listo\".",
    "En el default, p tiene tipo never: `const imposible: never = p;`. Si algún día falta un case, esa asignación dejará de compilar.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [elementos, arreglaCabecera, vistaCarrito, estadosDePantalla];
