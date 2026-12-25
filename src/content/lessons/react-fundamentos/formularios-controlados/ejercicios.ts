import type { ExerciseDef } from "@/content/types";

/**
 * Ayudas de los tests que usan formularios. El mini DOM del runner (linkedom) no implementa el
 * evento nativo "input", así que React no dispara onChange con view.type: estas funciones simulan
 * lo que hace el navegador (foco, escribir, tecla) para que React vea el cambio.
 */
const AYUDAS = `import { act } from "learnreact/dom";

function evento(el: any, tipo: string) {
  const Evento = el.ownerDocument.defaultView.Event;
  return el.dispatchEvent(new Evento(tipo, { bubbles: true, cancelable: true }));
}

async function escribir(el: any, valor: string) {
  el.attachEvent ??= () => {};
  el.detachEvent ??= () => {};
  if (el.nodeName === "INPUT" && !el.getAttribute("type")) el.setAttribute("type", "text");
  await act(async () => {
    evento(el, "focusin");
  });
  await act(async () => {
    const poner = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!;
    poner.call(el, valor);
    evento(el, "keyup");
  });
}

async function elegir(select: any, valor: string) {
  await act(async () => {
    for (const o of select.querySelectorAll("option")) if (o.getAttribute("value") === valor) o.selected = true;
    evento(select, "change");
  });
}

async function alternar(casilla: any) {
  await act(async () => {
    casilla.checked = !casilla.checked;
    evento(casilla, "click");
  });
}

async function enviar(form: any) {
  let prevenido = false;
  await act(async () => {
    const Evento = form.ownerDocument.defaultView.Event;
    const ev = new Evento("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(ev);
    prevenido = ev.defaultPrevented;
  });
  return prevenido;
}
`;

const buscador: ExerciseDef = {
  id: "react-form-buscador-controlado",
  title: "Un buscador que se queda mudo",
  language: "tsx",
  concepts: ["react.formularios-controlados"],
  instructions:
    "El buscador de tareas de DevBoard guarda el texto en un estado `consulta`, pero el usuario no puede escribir: el input recibe `value={consulta}` y nada lo actualiza. Haz que sea un input controlado: escribir actualiza `consulta`; la lista muestra las tareas cuyo texto CONTIENE la consulta sin distinguir mayúsculas (el input conserva exactamente lo escrito); debajo se lee «Resultados: n»; y el botón «Limpiar» vacía la consulta (el input vuelve a quedar vacío y la lista completa).",
  starter: {
    "/buscador.tsx": `import { useState } from "react";

export function Buscador({ tareas }: { tareas: string[] }) {
  const [consulta, setConsulta] = useState("");
  const visibles = tareas.filter((t) => t.toLowerCase().includes(consulta.toLowerCase()));

  return (
    <div>
      <input placeholder="Buscar tarea" value={consulta} />
      <button onClick={() => setConsulta("")}>Limpiar</button>
      <p>Resultados: {visibles.length}</p>
      <ul>
        {visibles.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/buscador.test.tsx": `import { render } from "learnreact/dom";
import { Buscador } from "./buscador";
${AYUDAS}
const tareas = ["Revisar PR", "Actualizar docs", "Revertir despliegue"];

test("render inicial: todas las tareas y el input vacío", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  expect(view.queryAll("li")).toHaveLength(3);
  expect(view.text()).toContain("Resultados: 3");
  expect((view.query("input") as any).value).toBe("");
});

test("escribir filtra la lista sin distinguir mayúsculas", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  await escribir(view.query("input"), "REV");
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Revisar PR", "Revertir despliegue"]);
  expect(view.text()).toContain("Resultados: 2");
});

test("el input conserva exactamente lo escrito", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  await escribir(view.query("input"), "Docs");
  expect((view.query("input") as any).value).toBe("Docs");
  expect(view.queryAll("li")).toHaveLength(1);
});

