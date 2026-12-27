import type { ExerciseDef } from "@/content/types";

const bucleDeMensajes: ExerciseDef = {
  id: "ai-tool-use-bucle-de-mensajes",
  title: "El ciclo tool_use / tool_result",
  concepts: ["ai.tool-use"],
  instructions:
    "Implementa runToolLoop(callModel, tools, userText, { maxSteps = 8 }). Modelas el ciclo de la Messages API de Anthropic con un modelo simulado (simplificación: no hay red ni esquemas de entrada). `callModel(messages)` devuelve una promesa de { stop_reason, content }, donde content es un array de bloques { type: 'text', text } o { type: 'tool_use', id, name, input }. `tools` es un objeto nombre -> función asíncrona (input) => resultado. Empieza con messages = [{ role: 'user', content: userText }]. Después de cada respuesta del modelo añade { role: 'assistant', content } con el content SIN modificar. Si stop_reason no es 'tool_use', termina y devuelve { messages, text, steps }, donde text une los bloques de texto de la última respuesta y steps es el número de llamadas al modelo. Si es 'tool_use', ejecuta cada bloque tool_use en orden y añade UN solo mensaje { role: 'user', content: [...] } con un bloque { type: 'tool_result', tool_use_id, content } por cada tool_use, en el mismo orden. `content` es el resultado si ya es un string o su JSON.stringify si no. Busca la herramienta solo entre las propiedades propias de `tools` (el modelo podría pedir 'constructor' o 'toString'). Si la herramienta no existe, el resultado es { type: 'tool_result', tool_use_id, content: 'Herramienta desconocida: <nombre>', is_error: true }; si lanza, content es el mensaje del error y is_error es true. Los resultados correctos NO llevan la propiedad is_error. Si tras maxSteps llamadas al modelo la última respuesta sigue siendo 'tool_use', lanza un Error cuyo mensaje contenga 'Máximo de pasos' sin ejecutar las herramientas de esa última respuesta.",
  starter: {
    "/loop.js": `function textOf(content) {
  return content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
}

export async function runToolLoop(callModel, tools, userText, { maxSteps = 8 } = {}) {
  const messages = [{ role: "user", content: userText }];
  const response = await callModel(messages);
  messages.push({ role: "assistant", content: response.content });
  // Por ahora ignora las herramientas: ejecútalas y devuelve el resultado al modelo.
  return { messages, text: textOf(response.content), steps: 1 };
}
`,
  },
  tests: {
    "/loop.test.js": `import { runToolLoop } from "./loop";

function scripted(responses) {
  const seen = [];
  let i = 0;
  const callModel = async (messages) => {
    seen.push(JSON.parse(JSON.stringify(messages)));
    return responses[Math.min(i++, responses.length - 1)];
  };
  return { callModel, seen };
}

const use = (id, name, input) => ({ type: "tool_use", id, name, input });
const toolUse = (...blocks) => ({ stop_reason: "tool_use", content: blocks });
const done = (text) => ({ stop_reason: "end_turn", content: [{ type: "text", text }] });

describe("runToolLoop", () => {
  test("sin herramientas: una sola llamada al modelo", async () => {
    const { callModel } = scripted([done("Hola")]);
    const r = await runToolLoop(callModel, {}, "Hola");
    expect(r.text).toBe("Hola");
    expect(r.steps).toBe(1);
    expect(r.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
  });

  test("ejecuta la herramienta y devuelve el resultado en un mensaje user", async () => {
    const { callModel, seen } = scripted([
      {
        stop_reason: "tool_use",
        content: [{ type: "text", text: "Miro." }, use("toolu_1", "get_task", { id: 7 })],
      },
      done("La tarea 7 está en curso."),
    ]);
    const tools = { get_task: async ({ id }) => ({ id, status: "doing" }) };
    const r = await runToolLoop(callModel, tools, "¿Cómo va la 7?");
    expect(r.steps).toBe(2);
    expect(r.text).toBe("La tarea 7 está en curso.");
    expect(r.messages.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant"]);
    // El content del assistant se conserva tal cual (incluido el texto previo)
    expect(r.messages[1].content).toEqual([
      { type: "text", text: "Miro." },
      use("toolu_1", "get_task", { id: 7 }),
    ]);
    expect(r.messages[2].content).toEqual([
      { type: "tool_result", tool_use_id: "toolu_1", content: '{"id":7,"status":"doing"}' },
    ]);
    // El modelo recibe user, assistant, user en la segunda llamada
    expect(seen[1].map((m) => m.role)).toEqual(["user", "assistant", "user"]);
  });

  test("varias llamadas en una respuesta: un solo mensaje user con un tool_result por llamada, en orden", async () => {
    const { callModel } = scripted([
      toolUse(use("a", "get_task", { id: 1 }), use("b", "get_task", { id: 2 })),
      done("ok"),
    ]);
    const r = await runToolLoop(callModel, { get_task: async ({ id }) => "tarea " + id }, "x");
    expect(r.messages).toHaveLength(4);
    expect(r.messages[2].content).toEqual([
      { type: "tool_result", tool_use_id: "a", content: "tarea 1" },
      { type: "tool_result", tool_use_id: "b", content: "tarea 2" },
    ]);
  });

  test("un string se envía tal cual, sin volver a codificarlo", async () => {
    const { callModel } = scripted([toolUse(use("a", "t", {})), done("ok")]);
    const r = await runToolLoop(callModel, { t: async () => "texto plano" }, "x");
    expect(r.messages[2].content[0].content).toBe("texto plano");
  });

  test("si la herramienta lanza, el resultado lleva is_error y el bucle continúa", async () => {
    const { callModel } = scripted([toolUse(use("a", "move", { id: 9 })), done("No he podido.")]);
    const tools = {
      move: async () => {
        throw new Error("La tarea 9 no existe");
      },
    };
    const r = await runToolLoop(callModel, tools, "x");
    expect(r.messages[2].content).toEqual([
      { type: "tool_result", tool_use_id: "a", content: "La tarea 9 no existe", is_error: true },
    ]);
    expect(r.text).toBe("No he podido.");
  });

  test("los nombres heredados de Object ('constructor') tampoco son herramientas", async () => {
    const { callModel } = scripted([toolUse(use("a", "constructor", {})), done("vale")]);
    const r = await runToolLoop(callModel, {}, "x");
    expect(r.messages[2].content).toEqual([
      {
        type: "tool_result",
        tool_use_id: "a",
        content: "Herramienta desconocida: constructor",
        is_error: true,
      },
    ]);
  });

  test("una herramienta desconocida se responde con is_error, no se lanza", async () => {
    const { callModel } = scripted([toolUse(use("a", "borrar_todo", {})), done("vale")]);
    const r = await runToolLoop(callModel, {}, "x");
    expect(r.messages[2].content).toEqual([
      {
        type: "tool_result",
        tool_use_id: "a",
        content: "Herramienta desconocida: borrar_todo",
        is_error: true,
      },
    ]);
  });

  test("los resultados correctos no llevan la propiedad is_error", async () => {
    const { callModel } = scripted([toolUse(use("a", "t", {})), done("ok")]);
    const r = await runToolLoop(callModel, { t: async () => 1 }, "x");
    expect(r.messages[2].content[0]).not.toHaveProperty("is_error");
  });

  test("un fallo de una llamada no impide responder a las demás", async () => {
    const { callModel } = scripted([
      toolUse(use("a", "ok", {}), use("b", "falla", {}), use("c", "ok", {})),
      done("fin"),
    ]);
    const tools = {
      ok: async () => "bien",
      falla: async () => {
        throw new Error("mal");
      },
    };
    const r = await runToolLoop(callModel, tools, "x");
    expect(r.messages[2].content.map((b) => [b.tool_use_id, b.is_error === true])).toEqual([
      ["a", false],
      ["b", true],
      ["c", false],
    ]);
  });

  test("maxSteps: lanza sin ejecutar las herramientas de la última respuesta", async () => {
    const { callModel, seen } = scripted([toolUse(use("a", "t", {}))]);
    let ejecuciones = 0;
    const tools = {
      t: async () => {
        ejecuciones++;
        return "x";
      },
    };
    await expect(runToolLoop(callModel, tools, "x", { maxSteps: 2 })).rejects.toThrow(
      "Máximo de pasos",
    );
    expect(seen).toHaveLength(2);
    expect(ejecuciones).toBe(1);
  });
});
`,
  },
  solution: {
    "/loop.js": `function textOf(content) {
  return content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
}

async function runOne(tools, block) {
  const tool = Object.hasOwn(tools, block.name) ? tools[block.name] : undefined;
  if (typeof tool !== "function") {
    return {
      type: "tool_result",
      tool_use_id: block.id,
      content: "Herramienta desconocida: " + block.name,
      is_error: true,
    };
  }
  try {
    const result = await tool(block.input);
    return {
      type: "tool_result",
      tool_use_id: block.id,
      content: typeof result === "string" ? result : JSON.stringify(result),
    };
  } catch (error) {
    return { type: "tool_result", tool_use_id: block.id, content: error.message, is_error: true };
  }
}

export async function runToolLoop(callModel, tools, userText, { maxSteps = 8 } = {}) {
  const messages = [{ role: "user", content: userText }];
  let steps = 0;
  while (true) {
    const response = await callModel(messages);
    steps++;
    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason !== "tool_use") {
      return { messages, text: textOf(response.content), steps };
    }
    if (steps >= maxSteps) {
      throw new Error("Máximo de pasos (" + maxSteps + ") alcanzado");
    }
    const results = [];
    for (const block of response.content) {
      if (block.type === "tool_use") results.push(await runOne(tools, block));
    }
    messages.push({ role: "user", content: results });
  }
}
`,
  },
  hints: [
    "El bucle es un while: llama al modelo, guarda su respuesta y, si stop_reason es 'tool_use', construye los resultados y vuelve a llamar.",
    "Una función auxiliar que recibe un bloque tool_use y devuelve el bloque tool_result (con try/catch) simplifica el bucle.",
    "Comprueba maxSteps después de guardar la respuesta del modelo y antes de ejecutar sus herramientas.",
  ],
};

