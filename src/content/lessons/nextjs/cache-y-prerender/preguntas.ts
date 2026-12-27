import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "next-prerender-que-entra-en-el-shell",
    kind: "opcion",
    concepts: ["next.prerender"],
    difficulty: "base",
    prompt:
      "Proyecto con Cache Components. Al hacer `next build`, ¿cómo aparece esta ruta en la tabla de rutas y qué contiene el HTML prerenderizado?",
    code: code("tsx", `
export default function Tienda() {
  return (
    <main>
      <h1>Tienda</h1>
      <Catalogo />
      <Suspense fallback={<p>Cargando visitante…</p>}>
        <Visitante />
      </Suspense>
    </main>
  );
}

async function Catalogo() {
  "use cache";
  cacheLife("hours");
  return <ul>{(await listarProductos()).map((p) => <li key={p.id}>{p.nombre}</li>)}</ul>;
}

async function Visitante() {
  const nombre = (await cookies()).get("nombre")?.value ?? "anónimo";
  return <p>Hola, {nombre}</p>;
}
`),
    options: opts(
      "Como ƒ (dinámica): leer `cookies()` hace que toda la ruta se renderice en cada petición",
      "Como ○ (estática): el `<Suspense>` hace que `Visitante` se ejecute en el build con el valor por defecto",
      "Como ◐ (Partial Prerender): el shell contiene el `<h1>`, el catálogo y el fallback; `Visitante` se renderiza al llegar la petición y se envía por streaming",
      "El build falla: un componente cacheado y uno que lee cookies no pueden convivir en la misma ruta",
    ),
    correct: "c",
    explanation:
      "Con Cache Components, lo que no depende de la petición (el `<h1>`) y lo que está cacheado con `use cache` entran en el *static shell*; el acceso a `cookies()` queda aislado detrás de su `<Suspense>`, que aporta el fallback al shell. Esto es lo que la documentación llama Partial Prerendering y el comportamiento por defecto con Cache Components. Lo comprobé con `next build` (Next 16.4.6): la ruta salió como ◐ con Revalidate 1h y Expire 1d (el perfil `hours`), y en la respuesta de `next start` el shell traía el catálogo y el fallback, y el saludo llegó después. Leer `cookies()` ya no vuelve dinámica toda la ruta, como en el modelo anterior.",
  },
  {
    id: "next-prerender-math-random",
    kind: "opcion",
    concepts: ["next.prerender"],
    difficulty: "trampa",
    prompt:
      "Una página incluye `<p>Sesión: {Math.random()}</p>` dentro de un componente sin `use cache`, y `next build` falla con el aviso `blocking-prerender-random`. ¿Qué arreglos son válidos con Cache Components?",
    options: opts(
      "Dos: renderizarlo en cada petición (`await connection()` antes de la llamada, dentro de un `<Suspense>`) o cachear el valor con `use cache` (todos los usuarios ven el mismo hasta que se revalide)",
      "Envolver el componente en un `<Suspense>`: eso basta para que el valor se calcule en la petición",
      "Sustituir `Math.random()` por `Date.now()`: los timestamps sí son estables durante el prerender",
      "Ninguno: Cache Components no admite valores aleatorios en una ruta",
    ),
    correct: "a",
    explanation:
      "La guía de caché lo trata así: `Math.random()`, `Date.now()` y `crypto.randomUUID()` producen un valor distinto en cada ejecución, y Cache Components exige que decidas qué hacer: diferirlo a la petición con `connection()` más un `<Suspense>`, o cachearlo para que todos vean el mismo valor hasta que se revalide. Un `<Suspense>` por sí solo no basta: lo comprobé con `next build` y un `Math.random()` dentro de un `<Suspense>` siguió dando el error de valor inestable. `Date.now()` tiene el mismo problema.",
  },
  {
    id: "next-cache-cookies-dentro",
    kind: "opcion",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "Este componente cachea el perfil del usuario. ¿Qué ocurre y cuál es el arreglo recomendado?",
    code: code("tsx", `
async function Perfil() {
  "use cache";
  cacheLife("hours");
  const sesion = (await cookies()).get("sesion")?.value;
  const datos = await cargarPerfil(sesion);
  return <p>{datos.nombre}</p>;
}
`),
    options: opts(
      "Funciona: la cookie pasa a ser parte de la clave de caché automáticamente",
      "Funciona, pero solo se cachea durante el build y no en tiempo de ejecución",
      "Falla porque `cacheLife(\"hours\")` no puede combinarse con cookies",
      "Falla con el error `next-request-in-use-cache`: las funciones cacheadas no pueden leer `cookies()`, `headers()` ni `searchParams`. Léelos fuera, en un componente no cacheado, y pásalos como argumento (pasan a formar parte de la clave)",
    ),
    correct: "d",
    explanation:
      "Los ámbitos `use cache` se ejecutan aislados: no pueden acceder a APIs de petición, y la restricción sigue la pila de llamadas (un helper que lea cookies falla igual). La documentación recomienda leer el valor fuera y pasarlo como argumento: los argumentos serializables son parte de la clave de caché. Lo reproduje en `next build` (Next 16.4.6): `cookies() can't be read inside \"use cache\"`. Atención: el error puede aparecer solo al ejecutarse en una ruta dinámica, así que puede pasar el build y fallar en `next start`. Si no puedes refactorizar, existe `use cache: private` (para casos de cumplimiento).",
  },
  {
    id: "next-cache-seconds-hueco",
    kind: "opcion",
    concepts: ["next.cache", "next.prerender"],
    difficulty: "trampa",
    prompt:
      "Un componente de cotización usa `\"use cache\"` con `cacheLife(\"seconds\")` (stale 30 s, revalidate 1 s, expire 1 minuto). Se renderiza directamente en la página, sin ningún `<Suspense>` alrededor. ¿Qué hace `next build`?",
    options: opts(
      "Lo prerenderiza como cualquier otra caché: `seconds` solo cambia cada cuánto se refresca",
      "Falla con un error de ruta bloqueante: una caché con un `expire` menor de 5 minutos queda excluida del prerender y es un «hueco dinámico» que necesita un `<Suspense>` con fallback",
      "Ignora `cacheLife` y usa el perfil `default`",
      "Lo marca como estática ○ y lo regenera cada segundo en el servidor",
    ),
    correct: "b",
    explanation:
      "La referencia de `cacheLife` fija estos umbrales: un `revalidate` de 0 o un `expire` inferior a 5 minutos excluye la caché de los prerenders (se resuelve al llegar la petición), igual que un `stale` menor de 30 s. De los perfiles predefinidos, solo `seconds` cae en alguno (su `expire` es 1 minuto). Por eso hace falta un `<Suspense>`: lo comprobé con `next build`, que falló sin él con `blocking-prerender-dynamic` y, con el `<Suspense>`, generó la ruta como ◐. `minutes` (expire 1 hora), en cambio, salió como ○ con Revalidate 1m y Expire 1h.",
  },
  {
    id: "next-cache-clave-por-argumentos",
    kind: "predecir",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "En Next, los argumentos de una función con `use cache` forman parte de su clave: la misma entrada se reutiliza dentro de un render y entre peticiones. Esta simulación en JS puro (no es Next) cachea por los argumentos serializados. ¿Qué imprime?",
    code: code("js", `
function usarCache(fn) {
  const entradas = new Map();
  return (...args) => {
    const clave = JSON.stringify(args);
    if (!entradas.has(clave)) entradas.set(clave, fn(...args));
    return entradas.get(clave);
  };
}

let ejecuciones = 0;
const precio = usarCache((id) => {
  ejecuciones++;
  return id + ":" + ejecuciones;
});

console.log(precio("a"));
console.log(precio("b"));
console.log(precio("a"));
console.log(ejecuciones);
`),
    options: opts(
      "a:1\nb:2\na:1\n2",
      "a:1\nb:2\na:3\n3",
      "a:1\nb:1\na:1\n1",
      "a:1\nb:2\na:1\n3",
    ),
    correct: "a",
    explanation:
      "La tercera llamada reutiliza la entrada de `\"a\"`: devuelve el valor del primer cálculo (`a:1`, no `a:3`) y el cuerpo no se ejecuta, así que solo hay dos ejecuciones. Con Next real lo comprobé en una ruta con `<Fila id=\"a\" />`, `<Fila id=\"b\" />`, `<Fila id=\"a\" />`: el cuerpo de la función cacheada corrió una vez por id distinto. (Además, Next incluye en la clave el ID de la build y las variables capturadas del ámbito exterior.)",
  },
  {
    id: "next-cache-unidades-de-tiempo",
    kind: "predecir",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "Los valores de un perfil de `cacheLife` (`stale`, `revalidate`, `expire`) están en segundos: el perfil `hours` es `{ stale: 300, revalidate: 3600, expire: 86400 }`. Un compañero calcula la frescura con milisegundos. ¿Qué imprime?",
    code: code("js", `
const hours = { stale: 300, revalidate: 3600, expire: 86400 }; // segundos
const creada = 0;
const ahora = 30 * 60 * 1000; // 30 minutos, en milisegundos

console.log((ahora - creada) / 1000 < hours.revalidate ? "fresca" : "obsoleta");
console.log(ahora - creada < hours.revalidate ? "fresca" : "obsoleta");
console.log(hours.expire / hours.revalidate);
`),
    options: opts(
      "fresca\nfresca\n24",
      "obsoleta\nobsoleta\n24",
      "fresca\nobsoleta\n24",
      "fresca\nobsoleta\n86400",
    ),
    correct: "c",
    explanation:
      "Con 30 minutos de edad (1800 s), la entrada sigue fresca si comparas segundos con segundos; si comparas 1 800 000 ms con 3600, parece obsoleta desde el primer instante. Es un error clásico al implementar o mockear una caché: `Date.now()` va en milisegundos y los perfiles de Next en segundos. Y el `expire` de `hours` (1 día) es 24 veces su `revalidate` (1 hora), como indica la tabla de perfiles de la referencia.",
  },
  {
    id: "next-cache-sin-cachelife",
    kind: "opcion",
    concepts: ["next.cache"],
    difficulty: "base",
    prompt:
      "Una función tiene `\"use cache\"` pero ningún `cacheLife`. Se despliega en un servidor propio. ¿Qué vida tiene, y qué recomienda la documentación?",
    options: opts(
      "No se cachea nada sin un `cacheLife`: la directiva solo marca la función",
      "Se cachea para siempre: sin `cacheLife` la entrada solo se invalida con tags",
      "Se cachea una hora (`hours`), que es el perfil por defecto",
      "Se aplica el perfil `default`: se considera fresca unos 5 minutos en el cliente (stale), se regenera en segundo plano pasados 15 minutos (revalidate) y no caduca por tiempo (expire). Se recomienda poner siempre un `cacheLife` explícito",
    ),
    correct: "d",
    explanation:
      "La referencia de `use cache` y la de `cacheLife` coinciden: sin `cacheLife` se aplica el perfil `default` (stale 5 minutos, revalidate 15 minutos, expire sin límite por tiempo) y recomiendan fijar un `cacheLife` en cada ámbito para que el comportamiento sea explícito en el sitio de la llamada, sobre todo con cachés anidadas. Lo comprobé en el build: una función con `\"use cache\"` sin `cacheLife` salió con Revalidate 15m.",
  },
  {
    id: "next-cache-tags-en-memoria",
    kind: "predecir",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "Dos formas de invalidar una entrada etiquetada: `updateTag` la borra (la siguiente lectura espera a recalcular) y `revalidateTag` con perfil `max` la marca obsoleta (se sirve la antigua y se recalcula en segundo plano). Esta simulación en JS puro (no es Next) imita ambas. ¿Qué imprime?",
    code: code("js", `
const guardado = { posts: ["a"] };
const cache = new Map();

function leer() {
  const entrada = cache.get("lista");
  if (entrada && !entrada.obsoleta) return entrada.valor;
  const nuevo = guardado.posts.join(",");
  cache.set("lista", { valor: nuevo, obsoleta: false });
  return entrada ? entrada.valor : nuevo;
}

console.log(leer());
guardado.posts.push("b");
console.log(leer());
cache.get("lista").obsoleta = true; // revalidateTag(..., "max")
console.log(leer());
console.log(leer());
guardado.posts.push("c");
cache.delete("lista"); // updateTag
console.log(leer());
`),
    options: opts(
      "a\na\na\na,b\na,b,c",
      "a\na,b\na,b\na,b\na,b,c",
      "a\na\na,b\na,b\na,b,c",
      "a\na\na\na\na,b,c",
    ),
    correct: "a",
    explanation:
      "Con la entrada fresca, el cambio de `guardado` no se ve (segunda línea: `a`). Al marcarla obsoleta, la primera lectura sirve el valor antiguo (`a`) y recalcula `a,b` para la siguiente: es el stale-while-revalidate de `revalidateTag`. Tras `updateTag` se borra la entrada y la lectura calcula `a,b,c` en el momento: read-your-own-writes. En Next lo comprobé con `next start`: tras `revalidateTag(\"products\", \"max\")` la primera petición devolvió la versión antigua y la siguiente la nueva.",
  },
  {
    id: "next-cache-webhook",
    kind: "opcion",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "Un CMS llama a un Route Handler (`app/api/revalidar/route.ts`) cuando se publica un artículo, y quieres invalidar las entradas etiquetadas con `cacheTag(\"articulos\")`. ¿Qué función usas?",
    options: opts(
      "`updateTag(\"articulos\")`: es la que borra la entrada en el acto",
      "`refresh()`: invalida los datos cacheados y vuelve a pedir la ruta",
      "`revalidateTag(\"articulos\", \"max\")`: `updateTag` y `refresh` solo se pueden usar dentro de Server Actions; `revalidateTag` también funciona en Route Handlers",
      "Ninguna: los Route Handlers no pueden tocar la caché de datos",
    ),
    correct: "c",
    explanation:
      "La referencia de `updateTag` dice que solo está disponible en Server Actions, y la de `refresh` que solo puede llamarse desde ellas (y que además no invalida datos cacheados). `revalidateTag` se puede llamar en Server Functions y Route Handlers; la forma recomendada es `revalidateTag(tag, \"max\")`, con semántica stale-while-revalidate. La invalidación ocurre por petición: las páginas que usan la etiqueta se revalidan al visitarse, no todas a la vez. Lo comprobé con un Route Handler en `next start`.",
  },
  {
    id: "next-cache-serverless",
    kind: "opcion",
    concepts: ["next.cache", "next.prerender"],
    difficulty: "trampa",
    prompt:
      "Una función con `\"use cache\"` y `cacheLife(\"hours\")` se llama durante el build y también en tiempo de ejecución, en un despliegue serverless con el manejador de caché por defecto. ¿Qué puedes asumir?",
    options: opts(
      "Que cada entrada calculada en una petición estará disponible para todas las siguientes durante una hora",
      "Que lo calculado durante el prerender se reutiliza, pero lo calculado en tiempo de ejecución puede no persistir entre peticiones: el almacén por defecto es memoria de la instancia. Para una caché compartida y duradera existe `use cache: remote`",
      "Que la caché se comparte entre despliegues: la clave no incluye la versión",
      "Que no hay caché en tiempo de ejecución en ningún caso",
    ),
    correct: "b",
    explanation:
      "La referencia de `use cache` explica que el manejador por defecto es una caché LRU en memoria: en serverless las entradas no suelen persistir entre peticiones (cada una puede ser otra instancia), mientras que lo calculado durante el prerender sí se reutiliza; en servidores propios persisten. Para una caché dedicada y duradera se usa `use cache: remote` (con latencia de red y posible coste). Además, la clave incluye el ID de la build (o `deploymentId`), así que una versión nueva no hereda las entradas de la anterior. Esto sale de la documentación: no lo he medido en un entorno serverless.",
  },
  {
    id: "next-cache-obsoleta-mientras-revalida",
    kind: "predecir",
    concepts: ["next.cache"],
    difficulty: "trampa",
    prompt:
      "`revalidate` y `expire` de `cacheLife` crean tres tramos: fresca, obsoleta pero servible (se sirve el valor antiguo y se recalcula para la siguiente) y caducada (se espera al valor nuevo). Esta simulación en JS puro (no es Next; la regeneración es instantánea) usa un reloj manual con `revalidate` de 60 y `expire` de 300. ¿Qué imprime?",
    code: code("js", `
function crearCache(revalidate, expire) {
  const entradas = new Map();
  let ahora = 0;
  return {
    avanzar(ms) {
      ahora += ms;
    },
    leer(clave, producir) {
      const e = entradas.get(clave);
      if (e) {
        const edad = ahora - e.creada;
        if (edad < revalidate) return "fresco " + e.valor;
        if (edad < expire) {
          entradas.set(clave, { valor: producir(), creada: ahora });
          return "obsoleto " + e.valor;
        }
      }
      const valor = producir();
      entradas.set(clave, { valor, creada: ahora });
      return "nuevo " + valor;
    },
  };
}

let n = 0;
const producir = () => ++n;
const cache = crearCache(60, 300);

console.log(cache.leer("a", producir));
cache.avanzar(30);
console.log(cache.leer("a", producir));
cache.avanzar(40);
console.log(cache.leer("a", producir));
console.log(cache.leer("a", producir));
cache.avanzar(400);
console.log(cache.leer("a", producir));
`),
    options: opts(
      "nuevo 1\nfresco 1\nobsoleto 2\nfresco 2\nnuevo 3",
      "nuevo 1\nfresco 1\nobsoleto 1\nfresco 2\nnuevo 3",
      "nuevo 1\nfresco 1\nobsoleto 1\nobsoleto 1\nnuevo 3",
      "nuevo 1\nfresco 1\nobsoleto 1\nfresco 2\nobsoleto 2",
    ),
    correct: "b",
    explanation:
      "A los 30 la entrada aún es fresca. A los 70 (edad 70, entre 60 y 300) se sirve la antigua (`1`) y se guarda la nueva (`2`) con `creada = 70`, así que la lectura siguiente la encuentra fresca. A los 470 la edad de esa entrada es 400, mayor que `expire`: no se sirve nada antiguo, se espera al valor nuevo (`3`). Es la semántica documentada de `revalidate` (sirve lo guardado y regenera en segundo plano) y `expire` (tras ese tiempo sin tráfico, la siguiente petición espera al contenido fresco).",
  },
];
