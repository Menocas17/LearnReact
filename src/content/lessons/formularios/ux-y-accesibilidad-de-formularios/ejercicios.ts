import type { ExerciseDef } from "@/content/types";

const resumen: ExerciseDef = {
  id: "uxform-resumen-de-errores",
  title: "Primer error y resumen de errores",
  concepts: ["forms.a11y-ux"],
  instructions:
    "Modelas la lógica que decide adónde va el foco y qué muestra el resumen de errores; el foco real del navegador no se simula. Implementa dos funciones. primerCampoConError(errores, orden) recibe un objeto { campo: mensaje } y la lista orden con los nombres de los campos en el orden del DOM, y devuelve el primer campo de orden cuyo mensaje sea un texto no vacío; si no hay ninguno, devuelve null (el orden de las claves del objeto no importa: manda el orden del documento). construirResumen(errores, orden) devuelve null si no hay errores; si los hay, devuelve { titulo, enlaces }: titulo es \"Hay 1 problema\" o \"Hay N problemas\" (N mayor que 1), y enlaces es un array, en el orden del DOM, de { href: \"#\" + campo, texto: mensaje } solo para los campos con error. Los campos de errores que no están en orden se ignoran. Es una simplificación: no hay DOM ni foco real.",
  starter: {
    "/resumen.js": `export function primerCampoConError(errores, orden) {
  return Object.keys(errores)[0] ?? null;
}

export function construirResumen(errores, orden) {
  return null;
}
`,
  },
  tests: {
    "/resumen.test.js": `import { primerCampoConError, construirResumen } from "./resumen";

const orden = ["nombre", "correo", "clave"];

describe("primerCampoConError", () => {
  test("manda el orden del documento, no el de las claves", () => {
    expect(primerCampoConError({ clave: "Muy corta", nombre: "Falta el nombre" }, orden)).toBe("nombre");
  });
  test("ignora mensajes vacíos o ausentes", () => {
    expect(primerCampoConError({ nombre: "", correo: undefined, clave: "Muy corta" }, orden)).toBe("clave");
  });
  test("sin errores devuelve null", () => {
    expect(primerCampoConError({}, orden)).toBeNull();
    expect(primerCampoConError({ nombre: "" }, orden)).toBeNull();
  });
  test("ignora campos que no están en el formulario", () => {
    expect(primerCampoConError({ otro: "x" }, orden)).toBeNull();
  });
});

describe("construirResumen", () => {
  test("sin errores no hay resumen", () => {
    expect(construirResumen({}, orden)).toBeNull();
    expect(construirResumen({ correo: "" }, orden)).toBeNull();
  });
  test("un solo error usa el singular", () => {
    expect(construirResumen({ correo: "Falta la arroba" }, orden)).toEqual({
      titulo: "Hay 1 problema",
      enlaces: [{ href: "#correo", texto: "Falta la arroba" }],
    });
  });
  test("varios errores, en orden del DOM", () => {
    const r = construirResumen({ clave: "Muy corta", nombre: "Falta el nombre" }, orden);
    expect(r.titulo).toBe("Hay 2 problemas");
    expect(r.enlaces).toEqual([
      { href: "#nombre", texto: "Falta el nombre" },
      { href: "#clave", texto: "Muy corta" },
    ]);
  });
  test("los campos desconocidos no cuentan", () => {
    const r = construirResumen({ otro: "x", correo: "Mal" }, orden);
    expect(r.titulo).toBe("Hay 1 problema");
    expect(r.enlaces).toHaveLength(1);
  });
});
`,
  },
  solution: {
    "/resumen.js": `const hayError = (errores, campo) => typeof errores[campo] === "string" && errores[campo] !== "";

export function primerCampoConError(errores, orden) {
  return orden.find((campo) => hayError(errores, campo)) ?? null;
}

export function construirResumen(errores, orden) {
  const campos = orden.filter((campo) => hayError(errores, campo));
  if (campos.length === 0) return null;
  return {
    titulo: campos.length === 1 ? "Hay 1 problema" : "Hay " + campos.length + " problemas",
    enlaces: campos.map((campo) => ({ href: "#" + campo, texto: errores[campo] })),
  };
}
`,
  },
  hints: [
    "Recorre orden (no Object.keys) y quédate con los campos cuyo mensaje sea un string no vacío.",
    "construirResumen puede reutilizar el mismo filtro y mapear a { href, texto }.",
  ],
};

