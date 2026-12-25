import type { ExerciseDef } from "@/content/types";

const accionAlta: ExerciseDef = {
  id: "forms-accion-alta-con-estado",
  title: "La Action que valida en el servidor",
  language: "ts",
  concepts: ["forms.actions-servidor"],
  instructions:
    "Implementa en `alta.ts` la función de una Action para `useActionState`: `accionAlta(estadoPrevio, formData)` devuelve (async) un `EstadoAlta` nuevo `{ ok, errors, values }`. `values` contiene lo que se envió como texto (`\"\"` si falta el campo o no es un texto), para que el formulario pueda volver a mostrarlo. Reglas de validación (simplificación a mano de un esquema de Zod, que no está en el sandbox): `nombre` (se recorta con `trim`): vacío → `\"Escribe el nombre\"`; menos de 2 letras → `\"Mínimo 2 letras\"`. `email` (recortado): debe cumplir `/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/`, si no → `\"Email no válido\"`. `edad`: si está vacía (tras `trim`) → `\"Indica la edad\"` (¡no la conviertas con `Number`, porque `Number(\"\")` es 0!); si no es un entero → `\"Debe ser un número entero\"`; si es menor de 18 → `\"Debes ser mayor de edad\"`. `errors` solo contiene los campos con errores (cada uno con UN mensaje, el primero que falle). Si hay errores, `ok` es `false` y `values` conserva lo enviado. Si no los hay, `ok` es `true`, `errors` es `{}` y `values` vuelve a estar vacío (campos `\"\"`). No modifiques `estadoPrevio` ni leas campos que no sean esos tres.",
  starter: {
    "/alta.ts": `export type Campo = "nombre" | "email" | "edad";
export type EstadoAlta = {
  ok: boolean;
  errors: Partial<Record<Campo, string[]>>;
  values: Record<Campo, string>;
};

export const estadoInicial: EstadoAlta = {
  ok: false,
  errors: {},
  values: { nombre: "", email: "", edad: "" },
};

export async function accionAlta(estadoPrevio: EstadoAlta, formData: FormData): Promise<EstadoAlta> {
  void formData;
  return { ...estadoPrevio, ok: true };
}
`,
  },
  tests: {
    "/alta.test.ts": `import { accionAlta, estadoInicial } from "./alta";

function datos(campos: Record<string, string | File>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.set(k, v);
  return fd;
}
const valido = { nombre: "Ana", email: "ana@correo.es", edad: "30" };

describe("accionAlta", () => {
  test("datos válidos: ok, sin errores y valores vacíos", async () => {
    const r = await accionAlta(estadoInicial, datos(valido));
    expect(r).toEqual({ ok: true, errors: {}, values: { nombre: "", email: "", edad: "" } });
  });

  test("devuelve los valores enviados para volver a pintarlos", async () => {
    const r = await accionAlta(estadoInicial, datos({ nombre: "A", email: "x", edad: "12" }));
    expect(r.ok).toBe(false);
    expect(r.values).toEqual({ nombre: "A", email: "x", edad: "12" });
  });

  test("mensajes de nombre y email", async () => {
    const a = await accionAlta(estadoInicial, datos({ ...valido, nombre: "  " }));
    expect(a.errors).toEqual({ nombre: ["Escribe el nombre"] });
    const b = await accionAlta(estadoInicial, datos({ ...valido, nombre: "A" }));
    expect(b.errors).toEqual({ nombre: ["Mínimo 2 letras"] });
    const c = await accionAlta(estadoInicial, datos({ ...valido, email: "ana@correo" }));
    expect(c.errors).toEqual({ email: ["Email no válido"] });
  });

  test("la edad vacía NO se convierte en 0", async () => {
    const r = await accionAlta(estadoInicial, datos({ ...valido, edad: "" }));
    expect(r.errors).toEqual({ edad: ["Indica la edad"] });
    const e = await accionAlta(estadoInicial, datos({ ...valido, edad: "   " }));
    expect(e.errors).toEqual({ edad: ["Indica la edad"] });
  });

  test("edad: entero y mayor de edad", async () => {
    expect((await accionAlta(estadoInicial, datos({ ...valido, edad: "abc" }))).errors).toEqual({ edad: ["Debe ser un número entero"] });
    expect((await accionAlta(estadoInicial, datos({ ...valido, edad: "17.5" }))).errors).toEqual({ edad: ["Debe ser un número entero"] });
    expect((await accionAlta(estadoInicial, datos({ ...valido, edad: "17" }))).errors).toEqual({ edad: ["Debes ser mayor de edad"] });
    expect((await accionAlta(estadoInicial, datos({ ...valido, edad: "18" }))).ok).toBe(true);
  });

  test("campos ausentes o que no son texto cuentan como vacíos", async () => {
    const r = await accionAlta(estadoInicial, datos({ nombre: new File(["x"], "n.txt"), email: valido.email }));
    expect(r.ok).toBe(false);
    expect(r.values.nombre).toBe("");
    expect(r.values.edad).toBe("");
    expect(Object.keys(r.errors).sort()).toEqual(["edad", "nombre"]);
  });

  test("varios errores a la vez y sin mutar el estado previo", async () => {
    const previo = { ...estadoInicial };
    const copia = JSON.stringify(previo);
    const r = await accionAlta(previo, datos({ nombre: "", email: "", edad: "" }));
    expect(Object.keys(r.errors).sort()).toEqual(["edad", "email", "nombre"]);
    expect(JSON.stringify(previo)).toBe(copia);
    expect(r).not.toBe(previo);
  });
});
`,
  },
  solution: {
    "/alta.ts": `export type Campo = "nombre" | "email" | "edad";
export type EstadoAlta = {
  ok: boolean;
  errors: Partial<Record<Campo, string[]>>;
  values: Record<Campo, string>;
};

export const estadoInicial: EstadoAlta = {
  ok: false,
  errors: {},
  values: { nombre: "", email: "", edad: "" },
};

function texto(formData: FormData, campo: Campo): string {
  const v = formData.get(campo);
  return typeof v === "string" ? v : "";
}

export async function accionAlta(_estadoPrevio: EstadoAlta, formData: FormData): Promise<EstadoAlta> {
  const values: Record<Campo, string> = {
    nombre: texto(formData, "nombre"),
    email: texto(formData, "email"),
    edad: texto(formData, "edad"),
  };
  const errors: EstadoAlta["errors"] = {};

  const nombre = values.nombre.trim();
  if (nombre === "") errors.nombre = ["Escribe el nombre"];
  else if (nombre.length < 2) errors.nombre = ["Mínimo 2 letras"];

  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(values.email.trim())) errors.email = ["Email no válido"];

  const edad = values.edad.trim();
  if (edad === "") errors.edad = ["Indica la edad"];
  else if (!Number.isInteger(Number(edad))) errors.edad = ["Debe ser un número entero"];
  else if (Number(edad) < 18) errors.edad = ["Debes ser mayor de edad"];

  if (Object.keys(errors).length > 0) return { ok: false, errors, values };
  return { ok: true, errors: {}, values: { nombre: "", email: "", edad: "" } };
}
`,
  },
  hints: [
    "`formData.get` devuelve `string | File | null`: comprueba `typeof v === \"string\"` antes de usarlo.",
    "Construye `values` primero (lo enviado) y `errors` después; decide al final con `Object.keys(errors).length`.",
    "Para la edad, comprueba primero que no esté vacía y solo entonces conviértela con `Number`.",
  ],
};

