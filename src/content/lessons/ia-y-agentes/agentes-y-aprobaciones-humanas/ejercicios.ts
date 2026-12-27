import type { ExerciseDef } from "@/content/types";

const bucleConPresupuesto: ExerciseDef = {
  id: "ai-agente-bucle-con-presupuesto",
  title: "El bucle agéntico con presupuesto",
  concepts: ["ai.agentes"],
  instructions:
    "Implementa runAgent(model, tools, prompt, { maxSteps = 10, maxTokens = Infinity, signal } = {}). Es una simplificación del bucle de un agente con un modelo simulado propio (sin red ni SDK): `model(messages)` devuelve una promesa de { text?, toolCalls?, tokens? }, donde toolCalls es un array de { id, name, input } y tokens es el gasto de esa llamada (0 si falta). `tools` es un objeto nombre -> función asíncrona (input) => resultado. Empieza con messages = [{ role: 'user', content: prompt }]. En cada vuelta: (1) si signal?.aborted, devuelve estado 'aborted' sin llamar al modelo; (2) llama al modelo, suma 1 a steps y los tokens a tokens, y añade { role: 'assistant', text: text ?? '', toolCalls: toolCalls ?? [] }; (3) si no hay llamadas a herramientas, devuelve 'finished' (aunque ya hayas superado un límite); (4) si steps >= maxSteps devuelve 'max-steps' y si tokens >= maxTokens devuelve 'max-tokens', en ese orden y SIN ejecutar las herramientas de esa respuesta; (5) si no, ejecuta cada llamada en orden y añade { role: 'tool', toolCallId, output } (o { role: 'tool', toolCallId, error: mensaje } si la herramienta lanza o no existe como propiedad propia de `tools`, así que 'constructor' tampoco cuenta: 'Herramienta desconocida: <nombre>') y vuelve al principio. Devuelve siempre { status, steps, tokens, messages, text }, donde text es el texto de la última respuesta del modelo.",
  starter: {
    "/agent.js": `export async function runAgent(model, tools, prompt, { maxSteps = 10, maxTokens = Infinity, signal } = {}) {
  const messages = [{ role: "user", content: prompt }];
  const response = await model(messages);
  messages.push({ role: "assistant", text: response.text ?? "", toolCalls: response.toolCalls ?? [] });
  // Por ahora solo hace una vuelta: ejecuta las herramientas y repite con límites.
  return { status: "finished", steps: 1, tokens: response.tokens ?? 0, messages, text: response.text ?? "" };
}
`,
  },
  tests: {
    "/agent.test.js": `import { runAgent } from "./agent";

function scripted(responses) {
  const seen = [];
  let i = 0;
  const model = async (messages) => {
    seen.push(messages.length);
    return responses[Math.min(i++, responses.length - 1)];
  };
  return { model, seen };
}

const call = (id, name, input = {}) => ({ id, name, input });
const busca = { toolCalls: [call("c", "buscar", { q: "x" })], tokens: 40 };

describe("runAgent", () => {
  test("sin herramientas: termina en un paso con el texto", async () => {
    const { model } = scripted([{ text: "Hola", tokens: 5 }]);
    const r = await runAgent(model, {}, "hola");
    expect(r).toMatchObject({ status: "finished", steps: 1, tokens: 5, text: "Hola" });
  });

  test("ejecuta las herramientas y devuelve los resultados al modelo", async () => {
    const { model, seen } = scripted([
      { toolCalls: [call("c1", "buscar", { q: "a" }), call("c2", "buscar", { q: "b" })], tokens: 10 },
      { text: "Listo", tokens: 10 },
    ]);
    const tools = { buscar: async ({ q }) => "res-" + q };
    const r = await runAgent(model, tools, "x");
    expect(r.status).toBe("finished");
    expect(r.steps).toBe(2);
    expect(r.tokens).toBe(20);
    expect(r.messages.map((m) => m.role)).toEqual(["user", "assistant", "tool", "tool", "assistant"]);
    expect(r.messages[2]).toEqual({ role: "tool", toolCallId: "c1", output: "res-a" });
    expect(r.messages[3]).toEqual({ role: "tool", toolCallId: "c2", output: "res-b" });
    expect(seen).toEqual([1, 4]);
  });

  test("max-steps corta un modelo que nunca termina, sin ejecutar la última tanda", async () => {
    const { model } = scripted([busca]);
    let ejecuciones = 0;
    const tools = { buscar: async () => ++ejecuciones };
    const r = await runAgent(model, tools, "x", { maxSteps: 3 });
    expect(r.status).toBe("max-steps");
    expect(r.steps).toBe(3);
    expect(ejecuciones).toBe(2);
  });

  test("max-tokens corta por gasto acumulado", async () => {
    const { model } = scripted([busca]);
    const r = await runAgent(model, { buscar: async () => 1 }, "x", { maxSteps: 50, maxTokens: 100 });
    expect(r).toMatchObject({ status: "max-tokens", steps: 3, tokens: 120 });
  });

  test("el presupuesto se alcanza al igualarlo, no solo al superarlo", async () => {
    const { model } = scripted([busca]);
    const r = await runAgent(model, { buscar: async () => 1 }, "x", { maxSteps: 50, maxTokens: 80 });
    expect(r).toMatchObject({ status: "max-tokens", steps: 2, tokens: 80 });
  });

  test("si ambos límites se cumplen a la vez gana max-steps", async () => {
    const { model } = scripted([busca]);
    const r = await runAgent(model, { buscar: async () => 1 }, "x", { maxSteps: 2, maxTokens: 80 });
    expect(r.status).toBe("max-steps");
  });

  test("una respuesta final no es 'límite' aunque supere el presupuesto", async () => {
    const { model } = scripted([busca, busca, { text: "ok", tokens: 30 }]);
    const r = await runAgent(model, { buscar: async () => 1 }, "x", { maxSteps: 3, maxTokens: 100 });
    expect(r).toMatchObject({ status: "finished", steps: 3, tokens: 110, text: "ok" });
  });

  test("una herramienta que lanza o no existe no rompe el bucle", async () => {
    const { model } = scripted([
      { toolCalls: [call("a", "falla"), call("b", "nope")], tokens: 1 },
      { text: "fin", tokens: 1 },
    ]);
    const tools = {
      falla: async () => {
        throw new Error("no hay permiso");
      },
    };
    const r = await runAgent(model, tools, "x");
    expect(r.status).toBe("finished");
    expect(r.messages[2]).toEqual({ role: "tool", toolCallId: "a", error: "no hay permiso" });
    expect(r.messages[3]).toEqual({ role: "tool", toolCallId: "b", error: "Herramienta desconocida: nope" });
  });

  test("un nombre heredado de Object ('constructor') no es una herramienta", async () => {
    const { model } = scripted([
      { toolCalls: [call("a", "constructor")], tokens: 1 },
      { text: "fin", tokens: 1 },
    ]);
    const r = await runAgent(model, {}, "x");
    expect(r.messages[2]).toEqual({
      role: "tool",
      toolCallId: "a",
      error: "Herramienta desconocida: constructor",
    });
  });

  test("abortar antes de empezar no llama al modelo", async () => {
    const { model, seen } = scripted([busca]);
    const controller = new AbortController();
    controller.abort();
    const r = await runAgent(model, {}, "x", { signal: controller.signal });
    expect(r).toMatchObject({ status: "aborted", steps: 0, tokens: 0 });
    expect(seen).toHaveLength(0);
  });

  test("abortar durante una herramienta detiene el bucle en la vuelta siguiente", async () => {
    const { model, seen } = scripted([busca]);
    const controller = new AbortController();
    const tools = {
      buscar: async () => {
        controller.abort();
        return "x";
      },
    };
    const r = await runAgent(model, tools, "x", { signal: controller.signal });
    expect(r.status).toBe("aborted");
    expect(r.steps).toBe(1);
    expect(seen).toHaveLength(1);
  });
});
`,
  },
  solution: {
    "/agent.js": `async function runOne(tools, call) {
  const tool = Object.hasOwn(tools, call.name) ? tools[call.name] : undefined;
  if (typeof tool !== "function") {
    return { role: "tool", toolCallId: call.id, error: "Herramienta desconocida: " + call.name };
  }
  try {
    return { role: "tool", toolCallId: call.id, output: await tool(call.input) };
  } catch (error) {
    return { role: "tool", toolCallId: call.id, error: error.message };
  }
}

export async function runAgent(model, tools, prompt, { maxSteps = 10, maxTokens = Infinity, signal } = {}) {
  const messages = [{ role: "user", content: prompt }];
  let steps = 0;
  let tokens = 0;
  let text = "";
  const done = (status) => ({ status, steps, tokens, messages, text });
  while (true) {
    if (signal?.aborted) return done("aborted");
    const response = await model(messages);
    steps++;
    tokens += response.tokens ?? 0;
    text = response.text ?? "";
    const toolCalls = response.toolCalls ?? [];
    messages.push({ role: "assistant", text, toolCalls });
    if (toolCalls.length === 0) return done("finished");
    if (steps >= maxSteps) return done("max-steps");
    if (tokens >= maxTokens) return done("max-tokens");
    for (const call of toolCalls) messages.push(await runOne(tools, call));
  }
}
`,
  },
  hints: [
    "Un while (true) con salidas explícitas: aborted, finished, max-steps y max-tokens.",
    "El orden importa: primero comprueba si el modelo terminó, luego los límites y solo después ejecuta herramientas.",
    "Una función auxiliar que ejecuta una llamada y devuelve el mensaje de herramienta (con try/catch) deja el bucle legible.",
  ],
};