const campo: ExerciseDef = {
  id: "uxform-campo-accesible",
  title: "CampoTexto con error enlazado",
  language: "tsx",
  concepts: ["forms.a11y-ux"],
  instructions:
    "Escribe el componente CampoTexto({ id, etiqueta, ayuda?, error? }) que renderiza una <label htmlFor={id}>, un <input id={id} name={id}> y, si existen, un <p id={id + \"-ayuda\"}> con la ayuda y un <p id={id + \"-error\"}> con el error. Reglas: aria-invalid=\"true\" solo cuando hay error (sin error, el atributo no debe aparecer); aria-describedby lista los ids que existan, en este orden: primero la ayuda y después el error, separados por un espacio (y no aparece si no hay ninguno). El campo debe conservar lo que escribe la persona aunque cambie el error (lo más simple es dejarlo no controlado). Es un ejercicio de ejecución con React: el runner no comprueba tipos de .tsx ni simula foco.",
  starter: {
    "/campo-texto.tsx": `type Props = { id: string; etiqueta: string; ayuda?: string; error?: string };

export function CampoTexto({ id, etiqueta, ayuda, error }: Props) {
  return (
    <div>
      <label htmlFor={id}>{etiqueta}</label>
      <input id={id} name={id} />
      {ayuda && <p>{ayuda}</p>}
      {error && <p>{error}</p>}
    </div>
  );
}
`,
  },
  tests: {
    "/campo-texto.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { CampoTexto } from "./campo-texto";

test("sin error: ni aria-invalid ni aria-describedby", () => {
  const html = renderToStaticMarkup(<CampoTexto id="correo" etiqueta="Correo" />);
  expect(html).not.toContain("aria-invalid");
  expect(html).not.toContain("aria-describedby");
  expect(html).toContain('<label for="correo">Correo</label>');
});

test("con error: invalid y describedby apuntan a un elemento existente", async () => {
  const view = await render(<CampoTexto id="correo" etiqueta="Correo" error="Falta la arroba." />);
  const input = view.query("input");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")).toBe("correo-error");
  const msg = view.query("#correo-error");
  expect(msg.textContent).toBe("Falta la arroba.");
  expect(msg.tagName).toBe("P");
});

test("ayuda y error: primero la ayuda, después el error", async () => {
  const view = await render(<CampoTexto id="clave" etiqueta="Contraseña" ayuda="Mínimo 8 caracteres." error="Tiene 3." />);
  const input = view.query("input");
  expect(input.getAttribute("aria-describedby")).toBe("clave-ayuda clave-error");
  expect(view.query("#clave-ayuda").textContent).toBe("Mínimo 8 caracteres.");
  expect(view.query("#clave-error").textContent).toBe("Tiene 3.");
});

test("solo ayuda: describedby sin invalid", async () => {
  const view = await render(<CampoTexto id="clave" etiqueta="Contraseña" ayuda="Mínimo 8 caracteres." />);
  const input = view.query("input");
  expect(input.getAttribute("aria-describedby")).toBe("clave-ayuda");
  expect(input.getAttribute("aria-invalid")).toBeNull();
});

test("el campo sigue siendo no controlado: conserva lo que se escribe", async () => {
  const view = await render(<CampoTexto id="correo" etiqueta="Correo" error="Mal." />);
  await view.type("input", "ana.com");
  expect(view.value("input")).toBe("ana.com");
  await view.rerender(<CampoTexto id="correo" etiqueta="Correo" error="Sigue mal." />);
  expect(view.value("input")).toBe("ana.com");
});
`,
  },
  solution: {
    "/campo-texto.tsx": `type Props = { id: string; etiqueta: string; ayuda?: string; error?: string };

export function CampoTexto({ id, etiqueta, ayuda, error }: Props) {
  const ids = [ayuda ? id + "-ayuda" : null, error ? id + "-error" : null].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids || undefined}
      />
      {ayuda && <p id={id + "-ayuda"}>{ayuda}</p>}
      {error && <p id={id + "-error"}>{error}</p>}
    </div>
  );
}
`,
  },
  hints: [
    "aria-invalid={undefined} no se escribe en el HTML; aria-invalid={false} sí escribiría aria-invalid=\"false\".",
    "Construye la lista de ids con un array, filter(Boolean) y join(\" \"); si queda vacía, pasa undefined.",
  ],
};

const envio: ExerciseDef = {
  id: "uxform-guarda-de-envio",
  title: "Un envío a la vez",
  concepts: ["forms.a11y-ux"],
  instructions:
    "Modelas el estado de envío de un formulario sin React. Implementa crearEnvio(api), donde api(datos) devuelve una promesa. El objeto devuelto tiene enviar(datos), estado() y mensaje(). El estado inicial es \"inactivo\" con mensaje \"\". enviar(datos): si el estado es \"enviando\" o \"ok\", no llama a api y devuelve false (la guarda debe funcionar aunque se llame dos veces en la misma tarea, antes de que se resuelva ninguna promesa); si no, pone estado \"enviando\" con mensaje \"Creando cuenta…\", llama a api(datos) una sola vez, en ese mismo momento (de forma síncrona), y devuelve una promesa que se resuelve a true cuando termina. Si api se resuelve: estado \"ok\", mensaje \"Cuenta creada.\". Si api rechaza: estado \"error\", mensaje \"No pudimos crear la cuenta. Inténtalo de nuevo.\", y se puede volver a enviar (la promesa devuelta se resuelve a true igualmente, el error no se propaga). Es una simplificación del estado de un formulario: no hay DOM ni React.",
  starter: {
    "/envio.js": `export function crearEnvio(api) {
  let estado = "inactivo";
  let mensaje = "";
  return {
    async enviar(datos) {
      await api(datos);
      estado = "ok";
      mensaje = "Cuenta creada.";
      return true;
    },
    estado: () => estado,
    mensaje: () => mensaje,
  };
}
`,
  },
  tests: {
    "/envio.test.js": `import { crearEnvio } from "./envio";

