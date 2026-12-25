import type { ExerciseDef } from "@/content/types";

/** Reconciliación: el borrador de una conversación no debe sobrevivir al cambio de contacto. */
const borrador: ExerciseDef = {
  id: "react-reconciliacion-borrador-con-key",
  title: "El borrador que viaja entre conversaciones",
  language: "tsx",
  concepts: ["react.reconciliacion"],
  instructions:
    "Es el ticket #913. En `Bandeja`, al cambiar de contacto el borrador de la conversación anterior se queda pegado: `Conversacion` está en la misma posición y con el mismo tipo, así que React conserva su estado. Haz que cada contacto tenga su propia conversación NUEVA (estado inicial vacío) cada vez que se selecciona, usando la identidad de React (la prop `key`). No cambies cómo se guarda el borrador ni añadas efectos. Importante: cualquier otra actualización de `Bandeja` (por ejemplo marcar como leído) NO debe borrar el borrador.",
  starter: {
    "/bandeja.tsx": `import { useState } from "react";

export type Contacto = { id: string; nombre: string };

function Conversacion({ contacto }: { contacto: Contacto }) {
  const [borrador, setBorrador] = useState("");
  return (
    <section>
      <h2>{contacto.nombre}</h2>
      <p>Borrador: {borrador}</p>
      <button id="anadir" onClick={() => setBorrador(borrador + "x")}>
        Añadir
      </button>
    </section>
  );
}

export function Bandeja({ contactos }: { contactos: Contacto[] }) {
  const [activo, setActivo] = useState(contactos[0].id);
  const [leidos, setLeidos] = useState(0);
  const contacto = contactos.find((c) => c.id === activo) ?? contactos[0];
  return (
    <div>
      <nav>
        {contactos.map((c) => (
          <button key={c.id} id={"ir-" + c.id} onClick={() => setActivo(c.id)}>
            {c.nombre}
          </button>
        ))}
      </nav>
      <button id="leido" onClick={() => setLeidos(leidos + 1)}>
        Leídos: {leidos}
      </button>
      <Conversacion contacto={contacto} />
    </div>
  );
}
`,
  },
  tests: {
    "/bandeja.test.tsx": `import { StrictMode } from "react";
import { render } from "learnreact/dom";
import { Bandeja } from "./bandeja";

const contactos = [
  { id: "ana", nombre: "Ana" },
  { id: "luis", nombre: "Luis" },
];

test("cada contacto empieza con el borrador vacío", async () => {
  const view = await render(<Bandeja contactos={contactos} />);
  await view.click("#anadir");
  await view.click("#anadir");
  expect(view.text()).toContain("Borrador: xx");
  await view.click("#ir-luis");
  expect(view.text()).toContain("Luis");
  expect(view.text()).toContain("Borrador: ");
  expect(view.text()).not.toContain("xx");
  expect(view.query("p")?.textContent).toBe("Borrador: ");
});

test("al volver a un contacto también se parte de cero (cada selección es una conversación nueva)", async () => {
  const view = await render(<Bandeja contactos={contactos} />);
  await view.click("#anadir");
  await view.click("#ir-luis");
  await view.click("#anadir");
  await view.click("#anadir");
  expect(view.query("p")?.textContent).toBe("Borrador: xx");
  await view.click("#ir-ana");
  expect(view.query("p")?.textContent).toBe("Borrador: ");
});

test("otras actualizaciones de Bandeja no borran el borrador", async () => {
  const view = await render(<Bandeja contactos={contactos} />);
  await view.click("#anadir");
  await view.click("#anadir");
  await view.click("#leido");
  await view.click("#leido");
  expect(view.text()).toContain("Leídos: 2");
  expect(view.query("p")?.textContent).toBe("Borrador: xx");
});

test("funciona igual con StrictMode", async () => {
  const view = await render(
    <StrictMode>
      <Bandeja contactos={contactos} />
    </StrictMode>,
  );
  await view.click("#anadir");
  await view.click("#ir-luis");
  expect(view.query("p")?.textContent).toBe("Borrador: ");
});

test("se resuelve con la identidad (key), no con efectos que reseteen a mano", () => {
  const fuente = studentFiles()["/bandeja.tsx"];
  expect(fuente).not.toMatch(/useEffect/);
  // una key ya existía en los botones del <nav>: hace falta otra
  expect(fuente.match(/\\bkey=/g) ?? []).toHaveLength(2);
});
`,
  },
  solution: {
    "/bandeja.tsx": `import { useState } from "react";

export type Contacto = { id: string; nombre: string };

function Conversacion({ contacto }: { contacto: Contacto }) {
  const [borrador, setBorrador] = useState("");
  return (
    <section>
      <h2>{contacto.nombre}</h2>
      <p>Borrador: {borrador}</p>
      <button id="anadir" onClick={() => setBorrador(borrador + "x")}>
        Añadir
      </button>
    </section>
  );
}

export function Bandeja({ contactos }: { contactos: Contacto[] }) {
  const [activo, setActivo] = useState(contactos[0].id);
  const [leidos, setLeidos] = useState(0);
  const contacto = contactos.find((c) => c.id === activo) ?? contactos[0];
  return (
    <div>
      <nav>
        {contactos.map((c) => (
          <button key={c.id} id={"ir-" + c.id} onClick={() => setActivo(c.id)}>
            {c.nombre}
          </button>
        ))}
      </nav>
      <button id="leido" onClick={() => setLeidos(leidos + 1)}>
        Leídos: {leidos}
      </button>
      <Conversacion key={contacto.id} contacto={contacto} />
    </div>
  );
}
`,
  },
  hints: [
    "React usa la posición y el tipo para decidir si dos renders son «el mismo» componente. ¿Qué prop le dice que es otro aunque esté en la misma posición?",
    "La key tiene que identificar al contacto (su id), no cambiar en cada render: con una key aleatoria se pierde el borrador al marcar como leído.",
  ],
};

