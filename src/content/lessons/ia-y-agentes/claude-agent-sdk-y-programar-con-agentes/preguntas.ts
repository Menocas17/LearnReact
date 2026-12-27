import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "sdk-query-devuelve",
    kind: "opcion",
    concepts: ["ai.agent-sdk"],
    difficulty: "base",
    prompt:
      "Un compañero escribe el primer agente con el Agent SDK de TypeScript, pero `texto` sale como `[object Object]`. ¿Cuál es el error de fondo?",
    code: code("ts", `
import { query } from "@anthropic-ai/claude-agent-sdk";

const texto = await query({
  prompt: "Revisa utils.ts y arregla los fallos",
  options: { allowedTools: ["Read", "Edit"], permissionMode: "acceptEdits" },
});
console.log(texto);
`),
    options: opts(
      "query() devuelve una promesa con el texto final, pero falta convertirlo con String()",
      "query() lanza el agente en segundo plano y devuelve un identificador de sesión",
      "query() devuelve un array con todos los mensajes, y hay que llamar a .join()",
      "query() devuelve un iterador asíncrono de mensajes (inicio de sesión, asistente, usuario con resultados de herramientas y resultado final) que se consume con for await",
    ),
    correct: "d",
    explanation:
      "Según la documentación, `query` es el punto de entrada que crea el bucle agéntico y devuelve un iterador asíncrono: cada iteración entrega un mensaje (el `system` de inicio, un `assistant` por cada bloque, un `user` con los resultados de herramientas) hasta el mensaje `result`, que trae el texto final, el coste y el id de sesión. El patrón es `for await (const message of query({ prompt, options })) { … }` y se mira `message.type`. No devuelve un texto, ni un array completo, ni un identificador.",
  },
  {
    id: "sdk-max-turns-simulado",
    kind: "predecir",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "La documentación del bucle dice que `maxTurns` cuenta cada turno con llamadas a herramientas más uno para la respuesta final de solo texto. Este modelo mínimo aplica esa regla: el guion del modelo pide tres veces una herramienta y después responde con texto. ¿Qué imprime?",
    code: code("js", `
function ejecutar(respuestas, maxTurns) {
  let turnos = 0;
  for (const r of respuestas) {
    if (turnos === maxTurns) return "error_max_turns";
    turnos++;
    if (r === "texto") return "success";
  }
  return "error_max_turns";
}

const guion = ["herramienta", "herramienta", "herramienta", "texto"];
console.log(ejecutar(guion, 3));
console.log(ejecutar(guion, 4));
`),
    options: opts("success\nsuccess", "error_max_turns\nsuccess", "success\nerror_max_turns", "error_max_turns\nerror_max_turns"),
    correct: "b",
    explanation:
      "Con tres turnos de herramienta y uno de texto final hacen falta cuatro turnos. Con `maxTurns: 3` el agente agota el límite justo antes de poder dar su respuesta final: termina con `error_max_turns` y sin texto de resultado (la doc lo describe así: sin ese turno extra, la ejecución acaba con un ResultMessage de subtype `error_max_turns` y sin respuesta final). Con 4 llega a `success`. Es un modelo del conteo, no el SDK: lo que ejecutamos fue la regla.",
  },
  {
    id: "sdk-allowedtools-no-restringe",
    kind: "opcion",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "Quieres un agente de solo lectura y configuras `allowedTools: [\"Read\", \"Grep\", \"Glob\"]`, sin más opciones. Un compañero asegura que así Bash «queda bloqueado». Según la documentación del SDK, ¿qué es correcto?",
    options: opts(
      "Tiene razón: allowedTools es una lista blanca exclusiva y todo lo no listado se rechaza",
      "No: allowedTools solo pre-aprueba esas herramientas; las demás siguen disponibles y sus llamadas que necesitan aprobación pasan por el modo de permisos y canUseTool. Para retirar herramientas se usan `tools` o `disallowedTools`",
      "Tiene razón, pero solo en el modo bypassPermissions",
      "No: allowedTools solo afecta a las herramientas MCP, no a las integradas",
    ),
    correct: "b",
    explanation:
      "La doc de permisos es explícita: las entradas de `allowedTools` se añaden a las reglas allow y «cualquier otra herramienta que no esté en la lista sigue disponible para Claude»; una llamada que necesite aprobación cae al modo de permisos. Bash no queda bloqueado por estar fuera de la lista: según el modo, una llamada que necesite aprobación se pregunta (o va a `canUseTool`) o se deniega, y con `bypassPermissions` sí se aprobaría. Para que la herramienta ni exista para el modelo, usa `tools: [...]` (solo esas integradas) o el nombre a secas en `disallowedTools`.",
  },
  {
    id: "sdk-hooks-prioridad",
    kind: "predecir",
    concepts: ["ai.agent-sdk"],
    difficulty: "base",
    prompt:
      "Cuando varios hooks PreToolUse devuelven decisiones distintas, la documentación indica que `deny` tiene prioridad sobre `defer`, que la tiene sobre `ask`, que la tiene sobre `allow`. Este código aplica esa regla. ¿Qué imprime?",
    code: code("js", `
const prioridad = ["deny", "defer", "ask", "allow"];
const decidir = (decisiones) =>
  prioridad.find((d) => decisiones.includes(d)) ?? "sin decisión";

console.log(decidir(["allow", "ask"]));
console.log(decidir(["allow", "deny", "ask"]));
console.log(decidir([]));
`),
    options: opts(
      "allow\ndeny\nsin decisión",
      "ask\nask\nsin decisión",
      "ask\ndeny\nsin decisión",
      "allow\nallow\nallow",
    ),
    correct: "c",
    explanation:
      "Gana la decisión más restrictiva: entre `allow` y `ask`, `ask`; con un `deny` en la mezcla, `deny`. Si ningún hook opina (`{}` en el SDK), no hay decisión de hooks y la llamada sigue por el flujo normal de permisos. Por eso un hook de auditoría que devuelve `{}` no cambia nada, y un hook que solo aprueba nunca puede levantar el veto de otro.",
  },
  {
    id: "sdk-orden-de-evaluacion",
    kind: "opcion",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "Un agente corre en CI con `permissionMode: \"bypassPermissions\"` y `disallowedTools: [\"Bash(rm *)\"]`. Un hook PreToolUse devuelve `permissionDecision: \"allow\"` para todas las llamadas Bash. Claude intenta ejecutar `rm -rf build`. ¿Qué ocurre según la documentación?",
    options: opts(
      "La llamada se deniega: la regla deny se evalúa aunque el modo sea bypassPermissions y aunque un hook haya devuelto allow",
      "Se ejecuta: bypassPermissions desactiva todas las reglas",
      "Se ejecuta: el hook allow tiene prioridad sobre las reglas deny",
      "Se pregunta a canUseTool, que es el último paso y el único que puede decidir sobre comandos destructivos",
    ),
    correct: "a",
    explanation:
      "El orden documentado es: (1) hooks, (2) reglas deny, (3) reglas ask, (4) modo de permisos, (5) reglas allow, (6) canUseTool. Un hook que devuelve allow «no se salta» los pasos de deny y ask, y la doc dice que una regla deny deniega la llamada «incluso en bypassPermissions y cuando un hook devolvió allow». Un hook que deniega, en cambio, también se respeta en bypassPermissions.",
  },
  {
    id: "sdk-permisos-simulados",
    kind: "predecir",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "Este modelo aplica el orden de evaluación documentado (hooks, deny, ask, modo, allow y, al final, el callback; en dontAsk lo que pediría aprobación se deniega). Todos los hooks devuelven allow. ¿Qué imprime?",
    code: code("js", `
function evaluar(llamada, cfg) {
  if (cfg.hook?.(llamada) === "deny") return "denegada por hook";
  if (cfg.deny.includes(llamada)) return "denegada por regla";
  if (cfg.ask.includes(llamada)) return "pregunta a canUseTool";
  if (cfg.modo === "bypassPermissions") return "aprobada por modo";
  if (cfg.allow.includes(llamada)) return "aprobada por allow";
  return cfg.modo === "dontAsk" ? "denegada (dontAsk)" : "pregunta a canUseTool";
}

const cfg = { hook: () => "allow", deny: ["Bash(rm *)"], ask: [], allow: ["Read"], modo: "bypassPermissions" };
console.log(evaluar("Bash(rm *)", cfg));
console.log(evaluar("Write", cfg));
console.log(evaluar("Write", { ...cfg, modo: "dontAsk", hook: undefined }));
console.log(evaluar("Read", { ...cfg, modo: "default", hook: undefined }));
`),
    options: opts(
      "denegada por regla\naprobada por modo\ndenegada (dontAsk)\naprobada por allow",
      "aprobada por modo\naprobada por modo\ndenegada (dontAsk)\naprobada por allow",
      "denegada por regla\naprobada por modo\npregunta a canUseTool\naprobada por allow",
      "denegada por regla\npregunta a canUseTool\ndenegada (dontAsk)\npregunta a canUseTool",
    ),
    correct: "a",
    explanation:
      "La primera llamada coincide con una regla deny, que se evalúa antes del modo: se deniega aunque sea bypassPermissions y el hook haya dicho allow. `Write` no está en ninguna lista: en bypassPermissions el modo la aprueba (allowedTools no restringe este modo). Con dontAsk lo que pediría aprobación se deniega sin llamar a canUseTool. `Read` tiene una regla allow y, en modo default, se aprueba por ella sin preguntar a nadie. Es una simulación de las reglas documentadas, no el SDK.",
  },
  {
    id: "sdk-canusetool-saltado",
    kind: "opcion",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "Tu app registra un callback `canUseTool` que rechaza escrituras fuera de `src/`. Pero el agente escribió en `.env` sin que el callback se enterara. Tienes `allowedTools: [\"Read\", \"Write\"]`. ¿Por qué, y cómo se arregla de forma fiable?",
    options: opts(
      "canUseTool solo se llama para herramientas MCP; hay que moverlo a mcpServers",
      "Hay que subir el effort del agente para que respete el callback",
      "Write está pre-aprobada por una regla allow, y lo aprobado antes nunca llega a canUseTool; se arregla con un hook PreToolUse (que se ejecuta también para llamadas ya aprobadas) o quitando Write de allowedTools",
      "Es un fallo del SDK: canUseTool debería llamarse siempre",
    ),
    correct: "c",
    explanation:
      "La documentación advierte en un recuadro: las herramientas auto-aprobadas (por una regla allow, `acceptEdits` o `bypassPermissions`) no llegan a `canUseTool`, así que las comprobaciones que pongas ahí se saltan en silencio. Para revisar también las llamadas que una regla allow aprueba, usa un hook `PreToolUse`, que se ejecuta también para ellas (y un deny de hook aplica incluso en bypassPermissions).",
  },
  {
    id: "sdk-resultado-sin-result",
    kind: "opcion",
    concepts: ["ai.agent-sdk"],
    difficulty: "trampa",
    prompt:
      "Con los tipos reales de `@anthropic-ai/claude-agent-sdk`, ¿qué línea del bucle da un error de compilación (strict)?",
    code: code("ts", `
for await (const m of query({ prompt, options })) {
  if (m.type === "result") {
    console.log(m.subtype);        // (1)
    console.log(m.total_cost_usd); // (2)
    console.log(m.session_id);     // (3)
    console.log(m.result);         // (4)
  }
}
`),
    options: opts(
      "La (1): subtype solo existe en los mensajes de sistema",
      "La (2): el coste solo se informa en los éxitos",
      "La (3): el session_id solo está en el mensaje de inicio",
      "La (4): result solo existe en la variante success; en los errores (error_max_turns y compañía) no, y el compilador da TS2339",
    ),
    correct: "d",
    explanation:
      "La documentación del bucle lo dice: el campo `result` solo está en la variante `success`, mientras que todas las variantes traen `total_cost_usd`, `usage`, `num_turns` y `session_id`. Lo comprobamos con el compilador de TypeScript 5.9.3 contra los tipos de la versión 0.3.358: las líneas (1) a (3) compilan y la (4) da `TS2339: Property 'result' does not exist on type 'SDKResultMessage'` (en concreto, falta en `SDKResultError`). Se arregla estrechando con `m.subtype === \"success\"`. Además, un `success` puede traer `is_error: true` si la API falló (límite de tasa, por ejemplo).",
  },
  {
    id: "programar-spec-plan-implementar-revisar",
    kind: "opcion",
    concepts: ["ai.programar-con-agentes"],
    difficulty: "base",
    prompt:
      "Vas a añadir limitación de tasa (rate limiting) a la API pública y aún no tienes claros los requisitos. Según la guía de buenas prácticas de Claude Code, ¿cuál es el flujo recomendado?",
    options: opts(
      "Pedir «implementa rate limiting» y revisar el resultado al final con tus propios ojos",
      "Pedir a Claude que te entreviste hasta poder escribir la especificación en un SPEC.md, empezar una sesión nueva para construir desde ella y revisar después el diff contra esa especificación con un revisor que no escribió el código",
      "Activar bypassPermissions para que Claude no se detenga a preguntar nada durante el desarrollo",
      "Copiar toda la especificación dentro de CLAUDE.md para que se cargue en cada sesión",
    ),
    correct: "b",
    explanation:
      "La guía propone exactamente eso: ante algo que aún no has pensado, pídele que te entreviste («interview me until you could write the spec, then write it to SPEC.md»), construye desde una sesión nueva con contexto limpio y una definición de hecho escrita, y revisa el diff contra la especificación con un subagente revisor (la guía añade «skip style», porque un revisor al que se le pide encontrar problemas siempre encontrará algo). Saltarse el permiso no acelera nada que importe, y CLAUDE.md es para lo que Claude no puede deducir y debe saber siempre, no para especificaciones de una tarea.",
  },
  {
    id: "programar-stop-bloqueos",
    kind: "predecir",
    concepts: ["ai.programar-con-agentes"],
    difficulty: "base",
    prompt:
      "Un hook Stop ejecuta tus tests cuando el agente quiere terminar y, si fallan, lo devuelve al trabajo; Claude Code corta tras un número de bloqueos seguidos. Este modelo simplificado usa un tope de 3 en la segunda ejecución. ¿Qué imprime?",
    code: code("js", `
function sesion(comprobaciones, tope) {
  let bloqueos = 0;
  for (const ok of comprobaciones) {
    if (ok) return "terminó tras " + bloqueos + " bloqueos";
    bloqueos++;
    if (bloqueos === tope) return "corta a los " + bloqueos + " bloqueos sin pasar";
  }
  return "sin más intentos";
}

console.log(sesion([false, false, true], 8));
console.log(sesion([false, false, false, false], 3));
`),
    options: opts(
      "terminó tras 3 bloqueos\ncorta a los 3 bloqueos sin pasar",
      "terminó tras 2 bloqueos\ncorta a los 4 bloqueos sin pasar",
      "terminó tras 2 bloqueos\nsin más intentos",
      "terminó tras 2 bloqueos\ncorta a los 3 bloqueos sin pasar",
    ),
    correct: "d",
    explanation:
      "En la primera ejecución las dos primeras comprobaciones fallan (dos bloqueos) y la tercera pasa: el agente termina tras 2 bloqueos. En la segunda, al tercer fallo seguido se llega al tope y se corta sin haber pasado. La documentación describe el patrón real: un hook `Stop` que sale con código 2 manda a stderr de vuelta a Claude como motivo para seguir, y si bloquea ocho veces seguidas sin llamada a herramienta entre medias, Claude Code anula el siguiente bloqueo y termina el turno. El valor 3 es solo para el ejemplo.",
  },
  {
    id: "programar-regla-sin-excepciones",
    kind: "opcion",
    concepts: ["ai.programar-con-agentes"],
    difficulty: "trampa",
    prompt:
      "Tu CLAUDE.md dice «NUNCA edites src/gen/ (cliente generado)». Claude lo respeta casi siempre, pero una vez lo tocó. La regla no admite excepciones. Según la guía de buenas prácticas de Claude Code, ¿qué haces?",
    options: opts(
      "Escribirla en mayúsculas y añadir IMPORTANT para que pese más",
      "Subir el nivel de esfuerzo (effort) del modelo",
      "Moverla a configuración que aplica el propio Claude Code: un hook PreToolUse que bloquea esa ruta o una regla deny sobre Edit en esa carpeta",
      "Hacer /compact con más frecuencia para que no se pierda del contexto",
    ),
    correct: "c",
    explanation:
      "La guía distingue instrucciones no deterministas (prompt, CLAUDE.md, skills: el modelo decide qué hacer con ellas) de las deterministas (hooks, reglas deny, ajustes gestionados: Claude Code las ejecuta siempre). Una regla sin excepciones pertenece a las segundas, y dice que si sigues añadiendo énfasis a una línea de CLAUDE.md que Claude se salta, es señal de que debe ser un hook. Un ejemplo de la propia guía para migraciones es una regla `Edit(./migrations/**)` en deny. Las otras opciones siguen dejándolo a juicio del modelo.",
  },
];
