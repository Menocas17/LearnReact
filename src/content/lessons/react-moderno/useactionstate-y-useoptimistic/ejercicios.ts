import type { ExerciseDef } from "@/content/types";

const reductorComentario: ExerciseDef = {
  id: "uas-ej-reductor-comentario",
  title: "El reductor del formulario de comentarios",
  language: "ts",
  concepts: ["react.useactionstate"],
  instructions:
    "El ticket #2418 pide que el formulario de comentarios devuelva los errores como estado en vez de lanzarlos. Escribe el reductor que le pasarías a `useActionState` (aquí como función pura de TypeScript, sin React). `crearReductor(enviar)` devuelve `async (previo, datos) => EstadoComentario`, donde `datos` es un `FormData` con el campo `texto`. Reglas: el texto se recorta con `trim()`. Si queda vacío, devuelve `{ ...previo, error: \"Escribe un comentario\", texto: \"\" }` sin llamar a `enviar`. Si tiene más de 280 caracteres, devuelve `{ ...previo, error: \"Máximo 280 caracteres\", texto }` (conserva el texto recortado) sin llamar a `enviar`. Si es válido, llama a `enviar(texto)` y, si resuelve, devuelve `{ error: null, texto: \"\", enviados: previo.enviados + 1 }`. Si `enviar` rechaza, NO lances: devuelve `{ ...previo, error, texto }`, donde `error` es el `message` si lo rechazado es un `Error` y \"No se pudo enviar\" en otro caso. Nunca muta `previo`.",
  starter: {
    "/comentarios.ts": `export type EstadoComentario = {
  error: string | null;
  texto: string;
  enviados: number;
};

export const estadoInicial: EstadoComentario = { error: null, texto: "", enviados: 0 };

export function crearReductor(enviar: (texto: string) => Promise<void>) {
  return async function reductor(previo: EstadoComentario, datos: FormData): Promise<EstadoComentario> {
    const texto = String(datos.get("texto") ?? "");
    await enviar(texto);
    return { error: null, texto: "", enviados: previo.enviados + 1 };
  };
}
`,
  },
  tests: {
    "/comentarios.test.ts": `import { crearReductor, estadoInicial } from "./comentarios";

function datos(texto: string) {
  const fd = new FormData();
  fd.append("texto", texto);
  return fd;
}

function espia(impl: (t: string) => Promise<void> = async () => {}) {
  const llamadas: string[] = [];
  return { llamadas, enviar: async (t: string) => { llamadas.push(t); await impl(t); } };
}

test("un comentario válido se envía recortado y suma uno", async () => {
  const e = espia();
  const reductor = crearReductor(e.enviar);
  const r = await reductor({ error: "viejo", texto: "x", enviados: 2 }, datos("  hola  "));
  expect(e.llamadas).toEqual(["hola"]);
  expect(r).toEqual({ error: null, texto: "", enviados: 3 });
});

test("vacío o solo espacios: error devuelto y enviar no se llama", async () => {
  const e = espia();
  const reductor = crearReductor(e.enviar);
  const r = await reductor(Object.freeze({ error: null, texto: "", enviados: 1 }), datos("   "));
  expect(r).toEqual({ error: "Escribe un comentario", texto: "", enviados: 1 });
  expect(e.llamadas).toHaveLength(0);
});

test("demasiado largo: conserva el texto recortado y no envía; 280 sí se admite", async () => {
  const e = espia();
  const reductor = crearReductor(e.enviar);
  const largo = "a".repeat(281);
  const r = await reductor(estadoInicial, datos(" " + largo + " "));
  expect(r).toEqual({ error: "Máximo 280 caracteres", texto: largo, enviados: 0 });
  expect(e.llamadas).toHaveLength(0);
  const ok = await reductor(estadoInicial, datos("a".repeat(280)));
  expect(ok.error).toBeNull();
  expect(e.llamadas).toHaveLength(1);
});

test("si el servidor rechaza, devuelve el error como estado y conserva el texto (no lanza)", async () => {
  const e = espia(async () => { throw new Error("Servidor caído"); });
  const reductor = crearReductor(e.enviar);
  const r = await reductor(Object.freeze({ error: null, texto: "", enviados: 4 }), datos("hola"));
  expect(r).toEqual({ error: "Servidor caído", texto: "hola", enviados: 4 });
});

test("un rechazo que no es un Error da un mensaje genérico", async () => {
  const reductor = crearReductor(async () => { throw "boom"; });
  const r = await reductor(estadoInicial, datos("hola"));
  expect(r.error).toBe("No se pudo enviar");
  expect(r.texto).toBe("hola");
});

test("encadenado como la cola de useActionState y sin mutar el estado previo", async () => {
  const reductor = crearReductor(async () => {});
  const previo = Object.freeze({ ...estadoInicial });
  const a = Object.freeze(await reductor(previo, datos("uno")));
  const b = Object.freeze(await reductor(a, datos("")));
  const c = await reductor(b, datos("dos"));
  expect(a.enviados).toBe(1);
  expect(b).toEqual({ error: "Escribe un comentario", texto: "", enviados: 1 });
  expect(c).toEqual({ error: null, texto: "", enviados: 2 });
  expect(previo).toEqual(estadoInicial);
});
`,
  },
  solution: {
    "/comentarios.ts": `export type EstadoComentario = {
  error: string | null;
  texto: string;
  enviados: number;
};

export const estadoInicial: EstadoComentario = { error: null, texto: "", enviados: 0 };

export function crearReductor(enviar: (texto: string) => Promise<void>) {
  return async function reductor(previo: EstadoComentario, datos: FormData): Promise<EstadoComentario> {
    const texto = String(datos.get("texto") ?? "").trim();
    if (texto === "") return { ...previo, error: "Escribe un comentario", texto: "" };
    if (texto.length > 280) return { ...previo, error: "Máximo 280 caracteres", texto };
    try {
      await enviar(texto);
      return { error: null, texto: "", enviados: previo.enviados + 1 };
    } catch (e) {
      return { ...previo, error: e instanceof Error ? e.message : "No se pudo enviar", texto };
    }
  };
}
`,
  },
  hints: [
    "Los errores esperables se devuelven como estado: `return { ...previo, error, texto }`. Si lanzas, React cancelaría la cola y subiría al Error Boundary.",
    "`datos.get(\"texto\")` puede ser `null` o un `File`: conviértelo con `String(... ?? \"\")` antes de `trim()`.",
    "Envuelve solo `await enviar(texto)` en el `try`: así las validaciones no pueden acabar en el `catch`.",
  ],
};