const formularioAlta: ExerciseDef = {
  id: "forms-pintar-el-estado-de-la-action",
  title: "Pintar el estado que devuelve la Action",
  language: "tsx",
  concepts: ["forms.actions-servidor"],
  instructions:
    "Es la mitad de cliente del ticket: el formulario debe volver a mostrar lo que el usuario escribió y los errores que devolvió el servidor. En `formulario.tsx` completa `FormularioAlta({ state, pending, action })`, que recibe el estado de `useActionState` (`{ ok, errors, values }`, ya calculado), `pending` y la Action (simplificación: aquí recibes el estado ya hecho en lugar de llamar tú a `useActionState`). Requisitos: (1) `<form action={action}>` con inputs `name=\"nombre\"` y `name=\"email\"` NO controlados, con `defaultValue` tomado de `state.values` (React resetea los campos no controlados tras la Action, también si devuelve un error: por eso hay que devolver los valores). (2) Por cada campo con errores: el input lleva `aria-invalid=\"true\"` y `aria-describedby=\"<campo>-error\"` y debajo hay un `<p id=\"<campo>-error\">` con el primer mensaje; sin errores, el input no lleva ninguno de los dos atributos y no hay `<p>`. (3) El botón es de tipo submit, está deshabilitado mientras `pending` y muestra «Guardando…» (si no, «Guardar»). (4) Si `state.ok` es `true` aparece `<p role=\"status\">Proveedor guardado</p>`.",
  starter: {
    "/formulario.tsx": `export type EstadoAlta = {
  ok: boolean;
  errors: Partial<Record<"nombre" | "email", string[]>>;
  values: { nombre: string; email: string };
};

export function FormularioAlta({
  state,
  pending,
  action,
}: {
  state: EstadoAlta;
  pending: boolean;
  action: (formData: FormData) => void;
}) {
  return (
    <form action={action}>
      <label>
        Nombre
        <input name="nombre" />
      </label>
      <label>
        Email
        <input name="email" />
      </label>
      <button type="submit">Guardar</button>
    </form>
  );
}
`,
  },
  tests: {
    "/formulario.test.tsx": `import { render } from "learnreact/dom";
import { FormularioAlta, type EstadoAlta } from "./formulario";

const vacio: EstadoAlta = { ok: false, errors: {}, values: { nombre: "", email: "" } };
const accion = () => {};

describe("FormularioAlta", () => {
  test("estado inicial: sin errores ni atributos de error", async () => {
    const view = await render(<FormularioAlta state={vacio} pending={false} action={accion} />);
    expect(view.queryAll("p")).toHaveLength(0);
    expect(view.query("[name=nombre]")!.hasAttribute("aria-invalid")).toBe(false);
    expect(view.query("[name=nombre]")!.hasAttribute("aria-describedby")).toBe(false);
    expect(view.query("button")!.textContent).toBe("Guardar");
    expect(view.query("button")!.hasAttribute("disabled")).toBe(false);
  });

  test("vuelve a mostrar lo que se envió", async () => {
    const state = { ...vacio, values: { nombre: "A", email: "a@b" } };
    const view = await render(<FormularioAlta state={state} pending={false} action={accion} />);
    expect(view.value("[name=nombre]")).toBe("A");
    expect(view.value("[name=email]")).toBe("a@b");
  });

  test("los campos son no controlados: el usuario puede escribir", async () => {
    const view = await render(<FormularioAlta state={vacio} pending={false} action={accion} />);
    await view.type("[name=nombre]", "Luis");
    expect(view.value("[name=nombre]")).toBe("Luis");
  });

  test("un campo con error enlaza el mensaje con aria", async () => {
    const state: EstadoAlta = { ok: false, errors: { email: ["Email no válido", "otro"] }, values: { nombre: "Ana", email: "x" } };
    const view = await render(<FormularioAlta state={state} pending={false} action={accion} />);
    const input = view.query("[name=email]")!;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("email-error");
    expect(view.query("#email-error")!.textContent).toBe("Email no válido");
    expect(view.query("[name=nombre]")!.hasAttribute("aria-invalid")).toBe(false);
    expect(view.queryAll("p")).toHaveLength(1);
  });

  test("mientras envía, el botón está deshabilitado y lo dice", async () => {
    const view = await render(<FormularioAlta state={vacio} pending={true} action={accion} />);
    expect(view.query("button")!.hasAttribute("disabled")).toBe(true);
    expect(view.query("button")!.textContent).toBe("Guardando…");
    expect(view.query("button")!.getAttribute("type")).toBe("submit");
  });

  test("tras guardar muestra el estado", async () => {
    const view = await render(<FormularioAlta state={{ ...vacio, ok: true }} pending={false} action={accion} />);
    expect(view.query("[role=status]")!.textContent).toBe("Proveedor guardado");
  });
});
`,
  },
  solution: {
    "/formulario.tsx": `export type EstadoAlta = {
  ok: boolean;
  errors: Partial<Record<"nombre" | "email", string[]>>;
  values: { nombre: string; email: string };
};

function Campo({ campo, etiqueta, state }: { campo: "nombre" | "email"; etiqueta: string; state: EstadoAlta }) {
  const error = state.errors[campo]?.[0];
  return (
    <label>
      {etiqueta}
      <input
        name={campo}
        defaultValue={state.values[campo]}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? campo + "-error" : undefined}
      />
      {error && <p id={campo + "-error"}>{error}</p>}
    </label>
  );
}

export function FormularioAlta({
  state,
  pending,
  action,
}: {
  state: EstadoAlta;
  pending: boolean;
  action: (formData: FormData) => void;
}) {
  return (
    <form action={action}>
      <Campo campo="nombre" etiqueta="Nombre" state={state} />
      <Campo campo="email" etiqueta="Email" state={state} />
      <button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </button>
      {state.ok && <p role="status">Proveedor guardado</p>}
    </form>
  );
}
`,
  },
  hints: [
    "`defaultValue` (no `value`) deja el input no controlado y aun así lo inicializa con lo devuelto por la Action.",
    "Un atributo con valor `undefined` no se escribe: úsalo para `aria-invalid` y `aria-describedby` cuando no haya error.",
  ],
};

