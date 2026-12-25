import type { ExerciseDef } from "@/content/types";

const estadoAbajo: ExerciseDef = {
  id: "perf-estado-abajo",
  title: "Mueve el estado hacia abajo",
  language: "tsx",
  concepts: ["perf.memo"],
  instructions:
    "Ticket #812, primera parte. `Panel` guarda el texto del buscador en un estado propio, así que cada tecla vuelve a ejecutar `Tabla`, que no depende de ese texto. (`Tabla` llama a `onRender` en su cuerpo solo para que el test cuente cuántas veces se ejecuta: es instrumentación de este ejercicio, no un patrón para tu código.) Arréglalo SIN tocar `Tabla`: extrae un componente `Buscador` que sea dueño del estado y deja que `Panel` solo lo coloque. El input, el contador «Caracteres: n» y la lista deben seguir funcionando igual. Nota: este ejercicio usa un contador dentro del render y el runner no activa StrictMode, así que la cuenta es exacta.",
  starter: {
    "/panel.tsx": `import { useState } from "react";

export function Tabla({ filas, onRender }: { filas: string[]; onRender?: () => void }) {
  onRender?.();
  return (
    <ul>
      {filas.map((fila) => (
        <li key={fila}>{fila}</li>
      ))}
    </ul>
  );
}

export function Panel({ filas, onTablaRender }: { filas: string[]; onTablaRender?: () => void }) {
  const [texto, setTexto] = useState("");
  return (
    <section>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} />
      <p>Caracteres: {texto.length}</p>
      <Tabla filas={filas} onRender={onTablaRender} />
    </section>
  );
}
`,
  },
  solution: {
    "/panel.tsx": `import { useState } from "react";

export function Tabla({ filas, onRender }: { filas: string[]; onRender?: () => void }) {
  onRender?.();
  return (
    <ul>
      {filas.map((fila) => (
        <li key={fila}>{fila}</li>
      ))}
    </ul>
  );
}

function Buscador() {
  const [texto, setTexto] = useState("");
  return (
    <>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} />
      <p>Caracteres: {texto.length}</p>
    </>
  );
}

export function Panel({ filas, onTablaRender }: { filas: string[]; onTablaRender?: () => void }) {
  return (
    <section>
      <Buscador />
      <Tabla filas={filas} onRender={onTablaRender} />
    </section>
  );
}
`,
  },
  tests: {
    "/panel.test.tsx": `import { render } from "learnreact/dom";
import { Panel } from "./panel";

const filas = ["Teclado", "Ratón", "Monitor"];

test("la tabla se muestra y se renderiza una sola vez al montar", async () => {
  let n = 0;
  const view = await render(<Panel filas={filas} onTablaRender={() => n++} />);
  expect(view.queryAll("li")).toHaveLength(3);
  expect(n).toBe(1);
});

test("escribir actualiza el contador pero no vuelve a ejecutar la tabla", async () => {
  let n = 0;
  const view = await render(<Panel filas={filas} onTablaRender={() => n++} />);
  await view.type("input", "hola");
  expect(view.value("input")).toBe("hola");
  expect(view.text()).toContain("Caracteres: 4");
  await view.type("input", "hola!");
  expect(view.text()).toContain("Caracteres: 5");
  expect(n).toBe(1);
});

test("si cambian las filas, la tabla sí se actualiza", async () => {
  let n = 0;
  const onTablaRender = () => n++;
  const view = await render(<Panel filas={filas} onTablaRender={onTablaRender} />);
  await view.rerender(<Panel filas={["Solo uno"]} onTablaRender={onTablaRender} />);
  expect(view.queryAll("li")).toHaveLength(1);
  expect(n).toBe(2);
});
`,
  },
  hints: [
    "El estado debe vivir en el componente que lo usa: el input y el contador.",
    "Un componente puede devolver un fragmento (<>…</>) con el input y el párrafo.",
    "Panel ya no necesita useState: solo coloca <Buscador /> y <Tabla />.",
  ],
};

