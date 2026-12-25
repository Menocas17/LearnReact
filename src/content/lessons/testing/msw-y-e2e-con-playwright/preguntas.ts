import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "msw-fetch-a-mano-vs-red",
    kind: "opcion",
    concepts: ["test.msw"],
    difficulty: "base",
    prompt:
      "Una función `getTasks` hace `fetch(url)`, comprueba `response.ok` y devuelve `response.json()`. Un equipo prueba el componente con `globalThis.fetch = vi.fn().mockResolvedValue({ json: async () => tareas })`; otro con un manejador de MSW que responde `HttpResponse.json(tareas)`. ¿Cuál es la diferencia importante?",
    options: opts(
      "Ninguna: los dos sustituyen `fetch` y se comportan igual",
      "MSW es más rápido porque no ejecuta el código de `getTasks`",
      "El mock a mano devuelve un objeto que quizá no se parece a una `Response` (aquí no tiene `ok`, así que `getTasks` fallaría o pasaría por casualidad); con MSW, el código de producción (URL, cabeceras, `ok`, `json()`) se ejecuta sin cambios y solo se sustituye la respuesta de la red",
      "El mock a mano es más fiel porque controla exactamente qué devuelve `fetch`",
    ),
    correct: "c",
    explanation:
      "MSW interviene a nivel de petición: la aplicación llama a `fetch` de verdad y recibe una `Response` auténtica, de modo que se ejercita todo el código que rodea a la llamada. Un `vi.fn()` que devuelve un objeto inventado prueba tu mock, no tu código, y cada prueba lo reinventa. La documentación dice que funciona con todos los clientes de peticiones, sea `fetch` nativo o librerías de terceros como Axios.",
  },
  {
    id: "msw-reset-handlers",
    kind: "opcion",
    concepts: ["test.msw"],
    difficulty: "trampa",
    prompt:
      "Una prueba hace `server.use(http.get(\"/a\", () => HttpResponse.json({ v: \"override\" })))` para simular un caso concreto. No hay ningún `afterEach(() => server.resetHandlers())`. La siguiente prueba del archivo pide la misma URL esperando la respuesta base. ¿Qué recibe?",
    options: opts(
      "La respuesta base: MSW restaura los manejadores al terminar cada prueba",
      "Un error de MSW por manejadores duplicados",
      "La respuesta base porque `use` solo afecta a la primera petición",
      "El `override`: los manejadores añadidos con `use` permanecen en la instancia hasta que se llama a `resetHandlers()` (o se cierra el servidor), así que la prueba siguiente depende del orden",
    ),
    correct: "d",
    explanation:
      "La documentación de `server.use()` indica que antepone los manejadores a la instancia del servidor y que permanecen mientras viva el runtime de Node. Lo comprobé ejecutándolo: sin `resetHandlers` la segunda prueba recibió `override`. Por eso el ciclo recomendado es `beforeAll(listen)`, `afterEach(resetHandlers)` y `afterAll(close)`: cada prueba parte de los manejadores base.",
  },
  {
    id: "msw-orden-y-once",
    kind: "predecir",
    concepts: ["test.msw"],
    difficulty: "trampa",
    prompt:
      "Este modelo reproduce tres reglas de MSW: `use` antepone, gana el primer manejador que coincide, y un `once` ya usado se salta. `resetHandlers` deja solo los iniciales. ¿Qué imprime?",
    code: code("js", `
let handlers = [{ id: "base", once: false, used: false }];

function use(handler) {
  handlers = [handler, ...handlers];
}
function responder() {
  const elegido = handlers.find((h) => !(h.once && h.used));
  elegido.used = true;
  return elegido.id;
}

use({ id: "500", once: true, used: false });
console.log([responder(), responder(), responder()].join(","));

use({ id: "vacio", once: false, used: false });
console.log(responder());

handlers = handlers.filter((h) => h.id === "base");
console.log(responder());
`),
    options: opts(
      "500,base,base\nvacio\nbase",
      "500,500,500\nvacio\nbase",
      "base,base,base\nbase\nbase",
      "500,base,base\nbase\nbase",
    ),
    correct: "a",
    explanation:
      "El manejador `500` está delante y es `once`: responde la primera vez y después se salta, así que la segunda y la tercera petición las atiende `base`. Al anteponer `vacio` (sin `once`) pasa a ser el primero y gana. Tras el reinicio solo queda `base`. Es el mismo orden que las pruebas por caso: un `use` con `{ once: true }` simula un fallo puntual y el resto vuelve a la respuesta base.",
  },
  {
    id: "msw-sin-manejador-por-defecto",
    kind: "opcion",
    concepts: ["test.msw"],
    difficulty: "trampa",
    prompt:
      "Con MSW 3, `server.listen()` sin opciones, un componente pide `https://no-existe.invalid/x`, que ningún manejador cubre. ¿Qué ocurre?",
    options: opts(
      "La petición falla enseguida con un error: MSW rechaza por defecto lo que no conoce",
      "MSW avisa por consola y deja que la petición siga hacia la red real (aquí, a un dominio inexistente, acaba en un error de DNS); para que falle de inmediato hay que pasar `onUnhandledFrame: \"error\"`",
      "Se responde con un 404 automático",
      "No ocurre nada: MSW la ignora y `fetch` queda pendiente para siempre",
    ),
    correct: "b",
    explanation:
      "En MSW 3 la opción se llama `onUnhandledFrame` (en MSW 2 era `onUnhandledRequest`) y su valor por defecto es `\"warn\"`: registra un aviso y deja pasar la petición. Con `\"error\"` registra un error y detiene la petición (en la prueba, `fetch` rechazó con `TypeError: fetch failed`); con `\"bypass\"` la deja pasar sin avisar. Por eso en tests suele configurarse `\"error\"`: una petición inesperada no debería escaparse a la red.",
  },
  {
    id: "msw-error-de-red-vs-500",
    kind: "opcion",
    concepts: ["test.msw"],
    difficulty: "base",
    prompt:
      "Quieres probar dos pantallas: «el servidor devolvió un 500» y «no hay conexión». ¿Qué manejadores usas y qué ve `fetch` en cada caso?",
    options: opts(
      "`new HttpResponse(null, { status: 500 })` para el 500: `fetch` se cumple con `response.ok === false`; `HttpResponse.error()` para la caída de red: `fetch` rechaza con un `TypeError`",
      "`HttpResponse.error()` para el 500: `fetch` se cumple con `ok === false`",
      "Para ambos, `HttpResponse.json({}, { status: 500 })`: da igual",
      "`new HttpResponse(null, { status: 500 })` para las dos: `fetch` siempre rechaza con un 500",
    ),
    correct: "a",
    explanation:
      "`fetch` solo rechaza ante un fallo de red; un 500 es una respuesta válida con `ok` en `false`. Por eso el código debe tratar ambos caminos (`try/catch` y `response.ok`) y la prueba debe cubrir los dos. Comprobado: con el manejador de 500, `ok` fue `false` y `status` 500; con `HttpResponse.error()`, `fetch` rechazó con una instancia de `TypeError`.",
  },
  {
    id: "msw-que-demuestra-un-mock",
    kind: "opcion",
    concepts: ["test.msw"],
    difficulty: "trampa",
    prompt:
      "El manejador devuelve `HttpResponse.json([{ id: 1, nombre: \"Ana\" }])` y la prueba comprueba que la pantalla muestra «Ana». Semanas después el backend renombra `nombre` a `name` y la aplicación real enseña filas vacías, pero la prueba sigue en verde. ¿Qué lección encaja?",
    options: opts(
      "MSW falló: debería haber detectado el cambio en el backend",
      "Hay que subir el timeout de `findBy`",
      "Hay que usar `getByTestId` en lugar de `getByText`",
      "Un manejador es un acuerdo que tú escribes, no el servidor: la prueba demuestra que la UI pinta lo que recibe, no que la API real devuelve esa forma; ese riesgo se cubre con un contrato compartido (tipos o esquema) o con una capa E2E/de integración contra el backend",
    ),
    correct: "d",
    explanation:
      "Un mock no sabe nada del servidor real: si su forma se desvía, la prueba sigue pasando. No es un defecto de MSW sino de lo que cada capa puede demostrar. Se mitiga compartiendo la definición de la respuesta (tipos o esquemas que valida también el backend) y manteniendo unas pocas pruebas que lleguen al sistema real.",
  },
  {
    id: "e2e-locator-perezoso",
    kind: "predecir",
    concepts: ["test.e2e"],
    difficulty: "trampa",
    prompt:
      "Un modelo de la idea de Playwright: un *locator* guarda **cómo** encontrar el elemento y lo busca cada vez; una referencia guardada apunta al nodo de aquel momento. La lista se vuelve a pintar (React sustituye el nodo). ¿Qué imprime?",
    code: code("js", `
const dom = [{ text: "A" }];
const referencia = dom[0];
const locator = () => dom[0];

dom[0] = { text: "B" };
console.log(referencia.text, locator().text);

dom.length = 0;
console.log(String(locator()));

dom.push({ text: "C" });
console.log(locator().text);
`),
    options: opts(
      "B B\nundefined\nC",
      "A A\nundefined\nA",
      "A B\nundefined\nC",
      "A B\nnull\nC",
    ),
    correct: "c",
    explanation:
      "La referencia guarda el nodo viejo («A»); el locator se evalúa de nuevo en cada uso y ve «B», luego ninguno (`undefined`, que `String` convierte en el texto «undefined») y por fin «C». La documentación de Playwright lo dice así: un locator no está atado a un elemento; cada vez que se usa para una acción se localiza un elemento actualizado en la página. Por eso se guardan locators y no elementos.",
  },
  {
    id: "e2e-isvisible-no-reintenta",
    kind: "opcion",
    concepts: ["test.e2e"],
    difficulty: "trampa",
    prompt:
      "Tras hacer clic en «Cargar», la lista aparece a los ~400 ms. Una prueba E2E hace `expect(await page.getByRole(\"listitem\").isVisible()).toBe(true)` y falla de vez en cuando. ¿Cuál es la causa y el arreglo?",
    options: opts(
      "El timeout de 5 segundos es corto; hay que subirlo en la configuración",
      "Hay que añadir `await page.waitForTimeout(1000)` antes de la aserción",
      "`isVisible()` evalúa una sola vez y devuelve de inmediato (justo tras el clic puede dar `false`); `expect(...).toBe(true)` sobre ese valor tampoco reintenta. Hay que usar la aserción que reintenta: `await expect(page.getByRole(\"listitem\")).toBeVisible()`",
      "Hay que usar `getByTestId` porque `getByRole` es más lento",
    ),
    correct: "c",
    explanation:
      "Las aserciones *web-first* de Playwright (`toBeVisible`, `toHaveText`, `toHaveCount`…) vuelven a evaluar el locator hasta que se cumplen o se agota el tiempo de la aserción (5 s por defecto). Un `expect(valor).toBe(...)` genérico se evalúa una vez sobre un valor ya calculado: la documentación advierte de que eso produce tests inestables. Una espera fija solo tapa el problema: o sobra tiempo siempre o falta de vez en cuando.",
  },
  {
    id: "e2e-modo-estricto",
    kind: "opcion",
    concepts: ["test.e2e"],
    difficulty: "base",
    prompt:
      "La página tiene dos botones y se ejecuta `await page.getByRole(\"button\").click()`. ¿Qué ocurre y cuál es el arreglo recomendado?",
    options: opts(
      "Pulsa el primer botón en silencio",
      "Pulsa los dos botones, uno tras otro",
      "Se queda esperando a que quede un solo botón y falla por timeout",
      "Lanza un error de *strict mode violation* porque el locator resuelve a varios elementos; lo recomendado es un locator más específico (`{ name: \"Guardar\" }`), no `.first()`",
    ),
    correct: "d",
    explanation:
      "Los locators de Playwright son estrictos: una acción sobre un locator que coincide con varios elementos lanza un error (comprobado: «strict mode violation»). `count()` y otras operaciones de varios elementos sí admiten varios. `first()`, `last()` y `nth()` evitan el error, pero la propia documentación los desaconseja porque la página puede cambiar y acabarías pulsando otro elemento; es preferible un locator único por rol y nombre.",
  },
  {
    id: "e2e-click-espera-habilitado",
    kind: "opcion",
    concepts: ["test.e2e"],
    difficulty: "base",
    prompt:
      "El botón «Cargar» está `disabled` y se habilita a los ~300 ms. La prueba hace directamente `await page.getByRole(\"button\", { name: \"Cargar\" }).click()`. ¿Qué pasa?",
    options: opts(
      "Falla al instante: el elemento está deshabilitado",
      "Funciona: antes de pulsar, Playwright espera a que el elemento sea visible, estable, reciba eventos y esté habilitado, hasta el timeout de la acción",
      "Pulsa el botón deshabilitado sin efecto y la prueba continúa",
      "Funciona solo si antes se llama a `page.waitForSelector`",
    ),
    correct: "b",
    explanation:
      "Las acciones de Playwright comprueban la accionabilidad: un `click` requiere que el elemento esté visible, estable, que sea el objetivo del puntero (nada lo tapa), habilitado y no inerte, y reintenta hasta cumplir o agotar el timeout, momento en el que lanza `TimeoutError`. Por eso casi nunca hacen falta esperas explícitas antes de actuar.",
  },
  {
    id: "e2e-overlay-frente-a-jsdom",
    kind: "opcion",
    concepts: ["test.e2e"],
    difficulty: "trampa",
    prompt:
      "Un velo semitransparente `position: fixed; inset: 0` («Cargando…») queda por error encima del botón «Pagar». Con una prueba de componente (jsdom + user-event) el clic en «Pagar» funciona; con un E2E de Playwright, `click()` no termina. ¿Por qué?",
    options: opts(
      "Playwright es defectuoso: no debería notar el velo",
      "jsdom no calcula el layout ni pinta nada, así que no sabe qué elemento está encima; Playwright, en un navegador real, comprueba que el botón *reciba* el clic y, al ver que otro elemento intercepta los eventos del puntero, reintenta hasta agotar el tiempo y falla",
      "user-event también comprueba qué elemento hay encima, pero solo con `await`",
      "Es culpa del `timeout`: con más tiempo, Playwright pulsaría el botón",
    ),
    correct: "b",
    explanation:
      "Según el README de jsdom, no hace layout ni renderizado; una prueba de componentes no puede saber que un velo tapa el botón. En un navegador real, Playwright aplica la comprobación «receives events»: si otro elemento recibe el puntero en el punto de clic, espera y, al agotar el tiempo, falla (el error es un `TimeoutError` con el registro de lo que esperaba). Es un ejemplo de lo que solo una capa con navegador real detecta; `force: true` se salta esa comprobación y esconde justo ese bug.",
  },
];
