import type { ExerciseDef } from "@/content/types";

const parserSse: ExerciseDef = {
  id: "ai-stream-parser-sse",
  title: "Un parser de eventos SSE que aguanta paquetes cortados",
  concepts: ["ai.streaming-ui"],
  instructions:
    "La red entrega el cuerpo de una respuesta SSE en trozos de tamaño arbitrario: un evento puede llegar partido por la mitad. Implementa en /sse.js `crearParserSse()`, que devuelve `{ push(trozo), flush() }`. `push(trozo)` recibe un string (ya decodificado) y devuelve el array de eventos COMPLETOS que se han cerrado con ese trozo, cada uno `{ event, data }`. Reglas (resumen de la especificación HTML de server-sent events): las líneas terminan en `\\n` o `\\r\\n` (no hace falta soportar `\\r` suelto); una línea vacía cierra el evento; una línea que empieza por `:` es un comentario y se ignora; una línea `campo: valor` (se quita UN espacio inicial del valor; si no hay `:`, toda la línea es el campo y el valor es la cadena vacía); `event` fija el nombre (por defecto `\"message\"`); cada línea `data` añade su valor a los datos, y varias se unen con `\\n`; cualquier otro campo se ignora. Un evento sin ninguna línea `data` NO se emite (se descarta al cerrarse). `flush()` se llama al terminar la conexión y devuelve `[]`: lo que quede sin cerrar con una línea vacía se descarta, como hace la especificación. Simplificación: no soporta `id`, `retry` ni el BOM, y no hace nada de red.",
  starter: {
    "/sse.js": `export function crearParserSse() {
  return {
    push(trozo) {
      // Ingenuo: asume que cada trozo trae eventos completos
      return trozo
        .split("\\n\\n")
        .filter(Boolean)
        .map((bloque) => ({ event: "message", data: bloque.replace(/^data: /, "") }));
    },
    flush() {
      return [];
    },
  };
}
`,
  },
  tests: {
    "/sse.test.js": `import { crearParserSse } from "./sse";

function todo(trozos) {
  const p = crearParserSse();
  const eventos = trozos.flatMap((t) => p.push(t));
  return [...eventos, ...p.flush()];
}

describe("crearParserSse", () => {
  test("un evento completo en un trozo", () => {
    expect(todo(['event: texto\\ndata: "Hola"\\n\\n'])).toEqual([{ event: "texto", data: '"Hola"' }]);
  });

  test("sin campo event, el nombre es message", () => {
    expect(todo(["data: hola\\n\\n"])).toEqual([{ event: "message", data: "hola" }]);
  });

  test("varios eventos en un solo trozo", () => {
    expect(todo(["data: a\\n\\ndata: b\\n\\n"])).toEqual([
      { event: "message", data: "a" },
      { event: "message", data: "b" },
    ]);
  });

  test("un evento cortado en mitad de un dato", () => {
    const p = crearParserSse();
    expect(p.push('event: texto\\ndata: {"t":"Ho')).toEqual([]);
    expect(p.push('la"}\\n')).toEqual([]);
    expect(p.push("\\n")).toEqual([{ event: "texto", data: '{"t":"Hola"}' }]);
  });

  test("cortado justo entre los dos saltos de línea y carácter a carácter", () => {
    const texto = "event: a\\ndata: uno\\n\\nevent: b\\ndata: dos\\n\\n";
    const trozos = texto.split("");
    expect(todo(trozos)).toEqual([
      { event: "a", data: "uno" },
      { event: "b", data: "dos" },
    ]);
  });

  test("termina en CRLF", () => {
    expect(todo(["event: x\\r\\ndata: y\\r\\n\\r\\n"])).toEqual([{ event: "x", data: "y" }]);
  });

  test("CRLF partido entre dos trozos", () => {
    expect(todo(["data: y\\r", "\\n\\r", "\\n"])).toEqual([{ event: "message", data: "y" }]);
  });

  test("varias líneas data se unen con salto de línea", () => {
    expect(todo(["data: línea 1\\ndata: línea 2\\n\\n"])).toEqual([{ event: "message", data: "línea 1\\nlínea 2" }]);
  });

  test("los comentarios y los campos desconocidos se ignoran", () => {
    expect(todo([": keep-alive\\n\\nid: 7\\nretry: 100\\nfoo: bar\\ndata: ok\\n\\n"])).toEqual([{ event: "message", data: "ok" }]);
  });

  test("solo se quita un espacio inicial del valor", () => {
    expect(todo(["data:  dos espacios\\n\\n", "data:sin espacio\\n\\n"])).toEqual([
      { event: "message", data: " dos espacios" },
      { event: "message", data: "sin espacio" },
    ]);
  });

  test("un evento sin data no se emite, y el nombre no se arrastra al siguiente", () => {
    expect(todo(["event: ping\\n\\ndata: x\\n\\n"])).toEqual([{ event: "message", data: "x" }]);
  });

  test("una línea sin dos puntos es un campo con valor vacío", () => {
    expect(todo(["data\\n\\n"])).toEqual([{ event: "message", data: "" }]);
  });

  test("lo que quede sin cerrar al terminar la conexión se descarta", () => {
    const p = crearParserSse();
    expect(p.push("event: texto\\ndata: incompleto")).toEqual([]);
    expect(p.flush()).toEqual([]);
  });
});
`,
  },
  solution: {
    "/sse.js": `export function crearParserSse() {
  let resto = "";
  let evento = "";
  let datos = null;

  function procesarLinea(linea, salida) {
    if (linea === "") {
      if (datos !== null) salida.push({ event: evento || "message", data: datos });
      evento = "";
      datos = null;
      return;
    }
    if (linea.startsWith(":")) return;
    const i = linea.indexOf(":");
    const campo = i === -1 ? linea : linea.slice(0, i);
    let valor = i === -1 ? "" : linea.slice(i + 1);
    if (valor.startsWith(" ")) valor = valor.slice(1);
    if (campo === "event") evento = valor;
    else if (campo === "data") datos = datos === null ? valor : datos + "\\n" + valor;
  }

  return {
    push(trozo) {
      resto += trozo;
      const salida = [];
      let fin;
      while ((fin = resto.indexOf("\\n")) !== -1) {
        let linea = resto.slice(0, fin);
        resto = resto.slice(fin + 1);
        if (linea.endsWith("\\r")) linea = linea.slice(0, -1);
        procesarLinea(linea, salida);
      }
      return salida;
    },
    flush() {
      resto = "";
      evento = "";
      datos = null;
      return [];
    },
  };
}
`,
  },
  hints: [
    "Guarda el texto sobrante entre llamadas: solo procesas líneas que ya tengan su `\\n` final.",
    "Procesa línea a línea: una línea vacía cierra el evento; antes de cerrarlo, comprueba si hubo alguna línea `data`.",
    "Una línea `data` vacía (`data:`) sigue contando como línea `data`: distingue «sin datos» (null) de «datos vacíos» (cadena vacía).",
  ],
};