const validarArchivoEj: ExerciseDef = {
  id: "forms-validar-archivo-en-servidor",
  title: "Validar un archivo subido sin fiarte del navegador",
  language: "ts",
  concepts: ["forms.uploads", "forms.actions-servidor"],
  instructions:
    "En el servidor un archivo es solo `name`, `type`, `size` y bytes, y los tres primeros los declara el cliente. Implementa en `archivo.ts` `validarArchivo(file, { maxBytes, tipos })` (async), que devuelve `{ ok: true, tipo }` o `{ ok: false, error }`. Orden de comprobaciones: (1) `file.size === 0` (es lo que llega cuando el usuario no eligió nada: nombre vacío y tamaño 0) → `\"Elige un archivo\"`; (2) `size > maxBytes` → `\"El archivo supera el tamaño máximo\"`; (3) detecta el tipo por los PRIMEROS BYTES (firma), ignorando `file.type`: PDF empieza por `%PDF-` (0x25 0x50 0x44 0x46 0x2D), PNG por `89 50 4E 47 0D 0A 1A 0A` y JPEG por `FF D8 FF`; si la firma no corresponde a ninguno de los `tipos` permitidos (`\"pdf\" | \"png\" | \"jpeg\"`) → `\"Tipo de archivo no permitido\"`; (4) la extensión del nombre debe coincidir con el tipo detectado (`.pdf`; `.png`; `.jpg` o `.jpeg`, sin distinguir mayúsculas), si no → `\"La extensión no coincide con el contenido\"`. Lee solo los bytes necesarios con `file.slice(0, 8).arrayBuffer()`.",
  starter: {
    "/archivo.ts": `export type Tipo = "pdf" | "png" | "jpeg";
export type Resultado = { ok: true; tipo: Tipo } | { ok: false; error: string };

export async function validarArchivo(
  file: File,
  opciones: { maxBytes: number; tipos: readonly Tipo[] },
): Promise<Resultado> {
  // Solo mira el tipo que declara el cliente (no es fiable)
  if (file.type === "application/pdf" && opciones.tipos.includes("pdf")) return { ok: true, tipo: "pdf" };
  return { ok: false, error: "Tipo de archivo no permitido" };
}
`,
  },
  tests: {
    "/archivo.test.ts": `import { validarArchivo } from "./archivo";

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46];
const EXE = [0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00];
const archivo = (bytes: number[], name: string, type = "") => new File([new Uint8Array(bytes)], name, { type });
const opciones = { maxBytes: 1000, tipos: ["pdf", "png"] as const };

describe("validarArchivo", () => {
  test("acepta un PDF y un PNG reales", async () => {
    expect(await validarArchivo(archivo(PDF, "contrato.pdf", "application/pdf"), opciones)).toEqual({ ok: true, tipo: "pdf" });
    expect(await validarArchivo(archivo(PNG, "logo.PNG", "image/png"), opciones)).toEqual({ ok: true, tipo: "png" });
  });

  test("no se fía de file.type: un exe que dice ser PDF se rechaza", async () => {
    const r = await validarArchivo(archivo(EXE, "contrato.pdf", "application/pdf"), opciones);
    expect(r).toEqual({ ok: false, error: "Tipo de archivo no permitido" });
  });

  test("tampoco lo necesita: un PDF real con type vacío se acepta", async () => {
    expect(await validarArchivo(archivo(PDF, "a.pdf", ""), opciones)).toEqual({ ok: true, tipo: "pdf" });
  });

  test("el input sin archivo llega como un File vacío", async () => {
    const r = await validarArchivo(new File([], ""), opciones);
    expect(r).toEqual({ ok: false, error: "Elige un archivo" });
  });

  test("tamaño máximo", async () => {
    const grande = archivo([...PDF, ...new Array(2000).fill(0)], "a.pdf");
    expect(await validarArchivo(grande, opciones)).toEqual({ ok: false, error: "El archivo supera el tamaño máximo" });
  });

  test("solo los tipos permitidos: un JPEG real no está permitido aquí", async () => {
    expect(await validarArchivo(archivo(JPG, "foto.jpg", "image/jpeg"), opciones)).toEqual({ ok: false, error: "Tipo de archivo no permitido" });
    expect(await validarArchivo(archivo(JPG, "foto.jpeg"), { maxBytes: 1000, tipos: ["jpeg"] })).toEqual({ ok: true, tipo: "jpeg" });
    expect(await validarArchivo(archivo(JPG, "foto.JPG"), { maxBytes: 1000, tipos: ["jpeg"] })).toEqual({ ok: true, tipo: "jpeg" });
  });

  test("la extensión debe coincidir con el contenido", async () => {
    expect(await validarArchivo(archivo(PNG, "logo.pdf", "application/pdf"), opciones)).toEqual({
      ok: false,
      error: "La extensión no coincide con el contenido",
    });
  });

  test("un archivo más corto que la firma se rechaza sin romper", async () => {
    expect(await validarArchivo(archivo([0x25, 0x50], "a.pdf"), opciones)).toEqual({ ok: false, error: "Tipo de archivo no permitido" });
  });
});
`,
  },
  solution: {
    "/archivo.ts": `export type Tipo = "pdf" | "png" | "jpeg";
export type Resultado = { ok: true; tipo: Tipo } | { ok: false; error: string };

const firmas: Record<Tipo, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff],
};
const extensiones: Record<Tipo, string[]> = { pdf: [".pdf"], png: [".png"], jpeg: [".jpg", ".jpeg"] };

export async function validarArchivo(
  file: File,
  opciones: { maxBytes: number; tipos: readonly Tipo[] },
): Promise<Resultado> {
  if (file.size === 0) return { ok: false, error: "Elige un archivo" };
  if (file.size > opciones.maxBytes) return { ok: false, error: "El archivo supera el tamaño máximo" };

  const cabecera = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const tipo = opciones.tipos.find((t) => firmas[t].every((byte, i) => cabecera[i] === byte));
  if (!tipo) return { ok: false, error: "Tipo de archivo no permitido" };

  const nombre = file.name.toLowerCase();
  if (!extensiones[tipo].some((ext) => nombre.endsWith(ext))) {
    return { ok: false, error: "La extensión no coincide con el contenido" };
  }
  return { ok: true, tipo };
}
`,
  },
  hints: [
    "`new Uint8Array(await file.slice(0, 8).arrayBuffer())` te da los 8 primeros bytes.",
    "Compara cada byte de la firma con `cabecera[i]`; si el archivo es más corto, `cabecera[i]` es `undefined` y no coincide.",
  ],
};