const memoPropsEstables: ExerciseDef = {
  id: "perf-memo-props-estables",
  title: "Props estables para un memo que funcione",
  language: "tsx",
  concepts: ["perf.memo"],
  instructions:
    "Ticket #812, segunda parte. `Lista` ya está envuelta en `memo`, pero `Pantalla` le pasa en cada render un array nuevo (`productos.filter(...)`) y una función nueva (`elegir`), así que `memo` nunca la salta cuando cambia el contador de clics o la selección. Haz que `Lista` solo se ejecute cuando cambien de verdad los `productos`: estabiliza las dos props (con `useMemo` y `useCallback`, o como prefieras) sin tocar `Lista`. Cuidado con las dependencias: si cambian los `productos`, la lista visible debe actualizarse. (El `onRender` del cuerpo es de nuevo instrumentación del ejercicio.)",
  starter: {
    "/pantalla.tsx": `import { memo, useState } from "react";

type Producto = { nombre: string; precio: number };

export const Lista = memo(function Lista({
  items,
  onElegir,
  onRender,
}: {
  items: Producto[];
  onElegir: (nombre: string) => void;
  onRender?: () => void;
}) {
  onRender?.();
  return (
    <ul>
      {items.map((p) => (
        <li key={p.nombre}>
          <button onClick={() => onElegir(p.nombre)}>{p.nombre}</button>
        </li>
      ))}
    </ul>
  );
});

export function Pantalla({ productos, onListaRender }: { productos: Producto[]; onListaRender?: () => void }) {
  const [clics, setClics] = useState(0);
  const [elegido, setElegido] = useState<string | null>(null);

  const baratos = productos.filter((p) => p.precio < 50);
  const elegir = (nombre: string) => setElegido(nombre);

  return (
    <div>
      <button id="sumar" onClick={() => setClics(clics + 1)}>
        Clics: {clics}
      </button>
      <p>Elegido: {elegido ?? "ninguno"}</p>
      <Lista items={baratos} onElegir={elegir} onRender={onListaRender} />
    </div>
  );
}
`,
  },
  solution: {
    "/pantalla.tsx": `import { memo, useCallback, useMemo, useState } from "react";

type Producto = { nombre: string; precio: number };

export const Lista = memo(function Lista({
  items,
  onElegir,
  onRender,
}: {
  items: Producto[];
  onElegir: (nombre: string) => void;
  onRender?: () => void;
}) {
  onRender?.();
  return (
    <ul>
      {items.map((p) => (
        <li key={p.nombre}>
          <button onClick={() => onElegir(p.nombre)}>{p.nombre}</button>
        </li>
      ))}
    </ul>
  );
});

export function Pantalla({ productos, onListaRender }: { productos: Producto[]; onListaRender?: () => void }) {
  const [clics, setClics] = useState(0);
  const [elegido, setElegido] = useState<string | null>(null);

  const baratos = useMemo(() => productos.filter((p) => p.precio < 50), [productos]);
  const elegir = useCallback((nombre: string) => setElegido(nombre), []);

  return (
    <div>
      <button id="sumar" onClick={() => setClics(clics + 1)}>
        Clics: {clics}
      </button>
      <p>Elegido: {elegido ?? "ninguno"}</p>
      <Lista items={baratos} onElegir={elegir} onRender={onListaRender} />
    </div>
  );
}
`,
  },
  tests: {
    "/pantalla.test.tsx": `import { render } from "learnreact/dom";
import { Pantalla } from "./pantalla";

const productos = [
  { nombre: "Cable", precio: 9 },
  { nombre: "Monitor", precio: 199 },
  { nombre: "Ratón", precio: 25 },
];

test("filtra los baratos y renderiza la lista una vez", async () => {
  let n = 0;
  const view = await render(<Pantalla productos={productos} onListaRender={() => n++} />);
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Cable", "Ratón"]);
  expect(n).toBe(1);
});

test("cambiar el contador de clics no vuelve a ejecutar la lista", async () => {
  let n = 0;
  const view = await render(<Pantalla productos={productos} onListaRender={() => n++} />);
  await view.click("#sumar");
  await view.click("#sumar");
  expect(view.text()).toContain("Clics: 2");
  expect(n).toBe(1);
});

test("elegir un producto actualiza el texto sin volver a ejecutar la lista", async () => {
  let n = 0;
  const view = await render(<Pantalla productos={productos} onListaRender={() => n++} />);
  await view.click("li button");
  expect(view.text()).toContain("Elegido: Cable");
  expect(n).toBe(1);
});

test("si cambian los productos, la lista visible se actualiza", async () => {
  let n = 0;
  const onListaRender = () => n++;
  const view = await render(<Pantalla productos={productos} onListaRender={onListaRender} />);
  const nuevos = [{ nombre: "Teclado", precio: 30 }];
  await view.rerender(<Pantalla productos={nuevos} onListaRender={onListaRender} />);
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Teclado"]);
  expect(n).toBe(2);
});
`,
  },
  hints: [
    "memo compara cada prop con Object.is: un array o una función creados en el render nunca son iguales a los del render anterior.",
    "useMemo(() => productos.filter(...), [productos]) conserva el array mientras productos no cambie.",
    "setElegido es estable, así que useCallback con dependencias [] basta para la función.",
  ],
};