const detectorDeAtascos: ExerciseDef = {
  id: "ai-agente-detector-de-atascos",
  title: "Detectar a un agente atascado",
  language: "ts",
  concepts: ["ai.agentes"],
  instructions:
    "Un agente puede repetir la misma consulta o fallar una y otra vez sin que ningún límite de pasos lo note a tiempo. Implementa createStuckDetector({ maxRepeats, maxConsecutiveErrors }), que devuelve { record(call, ok) }. Tu bucle llama a record tras ejecutar cada herramienta (call es { name, input } y ok indica si salió bien) y record devuelve null mientras todo va bien, 'repeated-call' o 'too-many-errors'. Dos llamadas son la misma si tienen el mismo nombre y el mismo input, comparando los objetos sin importar el orden de sus claves (a nivel profundo; el orden de un array sí cuenta). Cada llamada idéntica se cuenta cada vez que se ejecuta, aunque entre medias haya otras: se devuelve 'repeated-call' cuando una llamada se ha ejecutado MÁS de maxRepeats veces. Los errores se cuentan seguidos: ok === false suma 1, ok === true los pone a cero, y 'too-many-errors' se devuelve cuando el contador llega a maxConsecutiveErrors. Si se cumplen las dos, gana 'too-many-errors'. Cada detector tiene su propio estado. (Es un criterio de diseño propio de la lección: ni la API de Anthropic ni el AI SDK traen un detector así.)",
  starter: {
    "/stuck.ts": `export type Call = { name: string; input: unknown };
export type StuckReason = "repeated-call" | "too-many-errors";

export function createStuckDetector(options: { maxRepeats: number; maxConsecutiveErrors: number }) {
  return {
    record(call: Call, ok: boolean): StuckReason | null {
      // Todavía no detecta nada.
      return null;
    },
  };
}
`,
  },
  tests: {
    "/stuck.test.ts": `import { createStuckDetector } from "./stuck";

const buscar = (q: string) => ({ name: "buscar", input: { q } });

describe("repeated-call", () => {
  test("avisa cuando la misma llamada se ejecuta más de maxRepeats veces", () => {
    const d = createStuckDetector({ maxRepeats: 2, maxConsecutiveErrors: 99 });
    expect(d.record(buscar("a"), true)).toBeNull();
    expect(d.record(buscar("a"), true)).toBeNull();
    expect(d.record(buscar("a"), true)).toBe("repeated-call");
  });

  test("cuenta las repeticiones aunque haya otras llamadas entre medias", () => {
    const d = createStuckDetector({ maxRepeats: 2, maxConsecutiveErrors: 99 });
    d.record(buscar("a"), true);
    d.record(buscar("b"), true);
    d.record(buscar("a"), true);
    d.record(buscar("b"), true);
    expect(d.record(buscar("a"), true)).toBe("repeated-call");
    expect(d.record(buscar("b"), true)).toBe("repeated-call");
  });

  test("llamadas con otro nombre o con otro input no son la misma", () => {
    const d = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 99 });
    expect(d.record({ name: "buscar", input: { q: "a" } }, true)).toBeNull();
    expect(d.record({ name: "contar", input: { q: "a" } }, true)).toBeNull();
    expect(d.record({ name: "buscar", input: { q: "b" } }, true)).toBeNull();
  });

  test("el orden de las claves del input no importa (tampoco en objetos anidados)", () => {
    const d = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 99 });
    expect(d.record({ name: "f", input: { a: 1, b: { x: 1, y: 2 } } }, true)).toBeNull();
    expect(d.record({ name: "f", input: { b: { y: 2, x: 1 }, a: 1 } }, true)).toBe("repeated-call");
  });

  test("el orden de un array sí importa, y undefined es un input válido", () => {
    const d = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 99 });
    expect(d.record({ name: "f", input: [1, 2] }, true)).toBeNull();
    expect(d.record({ name: "f", input: [2, 1] }, true)).toBeNull();
    expect(d.record({ name: "g", input: undefined }, true)).toBeNull();
    expect(d.record({ name: "g", input: undefined }, true)).toBe("repeated-call");
  });
});

describe("too-many-errors", () => {
  test("avisa tras maxConsecutiveErrors fallos seguidos, aunque sean llamadas distintas", () => {
    const d = createStuckDetector({ maxRepeats: 99, maxConsecutiveErrors: 3 });
    expect(d.record(buscar("a"), false)).toBeNull();
    expect(d.record(buscar("b"), false)).toBeNull();
    expect(d.record(buscar("c"), false)).toBe("too-many-errors");
  });

  test("un éxito reinicia la cuenta", () => {
    const d = createStuckDetector({ maxRepeats: 99, maxConsecutiveErrors: 2 });
    expect(d.record(buscar("a"), false)).toBeNull();
    expect(d.record(buscar("b"), true)).toBeNull();
    expect(d.record(buscar("c"), false)).toBeNull();
    expect(d.record(buscar("d"), false)).toBe("too-many-errors");
  });

  test("si se cumplen las dos condiciones gana too-many-errors", () => {
    const d = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 2 });
    expect(d.record(buscar("a"), false)).toBeNull();
    expect(d.record(buscar("a"), false)).toBe("too-many-errors");
  });
});

test("cada detector tiene su propio estado", () => {
  const a = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 9 });
  const b = createStuckDetector({ maxRepeats: 1, maxConsecutiveErrors: 9 });
  a.record(buscar("x"), true);
  expect(b.record(buscar("x"), true)).toBeNull();
  expect(a.record(buscar("x"), true)).toBe("repeated-call");
});
`,
  },
  solution: {
    "/stuck.ts": `export type Call = { name: string; input: unknown };
export type StuckReason = "repeated-call" | "too-many-errors";

function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return (
      "{" +
      Object.keys(record)
        .sort()
        .map((key) => JSON.stringify(key) + ":" + stable(record[key]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value) ?? "undefined";
}

export function createStuckDetector(options: { maxRepeats: number; maxConsecutiveErrors: number }) {
  const counts = new Map<string, number>();
  let consecutiveErrors = 0;
  return {
    record(call: Call, ok: boolean): StuckReason | null {
      const key = call.name + ":" + stable(call.input);
      const times = (counts.get(key) ?? 0) + 1;
      counts.set(key, times);
      consecutiveErrors = ok ? 0 : consecutiveErrors + 1;
      if (consecutiveErrors >= options.maxConsecutiveErrors) return "too-many-errors";
      if (times > options.maxRepeats) return "repeated-call";
      return null;
    },
  };
}
`,
  },
  hints: [
    "Necesitas una clave estable por llamada: el nombre más una versión del input con las claves ordenadas.",
    "Un Map de clave a número de ejecuciones y una variable para los errores consecutivos bastan.",
    "Comprueba primero los errores consecutivos y luego las repeticiones, porque too-many-errors tiene prioridad.",
  ],
};

