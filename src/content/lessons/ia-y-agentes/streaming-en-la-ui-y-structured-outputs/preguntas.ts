import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ai-stream-trozos-cortados",
    kind: "predecir",
    concepts: ["ai.streaming-ui"],
    difficulty: "trampa",
    prompt:
      "Una respuesta SSE con dos eventos llega en tres paquetes de red, y el primero corta un dato por la mitad. Hay dos parsers: uno que trata cada paquete por separado y otro que acumula un búfer. ¿Qué imprime?",
    code: code("js", `
const paquetes = [
  'event: texto\\ndata: {"t":"Ho',
  'la"}\\n\\nevent: texto\\ndata: {"t":" mundo"}\\n',
  "\\n",
];

function ingenuo(paquetes) {
  const salida = [];
  for (const paquete of paquetes) {
    for (const bloque of paquete.split("\\n\\n")) {
      const m = bloque.match(/data: (.*)/);
      if (!m) continue;
      try {
        salida.push(JSON.parse(m[1]).t);
      } catch {
        salida.push("¡JSON roto!");
      }
    }
  }
  return salida;
}

function conBuffer(paquetes) {
  const salida = [];
  let resto = "";
  for (const paquete of paquetes) {
    resto += paquete;
    let fin;
    while ((fin = resto.indexOf("\\n\\n")) !== -1) {
      const bloque = resto.slice(0, fin);
      resto = resto.slice(fin + 2);
      salida.push(JSON.parse(bloque.match(/data: (.*)/)[1]).t);
    }
  }
  return salida;
}

console.log(ingenuo(paquetes).join("|"));
console.log(conBuffer(paquetes).join("|"));
`),
    options: opts(
      "Hola| mundo\nHola| mundo",
      "¡JSON roto!| mundo\nHola| mundo",
      "¡JSON roto!|¡JSON roto!\nHola| mundo",
      "Hola| mundo\n¡JSON roto!| mundo",
    ),
    correct: "b",
    explanation:
      "TCP y HTTP no respetan los límites de los eventos: el primer paquete acaba en mitad del JSON, así que el parser ingenuo intenta `JSON.parse('{\"t\":\"Ho')` y falla; el resto de ese evento (`la\"}`) no tiene `data:` y se pierde, y el segundo evento sí se lee entero. El parser con búfer solo procesa lo que ya tiene su línea en blanco final y deja el resto para el paquete siguiente. La especificación de SSE define los eventos por la línea vacía, no por el paquete; y si la conexión termina con un evento sin cerrar, ese evento se descarta.",
  },
  {
    id: "ai-stream-utf8-partido",
    kind: "predecir",
    concepts: ["ai.streaming-ui"],
    difficulty: "trampa",
    prompt:
      "Los bytes de «¡Añadir!» llegan en dos trozos, y el corte cae justo en mitad de la «ñ» (que en UTF-8 ocupa dos bytes). Se decodifican de dos maneras. ¿Qué imprime?",
    code: code("js", `
const bytes = new TextEncoder().encode("¡Añadir!");
const trozo1 = bytes.slice(0, 4);
const trozo2 = bytes.slice(4);

const a = new TextDecoder();
const sinStream = a.decode(trozo1) + a.decode(trozo2);

const b = new TextDecoder();
const conStream = b.decode(trozo1, { stream: true }) + b.decode(trozo2, { stream: true });

console.log(sinStream === "¡Añadir!");
console.log(conStream === "¡Añadir!");
console.log(sinStream.includes("\\uFFFD"));
console.log(sinStream.length, conStream.length);
`),
    options: opts(
      "true\ntrue\nfalse\n8 8",
      "false\ntrue\nfalse\n9 8",
      "true\ntrue\ntrue\n8 8",
      "false\ntrue\ntrue\n9 8",
    ),
    correct: "d",
    explanation:
      "Sin `{ stream: true }`, cada `decode` trata su trozo como el final de los datos: los bytes sueltos de la «ñ» se convierten en caracteres de reemplazo (U+FFFD), uno en cada trozo, y la cadena resultante tiene 9 caracteres en lugar de 8. Con `stream: true`, el decodificador retiene el byte incompleto hasta el siguiente trozo y devuelve «ñ» entera. MDN documenta la opción como el indicador de que seguirán más datos en llamadas posteriores. Por eso un lector de streams debe usar un único `TextDecoder` con `stream: true` para todo el cuerpo.",
  },
  {
    id: "ai-stream-abort-parcial",
    kind: "predecir",
    concepts: ["ai.streaming-ui"],
    difficulty: "base",
    prompt:
      "Un generador asíncrono simula un stream que respeta una señal de cancelación. El consumidor cancela cuando ya tiene al menos 3 caracteres. ¿Qué imprime?",
    code: code("js", `
async function* flujo(signal) {
  for (const trozo of ["Ho", "la", " mun", "do"]) {
    signal.throwIfAborted();
    await new Promise((r) => setTimeout(r, 10));
    yield trozo;
  }
}

const controlador = new AbortController();
let texto = "";
try {
  for await (const trozo of flujo(controlador.signal)) {
    texto += trozo;
    if (texto.length >= 3) controlador.abort();
  }
  console.log("completo");
} catch (error) {
  console.log(error.name);
}
console.log(texto);
console.log(controlador.signal.aborted);
`),
    options: opts(
      "AbortError\nHola\ntrue",
      "completo\nHola mundo\ntrue",
      "AbortError\n\ntrue",
      "AbortError\nHola mundo\nfalse",
    ),
    correct: "a",
    explanation:
      "Tras «Ho» (2 caracteres) y «la» (4), el consumidor llama a `abort()`. En la siguiente vuelta, el generador ejecuta `signal.throwIfAborted()`, que lanza el motivo de la cancelación: por defecto, una `DOMException` de nombre `AbortError`. El `catch` la recibe, el texto parcial («Hola») se conserva y `signal.aborted` es `true`. Cancelar no borra lo ya recibido: una UI que quiere conservar la respuesta parcial solo tiene que no vaciarla en el `catch`, y debe distinguir `AbortError` (una decisión del usuario) de un fallo de verdad.",
  },
  {
    id: "ai-stream-eventos-messages",
    kind: "opcion",
    concepts: ["ai.streaming-ui"],
    difficulty: "base",
    prompt:
      "Lees directamente el stream SSE de la Messages API de Claude (sin SDK). ¿Qué afirmación sobre los eventos es correcta según la documentación?",
    options: opts(
      "El texto llega en `message_start` y el motivo de parada en `message_stop`",
      "Un evento `ping` indica que el modelo ha terminado de generar",
      "El texto llega en eventos `content_block_delta` con `delta.type` igual a `\"text_delta\"`; el `stop_reason` llega en un `message_delta` cerca del final; y los `ping` pueden aparecer en cualquier momento y se ignoran",
      "El campo `usage` de `message_delta` es incremental: hay que sumar los valores de todos los eventos",
    ),
    correct: "c",
    explanation:
      "El flujo documentado es: `message_start` (un mensaje con `content` vacío), una serie de bloques de contenido (`content_block_start`, varios `content_block_delta`, `content_block_stop`), uno o más `message_delta` con los cambios del mensaje final (ahí va `stop_reason`) y un `message_stop`. Pueden aparecer eventos `ping` en cualquier punto. Los recuentos de `usage` de `message_delta` son acumulativos, no incrementales. Con el SDK no tienes que parsear esto a mano: `client.messages.stream(...)` expone un evento `text` y `finalMessage()`.",
  },
  {
    id: "ai-stream-error-tras-200",
    kind: "opcion",
    concepts: ["ai.streaming-ui"],
    difficulty: "trampa",
    prompt:
      "Tu cliente comprueba `res.ok` y empieza a leer el stream. A mitad de la respuesta llega `event: error` con `{\"type\":\"error\",\"error\":{\"type\":\"overloaded_error\"}}`. ¿Qué pasa y cómo se cubre?",
    options: opts(
      "La respuesta HTTP ya era un 200: el error viaja como un evento dentro del stream, así que hay que tratarlo en el bucle de lectura (y reenviarlo al navegador como evento propio si tu servidor hace de intermediario); comprobar `res.ok` no basta",
      "`fetch` rechaza la promesa con un error 529, y el `catch` habitual lo captura",
      "La API reintenta la petición automáticamente y continúa el stream donde se quedó",
      "Se puede ignorar: el texto parcial recibido ya es la respuesta completa",
    ),
    correct: "a",
    explanation:
      "La doc de errores de la API lo dice expresamente: un error puede producirse después de que la API devuelva un 200, y entonces no sigue los mecanismos habituales; la doc de streaming muestra el evento `error` (por ejemplo, `overloaded_error` en periodos de mucho uso) y aclara que el SDK no reintenta un error dentro de un stream. Con el SDK, tu código no recibe el evento: el SDK termina el stream y el código que lo lee recibe una excepción. Comprobado contra un servidor falso: el estado era 200 y el error llegó como evento.",
  },
  {
    id: "ai-stream-strictmode-efecto",
    kind: "opcion",
    concepts: ["ai.streaming-ui"],
    difficulty: "trampa",
    prompt:
      "Este componente arranca el stream en un efecto, sin función de limpieza. La fuente emite «Ho» y «la». Se renderiza dentro de `<StrictMode>` en desarrollo. ¿Qué ocurre?",
    code: code("tsx", `
function Respuesta({ fuente }: { fuente: (s: AbortSignal) => AsyncIterable<string> }) {
  const [texto, setTexto] = useState("");

  useEffect(() => {
    const controlador = new AbortController();
    (async () => {
      for await (const trozo of fuente(controlador.signal)) {
        setTexto((t) => t + trozo);
      }
    })();
  }, []);

  return <p>{texto}</p>;
}
`),
    options: opts(
      "Un solo stream: React ejecuta los efectos una vez al montar, también en StrictMode",
      "Dos streams, pero React cancela el primero al volver a ejecutar el efecto",
      "Dos streams, pero el segundo sustituye al primero y el texto sale correcto",
      "Dos streams a la vez: en desarrollo, StrictMode ejecuta un ciclo extra de setup+cleanup y, sin limpieza, el primero sigue vivo; el texto sale duplicado o entremezclado. La solución es abortar el controlador en la función de limpieza",
    ),
    correct: "d",
    explanation:
      "La doc de React sobre StrictMode: en desarrollo ejecuta un ciclo extra de setup+cleanup por cada efecto (setup → cleanup → setup) para revelar efectos sin limpieza; solo ocurre en desarrollo. Aquí no hay cleanup, así que el primer stream no se cancela y ambos escriben en el mismo estado. Comprobado ejecutando React 19.3.0 (build de desarrollo) con `learnreact/dom`: con esta fuente el texto acabó como «HoHolala»; añadiendo `return () => controlador.abort()` y comprobando `signal.aborted` antes de escribir, quedó «Hola», y sin StrictMode solo había una fuente. En producción el efecto corre una vez, pero la limpieza sigue siendo necesaria (por ejemplo, al desmontar el componente).",
  },
  {
    id: "ai-struct-validar-siempre",
    kind: "opcion",
    concepts: ["ai.structured-outputs"],
    difficulty: "trampa",
    prompt:
      "Usas `output_config.format` con un esquema JSON para que Claude responda con una estructura. ¿Por qué tu código debe validar igualmente la salida antes de usarla?",
    options: opts(
      "No hace falta: la API garantiza al 100 % que la salida cumple el esquema en cualquier circunstancia",
      "Porque la doc avisa de que en casos raros la respuesta puede no cumplir el esquema, de que una negativa o el límite de tokens pueden cortarla antes de tiempo (hay que mirar el `stop_reason` antes de parsear) y de que la API no impone algunos valores, como las longitudes de las cadenas, que debes comprobar tú",
      "Solo porque `JSON.parse` devuelve `any` en TypeScript",
      "Solo cuando usas streaming; sin streaming la salida siempre es válida",
    ),
    correct: "b",
    explanation:
      "La doc de salidas estructuradas dice que «en casos raros» una respuesta puede no coincidir con el esquema (en modelos posteriores a Claude 5.5, un `stop_reason` lo indica), que hay que comprobar el `stop_reason` antes de parsear porque una negativa o el límite de tokens pueden terminar la respuesta pronto, y que la API no impone las longitudes de cadena ni algunas palabras clave no estándar: «compruébalos en tu código». Y la validación en tiempo de ejecución es la única que existe en tiempo de ejecución: los tipos de TypeScript desaparecen al compilar. Tampoco depende del streaming.",
  },
  {
    id: "ai-struct-json-fallos",
    kind: "predecir",
    concepts: ["ai.structured-outputs"],
    difficulty: "trampa",
    prompt:
      "Una función intenta interpretar cuatro salidas de un modelo. ¿Qué imprime? (`error.name` de un fallo de `JSON.parse` es `SyntaxError`.)",
    code: code("js", `
function interpretar(texto) {
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch (error) {
    return error.name;
  }
  return typeof datos.asientos === "number" ? "ok" : "forma incorrecta";
}

const salidas = [
  '{"asientos":3}',
  '{"asientos":"3"}',
  '\`\`\`json\\n{"asientos":3}\\n\`\`\`',
  '{"asientos":3,"nom',
];
console.log(salidas.map(interpretar).join(","));
`),
    options: opts(
      "ok,ok,SyntaxError,SyntaxError",
      "ok,forma incorrecta,ok,SyntaxError",
      "ok,forma incorrecta,SyntaxError,SyntaxError",
      "ok,forma incorrecta,SyntaxError,forma incorrecta",
    ),
    correct: "c",
    explanation:
      "Hay tres fallos distintos y solo uno lo detecta `JSON.parse`: la tercera salida es un bloque de código de Markdown (no es JSON, `SyntaxError`) y la cuarta está cortada (`SyntaxError`); la segunda es JSON válido pero con el tipo equivocado (`\"3\"` en lugar de `3`), que `JSON.parse` acepta y solo la comprobación de forma detecta. Por eso la validación tiene dos pasos —parsear y comprobar la forma— y el segundo es el que protege al resto del código.",
  },
  {
    id: "ai-struct-zod-clave-extra",
    kind: "opcion",
    concepts: ["ai.structured-outputs"],
    difficulty: "base",
    prompt:
      "El modelo devuelve un campo extra que no está en tu esquema Zod 4. ¿Qué devuelve `safeParse`?",
    code: code("ts", `
const Plan = z.object({ nombre: z.string().max(10), plan: z.enum(["free", "pro"]) });

const r = Plan.safeParse({ nombre: "Ana", plan: "pro", confianza: 0.9 });
`),
    options: opts(
      "`r.success` es `true` y `r.data` es `{ nombre: \"Ana\", plan: \"pro\" }`: `z.object` descarta las claves desconocidas por defecto (con `z.strictObject` sería un error)",
      "`r.success` es `false`, porque hay una clave que el esquema no declara",
      "`r.success` es `true` y `r.data` conserva `confianza`",
      "`safeParse` lanza un `ZodError`",
    ),
    correct: "a",
    explanation:
      "La doc de Zod: por defecto, las claves no reconocidas se eliminan (`parse({ name: \"Yeller\", extraKey: true })` devuelve `{ name: \"Yeller\" }`); para que sean un error se usa `z.strictObject` (o `.strict()`). `safeParse` nunca lanza por datos inválidos: devuelve un resultado con `success` (`parse` es el que lanza `ZodError`). Comprobado con Zod 4.6.7: el dato extra se descarta y con `.strict()` falla con el código `unrecognized_keys`. Descartar claves es lo que quieres al validar la salida de un modelo: lo que no declaraste no entra en tu aplicación.",
  },
  {
    id: "ai-struct-tipo-inferido",
    kind: "opcion",
    concepts: ["ai.structured-outputs"],
    difficulty: "trampa",
    prompt:
      "Con Zod 4 y TypeScript 5.9 en modo estricto, ¿qué ocurre con cada una de las dos marcadas?",
    code: code("ts", `
import { z } from "zod";

const EsquemaPlan = z.object({
  nombre: z.string(),
  plan: z.enum(["free", "pro"]),
  asientos: z.int(),
});
type Plan = z.infer<typeof EsquemaPlan>;

declare const texto: string;
const r = EsquemaPlan.safeParse(JSON.parse(texto));

const a: Plan = r.data;              // (1)
if (r.success) {
  const b: Plan = r.data;            // (2)
}
`),
    options: opts(
      "Las dos compilan, porque `JSON.parse` devuelve `any` y eso se propaga",
      "(1) compila y (2) da error",
      "Ninguna compila: `Plan` no se puede usar como tipo de una variable",
      "(1) da error TS2322 porque, fuera de la comprobación de `success`, `r.data` puede ser `undefined`; (2) compila, con `data` de tipo `{ nombre: string; plan: \"free\" | \"pro\"; asientos: number }`",
    ),
    correct: "d",
    explanation:
      "Comprobado con el compilador de TypeScript 5.9.3 y Zod 4.6.7: `JSON.parse` devuelve `any`, pero `safeParse` recibe `unknown` y devuelve un resultado cuyo `data` es `Plan | undefined` hasta que se estrecha con `r.success`; la línea (1) da TS2322 y la (2) compila. `z.infer` deriva el tipo del esquema: una sola fuente de verdad en lugar de un esquema y una interfaz que se desincronizan. El tipo solo es cierto DESPUÉS de que la validación en tiempo de ejecución lo haya comprobado.",
  },
  {
    id: "ai-struct-parse-sdk-truncado",
    kind: "opcion",
    concepts: ["ai.structured-outputs"],
    difficulty: "trampa",
    prompt:
      "Usas `client.messages.parse({ ..., output_config: { format: zodOutputFormat(Esquema) } })` (SDK de TypeScript 1.25.0) y el modelo agota `max_tokens`, así que el texto es `{\"nombre\":\"Ana\",\"pl`. ¿Qué ocurre?",
    options: opts(
      "Devuelve `parsed_output` con un objeto parcial `{ nombre: \"Ana\" }`",
      "Devuelve `parsed_output: null` sin lanzar nada",
      "Lanza un `AnthropicError` («Failed to parse structured output»): tu código debe comprobar el `stop_reason` y capturar el error, no asumir que `parsed_output` existe",
      "Reintenta automáticamente la petición con un `max_tokens` mayor",
    ),
    correct: "c",
    explanation:
      "Comprobado contra un servidor HTTP falso: con una salida cortada (`stop_reason: \"max_tokens\"`), un texto que no es JSON y un JSON que no cumple el esquema Zod, `parse()` lanzó un `AnthropicError`. Coincide con el consejo de la doc: comprobar el `stop_reason` antes de parsear, porque una negativa o el límite de tokens pueden cortar la respuesta. El SDK tampoco reintenta con otro `max_tokens`: los reintentos automáticos son para errores de red y de servidor, no para respuestas incompletas. Cada fallo de validación es una excepción que tu ruta debe traducir a un error controlado.",
  },
];
