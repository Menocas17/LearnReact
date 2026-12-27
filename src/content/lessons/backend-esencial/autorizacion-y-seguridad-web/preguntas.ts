import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "back-authz-idor-predecir",
    kind: "predecir",
    concepts: ["back.autorizacion"],
    difficulty: "trampa",
    prompt: "Ana (id \"ana\") tiene sesión. ¿Qué imprime este script?",
    code: code("js", `
const posts = [
  { id: 1, authorId: "ana", title: "Mío" },
  { id: 2, authorId: "luis", title: "De Luis" },
];

function borrarSinComprobarDueno(user, id) {
  if (!user) return "401";
  const i = posts.findIndex((p) => p.id === id);
  if (i === -1) return "404";
  posts.splice(i, 1);
  return "ok";
}

function borrarConDueno(user, id) {
  if (!user) return "401";
  const post = posts.find((p) => p.id === id);
  if (!post) return "404";
  if (post.authorId !== user.id) return "403";
  posts.splice(posts.indexOf(post), 1);
  return "ok";
}

const ana = { id: "ana" };
console.log(borrarConDueno(ana, 2));
console.log(borrarSinComprobarDueno(ana, 2));
console.log(borrarConDueno(ana, 2));
console.log(posts.map((p) => p.title).join(","));
`),
    options: opts(
      "ok\nok\n404\nMío",
      "403\n403\n403\nMío,De Luis",
      "403\nok\n404\nMío",
      "403\nok\nok\nMío",
    ),
    correct: "c",
    explanation:
      "La primera llamada comprueba la propiedad: el post 2 es de Luis, así que responde 403 y no borra nada. La segunda solo comprueba que hay sesión (autenticación) y no mira de quién es el recurso: Ana borra el post de Luis y devuelve ok. La tercera ya no encuentra el post 2 y devuelve 404; solo queda \"Mío\". Es un IDOR (referencia directa insegura a un objeto): saber quién eres (autenticación) no dice qué puedes tocar (autorización).",
  },
  {
    id: "back-authz-denegar-por-defecto",
    kind: "predecir",
    concepts: ["back.autorizacion"],
    difficulty: "trampa",
    prompt:
      "Se ha creado el rol nuevo \"invitado\" y nadie ha tocado las tablas de permisos. Dos equipos escribieron la comprobación de formas distintas. ¿Qué imprime?",
    code: code("js", `
const permitidas = { admin: ["leer", "editar", "borrar"], editor: ["leer", "editar"] };
const prohibidas = { editor: ["borrar"] };

const puedeConLista = (rol, accion) => permitidas[rol]?.includes(accion) ?? false;
const puedeConProhibiciones = (rol, accion) => !prohibidas[rol]?.includes(accion);

console.log(puedeConLista("editor", "borrar"));
console.log(puedeConLista("invitado", "borrar"));
console.log(puedeConProhibiciones("editor", "borrar"));
console.log(puedeConProhibiciones("invitado", "borrar"));
`),
    options: opts(
      "false\nfalse\nfalse\nfalse",
      "false\nfalse\nfalse\ntrue",
      "false\ntrue\nfalse\ntrue",
      "true\nfalse\ntrue\ntrue",
    ),
    correct: "b",
    explanation:
      "Con una lista de permitidos, un rol que no aparece no puede nada: \"invitado\" da false. Con una lista de prohibidos, todo lo que no se prohibió explícitamente se permite, así que el rol nuevo \"invitado\" puede borrar (true) solo porque nadie lo ha mencionado. Por eso OWASP pide denegar por defecto: un olvido debe cerrar la puerta, no abrirla.",
  },
  {
    id: "back-seg-escapar-atributo",
    kind: "predecir",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Dos funciones de escape (defensivas) se usan para poner un nombre dentro de un atributo HTML entre comillas dobles. ¿Qué HTML se genera?",
    code: code("js", `
const escaparIncompleto = (s) => s.replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const escapar = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const nombre = '" onfocus="alert(1)" x="';
console.log(\`<input value="\${escaparIncompleto(nombre)}">\`);
console.log(\`<input value="\${escapar(nombre)}">\`);
`),
    options: opts(
      '<input value="" onfocus="alert(1)" x="">\n<input value="&quot; onfocus=&quot;alert(1)&quot; x=&quot;">',
      '<input value="&quot; onfocus=&quot;alert(1)&quot; x=&quot;">\n<input value="&quot; onfocus=&quot;alert(1)&quot; x=&quot;">',
      '<input value="&lt;&quot; onfocus=&quot;alert(1)&quot; x=&quot;">\n<input value="" onfocus="alert(1)" x="">',
      '<input value="&#34; onfocus=&#34;alert(1)&#34; x=&#34;">\n<input value="&quot; onfocus=&quot;alert(1)&quot; x=&quot;">',
    ),
    correct: "a",
    explanation:
      "La primera función solo conoce el contexto \"cuerpo HTML\" (< y >) y deja pasar la comilla: el valor cierra el atributo y el resto se convierte en un atributo nuevo (onfocus), es decir, entrada del usuario convertida en marcado. La segunda también codifica & y las comillas, así que todo el texto se queda dentro del atributo. La lección: se codifica según el contexto de destino (cuerpo, atributo entrecomillado, URL…), no \"un poco para todo\".",
  },
  {
    id: "back-seg-sql-parametros",
    kind: "predecir",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Una tabla con dos usuarios y la misma entrada (de un formulario) usada de dos maneras con SQLite en memoria. ¿Cuántas filas devuelve cada consulta?",
    code: code("js", `
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(":memory:");
db.exec("CREATE TABLE users (email TEXT, role TEXT)");
db.exec("INSERT INTO users VALUES ('ana@x.com', 'user'), ('admin@x.com', 'admin')");

const entrada = "nadie@x.com' OR '1'='1";

const concatenada = db.prepare("SELECT email FROM users WHERE email = '" + entrada + "'").all();
const parametrizada = db.prepare("SELECT email FROM users WHERE email = ?").all(entrada);

console.log(concatenada.length);
console.log(parametrizada.length);
`),
    options: opts(
      "0\n0",
      "2\n2",
      "1\n0",
      "2\n0",
    ),
    correct: "d",
    explanation:
      "Al concatenar, la comilla de la entrada cierra el literal y OR '1'='1' pasa a ser parte de la sentencia: la condición es siempre verdadera y salen las 2 filas. Con un parámetro, el texto viaja como dato separado de la estructura de la consulta y se compara tal cual con la columna email: no hay ningún usuario con ese correo raro y salen 0. Es lo que OWASP llama consultas parametrizadas, la defensa primaria contra la inyección SQL.",
  },
  {
    id: "back-seg-cors-no-bloquea-peticion",
    kind: "predecir",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Un servidor sin ninguna cabecera CORS recibe una petición POST que declara un origen ajeno. Este script corre en Node (no en un navegador). ¿Qué imprime?",
    code: code("js", `
import http from "node:http";

let peticiones = 0;
const server = http.createServer((req, res) => {
  peticiones++;
  res.setHeader("content-type", "text/plain");
  res.end("transferido");
});
await new Promise((resolve) => server.listen(0, resolve));
const { port } = server.address();

const res = await fetch(\`http://localhost:\${port}/transferir\`, {
  method: "POST",
  headers: { Origin: "https://otro-sitio.example" },
});
console.log(res.status, await res.text());
console.log(res.headers.get("access-control-allow-origin"));
console.log(peticiones);
server.close();
`),
    options: opts(
      "200 transferido\nnull\n0",
      "200 transferido\nnull\n1",
      "Uncaught TypeError: fetch failed",
      "403 transferido\nnull\n1",
    ),
    correct: "b",
    explanation:
      "CORS es una política que aplica el navegador a lo que el JavaScript de una página puede leer; no es un control de acceso del servidor. El servidor recibió y procesó la petición (1), respondió 200 y no puso ninguna cabecera CORS (null). Node no aplica CORS. En un navegador, un POST \"simple\" (formulario) también llega al servidor aunque el script no pueda leer la respuesta; por eso CORS no sustituye a la autenticación, la autorización ni la defensa contra CSRF (MDN).",
  },
  {
    id: "back-authz-accion-no-heredada",
    kind: "opcion",
    concepts: ["back.autorizacion"],
    difficulty: "trampa",
    prompt:
      "En code review ves este formulario de una página que ya redirige a /login si no eres administrador. El autor dice: \"la página está protegida, la acción también\". ¿Qué es correcto?",
    code: code("tsx", `
export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login");

  return (
    <form
      action={async () => {
        "use server";
        await db.record.deleteMany();
      }}
    >
      <button>Borrar registros</button>
    </form>
  );
}
`),
    options: opts(
      "Es correcto: la acción solo existe dentro de una página que ya exige ser administrador",
      "La comprobación de la página controla qué UI se pinta, pero la acción es un punto de entrada propio alcanzable por POST: debe volver a comprobar usuario y permisos dentro",
      "Basta con ocultar el botón a los usuarios que no son administradores",
      "Next cifra el identificador de la acción, así que nadie que no vea el botón puede invocarla",
    ),
    correct: "b",
    explanation:
      "La guía de seguridad de datos de Next.js lo dice casi con estas palabras: una comprobación a nivel de página no se extiende a las Server Actions definidas en ella; la acción debe verificar al llamante por su cuenta. Las acciones exportadas son alcanzables por POST directo. Los identificadores cifrados y la eliminación de acciones no usadas reducen el riesgo, pero la propia doc insiste en tratarlas como alcanzables y verificar autenticación y autorización dentro de cada una.",
  },
  {
    id: "back-authz-dal-dto",
    kind: "opcion",
    concepts: ["back.autorizacion"],
    difficulty: "base",
    prompt:
      "Una Server Component hace `const user = await db.users.findBySlug(slug)` y pasa `user` entero (con correo, teléfono y hash) a un Client Component que solo pinta el nombre. ¿Qué cambio sigue la guía de Next.js para datos?",
    options: opts(
      "Poner `className=\"hidden\"` a los campos privados en el cliente",
      "Marcar el objeto con `taint` y dar el problema por resuelto",
      "Validar el slug con Zod antes de la consulta",
      "Mover la consulta a un módulo `server-only` de la capa de acceso a datos que compruebe permisos y devuelva solo un objeto mínimo (DTO) con los campos que esa persona puede ver",
    ),
    correct: "d",
    explanation:
      "La guía recomienda una Data Access Layer que solo se ejecute en el servidor, haga las comprobaciones de autorización y devuelva DTOs seguros y mínimos. Ocultar con CSS no impide que los datos viajen al navegador. Las APIs taint son una capa adicional, no sustituyen a filtrar en la DAL. Validar el slug es buena práctica de entrada, pero no resuelve que se entregue más de lo necesario.",
  },
  {
    id: "back-seg-csrf-get-samesite",
    kind: "opcion",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Una app guarda la sesión en una cookie `SameSite=Lax` y tiene `GET /cuenta/borrar?confirmar=1` que elimina la cuenta de quien tiene la cookie. Alguien propone \"con SameSite ya no hace falta nada más\". ¿Qué es correcto?",
    options: opts(
      "Sigue siendo un punto débil: según OWASP, Lax solo bloquea los métodos inseguros, así que hay que pasar la operación a POST (o similar) y añadir una defensa como token o comprobación de Origin",
      "Correcto: SameSite=Lax impide que cualquier petición entre sitios lleve la cookie",
      "Solo habría problema si la cookie no fuera HttpOnly",
      "Basta con configurar CORS para que el otro sitio no pueda llamar a ese endpoint",
    ),
    correct: "a",
    explanation:
      "Con SameSite=Lax el navegador también envía la cookie cuando el usuario navega al sitio desde otro (según MDN), y OWASP advierte de que Lax solo bloquea métodos inseguros: un GET que cambia estado queda expuesto. Reglas de OWASP: no usar GET para operaciones que cambian estado, y tratar SameSite como defensa en profundidad, no como sustituto de una defensa CSRF real. HttpOnly protege la lectura de la cookie por JavaScript, no el envío automático; CORS no impide que la petición llegue.",
  },
  {
    id: "back-seg-cors-credenciales",
    kind: "opcion",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Una SPA en https://app.example llama con `fetch(url, { credentials: \"include\" })` a https://api.example. La API responde con `Access-Control-Allow-Origin: *` y `Access-Control-Allow-Credentials: true`. ¿Qué ocurre en el navegador?",
    options: opts(
      "La respuesta llega al script: `true` en Allow-Credentials prevalece sobre el comodín",
      "El navegador envía la petición, pero ignora la cookie en la respuesta y la SPA ve los datos",
      "El navegador rechaza la respuesta: con credenciales el origen permitido no puede ser `*`; hay que devolver el origen concreto y `Vary: Origin`",
      "El navegador convierte `*` en `https://app.example` automáticamente",
    ),
    correct: "c",
    explanation:
      "MDN: ante una petición con credenciales, el servidor no debe usar el comodín `*` en Access-Control-Allow-Origin, y el navegador bloquea el acceso a la respuesta si lo hace. Lo correcto es responder con el origen concreto (comprobado contra una lista de permitidos) e incluir `Vary: Origin` cuando varía según el origen. Hono, por ejemplo, emite ambas cabeceras sin quejarse si activas `credentials: true` con el origen por defecto (`*`): la validación la hace el navegador, no la librería.",
  },
  {
    id: "back-seg-secreto-next-public",
    kind: "opcion",
    concepts: ["back.seguridad"],
    difficulty: "base",
    prompt:
      "Para \"que el cliente también pueda usarla\", alguien renombró una clave privada de un servicio de pagos de `PAYMENTS_SECRET` a `NEXT_PUBLIC_PAYMENTS_SECRET` y la desplegó. ¿Qué haces?",
    options: opts(
      "Nada: las variables de entorno nunca llegan al navegador",
      "Tratar la clave como expuesta: Next.js envía al cliente cualquier variable con prefijo `NEXT_PUBLIC_`; hay que revocar y rotar la clave, volver a nombrarla sin prefijo y usarla solo en el servidor",
      "Cambiar el nombre otra vez y mantener la misma clave, porque el despliegue anterior ya expiró",
      "Añadirla a `.gitignore` para que no se publique",
    ),
    correct: "b",
    explanation:
      "La doc de Next.js indica que las variables de entorno solo existen en el servidor salvo las prefijadas con NEXT_PUBLIC_, que se exponen al cliente. Una vez publicada la clave, hay que asumir que se ha filtrado: OWASP pide revocar de inmediato las claves expuestas (y rotarlas). `.gitignore` solo evita subir archivos al repositorio y no afecta al bundle del navegador.",
  },
  {
    id: "back-seg-xss-react-sinks",
    kind: "opcion",
    concepts: ["back.seguridad"],
    difficulty: "trampa",
    prompt:
      "Una pantalla de comentarios guarda en la base de datos lo que escribe cada persona (puede contener `<`, comillas o etiquetas). Con React 19.3 instalado, ¿cuál de estas formas de mostrar `comment.body` puede acabar ejecutando HTML guardado?",
    options: opts(
      "`<p>{comment.body}</p>`",
      "`<input defaultValue={comment.body} />`",
      "`<img src=\"/avatar.png\" alt={comment.body} />`",
      "`<div dangerouslySetInnerHTML={{ __html: comment.body }} />`",
    ),
    correct: "d",
    explanation:
      "React codifica como texto lo que va en hijos y en atributos (se ha comprobado con react-dom/server: `<`, `>`, `&` y las comillas salen escapados), así que las tres primeras muestran el texto literal. `dangerouslySetInnerHTML` inserta la cadena como HTML sin escapar, y la propia documentación de React avisa de que, si el HTML no es de confianza, introduces una vulnerabilidad XSS: solo debe usarse con datos de confianza y saneados.",
  },
];