function apiControlada() {
  const llamadas = [];
  const api = (datos) =>
    new Promise((resolve, reject) => {
      llamadas.push({ datos, resolve, reject });
    });
  return { api, llamadas };
}

test("estado inicial", () => {
  const { api } = apiControlada();
  const e = crearEnvio(api);
  expect(e.estado()).toBe("inactivo");
  expect(e.mensaje()).toBe("");
});

test("mientras envía, el estado es enviando y el mensaje avisa", () => {
  const { api, llamadas } = apiControlada();
  const e = crearEnvio(api);
  e.enviar({ correo: "a@b.es" });
  expect(e.estado()).toBe("enviando");
  expect(e.mensaje()).toBe("Creando cuenta…");
  expect(llamadas).toHaveLength(1);
  expect(llamadas[0].datos).toEqual({ correo: "a@b.es" });
});

test("dos envíos en la misma tarea llaman una sola vez a la API", async () => {
  const { api, llamadas } = apiControlada();
  const e = crearEnvio(api);
  const primero = e.enviar({});
  const segundo = await e.enviar({});
  expect(segundo).toBe(false);
  expect(llamadas).toHaveLength(1);
  llamadas[0].resolve();
  expect(await primero).toBe(true);
});

test("éxito: estado ok y no se reenvía", async () => {
  const { api, llamadas } = apiControlada();
  const e = crearEnvio(api);
  const p = e.enviar({});
  llamadas[0].resolve();
  await p;
  expect(e.estado()).toBe("ok");
  expect(e.mensaje()).toBe("Cuenta creada.");
  expect(await e.enviar({})).toBe(false);
  expect(llamadas).toHaveLength(1);
});

