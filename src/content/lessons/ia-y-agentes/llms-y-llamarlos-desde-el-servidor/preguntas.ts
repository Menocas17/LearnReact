import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ai-llm-token-palabras",
    kind: "opcion",
    concepts: ["ai.llms"],
    difficulty: "trampa",
    prompt:
      "Para contener el coste, el equipo de DevBoard añade al system prompt «responde en un máximo de 100 palabras». ¿Qué afirmación es correcta según la documentación de Claude?",
    options: opts(
      "Es un límite exacto: el modelo cuenta palabras igual que la facturación",
      "La facturación cuenta palabras, así que 100 palabras cuestan siempre lo mismo",
      "El modelo y la facturación trabajan con tokens, no con palabras: un límite en palabras es poco fiable (la doc recomienda pedir un número de frases o párrafos) y el tope duro es `max_tokens`, que puede cortar la respuesta a mitad de frase",
      "`max_tokens` fija la longitud que el modelo intentará alcanzar, así que basta con ponerlo igual al número de palabras que quieres",
    ),
    correct: "c",
    explanation:
      "Un token puede ser una palabra, una parte de palabra, un carácter o incluso un byte, y cuántos caracteres representa depende del modelo y del idioma. Por eso la doc de latencia avisa de que pedir un número exacto de palabras es menos eficaz que pedir un límite de frases o párrafos. `max_tokens` es un límite máximo, no un objetivo: cuando se alcanza, la respuesta se corta, quizá a mitad de frase o de palabra. Y `max_tokens = 100` no equivale a 100 palabras.",
  },
  {
    id: "ai-llm-historial-acumulado",
    kind: "predecir",
    concepts: ["ai.llms"],
    difficulty: "trampa",
    prompt:
      "Simulación (no llama a ningún modelo): una conversación de tres turnos. En cada petición se reenvía el historial completo (mensajes del usuario y respuestas anteriores) más el mensaje nuevo. Los números son tokens. ¿Qué imprime?",
    code: code("js", `
const turnos = [
  { usuario: 20, respuesta: 100 },
  { usuario: 15, respuesta: 80 },
  { usuario: 30, respuesta: 120 },
];

let historial = 0;
const entradas = [];
for (const turno of turnos) {
  entradas.push(historial + turno.usuario);
  historial += turno.usuario + turno.respuesta;
}

console.log(entradas.join(","));
console.log(entradas.reduce((a, b) => a + b, 0));
`),
    options: opts(
      "20,135,245\n400",
      "20,35,65\n120",
      "120,215,365\n700",
      "20,135,245\n365",
    ),
    correct: "a",
    explanation:
      "La API no recuerda nada entre llamadas: la entrada del turno 2 es todo el turno 1 (20 + 100) más el mensaje nuevo (15) = 135, y la del turno 3 es 120 + 95 + 30 = 245. La suma de entradas facturadas es 400, no los 365 tokens distintos que hay en la conversación, porque cada token antiguo se vuelve a enviar (y a pagar) en cada turno. La doc de ventanas de contexto lo describe así: la entrada y la salida de un turno pasan a formar parte de la entrada del siguiente.",
  },
  {
    id: "ai-llm-max-tokens-corte",
    kind: "predecir",
    concepts: ["ai.llms"],
    difficulty: "base",
    prompt:
      "Simulación del efecto de `max_tokens` (no llama a ningún modelo): el «modelo» iba a generar siete tokens. ¿Qué imprime?",
    code: code("js", `
const tokens = ["El ", "plan ", "pro ", "inclu", "ye ", "tres ", "usuarios."];

function generar(maxTokens) {
  const salida = tokens.slice(0, maxTokens);
  const stopReason = salida.length < tokens.length ? "max_tokens" : "end_turn";
  return { texto: salida.join(""), stopReason };
}

const corta = generar(4);
console.log(corta.texto);
console.log(corta.stopReason);
console.log(generar(10).stopReason);
`),
    options: opts(
      "El plan pro incluye\nmax_tokens\nend_turn",
      "El plan pro inclu\nend_turn\nend_turn",
      "El plan pro \nmax_tokens\nend_turn",
      "El plan pro inclu\nmax_tokens\nend_turn",
    ),
    correct: "d",
    explanation:
      "`slice(0, 4)` se queda con cuatro tokens: «El », «plan », «pro » e «inclu», así que el texto acaba a mitad de palabra y el motivo de parada es `max_tokens`. Con `maxTokens = 10` caben los siete y termina con `end_turn`. La doc de latencia lo describe igual: al llegar a `max_tokens` la API corta la respuesta, quizá a mitad de frase o de palabra. Por eso el código que usa el texto debe mirar el `stop_reason`.",
  },
  {
    id: "ai-llm-ventana-desbordada",
    kind: "opcion",
    concepts: ["ai.llms"],
    difficulty: "trampa",
    prompt:
      "Usas un modelo Claude 4.5 o posterior con una ventana de contexto de 200.000 tokens (la doc tiene una tabla con la ventana de cada modelo). Caso A: envías 250.000 tokens de entrada. Caso B: envías 150.000 tokens de entrada con `max_tokens: 64000`. ¿Qué ocurre según la doc?",
    options: opts(
      "A y B devuelven un error 400, porque entrada más salida máxima no cabe en la ventana",
      "A devuelve un 400 `invalid_request_error` («prompt is too long»); B se acepta y, si la generación llega al límite de la ventana, termina con `stop_reason: \"model_context_window_exceeded\"`",
      "A se acepta y la API descarta en silencio los tokens más antiguos; B devuelve un 400",
      "A se acepta y se corta la respuesta; B devuelve un 400 porque `max_tokens` no puede pasar de la mitad de la ventana",
    ),
    correct: "b",
    explanation:
      "Si la entrada por sí sola supera la ventana, la API devuelve un 400 `invalid_request_error` en todos los modelos. En los modelos Claude 4.5 y posteriores, si la entrada cabe pero entrada + `max_tokens` la supera, la API acepta la petición y la generación puede terminar con `stop_reason: \"model_context_window_exceeded\"`; en modelos anteriores devolvía un error de validación. La ventana la comparten la entrada (sistema, mensajes, definiciones de herramientas) y la salida del modelo.",
  },
  {
    id: "ai-llm-ttft-streaming",
    kind: "opcion",
    concepts: ["ai.llms"],
    difficulty: "base",
    prompt:
      "El chat de DevBoard no muestra nada hasta que el modelo termina la respuesta completa. Ya mides el tiempo hasta el primer token (TTFT) y el tiempo total. Según la doc de Claude sobre latencia, ¿qué aporta activar el streaming?",
    options: opts(
      "Reduce el coste, porque los tokens enviados en streaming se facturan a menor precio",
      "Cambia el transporte a WebSocket, que es más rápido que HTTP",
      "Elimina la necesidad de fijar `max_tokens`, porque el usuario puede cortar la respuesta cuando quiera",
      "Mejora la capacidad de respuesta percibida: el usuario empieza a ver texto sin esperar a la respuesta completa; para reducir la latencia en sí, la doc sigue recomendando acortar el prompt y la salida o elegir otro modelo",
    ),
    correct: "d",
    explanation:
      "La doc de latencia presenta el streaming como una forma de mejorar la capacidad de respuesta percibida (el usuario ve la salida a medida que se genera), y por eso el TTFT es la métrica relevante. No afirma ningún descuento, y el transporte es HTTP con eventos enviados por el servidor, no WebSocket. `max_tokens` sigue siendo el tope duro de la generación. Reducir la latencia en sí es otra tarea: elegir el modelo adecuado y reducir los tokens de entrada y salida.",
  },
  {
    id: "ai-llm-alucinacion-tecnica",
    kind: "opcion",
    concepts: ["ai.llms"],
    difficulty: "base",
    prompt:
      "El asistente de DevBoard respondió «tienes asignada la tarea Migrar a Postgres 18», que no existe. ¿Qué cambio ataca la causa según la doc de Claude sobre cómo reducir alucinaciones?",
    options: opts(
      "Incluir en la petición las tareas reales del usuario, indicar que responda solo con ellas, permitirle decir que no lo sabe y pedirle una cita literal por cada afirmación para poder comprobarla",
      "Subir `max_tokens`, para que el modelo tenga espacio de sobra para verificar lo que dice",
      "Poner la temperatura a 0: con ella el modelo es determinista y, por tanto, nunca inventa",
      "Activar el streaming, para que el usuario vea el error antes",
    ),
    correct: "a",
    explanation:
      "La doc de reducción de alucinaciones recomienda, entre otras cosas: dejar que Claude diga «no lo sé», anclar las respuestas en citas literales de los documentos que le das, verificar con citas (retirar lo que no tenga respaldo) y restringirlo a la información proporcionada. Aun así avisa de que estas técnicas reducen las alucinaciones, no las eliminan: hay que validar la información crítica. La temperatura 0 tampoco garantiza nada: el glosario aclara que ni siquiera hace la salida totalmente determinista.",
  },
  {
    id: "ai-arq-public-key-nextjs",
    kind: "opcion",
    concepts: ["ai.arquitectura"],
    difficulty: "trampa",
    prompt:
      "En una revisión de código ves esto en un componente de cliente de DevBoard. ¿Qué conclusión es correcta?",
    code: code("ts", `
// .env.local:  NEXT_PUBLIC_ANTHROPIC_API_KEY=<tu clave>
// components/chat.tsx ("use client")
const client = new Anthropic({
  apiKey: process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY,
  dangerouslyAllowBrowser: true,
});
`),
    options: opts(
      "Es seguro: `.env.local` está en `.gitignore`, así que la clave no se publica",
      "Es seguro si la página exige iniciar sesión",
      "Next.js sustituye `process.env.NEXT_PUBLIC_*` por su valor en el JavaScript que recibe cada visitante, así que la clave queda publicada: hay que rotarla, guardarla sin el prefijo y usarla solo en el servidor",
      "Es seguro si se minifica el bundle, porque la clave deja de ser legible",
    ),
    correct: "c",
    explanation:
      "La doc de Next.js explica que las variables con prefijo `NEXT_PUBLIC_` se incrustan en el bundle en tiempo de build y llegan al navegador; las demás solo existen en Node.js. `.gitignore` protege el repositorio, no el bundle; iniciar sesión no impide que un usuario autenticado lea el JavaScript; minificar no es cifrar. El propio SDK bloquea por defecto su uso en navegadores y obliga a escribir `dangerouslyAllowBrowser` precisamente porque expone la clave. La doc de Claude lo resume: mantén las claves fuera del control de versiones, del código de cliente y de los prompts. Una clave que ya se publicó debe desactivarse o borrarse en la consola.",
  },
  {
    id: "ai-arq-env-expuestas",
    kind: "predecir",
    concepts: ["ai.arquitectura"],
    difficulty: "base",
    prompt:
      "Simulación de la regla de Next.js (no ejecuta Next.js): solo las variables cuyo nombre empieza exactamente por `NEXT_PUBLIC_` llegan al navegador. ¿Qué imprime?",
    code: code("js", `
const env = {
  ANTHROPIC_API_KEY: "ficticia-1",
  NEXT_PUBLIC_SITE_URL: "https://devboard.example",
  NEXT_PUBLIC_ANTHROPIC_API_KEY: "ficticia-2",
  MI_NEXT_PUBLIC_TOKEN: "ficticia-3",
  next_public_secret: "ficticia-4",
};

const alNavegador = Object.keys(env).filter((nombre) => nombre.startsWith("NEXT_PUBLIC_"));
console.log(alNavegador.length);
console.log(alNavegador.filter((nombre) => /KEY/.test(nombre)).join(","));
`),
    options: opts(
      "3\nANTHROPIC_API_KEY,NEXT_PUBLIC_ANTHROPIC_API_KEY",
      "2\nNEXT_PUBLIC_ANTHROPIC_API_KEY",
      "2\n",
      "4\nNEXT_PUBLIC_ANTHROPIC_API_KEY",
    ),
    correct: "b",
    explanation:
      "`startsWith` distingue mayúsculas y exige el prefijo al principio: pasan `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_ANTHROPIC_API_KEY`, pero no `MI_NEXT_PUBLIC_TOKEN` ni `next_public_secret`. De las dos que pasan, solo la segunda contiene `KEY`: es un secreto publicado por un nombre mal elegido. `ANTHROPIC_API_KEY`, sin prefijo, se queda en el servidor.",
  },
  {
    id: "ai-arq-429-tope-de-gasto",
    kind: "opcion",
    concepts: ["ai.arquitectura"],
    difficulty: "trampa",
    prompt:
      "A mitad de mes, todas las peticiones del asistente fallan con un 429. El cuerpo del error trae `\"type\": \"rate_limit_error\"` y `\"details\": { \"error_code\": \"enforced_spend_limit_reached\" }`, y la respuesta no incluye cabecera `retry-after`. ¿Qué haces?",
    options: opts(
      "No reintentar automáticamente: es el tope mensual de gasto de la organización. Hay que pedir un tope mayor (o esperar a que se restablezca) y mostrar a los usuarios que el asistente no está disponible",
      "Reintentar con espera exponencial: es un límite de peticiones por minuto y se levanta solo",
      "Bajar `max_tokens`: el 429 indica que las respuestas son demasiado largas",
      "Rotar la API key: el 429 significa que la clave está comprometida",
    ),
    correct: "a",
    explanation:
      "La doc de límites de la API explica que, al alcanzar el tope de gasto del nivel, el uso se pausa hasta las 00:00 UTC del día 1 del mes siguiente (salvo que pidas un límite mayor) y que esas peticiones devuelven un 429 de tipo `rate_limit_error` sin `retry-after`; el campo `error.details.error_code` con valor `enforced_spend_limit_reached` permite distinguirlo de un límite de ritmo. Reintentar, incluidos los reintentos automáticos del SDK, falla hasta que se restablezca el acceso. Un 429 por límite de ritmo sí trae normalmente `retry-after` y se resuelve esperando.",
  },
  {
    id: "ai-arq-reintentos-sdk",
    kind: "opcion",
    concepts: ["ai.arquitectura"],
    difficulty: "trampa",
    prompt:
      "Con `new Anthropic({ apiKey, baseURL })` (sin más opciones), una sola llamada a `client.messages.create(...)` llega a un servidor falso. ¿Cuántas peticiones HTTP recibe el servidor si siempre responde 529 `overloaded_error`, y cuántas si siempre responde 401 `authentication_error`?",
    options: opts(
      "1 y 1: el SDK nunca reintenta",
      "3 y 3: reintenta todos los errores",
      "1 y 3: reintenta solo los errores de autenticación",
      "3 y 1: el SDK reintenta (2 veces por defecto) los errores transitorios como el 529, pero no un 401",
    ),
    correct: "d",
    explanation:
      "Comprobado ejecutando el SDK contra un servidor HTTP local: con `maxRetries` por defecto (2), un 529 produce 3 peticiones en total (la original y 2 reintentos) y un 401 produce 1, porque una credencial inválida no mejora al reintentar (un 400 tampoco se reintenta). Con `maxRetries: 0`, el 529 llega una sola vez. La doc de la API señala que el SDK incluye lógica de reintentos y que un 429 de tope de gasto no se arregla reintentando. Esto es comportamiento del SDK instalado (1.25.0 en esta revisión): consulta su README si cambia.",
  },
  {
    id: "ai-arq-endpoint-sin-sesion",
    kind: "opcion",
    concepts: ["ai.arquitectura"],
    difficulty: "base",
    prompt:
      "Tu Route Handler `/api/chat` llama al modelo con la clave del servidor, pero no comprueba la sesión ni limita nada. La clave no está en el navegador. ¿Qué riesgo queda y cómo se arregla?",
    options: opts(
      "Ninguno: la clave sigue siendo secreta, así que nadie puede gastar tu cuota",
      "Cualquiera que conozca la URL puede hacer que tu servidor llame al modelo con tu clave y gaste tu dinero y tu cuota; se arregla comprobando el usuario, limitando peticiones por usuario, validando el tamaño de la entrada y fijando `max_tokens` en el servidor",
      "El único riesgo es un error de CORS; se arregla añadiendo cabeceras",
      "Se arregla no enlazando la ruta desde ninguna página, para que nadie la encuentre",
    ),
    correct: "b",
    explanation:
      "Ocultar la clave no protege el endpoint: tu servidor actúa como un proxy gratuito hacia un servicio de pago. La defensa son los controles de backend que ya conoces (comprobar quién llama con `getCurrentUser()`, limitar peticiones por usuario, validar y acotar la entrada: número de mensajes y longitud) más uno propio de los LLM: decidir en el servidor el modelo y `max_tokens`, ignorando lo que mande el cliente. Una URL no enlazada sigue siendo accesible, y CORS es un control del navegador que no impide llamadas desde otros clientes.",
  },
];
