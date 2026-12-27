import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rag-coseno-escala",
    kind: "predecir",
    concepts: ["ai.rag"],
    difficulty: "base",
    prompt: "La similitud coseno compara la dirección de dos vectores. ¿Qué imprime este código?",
    code: code("js", `
function coseno(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] ** 2;
    nb += b[i] ** 2;
  }
  return dot / Math.sqrt(na * nb);
}
console.log(coseno([1, 0], [2, 0]).toFixed(3));
console.log(coseno([1, 0], [1, 1]).toFixed(3));
console.log(coseno([1, 0], [0, 1]).toFixed(3));
`),
    options: opts("2.000\n1.000\n0.000", "1.000\n0.707\n0.000", "0.500\n0.707\n0.000", "1.000\n1.414\n0.000"),
    correct: "b",
    explanation:
      "El coseno divide el producto escalar por las longitudes de los dos vectores, así que [1, 0] y [2, 0] (misma dirección, distinta longitud) dan 1: la longitud no cuenta. [1, 0] y [1, 1] forman 45 grados y cos(45°) es 0,707. [1, 0] y [0, 1] son perpendiculares: 0. Es la misma cuenta que hace pgvector: 1 - (`<=>`) devolvió 0,7071 para ese par cuando lo ejecutamos.",
  },
  {
    id: "rag-producto-vs-coseno",
    kind: "predecir",
    concepts: ["ai.rag"],
    difficulty: "trampa",
    prompt:
      "Dos fragmentos, A y B, y una consulta [1, 0]. Se elige el mejor por producto escalar y luego por coseno. ¿Qué imprime?",
    code: code("js", `
const docs = { A: [10, 10], B: [1, 0.1] };
const consulta = [1, 0];

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const coseno = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));

const mejorPor = (f) =>
  Object.keys(docs).sort((x, y) => f(docs[y], consulta) - f(docs[x], consulta))[0];

console.log(mejorPor(dot));
console.log(mejorPor(coseno));
`),
    options: opts("A\nA", "B\nB", "B\nA", "A\nB"),
    correct: "d",
    explanation:
      "El producto escalar premia la longitud: A = [10, 10] da 10 frente a 1 de B, aunque apunte bastante peor. El coseno ignora la longitud y solo mira el ángulo: B (cos ≈ 0,995) gana a A (cos ≈ 0,707). Por eso el producto escalar solo equivale al coseno cuando los vectores están normalizados a longitud 1 (la doc de embeddings de Anthropic dice que los de Voyage AI lo están). En pgvector pasa igual: ordenar por `<#>` pone A primero y por `<=>`, B.",
  },
  {
    id: "rag-solape",
    kind: "predecir",
    concepts: ["ai.rag"],
    difficulty: "base",
    prompt: "Un troceador por palabras. ¿Qué imprime este código?",
    code: code("js", `
function trocear(texto, { size, overlap }) {
  const palabras = texto.split(/\\s+/);
  const trozos = [];
  for (let i = 0; i < palabras.length; i += size - overlap) {
    trozos.push(palabras.slice(i, i + size).join(" "));
    if (i + size >= palabras.length) break;
  }
  return trozos;
}

console.log(trocear("a b c d e f g", { size: 3, overlap: 1 }).join("|"));
console.log(trocear("a b c d e f g", { size: 3, overlap: 0 }).join("|"));
`),
    options: opts(
      "a b c|c d e|e f g\na b c|d e f|g",
      "a b c|b c d|c d e|d e f|e f g\na b c|d e f|g",
      "a b c|c d e|e f g\na b c|d e f|g|",
      "a b c|d e f|g\na b c|c d e|e f g",
    ),
    correct: "a",
    explanation:
      "Con size 3 y overlap 1 el paso es 2: los fragmentos empiezan en las palabras 0, 2 y 4 y cada uno repite la última palabra del anterior (c, e). Con overlap 0 el paso es 3 y el último fragmento queda corto (\"g\"). El `break` evita añadir un fragmento más cuando el actual ya llegó al final del texto.",
  },
  {
    id: "rag-citas-inventadas",
    kind: "predecir",
    concepts: ["ai.rag"],
    difficulty: "base",
    prompt:
      "El prompt incluyó dos fuentes numeradas. Antes de mostrar la respuesta, la app comprueba que cada cita apunte a una fuente que existe. ¿Qué imprime?",
    code: code("js", `
const fuentes = ["reembolsos-v2", "facturas"];
const respuesta = "Tienes 14 días [1]. Se factura a mes vencido [2] y hay un límite de API [3].";

const citadas = [...respuesta.matchAll(/\\[(\\d+)\\]/g)].map((m) => Number(m[1]));
const invalidas = citadas.filter((n) => n < 1 || n > fuentes.length);

console.log("citadas: " + citadas.join(","));
console.log("inválidas: " + (invalidas.join(",") || "ninguna"));
`),
    options: opts(
      "citadas: 1,2\ninválidas: ninguna",
      "citadas: 1,2,3\ninválidas: 3",
      "citadas: 1,2,3\ninválidas: ninguna",
      "citadas: 3\ninválidas: 3",
    ),
    correct: "b",
    explanation:
      "La respuesta cita tres números pero solo hay dos fuentes: [3] apunta a algo que no se recuperó. Un modelo puede escribir una cita con buen aspecto y sin respaldo, así que si montas tú el formato de citas conviene comprobarlo por código. (Si usas bloques `search_result` con citas activadas, la API devuelve citas estructuradas con `search_result_index`, pero tú sigues siendo quien decide qué mostrar.)",
  },
  {
    id: "rag-pgvector-similitud",
    kind: "opcion",
    concepts: ["ai.rag"],
    difficulty: "base",
    prompt:
      "Con pgvector quieres devolver, junto a cada fragmento, su similitud coseno con la consulta (1 = misma dirección) y ordenar de más a menos parecido ($1 es el vector de la consulta). ¿Qué consulta lo hace?",
    options: opts(
      "SELECT id, 1 - (embedding <=> $1) AS similitud FROM fragmentos ORDER BY embedding <=> $1 LIMIT 5",
      "SELECT id, embedding <=> $1 AS similitud FROM fragmentos ORDER BY embedding <=> $1 DESC LIMIT 5",
      "SELECT id, embedding <-> $1 AS similitud FROM fragmentos ORDER BY embedding <-> $1 DESC LIMIT 5",
      "SELECT id, embedding <#> $1 AS similitud FROM fragmentos ORDER BY embedding <#> $1 DESC LIMIT 5",
    ),
    correct: "a",
    explanation:
      "`<=>` es la distancia coseno (0 = misma dirección, 2 = sentidos opuestos), y la propia documentación de pgvector indica usar `1 - distancia coseno` para obtener la similitud. Se ordena por la distancia en ascendente: el más cercano primero, que es lo que además puede aprovechar un índice. Las otras opciones ordenan al revés (el menos parecido primero), usan la distancia euclídea `<->` o el producto interno negado `<#>`: ninguna es una similitud coseno. Lo comprobamos ejecutando pgvector en PGlite: para [1, 0] y [1, 1], `1 - (<=>)` dio 0,7071.",
  },
  {
    id: "rag-indice-aproximado",
    kind: "opcion",
    concepts: ["ai.rag"],
    difficulty: "trampa",
    prompt:
      "Tu consulta de los 5 fragmentos más cercanos va lenta. Ejecutas CREATE INDEX ... USING hnsw (embedding vector_cosine_ops). ¿Qué esperas de los resultados?",
    options: opts(
      "Exactamente los mismos: un índice nunca cambia el resultado, solo la velocidad",
      "Un error: HNSW solo se puede crear antes de insertar datos",
      "Que ahora estén ordenados por distancia euclídea en lugar de coseno",
      "Que puedan ser distintos: sin índice la búsqueda es exacta y con HNSW es aproximada, a cambio de velocidad",
    ),
    correct: "d",
    explanation:
      "La documentación de pgvector lo avisa: por defecto hace búsqueda exacta (recall perfecto), y al añadir un índice aproximado (HNSW o IVFFlat) cambia recall por velocidad, de modo que «verás resultados distintos tras añadir un índice aproximado». HNSW sí se puede crear con la tabla vacía o con datos, y el operador de la consulta (`<=>`) define la distancia, siempre que el índice use la clase de operadores que coincide (`vector_cosine_ops`). Parámetros como `hnsw.ef_search` ajustan ese equilibrio.",
  },
  {
    id: "rag-chunk-sin-contexto",
    kind: "opcion",
    concepts: ["ai.rag"],
    difficulty: "trampa",
    prompt:
      "Tu índice tiene el fragmento «El plazo es de 14 días.» sin decir de qué plazo habla (su título quedó en otro fragmento). Anthropic describe una técnica llamada Contextual Retrieval para este problema. ¿En qué consiste?",
    options: opts(
      "En bajar la temperatura del modelo para que no mezcle fragmentos",
      "En anteponer a cada fragmento una breve explicación de contexto (que genera un modelo) antes de calcular su embedding y de indexarlo",
      "En sustituir los embeddings por una consulta SQL con LIKE",
      "En trocear en fragmentos de una sola palabra para que ninguno quede ambiguo",
    ),
    correct: "b",
    explanation:
      "El artículo de Anthropic sobre Contextual Retrieval parte de ese problema: un fragmento aislado pierde el contexto que lo hacía recuperable. La técnica prepende contexto específico del fragmento (de unos 50 a 100 tokens, generado por Claude) antes de calcular el embedding y de construir el índice BM25. La temperatura no afecta a qué se recupera, LIKE no es una alternativa que propongan y fragmentos de una palabra destruirían todavía más contexto.",
  },
  {
    id: "rag-citas-search-result",
    kind: "opcion",
    concepts: ["ai.rag"],
    difficulty: "base",
    prompt:
      "Tu herramienta de búsqueda devuelve bloques `search_result` (con `source`, `title` y `content`) a la Messages API de Claude. Quieres que la respuesta incluya citas estructuradas a esas fuentes. ¿Qué hay que hacer?",
    options: opts(
      "Nada: las citas están activadas por defecto en los bloques search_result",
      "Pedírselo en el prompt con «cita tus fuentes»: no existe una opción de API",
      "Poner citations: { enabled: true } en los bloques search_result (por defecto están desactivadas)",
      "Enviar los textos como tool_use en lugar de search_result",
    ),
    correct: "c",
    explanation:
      "Según la documentación de search results, las citas están desactivadas por defecto y se activan con `\"citations\": { \"enabled\": true }` en el bloque; todos los resultados de una petición deben usar el mismo ajuste. Con eso, los bloques de texto que se apoyan en tus fuentes llevan citas de tipo `search_result_location` con `source`, `title`, `cited_text` y los índices del resultado y del bloque citado. Pedirlo en el prompt no sustituye a esa opción, y `tool_use` es el bloque con el que el modelo pide llamar a una herramienta, no una forma de aportar fuentes.",
  },
  {
    id: "mcp-stdout-logs",
    kind: "opcion",
    concepts: ["ai.mcp"],
    difficulty: "trampa",
    prompt:
      "Tu servidor MCP se lanza por stdio y, para depurar, el handler de una herramienta hace console.log(\"buscando:\", consulta). ¿Qué corrección es la adecuada?",
    options: opts(
      "Dejarlo: stdout es el canal normal de logs y stderr se reserva para errores",
      "Anteponer // a cada línea para que el cliente la ignore",
      "Escribir el log como un objeto JSON cualquiera, por ejemplo {\"log\": \"buscando\"}",
      "Cambiarlo por console.error: en stdio, stdout solo puede llevar mensajes MCP y los logs van a stderr",
    ),
    correct: "d",
    explanation:
      "La especificación del transporte stdio es explícita: el servidor no debe escribir en stdout nada que no sea un mensaje MCP válido (un mensaje JSON-RPC por línea), y puede escribir en stderr cualquier log, sea informativo, de depuración o de error. La guía de servidores de MCP repite que no se use console.log en servidores stdio. En una prueba con el SDK 2.6.0, el cliente descartó una línea de texto suelta sin quejarse, pero depender de esa tolerancia es frágil: otro cliente podría fallar, y un JSON cualquiera tampoco es un mensaje válido.",
  },
  {
    id: "mcp-iserror-o-excepcion",
    kind: "opcion",
    concepts: ["ai.mcp"],
    difficulty: "trampa",
    prompt:
      "Usas el cliente oficial (`client.callTool`) contra un servidor hecho con McpServer y una herramienta `buscar_docs` cuyo esquema exige `consulta: string`. Llamas una vez con `{ consulta: 5 }` y otra a una herramienta llamada `no_existe`. ¿Qué ocurre?",
    options: opts(
      "Las dos llamadas rechazan la promesa con una excepción",
      "Ninguna rechaza: ambas devuelven un resultado con isError: true",
      "La de `{ consulta: 5 }` resuelve con un resultado con isError: true y la de `no_existe` rechaza con un error de protocolo",
      "La de `{ consulta: 5 }` rechaza con una excepción y la de `no_existe` devuelve isError: true",
    ),
    correct: "c",
    explanation:
      "La especificación distingue dos mecanismos: los errores de protocolo (herramienta desconocida, petición mal formada) se devuelven como errores JSON-RPC, y los errores de ejecución de la herramienta (validación de argumentos, fallos de una API, lógica de negocio) viajan en un resultado normal con isError: true para que el modelo pueda corregirse y reintentar. Lo ejecutamos con el SDK 2.6.0 por stdio: `{ consulta: 5 }` volvió como resultado con isError: true y el texto «Input validation error…», y `no_existe` lanzó `ProtocolError: Tool no_existe not found` (código -32602).",
  },
  {
    id: "mcp-un-cliente-por-servidor",
    kind: "opcion",
    concepts: ["ai.mcp"],
    difficulty: "base",
    prompt:
      "Un editor con IA (el host) tiene configurados tres servidores MCP: uno local de archivos por stdio, uno de base de datos por stdio y uno remoto por HTTP. Según la arquitectura de MCP, ¿qué crea el host?",
    options: opts(
      "Tres clientes MCP: uno por servidor, cada uno con su propia conexión dedicada",
      "Un servidor MCP intermedio que agrupa los tres",
      "Un único cliente MCP compartido que multiplexa los tres servidores",
      "Un cliente por transporte: dos para stdio y uno para HTTP",
    ),
    correct: "a",
    explanation:
      "La documentación de arquitectura lo dice así: el host (la aplicación de IA, p. ej. un editor) crea un cliente MCP por cada servidor y cada cliente mantiene una conexión dedicada con el suyo. Los servidores locales por stdio suelen atender a un solo cliente y los remotos por Streamable HTTP suelen atender a muchos. Por eso cada herramienta llega al modelo desde un servidor concreto, y conviene distinguir nombres cuando dos servidores exponen una herramienta con el mismo nombre.",
  },
];
