import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "orm-infer-insert",
    kind: "opcion",
    concepts: ["back.orm"],
    difficulty: "trampa",
    prompt:
      "Con este esquema de Drizzle 0.45, ¿qué tipo tiene `typeof proyecto.$inferInsert` (lo que acepta `db.insert(proyecto).values(...)`)?",
    code: code("ts", `
export const proyecto = pgTable("proyecto", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  nombre: text("nombre").notNull().unique(),
  descripcion: text("descripcion"),
  prioridad: integer("prioridad").notNull().default(3),
  creadoEn: timestamp("creado_en").notNull().defaultNow(),
});
`),
    options: opts(
      "Todas las columnas obligatorias, igual que el tipo de lectura `$inferSelect`",
      "`nombre`, `prioridad` y `creadoEn` obligatorios, e `id` opcional",
      "Solo `nombre` es obligatorio; `descripcion`, `prioridad` y `creadoEn` son opcionales e `id` no existe en el tipo (pasarlo da un error)",
      "Todas las propiedades opcionales: un `Partial` de la fila",
    ),
    correct: "c",
    explanation:
      "Comprobado con el compilador de TypeScript 5.9 sobre Drizzle 0.45: `$inferInsert` es `{ nombre: string; descripcion?: string | null; prioridad?: number; creadoEn?: Date }`. Las columnas con valor por defecto o que admiten NULL pasan a opcionales; `id`, declarada como identidad `GENERATED ALWAYS`, no se puede indicar y un objeto literal con `id` da el error TS2353. `$inferSelect`, en cambio, trae todas las columnas con `descripcion: string | null`. Dos tipos distintos para dos operaciones distintas: el esquema es la única fuente de verdad.",
  },
  {
    id: "orm-left-join-tipo",
    kind: "opcion",
    concepts: ["back.orm"],
    difficulty: "trampa",
    prompt:
      "Con las tablas `proyecto` y `tarea` de Drizzle, ¿cuál es el tipo de cada elemento del resultado de esta consulta?",
    code: code("ts", `
const filas = await db
  .select()
  .from(proyecto)
  .leftJoin(tarea, eq(tarea.proyectoId, proyecto.id));
`),
    options: opts(
      "`{ proyecto: Proyecto; tarea: Tarea | null }`: un proyecto sin tareas aparece con `tarea` en `null`",
      "`{ proyecto: Proyecto; tarea: Tarea }`: `tarea` nunca es `null`",
      "Un objeto plano con las columnas de las dos tablas mezcladas",
      "`{ proyecto: Proyecto; tarea: Tarea[] }`: Drizzle agrupa las tareas en un array",
    ),
    correct: "a",
    explanation:
      "Comprobado con el compilador: el tipo es `{ proyecto: {...}; tarea: {...} | null }`. Un `LEFT JOIN` conserva los proyectos sin tareas, y para ellos las columnas de `tarea` llegan como NULL, así que Drizzle tipa la tabla de la derecha como anulable y TypeScript te obliga a comprobarlo antes de leer `fila.tarea.titulo`. El resultado es una fila por pareja (un proyecto con 3 tareas aparece 3 veces), no un array agrupado: agrupar es trabajo tuyo o de la API relacional del ORM.",
  },
  {
    id: "orm-n-mas-1",
    kind: "opcion",
    concepts: ["back.orm"],
    difficulty: "trampa",
    prompt:
      "La tabla `proyecto` tiene 40 filas. ¿Cuántas consultas SQL ejecuta este código, y cómo se reduce?",
    code: code("ts", `
const proyectos = await db.select().from(proyecto);

const conTareas = [];
for (const p of proyectos) {
  const tareas = await db.select().from(tarea).where(eq(tarea.proyectoId, p.id));
  conTareas.push({ ...p, tareas });
}
`),
    options: opts(
      "1 consulta: el ORM agrupa las llamadas dentro del bucle",
      "2 consultas: una por tabla",
      "40 consultas: una por proyecto",
      "41 consultas (1 + N): se reduce con un `JOIN` (o con la API relacional del ORM), que pide todo en una",
    ),
    correct: "d",
    explanation:
      "Es el problema N+1: una consulta para la lista y otra por cada elemento. Con un registro de consultas de Drizzle sobre PGlite, un bucle como este con 2 proyectos ejecutó 3 consultas, y la versión con `leftJoin` ejecutó 1. Un ORM no agrupa por sí solo lo que escribes en un bucle: cada `await` es un viaje a la base de datos. No es un fallo del ORM, es una consecuencia de pedir los datos así; el síntoma suele ser una pantalla lenta que va empeorando con los datos.",
  },
  {
    id: "orm-sql-raw-parametros",
    kind: "opcion",
    concepts: ["back.orm"],
    difficulty: "trampa",
    prompt:
      "`entrada` viene de un formulario. En Drizzle, ¿cuál de estas dos condiciones envía `entrada` como parámetro y no como parte del SQL?",
    code: code("ts", `
import { sql } from "drizzle-orm";

// A
db.select().from(proyecto).where(sql\`\${proyecto.nombre} = \${entrada}\`);

// B
db.select().from(proyecto).where(sql\`\${proyecto.nombre} = \${sql.raw("'" + entrada + "'")}\`);
`),
    options: opts(
      "Las dos: la plantilla `sql` siempre parametriza",
      "Solo la A: `${entrada}` viaja como parámetro (`$1`), mientras que `sql.raw` inserta el texto tal cual en la sentencia",
      "Solo la B: `sql.raw` es la forma segura de escapar texto",
      "Ninguna: Drizzle nunca parametriza",
    ),
    correct: "b",
    explanation:
      "Con `toSQL()` se ve la diferencia: la A genera `... where \"proyecto\".\"nombre\" = $1` con `params: [entrada]`, mientras que la B incrusta el texto en la sentencia y deja `params` vacío (con una entrada como `x'; DROP TABLE tarea; --` el texto malicioso pasa a ser SQL). El valor de un ORM no es que escribas menos SQL, es que sus operadores (`eq`, `and`, `values`) y la plantilla `sql` parametrizan por defecto. `sql.raw` es la puerta de salida y solo debe recibir texto que escribes tú, nunca datos del usuario.",
  },
  {
    id: "orm-migracion-editada",
    kind: "opcion",
    concepts: ["back.orm"],
    difficulty: "trampa",
    prompt:
      "La migración `0001_prioridad.sql` (`ALTER TABLE proyecto ADD COLUMN prioridad integer DEFAULT 3 NOT NULL`) ya está aplicada en la base. Un compañero edita el archivo y cambia `DEFAULT 3` por `DEFAULT 4`; luego ejecuta de nuevo `migrate` de Drizzle 0.45 (driver de PGlite). ¿Qué ocurre?",
    options: opts(
      "Vuelve a ejecutar la migración y falla con «column already exists»",
      "Detecta el cambio de hash y actualiza el valor por defecto de la columna",
      "Falla con un error de checksum: no se pueden modificar migraciones aplicadas",
      "No pasa nada: ni error ni cambio. El valor por defecto en la base sigue siendo 3 y el archivo editado queda desalineado",
    ),
    correct: "d",
    explanation:
      "Comprobado ejecutándolo: `migrate` no vuelve a leer lo ya aplicado (consulta la tabla `drizzle.__drizzle_migrations`, que guarda `id`, `hash` y `created_at`, y solo aplica lo que sigue después de la última fecha registrada), de modo que no hay error y la base sigue con `DEFAULT 3`. La regla de oro es que una migración aplicada **no se edita**: si cambias de idea, genera una migración nueva (`ALTER COLUMN ... SET DEFAULT 4`). Editar la antigua solo consigue que la base de tu compañero y la de producción dejen de coincidir con el archivo sin que nada avise.",
  },
  {
    id: "auth-jwt-payload-legible",
    kind: "predecir",
    concepts: ["back.auth"],
    difficulty: "trampa",
    prompt:
      "Un JWT firmado con HS256 se genera y se comprueba con HMAC-SHA256 (el servidor es el único que conoce el secreto). ¿Qué imprime?",
    code: code("js", `
import { createHmac, timingSafeEqual } from "node:crypto";

const b64 = (objeto) => Buffer.from(JSON.stringify(objeto)).toString("base64url");
const firmar = (datos, secreto) => createHmac("sha256", secreto).update(datos).digest();
const valido = (token, secreto) => {
  const [cabecera, cuerpo, firma] = token.split(".");
  const esperada = firmar(cabecera + "." + cuerpo, secreto);
  const recibida = Buffer.from(firma, "base64url");
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
};

const secreto = "secreto-del-servidor";
const cabecera = b64({ alg: "HS256", typ: "JWT" });
const cuerpo = b64({ sub: "u1", role: "lector" });
const firma = firmar(cabecera + "." + cuerpo, secreto).toString("base64url");
const token = cabecera + "." + cuerpo + "." + firma;

// Cualquiera que tenga el token puede leer el payload, sin conocer el secreto
const leido = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
console.log(leido.sub, leido.role);

// ...y puede escribir otro payload, pero no puede producir su firma
const falso = cabecera + "." + b64({ sub: "u1", role: "admin" }) + "." + firma;
console.log(valido(token, secreto), valido(falso, secreto));
`),
    options: opts(
      "u1 lector\ntrue false",
      "undefined undefined\ntrue false",
      "u1 lector\ntrue true",
      "u1 admin\nfalse false",
    ),
    correct: "a",
    explanation:
      "Un JWT firmado **no está cifrado**: cabecera y payload son JSON en base64url, legible por cualquiera (por eso no se guardan secretos ahí). Lo que garantiza la firma es la **integridad**: si alguien cambia el payload, la firma ya no coincide con la que recalcula el servidor con su secreto, así que el token falso no es válido. Por eso se verifica la firma antes de fiarse de `role`, y por eso la `role` de un token no verificado no vale nada.",
  },
  {
    id: "auth-set-cookie-headers",
    kind: "predecir",
    concepts: ["back.auth"],
    difficulty: "trampa",
    prompt:
      "Una respuesta establece dos cookies (una de sesión y otra de tema) con dos cabeceras `Set-Cookie`. ¿Qué imprime?",
    code: code("js", `
const cabeceras = new Headers();
cabeceras.append("Set-Cookie", "sid=abc; Path=/; HttpOnly");
cabeceras.append("Set-Cookie", "tema=oscuro; Path=/");

console.log(cabeceras.getSetCookie().length);
console.log(cabeceras.get("set-cookie"));
`),
    options: opts(
      "1\nsid=abc; Path=/; HttpOnly",
      "2\nsid=abc; Path=/; HttpOnly",
      "2\nsid=abc; Path=/; HttpOnly, tema=oscuro; Path=/",
      "1\nnull",
    ),
    correct: "c",
    explanation:
      "`Set-Cookie` es la excepción entre las cabeceras: cada cookie va en su propia cabecera y `getSetCookie()` las devuelve por separado (2). Pero `get()` las une con una coma, igual que cualquier otra cabecera repetida, y ese texto ya no se puede analizar sin ambigüedad (una fecha `Expires=Thu, 24 Dec 2026...` también lleva coma). Por eso el código que lee cookies de una respuesta debe usar `getSetCookie()`, y por eso los frameworks (y Next con `cookies()`) las gestionan por separado.",
  },
  {
    id: "auth-pkce-challenge",
    kind: "predecir",
    concepts: ["back.auth"],
    difficulty: "base",
    prompt:
      "En OAuth con PKCE (método S256), el cliente genera un `code_verifier` aleatorio y envía en la petición de autorización el `code_challenge` derivado de él. ¿Qué imprime?",
    code: code("js", `
import { createHash, randomBytes } from "node:crypto";

const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");

console.log(challenge.length);
console.log(/[+/=]/.test(challenge));
`),
    options: opts(
      "44\ntrue",
      "43\nfalse",
      "64\nfalse",
      "32\nfalse",
    ),
    correct: "b",
    explanation:
      "SHA-256 produce 32 bytes. En base64 serían 44 caracteres con un `=` de relleno; en base64url (sin `+`, `/` ni `=`) son 43, el tamaño que usa la especificación (RFC 7636) para el `code_challenge`. No es el verifier: el servidor de autorización guarda el challenge y, cuando el cliente canjea el `code`, comprueba que el `code_verifier` que recibe produce ese challenge. Un atacante que intercepte solo el `code` no conoce el verifier.",
  },
  {
    id: "auth-cookie-sesion-atributos",
    kind: "opcion",
    concepts: ["back.auth"],
    difficulty: "trampa",
    prompt:
      "Para la cookie de sesión de DevBoard, ¿cuál de estas cabeceras `Set-Cookie` es válida (el navegador la acepta) y sigue las recomendaciones de OWASP para cookies de sesión?",
    options: opts(
      "sid=abc123; Path=/",
      "sid=abc123; HttpOnly; SameSite=None; Path=/",
      "__Host-sid=abc123; Secure; HttpOnly; Path=/; Domain=devboard.dev",
      "__Host-sid=abc123; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600",
    ),
    correct: "d",
    explanation:
      "Probado en Chromium (la versión de Playwright 1.64): la opción D se guarda con `HttpOnly` (JavaScript no la ve en `document.cookie`, aunque se envía en cada petición), `Secure`, `SameSite=Lax` y caducidad. La A se acepta, pero es legible desde JavaScript (un XSS la robaría) y no declara `SameSite`. La B es rechazada: `SameSite=None` exige `Secure` y no lo lleva. La C también es rechazada: el prefijo `__Host-` prohíbe `Domain`. Cada atributo cubre un riesgo distinto: `HttpOnly` limita lo que roba un XSS, `Secure` evita enviarla por HTTP sin cifrar, `SameSite` limita su envío en peticiones entre sitios (mitiga CSRF, no lo sustituye) y `__Host-` impide que otro subdominio la sobrescriba.",
  },
  {
    id: "auth-sesion-vs-jwt-cierre",
    kind: "opcion",
    concepts: ["back.auth"],
    difficulty: "trampa",
    prompt:
      "Ana pulsa «Cerrar sesión». Hace 5 minutos alguien copió su credencial (su cookie). ¿Qué diferencia hay entre una sesión guardada en base de datos y un JWT sin estado (sin ninguna lista en el servidor)?",
    options: opts(
      "Con la sesión en base de datos, el servidor borra la fila y la credencial copiada deja de valer al instante. El JWT sigue siendo válido hasta su `exp`, salvo que el servidor guarde estado (una lista de revocados), lo que reintroduce una consulta por petición",
      "Al borrar la cookie en el navegador de Ana, el servidor deja de aceptar el JWT, igual que la sesión",
      "Con la sesión en base de datos no se puede cerrar la sesión desde el servidor: solo caduca por tiempo",
      "Ninguna: en los dos casos la credencial copiada sigue valiendo hasta que caduque",
    ),
    correct: "a",
    explanation:
      "Una sesión con identificador opaco vive en el servidor: invalidarla es borrar un registro (la guía de sesiones de OWASP exige invalidar también en el servidor, no solo borrar la cookie). Un JWT es autosuficiente: el servidor lo acepta mientras la firma y `exp` sean válidos, y la hoja de OWASP sobre JWT advierte que las sesiones sin estado complican la revocación, el cierre de sesión y los cambios de permisos; las soluciones (listas de revocados) reintroducen estado. Por eso los JWT de acceso se hacen de vida corta, y por eso para una aplicación web tradicional la recomendación habitual es la sesión de servidor con identificador opaco, salvo que necesites de verdad JWT.",
  },
  {
    id: "auth-oauth-state-pkce",
    kind: "opcion",
    concepts: ["back.auth"],
    difficulty: "trampa",
    prompt:
      "En «Iniciar sesión con GitHub» (flujo de código de autorización de OAuth 2.0), ¿para qué sirven `state` y PKCE?",
    options: opts(
      "`state` es el identificador de la sesión del usuario en tu aplicación y PKCE es la firma del JWT de sesión",
      "`state` sirve para pedir permisos (scopes) y PKCE para refrescar el access token",
      "`state` liga la vuelta (callback) a la petición que inició este mismo navegador, y evita que te hagan completar un flujo que no empezaste (CSRF). PKCE liga el canje del `code` a quien inició el flujo, así que un `code` interceptado no sirve sin el `code_verifier`",
      "`state` valida que el `redirect_uri` esté registrado y PKCE cifra el cuerpo de la respuesta del servidor de autorización",
    ),
    correct: "c",
    explanation:
      "Según RFC 6749, `state` es un valor opaco que el cliente envía y recibe de vuelta sin cambios, y debería usarse para prevenir CSRF: tu app lo guarda (p. ej. en una cookie) y comprueba que el callback trae el mismo. Según RFC 7636, PKCE añade un `code_challenge` en la petición de autorización y exige el `code_verifier` al canjear el `code`; está pensado para que quien intercepte el `code` no pueda canjearlo. El registro y la comparación exacta del `redirect_uri` son otra defensa distinta. Y recuerda que OAuth 2.0 es un marco de autorización: la identidad del usuario la aporta OpenID Connect (un ID token) o una llamada a la API del proveedor.",
  },
];