const botonPendiente: ExerciseDef = {
  id: "uas-ej-boton-pendiente",
  title: "Sin doble envío: el estado pendiente de useActionState",
  language: "tsx",
  concepts: ["react.useactionstate"],
  instructions:
    "El formulario del ticket #2418 se puede enviar dos veces porque lleva su propio andamio de estados y el botón nunca se deshabilita. Reescríbelo con `useActionState`. Comportamiento: un `<textarea>` controlado y un botón. Al enviar (`onSubmit` con `preventDefault`), se despacha la Action con `startTransition(() => accion(texto))`. El reductor recibe `(previo, texto)`: si `texto.trim()` está vacío devuelve `{ ...previo, error: \"Escribe un comentario\" }` sin llamar a `enviar`; si no, llama a `enviar(texto.trim())` y devuelve `{ error: null, enviados: previo.enviados + 1 }`, y si `enviar` rechaza devuelve `{ ...previo, error: <mensaje del Error> }`. El botón dice \"Enviar\" y, mientras la Action está pendiente, está `disabled` y dice \"Enviando…\". Se pinta `<p role=\"alert\">{error}</p>` solo si hay error y siempre `<p>Enviados: {enviados}</p>`. Simplificación: el sandbox no puede ejecutar `<form action>` (su DOM no tiene un `FormData` compatible), por eso aquí se usa `onSubmit` y un payload de texto. La solución tiene que usar `useActionState`.",
  starter: {
    "/comentarios.tsx": `import { useState } from "react";

type Props = { enviar: (texto: string) => Promise<void> };

export function FormularioComentario({ enviar }: Props) {
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviados, setEnviados] = useState(0);

  async function alEnviar(e: { preventDefault(): void }) {
    e.preventDefault();
    try {
      await enviar(texto);
      setEnviados((n) => n + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={alEnviar}>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button>Enviar</button>
      {error && <p role="alert">{error}</p>}
      <p>Enviados: {enviados}</p>
    </form>
  );
}
`,
  },
  tests: {
    "/comentarios.test.tsx": `import { act, render } from "learnreact/dom";
import { FormularioComentario } from "./comentarios";

// Una Action pendiente se encadena con las demás de la página: al acabar cada test se cierran todas.
const abiertos: Array<() => void> = [];
afterEach(async () => {
  await act(async () => { abiertos.splice(0).forEach((cerrar) => cerrar()); });
});

function diferido() {
  let ok!: () => void;
  let ko!: (e: unknown) => void;
  const promesa = new Promise<void>((res, rej) => { ok = res; ko = rej; });
  abiertos.push(ok);
  return { promesa, ok, ko };
}

test("usa useActionState", () => {
  expect(studentFiles()["/comentarios.tsx"]).toContain("useActionState");
});

test("estado inicial: botón activo, sin aviso y 0 enviados", async () => {
  const view = await render(<FormularioComentario enviar={async () => {}} />);
  expect(view.query("button")?.textContent).toBe("Enviar");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(false);
  expect(view.query("[role=alert]")).toBeNull();
  expect(view.text()).toContain("Enviados: 0");
});

test("un comentario vacío devuelve el error y no llama a enviar", async () => {
  const llamadas: string[] = [];
  const view = await render(<FormularioComentario enviar={async (t) => { llamadas.push(t); }} />);
  await view.type("textarea", "   ");
  await view.click("button");
  expect(view.query("[role=alert]")?.textContent).toBe("Escribe un comentario");
  expect(llamadas).toHaveLength(0);
});

test("mientras envía, el botón queda deshabilitado y un segundo clic no duplica el envío", async () => {
  const llamadas: string[] = [];
  const d = diferido();
  const view = await render(<FormularioComentario enviar={async (t) => { llamadas.push(t); await d.promesa; }} />);
  await view.type("textarea", "  hola  ");
  await view.click("button");
  expect(view.query("button")?.textContent).toBe("Enviando…");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(true);
  await view.click("button");
  expect(llamadas).toEqual(["hola"]);
  await act(async () => { d.ok(); });
  expect(view.query("button")?.textContent).toBe("Enviar");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(false);
  expect(view.text()).toContain("Enviados: 1");
  expect(view.query("[role=alert]")).toBeNull();
});

test("si el servidor rechaza se muestra su mensaje, no se cuenta y se puede reintentar", async () => {
  const d = diferido();
  let intento = 0;
  const view = await render(
    <FormularioComentario
      enviar={async () => {
        intento++;
        if (intento === 1) { await d.promesa; }
      }}
    />,
  );
  await view.type("textarea", "hola");
  await view.click("button");
  await act(async () => { d.ko(new Error("Servidor caído")); });
  expect(view.query("[role=alert]")?.textContent).toBe("Servidor caído");
  expect(view.text()).toContain("Enviados: 0");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(false);
  await view.click("button");
  expect(view.text()).toContain("Enviados: 1");
  expect(view.query("[role=alert]")).toBeNull();
});
`,
  },
  solution: {
    "/comentarios.tsx": `import { startTransition, useActionState, useState } from "react";

type Props = { enviar: (texto: string) => Promise<void> };
type Estado = { error: string | null; enviados: number };

export function FormularioComentario({ enviar }: Props) {
  const [texto, setTexto] = useState("");
  const [estado, accion, pendiente] = useActionState(
    async (previo: Estado, t: string): Promise<Estado> => {
      if (t.trim() === "") return { ...previo, error: "Escribe un comentario" };
      try {
        await enviar(t.trim());
        return { error: null, enviados: previo.enviados + 1 };
      } catch (e) {
        return { ...previo, error: (e as Error).message };
      }
    },
    { error: null, enviados: 0 },
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(() => accion(texto));
      }}
    >
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar"}</button>
      {estado.error && <p role="alert">{estado.error}</p>}
      <p>Enviados: {estado.enviados}</p>
    </form>
  );
}
`,
  },
  hints: [
    "`const [estado, accion, pendiente] = useActionState(reductor, { error: null, enviados: 0 })`: el tercer valor es el booleano que necesitas para el botón.",
    "`accion` debe llamarse dentro de una Action: `startTransition(() => accion(texto))`.",
    "Dentro del reductor captura el rechazo de `enviar` y devuelve el error como estado: `{ ...previo, error }`.",
  ],
};