const respuestaCancelable: ExerciseDef = {
  id: "ai-stream-respuesta-cancelable",
  title: "Un componente que muestra el stream y se puede cancelar",
  language: "tsx",
  concepts: ["ai.streaming-ui"],
  instructions:
    "Completa `Respuesta` en /respuesta.tsx. Recibe la prop `fuente(signal)`, que devuelve un `AsyncIterable<string>` (un iterable asíncrono de trozos de texto: aquí lo inyectan los tests, en la app real vendría de leer un `fetch`). Comportamiento exacto: (1) Al montar muestra un botón «Enviar» y un `<p data-estado=\"inactivo\">` vacío; no hay botón «Cancelar». (2) Al pulsar «Enviar»: crea un `AbortController`, vacía el texto, pone `data-estado=\"cargando\"`, deshabilita «Enviar», muestra «Cancelar» y llama UNA vez a `fuente(controlador.signal)`; cada trozo se añade al texto del `<p>`. (3) Cuando el iterable termina: `data-estado=\"hecho\"` y desaparece «Cancelar». (4) «Cancelar» llama a `controlador.abort()`, pone `data-estado=\"cancelado\"`, conserva el texto recibido hasta ese momento e IGNORA cualquier trozo que llegue después (aunque la fuente no mire la señal). (5) Si la fuente lanza un error con `name === \"AbortError\"` (o ya se canceló), el estado sigue siendo «cancelado», no «error». Cualquier otro error pone `data-estado=\"error\"` y conserva el texto. (6) Al desmontar el componente con una petición en curso se llama a `abort()`. (7) Pulsar «Enviar» de nuevo (tras hecho, cancelado o error) empieza una petición nueva con una señal NUEVA. Simplificación: React se prueba con `learnreact/dom`; no hay red ni Next.js.",
  starter: {
    "/respuesta.tsx": `import { useState } from "react";

type Props = { fuente: (signal: AbortSignal) => AsyncIterable<string> };

export function Respuesta({ fuente }: Props) {
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState("inactivo");

  async function enviar() {
    setTexto("");
    setEstado("cargando");
    for await (const trozo of fuente(new AbortController().signal)) {
      setTexto((t) => t + trozo);
    }
    setEstado("hecho");
  }

  return (
    <div>
      <button onClick={enviar}>Enviar</button>
      <p data-estado={estado}>{texto}</p>
    </div>
  );
}
`,
  },
  tests: {
    "/respuesta.test.tsx": `import { act } from "react";
import { render } from "learnreact/dom";
import { Respuesta } from "./respuesta";

type Llamada = { signal: AbortSignal; push(t: string): void; end(): void; fail(e: unknown): void };

function crearFuente() {
  const llamadas: Llamada[] = [];
  const fuente = (signal: AbortSignal): AsyncIterable<string> => {
    const cola: string[] = [];
    let despertar: (() => void) | null = null;
    let terminado = false;
    let error: unknown = null;
    const aviso = () => {
      const f = despertar;
      despertar = null;
      f?.();
    };
    llamadas.push({
      signal,
      push: (t) => { cola.push(t); aviso(); },
      end: () => { terminado = true; aviso(); },
      fail: (e) => { error = e; terminado = true; aviso(); },
    });
    return {
      async *[Symbol.asyncIterator]() {
        while (true) {
          if (cola.length) { yield cola.shift() as string; continue; }
          if (error) throw error;
          if (terminado) return;
          await new Promise<void>((r) => { despertar = r; });
        }
      },
    };
  };
  return { fuente, llamadas };
}

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const estado = (view: { query(s: string): Element | null }) => view.query("p")?.getAttribute("data-estado");
const texto = (view: { query(s: string): Element | null }) => view.query("p")?.textContent;
const botones = (view: { queryAll(s: string): Element[] }) => view.queryAll("button").map((b) => b.textContent);

describe("Respuesta", () => {
  test("estado inicial", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    expect(estado(view)).toBe("inactivo");
    expect(texto(view)).toBe("");
    expect(botones(view)).toEqual(["Enviar"]);
    expect(llamadas).toHaveLength(0);
  });

  test("enviar: llama a la fuente una vez y acumula los trozos", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    await flush();
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].signal.aborted).toBe(false);
    expect(estado(view)).toBe("cargando");
    expect(botones(view)).toEqual(["Enviar", "Cancelar"]);
    expect(view.query("button")?.hasAttribute("disabled")).toBe(true);
    llamadas[0].push("Ho");
    llamadas[0].push("la");
    await flush();
    expect(texto(view)).toBe("Hola");
    llamadas[0].push(" mundo");
    await flush();
    expect(texto(view)).toBe("Hola mundo");
  });

  test("al terminar: hecho y sin botón Cancelar", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].push("fin");
    llamadas[0].end();
    await flush();
    expect(estado(view)).toBe("hecho");
    expect(texto(view)).toBe("fin");
    expect(botones(view)).toEqual(["Enviar"]);
    expect(llamadas[0].signal.aborted).toBe(false);
  });

  test("cancelar: aborta la señal, conserva el texto e ignora lo que llegue después", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].push("Ho");
    await flush();
    await view.click("button:nth-of-type(2)");
    await flush();
    expect(llamadas[0].signal.aborted).toBe(true);
    expect(estado(view)).toBe("cancelado");
    expect(texto(view)).toBe("Ho");
    expect(botones(view)).toEqual(["Enviar"]);
    llamadas[0].push("la que sigue llegando");
    llamadas[0].end();
    await flush();
    expect(texto(view)).toBe("Ho");
    expect(estado(view)).toBe("cancelado");
  });

  test("un AbortError de la fuente no es un error", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].push("a");
    await flush();
    await view.click("button:nth-of-type(2)");
    llamadas[0].fail(new DOMException("The operation was aborted.", "AbortError"));
    await flush();
    expect(estado(view)).toBe("cancelado");
    expect(texto(view)).toBe("a");
  });

  test("un AbortError sin pulsar Cancelar también cuenta como cancelado", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].fail(new DOMException("x", "AbortError"));
    await flush();
    expect(estado(view)).toBe("cancelado");
  });

  test("otro error: estado error y texto conservado", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].push("parcial");
    llamadas[0].fail(new Error("el asistente ha fallado"));
    await flush();
    expect(estado(view)).toBe("error");
    expect(texto(view)).toBe("parcial");
  });

  test("al desmontar se aborta la petición en curso", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    await flush();
    expect(llamadas[0].signal.aborted).toBe(false);
    await view.unmount();
    expect(llamadas[0].signal.aborted).toBe(true);
  });

  test("al desmontar sin petición no pasa nada", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.unmount();
    expect(llamadas).toHaveLength(0);
  });

  test("enviar otra vez: texto vacío y señal nueva", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    llamadas[0].push("uno");
    llamadas[0].end();
    await flush();
    await view.click("button");
    await flush();
    expect(llamadas).toHaveLength(2);
    expect(llamadas[1].signal).not.toBe(llamadas[0].signal);
    expect(llamadas[1].signal.aborted).toBe(false);
    expect(texto(view)).toBe("");
    expect(estado(view)).toBe("cargando");
    llamadas[1].push("dos");
    await flush();
    expect(texto(view)).toBe("dos");
  });

  test("tras cancelar, una nueva petición no recibe los trozos de la anterior", async () => {
    const { fuente, llamadas } = crearFuente();
    const view = await render(<Respuesta fuente={fuente} />);
    await view.click("button");
    await view.click("button:nth-of-type(2)");
    await view.click("button");
    await flush();
    expect(llamadas).toHaveLength(2);
    llamadas[0].push("viejo");
    llamadas[1].push("nuevo");
    await flush();
    expect(texto(view)).toBe("nuevo");
  });
});
`,
  },
  solution: {
    "/respuesta.tsx": `import { useEffect, useRef, useState } from "react";

type Props = { fuente: (signal: AbortSignal) => AsyncIterable<string> };
type Estado = "inactivo" | "cargando" | "hecho" | "cancelado" | "error";

export function Respuesta({ fuente }: Props) {
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<Estado>("inactivo");
  const controlador = useRef<AbortController | null>(null);

  // Al desmontar, se cancela lo que siga en curso.
  useEffect(() => () => controlador.current?.abort(), []);

  async function enviar() {
    const mio = new AbortController();
    controlador.current = mio;
    setTexto("");
    setEstado("cargando");
    try {
      for await (const trozo of fuente(mio.signal)) {
        if (mio.signal.aborted) break;
        setTexto((t) => t + trozo);
      }
      if (!mio.signal.aborted) setEstado("hecho");
    } catch (error) {
      if (mio.signal.aborted) return;
      setEstado(error instanceof Error && error.name === "AbortError" ? "cancelado" : "error");
    }
  }

  function cancelar() {
    controlador.current?.abort();
    setEstado("cancelado");
  }

  return (
    <div>
      <button onClick={enviar} disabled={estado === "cargando"}>
        Enviar
      </button>
      {estado === "cargando" && <button onClick={cancelar}>Cancelar</button>}
      <p data-estado={estado}>{texto}</p>
    </div>
  );
}
`,
  },
  hints: [
    "Guarda el AbortController en un `useRef` y crea uno NUEVO en cada envío; dentro del bucle, comprueba la señal de ESE controlador.",
    "Un efecto sin dependencias cuya función devuelve `() => controlador.current?.abort()` se ejecuta al desmontar.",
    "Si la señal ya está abortada cuando llega el error, el estado ya lo puso `cancelar()` o el desmontaje: no lo toques.",
  ],
};

