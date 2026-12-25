import type { ExerciseDef } from "@/content/types";

const actualizaciones: ExerciseDef = {
  id: "react-estado-actualizaciones-inmutables",
  title: "Actualizaciones de DevBoard sin mutar",
  language: "ts",
  concepts: ["react.estado-inmutable"],
  instructions:
    "El estado de DevBoard es un array de tareas { id, titulo, hecha, etiquetas, subtareas }. Las funciones de /tareas.ts reciben ese array y deben DEVOLVER el siguiente estado sin modificar nada de lo que reciben (los tests les pasan estructuras congeladas). Implementa: marcarHecha(tareas, id) → copia con hecha: true en esa tarea; anadirEtiqueta(tareas, id, etiqueta) → añade la etiqueta al final de las de esa tarea, pero si ya la tiene devuelve el MISMO array tareas que recibió (así React no re-renderiza); completarSubtarea(tareas, id, subId) → marca hecha esa subtarea de esa tarea; eliminar(tareas, id) → sin esa tarea; ordenarPorTitulo(tareas) → copia ordenada de menor a mayor comparando titulo con < (sin tocar el array original). Las tareas y subtareas que no cambian deben seguir siendo EL MISMO objeto (misma referencia) en el resultado, para que memo y React puedan saltarse su trabajo.",
  starter: {
    "/tareas.ts": `export interface Subtarea {
  id: number;
  titulo: string;
  hecha: boolean;
}

export interface Tarea {
  id: number;
  titulo: string;
  hecha: boolean;
  etiquetas: string[];
  subtareas: Subtarea[];
}

// Cuidado: estas versiones MUTAN y devuelven el mismo array.
export function marcarHecha(tareas: Tarea[], id: number): Tarea[] {
  const tarea = tareas.find((t) => t.id === id);
  if (tarea) tarea.hecha = true;
  return tareas;
}

export function anadirEtiqueta(tareas: Tarea[], id: number, etiqueta: string): Tarea[] {
  const tarea = tareas.find((t) => t.id === id);
  if (tarea) tarea.etiquetas.push(etiqueta);
  return tareas;
}

export function completarSubtarea(tareas: Tarea[], id: number, subId: number): Tarea[] {
  const sub = tareas.find((t) => t.id === id)?.subtareas.find((s) => s.id === subId);
  if (sub) sub.hecha = true;
  return tareas;
}

export function eliminar(tareas: Tarea[], id: number): Tarea[] {
  const i = tareas.findIndex((t) => t.id === id);
  if (i >= 0) tareas.splice(i, 1);
  return tareas;
}

export function ordenarPorTitulo(tareas: Tarea[]): Tarea[] {
  return tareas.sort((a, b) => (a.titulo < b.titulo ? -1 : a.titulo > b.titulo ? 1 : 0));
}
`,
  },
  tests: {
    "/tareas.test.ts": `import { anadirEtiqueta, completarSubtarea, eliminar, marcarHecha, ordenarPorTitulo } from "./tareas";
import type { Tarea } from "./tareas";

function congelar<T>(valor: T): T {
  if (valor && typeof valor === "object") {
    for (const v of Object.values(valor)) congelar(v);
    Object.freeze(valor);
  }
  return valor;
}

function datos(): Tarea[] {
  return [
    { id: 1, titulo: "Revisar PR", hecha: false, etiquetas: ["code"], subtareas: [{ id: 10, titulo: "Leer", hecha: false }, { id: 11, titulo: "Comentar", hecha: false }] },
    { id: 2, titulo: "Actualizar docs", hecha: false, etiquetas: [], subtareas: [] },
    { id: 3, titulo: "Bug #1187", hecha: true, etiquetas: ["bug"], subtareas: [] },
  ];
}

describe("sin mutar la entrada", () => {
  test("marcarHecha devuelve un array nuevo con la tarea nueva", () => {
    const antes = congelar(datos());
    const despues = marcarHecha(antes, 2);
    expect(despues).not.toBe(antes);
    expect(despues.map((t) => t.hecha)).toEqual([false, true, true]);
    expect(antes.map((t) => t.hecha)).toEqual([false, false, true]);
  });

  test("las tareas que no cambian conservan su identidad", () => {
    const antes = congelar(datos());
    const despues = marcarHecha(antes, 2);
    expect(despues[0]).toBe(antes[0]);
    expect(despues[1]).not.toBe(antes[1]);
    expect(despues[2]).toBe(antes[2]);
  });

  test("anadirEtiqueta copia el array de etiquetas", () => {
    const antes = congelar(datos());
    const despues = anadirEtiqueta(antes, 1, "urgente");
    expect(despues[0].etiquetas).toEqual(["code", "urgente"]);
    expect(antes[0].etiquetas).toEqual(["code"]);
    expect(despues[1]).toBe(antes[1]);
  });

  test("anadirEtiqueta con una etiqueta repetida devuelve el mismo array", () => {
    const antes = congelar(datos());
    expect(anadirEtiqueta(antes, 1, "code")).toBe(antes);
  });

  test("completarSubtarea actualiza los tres niveles y comparte lo demás", () => {
    const antes = congelar(datos());
    const despues = completarSubtarea(antes, 1, 11);
    expect(despues[0].subtareas.map((s) => s.hecha)).toEqual([false, true]);
    expect(antes[0].subtareas.map((s) => s.hecha)).toEqual([false, false]);
    expect(despues[0]).not.toBe(antes[0]);
    expect(despues[0].subtareas[0]).toBe(antes[0].subtareas[0]);
    expect(despues[1]).toBe(antes[1]);
  });

  test("eliminar quita la tarea sin tocar el original", () => {
    const antes = congelar(datos());
    const despues = eliminar(antes, 2);
    expect(despues.map((t) => t.id)).toEqual([1, 3]);
    expect(antes).toHaveLength(3);
    expect(despues[0]).toBe(antes[0]);
  });

  test("ordenarPorTitulo ordena una copia", () => {
    const antes = congelar(datos());
    const despues = ordenarPorTitulo(antes);
    expect(despues).not.toBe(antes);
    expect(despues.map((t) => t.titulo)).toEqual(["Actualizar docs", "Bug #1187", "Revisar PR"]);
    expect(antes.map((t) => t.id)).toEqual([1, 2, 3]);
  });

  test("un id que no existe no rompe nada", () => {
    const antes = congelar(datos());
    expect(marcarHecha(antes, 99).map((t) => t.hecha)).toEqual([false, false, true]);
    expect(eliminar(antes, 99)).toHaveLength(3);
  });
});
`,
  },
  solution: {
    "/tareas.ts": `export interface Subtarea {
  id: number;
  titulo: string;
  hecha: boolean;
}

export interface Tarea {
  id: number;
  titulo: string;
  hecha: boolean;
  etiquetas: string[];
  subtareas: Subtarea[];
}

export function marcarHecha(tareas: Tarea[], id: number): Tarea[] {
  return tareas.map((t) => (t.id === id ? { ...t, hecha: true } : t));
}

export function anadirEtiqueta(tareas: Tarea[], id: number, etiqueta: string): Tarea[] {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea || tarea.etiquetas.includes(etiqueta)) return tareas;
  return tareas.map((t) => (t.id === id ? { ...t, etiquetas: [...t.etiquetas, etiqueta] } : t));
}

export function completarSubtarea(tareas: Tarea[], id: number, subId: number): Tarea[] {
  return tareas.map((t) =>
    t.id === id
      ? { ...t, subtareas: t.subtareas.map((s) => (s.id === subId ? { ...s, hecha: true } : s)) }
      : t,
  );
}

export function eliminar(tareas: Tarea[], id: number): Tarea[] {
  return tareas.filter((t) => t.id !== id);
}

export function ordenarPorTitulo(tareas: Tarea[]): Tarea[] {
  return [...tareas].sort((a, b) => (a.titulo < b.titulo ? -1 : a.titulo > b.titulo ? 1 : 0));
}
`,
  },
  hints: [
    "map devuelve un array nuevo; dentro, para la tarea que cambia devuelve { ...t, campo: nuevo } y para las demás, la misma t.",
    "Para la subtarea hay que copiar tres niveles: el array de tareas, la tarea y su array de subtareas.",
    "Para ordenar, copia primero ([...tareas]) y ordena la copia.",
  ],
};

