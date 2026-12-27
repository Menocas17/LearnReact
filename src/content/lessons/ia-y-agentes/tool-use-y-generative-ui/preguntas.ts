import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ai-tool-use-quien-ejecuta",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "base",
    prompt:
      "Defines en tu app la herramienta `move_task` (una función tuya que cambia la columna de una tarea en la base de datos) y se la pasas a Claude con la Messages API. El usuario escribe «mueve la 7 a Hecho». ¿Quién ejecuta realmente `move_task`?",
    options: opts(
      "Claude, dentro del modelo: al decidir llamar a la herramienta, la función se ejecuta en los servidores de Anthropic",
      "Tu propio código: la respuesta trae un bloque `tool_use` con el nombre y los argumentos, tú ejecutas la función y envías el resultado",
      "La API de Anthropic, que usa el `input_schema` para ejecutar la operación en tu base de datos",
      "El navegador del usuario, que recibe el bloque `tool_use` y llama a tu servidor por su cuenta",
    ),
    correct: "b",
    explanation:
      "Según la documentación, el modelo nunca ejecuta nada por su cuenta: emite una petición estructurada (el bloque `tool_use`) y tu código (o los servidores de Anthropic, en las herramientas de servidor como `web_search`) ejecuta la operación y devuelve el resultado en un bloque `tool_result`. `move_task` es una herramienta definida por ti (de cliente), así que la ejecuta tu servidor. Claude solo recibe el esquema que le diste y el resultado que devuelves, nunca tu implementación.",
  },
  {
    id: "ai-tool-use-predecir-ciclo",
    kind: "predecir",
    concepts: ["ai.tool-use"],
    difficulty: "base",
    prompt:
      "Simulación del ciclo con un modelo guionizado (no hay red). ¿Qué imprime? Fíjate en cuántos mensajes `user` se añaden y qué bloques lleva cada mensaje.",
    code: code(
      "js",
      `
const respuestas = [
  {
    stop_reason: "tool_use",
    content: [
      { type: "text", text: "Miro." },
      { type: "tool_use", id: "t1", name: "get_task", input: { id: 7 } },
      { type: "tool_use", id: "t2", name: "get_task", input: { id: 8 } },
    ],
  },
  { stop_reason: "end_turn", content: [{ type: "text", text: "Listo." }] },
];
const estados = { 7: "doing", 8: "done" };

const messages = [{ role: "user", content: "Estado de la 7 y la 8" }];
let llamadas = 0;
while (true) {
  const r = respuestas[llamadas++];
  messages.push({ role: "assistant", content: r.content });
  if (r.stop_reason !== "tool_use") break;
  const resultados = r.content
    .filter((b) => b.type === "tool_use")
    .map((b) => ({ type: "tool_result", tool_use_id: b.id, content: estados[b.input.id] }));
  messages.push({ role: "user", content: resultados });
}
for (const m of messages) {
  const tipos = typeof m.content === "string" ? "string" : m.content.map((b) => b.type).join("+");
  console.log(m.role + ": " + tipos);
}
console.log("llamadas al modelo: " + llamadas);
`,
    ),
    options: opts(
      "user: string\nassistant: text+tool_use+tool_use\nuser: tool_result+tool_result\nassistant: text\nllamadas al modelo: 2",
      "user: string\nassistant: text+tool_use+tool_use\nuser: tool_result\nuser: tool_result\nassistant: text\nllamadas al modelo: 2",
      "user: string\nassistant: text+tool_use+tool_use\ntool: tool_result+tool_result\nassistant: text\nllamadas al modelo: 2",
      "user: string\nassistant: text+tool_use+tool_use\nuser: tool_result+tool_result\nassistant: text\nllamadas al modelo: 3",
    ),
    correct: "a",
    explanation:
      "El modelo responde una vez con dos bloques `tool_use` (stop_reason `tool_use`). Se guarda esa respuesta tal cual como mensaje `assistant` y se añade UN mensaje `user` con un `tool_result` por cada `tool_use`, enlazados por `tool_use_id`. Con ese historial se llama otra vez y la respuesta es `end_turn`: dos llamadas en total. En la Messages API los resultados de herramientas viajan dentro de un mensaje `user`; el rol `tool` es de otras APIs (y de los mensajes del AI SDK).",
  },
  {
    id: "ai-tool-use-orden-del-mensaje",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "trampa",
    prompt:
      "La respuesta de Claude llegó con `stop_reason: \"tool_use\"` y un bloque `tool_use` (id `toolu_01`). Quieres devolver el resultado de la herramienta y, además, una nota del usuario («prioriza la 7»). ¿Qué estructura del siguiente mensaje cumple las reglas de formato de la API?",
    options: opts(
      "Un mensaje `user` cuyo `content` es [bloque de texto con la nota, bloque `tool_result`]: primero la nota, así el modelo la lee antes",
      "Dos mensajes `user` seguidos: primero el de texto con la nota y después el que lleva el `tool_result`",
      "Un mensaje `user` cuyo `content` es [bloque `tool_result`, bloque de texto con la nota]: los resultados primero y el texto después",
      "El `tool_result` dentro de un mensaje `assistant` y la nota en un mensaje `user` posterior",
    ),
    correct: "c",
    explanation:
      "La documentación exige que el mensaje con los resultados siga inmediatamente al mensaje `assistant` con los `tool_use` (sin mensajes intermedios) y que en su array `content` los bloques `tool_result` vayan PRIMERO; cualquier texto va después de todos los resultados. El texto antes de un `tool_result` produce un error 400. Los resultados no pertenecen al mensaje `assistant`: los mensajes `user` llevan el contenido del cliente, incluidos los `tool_result`.",
  },
  {
    id: "ai-tool-use-llamadas-paralelas",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "trampa",
    prompt:
      "Claude responde con `stop_reason: \"tool_use\"` y dos bloques `tool_use`: `toolu_A` (leer la tarea 7) y `toolu_B` (leer la tarea 8). Tu código ejecuta la primera, pero la segunda lanza una excepción. ¿Cómo debe ser la siguiente petición?",
    options: opts(
      "Solo con el `tool_result` de `toolu_A`; la llamada fallida se omite y el modelo la reintentará si la necesita",
      "Con dos mensajes `user` seguidos, uno por cada `tool_result`, para que cada resultado tenga su turno",
      "Con el mensaje `assistant` sin los bloques `tool_use` que fallaron, y el `tool_result` de la que salió bien",
      "Con la respuesta del modelo añadida sin cambios como mensaje `assistant`, y UN mensaje `user` con dos `tool_result`: el de `toolu_A` y el de `toolu_B` con `is_error: true`",
    ),
    correct: "d",
    explanation:
      "La guía de la API pide añadir el `content` de la respuesta sin cambios como mensaje `assistant` y responder con un `tool_result` por cada `tool_use`, todos juntos en el siguiente mensaje `user`, aunque la herramienta haya fallado: el fallo se informa con `is_error: true` y un mensaje útil. Si no devuelves resultado para algún `tool_use`, la API rechaza la petición (el error típico menciona ids de `tool_use` sin su `tool_result` inmediatamente después). Cómo ejecutas las llamadas (en paralelo o en serie) lo decides tú.",
  },
  {
    id: "ai-tool-use-predecir-errores",
    kind: "predecir",
    concepts: ["ai.tool-use"],
    difficulty: "trampa",
    prompt:
      "Una función que ejecuta un bloque `tool_use` y construye el resultado para el modelo. ¿Qué imprime?",
    code: code(
      "js",
      `
const herramientas = {
  get_task: async ({ id }) => {
    if (id !== 7) throw new Error("La tarea " + id + " no existe");
    return { id, title: "Migrar" };
  },
  borrar: async () => {
    throw new Error("Operación no permitida");
  },
};

async function ejecutar(uso) {
  try {
    const resultado = await herramientas[uso.name](uso.input);
    return { tool_use_id: uso.id, content: JSON.stringify(resultado) };
  } catch (error) {
    return { tool_use_id: uso.id, content: error.message, is_error: true };
  }
}

const usos = [
  { id: "a", name: "get_task", input: { id: 7 } },
  { id: "b", name: "get_task", input: { id: 9 } },
  { id: "c", name: "borrar", input: {} },
];
for (const uso of usos) console.log(JSON.stringify(await ejecutar(uso)));
`,
    ),
    options: opts(
      '{"tool_use_id":"a","content":{"id":7,"title":"Migrar"}}\n{"tool_use_id":"b","content":"La tarea 9 no existe","is_error":true}\n{"tool_use_id":"c","content":"Operación no permitida","is_error":true}',
      '{"tool_use_id":"a","content":"{\\"id\\":7,\\"title\\":\\"Migrar\\"}"}\n{"tool_use_id":"b","content":"La tarea 9 no existe","is_error":true}\n{"tool_use_id":"c","content":"Operación no permitida","is_error":true}',
      '{"tool_use_id":"a","content":"{\\"id\\":7,\\"title\\":\\"Migrar\\"}"}\n{"tool_use_id":"b","content":"Error: La tarea 9 no existe","is_error":true}\n{"tool_use_id":"c","content":"Error: Operación no permitida","is_error":true}',
      '{"tool_use_id":"a","content":"{\\"id\\":7,\\"title\\":\\"Migrar\\"}"}\n{"tool_use_id":"b","content":"La tarea 9 no existe"}\n{"tool_use_id":"c","content":"Operación no permitida"}',
    ),
    correct: "b",
    explanation:
      "El resultado correcto va como string (`JSON.stringify`) en `content`, sin `is_error`. Cuando la herramienta lanza, el `catch` no deja que la excepción rompa el bucle: devuelve el mensaje del error en `content` junto con `is_error: true`, que es la forma en que la API indica al modelo que la llamada falló y que puede reintentar con otros argumentos o explicárselo al usuario. `error.message` es solo el mensaje (sin el prefijo `Error:` que añadiría `String(error)`). Conviene que ese mensaje diga qué falló y qué probar a continuación.",
  },
  {
    id: "ai-tool-use-ai-sdk-entrada-invalida",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "trampa",
    prompt:
      "Con el AI SDK, la herramienta `move` declara `inputSchema: z.object({ n: z.number() })` y tiene `execute`. Un modelo simulado la llama con `{ n: \"no\" }` y `generateText` se ejecuta con `stopWhen: isStepCount(5)`. ¿Qué ocurre?",
    options: opts(
      "`generateText` lanza `InvalidToolInputError` y la llamada completa se pierde: no hay forma de que el modelo reciba el error",
      "`execute` se ejecuta con `{ n: \"no\" }` y es la función la que falla dentro",
      "`execute` no llega a ejecutarse: la validación falla, el error vuelve al modelo como resultado de la herramienta y la siguiente llamada puede corregirlo",
      "El SDK convierte `\"no\"` en `NaN` y ejecuta la función con `{ n: NaN }`",
    ),
    correct: "c",
    explanation:
      "Ejecutado con el SDK real y un modelo simulado: el SDK valida la entrada contra el `inputSchema` antes de ejecutar. Si no cumple, `execute` no se llama, el paso contiene un `tool-error` (`AI_InvalidToolInputError` con el detalle de Zod) y ese error se añade al historial como resultado de la herramienta (`output.type: \"error-text\"`), de modo que el bucle sigue y el modelo puede reintentar. Lo mismo ocurre si pide una herramienta que no existe (`NoSuchToolError`). Si ya no quedan pasos, la respuesta termina en ese punto; `generateText` no lanza por esto.",
  },
  {
    id: "ai-tool-use-un-solo-paso",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "trampa",
    prompt:
      "Un modelo simulado responde primero con una llamada a `getWeather` y, en la siguiente llamada, escribiría «Hace 21 grados». ¿Qué contiene `result` aquí?",
    code: code(
      "ts",
      `
const result = await generateText({
  model,
  tools: { getWeather },
  prompt: "¿Qué tiempo hace en Madrid?",
});
console.log(result.steps.length, result.finishReason, JSON.stringify(result.text));
`,
    ),
    options: opts(
      "`1 tool-calls \"\"`: la herramienta se ejecuta, pero sin `stopWhen` el SDK se detiene tras el primer paso y no llama otra vez al modelo",
      "`2 stop \"Hace 21 grados\"`: el SDK repite las llamadas hasta que el modelo deja de pedir herramientas",
      "`0 stop \"\"`: sin `stopWhen` el SDK no ejecuta las herramientas",
      "Lanza un error porque falta `stopWhen`",
    ),
    correct: "a",
    explanation:
      "Comprobado con `MockLanguageModelV4`: en `generateText` y `streamText` el límite por defecto es `isStepCount(1)`, así que el SDK ejecuta la herramienta pero no vuelve a llamar al modelo: `steps.length` es 1, `finishReason` es `tool-calls` y `text` está vacío. Para el ciclo completo hay que indicar `stopWhen` (por ejemplo `isStepCount(5)`). `ToolLoopAgent`, en cambio, trae `isStepCount(20)` por defecto. Un error de configuración no lanza: simplemente obtienes una respuesta sin texto.",
  },
  {
    id: "ai-tool-use-error-en-la-ui",
    kind: "opcion",
    concepts: ["ai.tool-use", "ai.generative-ui"],
    difficulty: "base",
    prompt:
      "Con `streamText` (`stopWhen: isStepCount(3)`) el modelo simulado pide `getTasks` y el `execute` de la herramienta lanza `new Error(\"falla\")`. Lees el flujo como mensaje de interfaz. ¿Qué ves en la parte de esa herramienta y qué hace el modelo después?",
    options: opts(
      "La parte se queda para siempre en `input-available` y el flujo termina con un error",
      "La parte desaparece del mensaje y el modelo no se entera",
      "La petición entera se rechaza con la excepción y el cliente no recibe nada",
      "La parte pasa a `output-error` con `errorText: \"Error: falla\"`, y el error vuelve al modelo, que sigue en el paso siguiente",
    ),
    correct: "d",
    explanation:
      "Verificado con el SDK: el fallo de `execute` genera un `tool-output-error` en el flujo; al leerlo como mensaje, la parte `tool-getTasks` queda en `state: \"output-error\"` con `errorText: \"Error: falla\"` (y conserva su `input`). Además el error se incluye como resultado de la herramienta en el historial, así que con pasos disponibles el modelo continúa (en el ejemplo, escribe una respuesta). Por eso tu componente debe tener siempre una rama para `output-error`.",
  },
  {
    id: "ai-tool-use-tool-choice",
    kind: "opcion",
    concepts: ["ai.tool-use"],
    difficulty: "base",
    prompt:
      "En la Messages API quieres que Claude llame OBLIGATORIAMENTE a alguna de tus herramientas en esta petición, pero que él decida a cuál. ¿Qué `tool_choice` usas?",
    options: opts(
      "`{ \"type\": \"any\" }`: Claude debe llamar a una de las herramientas y elige cuál",
      "`{ \"type\": \"auto\" }`: es el valor por defecto y obliga a usar una herramienta si hay alguna definida",
      "`{ \"type\": \"tool\", \"name\": \"get_task\" }`: Claude elegirá entre las herramientas el nombre más parecido",
      "`{ \"type\": \"none\" }`: desactiva el texto libre para que solo responda con herramientas",
    ),
    correct: "a",
    explanation:
      "La documentación define cuatro opciones: `auto` (Claude decide si llama a alguna herramienta; es el valor por defecto cuando das herramientas), `any` (debe llamar a una de ellas y elige cuál), `tool` (debe llamar a la que nombras) y `none` (no puede llamar a herramientas). Aviso de la propia doc: algunos modelos recientes devuelven un error 400 con `any` y `tool`, por lo que conviene consultar su lista antes de depender de ello. En el AI SDK el equivalente de `any` es `toolChoice: 'required'`.",
  },
  {
    id: "ai-generative-ui-predecir-registro",
    kind: "predecir",
    concepts: ["ai.generative-ui"],
    difficulty: "trampa",
    prompt:
      "Un registro que asocia cada herramienta con su representación. La lista de partes es la que un chat iría recibiendo. ¿Qué imprime?",
    code: code(
      "js",
      `
const registro = {
  getTasks: {
    cargando: (input) => "Buscando " + (input?.status ?? "todas") + "...",
    listo: (output) => "[" + output.tareas.join(", ") + "]",
  },
  moveTask: {
    cargando: () => "Moviendo...",
    listo: (output) => "Movida a " + output.columna,
  },
};

function pintar(parte) {
  if (parte.type === "text") return parte.text;
  const nombre = parte.type.slice("tool-".length);
  const entrada = Object.hasOwn(registro, nombre) ? registro[nombre] : undefined;
  if (!entrada) return "Herramienta no disponible: " + nombre;
  switch (parte.state) {
    case "input-streaming":
    case "input-available":
      return entrada.cargando(parte.input);
    case "output-available":
      return entrada.listo(parte.output);
    case "output-error":
      return "Error: " + parte.errorText;
    default:
      return "(sin pintar)";
  }
}

const partes = [
  { type: "text", text: "Esto tienes:" },
  { type: "tool-getTasks", state: "input-streaming" },
  { type: "tool-getTasks", state: "input-available", input: { status: "todo" } },
  { type: "tool-getTasks", state: "output-available", output: { tareas: ["Migrar", "Revisar PR"] } },
  { type: "tool-moveTask", state: "output-error", errorText: "no existe" },
  { type: "tool-moveTask", state: "approval-requested" },
  { type: "tool-borrar", state: "output-available", output: {} },
];
for (const parte of partes) console.log(pintar(parte));
`,
    ),
    options: opts(
      "Esto tienes:\nBuscando undefined...\nBuscando todo...\n[Migrar, Revisar PR]\nError: no existe\n(sin pintar)\nHerramienta no disponible: borrar",
      "Esto tienes:\nBuscando todas...\nBuscando todo...\n[Migrar, Revisar PR]\nError: no existe\n(sin pintar)\nHerramienta no disponible: borrar",
      "Esto tienes:\nBuscando todas...\nBuscando todo...\n[Migrar, Revisar PR]\nError: no existe\nMoviendo...\nHerramienta no disponible: borrar",
      "Esto tienes:\nBuscando todas...\nBuscando todo...\n[Migrar, Revisar PR]\nError: no existe\n(sin pintar)\n(sin pintar)",
    ),
    correct: "b",
    explanation:
      "Mientras la entrada se está generando (`input-streaming`) todavía no hay `input`, de ahí el `?.` y el valor por defecto «todas». `input-available` ya trae la entrada completa. Un estado que el registro no sabe pintar (`approval-requested`) cae en el `default` en lugar de romper, y una herramienta que no está en el registro se resuelve con un mensaje, no con una excepción (el registro es una lista cerrada: un nombre desconocido no debe ejecutar ni renderizar nada arbitrario). La última parte tiene estado `output-available`, pero su nombre no existe en el registro, así que se comprueba antes que el estado.",
  },
  {
    id: "ai-generative-ui-input-parcial",
    kind: "opcion",
    concepts: ["ai.generative-ui"],
    difficulty: "trampa",
    prompt:
      "Pintas las partes de un mensaje del AI SDK. Para una herramienta con entrada `{ city: string }`, ¿qué puedes asumir de `part.input` cuando `part.state === \"input-streaming\"`?",
    options: opts(
      "Que ya es el objeto completo y validado contra el esquema; solo cambia `state` cuando llega el resultado",
      "Que es un string con el JSON recibido hasta ahora, que debes parsear tú",
      "Que puede ser parcial: ausente, `{}` o con algunos campos a medias; lo seguro es no leer campos obligatorios hasta `input-available`",
      "Que siempre es `undefined`: la entrada solo existe desde `output-available`",
    ),
    correct: "c",
    explanation:
      "Con un modelo simulado que envía los argumentos en trozos (`{\"city\":` y `\"Madrid\"}`), la secuencia de partes observada fue: parte sin `input`, luego `input: {}`, luego `{ city: \"Madrid\" }`, todo aún en `input-streaming`; solo con `input-available` la entrada está completa y validada, y con `output-available` llega el resultado. El texto crudo llega en los chunks `tool-input-delta`, pero la parte del mensaje expone un objeto parcial, no un string. Un componente robusto trata `input` como opcional hasta `input-available`.",
  },
];