const tarjetaDeAprobacion: ExerciseDef = {
  id: "ai-hitl-tarjeta-de-aprobacion",
  title: "La tarjeta de aprobación",
  language: "tsx",
  concepts: ["ai.human-in-the-loop"],
  instructions:
    "El agente quiere ejecutar una acción delicada y la interfaz debe pedir permiso. Implementa en /approval.tsx el componente ApprovalCard({ part, onRespond }). `part` modela una parte de herramienta del AI SDK: { type: 'tool-<nombre>', toolCallId, state, input, approval: { id, approved? }, errorText? } (simplificación: no se importa ninguna librería). Según part.state: 'approval-requested' renderiza <section aria-label='Aprobación necesaria'> con un <h3> 'El asistente quiere ejecutar NOMBRE', un <pre> con JSON.stringify(part.input, null, 2) (el humano debe ver los argumentos reales) y dos botones type='button': 'Aprobar' y 'Rechazar', que llaman a onRespond(part.approval.id, true) y onRespond(part.approval.id, false); 'approval-responded' renderiza <p role='status'> con 'Aprobada: ejecutando…' si approval.approved es true o 'Rechazada' si no; 'output-available' renderiza <p role='status'>Hecho: NOMBRE</p>; 'output-denied' renderiza <p role='status'>Acción rechazada: NOMBRE</p>; 'output-error' renderiza <p role='alert'>Error: TEXTO</p>; cualquier otro estado, nada. En los estados que no piden decisión no debe haber botones.",
  starter: {
    "/approval.tsx": `export function ApprovalCard({ part, onRespond }) {
  return <pre>{JSON.stringify(part)}</pre>;
}
`,
  },
  tests: {
    "/approval.test.tsx": `import { useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { ApprovalCard } from "./approval";

const base = {
  type: "tool-archiveTasks",
  toolCallId: "c1",
  input: { ids: [3, 7], reason: "sprint cerrado" },
};
const requested = { ...base, state: "approval-requested", approval: { id: "ap-1" } };
const html = (part) => renderToStaticMarkup(<ApprovalCard part={part} onRespond={() => {}} />);

describe("estados", () => {
  test("approval-requested muestra el nombre, los argumentos reales y dos botones", () => {
    expect(html(requested)).toBe(
      '<section aria-label="Aprobación necesaria"><h3>El asistente quiere ejecutar archiveTasks</h3>' +
        "<pre>" +
        JSON.stringify(base.input, null, 2).replace(/"/g, "&quot;") +
        '</pre><button type="button">Aprobar</button><button type="button">Rechazar</button></section>',
    );
  });

  test("approval-responded informa de la decisión sin botones", () => {
    expect(html({ ...base, state: "approval-responded", approval: { id: "ap-1", approved: true } })).toBe(
      '<p role="status">Aprobada: ejecutando…</p>',
    );
    expect(html({ ...base, state: "approval-responded", approval: { id: "ap-1", approved: false } })).toBe(
      '<p role="status">Rechazada</p>',
    );
  });

  test("resultado, rechazo y error", () => {
    expect(html({ ...base, state: "output-available", approval: { id: "ap-1", approved: true } })).toBe(
      '<p role="status">Hecho: archiveTasks</p>',
    );
    expect(html({ ...base, state: "output-denied", approval: { id: "ap-1", approved: false } })).toBe(
      '<p role="status">Acción rechazada: archiveTasks</p>',
    );
    expect(html({ ...base, state: "output-error", errorText: "Sin permiso" })).toBe(
      '<p role="alert">Error: Sin permiso</p>',
    );
  });

  test("los estados que no piden decisión no renderizan nada", () => {
    expect(html({ ...base, state: "input-streaming" })).toBe("");
    expect(html({ ...base, state: "input-available" })).toBe("");
  });
});

describe("interacción", () => {
  test("cada botón responde con el id de la aprobación y la decisión", async () => {
    const respuestas = [];
    const view = await render(
      <ApprovalCard part={requested} onRespond={(id, approved) => respuestas.push([id, approved])} />,
    );
    const [aprobar, rechazar] = view.queryAll("button");
    await view.click(aprobar);
    await view.click(rechazar);
    expect(respuestas).toEqual([
      ["ap-1", true],
      ["ap-1", false],
    ]);
  });

  test("al responder, el padre cambia el estado y la tarjeta ya no ofrece botones", async () => {
    const respuestas = [];
    function Harness() {
      const [part, setPart] = useState(requested);
      return (
        <ApprovalCard
          part={part}
          onRespond={(id, approved) => {
            respuestas.push([id, approved]);
            setPart({ ...part, state: "approval-responded", approval: { id, approved } });
          }}
        />
      );
    }
    const view = await render(<Harness />);
    await view.click(view.queryAll("button")[1]);
    expect(view.text()).toBe("Rechazada");
    expect(view.queryAll("button")).toHaveLength(0);
    expect(respuestas).toEqual([["ap-1", false]]);
  });
});
`,
  },
  solution: {
    "/approval.tsx": `export function ApprovalCard({ part, onRespond }) {
  const name = part.type.slice("tool-".length);
  switch (part.state) {
    case "approval-requested":
      return (
        <section aria-label="Aprobación necesaria">
          <h3>El asistente quiere ejecutar {name}</h3>
          <pre>{JSON.stringify(part.input, null, 2)}</pre>
          <button type="button" onClick={() => onRespond(part.approval.id, true)}>
            Aprobar
          </button>
          <button type="button" onClick={() => onRespond(part.approval.id, false)}>
            Rechazar
          </button>
        </section>
      );
    case "approval-responded":
      return <p role="status">{part.approval.approved ? "Aprobada: ejecutando…" : "Rechazada"}</p>;
    case "output-available":
      return <p role="status">Hecho: {name}</p>;
    case "output-denied":
      return <p role="status">Acción rechazada: {name}</p>;
    case "output-error":
      return <p role="alert">Error: {part.errorText}</p>;
    default:
      return null;
  }
}
`,
  },
  hints: [
    "El nombre de la herramienta es part.type.slice('tool-'.length).",
    "Un switch sobre part.state con un default que devuelve null deja fuera los estados que no piden decisión.",
    "Los botones llaman a onRespond(part.approval.id, true) y onRespond(part.approval.id, false); ellos no cambian el estado: lo hace el padre.",
  ],
};

