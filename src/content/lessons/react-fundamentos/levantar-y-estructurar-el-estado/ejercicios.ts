import type { ExerciseDef } from "@/content/types";

/** C (React): levantar el estado a un padre común y convertir a un hijo en controlado. */
const buscador: ExerciseDef = {
  id: "react-estado-filtro-levantado",
  title: "El filtro y su contador: un solo dueño del estado",
  language: "tsx",
  concepts: ["react.levantar-estado"],
  instructions:
    "En /panel.tsx, `FiltroEstado` guarda el filtro elegido en su propio estado y `Resultados` no se entera: el contador siempre dice cuántas tareas hay en total. Levanta el estado: `Panel` debe ser el único dueño del filtro (un único `useState` en todo el archivo), pasárselo a `FiltroEstado` con las props `valor` y `onCambiar(filtro)` (que pasa a ser un componente controlado, sin estado propio) y pasar a `Resultados` solo las tareas que cumplen el filtro: \"todas\", \"pendientes\" (`hecha` es false) o \"hechas\". No guardes la lista filtrada en el estado: calcúlala al renderizar. El filtro inicial es \"todas\". El botón del filtro activo lleva `aria-pressed=\"true\"` y los demás `aria-pressed=\"false\"`; el texto del contador es `N resultados`.",
  starter: {
    "/panel.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; hecha: boolean };
export type Filtro = "todas" | "pendientes" | "hechas";

const OPCIONES: { valor: Filtro; texto: string }[] = [
  { valor: "todas", texto: "Todas" },
  { valor: "pendientes", texto: "Pendientes" },
  { valor: "hechas", texto: "Hechas" },
];

export function FiltroEstado() {
  const [valor, setValor] = useState<Filtro>("todas");
  return (
    <div>
      {OPCIONES.map((o) => (
        <button key={o.valor} aria-pressed={valor === o.valor} onClick={() => setValor(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}

export function Resultados({ tareas }: { tareas: Tarea[] }) {
  return (
    <section>
      <p>{tareas.length} resultados</p>
      <ul>
        {tareas.map((t) => (
          <li key={t.id}>{t.titulo}</li>
        ))}
      </ul>
    </section>
  );
}

export function Panel({ tareas }: { tareas: Tarea[] }) {
  return (
    <div>
      <FiltroEstado />
      <Resultados tareas={tareas} />
    </div>
  );
}
`,
  },
  tests: {
    "/panel.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Panel, FiltroEstado } from "./panel";

const tareas = [
  { id: 1, titulo: "Revisar PR", hecha: false },
  { id: 2, titulo: "Escribir tests", hecha: true },
  { id: 3, titulo: "Reunión de equipo", hecha: false },
  { id: 4, titulo: "Revisar diseño", hecha: true },
  { id: 5, titulo: "Desplegar", hecha: false },
];

test("render inicial: filtro todas, todas visibles y el contador las cuenta", () => {
  const html = renderToStaticMarkup(<Panel tareas={tareas} />);
  expect(html).toContain("5 resultados");
  expect(html).toContain("Desplegar");
});

test("elegir un filtro cambia la lista y el contador a la vez", async () => {
  const view = await render(<Panel tareas={tareas} />);
  const botones = view.queryAll("button");
  const por = (texto: string) => botones.find((b) => b.textContent === texto)!;
  await view.click(por("Pendientes"));
  expect(view.text()).toContain("3 resultados");
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Revisar PR", "Reunión de equipo", "Desplegar"]);
  await view.click(por("Hechas"));
  expect(view.text()).toContain("2 resultados");
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Escribir tests", "Revisar diseño"]);
  await view.click(por("Todas"));
  expect(view.text()).toContain("5 resultados");
});

test("aria-pressed marca solo el filtro activo", async () => {
  const view = await render(<Panel tareas={tareas} />);
  const estado = () => view.queryAll("button").map((b) => b.textContent + ":" + b.getAttribute("aria-pressed"));
  expect(estado()).toEqual(["Todas:true", "Pendientes:false", "Hechas:false"]);
  await view.click(view.queryAll("button")[2]);
  expect(estado()).toEqual(["Todas:false", "Pendientes:false", "Hechas:true"]);
});

test("FiltroEstado es controlado: muestra la prop valor", () => {
  const html = renderToStaticMarkup(<FiltroEstado valor="pendientes" onCambiar={() => {}} />);
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(html).toMatch(/aria-pressed="true"[^>]*>Pendientes/);
});

test("FiltroEstado avisa al padre con el valor elegido en lugar de guardarlo", async () => {
  const recibidos: string[] = [];
  const view = await render(<FiltroEstado valor="todas" onCambiar={(f: string) => recibidos.push(f)} />);
  await view.click(view.queryAll("button")[1]);
  await view.click(view.queryAll("button")[2]);
  expect(recibidos).toEqual(["pendientes", "hechas"]);
  expect(view.queryAll("button")[0].getAttribute("aria-pressed")).toBe("true");
});

test("hay un único useState en el archivo (el dueño es Panel)", () => {
  const fuente = studentFiles()["/panel.tsx"];
  expect(fuente.match(/useState\\s*[<(]/g) ?? []).toHaveLength(1);
});
`,
  },
  solution: {
    "/panel.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; hecha: boolean };
export type Filtro = "todas" | "pendientes" | "hechas";

const OPCIONES: { valor: Filtro; texto: string }[] = [
  { valor: "todas", texto: "Todas" },
  { valor: "pendientes", texto: "Pendientes" },
  { valor: "hechas", texto: "Hechas" },
];

export function FiltroEstado({ valor, onCambiar }: { valor: Filtro; onCambiar: (filtro: Filtro) => void }) {
  return (
    <div>
      {OPCIONES.map((o) => (
        <button key={o.valor} aria-pressed={valor === o.valor} onClick={() => onCambiar(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}

export function Resultados({ tareas }: { tareas: Tarea[] }) {
  return (
    <section>
      <p>{tareas.length} resultados</p>
      <ul>
        {tareas.map((t) => (
          <li key={t.id}>{t.titulo}</li>
        ))}
      </ul>
    </section>
  );
}

export function Panel({ tareas }: { tareas: Tarea[] }) {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const visibles = tareas.filter((t) => filtro === "todas" || (filtro === "hechas" ? t.hecha : !t.hecha));
  return (
    <div>
      <FiltroEstado valor={filtro} onCambiar={setFiltro} />
      <Resultados tareas={visibles} />
    </div>
  );
}
`,
  },
  hints: [
    "Quita el useState de FiltroEstado y ponlo en Panel: es el primer ancestro común del filtro y de los resultados.",
    "FiltroEstado recibe `valor` para pintar `aria-pressed` y llama a `onCambiar(o.valor)` al hacer clic; el padre le pasa `setFiltro`.",
    "const visibles = tareas.filter(...) dentro de Panel, sin useState: es un valor derivado.",
  ],
};

/** C (React): estado duplicado que se desincroniza; hay que dejar solo el estado mínimo. */
const tablero: ExerciseDef = {
  id: "react-estado-tablero-minimo",
  title: "El panel que no se entera de los cambios",
  language: "tsx",
  concepts: ["react.estructura-estado", "react.levantar-estado"],
  instructions:
    "En /tablero.tsx el detalle no refleja los cambios y el contador de pendientes se queda atrás. Hay estado duplicado: `seleccionada` guarda una copia del objeto de la tarea y `pendientes` guarda un número que se puede calcular. Deja solo dos `useState` en el archivo: la lista de `tareas` y el id de la tarea seleccionada (`number | null`). Deriva al renderizar la tarea seleccionada (`tareas.find(...)`, o null) y el número de pendientes. El texto del contador es `Pendientes: N` y el del detalle `Seleccionada: <título>` (o `Seleccionada: ninguna`). Los botones, los atributos `data-*` y la estructura de cada `li` deben quedar como están.",
  starter: {
    "/tablero.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; hecha: boolean };

export function Tablero({ inicial }: { inicial: Tarea[] }) {
  const [tareas, setTareas] = useState(inicial);
  const [seleccionada, setSeleccionada] = useState<Tarea | null>(null);
  const [pendientes, setPendientes] = useState(inicial.filter((t) => !t.hecha).length);

  function alternar(id: number) {
    setTareas(tareas.map((t) => (t.id === id ? { ...t, hecha: !t.hecha } : t)));
  }

  function renombrar(id: number) {
    setTareas(tareas.map((t) => (t.id === id ? { ...t, titulo: t.titulo + " (editada)" } : t)));
  }

  return (
    <div>
      <p>Pendientes: {pendientes}</p>
      <ul>
        {tareas.map((t) => (
          <li key={t.id} data-id={t.id}>
            <span>{t.titulo}</span>
            <button data-accion="renombrar" onClick={() => renombrar(t.id)}>Renombrar</button>
            <button data-accion="alternar" onClick={() => alternar(t.id)}>{t.hecha ? "Reabrir" : "Completar"}</button>
            <button data-accion="elegir" onClick={() => setSeleccionada(t)}>Elegir</button>
          </li>
        ))}
      </ul>
      <p>Seleccionada: {seleccionada ? seleccionada.titulo : "ninguna"}</p>
    </div>
  );
}
`,
  },
  tests: {
    "/tablero.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Tablero } from "./tablero";

const inicial = [
  { id: 1, titulo: "Revisar PR", hecha: false },
  { id: 2, titulo: "Escribir tests", hecha: true },
  { id: 3, titulo: "Desplegar", hecha: false },
];

const accion = (id: number, nombre: string) => "li[data-id='" + id + "'] button[data-accion='" + nombre + "']";

test("render inicial: pendientes calculados y nada seleccionado", () => {
  const html = renderToStaticMarkup(<Tablero inicial={inicial} />);
  expect(html).toContain("Pendientes: 2");
  expect(html).toContain("Seleccionada: ninguna");
});

test("completar y reabrir tareas mantiene el contador al día", async () => {
  const view = await render(<Tablero inicial={inicial} />);
  await view.click(accion(1, "alternar"));
  expect(view.text()).toContain("Pendientes: 1");
  await view.click(accion(2, "alternar"));
  expect(view.text()).toContain("Pendientes: 2");
});

test("elegir una tarea la muestra en el detalle", async () => {
  const view = await render(<Tablero inicial={inicial} />);
  await view.click(accion(3, "elegir"));
  expect(view.text()).toContain("Seleccionada: Desplegar");
});

test("renombrar la tarea seleccionada actualiza el detalle (no es una copia vieja)", async () => {
  const view = await render(<Tablero inicial={inicial} />);
  await view.click(accion(2, "elegir"));
  await view.click(accion(2, "renombrar"));
  expect(view.text()).toContain("Seleccionada: Escribir tests (editada)");
  await view.click(accion(2, "renombrar"));
  expect(view.text()).toContain("Seleccionada: Escribir tests (editada) (editada)");
});

test("completar la tarea seleccionada no rompe el detalle", async () => {
  const view = await render(<Tablero inicial={inicial} />);
  await view.click(accion(1, "elegir"));
  await view.click(accion(1, "alternar"));
  expect(view.text()).toContain("Seleccionada: Revisar PR");
  expect(view.text()).toContain("Pendientes: 1");
});

test("solo hay dos useState: las tareas y el id seleccionado", () => {
  const fuente = studentFiles()["/tablero.tsx"];
  expect(fuente.match(/useState\\s*[<(]/g) ?? []).toHaveLength(2);
  expect(fuente).not.toMatch(/useState<Tarea \\| null>/);
});
`,
  },
  solution: {
    "/tablero.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; hecha: boolean };

export function Tablero({ inicial }: { inicial: Tarea[] }) {
  const [tareas, setTareas] = useState(inicial);
  const [seleccionadaId, setSeleccionadaId] = useState<number | null>(null);

  const seleccionada = tareas.find((t) => t.id === seleccionadaId) ?? null;
  const pendientes = tareas.filter((t) => !t.hecha).length;

  function alternar(id: number) {
    setTareas(tareas.map((t) => (t.id === id ? { ...t, hecha: !t.hecha } : t)));
  }

  function renombrar(id: number) {
    setTareas(tareas.map((t) => (t.id === id ? { ...t, titulo: t.titulo + " (editada)" } : t)));
  }

  return (
    <div>
      <p>Pendientes: {pendientes}</p>
      <ul>
        {tareas.map((t) => (
          <li key={t.id} data-id={t.id}>
            <span>{t.titulo}</span>
            <button data-accion="renombrar" onClick={() => renombrar(t.id)}>Renombrar</button>
            <button data-accion="alternar" onClick={() => alternar(t.id)}>{t.hecha ? "Reabrir" : "Completar"}</button>
            <button data-accion="elegir" onClick={() => setSeleccionadaId(t.id)}>Elegir</button>
          </li>
        ))}
      </ul>
      <p>Seleccionada: {seleccionada ? seleccionada.titulo : "ninguna"}</p>
    </div>
  );
}
`,
  },
  hints: [
    "Pregúntate de cada estado: ¿se puede calcular a partir de otro? `pendientes` sí: tareas.filter(...).length.",
    "Guarda solo el id elegido y busca el objeto en la lista actual en cada render: así nunca queda desactualizado.",
    "Cuidado: el id puede ser null, y `find` devuelve undefined si no existe; convierte a null con `?? null`.",
  ],
};

/** B + A: tipos que hacen imposibles los estados contradictorios. */
const envio: ExerciseDef = {
  id: "react-estado-envio-imposibles",
  title: "Estados imposibles que ni compilan",
  language: "ts",
  concepts: ["react.estructura-estado"],
  instructions:
    "El formulario de envío guarda `enviando` y `enviado` como dos booleanos: cuatro combinaciones para tres situaciones reales. Reemplaza `EstadoEnvio` en /envio.ts por una unión discriminada con la propiedad `estado`: `{ estado: \"escribiendo\" }`, `{ estado: \"enviando\" }`, `{ estado: \"enviado\" }` y `{ estado: \"error\"; mensaje: string }` (solo el error lleva `mensaje`). Así, un objeto con `estado: \"enviando\"` y `mensaje` o un error sin mensaje dan error de tipos. Implementa `etiqueta(e)` con un `switch` exhaustivo: \"Listo para enviar\", \"Enviando…\", \"Enviado\" y \"Error: <mensaje>\". No uses `any`.",
  starter: {
    "/envio.ts": `export type EstadoEnvio = {
  enviando: boolean;
  enviado: boolean;
  mensaje?: string;
};

export function etiqueta(e: EstadoEnvio): string {
  return "";
}
`,
  },
  tests: {
    "/envio.test.ts": `import { etiqueta } from "./envio";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import type { EstadoEnvio } from "./envio";\\n' + cuerpo,
});

test("compila sin errores de tipos y sin any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/envio.ts"]).not.toMatch(/\\bany\\b/);
});

test("los cuatro estados válidos compilan", async () => {
  await expectNoTypeErrors(
    uso(
      'export const a: EstadoEnvio = { estado: "escribiendo" };\\n' +
        'export const b: EstadoEnvio = { estado: "enviando" };\\n' +
        'export const c: EstadoEnvio = { estado: "enviado" };\\n' +
        'export const d: EstadoEnvio = { estado: "error", mensaje: "Sin red" };\\n',
    ),
  );
});

test("un estado enviando con mensaje no compila", async () => {
  const d = await diagnostics(uso('export const x: EstadoEnvio = { estado: "enviando", mensaje: "?" };\\n'));
  expect(d.length).toBeGreaterThan(0);
});

test("un error sin mensaje no compila (2322)", async () => {
  await expectTypeError(uso('export const x: EstadoEnvio = { estado: "error" };\\n'), 2322);
});

test("un estado inventado no compila (2322)", async () => {
  await expectTypeError(uso('export const x: EstadoEnvio = { estado: "cancelado" };\\n'), 2322);
});

test("las propiedades de las dos banderas ya no existen", async () => {
  const d = await diagnostics(uso('export const x: EstadoEnvio = { enviando: true, enviado: false };\\n'));
  expect(d.length).toBeGreaterThan(0);
});

test("etiqueta devuelve el texto de cada estado", () => {
  expect(etiqueta({ estado: "escribiendo" })).toBe("Listo para enviar");
  expect(etiqueta({ estado: "enviando" })).toBe("Enviando…");
  expect(etiqueta({ estado: "enviado" })).toBe("Enviado");
  expect(etiqueta({ estado: "error", mensaje: "Sin red" })).toBe("Error: Sin red");
});

test("un switch exhaustivo avisa al añadir un estado nuevo", async () => {
  const original = studentFiles()["/envio.ts"];
  expect(original).toMatch(/switch/);
  const ampliado = original.replace(/export type EstadoEnvio =/, 'export type EstadoEnvio = { estado: "cancelado" } |');
  expect(ampliado).not.toBe(original);
  const d = await diagnostics({ "/envio.ts": ampliado });
  expect(d.length).toBeGreaterThan(0);
});
`,
  },
  solution: {
    "/envio.ts": `export type EstadoEnvio =
  | { estado: "escribiendo" }
  | { estado: "enviando" }
  | { estado: "enviado" }
  | { estado: "error"; mensaje: string };

export function etiqueta(e: EstadoEnvio): string {
  switch (e.estado) {
    case "escribiendo":
      return "Listo para enviar";
    case "enviando":
      return "Enviando…";
    case "enviado":
      return "Enviado";
    case "error":
      return "Error: " + e.mensaje;
  }
}
`,
  },
  hints: [
    "Una unión de objetos con una propiedad literal común (`estado`) se llama unión discriminada.",
    "Solo la variante \"error\" declara `mensaje: string`, y es obligatorio.",
    "En el switch, TypeScript estrecha `e` en cada case, así que `e.mensaje` solo existe en \"error\". Con strict, si falta un case la función no devuelve en todos los caminos.",
  ],
};

/** A (TS con tipos borrados): funciones puras que derivan todo del estado mínimo. */
const derivados: ExerciseDef = {
  id: "react-estado-derivar-vista",
  title: "Derivar la vista a partir del estado mínimo",
  language: "ts",
  concepts: ["react.estructura-estado"],
  instructions:
    "Implementa `derivar(tareas, filtro, seleccionadaId)` en /derivados.ts. El estado mínimo es la lista, el filtro (\"todas\" | \"pendientes\" | \"hechas\") y el id seleccionado (o null). Devuelve un objeto `{ visibles, pendientes, hechas, seleccionada }`: `visibles` son las tareas que cumplen el filtro en su orden original; `pendientes` y `hechas` cuentan sobre TODAS las tareas, no solo las visibles; `seleccionada` es la tarea de la lista con ese id (el mismo objeto, no una copia) o null si el id es null o ya no existe. No debe modificar el array de entrada.",
  starter: {
    "/derivados.ts": `export type Tarea = { id: number; titulo: string; hecha: boolean };
export type Filtro = "todas" | "pendientes" | "hechas";
export type Vista = {
  visibles: Tarea[];
  pendientes: number;
  hechas: number;
  seleccionada: Tarea | null;
};

export function derivar(tareas: readonly Tarea[], filtro: Filtro, seleccionadaId: number | null): Vista {
  return { visibles: [], pendientes: 0, hechas: 0, seleccionada: null };
}
`,
  },
  tests: {
    "/derivados.test.ts": `import { derivar, type Tarea } from "./derivados";

const base: Tarea[] = [
  { id: 1, titulo: "A", hecha: false },
  { id: 2, titulo: "B", hecha: true },
  { id: 3, titulo: "C", hecha: false },
  { id: 4, titulo: "D", hecha: true },
];

test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("el filtro elige las visibles conservando el orden", () => {
  expect(derivar(base, "todas", null).visibles.map((t) => t.id)).toEqual([1, 2, 3, 4]);
  expect(derivar(base, "pendientes", null).visibles.map((t) => t.id)).toEqual([1, 3]);
  expect(derivar(base, "hechas", null).visibles.map((t) => t.id)).toEqual([2, 4]);
});

test("los contadores miran todas las tareas, no solo las visibles", () => {
  const v = derivar(base, "hechas", null);
  expect(v.pendientes).toBe(2);
  expect(v.hechas).toBe(2);
  const w = derivar(base.slice(0, 3), "pendientes", null);
  expect(w.pendientes).toBe(2);
  expect(w.hechas).toBe(1);
});

test("seleccionada es el mismo objeto de la lista, aunque el filtro la oculte", () => {
  const v = derivar(base, "pendientes", 2);
  expect(v.seleccionada).toBe(base[1]);
  expect(v.visibles.map((t) => t.id)).toEqual([1, 3]);
});

test("seleccionada es null si no hay id o la tarea ya no existe", () => {
  expect(derivar(base, "todas", null).seleccionada).toBeNull();
  expect(derivar(base, "todas", 99).seleccionada).toBeNull();
});

test("si la lista cambia, la vista siguiente refleja el cambio (no hay copias viejas)", () => {
  const editada = base.map((t) => (t.id === 2 ? { ...t, titulo: "B!" } : t));
  expect(derivar(base, "todas", 2).seleccionada?.titulo).toBe("B");
  expect(derivar(editada, "todas", 2).seleccionada?.titulo).toBe("B!");
});

test("lista vacía", () => {
  expect(derivar([], "todas", 1)).toEqual({ visibles: [], pendientes: 0, hechas: 0, seleccionada: null });
});

test("no modifica la entrada", () => {
  const congelada = Object.freeze(base.map((t) => Object.freeze({ ...t })));
  expect(() => derivar(congelada, "pendientes", 1)).not.toThrow();
});
`,
  },
  solution: {
    "/derivados.ts": `export type Tarea = { id: number; titulo: string; hecha: boolean };
export type Filtro = "todas" | "pendientes" | "hechas";
export type Vista = {
  visibles: Tarea[];
  pendientes: number;
  hechas: number;
  seleccionada: Tarea | null;
};

export function derivar(tareas: readonly Tarea[], filtro: Filtro, seleccionadaId: number | null): Vista {
  const visibles = tareas.filter((t) => filtro === "todas" || (filtro === "hechas" ? t.hecha : !t.hecha));
  const hechas = tareas.filter((t) => t.hecha).length;
  return {
    visibles,
    pendientes: tareas.length - hechas,
    hechas,
    seleccionada: tareas.find((t) => t.id === seleccionadaId) ?? null,
  };
}
`,
  },
  hints: [
    "Los contadores se calculan sobre `tareas`, no sobre `visibles`.",
    "`tareas.find(...) ?? null` devuelve la propia tarea o null; no hace falta copiar nada.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [buscador, tablero, envio, derivados];
