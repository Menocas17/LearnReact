import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "api-reintento-metodos",
    kind: "predecir",
    concepts: ["back.http-api"],
    difficulty: "trampa",
    prompt:
      "Un servidor en memoria guarda proyectos. El cliente pierde la respuesta de cada petición y la reintenta una vez, sin cambiar nada. ¿Qué imprime? (cada línea: método, estados de los dos intentos y número de proyectos guardados)",
    code: code("js", `
const proyectos = new Map();
let siguiente = 1;

function manejar(metodo, ruta, cuerpo) {
  if (metodo === "POST") {
    const id = siguiente++;
    proyectos.set(id, { id, ...cuerpo });
    return 201;
  }
  const id = Number(ruta.split("/")[2]);
  if (metodo === "PUT") {
    proyectos.set(id, { id, ...cuerpo });
    return 200;
  }
  return proyectos.delete(id) ? 204 : 404;
}

function conReintento(metodo, ruta, cuerpo) {
  const estados = [manejar(metodo, ruta, cuerpo), manejar(metodo, ruta, cuerpo)];
  console.log(metodo, estados.join(","), proyectos.size);
}

conReintento("POST", "/proyectos", { nombre: "web" });
conReintento("PUT", "/proyectos/7", { nombre: "web" });
conReintento("DELETE", "/proyectos/7");
`),
    options: opts(
      "POST 201,201 1\nPUT 200,200 1\nDELETE 204,204 0",
      "POST 201,201 2\nPUT 200,200 2\nDELETE 204,404 1",
      "POST 201,201 2\nPUT 200,200 3\nDELETE 204,404 2",
      "POST 201,409 1\nPUT 200,200 2\nDELETE 204,404 1",
    ),
    correct: "c",
    explanation:
      "El POST no es idempotente: cada intento ejecuta `siguiente++` y crea otro proyecto (ids 1 y 2: tamaño 2). El PUT reemplaza el recurso en `/proyectos/7`: el segundo intento deja el estado igual que el primero (el mapa pasa de 2 a 3 elementos solo una vez). El DELETE también es idempotente, aunque el estado de la respuesta cambie: 204 la primera vez y 404 la segunda, y el estado final es el mismo (el 7 ya no existe, quedan 2). Idempotente significa que repetir la petición produce el mismo efecto en el servidor, no la misma respuesta.",
  },
  {
    id: "api-fetch-404-no-rechaza",
    kind: "predecir",
    concepts: ["back.http-api"],
    difficulty: "trampa",
    prompt:
      "Un servidor local responde igual cuerpo en dos rutas, una con 404 y otra con 200 (con el error dentro del JSON). El cliente usa `fetch`. ¿Qué imprime? (cada línea: estado, `ok` y el campo `error` del cuerpo)",
    code: code("js", `
import { createServer } from "node:http";

const servidor = createServer((req, res) => {
  const status = req.url === "/proyectos/9" ? 404 : 200;
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "no_encontrado" }));
});
await new Promise((listo) => servidor.listen(0, "127.0.0.1", listo));
const base = "http://127.0.0.1:" + servidor.address().port;

for (const ruta of ["/proyectos/9", "/proyectos/10"]) {
  try {
    const res = await fetch(base + ruta);
    const cuerpo = await res.json();
    console.log(res.status, res.ok, cuerpo.error);
  } catch {
    console.log("rechazada");
  }
}
servidor.closeAllConnections();
servidor.close();
`),
    options: opts(
      "404 false no_encontrado\n200 true no_encontrado",
      "rechazada\n200 true no_encontrado",
      "404 true no_encontrado\n200 true no_encontrado",
      "rechazada\nrechazada",
    ),
    correct: "a",
    explanation:
      "`fetch` solo rechaza su promesa ante un fallo de red; un 404 o un 500 son respuestas válidas y la promesa se cumple. Hay que mirar `res.ok` (verdadero solo para estados 200–299) o `res.status`. Y por eso un `200` con `{ error }` es una trampa: `res.ok` es `true` y cualquier cliente, caché o sistema de monitorización lo trata como éxito. El error se comunica con el código de estado, no solo con el cuerpo.",
  },
  {
    id: "api-response-201-204",
    kind: "predecir",
    concepts: ["back.http-api"],
    difficulty: "base",
    prompt:
      "Así responde un route handler al crear y al borrar. ¿Qué imprime? (primera línea: estado, cabecera `Location` y cabecera `content-type` del 201; segunda línea: estado, si `body` es `null` y cabecera `content-type` del 204)",
    code: code("js", `
const creado = Response.json({ id: 7 }, { status: 201, headers: { Location: "/api/proyectos/7" } });
const borrado = new Response(null, { status: 204 });

console.log(creado.status, creado.headers.get("location"), creado.headers.get("content-type"));
console.log(borrado.status, borrado.body === null, borrado.headers.get("content-type"));
`),
    options: opts(
      "201 /api/proyectos/7 text/plain\n204 false null",
      "200 /api/proyectos/7 application/json\n204 true null",
      "201 null application/json\n204 true application/json",
      "201 /api/proyectos/7 application/json\n204 true null",
    ),
    correct: "d",
    explanation:
      "`Response.json()` serializa el valor, añade `content-type: application/json` y respeta el `status` y las cabeceras que le pasas (los nombres de cabecera no distinguen mayúsculas, así que `get(\"location\")` lee `Location`). Un 204 no lleva cuerpo: con `null`, `body` es `null` y no se añade `content-type`. Con un 201 el cliente debe poder localizar el recurso nuevo: por eso la cabecera `Location`.",
  },
  {
    id: "api-query-params-strings",
    kind: "predecir",
    concepts: ["back.http-api"],
    difficulty: "trampa",
    prompt:
      "Un endpoint lee sus filtros de la URL. ¿Qué imprime? (valores separados por espacio)",
    code: code("js", `
const url = new URL("https://devboard.test/api/tareas?estado=abierta&estado=hecha&limite=");
const q = url.searchParams;

console.log(
  [
    q.get("estado"),
    q.getAll("estado").length,
    q.get("pagina"),
    Number(q.get("limite")),
    Number(q.get("pagina")),
  ]
    .map(String)
    .join(" "),
);
`),
    options: opts(
      "abierta,hecha 2 undefined NaN NaN",
      "abierta 2 null 0 0",
      "hecha 2 null 0 0",
      "abierta 1 null NaN NaN",
    ),
    correct: "b",
    explanation:
      "`get` devuelve el primer valor de un parámetro repetido (`abierta`) y `getAll` los devuelve todos (2). Un parámetro ausente da `null`, no `undefined`. Y la conversión es la trampa: `Number(\"\")` es `0` (el `?limite=` vacío) y `Number(null)` también es `0`, no `NaN`. Un parámetro vacío o ausente pasaría por un `Number()` ingenuo como un 0 aparentemente válido: la validación de la entrada no puede fiarse de la coerción.",
  },
  {
    id: "api-401-vs-403",
    kind: "opcion",
    concepts: ["back.http-api"],
    difficulty: "base",
    prompt:
      "Marta ha iniciado sesión como lectora y hace `DELETE /api/proyectos/7`. Solo los administradores pueden borrar proyectos y el proyecto 7 existe. ¿Qué respuesta describe mejor el caso?",
    options: opts(
      "403 Forbidden: el servidor sabe quién es Marta, pero no tiene permiso para esa acción",
      "401 Unauthorized: es el código para \"no tienes permiso\"",
      "409 Conflict: la petición choca con el rol del usuario",
      "422 Unprocessable Content: el cuerpo de la petición es inválido",
    ),
    correct: "a",
    explanation:
      "MDN distingue 401 y 403: un 401 indica que faltan credenciales válidas (y debe acompañarse de `WWW-Authenticate`), mientras que un 403 se devuelve cuando la petición lleva credenciales válidas pero el cliente no tiene permiso para esa acción. Un 409 es un conflicto con el estado del recurso y un 422 un problema con el contenido enviado. MDN añade que un servidor puede responder 404 en lugar de 403 si no quiere revelar que el recurso existe: es una decisión de diseño, no la regla general.",
  },
  {
    id: "api-zod-strings",
    kind: "opcion",
    concepts: ["back.http-api"],
    difficulty: "trampa",
    prompt:
      "Con Zod 4, la petición es `GET /api/tareas?limite=20`. ¿Qué devuelve `safeParse` aquí?",
    code: code("ts", `
import { z } from "zod";

const Query = z.object({ limite: z.number().int().min(1).max(100) });

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const resultado = Query.safeParse({ limite: params.get("limite") });
  return Response.json({ ok: resultado.success });
}
`),
    options: opts(
      "`success: true` con `limite` igual a 20: Zod convierte el texto en número",
      "Lanza una excepción: `safeParse` no sirve para validar texto",
      "`success: false`: `get` devuelve el texto \"20\" y `z.number()` no convierte tipos; hace falta `z.coerce.number()` o convertirlo antes",
      "`success: true`, pero `limite` sigue siendo el texto \"20\"",
    ),
    correct: "c",
    explanation:
      "Los parámetros de la URL llegan siempre como texto. `z.number()` solo acepta números y no coacciona (comprobado con Zod 4). `safeParse` no lanza: devuelve `{ success: false, error }`. La solución es `z.coerce.number()`, pero con cuidado: la coerción de Zod usa `Number()`, así que `\"\"` y `null` se convierten en 0 (por eso conviene mantener `.min(1)`). Validar en el servidor es obligatorio, porque cualquiera puede llamar a tu API sin pasar por tu interfaz.",
  },
  {
    id: "sql-null-igualdad",
    kind: "opcion",
    concepts: ["back.postgres"],
    difficulty: "trampa",
    prompt:
      "La tabla `tarea` tiene 4 filas y una de ellas (`titulo = 'huérfana'`) tiene `proyecto_id` en NULL. ¿Qué devuelve `SELECT * FROM tarea WHERE proyecto_id = NULL`?",
    options: opts(
      "La fila huérfana, que es la única con `proyecto_id` en NULL",
      "Las 4 filas: `= NULL` equivale a no filtrar",
      "Un error de sintaxis: NULL no se puede usar en una comparación",
      "Ninguna fila: comparar con NULL da NULL (desconocido), no verdadero; hay que escribir `IS NULL`",
    ),
    correct: "d",
    explanation:
      "En SQL, `x = NULL` nunca es verdadero (el resultado es NULL, «desconocido»), así que `WHERE` descarta todas las filas, aunque alguna tenga NULL. La consulta es válida y devuelve 0 filas (comprobado en Postgres con PGlite); `WHERE proyecto_id IS NULL` devuelve la huérfana. Es el mismo tipo de trampa que `null === undefined` en JavaScript, con otra regla.",
  },
  {
    id: "sql-left-join-count",
    kind: "opcion",
    concepts: ["back.postgres"],
    difficulty: "trampa",
    prompt:
      "Hay 3 proyectos (`web` con 2 tareas, `api` con 1 y `vacio` sin ninguna). ¿Cuántas tareas cuenta cada consulta para `vacio`?",
    code: code("ts", `
// A
const a = \`SELECT p.nombre, count(*)    FROM proyecto p LEFT JOIN tarea t ON t.proyecto_id = p.id GROUP BY p.nombre\`;
// B
const b = \`SELECT p.nombre, count(t.id) FROM proyecto p LEFT JOIN tarea t ON t.proyecto_id = p.id GROUP BY p.nombre\`;
`),
    options: opts(
      "A da 0 y B da 0: `vacio` no tiene tareas",
      "A da 1 y B da 0: `count(*)` cuenta la fila que genera el LEFT JOIN, `count(t.id)` ignora los NULL",
      "A da 0 y B da 1: `count(*)` ignora las filas con NULL",
      "Ninguna lista `vacio`: un LEFT JOIN descarta los proyectos sin tareas",
    ),
    correct: "b",
    explanation:
      "Un `LEFT JOIN` conserva todas las filas de la izquierda; para `vacio` genera una fila con las columnas de `tarea` en NULL. `count(*)` cuenta filas (1) y `count(t.id)` cuenta valores no nulos de la columna (0). Comprobado con PGlite. El `INNER JOIN` sí descartaría `vacio`.",
  },
  {
    id: "sql-clave-foranea-delete",
    kind: "opcion",
    concepts: ["back.postgres"],
    difficulty: "base",
    prompt:
      "`tarea.proyecto_id` se declaró con `REFERENCES proyecto(id)` y nada más (sin `ON DELETE`). El proyecto 1 tiene tareas. ¿Qué ocurre con `DELETE FROM proyecto WHERE id = 1`?",
    options: opts(
      "Se borra el proyecto y las tareas quedan con `proyecto_id` en NULL",
      "Se borran el proyecto y todas sus tareas",
      "Se borra el proyecto y las tareas siguen apuntando a un id que ya no existe",
      "Falla con una violación de clave foránea (código 23503): la acción por defecto es NO ACTION",
    ),
    correct: "d",
    explanation:
      "La acción por defecto es `NO ACTION`, que no permite dejar una referencia rota: el `DELETE` falla con el error 23503 (comprobado con PGlite). Según la documentación de Postgres, `RESTRICT` es parecido pero no se puede aplazar al final de la transacción. `ON DELETE CASCADE` borra las filas que referencian y `ON DELETE SET NULL` las deja con NULL: hay que pedirlos explícitamente. La base de datos garantiza la integridad aunque tu código tenga un bug.",
  },
  {
    id: "sql-parametros-inyeccion",
    kind: "opcion",
    concepts: ["back.postgres", "back.http-api"],
    difficulty: "trampa",
    prompt:
      "`nombre` viene de un formulario y un usuario malicioso escribe `x'; DROP TABLE tarea; --`. ¿Cuál de estas llamadas trata siempre `nombre` como un dato y no como parte del SQL?",
    options: opts(
      'db.query("SELECT * FROM proyecto WHERE nombre = $1", [nombre])',
      'db.query("SELECT * FROM proyecto WHERE nombre = \'" + nombre + "\'")',
      "db.query(`SELECT * FROM proyecto WHERE nombre = '${nombre}'`)",
      'db.query("SELECT * FROM proyecto WHERE nombre = \'" + nombre.trim() + "\'")',
    ),
    correct: "a",
    explanation:
      "Con un parámetro (`$1`) el SQL y el valor viajan por separado: el valor nunca se interpreta como código. Concatenar o interpolar (con o sin `trim`) deja que el texto del usuario cierre la cadena y añada sentencias propias; en una prueba con PGlite, `exec` con la cadena concatenada eliminó la tabla, mientras que la consulta parametrizada no encontró nada y la tabla siguió intacta. Los parámetros solo sustituyen valores: un nombre de tabla o columna no se puede parametrizar (`SELECT * FROM $1` es un error de sintaxis), así que esos identificadores se eligen de una lista fija en tu código.",
  },
  {
    id: "sql-indice-expresion-explain",
    kind: "opcion",
    concepts: ["back.postgres"],
    difficulty: "trampa",
    prompt:
      "La tabla `articulo` tiene 20 000 filas y un índice normal sobre `titulo` (`CREATE INDEX ON articulo (titulo)`), con estadísticas al día. Para `EXPLAIN SELECT * FROM articulo WHERE lower(titulo) = 't5'`, ¿qué plan elige Postgres y por qué?",
    options: opts(
      "Index Scan sobre el índice de `titulo`: la columna está indexada",
      "Seq Scan: el índice es sobre `titulo`, no sobre `lower(titulo)`; haría falta un índice sobre esa expresión",
      "Bitmap Index Scan: es lo que usa siempre que hay un índice",
      "Un error: `lower()` no se puede usar en un WHERE",
    ),
    correct: "b",
    explanation:
      "Un índice B-tree ordena los valores de `titulo`, no los de `lower(titulo)`: la condición del WHERE tiene que coincidir con lo indexado. En una prueba con PGlite (Postgres 18) el plan con `WHERE titulo = 't5'` fue Index Scan, el de `lower(titulo) = 't5'` fue Seq Scan, y tras `CREATE INDEX ON articulo (lower(titulo))` volvió a ser Index Scan. `EXPLAIN` sin `ANALYZE` solo muestra el plan, no ejecuta la consulta, y sus costes son unidades arbitrarias del planificador, no milisegundos.",
  },
];