const tiposDeBloques: ExerciseDef = {
  id: "ai-tool-use-tipos-de-bloques",
  title: "Tipos para los bloques de la conversación",
  language: "ts",
  concepts: ["ai.tool-use"],
  instructions:
    "En /blocks.ts los tipos están como `any`, así que el compilador no detecta ningún error. Escribe los tipos de los bloques de la Messages API: TextBlock { type: 'text'; text: string }, ToolUseBlock { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> } y ToolResultBlock { type: 'tool_result'; tool_use_id: string; content?: string; is_error?: boolean }. AssistantBlock es TextBlock | ToolUseBlock y UserBlock es TextBlock | ToolResultBlock. Implementa isToolUse (un type guard sobre AssistantBlock) y resultFor(use, content, isError = false), que devuelve un ToolResultBlock con tool_use_id igual al id del uso y, solo si isError es true, is_error: true (si no, la propiedad no existe). Está prohibido usar `any`. Los tests comprueban con el compilador real que un tool_result sin tool_use_id, un tool_result dentro de AssistantBlock o un is_error que no sea booleano dan error, y que isToolUse estrecha el tipo.",
  starter: {
    "/blocks.ts": `export type TextBlock = any;
export type ToolUseBlock = any;
export type ToolResultBlock = any;
export type AssistantBlock = any;
export type UserBlock = any;

export function isToolUse(block: AssistantBlock): boolean {
  return block.type === "tool_use";
}

export function resultFor(use: ToolUseBlock, content: string, isError = false): ToolResultBlock {
  return { type: "tool_result", tool_use_id: use.id, content, is_error: isError };
}
`,
  },
  tests: {
    "/blocks.test.ts": `import { isToolUse, resultFor } from "./blocks";

const IMPORT = 'import type { AssistantBlock, ToolResultBlock, ToolUseBlock, UserBlock } from "./blocks";\\n';
const withBlocks = (body: string) => ({ ...studentFiles(), "/consumer.ts": IMPORT + body });

describe("ejecución", () => {
  test("resultFor enlaza el resultado con el uso por id", () => {
    const use = { type: "tool_use", id: "toolu_1", name: "get_task", input: { id: 7 } } as const;
    expect(resultFor({ ...use, input: { id: 7 } }, "ok")).toEqual({
      type: "tool_result",
      tool_use_id: "toolu_1",
      content: "ok",
    });
  });

  test("is_error solo existe cuando es true", () => {
    const use = { type: "tool_use", id: "x", name: "n", input: {} } as const;
    expect(resultFor({ ...use, input: {} }, "fallo", true)).toEqual({
      type: "tool_result",
      tool_use_id: "x",
      content: "fallo",
      is_error: true,
    });
    expect(resultFor({ ...use, input: {} }, "bien")).not.toHaveProperty("is_error");
  });

  test("isToolUse distingue los bloques", () => {
    expect(isToolUse({ type: "text", text: "hola" })).toBe(false);
    expect(isToolUse({ type: "tool_use", id: "a", name: "n", input: {} })).toBe(true);
  });
});

describe("tipos", () => {
  test("el archivo no usa any y compila con noImplicitAny", async () => {
    const source = studentFiles()["/blocks.ts"];
    expect(source).not.toMatch(/\\bany\\b/);
    await expectNoTypeErrors(studentFiles(), { noImplicitAny: true });
  });

  test("un uso correcto compila", async () => {
    await expectNoTypeErrors(
      withBlocks(\`
const a: AssistantBlock[] = [
  { type: "text", text: "Miro" },
  { type: "tool_use", id: "t1", name: "get_task", input: { id: 7 } },
];
const u: UserBlock[] = [{ type: "tool_result", tool_use_id: "t1", content: "ok", is_error: false }];
const empty: ToolResultBlock = { type: "tool_result", tool_use_id: "t2" };
export { a, u, empty };
\`),
    );
  });

  test("un tool_result sin tool_use_id es un error", async () => {
    const found = await diagnostics(
      withBlocks('const r: ToolResultBlock = { type: "tool_result", content: "x" }; export { r };'),
    );
    expect(found.length).toBeGreaterThan(0);
    expect(found.some((d) => d.file.endsWith("consumer.ts"))).toBe(true);
  });

  test("un tool_result no cabe en AssistantBlock (TS2322)", async () => {
    await expectTypeError(
      withBlocks('const b: AssistantBlock = { type: "tool_result", tool_use_id: "1" }; export { b };'),
      2322,
    );
  });

  test("un tool_use no cabe en UserBlock (TS2322)", async () => {
    await expectTypeError(
      withBlocks('const b: UserBlock = { type: "tool_use", id: "1", name: "n", input: {} }; export { b };'),
      2322,
    );
  });

  test("is_error debe ser booleano (TS2322)", async () => {
    await expectTypeError(
      withBlocks('const r: ToolResultBlock = { type: "tool_result", tool_use_id: "1", is_error: "si" }; export { r };'),
      2322,
    );
  });

  test("input es un objeto, no un string (TS2322)", async () => {
    await expectTypeError(
      withBlocks('const b: ToolUseBlock = { type: "tool_use", id: "1", name: "n", input: "{}" }; export { b };'),
      2322,
    );
  });

  test("isToolUse estrecha el tipo y sin él no se puede leer name (TS2339)", async () => {
    await expectNoTypeErrors(
      withBlocks(\`
import { isToolUse } from "./blocks";
export function nombres(blocks: AssistantBlock[]): string[] {
  return blocks.filter(isToolUse).map((b) => b.name);
}
export function uno(b: AssistantBlock): string {
  return isToolUse(b) ? b.name : b.text;
}
\`),
    );
    await expectTypeError(
      withBlocks("export const n = (b: AssistantBlock) => b.name;"),
      2339,
    );
  });
});
`,
  },
  solution: {
    "/blocks.ts": `export type TextBlock = { type: "text"; text: string };
export type ToolUseBlock = {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
};
export type ToolResultBlock = {
  type: "tool_result";
  tool_use_id: string;
  content?: string;
  is_error?: boolean;
};
export type AssistantBlock = TextBlock | ToolUseBlock;
export type UserBlock = TextBlock | ToolResultBlock;

export function isToolUse(block: AssistantBlock): block is ToolUseBlock {
  return block.type === "tool_use";
}

export function resultFor(use: ToolUseBlock, content: string, isError = false): ToolResultBlock {
  const result: ToolResultBlock = { type: "tool_result", tool_use_id: use.id, content };
  if (isError) result.is_error = true;
  return result;
}
`,
  },
  hints: [
    "Cada bloque es un objeto con una propiedad `type` literal: eso hace que la unión sea discriminada.",
    "content e is_error son opcionales en ToolResultBlock (con `?`); tool_use_id no.",
    "Para que filter(isToolUse) devuelva ToolUseBlock[], la función necesita un predicado de tipo: `block is ToolUseBlock`.",
  ],
};