const formStatus: ExerciseDef = {
  id: "uas-ej-formstatus",
  title: "El botón que sabe si su formulario está enviando",
  language: "tsx",
  concepts: ["react.useactionstate"],
  instructions:
    "En el formulario de notas, el botón nunca llega a decir «Guardando…». Este código llama a `useFormStatus` en el mismo componente que renderiza el `<form>`, y la documentación avisa de que ahí `pending` no refleja ese formulario. Arréglalo: crea y exporta un componente `BotonGuardar` que llame a `useFormStatus` y pinte el botón (`\"Guardar\"`; `\"Guardando…\"` y `disabled` mientras `pending`), y úsalo dentro del formulario de `FormularioNota`. Fuera de un `<form>`, `BotonGuardar` debe mostrar siempre «Guardar». Simplificación: el formulario se envía con `onSubmit` + `startTransition` (el camino que la doc de `useFormStatus` describe para `pending`), porque el sandbox no puede ejecutar `<form action={función}>`; además, el test instala un `FormData` mínimo, porque React crea uno al enviar un formulario y el DOM del sandbox no trae uno compatible.",
  starter: {
    "/nota.tsx": `import { startTransition } from "react";
import { useFormStatus } from "react-dom";

type Props = { guardar: () => Promise<void> };

export function BotonGuardar() {
  return <button>Guardar</button>;
}

export function FormularioNota({ guardar }: Props) {
  const { pending } = useFormStatus();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          await guardar();
        });
      }}
    >
      <input name="titulo" />
      <button disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
`,
  },
  tests: {
    "/nota.test.tsx": `import { act, render } from "learnreact/dom";
import { BotonGuardar, FormularioNota } from "./nota";

// React crea un FormData al enviar un formulario y el DOM del sandbox no trae uno compatible:
// el test instala uno mínimo (solo hace falta que el constructor acepte el formulario).
class FormDataMinimo {
  constructor(public formulario: unknown) {}
}
const formDataOriginal = (globalThis as any).FormData;
beforeEach(() => { (globalThis as any).FormData = FormDataMinimo; });
afterEach(() => { (globalThis as any).FormData = formDataOriginal; });

// Una Action pendiente se encadena con las demás de la página: al acabar cada test se cierran todas.
const abiertos: Array<() => void> = [];
afterEach(async () => {
  await act(async () => { abiertos.splice(0).forEach((cerrar) => cerrar()); });
});

function diferido() {
  let ok!: () => void;
  const promesa = new Promise<void>((res) => { ok = res; });
  abiertos.push(ok);
  return { promesa, ok };
}

test("BotonGuardar fuera de un formulario nunca está pendiente", async () => {
  const view = await render(<BotonGuardar />);
  expect(view.query("button")?.textContent).toBe("Guardar");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(false);
});

test("el botón del formulario refleja el estado pendiente y se restablece", async () => {
  const d = diferido();
  let llamadas = 0;
  const view = await render(<FormularioNota guardar={async () => { llamadas++; await d.promesa; }} />);
  expect(view.query("button")?.textContent).toBe("Guardar");
  await view.click("button");
  expect(view.query("button")?.textContent).toBe("Guardando…");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(true);
  await act(async () => { d.ok(); });
  expect(view.query("button")?.textContent).toBe("Guardar");
  expect(view.query("button")?.hasAttribute("disabled")).toBe(false);
  expect(llamadas).toBe(1);
});

test("estando pendiente, un segundo clic no vuelve a guardar", async () => {
  const d = diferido();
  let llamadas = 0;
  const view = await render(<FormularioNota guardar={async () => { llamadas++; await d.promesa; }} />);
  await view.click("button");
  await view.click("button");
  expect(llamadas).toBe(1);
  await act(async () => { d.ok(); });
});

test("sigue siendo un formulario con su campo", async () => {
  const view = await render(<FormularioNota guardar={async () => {}} />);
  expect(view.query("form input[name=titulo]")).not.toBeNull();
  expect(view.queryAll("button")).toHaveLength(1);
});
`,
  },
  solution: {
    "/nota.tsx": `import { startTransition } from "react";
import { useFormStatus } from "react-dom";

type Props = { guardar: () => Promise<void> };

export function BotonGuardar() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>;
}

export function FormularioNota({ guardar }: Props) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          await guardar();
        });
      }}
    >
      <input name="titulo" />
      <BotonGuardar />
    </form>
  );
}
`,
  },
  hints: [
    "`useFormStatus` lee el `<form>` que es ANCESTRO del componente que lo llama; en el componente que renderiza el `<form>` no hay ancestro.",
    "Extrae el `<button>` a un componente hijo `BotonGuardar` y renderízalo dentro del `<form>`.",
  ],
};

