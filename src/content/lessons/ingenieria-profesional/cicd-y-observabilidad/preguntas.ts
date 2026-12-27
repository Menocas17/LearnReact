import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cicd-destino-del-despliegue",
    kind: "predecir",
    concepts: ["eng.cicd"],
    difficulty: "trampa",
    prompt:
      "Modelo de las reglas por defecto de una plataforma de previews (la rama de producción es main). ¿Qué imprime?",
    code: code("js", `
function destino({ evento, rama, produccion, primero = false }) {
  if (primero) return "production";
  if (evento === "pull_request") return "preview";
  return rama === produccion ? "production" : "preview";
}

const casos = [
  { evento: "push", rama: "main", produccion: "main" },
  { evento: "push", rama: "feature/cupones", produccion: "main" },
  { evento: "pull_request", rama: "main", produccion: "main" },
  { evento: "push", rama: "feature/cupones", produccion: "main", primero: true },
];

for (const caso of casos) console.log(destino(caso));
`),
    options: opts(
      "production\nproduction\npreview\nproduction",
      "production\npreview\nproduction\nproduction",
      "production\npreview\npreview\nproduction",
      "preview\npreview\npreview\nproduction",
    ),
    correct: "c",
    explanation:
      "Según la documentación de Vercel (Environments), por defecto un push a la rama de producción crea un despliegue de producción, un push a cualquier otra rama o un pull request crea una preview, y el primer despliegue de un proyecto nuevo es siempre de producción aunque venga de otra rama. El modelo implementa esas reglas: el caso 3 es un pull request, que es preview aunque su rama se llame main, y el caso 4 es el primer despliegue.",
  },
  {
    id: "cicd-promover-una-preview",
    kind: "opcion",
    concepts: ["eng.cicd"],
    difficulty: "trampa",
    prompt:
      "Una preview lleva dos días validada por QA. En el panel de Vercel usas \"Promote to Production\" sobre esa preview. ¿Qué ocurre según la documentación de Vercel?",
    options: opts(
      "Las URL de producción apuntan a ese mismo build, tal cual, sin construir de nuevo y con las variables de Preview.",
      "Vercel reconstruye el despliegue con las variables de entorno de Production y después asigna los dominios de producción.",
      "Vercel copia las variables de Preview al entorno de Production y despliega la rama principal.",
      "No es posible: una preview solo llega a producción fusionando su rama en la de producción.",
    ),
    correct: "b",
    explanation:
      "La FAQ de la doc de Environments lo dice: promover una preview reconstruye con las variables de Production y luego asigna los dominios; las variables de Preview no se usan en ese build. Si lo que quieres es no reconstruir, la doc describe otra vía: un despliegue de producción \"staged\" (con la asignación automática de dominios desactivada), que se promociona sin reconstruir. Por eso lo que QA validó en una preview no es, byte a byte, lo que acaba en producción.",
  },
  {
    id: "cicd-entorno-con-revisores",
    kind: "opcion",
    concepts: ["eng.cicd"],
    difficulty: "base",
    prompt:
      "En un workflow de GitHub Actions, el job `deploy` declara `environment: production`, y ese entorno tiene configurados revisores obligatorios. El job llega a ejecutarse tras pasar los checks. ¿Qué ocurre con `deploy`?",
    options: opts(
      "Empieza a ejecutarse y el revisor recibe un aviso para que lo apruebe cuando pueda.",
      "Se marca como skipped hasta que alguien haga un nuevo push.",
      "Falla de inmediato por no tener aprobación previa.",
      "No empieza hasta que un revisor lo aprueba, y GitHub crea un objeto de despliegue asociado al entorno.",
    ),
    correct: "d",
    explanation:
      "La doc de GitHub (control de despliegues) dice que los jobs que referencian un entorno con revisores obligatorios esperan una aprobación antes de empezar, que no empiezan hasta que pasen todas las reglas de protección del entorno (también un wait timer o restricciones de rama) y que GitHub crea un objeto de despliegue para seguirlo. No falla ni se salta: queda a la espera. Las variables y secretos propios del entorno acompañan a esta protección, que es la razón de usar entornos y no un simple `if`.",
  },
  {
    id: "cicd-public-env-y-artefacto",
    kind: "opcion",
    concepts: ["eng.cicd", "next.deploy"],
    difficulty: "trampa",
    prompt:
      "Construyes una vez la imagen de Docker de la tienda en CI (con `NEXT_PUBLIC_API_URL` apuntando a staging) y la promueves sin reconstruir a producción, donde el contenedor arranca con `NEXT_PUBLIC_API_URL` de producción. El navegador sigue llamando a la API de staging. ¿Por qué?",
    options: opts(
      "Next.js sustituyó process.env.NEXT_PUBLIC_API_URL por su valor al ejecutar next build, y la aplicación ya construida no responde a cambios en esa variable.",
      "Docker ignora las variables de entorno que empiezan por NEXT_PUBLIC_.",
      "El navegador cachea la variable de entorno en el localStorage la primera vez que se carga.",
      "Las variables NEXT_PUBLIC_ solo se leen en Server Components, no en el navegador.",
    ),
    correct: "a",
    explanation:
      "La doc de variables de entorno de Next.js lo describe: las NEXT_PUBLIC_ se incrustan (inline) en el JavaScript del cliente en tiempo de build, y tras construir, la app deja de responder a cambios en ellas; menciona expresamente construir una imagen de Docker y desplegarla en varios entornos. Para valores que cambian por entorno hay que leerlos en servidor o servirlos desde tu propia API. Es un ejemplo de por qué \"construir una vez y promover\" no es gratis en Next.js. La lección de dependencias y variables de entorno lo trata con más detalle.",
  },
  {
    id: "obs-digest-y-logs-del-servidor",
    kind: "opcion",
    concepts: ["eng.observabilidad"],
    difficulty: "trampa",
    prompt:
      "En producción, un Server Component lanza `new Error(\"db password=hunter2\")`. El usuario ve tu error.tsx con un mensaje genérico y un `digest` (en una prueba real, \"2672540128\"). ¿Cómo encuentras el error verdadero?",
    options: opts(
      "Pidiendo al usuario una captura de la consola del navegador, donde aparece el mensaje original.",
      "Activando productionBrowserSourceMaps para que el navegador traduzca el mensaje.",
      "Buscando ese digest en los registros del servidor, que es donde se guardó el error con el mensaje y la traza originales (por ejemplo, desde el hook onRequestError de instrumentation.ts).",
      "Reproduciéndolo en desarrollo, porque en producción el error original no se registra en ningún sitio.",
    ),
    correct: "c",
    explanation:
      "Según la doc de error.js, los errores de Server Components llegan al cliente con un mensaje genérico y un identificador `error.digest`, que sirve para casar el error con los logs del servidor; es una medida para no filtrar detalles sensibles. En la prueba con Next 16.4.6, el HTML del error llevaba el digest 2672540128 y no contenía el texto de la contraseña, mientras que el hook onRequestError de instrumentation.ts recibió el mensaje original junto al mismo digest. Los source maps del navegador no tienen nada que ver con errores del servidor.",
  },
  {
    id: "obs-source-maps-en-produccion",
    kind: "opcion",
    concepts: ["eng.observabilidad"],
    difficulty: "base",
    prompt:
      "Tu herramienta de errores muestra una traza del navegador del tipo `at c (chunks/0ix6wukh.js:1:233)`. En next.config.ts no hay nada sobre mapas. ¿Qué haría falta para poder relacionar esa posición con tu código, y qué cuesta?",
    options: opts(
      "Nada: las trazas de producción siempre se traducen solas a tus archivos originales.",
      "Poner NODE_ENV=development en el servidor de producción.",
      "Actualizar React; las versiones recientes incluyen los nombres originales.",
      "Generar source maps de producción (productionBrowserSourceMaps: true): se escriben junto a los archivos JS y Next.js los sirve, lo que expone tu código fuente a quien los pida y aumenta el tiempo y la memoria del build.",
    ),
    correct: "d",
    explanation:
      "La doc de productionBrowserSourceMaps dice que en producción están desactivados para no filtrar tu código en el cliente, que al activarlos se escriben en el mismo directorio que los JS y Next.js los sirve, y que aumentan el tiempo de build y el uso de memoria. En la prueba, la compilación sin la opción generó 0 archivos .map y con ella 10 (9 de los 10 chunks JS terminaban en un comentario sourceMappingURL). Qué hacer con ellos (servirlos o subirlos solo a tu herramienta de errores) depende de tu proveedor: consulta su documentación.",
  },
  {
    id: "obs-vlq-columnas",
    kind: "predecir",
    concepts: ["eng.observabilidad"],
    difficulty: "trampa",
    prompt:
      "El campo mappings de un source map codifica posiciones como diferencias en VLQ base64. Este código lee el primer y el cuarto campo (columna generada y columna original) de dos segmentos. ¿Qué imprime?",
    code: code("js", `
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function vlq(texto) {
  const valores = [];
  let acumulado = 0;
  let desplazamiento = 0;
  for (const caracter of texto) {
    const digito = B64.indexOf(caracter);
    acumulado += (digito & 31) << desplazamiento;
    if (digito & 32) {
      desplazamiento += 5;
    } else {
      valores.push(acumulado & 1 ? -(acumulado >> 1) : acumulado >> 1);
      acumulado = 0;
      desplazamiento = 0;
    }
  }
  return valores;
}

let colGenerada = 0;
let colOriginal = 0;
for (const segmento of "AAAO,SAASA".split(",")) {
  const campos = vlq(segmento);
  colGenerada += campos[0];
  colOriginal += campos[3];
  console.log(colGenerada + " -> " + colOriginal);
}
`),
    options: opts(
      "0 -> 7\n9 -> 16",
      "0 -> 7\n9 -> 9",
      "0 -> 14\n18 -> 32",
      "0 -> 7\n18 -> 25",
    ),
    correct: "a",
    explanation:
      "Cada letra base64 aporta 5 bits y el bit menos significativo del valor final es el signo, así que \"O\" (14) es +7 y \"S\" (18) es +9. Los campos de un segmento son diferencias respecto al anterior: la columna original del segundo segmento es 7 + 9 = 16, no 9; y la columna generada es 0 + 9. Esa acumulación es la que hay que replicar para localizar el original, y es lo que hace el ejercicio. Fuente: la especificación ECMA-426.",
  },
  {
    id: "obs-error-o-unhandledrejection",
    kind: "opcion",
    concepts: ["eng.observabilidad"],
    difficulty: "trampa",
    prompt:
      "Registras `window.addEventListener(\"error\", ...)` para enviar errores del cliente. Un handler de clic hace `async () => { await guardar(); }` y `guardar()` lanza sin que nadie capture el error. ¿Qué evento de window se dispara según MDN?",
    options: opts(
      "error, igual que en un handler síncrono.",
      "unhandledrejection, no error.",
      "Los dos, primero error y después unhandledrejection.",
      "Ninguno: solo se escribe en la consola.",
    ),
    correct: "b",
    explanation:
      "MDN: el evento error de window se genera solo para errores de script lanzados de forma síncrona (carga inicial, handlers de eventos). Si una promesa se rechaza (incluido un throw sin capturar dentro de una función async) y no tiene manejador de rechazo, se dispara unhandledrejection en su lugar. Para no perder errores en un handler asíncrono hay que escuchar los dos eventos. Además, MDN avisa de que los rechazos de scripts de otro origen no lo disparan.",
  },
  {
    id: "obs-callbacks-de-createroot",
    kind: "opcion",
    concepts: ["eng.observabilidad"],
    difficulty: "trampa",
    prompt:
      "Una app de React tiene `<Boundary><Widget /></Boundary>`, donde Boundary es un Error Boundary y Widget lanza un error al renderizar. Creaste la raíz con `createRoot(container, { onCaughtError, onUncaughtError, onRecoverableError })`. ¿Qué callback se llama?",
    options: opts(
      "onUncaughtError, porque Widget lanzó el error sin controlarlo.",
      "onRecoverableError, porque Boundary permite que la app se recupere.",
      "onCaughtError, con el error y un errorInfo con componentStack.",
      "Ninguno: los Error Boundary impiden que React avise de los errores.",
    ),
    correct: "c",
    explanation:
      "La referencia de createRoot define onCaughtError como el callback para errores que captura un Error Boundary (recibe el error y un errorInfo con componentStack), onUncaughtError para los que no capturó ninguno, y onRecoverableError para los errores de los que React se recupera automáticamente. Se comprobó ejecutando React 19 con react-dom/client: con el Boundary, solo se llamó a onCaughtError, con el mensaje original y la pila de componentes como texto.",
  },
  {
    id: "obs-redaccion-por-clave",
    kind: "predecir",
    concepts: ["eng.observabilidad"],
    difficulty: "trampa",
    prompt:
      "Un logger redacta valores según el NOMBRE de la clave. ¿Qué imprime?",
    code: code("js", `
const campos = {
  usuario: "ana",
  password: "hunter2",
  cabeceras: { Authorization: "Bearer x", accept: "json" },
  intentos: 3,
};

const secreto = (clave) => /password|token|authorization/i.test(clave);
const reemplazo = (clave, valor) => (secreto(clave) ? "[REDACTED]" : valor);

console.log(JSON.stringify(campos, reemplazo));
console.log(JSON.stringify({ err: new Error("db password=hunter2") }, reemplazo));
console.log(JSON.stringify({ msg: "db password=hunter2" }, reemplazo));
`),
    options: opts(
      "{\"usuario\":\"ana\",\"password\":\"[REDACTED]\",\"cabeceras\":{\"Authorization\":\"[REDACTED]\",\"accept\":\"json\"},\"intentos\":3}\n{\"err\":{\"message\":\"db password=[REDACTED]\"}}\n{\"msg\":\"db password=[REDACTED]\"}",
      "{\"usuario\":\"ana\",\"password\":\"[REDACTED]\",\"cabeceras\":{\"Authorization\":\"[REDACTED]\",\"accept\":\"json\"},\"intentos\":3}\n{\"err\":{}}\n{\"msg\":\"[REDACTED]\"}",
      "{\"usuario\":\"ana\",\"password\":\"[REDACTED]\",\"cabeceras\":{\"Authorization\":\"[REDACTED]\",\"accept\":\"json\"},\"intentos\":3}\n{\"err\":\"[REDACTED]\"}\n{\"msg\":\"db password=hunter2\"}",
      "{\"usuario\":\"ana\",\"password\":\"[REDACTED]\",\"cabeceras\":{\"Authorization\":\"[REDACTED]\",\"accept\":\"json\"},\"intentos\":3}\n{\"err\":{}}\n{\"msg\":\"db password=hunter2\"}",
    ),
    correct: "d",
    explanation:
      "Dos trampas. La primera: JSON.stringify de un Error da {} porque message y stack no son propiedades enumerables propias, así que un logger que no los extraiga explícitamente pierde justo lo que más importa (por eso el ejercicio convierte los Error a name y message). La segunda: la redacción por clave no mira los valores; una cadena con una contraseña dentro de un mensaje (db password=hunter2) pasa tal cual. Los secretos no deben interpolarse en mensajes de error.",
  },
  {
    id: "obs-secretos-en-mensajes",
    kind: "opcion",
    concepts: ["eng.observabilidad"],
    difficulty: "base",
    prompt:
      "En la prueba, el hook onRequestError de Next.js recibió un `err.message` con el texto \"db password=hunter2\" y estás a punto de reenviarlo con fetch a un servicio externo de errores. ¿Qué criterio es el más prudente?",
    options: opts(
      "No interpolar credenciales en los mensajes de error de tu propio código, y tratar el mensaje como un texto que puede contener datos sensibles: la redacción por nombre de clave no lo cubre.",
      "Enviarlo tal cual: como el error ocurrió en el servidor, el navegador nunca lo ve y no hay riesgo.",
      "Confiar en el digest: si el error lo tiene, Next.js ya lo ha limpiado de datos sensibles antes de llegar al hook.",
      "Redactar solo las claves llamadas password en los objetos; el texto de los mensajes no puede contener secretos.",
    ),
    correct: "a",
    explanation:
      "Es un criterio de seguridad, no una regla del framework. Lo que se comprobó: onRequestError recibió el mensaje original completo, con la contraseña, y el HTML enviado al navegador no lo contenía. Que el navegador no lo vea no significa que sea inocuo enviarlo a un tercero, y el digest es un identificador, no un filtro. Un redactor por clave no actúa sobre los valores de texto; la defensa real es no meter secretos en los mensajes (y revisar a quién envías tus registros).",
  },
];
