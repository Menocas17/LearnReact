import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "sp-urlsearchparams-basico",
    kind: "predecir",
    concepts: ["routing.search-params"],
    difficulty: "base",
    prompt: "`useSearchParams` de React Router te da un `URLSearchParams` estándar. ¿Qué imprime este código?",
    code: code("js", `
const sp = new URLSearchParams("page=2&tag=a&tag=b&vacio=");
console.log(typeof sp.get("page"));
console.log(sp.getAll("tag").join("+"));
console.log(sp.get("zz"));
console.log(JSON.stringify(sp.get("vacio")));
`),
    options: opts(
      "number\na+b\nundefined\n\"\"",
      "string\na\nnull\n\"\"",
      "string\na+b\nnull\n\"\"",
      "string\na+b\nnull\nnull",
    ),
    correct: "c",
    explanation:
      "Todo valor de un `URLSearchParams` es un string, aunque parezca un número: `get(\"page\")` devuelve `\"2\"`. `getAll` devuelve todos los valores de una clave repetida (`get` solo el primero). Un parámetro que no está da `null` (no `undefined`) y uno presente pero vacío da la cadena vacía `\"\"`: son casos distintos, y `has` también los distingue.",
  },
  {
    id: "sp-number-trampas",
    kind: "predecir",
    concepts: ["routing.search-params"],
    difficulty: "trampa",
    prompt:
      "Para leer la página actual alguien escribe `Number(sp.get(\"page\"))`. Con esta URL de ejemplo (`?a=&b=abc&c=3.7`) y un parámetro que ni siquiera está, ¿qué imprime?",
    code: code("js", `
const sp = new URLSearchParams("a=&b=abc&c=3.7");
console.log(Number(sp.get("zz")));
console.log(Number(sp.get("a")));
console.log(Number(sp.get("b")));
console.log(parseInt(sp.get("c"), 10));
console.log(Math.max(1, Number(sp.get("b"))));
`),
    options: opts(
      "0\n0\nNaN\n3\nNaN",
      "NaN\n0\nNaN\n3\nNaN",
      "0\n0\nNaN\n3.7\nNaN",
      "0\n0\nNaN\n3\n1",
    ),
    correct: "a",
    explanation:
      "`sp.get(\"zz\")` es `null` y `Number(null)` vale `0`, no `NaN`: un parámetro ausente se convierte en la página 0 sin ningún aviso. `Number(\"\")` también es `0`; `Number(\"abc\")` es `NaN`; `parseInt(\"3.7\", 10)` trunca a `3`; y `Math.max(1, NaN)` es `NaN` (no `1`), así que `Math.max` no sirve como validación. Por eso hay que comprobar `Number.isInteger` (o usar un esquema) y aplicar el valor por defecto de forma explícita.",
  },
  {
    id: "sp-set-delete-append",
    kind: "predecir",
    concepts: ["routing.search-params"],
    difficulty: "trampa",
    prompt:
      "Un filtro de lista actualiza la cadena de búsqueda: cambia el texto, reemplaza la etiqueta, quita la página y añade otra etiqueta. ¿Qué cadena resulta?",
    code: code("js", `
const sp = new URLSearchParams("q=hola&page=3&tag=a&tag=b");
sp.set("q", "a b");
sp.set("tag", "c");
sp.delete("page");
sp.append("tag", "d");
console.log(sp.toString());
`),
    options: opts(
      "q=a+b&tag=a&tag=b&tag=d",
      "q=a%20b&tag=c&tag=d",
      "q=a+b&tag=c,d",
      "q=a+b&tag=c&tag=d",
    ),
    correct: "d",
    explanation:
      "`set` reemplaza **todas** las apariciones de la clave por una sola (aquí `tag=a&tag=b` pasa a `tag=c`), `delete` quita la clave y `append` añade otra pareja al final: sale `tag=c&tag=d`. Y `toString` codifica el espacio como `+` (formato `application/x-www-form-urlencoded`), no como `%20`. Para una lista, el patrón correcto es borrar y volver a añadir cada valor, no `set` con una coma.",
  },
  {
    id: "sp-rr-set-reemplaza",
    kind: "opcion",
    concepts: ["routing.search-params"],
    difficulty: "trampa",
    prompt:
      "La URL actual es `/s?q=hola&keep=1`. Un botón llama a `setSearchParams({ page: \"2\" })` (de `useSearchParams` de React Router). ¿En qué URL acaba?",
    options: opts(
      "`/s?q=hola&keep=1&page=2`: el objeto se mezcla con los parámetros existentes",
      "`/s?page=2`: el valor que pasas define la cadena de búsqueda entera",
      "`/s?page=2&q=hola`: se conservan solo los parámetros que ya tenían valor",
      "No cambia nada: `setSearchParams` solo acepta una función",
    ),
    correct: "b",
    explanation:
      "Comprobado ejecutando React Router 8 con un `MemoryRouter`: `setSearchParams({ page: \"2\" })` navega a `/s?page=2` y descarta `q` y `keep`. El setter acepta un objeto, una cadena, un array de parejas o un `URLSearchParams`, y esa entrada es la nueva cadena completa. Para conservar el resto hay que partir de los parámetros actuales: la forma funcional `setSearchParams((prev) => { prev.set(\"page\", \"2\"); return prev; })`.",
  },
  {
    id: "sp-rr-dos-llamadas",
    kind: "opcion",
    concepts: ["routing.search-params"],
    difficulty: "trampa",
    prompt:
      "La URL es `/s?page=3`. Un único manejador de clic ejecuta, una detrás de otra, estas dos llamadas. ¿Cómo queda la URL?",
    code: code("tsx", `
setSearchParams((p) => {
  p.set("a", "1");
  return p;
});
setSearchParams((p) => {
  p.set("b", "2");
  return p;
});
`),
    options: opts(
      "`/s?page=3&a=1&b=2`, como con las actualizaciones funcionales de `setState`, que se encadenan",
      "`/s?a=1&b=2`: el setter descarta lo que había",
      "`/s?page=3&b=2`: la segunda llamada no parte del resultado de la primera, y se pierde `a=1`",
      "`/s?page=3&a=1`: solo cuenta la primera llamada de cada evento",
    ),
    correct: "c",
    explanation:
      "La documentación lo advierte: la forma funcional de `setSearchParams` no implementa la cola de `setState`; varias llamadas en el mismo ciclo no se apoyan en el valor anterior de la otra. Ambas leen los parámetros de la URL actual (`page=3`), y la segunda navegación pisa a la primera: resultado `/s?page=3&b=2` (comprobado con un `MemoryRouter`). Si necesitas cambiar varias cosas, hazlo en **una** llamada.",
  },
  {
    id: "sp-rr-revalida-loaders",
    kind: "opcion",
    concepts: ["routing.search-params", "routing.loaders-actions"],
    difficulty: "base",
    prompt:
      "En un router de datos, el layout `/` y la hoja `/list` tienen cada uno su `loader` (ninguno del layout lee la cadena de búsqueda). El usuario está en `/list` y navega a `/list?q=a`. ¿Qué loaders vuelven a ejecutarse con la configuración por defecto?",
    options: opts(
      "Solo el de `/list`: es el único que podría leer `q`",
      "Ninguno: cambiar la cadena de búsqueda no cambia de ruta",
      "Ninguno hasta que un componente llame a `useLoaderData`",
      "Los dos: cualquier cambio en los search params revalida los loaders de las rutas activas",
    ),
    correct: "d",
    explanation:
      "Según la documentación, un loader se revalida cuando cambian sus propios `params`, tras una action con éxito y ante **cualquier cambio de los search params de la URL**. Comprobado con `createMemoryRouter`: el loader del layout y el de la hoja se ejecutaron al pasar a `?q=a`, y un cambio solo del `#hash` no ejecutó ninguno. Para evitar trabajo innecesario se afina con `shouldRevalidate`.",
  },
  {
    id: "sp-tanstack-json",
    kind: "opcion",
    concepts: ["routing.tanstack-router", "routing.search-params"],
    difficulty: "trampa",
    prompt:
      "En TanStack Router, sin `validateSearch`, se abre `/p?a=12&b=007&c=true`. ¿Qué tipos de valor tiene el objeto de búsqueda que parsea el router?",
    options: opts(
      "`a`, `b` y `c` son strings, igual que con `URLSearchParams`",
      "`a` es number, `b` es string (`\"007\"`) y `c` es boolean: cada valor se interpreta como JSON si es JSON válido y, si no, queda como string",
      "`a` es number, `b` es number (7) y `c` es boolean",
      "Los tres son strings salvo `c`, que es boolean porque su valor es una palabra reservada",
    ),
    correct: "b",
    explanation:
      "TanStack Router parsea cada valor como JSON cuando puede (así `12` es un number, `true` un boolean, `[1,2]` un array) y, si no es JSON válido, lo deja como string. `007` no es JSON válido (los números JSON no admiten ceros a la izquierda), así que se queda como string `\"007\"`. Comprobado con el parser por defecto de `@tanstack/react-router` 1.172. Consecuencia: un identificador numérico con ceros a la izquierda llega como texto, y un texto como `\"12\"` solo sobrevive como string si el router lo escribe en la URL entrecomillado.",
  },
  {
    id: "sp-tanstack-tipos-link",
    kind: "opcion",
    concepts: ["routing.tanstack-router"],
    difficulty: "base",
    prompt:
      "Una ruta `/products` declara `validateSearch: z.object({ page: z.number().int().min(1).catch(1) })` y el router está registrado con `declare module \"@tanstack/react-router\" { interface Register { router: typeof router } }`. ¿Qué ocurre con `<Link to=\"/products\" search={{ page: \"dos\" }}>`?",
    options: opts(
      "TypeScript marca un error TS2322 (`string` no es asignable a `number`) al compilar",
      "Compila: `search` acepta cualquier objeto y se valida en tiempo de ejecución",
      "Compila, pero `.catch(1)` falla al navegar y lanza una excepción",
      "TypeScript marca el error en `to`, porque `/products` ya no existe",
    ),
    correct: "a",
    explanation:
      "Comprobado con el compilador de TypeScript 5.9.3 y `@tanstack/react-router` 1.172: la combinación de `Register` y `validateSearch` hace que `search` de `<Link>` y de `navigate` esté tipado con el resultado de la validación, y `page: \"dos\"` produce TS2322. Lo mismo ocurre con una ruta inexistente en `to` (TS2322), un parámetro de ruta con el tipo equivocado (TS2322) o una clave de búsqueda desconocida (TS2353). La validación en tiempo de ejecución sigue existiendo, para lo que llega por la URL: los tipos solo cubren lo que escribe tu código.",
  },
  {
    id: "sp-tanstack-zod-default",
    kind: "opcion",
    concepts: ["routing.tanstack-router", "routing.search-params"],
    difficulty: "trampa",
    prompt:
      "Una ruta usa `validateSearch: z.object({ page: z.number().catch(1), tags: z.array(z.string()).default([]) })` (Zod 4). Se abre `/items?page=abc&tags=a`. ¿Qué pasa?",
    options: opts(
      "`page` vale 1 y `tags` vale `[\"a\"]`: Zod convierte el string en un array de un elemento",
      "`page` valdría 1 por el `.catch`, pero `tags=a` no es un array: `.default([])` solo cubre `undefined`, la validación lanza y la ruta pasa a estado de error",
      "Los dos campos se sustituyen por sus valores por defecto: `page` es 1 y `tags` es `[]`",
      "La ruta se carga con `page` = `\"abc\"` porque `validateSearch` solo anota tipos",
    ),
    correct: "b",
    explanation:
      "`.catch(1)` convierte cualquier valor inválido de `page` en 1, pero `.default([])` solo se aplica cuando el valor es `undefined`; con `tags=a` (un string, que además TanStack no ha podido parsear como JSON) el esquema falla y `validateSearch` lanza. Comprobado ejecutando Zod 4.6 con TanStack Router 1.172: el estado de la ruta fue `error`. Si quieres tolerar entradas rotas en un campo, usa `.catch` (con el valor de respaldo) en lugar de `.default`.",
  },
  {
    id: "sp-tanstack-loaderdeps",
    kind: "opcion",
    concepts: ["routing.tanstack-router", "routing.search-params"],
    difficulty: "trampa",
    prompt:
      "En TanStack Router una ruta define `loaderDeps: ({ search }) => ({ page: search.page })` y un `loader` que usa esas dependencias. El usuario está en `?page=1&q=a` y navega a `?page=1&q=b`. ¿Qué ocurre con el loader?",
    options: opts(
      "Se vuelve a ejecutar siempre, como el de React Router, porque cambia la cadena de búsqueda",
      "Se vuelve a ejecutar solo si cambia la ruta, nunca por los search params",
      "No se vuelve a ejecutar: `q` no está en `loaderDeps` y el router compara en profundidad solo las dependencias declaradas",
      "Lanza un error, porque `q` se ha usado sin declararlo en `loaderDeps`",
    ),
    correct: "c",
    explanation:
      "En TanStack Router el loader no recibe `search`: las dependencias de búsqueda se declaran en `loaderDeps`, y el router recarga la ruta cuando esas dependencias cambian (comparación profunda). Comprobado con un router en memoria: al pasar de `page=1&q=a` a `page=1&q=b` no hubo nueva ejecución, y al pasar a `page=2` sí. Es la contraparte de React Router, donde cualquier cambio de search params revalida por defecto y se afina con `shouldRevalidate`. Y de ahí la regla de la documentación: declara solo las dependencias que el loader usa de verdad.",
  },
];