const tiposReadonly: ExerciseDef = {
  id: "react-estado-tipos-readonly",
  title: "Que el compilador prohíba mutar el estado",
  language: "ts",
  concepts: ["react.estado-inmutable"],
  instructions:
    "TypeScript puede avisarte antes de ejecutar nada de que estás mutando el estado. En /tipos.ts, cambia SOLO las declaraciones de tipos (interfaces y type) para que todo el estado sea de solo lectura en todos sus niveles, sin usar `any`: ninguna propiedad se puede reasignar (TS2540), ningún array admite push (TS2339) ni asignación por índice (TS2542), tampoco los de dentro de cada tarea. La función marcarHecha, que ya es inmutable, debe seguir compilando, y copiar con spread y usar map/filter sobre el estado debe seguir siendo válido.",
  starter: {
    "/tipos.ts": `export interface Subtarea {
  id: number;
  titulo: string;
  hecha: boolean;
}

export interface Tarea {
  id: number;
  titulo: string;
  hecha: boolean;
  etiquetas: string[];
  subtareas: Subtarea[];
}

export type Filtro = "todas" | "pendientes" | "hechas";

export interface EstadoTablero {
  tareas: Tarea[];
  filtro: Filtro;
}

export function marcarHecha(estado: EstadoTablero, id: number): EstadoTablero {
  return {
    ...estado,
    tareas: estado.tareas.map((t) => (t.id === id ? { ...t, hecha: true } : t)),
  };
}
`,
  },
  tests: {
    "/tipos.test.ts": `const sinAny = () => {
  expect(studentFiles()["/tipos.ts"]).not.toMatch(/\\bany\\b/);
};

const cabecera = 'import { marcarHecha } from "./tipos"; import type { EstadoTablero, Tarea } from "./tipos";\\n';

async function codigos(uso: string): Promise<number[]> {
  const ds = await diagnostics({ "/tipos.ts": studentFiles()["/tipos.ts"], "/uso.ts": cabecera + uso });
  return ds.map((d) => d.code);
}

test("no se usa any", sinAny);

test("el propio archivo compila (marcarHecha sigue siendo válida)", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("las operaciones inmutables siguen compilando", async () => {
  expect(
    await codigos(\`
export function usos(e: EstadoTablero, t: Tarea): EstadoTablero {
  const copia: EstadoTablero = { ...e, tareas: [...e.tareas, t] };
  const hechas = copia.tareas.filter((x) => x.hecha).map((x) => x.id);
  const conEtiqueta: Tarea = { ...t, etiquetas: [...t.etiquetas, "nueva"], subtareas: t.subtareas.slice(1) };
  const nuevo: EstadoTablero = { filtro: "hechas", tareas: [{ id: hechas.length, titulo: "x", hecha: false, etiquetas: [], subtareas: [{ id: 1, titulo: "y", hecha: false }] }, conEtiqueta] };
  return marcarHecha(nuevo, 1);
}
\`),
  ).toEqual([]);
});

test("reasignar una propiedad del estado da TS2540", async () => {
  expect(await codigos('export function f(e: EstadoTablero) { e.filtro = "hechas"; }')).toEqual([2540]);
});

test("reasignar una propiedad de una tarea da TS2540", async () => {
  expect(await codigos("export function f(e: EstadoTablero) { e.tareas[0].hecha = true; }")).toEqual([2540]);
});

test("push en el array de tareas da TS2339", async () => {
  expect(await codigos("export function f(e: EstadoTablero, t: Tarea) { e.tareas.push(t); }")).toEqual([2339]);
});

test("asignar por índice en el array de tareas da TS2542", async () => {
  expect(await codigos("export function f(e: EstadoTablero, t: Tarea) { e.tareas[0] = t; }")).toEqual([2542]);
});

test("las etiquetas de una tarea tampoco admiten push", async () => {
  expect(await codigos('export function f(t: Tarea) { t.etiquetas.push("x"); }')).toEqual([2339]);
});

test("ni las subtareas, ni sus propiedades", async () => {
  expect(await codigos("export function f(t: Tarea) { t.subtareas.pop(); }")).toEqual([2339]);
  expect(await codigos("export function f(t: Tarea) { t.subtareas[0].hecha = true; }")).toEqual([2540]);
});

test("sort muta: tampoco existe en los arrays de solo lectura", async () => {
  expect(await codigos("export function f(e: EstadoTablero) { e.tareas.sort(); }")).toEqual([2339]);
});
`,
  },
  solution: {
    "/tipos.ts": `export interface Subtarea {
  readonly id: number;
  readonly titulo: string;
  readonly hecha: boolean;
}

export interface Tarea {
  readonly id: number;
  readonly titulo: string;
  readonly hecha: boolean;
  readonly etiquetas: readonly string[];
  readonly subtareas: readonly Subtarea[];
}

export type Filtro = "todas" | "pendientes" | "hechas";

export interface EstadoTablero {
  readonly tareas: readonly Tarea[];
  readonly filtro: Filtro;
}

export function marcarHecha(estado: EstadoTablero, id: number): EstadoTablero {
  return {
    ...estado,
    tareas: estado.tareas.map((t) => (t.id === id ? { ...t, hecha: true } : t)),
  };
}
`,
  },
  hints: [
    "El modificador readonly va delante de cada propiedad: `readonly hecha: boolean`.",
    "Para arrays: `readonly Tarea[]` (o ReadonlyArray<Tarea>), también dentro de Tarea.",
    "readonly no es profundo: hay que ponerlo en cada nivel (EstadoTablero, Tarea y Subtarea).",
  ],
};