const registroDeComponentes: ExerciseDef = {
  id: "ai-generative-ui-registro-de-componentes",
  title: "Un componente por herramienta",
  language: "tsx",
  concepts: ["ai.generative-ui"],
  instructions:
    "Los mensajes del chat llegan como { id, role, parts }. Cada parte es { type: 'text', text } o una herramienta { type: 'tool-<nombre>', toolCallId, state, input?, output?, errorText? }. Implementa en /toolparts.tsx ToolPart({ part, registry }) y MessageView({ message, registry }). `registry` mapea nombre de herramienta a { Pending?, Done }, dos componentes de React: Pending recibe { input } y Done recibe { output }. ToolPart: si el nombre (lo que sigue a 'tool-') no está entre las propiedades propias del registro (ni siquiera 'constructor'), renderiza <p className='tool-unknown'>Herramienta no disponible: NOMBRE</p>; con state 'input-streaming' o 'input-available' renderiza <Pending input={part.input} />, o <p className='tool-pending'>Cargando…</p> si ese registro no tiene Pending; con 'output-available' renderiza <Done output={part.output} />; con 'output-error' renderiza <p role='alert'>Error: TEXTO</p>; con cualquier otro estado no renderiza nada. MessageView envuelve las partes en <div className={'message message-' + message.role}> y renderiza cada parte de texto como <p>, cada parte de herramienta con ToolPart usando toolCallId como key, e ignora cualquier otro tipo de parte. Simplificación: estos objetos modelan los UIMessage del AI SDK, pero no se importa ninguna librería.",
  starter: {
    "/toolparts.tsx": `export function ToolPart({ part, registry }) {
  return <pre>{JSON.stringify(part)}</pre>;
}

export function MessageView({ message, registry }) {
  return (
    <div className={"message message-" + message.role}>
      {message.parts.map((part, index) => (
        <pre key={index}>{JSON.stringify(part)}</pre>
      ))}
    </div>
  );
}
`,
  },
  tests: {
    "/toolparts.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { MessageView, ToolPart } from "./toolparts";

const registry = {
  getTasks: {
    Pending: ({ input }) => <p>Buscando {input?.status ?? "tareas"}…</p>,
    Done: ({ output }) => (
      <ul>
        {output.tasks.map((t) => (
          <li key={t.id}>{t.title}</li>
        ))}
      </ul>
    ),
  },
  stats: {
    Done: ({ output }) => <b>{output.total} tareas</b>,
  },
};

const html = (part) => renderToStaticMarkup(<ToolPart part={part} registry={registry} />);

describe("ToolPart", () => {
  test("output-available renderiza el componente Done con el output", () => {
    expect(
      html({
        type: "tool-getTasks",
        toolCallId: "c1",
        state: "output-available",
        input: { status: "todo" },
        output: { tasks: [{ id: 1, title: "Migrar a Next 16" }, { id: 2, title: "Revisar PR" }] },
      }),
    ).toBe("<ul><li>Migrar a Next 16</li><li>Revisar PR</li></ul>");
  });

  test("input-streaming e input-available usan Pending, aunque input aún no exista", () => {
    expect(html({ type: "tool-getTasks", toolCallId: "c1", state: "input-streaming" })).toBe(
      "<p>Buscando tareas…</p>",
    );
    expect(
      html({ type: "tool-getTasks", toolCallId: "c1", state: "input-available", input: { status: "doing" } }),
    ).toBe("<p>Buscando doing…</p>");
  });

  test("sin Pending se muestra un marcador por defecto", () => {
    expect(html({ type: "tool-stats", toolCallId: "c2", state: "input-available", input: {} })).toBe(
      '<p class="tool-pending">Cargando…</p>',
    );
    expect(
      html({ type: "tool-stats", toolCallId: "c2", state: "output-available", input: {}, output: { total: 3 } }),
    ).toBe("<b>3 tareas</b>");
  });

  test("output-error muestra un aviso accesible con el texto", () => {
    expect(
      html({ type: "tool-getTasks", toolCallId: "c1", state: "output-error", input: {}, errorText: "Sin permiso" }),
    ).toBe('<p role="alert">Error: Sin permiso</p>');
  });

  test("una herramienta que no está en el registro no rompe la página", () => {
    expect(html({ type: "tool-borrarTodo", toolCallId: "c3", state: "output-available", output: {} })).toBe(
      '<p class="tool-unknown">Herramienta no disponible: borrarTodo</p>',
    );
  });

  test("los nombres heredados de Object ('constructor') tampoco están en el registro", () => {
    expect(html({ type: "tool-constructor", toolCallId: "c4", state: "output-available", output: {} })).toBe(
      '<p class="tool-unknown">Herramienta no disponible: constructor</p>',
    );
  });

  test("los estados que aún no sabes pintar no renderizan nada", () => {
    expect(html({ type: "tool-getTasks", toolCallId: "c1", state: "approval-requested", input: {} })).toBe("");
  });
});

describe("MessageView", () => {
  test("respeta el orden de las partes y descarta las desconocidas", () => {
    const message = {
      id: "m1",
      role: "assistant",
      parts: [
        { type: "step-start" },
        { type: "text", text: "Esto tienes pendiente:" },
        {
          type: "tool-getTasks",
          toolCallId: "c1",
          state: "output-available",
          input: {},
          output: { tasks: [{ id: 1, title: "Migrar" }] },
        },
        { type: "text", text: "¿Algo más?" },
      ],
    };
    expect(renderToStaticMarkup(<MessageView message={message} registry={registry} />)).toBe(
      '<div class="message message-assistant"><p>Esto tienes pendiente:</p><ul><li>Migrar</li></ul><p>¿Algo más?</p></div>',
    );
  });

  test("la parte de herramienta se identifica por toolCallId: al llegar texto antes, no se recrea", async () => {
    const tool = {
      type: "tool-getTasks",
      toolCallId: "c1",
      state: "output-available",
      input: {},
      output: { tasks: [{ id: 1, title: "Migrar" }] },
    };
    const before = { id: "m", role: "assistant", parts: [tool] };
    const view = await render(<MessageView message={before} registry={registry} />);
    const lista = view.query("ul");
    expect(lista).not.toBeNull();
    const after = { ...before, parts: [{ type: "text", text: "Mira:" }, tool] };
    await view.rerender(<MessageView message={after} registry={registry} />);
    expect(view.query("ul")).toBe(lista);
  });

  test("el rol va en la clase", () => {
    const out = renderToStaticMarkup(
      <MessageView message={{ id: "u", role: "user", parts: [{ type: "text", text: "Hola" }] }} registry={registry} />,
    );
    expect(out).toBe('<div class="message message-user"><p>Hola</p></div>');
  });
});
`,
  },
  solution: {
    "/toolparts.tsx": `export function ToolPart({ part, registry }) {
  const name = part.type.slice("tool-".length);
  const entry = Object.hasOwn(registry, name) ? registry[name] : undefined;
  if (!entry) return <p className="tool-unknown">Herramienta no disponible: {name}</p>;
  switch (part.state) {
    case "input-streaming":
    case "input-available": {
      const Pending = entry.Pending;
      return Pending ? <Pending input={part.input} /> : <p className="tool-pending">Cargando…</p>;
    }
    case "output-available": {
      const Done = entry.Done;
      return <Done output={part.output} />;
    }
    case "output-error":
      return <p role="alert">Error: {part.errorText}</p>;
    default:
      return null;
  }
}

export function MessageView({ message, registry }) {
  return (
    <div className={"message message-" + message.role}>
      {message.parts.map((part, index) => {
        if (part.type === "text") return <p key={index}>{part.text}</p>;
        if (part.type.startsWith("tool-")) {
          return <ToolPart key={part.toolCallId} part={part} registry={registry} />;
        }
        return null;
      })}
    </div>
  );
}
`,
  },
  hints: [
    "El nombre de la herramienta es part.type.slice('tool-'.length) y sirve para buscar en el registro.",
    "Un switch sobre part.state con un default que devuelve null cubre los estados que no pintas todavía.",
    "Para usar un componente guardado en una variable, ponla en mayúscula: const Done = entry.Done y luego <Done />.",
  ],
};

const reductorDeStream: ExerciseDef = {
  id: "ai-generative-ui-reductor-de-stream",
  title: "Construir las partes a medida que llega el stream",
  concepts: ["ai.generative-ui"],
  instructions:
    "El servidor envía chunks y el cliente los va aplicando para tener siempre una lista de partes que React pueda pintar. Implementa applyChunk(parts, chunk), que devuelve la nueva lista SIN modificar la anterior ni sus objetos. Chunks: { type: 'text-delta', id, delta } añade texto a la parte { type: 'text', id, text } con ese id (créala si no existe, al final de la lista); { type: 'tool-input-start', toolCallId, toolName } añade { type: 'tool-' + toolName, toolCallId, state: 'input-streaming', inputText: '' }; { type: 'tool-input-delta', toolCallId, inputTextDelta } concatena a inputText; { type: 'tool-input-available', toolCallId, input } pasa a state 'input-available', guarda input y elimina inputText; { type: 'tool-output-available', toolCallId, output } pasa a 'output-available' y guarda output; { type: 'tool-output-error', toolCallId, errorText } pasa a 'output-error' y guarda errorText. Cualquier otro chunk (start, start-step, finish…) o un toolCallId desconocido devuelve la MISMA lista (misma referencia). Las partes que no cambian conservan su identidad, para que React no tenga que repintarlas. Simplificación: los nombres de los chunks siguen el flujo de mensajes de interfaz del AI SDK, pero aquí no se parsea JSON parcial: input solo existe cuando llega tool-input-available.",
  starter: {
    "/stream.js": `export function applyChunk(parts, chunk) {
  // Solo entiende el texto; ignora todo lo demás.
  if (chunk.type === "text-delta") {
    return [...parts, { type: "text", id: chunk.id, text: chunk.delta }];
  }
  return parts;
}
`,
  },
  tests: {
    "/stream.test.js": `import { applyChunk } from "./stream";

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

function fold(chunks) {
  let parts = [];
  for (const chunk of chunks) parts = applyChunk(deepFreeze(parts), chunk);
  return parts;
}

// Mismos chunks que emite el AI SDK para una herramienta que sale bien y un texto posterior
const flujo = [
  { type: "start" },
  { type: "start-step" },
  { type: "tool-input-start", toolCallId: "c1", toolName: "getTasks", dynamic: false },
  { type: "tool-input-delta", toolCallId: "c1", inputTextDelta: '{"status":' },
  { type: "tool-input-delta", toolCallId: "c1", inputTextDelta: '"todo"}' },
  { type: "tool-input-available", toolCallId: "c1", toolName: "getTasks", input: { status: "todo" } },
  { type: "tool-output-available", toolCallId: "c1", output: { total: 2 }, dynamic: false },
  { type: "finish-step" },
  { type: "start-step" },
  { type: "text-delta", id: "a", delta: "Tienes " },
  { type: "text-delta", id: "a", delta: "2." },
  { type: "finish-step" },
  { type: "finish", finishReason: "stop" },
];

describe("applyChunk", () => {
  test("el flujo completo termina con la herramienta resuelta y el texto", () => {
    expect(fold(flujo)).toEqual([
      {
        type: "tool-getTasks",
        toolCallId: "c1",
        state: "output-available",
        input: { status: "todo" },
        output: { total: 2 },
      },
      { type: "text", id: "a", text: "Tienes 2." },
    ]);
  });

  test("durante el streaming de la entrada se acumula inputText", () => {
    expect(fold(flujo.slice(0, 5))).toEqual([
      { type: "tool-getTasks", toolCallId: "c1", state: "input-streaming", inputText: '{"status":"todo"}' },
    ]);
  });

  test("input-available guarda el input y elimina inputText", () => {
    const [part] = fold(flujo.slice(0, 6));
    expect(part.state).toBe("input-available");
    expect(part.input).toEqual({ status: "todo" });
    expect(part).not.toHaveProperty("inputText");
  });

  test("un error de la herramienta deja la parte en output-error", () => {
    const chunks = [
      { type: "tool-input-start", toolCallId: "c9", toolName: "move" },
      { type: "tool-input-available", toolCallId: "c9", input: { id: 3 } },
      { type: "tool-output-error", toolCallId: "c9", errorText: "Error: no existe" },
    ];
    expect(fold(chunks)).toEqual([
      { type: "tool-move", toolCallId: "c9", state: "output-error", input: { id: 3 }, errorText: "Error: no existe" },
    ]);
  });

  test("no modifica la lista anterior ni sus partes (están congeladas)", () => {
    const before = deepFreeze([{ type: "text", id: "a", text: "Hola" }]);
    const after = applyChunk(before, { type: "text-delta", id: "a", delta: " mundo" });
    expect(after).not.toBe(before);
    expect(before[0].text).toBe("Hola");
    expect(after[0].text).toBe("Hola mundo");
  });

  test("las partes que no cambian conservan su identidad", () => {
    const parts = fold(flujo.slice(0, 7));
    const next = applyChunk(parts, { type: "text-delta", id: "a", delta: "Hola" });
    expect(next[0]).toBe(parts[0]);
    expect(next).toHaveLength(2);
  });

  test("al actualizar una herramienta, las demás partes siguen siendo los mismos objetos", () => {
    const parts = [
      { type: "text", id: "a", text: "Hola" },
      { type: "tool-getTasks", toolCallId: "x", state: "input-available", input: {} },
      { type: "tool-stats", toolCallId: "y", state: "input-available", input: {} },
    ];
    const next = applyChunk(parts, { type: "tool-output-available", toolCallId: "y", output: 1 });
    expect(next[0]).toBe(parts[0]);
    expect(next[1]).toBe(parts[1]);
    expect(next[2]).not.toBe(parts[2]);
    expect(next[2].state).toBe("output-available");
  });

  test("varias herramientas a la vez se actualizan por toolCallId", () => {
    const chunks = [
      { type: "tool-input-start", toolCallId: "x", toolName: "a" },
      { type: "tool-input-start", toolCallId: "y", toolName: "b" },
      { type: "tool-input-available", toolCallId: "y", input: {} },
      { type: "tool-input-delta", toolCallId: "x", inputTextDelta: "{" },
    ];
    const parts = fold(chunks);
    expect(parts.map((p) => [p.toolCallId, p.state])).toEqual([
      ["x", "input-streaming"],
      ["y", "input-available"],
    ]);
  });

  test("chunks desconocidos o de una llamada inexistente devuelven la misma lista", () => {
    const parts = fold(flujo.slice(0, 6));
    expect(applyChunk(parts, { type: "finish-step" })).toBe(parts);
    expect(applyChunk(parts, { type: "tool-output-available", toolCallId: "nope", output: 1 })).toBe(parts);
    expect(applyChunk(parts, { type: "tool-input-delta", toolCallId: "nope", inputTextDelta: "x" })).toBe(parts);
  });
});
`,
  },
  solution: {
    "/stream.js": `function update(parts, toolCallId, change) {
  const index = parts.findIndex((part) => part.toolCallId === toolCallId);
  if (index === -1) return parts;
  return parts.map((part, i) => (i === index ? change(part) : part));
}

export function applyChunk(parts, chunk) {
  switch (chunk.type) {
    case "text-delta": {
      const index = parts.findIndex((part) => part.type === "text" && part.id === chunk.id);
      if (index === -1) return [...parts, { type: "text", id: chunk.id, text: chunk.delta }];
      return parts.map((part, i) => (i === index ? { ...part, text: part.text + chunk.delta } : part));
    }
    case "tool-input-start":
      return [
        ...parts,
        { type: "tool-" + chunk.toolName, toolCallId: chunk.toolCallId, state: "input-streaming", inputText: "" },
      ];
    case "tool-input-delta":
      return update(parts, chunk.toolCallId, (part) => ({
        ...part,
        inputText: part.inputText + chunk.inputTextDelta,
      }));
    case "tool-input-available":
      return update(parts, chunk.toolCallId, (part) => {
        const { inputText, ...rest } = part;
        return { ...rest, state: "input-available", input: chunk.input };
      });
    case "tool-output-available":
      return update(parts, chunk.toolCallId, (part) => ({
        ...part,
        state: "output-available",
        output: chunk.output,
      }));
    case "tool-output-error":
      return update(parts, chunk.toolCallId, (part) => ({
        ...part,
        state: "output-error",
        errorText: chunk.errorText,
      }));
    default:
      return parts;
  }
}
`,
  },
  hints: [
    "Un switch sobre chunk.type, con `default: return parts`, cubre los chunks que no te interesan.",
    "Una función auxiliar update(parts, toolCallId, change) que usa map y deja intactas las demás partes evita repetir código.",
    "Para quitar inputText sin mutar, desestructura: const { inputText, ...rest } = part.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  bucleDeMensajes,
  tiposDeBloques,
  registroDeComponentes,
  reductorDeStream,
];
