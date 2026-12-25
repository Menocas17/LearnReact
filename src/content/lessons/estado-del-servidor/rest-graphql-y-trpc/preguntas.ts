import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rgt-fetch-404",
    kind: "predecir",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "trampa",
    prompt:
      "El servidor de usuarios responde 404 a `GET /users/9`. Aquí `fetchFalso` devuelve esa respuesta (con `Response`, la misma clase que usa `fetch`). ¿Qué imprime el código?",
    code: code("js", `
const fetchFalso = async () =>
  new Response('{"error":"no existe"}', { status: 404 });

try {
  const respuesta = await fetchFalso();
  console.log("sin excepción", respuesta.ok);
  const usuario = await respuesta.json();
  console.log(usuario.name ?? "sin name");
} catch {
  console.log("excepción");
}
`),
    options: opts(
      "excepción",
      "sin excepción true\nsin name",
      "sin excepción false\nsin name",
      "sin excepción false\nexcepción",
    ),
    correct: "c",
    explanation:
      "Una promesa de `fetch` no se rechaza cuando el servidor responde con un código de error HTTP (404, 504…): solo se rechaza ante fallos de red, URL inválida o cancelación (MDN, «fetch()»). La respuesta llega con `ok === false` y su cuerpo (aquí `{ error }`) se puede leer con `json()`; como no tiene `name`, se imprime «sin name». Por eso un cliente REST tiene que comprobar `response.ok` o `response.status` él mismo.",
  },
  {
    id: "rgt-graphql-200-errores",
    kind: "predecir",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "trampa",
    prompt:
      "Una consulta GraphQL pide `user` y el servidor no autoriza ese campo. Esta es la respuesta HTTP que recibe el cliente (construida con `Response`). ¿Qué imprime el código?",
    code: code("js", `
const respuesta = new Response(
  JSON.stringify({
    data: { user: null },
    errors: [{ message: "No autorizado", path: ["user"] }],
  }),
  { status: 200, headers: { "content-type": "application/json" } },
);
const cuerpo = await respuesta.json();
console.log(respuesta.ok);
console.log(cuerpo.data.user);
console.log(cuerpo.errors.length);
console.log(cuerpo.errors[0].message);
`),
    options: opts(
      "false\nnull\n1\nNo autorizado",
      "true\nundefined\n1\nNo autorizado",
      "true\nnull\n0\nNo autorizado",
      "true\nnull\n1\nNo autorizado",
    ),
    correct: "d",
    explanation:
      "En GraphQL sobre HTTP, un error durante la ejecución puede convivir con datos: si la respuesta trae `data` no nulo, el servidor debería responder 2xx aunque haya `errors` (HTTP no tiene un código de «éxito parcial»), así que `ok` es `true`. Un cliente GraphQL tiene que mirar `errors` además del estado HTTP. Aquí `data.user` vale `null`, hay un error y su mensaje es «No autorizado». Fuente: graphql.org, «Serving over HTTP».",
  },
  {
    id: "rgt-tipos-borrados",
    kind: "predecir",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "base",
    prompt:
      "En TypeScript escribirías `const cuerpo = JSON.parse(texto) as { id: number; qty: number }` y el compilador daría el tipo por bueno. Pero en ejecución solo existe JavaScript, y el servidor de un tercero ha mandado los números como cadenas. ¿Qué imprime el código?",
    code: code("js", `
const cuerpo = JSON.parse('{"id":"5","qty":"2"}');
console.log(cuerpo.id + cuerpo.qty);
console.log(Number(cuerpo.id) + Number(cuerpo.qty));
console.log(typeof cuerpo.qty);
`),
    options: opts(
      "7\n7\nnumber",
      "52\n7\nstring",
      "52\n52\nstring",
      "Uncaught TypeError",
    ),
    correct: "b",
    explanation:
      "Los tipos de TypeScript se borran al compilar: `as` no valida nada. `JSON.parse` devuelve lo que haya en el texto, y `\"5\" + \"2\"` concatena cadenas («52»). Para sumar hay que convertir con `Number`, y `typeof` revela que `qty` es una cadena. Por eso un tipo solo es de fiar si algo valida el dato en ejecución (en tRPC, el parser de `input`).",
  },
  {
    id: "rgt-cascada",
    kind: "predecir",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "base",
    prompt:
      "Una pantalla de perfil necesita el usuario, su equipo y los miembros del equipo. Con tres recursos REST separados, el id del equipo solo se conoce tras recibir el usuario. `peticiones` cuenta las llamadas al servidor. ¿Qué imprime el código?",
    code: code("js", `
let peticiones = 0;
const api = {
  usuario: async () => (peticiones++, { nombre: "Ana", equipoId: 7 }),
  equipo: async (id) => (peticiones++, { id, nombre: "Core" }),
  miembros: async () => (peticiones++, ["Ana", "Luis"]),
};

const usuario = await api.usuario();
const [equipo, miembros] = await Promise.all([
  api.equipo(usuario.equipoId),
  api.miembros(usuario.equipoId),
]);
console.log(peticiones, equipo.nombre, miembros.length);
`),
    options: opts("1 Core 2", "2 Core 2", "3 Core 1", "3 Core 2"),
    correct: "d",
    explanation:
      "Son tres llamadas: la primera es obligatoria antes de las otras dos porque necesitan `usuario.equipoId` (una cascada), y las dos últimas se pueden lanzar a la vez con `Promise.all`. Una consulta GraphQL con selección anidada, o un procedimiento tRPC que devuelva todo, harían un único viaje; un endpoint REST pensado para la pantalla también. El coste de la cascada son las idas y vueltas de red.",
  },
  {
    id: "rgt-seleccion-campos",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "base",
    prompt:
      "La cabecera solo muestra el nombre del usuario, pero `GET /users/1` devuelve `id, name, email, bio, teamId`. Se ejecutó con graphql-js la consulta `{ user(id: 1) { name team { name } } }` contra un esquema equivalente y la respuesta fue `{\"data\":{\"user\":{\"name\":\"Ana\",\"team\":{\"name\":\"Core\"}}}}`. ¿Qué afirmación es correcta?",
    options: opts(
      "En REST es imposible devolver menos campos: el recurso siempre se envía entero.",
      "En GraphQL la respuesta contiene solo los campos de la selección del cliente, incluidos los de objetos anidados, en una única petición.",
      "GraphQL optimiza automáticamente las consultas a la base de datos para leer solo esas columnas.",
      "En GraphQL el cliente decide cómo se calcula cada campo en el servidor.",
    ),
    correct: "b",
    explanation:
      "La documentación de graphql.org lo dice así: las consultas piden campos concretos, la respuesta refleja la forma de la consulta y se pueden recorrer objetos relacionados en una sola petición. (a) es falso: un servidor REST puede ofrecer recursos más pequeños o parámetros de selección de campos; es una decisión de diseño, no una imposibilidad. (c) es falso: qué se lee de la base de datos lo decide el código de los resolvers, no GraphQL. (d) es falso: el cliente elige qué campos recibir; cómo se calculan lo decide el servidor.",
  },
  {
    id: "rgt-reintento-idempotente",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "trampa",
    prompt:
      "Una petición de escritura da timeout y no sabes si el servidor llegó a procesarla. Quieres reintentarla automáticamente sin riesgo de aplicar el efecto dos veces. Según MDN, ¿cuál de estas peticiones tiene un método idempotente?",
    options: opts(
      "`POST /orders` con el carrito, que crea un pedido",
      "`PATCH /counters/1` con `{ \"op\": \"increment\" }`, que suma 1",
      "`POST /graphql` con una mutación `crearPedido`",
      "`PUT /users/1` con el usuario completo `{ name: \"Ana\", email: \"a@x.com\" }`",
    ),
    correct: "d",
    explanation:
      "MDN define un método como idempotente si hacer una petición tiene el mismo efecto previsto en el servidor que hacerla varias veces idénticas; lo son GET, HEAD, OPTIONS, TRACE, PUT y DELETE, mientras que POST y PATCH no garantizan serlo. Repetir el `PUT` deja al usuario igual; repetir el `POST /orders` crearía dos pedidos y repetir el `PATCH` que suma 1 incrementaría dos veces. Una mutación GraphQL va por POST, así que tampoco es segura de reintentar por defecto. La idempotencia es la intención del método: el servidor podría romperla, de modo que es una convención que hay que respetar al diseñar.",
  },
  {
    id: "rgt-graphql-estado-http",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "trampa",
    prompt:
      "Una consulta GraphQL válida pide `user { name }` y `pedidos { total }`. `pedidos` (un campo que admite `null`) falla en su resolver con un error de autorización, pero `user` se resuelve bien. Según la guía «Serving over HTTP» de graphql.org, ¿qué debería devolver el servidor?",
    options: opts(
      "Un 2xx con `data` (con `user` relleno y `pedidos` nulo) y `errors` con el error de `pedidos`.",
      "Un 500 sin `data`, porque un campo falló.",
      "Un 404 para el campo `pedidos`, y el cliente reintenta solo ese campo.",
      "Un 2xx con `errors` y sin `data`, porque con un error no puede haber datos.",
    ),
    correct: "a",
    explanation:
      "La guía dice que, si la respuesta tiene un `data` no nulo, el servidor debería responder 2xx aunque también haya `errors`: HTTP no tiene un código para el éxito parcial. La respuesta se compone de `data`, `errors` y `extensions`. Solo los errores previos a la ejecución (por ejemplo, una consulta inválida) llevan `errors` sin `data`. Esto obliga a los clientes GraphQL a inspeccionar `errors` aunque el estado HTTP sea 200.",
  },
  {
    id: "rgt-trpc-llamada-invalida",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc", "ts.api-tipada"],
    difficulty: "base",
    prompt:
      "Este es un router tRPC v11 y un cliente que importa solo su tipo. Con `strict` activado y las librerías reales instaladas, ¿cuál de las cuatro llamadas da un error de tipos?",
    code: code("ts", `
import { initTRPC } from "@trpc/server";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { z } from "zod";

const t = initTRPC.create();
const appRouter = t.router({
  userById: t.procedure
    .input(z.number())
    .query(({ input }) => ({ id: input, name: "Ana" })),
  rename: t.procedure
    .input(z.object({ id: z.number(), name: z.string() }))
    .mutation(({ input }) => input),
});
type AppRouter = typeof appRouter;

const client = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "/trpc" })],
});
`),
    options: opts(
      "`const u = await client.userById.query(1); u.name.toUpperCase();`",
      "`await client.rename.mutate({ id: 1, name: \"Ana\" });`",
      "`await client.rename.mutate({ id: 1 });`",
      "`const n: number = (await client.userById.query(1)).id;`",
    ),
    correct: "c",
    explanation:
      "El cliente deduce de `AppRouter` los argumentos y los resultados de cada procedimiento, sin generar código: `rename` exige `{ id, name }`, y a `{ id: 1 }` le falta `name` (error de tipos); las otras tres compilan (`u.name` es `string` e `id` es `number`). Se comprobó con TypeScript 5.9.3 y @trpc/client 11. Ojo: esto solo vale en tiempo de compilación; en ejecución, la validación del `input` la hace el parser (aquí zod) en el servidor.",
  },
  {
    id: "rgt-rest-json-any",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc", "ts.api-tipada"],
    difficulty: "trampa",
    prompt:
      "Un cliente REST escrito con `fetch` y TypeScript en modo `strict` (con `lib.dom`). El backend nunca devolvió `fullName`: el campo se llama `name`. ¿Qué pasa con este código?",
    code: code("ts", `
async function titulo() {
  const respuesta = await fetch("/users/1");
  const usuario = await respuesta.json();
  return usuario.fullName.toUpperCase();
}
`),
    options: opts(
      "Error de compilación: la propiedad `fullName` no existe en `Response`.",
      "Compila sin errores, porque `json()` devuelve `Promise<any>`; el fallo (`TypeError`) aparecería en ejecución.",
      "Error de compilación: `usuario` es de tipo `unknown`.",
      "Compila solo si antes se declara una `interface Usuario` con ese campo.",
    ),
    correct: "b",
    explanation:
      "En las definiciones de `lib.dom` de TypeScript 5.9.3, `Response.json()` devuelve `Promise<any>`: el resultado es `any` y el compilador no comprueba nada sobre él. Con `strict` sigue compilando, y el error (`Cannot read properties of undefined`) llega en ejecución. Si se anota `const u: Usuario = await respuesta.json()` tampoco se valida el dato: es una promesa del programador, no una comprobación. Esa es la brecha que cierran el esquema de GraphQL con herramientas, tRPC o una validación con zod en la frontera.",
  },
  {
    id: "rgt-trpc-mutation-get",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "trampa",
    prompt:
      "Con el servidor tRPC v11 de la lección en marcha (adaptador `standalone`), se ejecutó `fetch(\"/rename?input={}\")` con el método GET, apuntando a un procedimiento declarado con `.mutation()`. ¿Qué respondió?",
    options: opts(
      "200, ejecutando la mutación con un `input` vacío.",
      "400, por fallar la validación del `input`, sin mirar el método.",
      "404, porque las mutaciones no están expuestas por HTTP.",
      "405, con un error que indica que una petición GET a un procedimiento de tipo mutación no está soportada.",
    ),
    correct: "d",
    explanation:
      "Se ejecutó contra @trpc/server 11.37.2: respondió 405 con el mensaje «Unsupported GET-request to mutation procedure». Con este adaptador, las queries van por GET y las mutaciones por POST. El 400 (a) se obtiene con un `input` de tipo incorrecto en una query, y el 404 solo con un procedimiento inexistente.",
  },
  {
    id: "rgt-trpc-contrato",
    kind: "opcion",
    concepts: ["api.rest-graphql-trpc"],
    difficulty: "base",
    prompt:
      "La empresa expone una API que consumirán clientes de terceros escritos en Python, Java y Swift, además del frontend propio en TypeScript. Piensas en tRPC por sus tipos de extremo a extremo. ¿Qué ventaja concreta de tRPC deja de servir para esos clientes?",
    options: opts(
      "La posibilidad de usar HTTP: tRPC no funciona sobre HTTP.",
      "La validación del `input` en el servidor.",
      "Los tipos inferidos: el cliente los obtiene con `import type` del router TypeScript, y un cliente no escrito en TypeScript no puede importarlos.",
      "La posibilidad de llamar a los procedimientos con una petición normal: solo funciona desde un cliente tRPC.",
    ),
    correct: "c",
    explanation:
      "La documentación de tRPC lo describe como RPC «diseñado para monorepos TypeScript» que usa peticiones y respuestas HTTP estándar: el cliente deduce los tipos importando (con `import type`, que se borra al compilar) el tipo del router. Eso exige TypeScript en ambos lados; un cliente Python o Swift no puede importarlo y tendría que depender de un contrato aparte (documentación, esquema), que es lo que REST con una especificación o GraphQL con su esquema ofrecen de serie. (a) es falso: usa HTTP. (b) no depende del cliente. (d) es falso: se probó una llamada con `fetch` directa y funcionó.",
  },
];