const listaTareas: ExerciseDef = {
  id: "react-estado-lista-tareas-bug",
  title: "El ticket #1187: marcar una tarea no repinta la fila",
  language: "tsx",
  concepts: ["react.estado-inmutable"],
  instructions:
    "Reproduce y arregla el bug del ticket. ListaTareas recibe `iniciales` (array de { id, titulo, hecha }) y las guarda en estado. Cada fila (un componente Fila envuelto en memo, que recibe un onMarcar estable gracias a useCallback) muestra el título y «Pendiente» o «Hecha», con un botón «Marcar» que la marca como hecha; encima, el contador «Hechas: n de m»; y un botón «Archivar hechas» que quita las hechas. Ahora, al pulsar «Marcar», el contador cambia pero la fila sigue diciendo «Pendiente», y además se está modificando el array `iniciales` que viene por props. Corrige la actualización del estado (marcar y archivar) sin mutar las tareas ni `iniciales`, y sin quitar el memo de Fila.",
  starter: {
    "/lista-tareas.tsx": `import { memo, useCallback, useState } from "react";

export interface Tarea {
  id: number;
  titulo: string;
  hecha: boolean;
}

const Fila = memo(function Fila({ tarea, onMarcar }: { tarea: Tarea; onMarcar: (id: number) => void }) {
  return (
    <li>
      {tarea.titulo}: {tarea.hecha ? "Hecha" : "Pendiente"}{" "}
      <button onClick={() => onMarcar(tarea.id)}>Marcar</button>
    </li>
  );
});

export function ListaTareas({ iniciales }: { iniciales: Tarea[] }) {
  const [tareas, setTareas] = useState(iniciales);

  const marcar = useCallback((id: number) => {
    setTareas((actuales) => {
      const nuevas = [...actuales];
      const tarea = nuevas.find((t) => t.id === id);
      if (tarea) tarea.hecha = true;
      return nuevas;
    });
  }, []);

  function archivarHechas() {
    setTareas(tareas.filter((t) => !t.hecha));
  }

  return (
    <section>
      <p>
        Hechas: {tareas.filter((t) => t.hecha).length} de {tareas.length}
      </p>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} tarea={t} onMarcar={marcar} />
        ))}
      </ul>
      <button onClick={archivarHechas}>Archivar hechas</button>
    </section>
  );
}
`,
  },
  tests: {
    "/lista-tareas.test.tsx": `import { render } from "learnreact/dom";
import { ListaTareas } from "./lista-tareas";

const datos = () => [
  { id: 1, titulo: "Revisar PR", hecha: false },
  { id: 2, titulo: "Actualizar docs", hecha: false },
];

const botonesMarcar = (view: Awaited<ReturnType<typeof render>>) =>
  view.queryAll("li button");

const archivar = (view: Awaited<ReturnType<typeof render>>) =>
  view.queryAll("section > button")[0];

test("render inicial", async () => {
  const view = await render(<ListaTareas iniciales={datos()} />);
  expect(view.text()).toContain("Hechas: 0 de 2");
  expect(view.queryAll("li")).toHaveLength(2);
});

test("al marcar, la FILA cambia a Hecha (aunque esté en un memo)", async () => {
  const view = await render(<ListaTareas iniciales={datos()} />);
  await view.click(botonesMarcar(view)[0]);
  const filas = view.queryAll("li").map((li) => li.textContent ?? "");
  expect(filas[0]).toContain("Revisar PR: Hecha");
  expect(filas[1]).toContain("Actualizar docs: Pendiente");
  expect(view.text()).toContain("Hechas: 1 de 2");
});

test("no modifica el array ni los objetos de las props", async () => {
  const iniciales = datos();
  const copiaProfunda = JSON.stringify(iniciales);
  const view = await render(<ListaTareas iniciales={iniciales} />);
  await view.click(botonesMarcar(view)[1]);
  expect(JSON.stringify(iniciales)).toBe(copiaProfunda);
  expect(view.text()).toContain("Hechas: 1 de 2");
});

test("archivar tampoco modifica el array de las props", async () => {
  const iniciales = datos();
  const view = await render(<ListaTareas iniciales={iniciales} />);
  await view.click(botonesMarcar(view)[0]);
  await view.click(archivar(view));
  expect(iniciales.map((t) => t.id)).toEqual([1, 2]);
  expect(view.queryAll("li")).toHaveLength(1);
});

test("marcar una tarea ya hecha la deja hecha (marca, no alterna)", async () => {
  const view = await render(<ListaTareas iniciales={datos()} />);
  await view.click(botonesMarcar(view)[0]);
  await view.click(botonesMarcar(view)[0]);
  expect(view.queryAll("li")[0].textContent ?? "").toContain("Revisar PR: Hecha");
  expect(view.text()).toContain("Hechas: 1 de 2");
});

test("archivar quita las hechas", async () => {
  const view = await render(<ListaTareas iniciales={datos()} />);
  await view.click(botonesMarcar(view)[0]);
  await view.click(archivar(view));
  const filas = view.queryAll("li").map((li) => li.textContent ?? "");
  expect(filas).toHaveLength(1);
  expect(filas[0]).toContain("Actualizar docs: Pendiente");
  expect(view.text()).toContain("Hechas: 0 de 1");
});

test("se puede marcar varias veces seguidas", async () => {
  const view = await render(<ListaTareas iniciales={datos()} />);
  await view.click(botonesMarcar(view)[0]);
  await view.click(botonesMarcar(view)[1]);
  expect(view.text()).toContain("Hechas: 2 de 2");
  expect(view.queryAll("li").every((li) => (li.textContent ?? "").includes("Hecha"))).toBe(true);
});
`,
  },
  solution: {
    "/lista-tareas.tsx": `import { memo, useCallback, useState } from "react";

export interface Tarea {
  id: number;
  titulo: string;
  hecha: boolean;
}

const Fila = memo(function Fila({ tarea, onMarcar }: { tarea: Tarea; onMarcar: (id: number) => void }) {
  return (
    <li>
      {tarea.titulo}: {tarea.hecha ? "Hecha" : "Pendiente"}{" "}
      <button onClick={() => onMarcar(tarea.id)}>Marcar</button>
    </li>
  );
});

export function ListaTareas({ iniciales }: { iniciales: Tarea[] }) {
  const [tareas, setTareas] = useState(iniciales);

  const marcar = useCallback((id: number) => {
    setTareas((actuales) => actuales.map((t) => (t.id === id ? { ...t, hecha: true } : t)));
  }, []);

  function archivarHechas() {
    setTareas((actuales) => actuales.filter((t) => !t.hecha));
  }

  return (
    <section>
      <p>
        Hechas: {tareas.filter((t) => t.hecha).length} de {tareas.length}
      </p>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} tarea={t} onMarcar={marcar} />
        ))}
      </ul>
      <button onClick={archivarHechas}>Archivar hechas</button>
    </section>
  );
}
`,
  },
  hints: [
    "Una fila con memo solo se vuelve a renderizar si alguna prop cambia de referencia (Object.is). ¿Cambia la prop tarea cuando mutas el objeto?",
    "Sustituye la tarea marcada por una copia: { ...t, hecha: true }, usando map.",
    "Con setTareas((actuales) => ...) partes siempre del estado más reciente.",
  ],
};