const resultadoTipado: ExerciseDef = {
  id: "ai-struct-resultado-tipado",
  title: "Valida la salida del modelo: tipos y comprobación en tiempo de ejecución",
  language: "ts",
  concepts: ["ai.structured-outputs"],
  instructions:
    "Escribe en /salida.ts el contrato para consumir una respuesta estructurada. (1) Exporta `type Resultado<T>`: una unión discriminada por `ok`: `{ ok: true; data: T }` o `{ ok: false; error: string }`. (2) Exporta `type Plan = { nombre: string; plan: \"free\" | \"pro\"; asientos: number }`. (3) Exporta `validarPlan(entrada: unknown): Resultado<Plan>`: la entrada llega de un `JSON.parse`, así que NO puedes confiar en ella: debe ser un objeto con `nombre` (cadena de 1 a 50 caracteres: la API no impone longitudes, las compruebas tú), `plan` (\"free\" o \"pro\") y `asientos` (entero >= 1). Devuelve `data` con SOLO esas tres claves (las desconocidas se descartan, como hace `z.object` por defecto) o `{ ok: false, error }` con un mensaje que NOMBRE el campo que falla. (4) Exporta `interpretarSalida(texto: string, stopReason: string): Resultado<Plan>`: si `stopReason` no es `\"end_turn\"`, error sin intentar parsear (una respuesta cortada por `max_tokens` o rechazada no es JSON fiable) con un mensaje que contenga el motivo; si el texto no es JSON válido, error; si lo es, `validarPlan`. Los tipos deben ser reales: `validarPlan` acepta `unknown` (no `any`), el código no puede usar `any` ni aserciones `as` sobre la entrada, y acceder a `data` sin comprobar `ok` debe dar el error TS2339. Simplificación: es un equivalente a mano de lo que haría `z.object(...).safeParse`, no Zod (no está en el sandbox). Diferencias que conviene saber: Zod 4 devuelve `data` como `T | undefined` también fuera del `if` (aquí la unión es discriminada pura, por eso acceder a `data` sin comprobar da TS2339) y cuenta la longitud de las cadenas en puntos de código; este ejercicio usa `.length`.",
  starter: {
    "/salida.ts": `export type Resultado<T> = { ok: true; data: T };

export type Plan = { nombre: string; plan: string; asientos: number };

export function validarPlan(entrada: any): Resultado<Plan> {
  return { ok: true, data: entrada };
}

export function interpretarSalida(texto: string, stopReason: string): Resultado<Plan> {
  return validarPlan(JSON.parse(texto));
}
`,
  },
  tests: {
    "/salida.test.ts": `import { validarPlan, interpretarSalida } from "./salida";

const sinComentarios = (s: string) => s.replace(/\\/\\*[\\s\\S]*?\\*\\//g, "").replace(/\\/\\/.*$/gm, "");

describe("tipos", () => {
  test("el código del alumno compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("Resultado se puede estrechar por ok", async () => {
    await expectNoTypeErrors({
      ...studentFiles(),
      "/uso.ts": \`import { interpretarSalida, type Plan } from "./salida";
const r = interpretarSalida("{}", "end_turn");
export const plan: Plan | null = r.ok ? r.data : null;
export const msg: string = r.ok ? "ok" : r.error;
export const nombre: string = r.ok ? r.data.nombre : r.error;
\`,
    });
  });

  test("acceder a data sin comprobar ok da TS2339", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/mal.ts": \`import { interpretarSalida } from "./salida";
const r = interpretarSalida("{}", "end_turn");
export const n = r.data;
\`,
      },
      2339,
    );
  });

  test("acceder a error sin comprobar ok da TS2339", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/mal.ts": \`import { validarPlan } from "./salida";
export const e = validarPlan({}).error;
\`,
      },
      2339,
    );
  });

  test("validarPlan acepta cualquier valor (unknown)", async () => {
    await expectNoTypeErrors({
      ...studentFiles(),
      "/uso.ts": \`import { validarPlan } from "./salida";
const valores: unknown[] = [1, "x", null, undefined, {}, []];
export const rs = valores.map(validarPlan);
export const r1 = validarPlan(42);
export const r2 = validarPlan(JSON.parse("{}"));
\`,
    });
  });

  test("Plan restringe el plan a free | pro", async () => {
    await expectTypeError(
      {
        ...studentFiles(),
        "/mal.ts": \`import type { Plan } from "./salida";
export const p: Plan = { nombre: "Ana", plan: "gold", asientos: 1 };
\`,
      },
      2322,
    );
  });

  test("no hay any explícito ni aserciones sobre la entrada", () => {
    const src = sinComentarios(studentFiles()["/salida.ts"]);
    expect(src).not.toMatch(/\\bany\\b/);
    expect(src).not.toMatch(/\\bas\\s+(Plan|any|unknown|Record|object|\\{)/);
  });
});

describe("validarPlan", () => {
  test("acepta un plan válido y devuelve solo sus tres claves", () => {
    const r = validarPlan({ nombre: "Ana", plan: "pro", asientos: 3, confianza: 0.9 });
    expect(r).toEqual({ ok: true, data: { nombre: "Ana", plan: "pro", asientos: 3 } });
  });

  test("rechaza lo que no es un objeto", () => {
    for (const v of [null, undefined, 42, "texto", true, [], [1, 2]]) {
      expect(validarPlan(v).ok).toBe(false);
    }
  });

  test("el error nombra el campo que falla", () => {
    const base = { nombre: "Ana", plan: "pro", asientos: 3 };
    const casos: [string, unknown][] = [
      ["nombre", { ...base, nombre: undefined }],
      ["nombre", { ...base, nombre: 7 }],
      ["nombre", { ...base, nombre: "" }],
      ["nombre", { ...base, nombre: "x".repeat(51) }],
      ["plan", { ...base, plan: "gold" }],
      ["plan", { ...base, plan: undefined }],
      ["asientos", { ...base, asientos: "3" }],
      ["asientos", { ...base, asientos: 2.5 }],
      ["asientos", { ...base, asientos: 0 }],
      ["asientos", { ...base, asientos: -1 }],
      ["asientos", { ...base, asientos: NaN }],
    ];
    for (const [campo, entrada] of casos) {
      const r = validarPlan(entrada);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(new RegExp(campo));
    }
  });

  test("los límites exactos son válidos", () => {
    expect(validarPlan({ nombre: "x", plan: "free", asientos: 1 }).ok).toBe(true);
    expect(validarPlan({ nombre: "x".repeat(50), plan: "free", asientos: 1 }).ok).toBe(true);
  });
});

describe("interpretarSalida", () => {
  const bueno = JSON.stringify({ nombre: "Ana", plan: "pro", asientos: 3 });

  test("end_turn con JSON válido", () => {
    expect(interpretarSalida(bueno, "end_turn")).toEqual({ ok: true, data: { nombre: "Ana", plan: "pro", asientos: 3 } });
  });

  test("un stop_reason distinto de end_turn no se parsea, aunque el texto sea válido", () => {
    for (const motivo of ["max_tokens", "refusal", "model_context_window_exceeded"]) {
      const r = interpretarSalida(bueno, motivo);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toContain(motivo);
    }
  });

  test("JSON cortado o con vallas de Markdown es un error, no una excepción", () => {
    expect(interpretarSalida('{"nombre":"Ana","pl', "end_turn").ok).toBe(false);
    expect(interpretarSalida("\`\`\`json\\n" + bueno + "\\n\`\`\`", "end_turn").ok).toBe(false);
    expect(interpretarSalida("", "end_turn").ok).toBe(false);
  });

  test("JSON válido con forma incorrecta pasa por validarPlan", () => {
    const r = interpretarSalida(JSON.stringify({ nombre: "Ana", plan: "gold", asientos: 3 }), "end_turn");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/plan/);
  });
});
`,
  },
  solution: {
    "/salida.ts": `export type Resultado<T> = { ok: true; data: T } | { ok: false; error: string };

export type Plan = { nombre: string; plan: "free" | "pro"; asientos: number };

const falla = (error: string): Resultado<never> => ({ ok: false, error });

export function validarPlan(entrada: unknown): Resultado<Plan> {
  if (typeof entrada !== "object" || entrada === null || Array.isArray(entrada)) {
    return falla("se esperaba un objeto");
  }
  const nombre = "nombre" in entrada ? entrada.nombre : undefined;
  const plan = "plan" in entrada ? entrada.plan : undefined;
  const asientos = "asientos" in entrada ? entrada.asientos : undefined;
  if (typeof nombre !== "string" || nombre.length < 1 || nombre.length > 50) {
    return falla("nombre: debe ser una cadena de 1 a 50 caracteres");
  }
  if (plan !== "free" && plan !== "pro") return falla('plan: debe ser "free" o "pro"');
  if (typeof asientos !== "number" || !Number.isInteger(asientos) || asientos < 1) {
    return falla("asientos: debe ser un entero mayor o igual que 1");
  }
  return { ok: true, data: { nombre, plan, asientos } };
}

export function interpretarSalida(texto: string, stopReason: string): Resultado<Plan> {
  if (stopReason !== "end_turn") return falla("respuesta no utilizable: stop_reason " + stopReason);
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    return falla("la salida no es JSON válido");
  }
  return validarPlan(json);
}
`,
  },
  hints: [
    "`typeof entrada === \"object\"` no descarta `null` ni arrays: compruébalos aparte.",
    "Con `\"nombre\" in entrada` TypeScript permite leer `entrada.nombre` como `unknown`, sin aserciones.",
    "Para `plan`, compara con los dos literales: tras `plan !== \"free\" && plan !== \"pro\"` TypeScript ya sabe que es `\"free\" | \"pro\"`.",
  ],
};