/** Reconciliación: en una lista que cambia de orden, el estado de cada fila debe seguir a su tarea. */
const listaConKeys: ExerciseDef = {
  id: "react-reconciliacion-lista-sin-indices",
  title: "Filas que cambian de dueño",
  language: "tsx",
  concepts: ["react.reconciliacion"],
  instructions:
    "En la lista de tareas, cada fila guarda si su detalle está abierto. Al invertir el orden o al completar la primera tarea, el detalle abierto «salta» a otra tarea, porque las filas usan el índice como key. Haz que el estado abierto/cerrado y el nodo del DOM de cada fila sigan a SU tarea (las tareas tienen `id`).",
  starter: {
    "/tareas.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; detalle: string };

function Fila({ tarea }: { tarea: Tarea }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <li>
      <button className="titulo" onClick={() => setAbierta(!abierta)}>
        {tarea.titulo}
      </button>
      {abierta && <p className="detalle">{tarea.detalle}</p>}
    </li>
  );
}

export function Tareas({ inicial }: { inicial: Tarea[] }) {
  const [tareas, setTareas] = useState(inicial);
  return (
    <div>
      <button id="invertir" onClick={() => setTareas([...tareas].reverse())}>
        Invertir
      </button>
      <button id="completar" onClick={() => setTareas(tareas.slice(1))}>
        Completar la primera
      </button>
      <ul>
        {tareas.map((t, i) => (
          <Fila key={i} tarea={t} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/tareas.test.tsx": `import { render } from "learnreact/dom";
import { Tareas } from "./tareas";

const inicial = [
  { id: 1, titulo: "Pagar luz", detalle: "Vence el viernes" },
  { id: 2, titulo: "Llamar a Ana", detalle: "Por lo del contrato" },
  { id: 3, titulo: "Revisar PR", detalle: "Es el #482" },
];

const abiertas = (view: { queryAll(s: string): Element[] }) =>
  view.queryAll("li").filter((li) => li.querySelector(".detalle")).map((li) => li.querySelector(".titulo")?.textContent);

test("al invertir, el detalle abierto sigue a su tarea", async () => {
  const view = await render(<Tareas inicial={inicial} />);
  await view.click(view.queryAll(".titulo")[0]);
  expect(abiertas(view)).toEqual(["Pagar luz"]);
  await view.click("#invertir");
  expect(view.queryAll(".titulo").map((b) => b.textContent)).toEqual(["Revisar PR", "Llamar a Ana", "Pagar luz"]);
  expect(abiertas(view)).toEqual(["Pagar luz"]);
});

test("el nodo del DOM de cada fila se mueve con su tarea (no se recrea)", async () => {
  const view = await render(<Tareas inicial={inicial} />);
  const antes = view.queryAll("li")[1];
  await view.click("#invertir");
  expect(view.queryAll("li")[1]).toBe(antes);
});

test("al completar la primera, no se hereda su detalle abierto", async () => {
  const view = await render(<Tareas inicial={inicial} />);
  await view.click(view.queryAll(".titulo")[0]);
  await view.click("#completar");
  expect(view.queryAll(".titulo").map((b) => b.textContent)).toEqual(["Llamar a Ana", "Revisar PR"]);
  expect(abiertas(view)).toEqual([]);
});

test("una tarea abierta que no se toca sigue abierta al completar otra", async () => {
  const view = await render(<Tareas inicial={inicial} />);
  await view.click(view.queryAll(".titulo")[2]);
  await view.click("#completar");
  expect(abiertas(view)).toEqual(["Revisar PR"]);
});
`,
  },
  solution: {
    "/tareas.tsx": `import { useState } from "react";

export type Tarea = { id: number; titulo: string; detalle: string };

function Fila({ tarea }: { tarea: Tarea }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <li>
      <button className="titulo" onClick={() => setAbierta(!abierta)}>
        {tarea.titulo}
      </button>
      {abierta && <p className="detalle">{tarea.detalle}</p>}
    </li>
  );
}

export function Tareas({ inicial }: { inicial: Tarea[] }) {
  const [tareas, setTareas] = useState(inicial);
  return (
    <div>
      <button id="invertir" onClick={() => setTareas([...tareas].reverse())}>
        Invertir
      </button>
      <button id="completar" onClick={() => setTareas(tareas.slice(1))}>
        Completar la primera
      </button>
      <ul>
        {tareas.map((t) => (
          <Fila key={t.id} tarea={t} />
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: [
    "La key debe salir de los datos y ser estable: ¿qué campo de la tarea identifica a esa tarea y a ninguna otra?",
    "No sirve ninguna key que cambie entre renders (índice, Math.random()): el estado se ata a lo que la key identifica.",
  ],
};

/** StrictMode: el doble render delata un render impuro. */
const renderImpuro: ExerciseDef = {
  id: "react-strictmode-render-puro",
  title: "Dos envíos en el mismo pedido",
  language: "tsx",
  concepts: ["react.strictmode"],
  instructions:
    "En desarrollo, el resumen del pedido muestra DOS líneas de «Envío» y el array que le pasa el padre crece. Es un render impuro: `ResumenPedido` modifica la prop `lineas` durante el render. Hazlo puro (no modifiques `lineas`, ni nada fuera de lo que crea el propio render): debe mostrar las líneas del pedido más UN «Envío» de 5 € y un total que lo incluya, cuantas veces se renderice.",
  starter: {
    "/resumen.tsx": `export type Linea = { concepto: string; importe: number };

export function ResumenPedido({ lineas }: { lineas: Linea[] }) {
  lineas.push({ concepto: "Envío", importe: 5 });
  const total = lineas.reduce((suma, l) => suma + l.importe, 0);
  return (
    <div>
      <ul>
        {lineas.map((l, i) => (
          <li key={i}>
            {l.concepto}: {l.importe} €
          </li>
        ))}
      </ul>
      <p>Total: {total} €</p>
    </div>
  );
}
`,
  },
  tests: {
    "/resumen.test.tsx": `import { StrictMode } from "react";
import { render } from "learnreact/dom";
import { ResumenPedido } from "./resumen";

const crear = () => [
  { concepto: "Café", importe: 3 },
  { concepto: "Pan", importe: 2 },
];

test("bajo StrictMode muestra un solo envío y el total correcto", async () => {
  const lineas = crear();
  const view = await render(
    <StrictMode>
      <ResumenPedido lineas={lineas} />
    </StrictMode>,
  );
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Café: 3 €", "Pan: 2 €", "Envío: 5 €"]);
  expect(view.query("p")?.textContent).toBe("Total: 10 €");
});

test("no modifica la prop recibida", async () => {
  const lineas = crear();
  await render(
    <StrictMode>
      <ResumenPedido lineas={lineas} />
    </StrictMode>,
  );
  expect(lineas).toEqual(crear());
});

test("sin StrictMode tampoco modifica la prop, y re-renderizar da lo mismo", async () => {
  const lineas = crear();
  const view = await render(<ResumenPedido lineas={lineas} />);
  await view.rerender(<ResumenPedido lineas={lineas} />);
  expect(lineas).toHaveLength(2);
  expect(view.queryAll("li")).toHaveLength(3);
  expect(view.query("p")?.textContent).toBe("Total: 10 €");
});

test("un pedido vacío solo lleva el envío", async () => {
  const view = await render(<ResumenPedido lineas={[]} />);
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Envío: 5 €"]);
  expect(view.query("p")?.textContent).toBe("Total: 5 €");
});
`,
  },
  solution: {
    "/resumen.tsx": `export type Linea = { concepto: string; importe: number };

export function ResumenPedido({ lineas }: { lineas: Linea[] }) {
  const todas = [...lineas, { concepto: "Envío", importe: 5 }];
  const total = todas.reduce((suma, l) => suma + l.importe, 0);
  return (
    <div>
      <ul>
        {todas.map((l, i) => (
          <li key={i}>
            {l.concepto}: {l.importe} €
          </li>
        ))}
      </ul>
      <p>Total: {total} €</p>
    </div>
  );
}
`,
  },
  hints: [
    "Un componente puro puede crear datos nuevos durante el render, pero no cambiar los que le llegaron.",
    "Construye una copia con el envío añadido y calcula el total sobre la copia.",
  ],
};

/** StrictMode: el ciclo extra de setup y cleanup delata un efecto sin limpieza. */
const efectoConLimpieza: ExerciseDef = {
  id: "react-strictmode-efecto-con-limpieza",
  title: "La conexión que nunca se cierra",
  language: "tsx",
  concepts: ["react.strictmode"],
  instructions:
    "`Sala` abre una conexión con `servicio.conectar(sala)` pero nunca la cierra: en desarrollo, StrictMode deja DOS conexiones abiertas a la misma sala. Escribe el efecto para que sincronice la conexión con la sala: debe haber exactamente una conexión activa a la sala actual al montar, al cambiar de sala se cierra la anterior y se abre la nueva, y al desmontar no queda ninguna. No uses un `useRef` para saltarte la segunda ejecución del efecto: arregla la limpieza.",
  starter: {
    "/sala.tsx": `import { useEffect } from "react";

export type Servicio = {
  conectar(sala: string): void;
  desconectar(sala: string): void;
};

export function Sala({ sala, servicio }: { sala: string; servicio: Servicio }) {
  useEffect(() => {
    servicio.conectar(sala);
  }, [sala, servicio]);

  return <p>Sala: {sala}</p>;
}
`,
  },
  tests: {
    "/sala.test.tsx": `import { StrictMode } from "react";
import { render } from "learnreact/dom";
import { Sala } from "./sala";

function crearServicio() {
  const activas: Record<string, number> = {};
  return {
    activas,
    conectar(sala: string) {
      activas[sala] = (activas[sala] ?? 0) + 1;
    },
    desconectar(sala: string) {
      activas[sala] = (activas[sala] ?? 0) - 1;
    },
  };
}
const total = (a: Record<string, number>) => Object.values(a).reduce((s, n) => s + n, 0);

test("bajo StrictMode queda exactamente una conexión a la sala", async () => {
  const servicio = crearServicio();
  await render(
    <StrictMode>
      <Sala sala="general" servicio={servicio} />
    </StrictMode>,
  );
  expect(servicio.activas).toEqual({ general: 1 });
});

test("al cambiar de sala se cierra la anterior y se abre la nueva", async () => {
  const servicio = crearServicio();
  const view = await render(
    <StrictMode>
      <Sala sala="general" servicio={servicio} />
    </StrictMode>,
  );
  await view.rerender(
    <StrictMode>
      <Sala sala="ayuda" servicio={servicio} />
    </StrictMode>,
  );
  expect(servicio.activas).toEqual({ general: 0, ayuda: 1 });
  expect(view.text()).toBe("Sala: ayuda");
});

test("cada limpieza cierra la sala que abrió su efecto, sea la que sea", async () => {
  const servicio = crearServicio();
  const view = await render(
    <StrictMode>
      <Sala sala="ayuda" servicio={servicio} />
    </StrictMode>,
  );
  await view.rerender(
    <StrictMode>
      <Sala sala="general" servicio={servicio} />
    </StrictMode>,
  );
  expect(servicio.activas).toEqual({ ayuda: 0, general: 1 });
});

test("al desmontar no queda ninguna conexión", async () => {
  const servicio = crearServicio();
  const view = await render(
    <StrictMode>
      <Sala sala="general" servicio={servicio} />
    </StrictMode>,
  );
  await view.unmount();
  expect(total(servicio.activas)).toBe(0);
});

test("sin StrictMode también: una conexión y limpieza al desmontar", async () => {
  const servicio = crearServicio();
  const view = await render(<Sala sala="general" servicio={servicio} />);
  expect(servicio.activas).toEqual({ general: 1 });
  await view.unmount();
  expect(total(servicio.activas)).toBe(0);
});

test("no se evita la segunda ejecución con un useRef", () => {
  expect(studentFiles()["/sala.tsx"]).not.toMatch(/useRef/);
});
`,
  },
  solution: {
    "/sala.tsx": `import { useEffect } from "react";

export type Servicio = {
  conectar(sala: string): void;
  desconectar(sala: string): void;
};

export function Sala({ sala, servicio }: { sala: string; servicio: Servicio }) {
  useEffect(() => {
    servicio.conectar(sala);
    return () => servicio.desconectar(sala);
  }, [sala, servicio]);

  return <p>Sala: {sala}</p>;
}
`,
  },
  hints: [
    "Un efecto describe cómo empezar a sincronizar y cómo parar: la función que devuelves es el «parar».",
    "La limpieza debe cerrar la misma sala que abrió este efecto (la del cierre en el que se creó).",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [borrador, listaConKeys, renderImpuro, efectoConLimpieza];