test("sin coincidencias, cero resultados", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  await escribir(view.query("input"), "zzz");
  expect(view.queryAll("li")).toHaveLength(0);
  expect(view.text()).toContain("Resultados: 0");
});

test("Limpiar vacía el estado Y el input", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  await escribir(view.query("input"), "rev");
  await view.click("button");
  expect((view.query("input") as any).value).toBe("");
  expect(view.queryAll("li")).toHaveLength(3);
});

test("se puede seguir escribiendo tras limpiar", async () => {
  const view = await render(<Buscador tareas={tareas} />);
  await escribir(view.query("input"), "rev");
  await view.click("button");
  await escribir(view.query("input"), "act");
  expect(view.queryAll("li").map((li) => li.textContent)).toEqual(["Actualizar docs"]);
});
`,
  },
  solution: {
    "/buscador.tsx": `import { useState } from "react";

export function Buscador({ tareas }: { tareas: string[] }) {
  const [consulta, setConsulta] = useState("");
  const visibles = tareas.filter((t) => t.toLowerCase().includes(consulta.toLowerCase()));

  return (
    <div>
      <input placeholder="Buscar tarea" value={consulta} onChange={(e) => setConsulta(e.target.value)} />
      <button onClick={() => setConsulta("")}>Limpiar</button>
      <p>Resultados: {visibles.length}</p>
      <ul>
        {visibles.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: [
    "Un input con value necesita un onChange que actualice ese valor; si no, React lo deja de solo lectura.",
    "En el handler, el texto está en e.target.value.",
  ],
};

const editor: ExerciseDef = {
  id: "react-form-editor-tarea",
  title: "El editor de tareas del ticket #1203",
  language: "tsx",
  concepts: ["react.formularios-controlados"],
  instructions:
    "Arregla el formulario controlado de DevBoard. EditorTarea({ inicial?, onGuardar }) tiene cinco campos: título (texto), horas (input type=number), prioridad (select con baja, media y alta), urgente (checkbox) y notas (textarea). Valores iniciales: los de `inicial` si vienen, y si no título \"\", horas \"\", prioridad \"media\", urgente false y notas \"\". Todos deben ser controlados por el estado y editables. El botón «Guardar» está desactivado mientras el título, sin espacios en los extremos, esté vacío. Al enviar el formulario: se llama a e.preventDefault() y a onGuardar({ titulo, horas, prioridad, urgente, notas }) con el título sin espacios en los extremos y `horas` como NÚMERO (si el campo está vacío, 0).",
  starter: {
    "/editor.tsx": `import { useState } from "react";

export type Prioridad = "baja" | "media" | "alta";

export interface Borrador {
  titulo: string;
  horas: number;
  prioridad: Prioridad;
  urgente: boolean;
  notas: string;
}

interface Props {
  inicial?: Partial<Borrador>;
  onGuardar: (borrador: Borrador) => void;
}

export function EditorTarea({ inicial = {}, onGuardar }: Props) {
  const [titulo, setTitulo] = useState(inicial.titulo ?? "");
  const [horas, setHoras] = useState(inicial.horas === undefined ? "" : String(inicial.horas));
  const [prioridad, setPrioridad] = useState<string>(inicial.prioridad ?? "media");
  const [urgente, setUrgente] = useState(inicial.urgente ?? false);
  const [notas, setNotas] = useState(inicial.notas ?? "");

  function guardar() {
    onGuardar({ titulo, horas, prioridad, urgente, notas } as any);
  }

  return (
    <form onSubmit={guardar}>
      <input name="titulo" aria-label="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <input name="horas" aria-label="Horas" type="number" value={horas} />
      <select name="prioridad" aria-label="Prioridad" defaultValue={prioridad}>
        <option value="baja">Baja</option>
        <option value="media">Media</option>
        <option value="alta">Alta</option>
      </select>
      <input name="urgente" aria-label="Urgente" type="checkbox" checked={urgente} />
      <textarea name="notas" aria-label="Notas">{notas}</textarea>
      <button type="submit">Guardar</button>
    </form>
  );
}
`,
  },
  tests: {
    "/editor.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { EditorTarea } from "./editor";
${AYUDAS}
const campo = (view: any, nombre: string) => view.query('[name="' + nombre + '"]');

// React avisa por consola de los usos incorrectos (value sin onChange, hijos en textarea, selected en option...).
const avisos: string[] = [];
console.error = (...args: unknown[]) => {
  avisos.push(String(args[0]));
};

test("valores iniciales por defecto", async () => {
  const view = await render(<EditorTarea onGuardar={() => {}} />);
  expect(campo(view, "titulo").value).toBe("");
  expect(campo(view, "horas").value).toBe("");
  expect(campo(view, "prioridad").value).toBe("media");
  expect(campo(view, "urgente").checked).toBe(false);
  expect(campo(view, "notas").value).toBe("");
});

test("los valores iniciales vienen de la prop inicial", () => {
  const html = renderToStaticMarkup(
    <EditorTarea inicial={{ titulo: "Bug", horas: 2, prioridad: "alta", urgente: true, notas: "ver logs" }} onGuardar={() => {}} />,
  );
  expect(html).toContain('value="Bug"');
  expect(html).toContain('value="2"');
  expect(html).toContain('<option value="alta" selected="">');
  expect(html).toContain('type="checkbox" name="urgente" checked=""');
  expect(html).toContain(">ver logs</textarea>");
});

test("Guardar está desactivado mientras el título esté vacío", async () => {
  const view = await render(<EditorTarea onGuardar={() => {}} />);
  expect(view.query("button").hasAttribute("disabled")).toBe(true);
  await escribir(campo(view, "titulo"), "   ");
  expect(view.query("button").hasAttribute("disabled")).toBe(true);
  await escribir(campo(view, "titulo"), "Revisar PR");
  expect(view.query("button").hasAttribute("disabled")).toBe(false);
});

test("todos los campos se pueden editar", async () => {
  const view = await render(<EditorTarea onGuardar={() => {}} />);
  await escribir(campo(view, "horas"), "3.5");
  expect(campo(view, "horas").value).toBe("3.5");
  await elegir(campo(view, "prioridad"), "baja");
  expect(campo(view, "prioridad").value).toBe("baja");
  await alternar(campo(view, "urgente"));
  expect(campo(view, "urgente").checked).toBe(true);
  await escribir(campo(view, "notas"), "ojo con el caché");
  expect(campo(view, "notas").value).toBe("ojo con el caché");
});

test("al enviar: preventDefault y onGuardar con los tipos correctos", async () => {
  const llamadas: unknown[] = [];
  const view = await render(<EditorTarea onGuardar={(b) => llamadas.push(b)} />);
  await escribir(campo(view, "titulo"), "  Revisar PR ");
  await escribir(campo(view, "horas"), "3");
  await elegir(campo(view, "prioridad"), "alta");
  await alternar(campo(view, "urgente"));
  await escribir(campo(view, "notas"), "ojo");
  const prevenido = await enviar(view.query("form"));
  expect(prevenido).toBe(true);
  expect(llamadas).toEqual([{ titulo: "Revisar PR", horas: 3, prioridad: "alta", urgente: true, notas: "ojo" }]);
  expect(typeof (llamadas[0] as any).horas).toBe("number");
});

test("React no ha avisado de ningún uso incorrecto de los campos", () => {
  expect(avisos).toEqual([]);
});

test("horas vacías llegan como 0", async () => {
  const llamadas: any[] = [];
  const view = await render(<EditorTarea onGuardar={(b) => llamadas.push(b)} />);
  await escribir(campo(view, "titulo"), "Algo");
  await enviar(view.query("form"));
  expect(llamadas[0].horas).toBe(0);
  expect(llamadas[0].prioridad).toBe("media");
});
`,
  },
  solution: {
    "/editor.tsx": `import { useState } from "react";
import type { FormEvent } from "react";

export type Prioridad = "baja" | "media" | "alta";

export interface Borrador {
  titulo: string;
  horas: number;
  prioridad: Prioridad;
  urgente: boolean;
  notas: string;
}

interface Props {
  inicial?: Partial<Borrador>;
  onGuardar: (borrador: Borrador) => void;
}

export function EditorTarea({ inicial = {}, onGuardar }: Props) {
  const [titulo, setTitulo] = useState(inicial.titulo ?? "");
  const [horas, setHoras] = useState(inicial.horas === undefined ? "" : String(inicial.horas));
  const [prioridad, setPrioridad] = useState<Prioridad>(inicial.prioridad ?? "media");
  const [urgente, setUrgente] = useState(inicial.urgente ?? false);
  const [notas, setNotas] = useState(inicial.notas ?? "");

  function guardar(e: FormEvent) {
    e.preventDefault();
    onGuardar({ titulo: titulo.trim(), horas: Number(horas), prioridad, urgente, notas });
  }

  return (
    <form onSubmit={guardar}>
      <input name="titulo" aria-label="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <input name="horas" aria-label="Horas" type="number" value={horas} onChange={(e) => setHoras(e.target.value)} />
      <select
        name="prioridad"
        aria-label="Prioridad"
        value={prioridad}
        onChange={(e) => setPrioridad(e.target.value as Prioridad)}
      >
        <option value="baja">Baja</option>
        <option value="media">Media</option>
        <option value="alta">Alta</option>
      </select>
      <input
        name="urgente"
        aria-label="Urgente"
        type="checkbox"
        checked={urgente}
        onChange={(e) => setUrgente(e.target.checked)}
      />
      <textarea name="notas" aria-label="Notas" value={notas} onChange={(e) => setNotas(e.target.value)} />
      <button type="submit" disabled={titulo.trim() === ""}>
        Guardar
      </button>
    </form>
  );
}
`,
  },
  hints: [
    "Cada campo controlado necesita value (o checked) y onChange. El checkbox usa e.target.checked.",
    "En un select, el valor elegido se pasa con value en el <select>, nunca con selected en las <option>. En un textarea, también value, no hijos.",
    "El valor de un input siempre es un string: conviértelo a número al construir el borrador (Number(\"\") es 0).",
    "El handler de onSubmit recibe el evento: e.preventDefault().",
  ],
};

const tiposCampos: ExerciseDef = {
  id: "react-form-actualizar-campo-tipado",
  title: "Un solo handler para todos los campos, con tipos",
  language: "ts",
  concepts: ["react.formularios-controlados"],
  instructions:
    "Los formularios con muchos campos suelen guardar un objeto en el estado y usar una función para actualizar un campo. Escribe en /campos.ts `actualizarCampo` con un tipo genérico, sin `any`: dado un formulario `form` de tipo T, el nombre de uno de sus campos y un valor, devuelve un formulario NUEVO (T) con ese campo cambiado, sin mutar el original. El compilador debe rechazar nombres de campo que no existen en T (TS2345) y valores que no son del tipo de ese campo (TS2345), y el resultado debe seguir teniendo el tipo T (asignarlo a otro tipo da TS2322).",
  starter: {
    "/campos.ts": `// Versión sin tipos y que muta: reescríbela.
export function actualizarCampo(form: any, campo: string, valor: any): any {
  form[campo] = valor;
  return form;
}
`,
  },
  tests: {
    "/campos.test.ts": `import { actualizarCampo } from "./campos";

const cabecera = 'import { actualizarCampo } from "./campos";\\nconst f = { titulo: "a", horas: 2, urgente: false };\\n';

async function codigos(uso: string): Promise<number[]> {
  const ds = await diagnostics({ "/campos.ts": studentFiles()["/campos.ts"], "/uso.ts": cabecera + uso });
  return ds.map((d) => d.code);
}

test("no usa any", () => {
  expect(studentFiles()["/campos.ts"]).not.toMatch(/\\bany\\b/);
});

test("el archivo compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("usos correctos compilan y conservan el tipo", async () => {
  expect(
    await codigos(\`
export const a: { titulo: string; horas: number; urgente: boolean } = actualizarCampo(f, "horas", 3);
export const b = actualizarCampo(f, "titulo", "nuevo");
export const c: typeof f = actualizarCampo(b, "urgente", true);
\`),
  ).toEqual([]);
});

test("un nombre de campo que no existe da TS2345", async () => {
  expect(await codigos('export const x = actualizarCampo(f, "color", "rojo");')).toEqual([2345]);
});

test("un valor del tipo equivocado da TS2345", async () => {
  expect(await codigos('export const x = actualizarCampo(f, "horas", "3");')).toEqual([2345]);
  expect(await codigos('export const x = actualizarCampo(f, "urgente", 1);')).toEqual([2345]);
});

test("el resultado no es un tipo cualquiera: asignarlo a otro tipo da TS2322", async () => {
  expect(await codigos('export const x: string = actualizarCampo(f, "horas", 3);')).toEqual([2322]);
});

test("en ejecución devuelve un objeto nuevo y no muta el original", () => {
  const original = Object.freeze({ titulo: "a", horas: 2, urgente: false });
  const nuevo = actualizarCampo(original, "horas", 5);
  expect(nuevo).toEqual({ titulo: "a", horas: 5, urgente: false });
  expect(nuevo).not.toBe(original);
  expect(original.horas).toBe(2);
});

test("cambia solo el campo indicado y deja los demás", () => {
  const f = { a: 1, b: "x" };
  expect(actualizarCampo(f, "b", "y")).toEqual({ a: 1, b: "y" });
});
`,
  },
  solution: {
    "/campos.ts": `export function actualizarCampo<T extends object, K extends keyof T>(form: T, campo: K, valor: T[K]): T {
  return { ...form, [campo]: valor };
}
`,
  },
  hints: [
    "Necesitas dos parámetros de tipo: uno para el formulario (T) y otro para el nombre del campo, restringido con extends keyof T.",
    "El tipo del valor es T[K]: el tipo de ese campo concreto.",
    "Para copiar y cambiar una propiedad con nombre calculado: { ...form, [campo]: valor }.",
  ],
};

const noControlado: ExerciseDef = {
  id: "react-form-no-controlado-key",
  title: "El título que se queda pegado entre tareas",
  language: "tsx",
  concepts: ["react.formularios-controlados"],
  instructions:
    "PanelTareas muestra los botones de dos tareas y debajo un EditorTitulo con un input NO controlado (defaultValue) que se lee con una ref al pulsar «Guardar». Al elegir otra tarea, el input sigue mostrando el título de la anterior (o lo que el usuario haya escrito). Corrige PanelTareas para que, al cambiar de tarea, el editor muestre el título de la tarea elegida y descarte lo escrito, sin convertir el input en controlado ni añadir efectos. «Guardar» debe llamar a onGuardar(id, textoDelInput) con la tarea elegida.",
  starter: {
    "/panel.tsx": `import { useRef, useState } from "react";

export interface Tarea {
  id: number;
  titulo: string;
}

function EditorTitulo({ tarea, onGuardar }: { tarea: Tarea; onGuardar: (id: number, titulo: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <input ref={ref} aria-label="Título" defaultValue={tarea.titulo} />
      <button onClick={() => onGuardar(tarea.id, ref.current!.value)}>Guardar</button>
    </div>
  );
}

export function PanelTareas({ tareas, onGuardar }: { tareas: Tarea[]; onGuardar: (id: number, titulo: string) => void }) {
  const [elegida, setElegida] = useState(tareas[0].id);
  const tarea = tareas.find((t) => t.id === elegida)!;
  return (
    <div>
      <nav>
        {tareas.map((t) => (
          <button key={t.id} data-tarea={t.id} onClick={() => setElegida(t.id)}>
            Tarea {t.id}
          </button>
        ))}
      </nav>
      <EditorTitulo tarea={tarea} onGuardar={onGuardar} />
    </div>
  );
}
`,
  },
  tests: {
    "/panel.test.tsx": `import { render } from "learnreact/dom";
import { PanelTareas } from "./panel";
${AYUDAS}
const tareas = [
  { id: 1, titulo: "Revisar PR" },
  { id: 2, titulo: "Actualizar docs" },
];

const input = (view: any) => view.query("input");
const elegirTarea = (view: any, id: number) => view.click(view.query('[data-tarea="' + id + '"]'));
const guardar = (view: any) => view.click(view.queryAll("div > button").at(-1));

test("empieza con el título de la primera tarea", async () => {
  const view = await render(<PanelTareas tareas={tareas} onGuardar={() => {}} />);
  expect(input(view).value).toBe("Revisar PR");
});

test("al elegir otra tarea, el input muestra SU título", async () => {
  const view = await render(<PanelTareas tareas={tareas} onGuardar={() => {}} />);
  await elegirTarea(view, 2);
  expect(input(view).value).toBe("Actualizar docs");
});

test("lo escrito en una tarea se descarta al cambiar de tarea", async () => {
  const view = await render(<PanelTareas tareas={tareas} onGuardar={() => {}} />);
  await escribir(input(view), "borrador a medias");
  await elegirTarea(view, 2);
  expect(input(view).value).toBe("Actualizar docs");
  await elegirTarea(view, 1);
  expect(input(view).value).toBe("Revisar PR");
});

test("Guardar entrega el id elegido y el texto del input", async () => {
  const llamadas: unknown[] = [];
  const view = await render(<PanelTareas tareas={tareas} onGuardar={(id, t) => llamadas.push([id, t])} />);
  await elegirTarea(view, 2);
  await escribir(input(view), "Docs v2");
  await guardar(view);
  expect(llamadas).toEqual([[2, "Docs v2"]]);
});

test("lo escrito se queda en el input", async () => {
  const view = await render(<PanelTareas tareas={tareas} onGuardar={() => {}} />);
  await escribir(input(view), "algo");
  expect(input(view).value).toBe("algo");
});
`,
  },
  solution: {
    "/panel.tsx": `import { useRef, useState } from "react";

export interface Tarea {
  id: number;
  titulo: string;
}

function EditorTitulo({ tarea, onGuardar }: { tarea: Tarea; onGuardar: (id: number, titulo: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <input ref={ref} aria-label="Título" defaultValue={tarea.titulo} />
      <button onClick={() => onGuardar(tarea.id, ref.current!.value)}>Guardar</button>
    </div>
  );
}

export function PanelTareas({ tareas, onGuardar }: { tareas: Tarea[]; onGuardar: (id: number, titulo: string) => void }) {
  const [elegida, setElegida] = useState(tareas[0].id);
  const tarea = tareas.find((t) => t.id === elegida)!;
  return (
    <div>
      <nav>
        {tareas.map((t) => (
          <button key={t.id} data-tarea={t.id} onClick={() => setElegida(t.id)}>
            Tarea {t.id}
          </button>
        ))}
      </nav>
      <EditorTitulo key={tarea.id} tarea={tarea} onGuardar={onGuardar} />
    </div>
  );
}
`,
  },
  hints: [
    "React conserva el estado (y el DOM) de un componente mientras siga en la misma posición del árbol y con el mismo tipo.",
    "Si le das al editor una key distinta por tarea, React lo trata como otro componente y lo crea desde cero.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [buscador, editor, tiposCampos, noControlado];