const reintento: ExerciseDef = {
  id: "ai-struct-generar-validado",
  title: "Pedir, validar y reintentar con presupuesto",
  concepts: ["ai.structured-outputs"],
  instructions:
    "Implementa en /generar.js `generarValidado({ llamar, validar, maxIntentos = 3 })`, el bucle que usan muchas apps cuando la salida estructurada falla la validación (patrón propio de este curso, no una garantía de la API). `llamar(mensajes)` es una función asíncrona que devuelve el texto del modelo; recibe un array de mensajes adicionales (vacío en el primer intento). `validar(texto)` devuelve `{ ok: true, data }` o `{ ok: false, error }`. Algoritmo: hasta `maxIntentos` veces, llama a `llamar`; si `validar` da ok, devuelve `{ ok: true, data, intentos }`. Si no, el siguiente intento recibe en `mensajes` los de la ronda anterior más dos nuevos: `{ role: \"assistant\", content: <texto fallido> }` y `{ role: \"user\", content: \"Tu respuesta no cumple el esquema: <error>. Responde solo con el JSON corregido.\" }`. Al agotar los intentos devuelve `{ ok: false, error: <el último error>, intentos: maxIntentos }`. Si `llamar` lanza una excepción, NO se reintenta: se propaga (un 429 o un 529 no son un problema de validación; de eso se ocupa el SDK, no este bucle). Con `maxIntentos` menor que 1 o no entero, lanza un `RangeError` sin llamar al modelo. Nunca debe haber un bucle sin tope. Simplificación: `llamar` y `validar` son funciones inyectadas; no hay modelo ni red.",
  starter: {
    "/generar.js": `export async function generarValidado({ llamar, validar, maxIntentos = 3 }) {
  const texto = await llamar([]);
  const r = validar(texto);
  return r.ok ? { ok: true, data: r.data, intentos: 1 } : { ok: false, error: r.error, intentos: 1 };
}
`,
  },
  tests: {
    "/generar.test.js": `import { generarValidado } from "./generar";

const validar = (texto) => {
  try {
    const d = JSON.parse(texto);
    return typeof d.n === "number" ? { ok: true, data: d } : { ok: false, error: "falta n" };
  } catch {
    return { ok: false, error: "no es JSON" };
  }
};

function modelo(respuestas) {
  const recibidos = [];
  let i = 0;
  const llamar = async (mensajes) => {
    recibidos.push(structuredClone(mensajes));
    return respuestas[Math.min(i++, respuestas.length - 1)];
  };
  return { llamar, recibidos };
}

describe("generarValidado", () => {
  test("a la primera: un solo intento y sin mensajes extra", async () => {
    const { llamar, recibidos } = modelo(['{"n":1}']);
    expect(await generarValidado({ llamar, validar })).toEqual({ ok: true, data: { n: 1 }, intentos: 1 });
    expect(recibidos).toEqual([[]]);
  });

  test("falla y se corrige: el segundo intento ve la respuesta fallida y el error", async () => {
    const { llamar, recibidos } = modelo(["no json", '{"n":2}']);
    const r = await generarValidado({ llamar, validar });
    expect(r).toEqual({ ok: true, data: { n: 2 }, intentos: 2 });
    expect(recibidos[1]).toEqual([
      { role: "assistant", content: "no json" },
      { role: "user", content: "Tu respuesta no cumple el esquema: no es JSON. Responde solo con el JSON corregido." },
    ]);
  });

  test("los mensajes se acumulan entre rondas", async () => {
    const { llamar, recibidos } = modelo(["a", '{"x":1}', '{"n":3}']);
    const r = await generarValidado({ llamar, validar });
    expect(r.intentos).toBe(3);
    expect(recibidos[2]).toEqual([
      { role: "assistant", content: "a" },
      { role: "user", content: "Tu respuesta no cumple el esquema: no es JSON. Responde solo con el JSON corregido." },
      { role: "assistant", content: '{"x":1}' },
      { role: "user", content: "Tu respuesta no cumple el esquema: falta n. Responde solo con el JSON corregido." },
    ]);
  });

  test("al agotar el presupuesto devuelve el último error y no llama más veces", async () => {
    const { llamar, recibidos } = modelo(["mal", '{"x":1}']);
    const r = await generarValidado({ llamar, validar, maxIntentos: 2 });
    expect(r).toEqual({ ok: false, error: "falta n", intentos: 2 });
    expect(recibidos).toHaveLength(2);
  });

  test("un modelo que nunca acierta no produce un bucle infinito (maxIntentos por defecto: 3)", async () => {
    const { llamar, recibidos } = modelo(["mal"]);
    const r = await generarValidado({ llamar, validar });
    expect(r.ok).toBe(false);
    expect(r.intentos).toBe(3);
    expect(recibidos).toHaveLength(3);
  });

  test("maxIntentos 1: no hay reintentos", async () => {
    const { llamar, recibidos } = modelo(["mal", '{"n":1}']);
    const r = await generarValidado({ llamar, validar, maxIntentos: 1 });
    expect(r).toEqual({ ok: false, error: "no es JSON", intentos: 1 });
    expect(recibidos).toHaveLength(1);
  });

  test("si llamar lanza, la excepción se propaga y no se reintenta", async () => {
    let llamadas = 0;
    const llamar = async () => {
      llamadas++;
      throw Object.assign(new Error("overloaded"), { status: 529 });
    };
    await expect(generarValidado({ llamar, validar })).rejects.toThrow("overloaded");
    expect(llamadas).toBe(1);
  });

  test("maxIntentos inválido: RangeError sin llamar al modelo", async () => {
    for (const maxIntentos of [0, -1, 1.5, NaN]) {
      const { llamar, recibidos } = modelo(['{"n":1}']);
      await expect(generarValidado({ llamar, validar, maxIntentos })).rejects.toThrow(RangeError);
      expect(recibidos).toHaveLength(0);
    }
  });
});
`,
  },
  solution: {
    "/generar.js": `export async function generarValidado({ llamar, validar, maxIntentos = 3 }) {
  if (!Number.isInteger(maxIntentos) || maxIntentos < 1) {
    throw new RangeError("maxIntentos debe ser un entero mayor o igual que 1");
  }
  let mensajes = [];
  let ultimoError = "";
  for (let intento = 1; intento <= maxIntentos; intento++) {
    const texto = await llamar(mensajes);
    const r = validar(texto);
    if (r.ok) return { ok: true, data: r.data, intentos: intento };
    ultimoError = r.error;
    mensajes = [
      ...mensajes,
      { role: "assistant", content: texto },
      { role: "user", content: "Tu respuesta no cumple el esquema: " + r.error + ". Responde solo con el JSON corregido." },
    ];
  }
  return { ok: false, error: ultimoError, intentos: maxIntentos };
}
`,
  },
  hints: [
    "Valida `maxIntentos` antes del bucle: `Number.isInteger(maxIntentos) && maxIntentos >= 1`.",
    "Un `for` con contador hasta `maxIntentos` garantiza que el bucle termina.",
    "No captures la excepción de `llamar`: déjala subir.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [parserSse, respuestaCancelable, resultadoTipado, reintento];