const puertaDeAprobacion: ExerciseDef = {
  id: "ai-hitl-puerta-de-aprobacion",
  title: "La puerta de aprobación del servidor",
  language: "ts",
  concepts: ["ai.human-in-the-loop"],
  instructions:
    "El historial de la conversación lo manda el cliente en cada petición, así que una aprobación solo vale si el servidor puede reconocerla como suya. Implementa createApprovalGate({ secret, sign, policy }) con dos métodos. `policy(call)` devuelve 'auto', 'user-approval' o 'denied'; `sign(secret, payload)` devuelve una firma como string (en la vida real sería un HMAC y la comparación de firmas se haría en tiempo constante, por ejemplo con `crypto.timingSafeEqual`; aquí la inyecta el test y se compara con `!==`: simplificación). El payload de una llamada es [toolCallId, toolName, stable(input)].join('|'), donde stable serializa el input con las claves de los objetos ordenadas (a nivel profundo). request(call): con 'auto' devuelve { type: 'auto' }; con 'denied', { type: 'denied' }; con 'user-approval', { type: 'user-approval', approvalId: 'ap-' + toolCallId, signature: sign(secret, payload) }. verify(call, response?) devuelve { ok: true } o { ok: false, reason }: con política 'auto' siempre ok; con 'denied' falla con 'policy-denied' aunque la respuesta venga aprobada y firmada; con 'user-approval' falla con 'not-approved' si no hay respuesta o response.approved no es true, con 'missing-signature' si no trae firma y con 'invalid-signature' si la firma no coincide con la que sign(secret, payload) calcula ahora para ESA llamada (mismo id, mismo nombre y mismo input). La política se evalúa de nuevo en verify con la llamada que llega, no con lo que diga el cliente.",
  starter: {
    "/gate.ts": `export type Call = { toolCallId: string; toolName: string; input: unknown };
export type Policy = "auto" | "user-approval" | "denied";
export type ApprovalResponse = { approved: boolean; signature?: string };

export function createApprovalGate(options: {
  secret: string;
  sign: (secret: string, payload: string) => string;
  policy: (call: Call) => Policy;
}) {
  return {
    request(call: Call) {
      return { type: "auto" as const };
    },
    verify(call: Call, response?: ApprovalResponse) {
      // Por ahora acepta cualquier cosa.
      return { ok: true as const };
    },
  };
}
`,
  },
  tests: {
    "/gate.test.ts": `import { createApprovalGate } from "./gate";

// Firma de juguete determinista para el test (no es criptografía)
function sign(secret: string, payload: string): string {
  let h = 5381;
  for (const ch of secret + "::" + payload) h = (h * 33 + ch.charCodeAt(0)) % 1000000007;
  return "sig-" + h;
}

const policy = (call: { toolName: string; input: any }) => {
  if (call.toolName === "deleteAll") return "denied" as const;
  if (call.toolName === "archiveTask" || call.toolName === "moveTask") return "user-approval" as const;
  return "auto" as const;
};

const gate = createApprovalGate({ secret: "s1", sign, policy });
const archive = { toolCallId: "c1", toolName: "archiveTask", input: { id: 7, why: "hecha" } };

describe("request", () => {
  test("las acciones de lectura pasan solas", () => {
    expect(gate.request({ toolCallId: "c2", toolName: "getTasks", input: {} })).toEqual({ type: "auto" });
  });

  test("las acciones delicadas piden aprobación con una firma ligada a la llamada", () => {
    const req = gate.request(archive);
    expect(req).toEqual({
      type: "user-approval",
      approvalId: "ap-c1",
      signature: sign("s1", 'c1|archiveTask|{"id":7,"why":"hecha"}'),
    });
  });

  test("las acciones prohibidas se deniegan sin preguntar", () => {
    expect(gate.request({ toolCallId: "c3", toolName: "deleteAll", input: {} })).toEqual({ type: "denied" });
  });

  test("el orden de las claves del input no cambia la firma", () => {
    const a = gate.request({ ...archive, input: { id: 7, why: "hecha" } });
    const b = gate.request({ ...archive, input: { why: "hecha", id: 7 } });
    expect(a).toEqual(b);
  });
});

describe("verify", () => {
  const signature = (gate.request(archive) as { signature: string }).signature;

  test("una aprobación firmada de la misma llamada se acepta", () => {
    expect(gate.verify(archive, { approved: true, signature })).toEqual({ ok: true });
  });

  test("sin respuesta o con un rechazo no se ejecuta", () => {
    expect(gate.verify(archive)).toEqual({ ok: false, reason: "not-approved" });
    expect(gate.verify(archive, { approved: false, signature })).toEqual({ ok: false, reason: "not-approved" });
  });

  test("sin firma o con una firma falsa no se ejecuta", () => {
    expect(gate.verify(archive, { approved: true })).toEqual({ ok: false, reason: "missing-signature" });
    expect(gate.verify(archive, { approved: true, signature: "sig-1" })).toEqual({
      ok: false,
      reason: "invalid-signature",
    });
  });

  test("cambiar el input, el id o el nombre invalida la aprobación", () => {
    const resp = { approved: true, signature };
    expect(gate.verify({ ...archive, input: { id: 8, why: "hecha" } }, resp)).toEqual({
      ok: false,
      reason: "invalid-signature",
    });
    expect(gate.verify({ ...archive, toolCallId: "c9" }, resp)).toEqual({ ok: false, reason: "invalid-signature" });
    expect(gate.verify({ ...archive, toolName: "moveTask" }, resp)).toEqual({ ok: false, reason: "invalid-signature" });
  });

  test("otro secreto no reconoce la firma", () => {
    const other = createApprovalGate({ secret: "s2", sign, policy });
    expect(other.verify(archive, { approved: true, signature })).toEqual({
      ok: false,
      reason: "invalid-signature",
    });
  });

  test("una política 'denied' gana aunque el cliente mande una aprobación firmada", () => {
    const call = { toolCallId: "c4", toolName: "deleteAll", input: {} };
    const forged = { approved: true, signature: sign("s1", 'c4|deleteAll|{}') };
    expect(gate.verify(call, forged)).toEqual({ ok: false, reason: "policy-denied" });
  });

  test("las acciones automáticas no necesitan respuesta", () => {
    expect(gate.verify({ toolCallId: "c5", toolName: "getTasks", input: {} })).toEqual({ ok: true });
  });
});
`,
  },
  solution: {
    "/gate.ts": `export type Call = { toolCallId: string; toolName: string; input: unknown };
export type Policy = "auto" | "user-approval" | "denied";
export type ApprovalResponse = { approved: boolean; signature?: string };

function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return (
      "{" +
      Object.keys(record)
        .sort()
        .map((key) => JSON.stringify(key) + ":" + stable(record[key]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value) ?? "undefined";
}

const payload = (call: Call) => [call.toolCallId, call.toolName, stable(call.input)].join("|");

export function createApprovalGate(options: {
  secret: string;
  sign: (secret: string, payload: string) => string;
  policy: (call: Call) => Policy;
}) {
  return {
    request(call: Call) {
      const policy = options.policy(call);
      if (policy === "auto") return { type: "auto" as const };
      if (policy === "denied") return { type: "denied" as const };
      return {
        type: "user-approval" as const,
        approvalId: "ap-" + call.toolCallId,
        signature: options.sign(options.secret, payload(call)),
      };
    },
    verify(call: Call, response?: ApprovalResponse):
      | { ok: true }
      | { ok: false; reason: "policy-denied" | "not-approved" | "missing-signature" | "invalid-signature" } {
      const policy = options.policy(call);
      if (policy === "auto") return { ok: true };
      if (policy === "denied") return { ok: false, reason: "policy-denied" };
      if (!response || response.approved !== true) return { ok: false, reason: "not-approved" };
      if (!response.signature) return { ok: false, reason: "missing-signature" };
      if (response.signature !== options.sign(options.secret, payload(call))) {
        return { ok: false, reason: "invalid-signature" };
      }
      return { ok: true };
    },
  };
}
`,
  },
  hints: [
    "Calcula siempre la firma esperada con los datos de la llamada que llega ahora, nunca con lo que traiga la respuesta.",
    "stable(input) es una serialización con las claves ordenadas, igual que en el ejercicio del detector de atascos.",
    "El orden de las comprobaciones en verify es: política, aprobación, firma presente, firma válida.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  bucleConPresupuesto,
  detectorDeAtascos,
  tarjetaDeAprobacion,
  puertaDeAprobacion,
];