const medidoProfiler: ExerciseDef = {
  id: "perf-medido-profiler",
  title: "Medir con <Profiler>",
  language: "tsx",
  concepts: ["perf.medir"],
  instructions:
    "Implementa `Medido`, un envoltorio que usa el componente `<Profiler>` de React para anotar cada commit de su subárbol en el array `registro`: `{ id, fase, duracion }`, donde `fase` es el `phase` que recibe `onRender` (\"mount\", \"update\" o \"nested-update\") y `duracion` es su `actualDuration`. Implementa también `resumir(registro, id?)`, que cuenta los registros por fase y devuelve `{ mount, update, \"nested-update\" }` (con 0 para las fases sin registros); si se pasa `id`, solo cuenta los de ese id. El test no comprueba cuánto dura nada: en el sandbox no se mide rendimiento real, solo se comprueba que la duración es un número.",
  starter: {
    "/medido.tsx": `import type { ReactNode } from "react";

export type Registro = { id: string; fase: string; duracion: number };

export function Medido({ id, registro, children }: { id: string; registro: Registro[]; children: ReactNode }) {
  return <>{children}</>;
}

export function resumir(registro: Registro[], id?: string) {
  return { mount: 0, update: 0, "nested-update": 0 };
}
`,
  },
  solution: {
    "/medido.tsx": `import { Profiler, type ReactNode } from "react";

export type Registro = { id: string; fase: string; duracion: number };

export function Medido({ id, registro, children }: { id: string; registro: Registro[]; children: ReactNode }) {
  return (
    <Profiler
      id={id}
      onRender={(perfilId, fase, actualDuration) => {
        registro.push({ id: perfilId, fase, duracion: actualDuration });
      }}
    >
      {children}
    </Profiler>
  );
}

export function resumir(registro: Registro[], id?: string) {
  const resumen = { mount: 0, update: 0, "nested-update": 0 };
  for (const r of registro) {
    if (id !== undefined && r.id !== id) continue;
    if (r.fase === "mount" || r.fase === "update" || r.fase === "nested-update") resumen[r.fase]++;
  }
  return resumen;
}
`,
  },
  tests: {
    "/medido.test.tsx": `import { useState } from "react";
import { render } from "learnreact/dom";
import { Medido, resumir, type Registro } from "./medido";

function Contador() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>n={n}</button>;
}

test("anota el montaje con su id y una duración numérica", async () => {
  const registro: Registro[] = [];
  await render(
    <Medido id="contador" registro={registro}>
      <Contador />
    </Medido>,
  );
  expect(registro).toHaveLength(1);
  expect(registro[0].id).toBe("contador");
  expect(registro[0].fase).toBe("mount");
  expect(typeof registro[0].duracion).toBe("number");
});

test("cada actualización dentro del subárbol añade un registro 'update'", async () => {
  const registro: Registro[] = [];
  const view = await render(
    <Medido id="contador" registro={registro}>
      <Contador />
    </Medido>,
  );
  await view.click("button");
  await view.click("button");
  expect(registro.map((r) => r.fase)).toEqual(["mount", "update", "update"]);
  expect(view.text()).toBe("n=2");
});

test("resumir cuenta por fase, con ceros para las que no aparecen", () => {
  const registro: Registro[] = [
    { id: "a", fase: "mount", duracion: 1 },
    { id: "a", fase: "update", duracion: 1 },
    { id: "b", fase: "update", duracion: 1 },
    { id: "b", fase: "nested-update", duracion: 1 },
  ];
  expect(resumir(registro)).toEqual({ mount: 1, update: 2, "nested-update": 1 });
  expect(resumir(registro, "b")).toEqual({ mount: 0, update: 1, "nested-update": 1 });
  expect(resumir([])).toEqual({ mount: 0, update: 0, "nested-update": 0 });
});

test("dos Medido con ids distintos no se mezclan", async () => {
  const registro: Registro[] = [];
  const view = await render(
    <div>
      <Medido id="uno" registro={registro}>
        <Contador />
      </Medido>
      <Medido id="dos" registro={registro}>
        <p>fijo</p>
      </Medido>
    </div>,
  );
  await view.click("button");
  expect(resumir(registro, "uno")).toEqual({ mount: 1, update: 1, "nested-update": 0 });
  expect(resumir(registro, "dos")).toEqual({ mount: 1, update: 0, "nested-update": 0 });
});
`,
  },
  hints: [
    "<Profiler id=… onRender={(id, phase, actualDuration) => …}> recibe el id y la fase.",
    "No hace falta estado: onRender puede hacer push en el array que llega por props.",
    "Para resumir, parte de un objeto con las tres fases a 0 y suma uno por registro.",
  ],
};

