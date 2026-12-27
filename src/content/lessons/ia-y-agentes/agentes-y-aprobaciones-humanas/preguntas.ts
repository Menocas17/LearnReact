import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ai-agentes-agente-vs-workflow",
    kind: "opcion",
    concepts: ["ai.agentes"],
    difficulty: "base",
    prompt:
      "DevBoard tiene cuatro funciones de IA. Según la distinción de Anthropic entre workflows y agentes, ¿cuál es un agente y no un workflow?",
    options: opts(
      "Un botón «Resumir» que siempre hace lo mismo: lee las tareas, hace una llamada al modelo y muestra el texto",
      "Una cadena fija: clasificar la tarea, buscar tareas parecidas, redactar una respuesta y revisarla, en ese orden y siempre",
      "Un chat de una sola llamada al modelo con un prompt largo y sin herramientas",
      "Un asistente al que se da un objetivo («ordena el tablero») y un conjunto de herramientas, y que decide en cada vuelta qué herramienta llamar y cuándo ha terminado",
    ),
    correct: "d",
    explanation:
      "La guía «Building effective agents» de Anthropic llama workflows a los sistemas donde modelos y herramientas se orquestan mediante caminos de código predefinidos, y agentes a aquellos donde el propio modelo dirige dinámicamente su proceso y su uso de herramientas. La documentación del AI SDK lo resume como modelos que usan herramientas en un bucle. Que haya varias llamadas (la cadena fija de la opción b) no convierte algo en agente: el orden lo decide tu código, no el modelo.",
  },
  {
    id: "ai-agentes-predecir-presupuesto",
    kind: "predecir",
    concepts: ["ai.agentes"],
    difficulty: "trampa",
    prompt:
      "Un bucle de agente con un modelo simulado y dos límites. Fíjate en el orden de las comprobaciones dentro del bucle. ¿Qué imprime?",
    code: code(
      "js",
      `
function correrAgente(modelo, herramientas, { maxPasos, maxTokens }) {
  const historial = [];
  let pasos = 0;
  let tokens = 0;
  while (true) {
    const respuesta = modelo(historial);
    pasos++;
    tokens += respuesta.tokens;
    historial.push(respuesta);
    if (!respuesta.llamada) return { estado: "terminado", pasos, tokens };
    if (pasos >= maxPasos) return { estado: "limite-de-pasos", pasos, tokens };
    if (tokens >= maxTokens) return { estado: "limite-de-tokens", pasos, tokens };
    historial.push({ resultado: herramientas[respuesta.llamada]() });
  }
}

const herramientas = { buscar: () => "resultado" };
const siempreBusca = () => ({ llamada: "buscar", tokens: 40 });
const buscaDosVeces = (historial) =>
  historial.length < 4 ? { llamada: "buscar", tokens: 40 } : { tokens: 30 };

console.log(JSON.stringify(correrAgente(siempreBusca, herramientas, { maxPasos: 10, maxTokens: 100 })));
console.log(JSON.stringify(correrAgente(siempreBusca, herramientas, { maxPasos: 2, maxTokens: 1000 })));
console.log(JSON.stringify(correrAgente(buscaDosVeces, herramientas, { maxPasos: 3, maxTokens: 200 })));
`,
    ),
    options: opts(
      '{"estado":"limite-de-tokens","pasos":3,"tokens":120}\n{"estado":"limite-de-pasos","pasos":2,"tokens":80}\n{"estado":"terminado","pasos":3,"tokens":110}',
      '{"estado":"limite-de-tokens","pasos":3,"tokens":120}\n{"estado":"limite-de-pasos","pasos":2,"tokens":80}\n{"estado":"limite-de-pasos","pasos":3,"tokens":110}',
      '{"estado":"limite-de-tokens","pasos":3,"tokens":120}\n{"estado":"limite-de-pasos","pasos":2,"tokens":80}\n{"estado":"terminado","pasos":4,"tokens":140}',
      '{"estado":"limite-de-tokens","pasos":3,"tokens":120}\n{"estado":"limite-de-pasos","pasos":3,"tokens":120}\n{"estado":"terminado","pasos":3,"tokens":110}',
    ),
    correct: "a",
    explanation:
      "El primer agente gasta 40 tokens por vuelta: tras la tercera suma 120 y supera el presupuesto de 100 antes de llegar a 10 pasos. El segundo se corta a los 2 pasos con solo 80 tokens. En el tercero, en la tercera vuelta el modelo responde sin llamada: como la comprobación de «terminó» va primero, el estado es `terminado` aunque `pasos >= maxPasos` (3 >= 3). Si el orden fuera el contrario, una respuesta final correcta se contaría como fallo. Los límites protegen de un bucle que no termina; no deben castigar al que sí termina.",
  },
  {
    id: "ai-agentes-tool-loop-agent-por-defecto",
    kind: "opcion",
    concepts: ["ai.agentes"],
    difficulty: "trampa",
    prompt:
      "Con el AI SDK, un modelo simulado pide una herramienta en cada respuesta, sin parar nunca. Ejecutas `await new ToolLoopAgent({ model, tools }).generate({ prompt })` sin configurar `stopWhen`. ¿Qué ocurre?",
    options: opts(
      "Se ejecuta indefinidamente hasta que el proceso se queda sin memoria, porque el agente solo para cuando el modelo deja de pedir herramientas",
      "Se detiene tras un paso, igual que `generateText`, y devuelve la primera respuesta",
      "Se detiene tras 20 pasos (20 llamadas al modelo) con `finishReason: \"tool-calls\"`, y el SDK lo advierte porque el límite fue el de por defecto",
      "Lanza un error al detectar que el modelo repite la misma herramienta",
    ),
    correct: "c",
    explanation:
      "Verificado con `MockLanguageModelV4`: `ToolLoopAgent` aplica por defecto `isStepCount(20)`; hizo 20 llamadas, terminó con `stoppedBy: \"stop-condition\"` y `finishReason: \"tool-calls\"`, y el SDK registró un aviso sobre el límite por defecto. La documentación lo describe como una medida de seguridad contra bucles desbocados (y costes). Distinto es `generateText`/`streamText`, cuyo límite por defecto es un paso. Para no tener tope hay que pedirlo explícitamente con `isLoopFinished()`, lo que la propia documentación desaconseja sin otra protección.",
  },
  {
    id: "ai-agentes-finish-reason-vs-stopped-by",
    kind: "opcion",
    concepts: ["ai.agentes"],
    difficulty: "trampa",
    prompt:
      "El mismo modelo que siempre pide herramientas se ejecuta con `generateText({ model, tools, prompt, stopWhen: isStepCount(3) })`. Al terminar, ¿qué valen `result.finishReason` y `result.stoppedBy`?",
    options: opts(
      "`stop` y `model`: el modelo terminó su respuesta",
      "`tool-calls` y `stop-condition`: la última llamada al modelo pedía herramientas, y quien cortó el bucle fue el límite de pasos",
      "`length` y `stop-condition`: se agotaron los tokens y por eso paró el bucle",
      "`tool-calls` y `model`: el modelo decidió dejar de llamar herramientas",
    ),
    correct: "b",
    explanation:
      "Comprobado con el SDK: `finishReason` solo describe cómo terminó la ÚLTIMA llamada al modelo (aquí seguía pidiendo herramientas: `tool-calls`), así que un bucle cortado por el límite de pasos sigue reportando `tool-calls`. Para saber por qué paró el bucle existe `stoppedBy`, con valores `model`, `stop-condition`, `tool-without-execute` y `approval`. Si miras solo `finishReason`, no distingues un agente que terminó de uno al que le cortaste el trabajo a medias.",
  },
  {
    id: "ai-agentes-predecir-atasco",
    kind: "predecir",
    concepts: ["ai.agentes"],
    difficulty: "trampa",
    prompt:
      "Un detector de llamadas repetidas con el límite en 2. ¿Qué imprime?",
    code: code(
      "js",
      `
function detector(maxRepeticiones) {
  const vistas = new Map();
  return (llamada) => {
    const clave = llamada.name + ":" + JSON.stringify(llamada.input);
    const veces = (vistas.get(clave) ?? 0) + 1;
    vistas.set(clave, veces);
    return veces > maxRepeticiones;
  };
}

const atascado = detector(2);
const llamadas = [
  { name: "buscar", input: { q: "pendientes" } },
  { name: "buscar", input: { q: "pendientes" } },
  { name: "buscar", input: { q: "en curso" } },
  { name: "buscar", input: { q: "pendientes" } },
  { name: "buscar", input: { q: "en curso" } },
];
llamadas.forEach((llamada, i) => console.log(i + 1 + ": " + (atascado(llamada) ? "ATASCADO" : "ok")));
`,
    ),
    options: opts(
      "1: ok\n2: ok\n3: ATASCADO\n4: ATASCADO\n5: ATASCADO",
      "1: ok\n2: ok\n3: ok\n4: ok\n5: ok",
      "1: ok\n2: ok\n3: ok\n4: ATASCADO\n5: ATASCADO",
      "1: ok\n2: ok\n3: ok\n4: ATASCADO\n5: ok",
    ),
    correct: "d",
    explanation:
      "La clave combina nombre e input, y cada clave se cuenta aparte: «pendientes» se ejecuta la tercera vez en la llamada 4 (3 > 2) y se marca; «en curso» solo lleva 2 ejecuciones en la llamada 5 (2 > 2 es falso), así que sigue `ok`. Contar solo por nombre marcaría la llamada 3. Una limitación a tener en cuenta: `JSON.stringify` depende del orden de las claves, de modo que `{ a: 1, b: 2 }` y `{ b: 2, a: 1 }` darían claves distintas; un detector robusto serializa con las claves ordenadas, como harás en el ejercicio. Es un criterio de diseño propio: ni la API ni el SDK traen este detector.",
  },
  {
    id: "ai-agentes-historial-crece",
    kind: "opcion",
    concepts: ["ai.agentes"],
    difficulty: "base",
    prompt:
      "Un agente da 5 vueltas. En cada vuelta, ¿qué mensajes recibe el modelo en la llamada?",
    options: opts(
      "Todo el historial acumulado (mensaje del usuario, respuestas del modelo con sus llamadas y todos los resultados anteriores), así que cada vuelta envía más que la anterior",
      "Solo el último resultado de herramienta, porque el modelo ya «recuerda» lo anterior",
      "Solo el mensaje original del usuario y el último mensaje del asistente",
      "Un resumen de lo anterior que el SDK genera automáticamente en cada vuelta",
    ),
    correct: "a",
    explanation:
      "El modelo no guarda estado entre llamadas: cada petición debe llevar el contexto completo. La guía de Anthropic dice que se mantiene una lista de mensajes a la que se va añadiendo, de modo que cada petición incluye todo el contexto previo. Con el AI SDK y un modelo simulado se observó que las llamadas sucesivas recibían 1, 3, 5 y 7 mensajes. Esto explica por qué un agente con muchos pasos cuesta más que la suma de pasos «sueltos» y por qué conviene poner un tope de pasos y vigilar el uso de tokens.",
  },
  {
    id: "ai-agentes-abortar",
    kind: "opcion",
    concepts: ["ai.agentes"],
    difficulty: "trampa",
    prompt:
      "El usuario cierra la pestaña mientras el agente trabaja y tu servidor aborta con la `AbortSignal` que pasaste a `generateText({ abortSignal })`, en mitad del bucle. ¿Qué cabe esperar?",
    options: opts(
      "Que `generateText` resuelva con un resultado parcial y `finishReason: \"abort\"`",
      "Que la promesa se rechace con un `AbortError`, sin resultado parcial, y que las herramientas ya ejecutadas en pasos anteriores sigan ejecutadas",
      "Que el SDK deshaga automáticamente los efectos de las herramientas que ya se ejecutaron",
      "Que la señal se ignore hasta que el bucle termine por sí solo",
    ),
    correct: "b",
    explanation:
      "Con un modelo simulado se comprobó que abortar a mitad del bucle rechaza la promesa con `AbortError` (no devuelve un resultado parcial) y que las herramientas ya ejecutadas habían dejado su efecto (en la prueba, incluso la del paso en el que se abortó llegó a ejecutarse antes del rechazo). Abortar corta el trabajo futuro, no deshace el pasado ni garantiza detener una herramienta ya en marcha: si una herramienta escribió en la base de datos antes de la cancelación, la escritura sigue ahí. Por eso las acciones con efectos deben ser idempotentes o reversibles, y por eso se las pone detrás de una aprobación. La cancelación es, además, uno de los frenos de presupuesto de un agente (junto a pasos y tokens).",
  },
  {
    id: "ai-hitl-solicitud-de-aprobacion",
    kind: "opcion",
    concepts: ["ai.human-in-the-loop"],
    difficulty: "trampa",
    prompt:
      "Configuras `toolApproval: { deleteTask: \"user-approval\" }` en `generateText`, y el modelo simulado pide `deleteTask`. Tras esa primera llamada, ¿en qué situación estás?",
    options: opts(
      "La herramienta ya se ejecutó y el SDK te avisará después para que el usuario pueda deshacerla",
      "`generateText` lanza una excepción `ApprovalRequiredError` que debes capturar",
      "En `result.content` hay una parte `tool-approval-request`, la herramienta NO se ha ejecutado y el bucle se ha detenido (`stoppedBy: \"approval\"`) hasta que añadas una respuesta y vuelvas a llamar",
      "La promesa de `generateText` queda esperando dentro de la misma llamada hasta que el usuario responda",
    ),
    correct: "c",
    explanation:
      "Verificado con el SDK: la llamada termina normalmente, con una parte `tool-approval-request` (con `approvalId` y la llamada) en `result.content`, `stoppedBy: \"approval\"` y la herramienta sin ejecutar. La aprobación son dos peticiones: la primera pide permiso, la segunda (con una `tool-approval-response` añadida a los mensajes) ejecuta o deniega. Esto encaja con una aplicación web: entre las dos peticiones puede pasar el tiempo que haga falta, no hay una promesa viva esperando.",
  },
  {
    id: "ai-hitl-rechazo",
    kind: "opcion",
    concepts: ["ai.human-in-the-loop"],
    difficulty: "base",
    prompt:
      "El usuario pulsa «Rechazar». Añades `{ type: \"tool-approval-response\", approvalId, approved: false, reason: \"no\" }` a los mensajes y vuelves a llamar al agente. ¿Qué recibe el modelo?",
    options: opts(
      "Nada: la llamada desaparece del historial y el modelo no sabe que la propuso",
      "Un resultado de esa herramienta con `output: { type: \"execution-denied\", reason: \"no\" }`, de modo que puede responder sin ella (y conviene indicarle que no reintente)",
      "Un error que aborta el bucle completo con una excepción",
      "El resultado real de la herramienta, que se ejecuta igualmente y solo se oculta al usuario",
    ),
    correct: "b",
    explanation:
      "Con el SDK real, el mensaje de herramienta de la segunda llamada llevaba el `tool-result` de esa llamada con `output.type: \"execution-denied\"` y el motivo; la herramienta no se ejecutó. La documentación sugiere añadir al sistema una instrucción del tipo «si una ejecución no se aprueba, no la reintentes» para evitar peticiones de aprobación repetidas de la misma acción.",
  },
  {
    id: "ai-hitl-predecir-estados",
    kind: "predecir",
    concepts: ["ai.human-in-the-loop"],
    difficulty: "trampa",
    prompt:
      "Un modelo propio de los estados de aprobación de una parte de herramienta. ¿Qué imprime? (`-` indica que todavía no tiene estado).",
    code: code(
      "js",
      `
function avanzar(parte, evento) {
  switch (evento.type) {
    case "pedir":
      return { ...parte, state: "approval-requested", approval: { id: evento.id } };
    case "responder":
      if (parte.state !== "approval-requested") return parte;
      return { ...parte, state: "approval-responded", approval: { ...parte.approval, approved: evento.approved } };
    case "resultado":
      if (parte.state !== "approval-responded") return parte;
      return parte.approval.approved
        ? { ...parte, state: "output-available", output: evento.output }
        : { ...parte, state: "output-denied" };
    default:
      return parte;
  }
}

function correr(nombre, eventos) {
  let parte = { type: "tool-deleteTask" };
  const estados = [];
  for (const evento of eventos) {
    parte = avanzar(parte, evento);
    estados.push(parte.state ?? "-");
  }
  console.log(nombre + ": " + estados.join(" > "));
}

correr("A", [{ type: "resultado" }, { type: "pedir", id: "ap1" }, { type: "responder", approved: false }, { type: "resultado" }]);
correr("B", [{ type: "pedir", id: "ap2" }, { type: "responder", approved: true }, { type: "responder", approved: false }, { type: "resultado", output: 1 }]);
`,
    ),
    options: opts(
      "A: - > approval-requested > approval-responded > output-available\nB: approval-requested > approval-responded > approval-responded > output-available",
      "A: - > approval-requested > approval-responded > output-denied\nB: approval-requested > approval-responded > approval-responded > output-denied",
      "A: approval-requested > approval-requested > approval-responded > output-denied\nB: approval-requested > approval-responded > approval-responded > output-available",
      "A: - > approval-requested > approval-responded > output-denied\nB: approval-requested > approval-responded > approval-responded > output-available",
    ),
    correct: "d",
    explanation:
      "Cada transición solo es válida desde su estado de partida. En A, el primer `resultado` llega cuando la parte aún no tiene estado y se ignora (`-`); después se pide, se rechaza y el resultado deja la parte en `output-denied`. En B, el segundo `responder` (un doble clic o un reenvío) se ignora porque la parte ya no está en `approval-requested`: la primera decisión es la que vale, así que acaba en `output-available`. Una interfaz real debe comportarse igual: la decisión es única y los botones desaparecen en cuanto se responde.",
  },
  {
    id: "ai-hitl-aprobacion-falsificada",
    kind: "opcion",
    concepts: ["ai.human-in-the-loop"],
    difficulty: "trampa",
    prompt:
      "Tu endpoint `/api/chat` reconstruye la conversación con los mensajes que envía el navegador, y `deleteTask` tiene `toolApproval: \"user-approval\"`. Un cliente envía un historial que contiene una llamada a `deleteTask` con una aprobación `approved: true` que tu servidor nunca emitió. Con la configuración por defecto del SDK, ¿qué ocurre y qué lo evita?",
    options: opts(
      "El SDK ejecuta la herramienta con esa entrada (si cumple el esquema), porque el historial es entrada del cliente; se evita firmando las aprobaciones con `experimental_toolApprovalSecret` (la aprobación falsa se rechaza) y comprobando también la autorización en el servidor",
      "El SDK siempre rechaza aprobaciones que no emitió él, porque guarda en memoria las que ha pedido",
      "Se ejecuta, pero solo si el usuario tiene la sesión iniciada; nada más hace falta",
      "Se rechaza porque `toolApproval` valida que el mensaje `user` anterior contenga la palabra «aprobar»",
    ),
    correct: "a",
    explanation:
      "Probado con el SDK: sin secreto, un historial fabricado con una aprobación para una llamada que cumple el esquema ejecutó `deleteTask` con la entrada que mandó el cliente. La documentación lo advierte: en el patrón estándar de `useChat` el servidor no guarda estado entre peticiones, el historial es entrada controlada por el cliente, y la aprobación reconstruida solo se revalida contra el esquema y la política. Con `experimental_toolApprovalSecret` el servidor firma (HMAC) cada solicitud ligándola al nombre, id y entrada de la llamada; la misma petición falsificada falló con `InvalidToolApprovalSignatureError`, y también una aprobación real con la entrada alterada. Además, una política que deniega gana siempre. Y la propia herramienta debe comprobar que ESE usuario puede hacer ESA acción.",
  },
];