const meGusta: ExerciseDef = {
  id: "opt-ej-me-gusta",
  title: "Un «Me gusta» que responde al instante",
  language: "tsx",
  concepts: ["react.useoptimistic"],
  instructions:
    "El «Me gusta» del ticket #2418 tarda un segundo en cambiar. Haz que muestre el voto al instante con `useOptimistic`. `MeGusta({ inicial, votar })` pinta `<button>👍 {n}</button>`. Al pulsar, dentro de `startTransition(async () => { ... })`: se suma 1 de forma optimista (con un reductor `(actual, d) => actual + d`), se llama a `votar()` (devuelve el total REAL del servidor, que puede ser distinto de +1 si otros han votado) y, al resolver, se guarda ese total con `startTransition(() => setTotal(nuevo))`. Si `votar` rechaza, el contador vuelve solo al valor real y se pinta `<p role=\"alert\">No se pudo guardar el voto</p>`; el aviso desaparece cuando un nuevo intento sale bien (limpiarlo con `setError(null)` dentro de la Action). No se llama a `votar` durante el render. No hay que escribir código de reversión: la capa optimista desaparece sola.",
  starter: {
    "/me-gusta.tsx": `import { startTransition, useState } from "react";

type Props = { inicial: number; votar: () => Promise<number> };

export function MeGusta({ inicial, votar }: Props) {
  const [total, setTotal] = useState(inicial);
  const [error, setError] = useState<string | null>(null);

  function pulsar() {
    startTransition(async () => {
      setError(null);
      try {
        const nuevo = await votar();
        startTransition(() => setTotal(nuevo));
      } catch {
        setError("No se pudo guardar el voto");
      }
    });
  }

  return (
    <div>
      <button onClick={pulsar}>👍 {total}</button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
`,
  },
  tests: {
    "/me-gusta.test.tsx": `import { act, render } from "learnreact/dom";
import { MeGusta } from "./me-gusta";

// Una Action pendiente se encadena con las demás de la página: al acabar cada test se cierran todas.
const abiertos: Array<() => void> = [];
afterEach(async () => {
  await act(async () => { abiertos.splice(0).forEach((cerrar) => cerrar()); });
});

function servidor() {
  const pendientes: { ok: (n: number) => void; ko: () => void }[] = [];
  return {
    pendientes,
    votar: () => new Promise<number>((res, rej) => { abiertos.push(() => res(0)); pendientes.push({ ok: res, ko: () => rej(new Error("x")) }); }),
  };
}
const texto = (view: { query(s: string): Element | null }) => view.query("button")?.textContent;

test("usa useOptimistic", () => {
  expect(studentFiles()["/me-gusta.tsx"]).toContain("useOptimistic");
});

test("al renderizar no se llama al servidor y se ve el total inicial", async () => {
  const s = servidor();
  const view = await render(<MeGusta inicial={10} votar={s.votar} />);
  expect(texto(view)).toBe("👍 10");
  expect(s.pendientes).toHaveLength(0);
});

test("al pulsar se ve el voto al instante, antes de que el servidor responda", async () => {
  const s = servidor();
  const view = await render(<MeGusta inicial={10} votar={s.votar} />);
  await view.click("button");
  expect(s.pendientes).toHaveLength(1);
  expect(texto(view)).toBe("👍 11");
});

test("al responder, manda el total real del servidor (otros han votado)", async () => {
  const s = servidor();
  const view = await render(<MeGusta inicial={10} votar={s.votar} />);
  await view.click("button");
  await act(async () => { s.pendientes[0].ok(13); });
  expect(texto(view)).toBe("👍 13");
  expect(view.query("[role=alert]")).toBeNull();
});

test("si el servidor rechaza, vuelve solo al valor real y avisa", async () => {
  const s = servidor();
  const view = await render(<MeGusta inicial={10} votar={s.votar} />);
  await view.click("button");
  expect(texto(view)).toBe("👍 11");
  await act(async () => { s.pendientes[0].ko(); });
  expect(texto(view)).toBe("👍 10");
  expect(view.query("[role=alert]")?.textContent).toBe("No se pudo guardar el voto");
});

test("tras un fallo se puede reintentar y el aviso desaparece cuando el reintento sale bien", async () => {
  const s = servidor();
  const view = await render(<MeGusta inicial={10} votar={s.votar} />);
  await view.click("button");
  await act(async () => { s.pendientes[0].ko(); });
  await view.click("button");
  expect(texto(view)).toBe("👍 11");
  await act(async () => { s.pendientes[1].ok(11); });
  expect(texto(view)).toBe("👍 11");
  expect(view.query("[role=alert]")).toBeNull();
});
`,
  },
  solution: {
    "/me-gusta.tsx": `import { startTransition, useOptimistic, useState } from "react";

type Props = { inicial: number; votar: () => Promise<number> };

export function MeGusta({ inicial, votar }: Props) {
  const [total, setTotal] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [mostrado, sumar] = useOptimistic(total, (actual: number, d: number) => actual + d);

  function pulsar() {
    startTransition(async () => {
      setError(null);
      sumar(1);
      try {
        const nuevo = await votar();
        startTransition(() => setTotal(nuevo));
      } catch {
        setError("No se pudo guardar el voto");
      }
    });
  }

  return (
    <div>
      <button onClick={pulsar}>👍 {mostrado}</button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
`,
  },
  hints: [
    "`const [mostrado, sumar] = useOptimistic(total, (actual, d) => actual + d)` y pinta `mostrado`, no `total`.",
    "Llama a `sumar(1)` dentro del `startTransition(async () => ...)`, antes del `await`.",
    "No hay que revertir nada en el `catch`: al terminar la Action, React vuelve a mostrar `total`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [reductorComentario, botonPendiente, formStatus, meGusta];