const resumenPerfil: ExerciseDef = {
  id: "perf-resumen-perfil",
  title: "Lee un perfil: ¿funciona el memo?",
  language: "ts",
  concepts: ["perf.medir", "perf.memo"],
  instructions:
    "Un perfil es una lista de muestras como las que da `<Profiler>`: `{ id, fase, actual, base }` (`actual` = actualDuration, `base` = baseDuration; aquí son datos de ejemplo, no mediciones). Escribe en `/perfil.ts` el tipo `Fase = \"mount\" | \"update\" | \"nested-update\"`, el tipo `Muestra` (con `fase: Fase`) y `resumirPerfil(muestras, ratioMax = 0.5)`, que devuelve un objeto por id con `{ montajes, actualizaciones, actualTotal, baseTotal, memoEficaz }`: los montajes son las muestras `mount`; las actualizaciones, las `update` y `nested-update`; `actualTotal` y `baseTotal` suman `actual` y `base` solo de las actualizaciones; y `memoEficaz` es `true` si hay al menos una actualización y `actualTotal <= baseTotal * ratioMax` (convención de este ejercicio, inspirada en la guía de React: comparar `actualDuration` con `baseDuration` para ver si la memoización funciona; el umbral 0.5 es arbitrario). Con `fase: string` el código se acepta cualquier cosa: el test comprueba también que el compilador rechaza una fase inventada (TS2322).",
  starter: {
    "/perfil.ts": `export type Fase = string;

export type Muestra = { id: string; fase: Fase; actual: number; base: number };

export type Resumen = {
  montajes: number;
  actualizaciones: number;
  actualTotal: number;
  baseTotal: number;
  memoEficaz: boolean;
};

export function resumirPerfil(muestras: Muestra[], ratioMax = 0.5): Record<string, Resumen> {
  return {};
}
`,
  },
  solution: {
    "/perfil.ts": `export type Fase = "mount" | "update" | "nested-update";

export type Muestra = { id: string; fase: Fase; actual: number; base: number };

export type Resumen = {
  montajes: number;
  actualizaciones: number;
  actualTotal: number;
  baseTotal: number;
  memoEficaz: boolean;
};

export function resumirPerfil(muestras: Muestra[], ratioMax = 0.5): Record<string, Resumen> {
  const out: Record<string, Resumen> = {};
  for (const m of muestras) {
    const r = (out[m.id] ??= { montajes: 0, actualizaciones: 0, actualTotal: 0, baseTotal: 0, memoEficaz: false });
    if (m.fase === "mount") {
      r.montajes++;
    } else {
      r.actualizaciones++;
      r.actualTotal += m.actual;
      r.baseTotal += m.base;
    }
  }
  for (const r of Object.values(out)) {
    r.memoEficaz = r.actualizaciones > 0 && r.actualTotal <= r.baseTotal * ratioMax;
  }
  return out;
}
`,
  },
  tests: {
    "/perfil.test.ts": `import { resumirPerfil, type Muestra } from "./perfil";

const datos: Muestra[] = [
  { id: "tabla", fase: "mount", actual: 40, base: 40 },
  { id: "tabla", fase: "update", actual: 4, base: 40 },
  { id: "tabla", fase: "update", actual: 6, base: 40 },
  { id: "menu", fase: "mount", actual: 3, base: 3 },
  { id: "menu", fase: "update", actual: 3, base: 3 },
  { id: "menu", fase: "nested-update", actual: 2, base: 3 },
];

test("cuenta montajes y actualizaciones por id", () => {
  const r = resumirPerfil(datos);
  expect(r.tabla.montajes).toBe(1);
  expect(r.tabla.actualizaciones).toBe(2);
  expect(r.menu.montajes).toBe(1);
  expect(r.menu.actualizaciones).toBe(2);
});

test("suma actual y base solo de las actualizaciones", () => {
  const r = resumirPerfil(datos);
  expect(r.tabla.actualTotal).toBe(10);
  expect(r.tabla.baseTotal).toBe(80);
  expect(r.menu.actualTotal).toBe(5);
  expect(r.menu.baseTotal).toBe(6);
});

test("memoEficaz depende del umbral", () => {
  const r = resumirPerfil(datos);
  expect(r.tabla.memoEficaz).toBe(true);
  expect(r.menu.memoEficaz).toBe(false);
  expect(resumirPerfil(datos, 0.9).menu.memoEficaz).toBe(true);
  expect(resumirPerfil(datos, 0.05).tabla.memoEficaz).toBe(false);
});

test("el umbral es inclusivo: actual igual a base * ratio cuenta como eficaz", () => {
  const r = resumirPerfil([{ id: "x", fase: "update", actual: 5, base: 10 }]);
  expect(r.x.memoEficaz).toBe(true);
});

test("sin actualizaciones no hay memo eficaz", () => {
  const r = resumirPerfil([{ id: "x", fase: "mount", actual: 1, base: 1 }]);
  expect(r.x).toEqual({ montajes: 1, actualizaciones: 0, actualTotal: 0, baseTotal: 0, memoEficaz: false });
});

test("lista vacía", () => {
  expect(resumirPerfil([])).toEqual({});
});

test("el compilador rechaza una fase inventada (TS2322)", async () => {
  const uso = 'import { resumirPerfil } from "./perfil";\\nresumirPerfil([{ id: "a", fase: "render", actual: 1, base: 1 }]);\\n';
  await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322);
});

test("y acepta las tres fases válidas", async () => {
  const uso = 'import { resumirPerfil } from "./perfil";\\nresumirPerfil([{ id: "a", fase: "update", actual: 1, base: 1 }]);\\n';
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
});
`,
  },
  hints: [
    "Una unión de literales como \"mount\" | \"update\" | \"nested-update\" hace que el compilador rechace cualquier otra cadena.",
    "out[m.id] ??= {...} crea el resumen la primera vez que ves un id.",
    "memoEficaz se decide al final, cuando ya tienes los totales de cada id.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [estadoAbajo, memoPropsEstables, medidoProfiler, resumenPerfil];