test("fallo: estado error y se puede reintentar", async () => {
  const { api, llamadas } = apiControlada();
  const e = crearEnvio(api);
  const p = e.enviar({});
  llamadas[0].reject(new Error("503"));
  expect(await p).toBe(true);
  expect(e.estado()).toBe("error");
  expect(e.mensaje()).toBe("No pudimos crear la cuenta. Inténtalo de nuevo.");
  const q = e.enviar({});
  expect(e.estado()).toBe("enviando");
  expect(llamadas).toHaveLength(2);
  llamadas[1].resolve();
  await q;
  expect(e.estado()).toBe("ok");
});
`,
  },
  solution: {
    "/envio.js": `export function crearEnvio(api) {
  let estado = "inactivo";
  let mensaje = "";
  return {
    async enviar(datos) {
      if (estado === "enviando" || estado === "ok") return false;
      estado = "enviando";
      mensaje = "Creando cuenta…";
      try {
        await api(datos);
        estado = "ok";
        mensaje = "Cuenta creada.";
      } catch {
        estado = "error";
        mensaje = "No pudimos crear la cuenta. Inténtalo de nuevo.";
      }
      return true;
    },
    estado: () => estado,
    mensaje: () => mensaje,
  };
}
`,
  },
  hints: [
    "Cambia estado a \"enviando\" de forma síncrona, antes del primer await.",
    "Envuelve await api(datos) en try/catch para no propagar el error.",
  ],
};

const tipos: ExerciseDef = {
  id: "uxform-estado-de-envio-tipos",
  title: "El estado del formulario, sin estados imposibles",
  language: "ts",
  concepts: ["forms.a11y-ux"],
  instructions:
    "El tipo Estado del formulario permite hoy combinaciones imposibles (un estado \"error\" sin errores, un \"enviando\" con id). Reescríbelo como una unión discriminada por la propiedad tipo con cuatro miembros: { tipo: \"inactivo\" }, { tipo: \"enviando\" }, { tipo: \"error\"; errores: Record<string, string> } y { tipo: \"ok\"; id: string }. Después completa mensajeDe(e: Estado): string: \"\" para inactivo, \"Creando cuenta…\" para enviando, \"Hay N problemas\" con N igual al número de claves de errores para error, y \"Cuenta \" + id + \" creada\" para ok. No uses any. Los tests comprueban con el compilador real de TypeScript que {tipo: \"error\"} sin errores es el error TS2322, que {tipo: \"enviando\", id: \"1\"} es el error TS2353 y que leer e.errores sin comprobar tipo es el error TS2339.",
  starter: {
    "/estado.ts": `export type Estado = {
  tipo: "inactivo" | "enviando" | "error" | "ok";
  errores?: Record<string, string>;
  id?: string;
};

export function mensajeDe(e: Estado): string {
  if (e.tipo === "error") return "Hay " + Object.keys(e.errores ?? {}).length + " problemas";
  if (e.tipo === "ok") return "Cuenta " + e.id + " creada";
  if (e.tipo === "enviando") return "Creando cuenta…";
  return "";
}
`,
  },
  tests: {
    "/estado.test.ts": `import { mensajeDe } from "./estado";

const cabecera = 'import type { Estado } from "./estado";\\n';
const con = (extra: string) => ({ ...studentFiles(), "/uso.ts": cabecera + extra });

test("el código del alumno compila en modo estricto", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("no se usa any", () => {
  expect(studentFiles()["/estado.ts"]).not.toMatch(/\\bany\\b/);
});

test("los estados válidos compilan", async () => {
  await expectNoTypeErrors(
    con(\`export const a: Estado[] = [
  { tipo: "inactivo" },
  { tipo: "enviando" },
  { tipo: "error", errores: { correo: "Falta" } },
  { tipo: "ok", id: "u1" },
];\`),
  );
});

test("un error sin errores es TS2322", async () => {
  await expectTypeError(con('export const e: Estado = { tipo: "error" };'), 2322);
});

test("un ok sin id es TS2322", async () => {
  await expectTypeError(con('export const e: Estado = { tipo: "ok" };'), 2322);
});

test("enviando no admite id: TS2353", async () => {
  await expectTypeError(con('export const e: Estado = { tipo: "enviando", id: "1" };'), 2353);
});

test("leer errores sin discriminar es TS2339", async () => {
  await expectTypeError(con("export const f = (e: Estado) => e.errores;"), 2339);
});

test("mensajeDe", () => {
  expect(mensajeDe({ tipo: "inactivo" })).toBe("");
  expect(mensajeDe({ tipo: "enviando" })).toBe("Creando cuenta…");
  expect(mensajeDe({ tipo: "error", errores: { a: "x", b: "y" } })).toBe("Hay 2 problemas");
  expect(mensajeDe({ tipo: "ok", id: "u1" })).toBe("Cuenta u1 creada");
});
`,
  },
  solution: {
    "/estado.ts": `export type Estado =
  | { tipo: "inactivo" }
  | { tipo: "enviando" }
  | { tipo: "error"; errores: Record<string, string> }
  | { tipo: "ok"; id: string };

export function mensajeDe(e: Estado): string {
  switch (e.tipo) {
    case "inactivo":
      return "";
    case "enviando":
      return "Creando cuenta…";
    case "error":
      return "Hay " + Object.keys(e.errores).length + " problemas";
    case "ok":
      return "Cuenta " + e.id + " creada";
    default: {
      const nunca: never = e;
      return nunca;
    }
  }
}
`,
  },
  hints: [
    "Cada miembro de la unión lleva solo las propiedades que le corresponden.",
    "Dentro de case \"error\" el compilador ya sabe que e.errores existe y no es opcional.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [resumen, campo, envio, tipos];