const envioYProgreso: ExerciseDef = {
  id: "forms-formdata-y-progreso-de-subida",
  title: "FormData con varios archivos y barra de progreso",
  language: "ts",
  concepts: ["forms.uploads"],
  instructions:
    "En `envio.ts` implementa dos piezas. (1) `construirFormData({ titulo, adjuntos })`: devuelve un `FormData` con el campo `titulo` y cada archivo añadido con `append` bajo el MISMO nombre `adjuntos` (así llegan como una lista que se lee con `getAll`). (2) `progresoReducer(estado, evento)`: modela los eventos de subida de `XMLHttpRequest.upload` (simplificación: sin red). El estado es `{ fase, porcentaje }` con `fase` en `\"inactivo\" | \"subiendo\" | \"completado\" | \"error\" | \"cancelado\"` y `porcentaje` un número o `null` (progreso indeterminado). Eventos: `{ type: \"inicio\" }` → `subiendo` con 0 (vale desde cualquier fase: reinicia); `{ type: \"progress\", loaded, total, lengthComputable }` → solo si la fase es `subiendo`: si `lengthComputable` y `total > 0`, `porcentaje = Math.min(100, Math.floor(loaded / total * 100))`; si no, `null`; `{ type: \"load\" }` → `completado` con 100; `{ type: \"error\" }` → `error` conservando el porcentaje; `{ type: \"abort\" }` → `cancelado` conservando el porcentaje. Los eventos `progress`, `load`, `error` y `abort` se ignoran si la fase no es `subiendo`. No mutes el estado anterior (los eventos ignorados pueden devolver el mismo estado u otro igual).",
  starter: {
    "/envio.ts": `export type Fase = "inactivo" | "subiendo" | "completado" | "error" | "cancelado";
export type EstadoProgreso = { fase: Fase; porcentaje: number | null };
export type EventoSubida =
  | { type: "inicio" }
  | { type: "progress"; loaded: number; total: number; lengthComputable: boolean }
  | { type: "load" }
  | { type: "error" }
  | { type: "abort" };

export const progresoInicial: EstadoProgreso = { fase: "inactivo", porcentaje: null };

export function construirFormData({ titulo, adjuntos }: { titulo: string; adjuntos: readonly File[] }): FormData {
  const fd = new FormData();
  fd.set("titulo", titulo);
  // Solo guarda el primer archivo
  if (adjuntos[0]) fd.set("adjuntos", adjuntos[0]);
  return fd;
}

export function progresoReducer(estado: EstadoProgreso, evento: EventoSubida): EstadoProgreso {
  void evento;
  return estado;
}
`,
  },
  tests: {
    "/envio.test.ts": `import { construirFormData, progresoReducer, progresoInicial, type EstadoProgreso, type EventoSubida } from "./envio";

const aplicar = (eventos: EventoSubida[], desde: EstadoProgreso = progresoInicial) => eventos.reduce(progresoReducer, desde);
const progress = (loaded: number, total: number, lengthComputable = true): EventoSubida => ({ type: "progress", loaded, total, lengthComputable });

describe("construirFormData", () => {
  test("repite el nombre para cada archivo y se lee con getAll", () => {
    const a = new File(["uno"], "a.txt");
    const b = new File(["dos"], "b.txt");
    const fd = construirFormData({ titulo: "Docs", adjuntos: [a, b] });
    expect(fd.get("titulo")).toBe("Docs");
    const lista = fd.getAll("adjuntos") as File[];
    expect(lista.map((f) => f.name)).toEqual(["a.txt", "b.txt"]);
    expect(lista.map((f) => f.size)).toEqual([3, 3]);
  });

  test("sin archivos no añade el campo", () => {
    const fd = construirFormData({ titulo: "Nada", adjuntos: [] });
    expect(fd.getAll("adjuntos")).toEqual([]);
    expect(fd.get("adjuntos")).toBeNull();
  });
});

describe("progresoReducer", () => {
  test("inicio pasa a subiendo con 0", () => {
    expect(aplicar([{ type: "inicio" }])).toEqual({ fase: "subiendo", porcentaje: 0 });
  });

  test("calcula el porcentaje con redondeo hacia abajo y tope 100", () => {
    expect(aplicar([{ type: "inicio" }, progress(1, 3)]).porcentaje).toBe(33);
    expect(aplicar([{ type: "inicio" }, progress(2, 3)]).porcentaje).toBe(66);
    expect(aplicar([{ type: "inicio" }, progress(5, 4)]).porcentaje).toBe(100);
  });

  test("sin longitud calculable el progreso es indeterminado", () => {
    expect(aplicar([{ type: "inicio" }, progress(10, 0, false)]).porcentaje).toBeNull();
    expect(aplicar([{ type: "inicio" }, progress(10, 0, true)]).porcentaje).toBeNull();
  });

  test("load completa con 100", () => {
    expect(aplicar([{ type: "inicio" }, progress(1, 4), { type: "load" }])).toEqual({ fase: "completado", porcentaje: 100 });
  });

  test("error y abort conservan el porcentaje alcanzado", () => {
    expect(aplicar([{ type: "inicio" }, progress(1, 2), { type: "error" }])).toEqual({ fase: "error", porcentaje: 50 });
    expect(aplicar([{ type: "inicio" }, progress(1, 4), { type: "abort" }])).toEqual({ fase: "cancelado", porcentaje: 25 });
  });

  test("los eventos fuera de la fase subiendo se ignoran, e inicio reinicia", () => {
    const hecho = aplicar([{ type: "inicio" }, { type: "load" }]);
    expect(aplicar([progress(1, 2), { type: "error" }], hecho)).toEqual(hecho);
    expect(aplicar([progress(1, 2)])).toEqual(progresoInicial);
    expect(aplicar([{ type: "inicio" }], hecho)).toEqual({ fase: "subiendo", porcentaje: 0 });
  });

  test("no muta el estado anterior", () => {
    const antes = Object.freeze({ fase: "subiendo", porcentaje: 10 } as const);
    const despues = progresoReducer(antes, progress(1, 2));
    expect(despues.porcentaje).toBe(50);
    expect(antes.porcentaje).toBe(10);
  });
});
`,
  },
  solution: {
    "/envio.ts": `export type Fase = "inactivo" | "subiendo" | "completado" | "error" | "cancelado";
export type EstadoProgreso = { fase: Fase; porcentaje: number | null };
export type EventoSubida =
  | { type: "inicio" }
  | { type: "progress"; loaded: number; total: number; lengthComputable: boolean }
  | { type: "load" }
  | { type: "error" }
  | { type: "abort" };

export const progresoInicial: EstadoProgreso = { fase: "inactivo", porcentaje: null };

export function construirFormData({ titulo, adjuntos }: { titulo: string; adjuntos: readonly File[] }): FormData {
  const fd = new FormData();
  fd.set("titulo", titulo);
  for (const archivo of adjuntos) fd.append("adjuntos", archivo);
  return fd;
}

export function progresoReducer(estado: EstadoProgreso, evento: EventoSubida): EstadoProgreso {
  if (evento.type === "inicio") return { fase: "subiendo", porcentaje: 0 };
  if (estado.fase !== "subiendo") return estado;
  switch (evento.type) {
    case "progress": {
      const calculable = evento.lengthComputable && evento.total > 0;
      const porcentaje = calculable ? Math.min(100, Math.floor((evento.loaded / evento.total) * 100)) : null;
      return { fase: "subiendo", porcentaje };
    }
    case "load":
      return { fase: "completado", porcentaje: 100 };
    case "error":
      return { fase: "error", porcentaje: estado.porcentaje };
    case "abort":
      return { fase: "cancelado", porcentaje: estado.porcentaje };
  }
}
`,
  },
  hints: [
    "`set` sustituye los valores de un nombre; `append` añade otro con el mismo nombre.",
    "Trata `inicio` antes de comprobar la fase actual: es el único evento que reinicia.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [accionAlta, formularioAlta, validarArchivoEj, envioYProgreso];