const renderPuro: ExerciseDef = {
  id: "react-pureza-render-puro",
  title: "Tarjetas que numeran sin acordarse del render anterior",
  language: "tsx",
  concepts: ["react.pureza"],
  instructions:
    "El tablero de DevBoard numera sus tarjetas con una variable de módulo y ordena las tareas con tareas.sort(), que muta el array de props. En desarrollo la numeración salta de 2 en 2 y las tarjetas cambian de número en cada render. Haz que Tablero({ tareas }) sea puro: debe pintar <ul> con un <li> por tarea, ordenadas alfabéticamente (< sobre el texto), con el formato «Tarjeta 1: título», «Tarjeta 2: título»…, calculando el número a partir de la posición; no puede modificar el array recibido (los tests lo pasan congelado) ni depender de variables de fuera. Debe dar exactamente el mismo resultado cada vez que se renderice, también dentro de <StrictMode>.",
  starter: {
    "/tablero.tsx": `let contador = 0;

function Tarjeta({ titulo }: { titulo: string }) {
  contador++;
  return <li>Tarjeta {contador}: {titulo}</li>;
}

export function Tablero({ tareas }: { tareas: string[] }) {
  tareas.sort();
  return (
    <ul>
      {tareas.map((t) => (
        <Tarjeta key={t} titulo={t} />
      ))}
    </ul>
  );
}
`,
  },
  tests: {
    "/tablero.test.tsx": `import { StrictMode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Tablero } from "./tablero";

const esperado = "<ul><li>Tarjeta 1: Actualizar docs</li><li>Tarjeta 2: Bug 1187</li><li>Tarjeta 3: Revisar PR</li></ul>";
const entrada = () => Object.freeze(["Revisar PR", "Actualizar docs", "Bug 1187"]) as string[];

test("ordena y numera por posición", () => {
  expect(renderToStaticMarkup(<Tablero tareas={entrada()} />)).toBe(esperado);
});

test("renderizar dos veces da lo mismo (sin estado escondido)", () => {
  const primera = renderToStaticMarkup(<Tablero tareas={entrada()} />);
  const segunda = renderToStaticMarkup(<Tablero tareas={entrada()} />);
  expect(segunda).toBe(primera);
  expect(segunda).toBe(esperado);
});

test("no modifica el array que recibe", () => {
  const tareas = ["b", "a"];
  renderToStaticMarkup(<Tablero tareas={tareas} />);
  expect(tareas).toEqual(["b", "a"]);
});

test("dentro de StrictMode (render doble en desarrollo) el resultado es el mismo", async () => {
  const view = await render(
    <StrictMode>
      <Tablero tareas={["y", "x", "z"]} />
    </StrictMode>,
  );
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Tarjeta 1: x", "Tarjeta 2: y", "Tarjeta 3: z"]);
});

test("ordena con < sobre el texto (las mayúsculas van antes)", () => {
  expect(renderToStaticMarkup(<Tablero tareas={["alfa", "Zeta"]} />)).toBe("<ul><li>Tarjeta 1: Zeta</li><li>Tarjeta 2: alfa</li></ul>");
});

test("sin tareas, lista vacía", () => {
  expect(renderToStaticMarkup(<Tablero tareas={[]} />)).toBe("<ul></ul>");
});
`,
  },
  solution: {
    "/tablero.tsx": `function Tarjeta({ numero, titulo }: { numero: number; titulo: string }) {
  return <li>Tarjeta {numero}: {titulo}</li>;
}

export function Tablero({ tareas }: { tareas: string[] }) {
  const ordenadas = [...tareas].sort();
  return (
    <ul>
      {ordenadas.map((t, i) => (
        <Tarjeta key={t} numero={i + 1} titulo={t} />
      ))}
    </ul>
  );
}
`,
  },
  hints: [
    "El número es un dato derivado de la posición: pásalo por props en vez de acumularlo fuera.",
    "Copia el array antes de ordenar: [...tareas].sort(). Mutar una copia que acabas de crear es mutación local y es válida.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [actualizaciones, tiposReadonly, listaTareas, renderPuro];
