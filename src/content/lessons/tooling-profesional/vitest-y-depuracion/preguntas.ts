import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "tools-vitest-run-ci",
    kind: "opcion",
    concepts: ["tools.vitest"],
    difficulty: "base",
    prompt:
      "El script de CI ejecuta `vitest` a secas (sin `run`). En tu portátil esa orden se queda esperando cambios. ¿Qué hace en el CI?",
    options: opts(
      "Se queda esperando para siempre y el job acaba por timeout",
      "Detecta que corre en CI (o en una terminal no interactiva) y hace una sola ejecución, como `vitest run`",
      "Ejecuta solo los tests que cambiaron respecto al último commit",
      "Falla: en CI hay que usar siempre `vitest run`",
    ),
    correct: "b",
    explanation:
      "La guía de la CLI de Vitest dice que `vitest` entra en modo watch en desarrollo y en modo run en CI o en una terminal no interactiva, de forma automática. Aun así, `vitest run` (que siempre hace una sola pasada) deja la intención explícita, y es lo que conviene escribir en los scripts.",
  },
  {
    id: "tools-vitest-mock-calls",
    kind: "predecir",
    concepts: ["tools.vitest"],
    difficulty: "base",
    prompt:
      "Un mock de Vitest (`vi.fn()`) anota los argumentos de cada llamada en `mock.calls`. Este código modela la idea con una función propia. ¿Qué imprime?",
    code: code("js", `
function fn() {
  const m = (...args) => {
    m.calls.push(args);
    return m.valor;
  };
  m.calls = [];
  return m;
}
const guardar = fn();
guardar.valor = "ok";
guardar(1, 2);
guardar("a");
console.log(guardar.calls.length + " " + JSON.stringify(guardar.calls));
`),
    options: opts(
      "2 [1,2,\"a\"]",
      "2 [\"ok\",\"ok\"]",
      "1 [[1,2],\"a\"]",
      "2 [[1,2],[\"a\"]]",
    ),
    correct: "d",
    explanation:
      "Cada llamada añade su lista de argumentos como un array: `calls` es un array de arrays (`[[1, 2], [\"a\"]]`), y por eso se pueden comprobar los argumentos de la llamada número N. El valor de retorno (`\"ok\"`) no se guarda en `calls`: en Vitest vive en `mock.results`.",
  },
  {
    id: "tools-vitest-mock-hoisting",
    kind: "opcion",
    concepts: ["tools.vitest"],
    difficulty: "trampa",
    prompt:
      "En un archivo de test, `import { enviar } from \"./api\"` está arriba y `vi.mock(\"./api\")` unas líneas más abajo, después de otros `import`. ¿Se aplica el mock a ese import?",
    options: opts(
      "Sí: Vitest eleva (hoist) la llamada a `vi.mock` al principio del archivo, de modo que se ejecuta antes que todos los imports",
      "No: los imports se ejecutan primero y `vi.mock` solo afecta a lo que se importe después de él",
      "Sí, pero solo si `vi.mock` va dentro de un `beforeEach`",
      "No: `vi.mock` solo funciona con `require`, no con `import`",
    ),
    correct: "a",
    explanation:
      "La guía de mocking de Vitest avisa de que una llamada a `vi.mock` se eleva al principio del archivo y se ejecuta antes que todos los imports. Es útil (el mock llega antes que el código que importa el módulo) y es una trampa: dentro del factory de `vi.mock` no puedes usar variables normales declaradas después (hay `vi.hoisted` para eso).",
  },
  {
    id: "tools-vitest-fake-timers-persisten",
    kind: "opcion",
    concepts: ["tools.vitest"],
    difficulty: "trampa",
    prompt:
      "Un test llama a `vi.useFakeTimers()` y no hay `afterEach` que lo deshaga. Con la configuración por defecto, ¿qué ocurre con el siguiente test del mismo archivo?",
    options: opts(
      "Vitest restaura los timers reales automáticamente al terminar cada test",
      "Falla con un error por haber dejado timers sin ejecutar",
      "El reloj sigue siendo falso: se comprobó que `vi.isFakeTimers()` devuelve `true` en el test siguiente, hasta que alguien llame a `vi.useRealTimers()`",
      "Solo `Date` sigue siendo falso; `setTimeout` vuelve a ser el real",
    ),
    correct: "c",
    explanation:
      "La documentación dice que los timers (y `Date`) quedan envueltos hasta que se llama a `vi.useRealTimers()`. Se comprobó con Vitest 5.0.4: sin restaurar, el siguiente test sigue con el reloj falso, y un `setTimeout` que espere \"de verdad\" no avanzará nunca. Por eso el patrón habitual es `vi.useFakeTimers()` en el test o en `beforeEach` y `vi.useRealTimers()` en `afterEach`.",
  },
  {
    id: "tools-vitest-snapshot-ci",
    kind: "opcion",
    concepts: ["tools.vitest"],
    difficulty: "trampa",
    prompt:
      "Escribes un test con `toMatchSnapshot()`, lo ejecutas en local (se crea el archivo `.snap`) y haces commit solo del test, olvidando la carpeta de snapshots. ¿Qué pasa en el CI?",
    options: opts(
      "Pasa: en la primera ejecución Vitest siempre crea el snapshot",
      "Falla: por defecto Vitest no escribe snapshots en CI, y uno que falta cuenta como fallo (se comprobó con `CI=1`)",
      "Pasa, pero muestra un aviso de snapshot obsoleto",
      "Se crea el snapshot y el job lo sube solo al repositorio",
    ),
    correct: "b",
    explanation:
      "La guía de snapshots indica que Vitest no escribe snapshots en CI y que los que no coinciden, faltan o están obsoletos hacen fallar la ejecución. Se comprobó con `CI=1`: sin el archivo `.snap`, el test falla («mismatched»). Por eso los snapshots se commitean y se revisan como parte del code review; y por eso `vitest -u` sin mirar el diff es un riesgo: un snapshot actualizado a ciegas \"arregla\" el test aunque el comportamiento esté roto.",
  },
  {
    id: "tools-vitest-entorno",
    kind: "opcion",
    concepts: ["tools.vitest"],
    difficulty: "base",
    prompt:
      "Un test hace `document.createElement(\"div\")` y no hay ninguna configuración de entorno. ¿Qué ocurre y cómo se arregla?",
    options: opts(
      "Funciona: Vitest siempre trae un DOM simulado",
      "Falla con `Cannot find module 'jsdom'`; hay que instalar jsdom a mano",
      "Falla con `ReferenceError: document is not defined`, porque el entorno por defecto es `node`; se elige `jsdom` o `happy-dom` en la configuración o con el comentario `// @vitest-environment jsdom` en ese archivo",
      "Falla porque Vitest no puede probar nada que toque el DOM; para eso hace falta Playwright",
    ),
    correct: "c",
    explanation:
      "La guía de entornos de Vitest dice que `node` es el entorno por defecto; `jsdom` y `happy-dom` simulan las APIs del navegador (happy-dom es más rápido pero le faltan algunas APIs). Se puede cambiar el entorno globalmente en la configuración o por archivo con el comentario de control `@vitest-environment`. Se comprobó el error exacto: `ReferenceError: document is not defined`. Lo mejor es dejar `node` para la lógica pura (más rápido) y simular el DOM solo donde haga falta.",
  },
  {
    id: "tools-debug-console-group",
    kind: "predecir",
    concepts: ["tools.debugging"],
    difficulty: "base",
    prompt:
      "`console.group` indenta todo lo que se imprima hasta su `console.groupEnd`. ¿Qué imprime este código en Node?",
    code: code("js", `
console.group("pedido");
console.log("a");
console.group("linea");
console.log("b");
console.groupEnd();
console.groupEnd();
console.log("c");
`),
    options: opts(
      "pedido\n  a\n  linea\n    b\nc",
      "pedido\na\nlinea\nb\nc",
      "pedido\n  a\nlinea\n  b\nc",
      "  pedido\n    a\n  linea\n    b\nc",
    ),
    correct: "a",
    explanation:
      "MDN describe `console.group()` como la creación de un grupo en línea que indenta la salida siguiente un nivel más, hasta `console.groupEnd()`. Los grupos se anidan: `a` está en un nivel, `b` en dos, y `c`, tras cerrar los dos, vuelve al margen. El propio título del grupo se imprime en el nivel exterior. En DevTools los grupos además se pueden plegar.",
  },
  {
    id: "tools-debug-stack-lectura",
    kind: "predecir",
    concepts: ["tools.debugging"],
    difficulty: "trampa",
    prompt:
      "Un stack trace lista primero el frame donde se lanzó el error y después, hacia abajo, quién lo llamó. ¿Qué imprime este código?",
    code: code("js", `
function dividir(a, b) {
  if (b === 0) throw new RangeError("b no puede ser 0");
  return a / b;
}
function promedio(xs) {
  return dividir(xs.reduce((s, x) => s + x, 0), xs.length);
}
try {
  promedio([]);
} catch (e) {
  const lineas = e.stack.split("\\n");
  console.log(lineas[0]);
  console.log(lineas[1].trim().split(" ")[1]);
}
`),
    options: opts(
      "RangeError: b no puede ser 0\npromedio",
      "Error: b no puede ser 0\ndividir",
      "RangeError: b no puede ser 0\nreduce",
      "RangeError: b no puede ser 0\ndividir",
    ),
    correct: "d",
    explanation:
      "En V8 (Node y Chrome), la primera línea de `stack` es `Nombre: mensaje` y cada línea siguiente es un frame `at función (archivo:línea:columna)`, empezando por donde se lanzó el error (`dividir`) y subiendo hacia quien lo llamó (`promedio`). Para saber dónde nace un fallo, lee el frame de arriba; para saber por qué llegó ahí, sigue los de abajo. El formato de `stack` no está estandarizado, así que no conviene depender de él en código de producción.",
  },
  {
    id: "tools-debug-breakpoint-condicional",
    kind: "opcion",
    concepts: ["tools.debugging"],
    difficulty: "base",
    prompt:
      "Un bucle procesa 5000 pedidos y el fallo solo aparece con `pedido.id === 4312`. Estás en la pestaña Sources de Chrome DevTools. ¿Qué es lo más eficaz?",
    options: opts(
      "Poner un `debugger;` en el bucle y pulsar «continuar» 4311 veces",
      "Añadir un `console.log(pedido)` en el bucle y buscar el pedido en 5000 líneas",
      "Clic derecho en el número de línea > «Add conditional breakpoint» con la condición `pedido.id === 4312`: DevTools solo se detiene cuando se cumple",
      "Marcar «Pause on caught exceptions» y esperar a que falle",
    ),
    correct: "c",
    explanation:
      "La documentación de Chrome DevTools describe los breakpoints condicionales: se añaden con clic derecho sobre el número de línea y la opción «Add conditional breakpoint», con una condición que se evalúa en cada paso. Si no quieres pausar sino solo anotar, un *logpoint* («Add logpoint») imprime un mensaje con la sintaxis de `console.log` sin tocar el código. Y `debugger;` equivale a un breakpoint de línea, pero escrito en el código (hay que acordarse de quitarlo).",
  },
  {
    id: "tools-debug-source-maps",
    kind: "opcion",
    concepts: ["tools.debugging"],
    difficulty: "base",
    prompt:
      "Un error en producción llega con este frame: `at a (main.8f3a1c.js:1:20931)`. El código minificado está en una sola línea. ¿Qué te permite ver la línea de tu código TypeScript original?",
    options: opts(
      "Un *source map*: un archivo que relaciona posiciones del código generado con las del original, que el navegador (o el servicio de errores, o Node con `--enable-source-maps`) usa para traducir el frame",
      "Ejecutar `prettier` sobre `main.8f3a1c.js`: reconstruye el código original",
      "Nada: la minificación es irreversible, por eso en producción hay que depurar a ciegas",
      "Activar `debugger` en el código de producción",
    ),
    correct: "a",
    explanation:
      "La documentación de Chrome DevTools explica que los source maps relacionan el código original con el compilado: la pestaña Sources muestra tu código y la pila de llamadas usa los nombres originales (el archivo generado indica su mapa con un comentario `//# sourceMappingURL`). En Node, `--enable-source-maps` hace que los stack traces se informen, en lo posible, con las posiciones del código fuente original. Prettier solo reformatea y no recupera nombres ni tipos.",
  },
  {
    id: "tools-debug-biseccion",
    kind: "opcion",
    concepts: ["tools.debugging"],
    difficulty: "trampa",
    prompt:
      "Hace dos semanas la página funcionaba y hoy no. Entre medias hay unos 1000 commits y no sabes cuál rompió. ¿Qué estrategia de depuración es más eficiente?",
    options: opts(
      "Leer los 1000 commits en orden, de más antiguo a más reciente",
      "Bisección con `git bisect`: marcas un commit bueno y uno malo, Git te deja en el punto medio, pruebas y repites; unos 10 pasos bastan, porque cada prueba descarta la mitad",
      "Revertir los últimos 100 commits de golpe y ver si se arregla",
      "Añadir `console.log` en todo el código y comparar con la versión de hace dos semanas",
    ),
    correct: "b",
    explanation:
      "Es una búsqueda binaria: con 1000 commits, 2^10 = 1024, así que unas diez comprobaciones (marcando cada punto medio como `good` o `bad` con `git bisect good|bad`) aíslan el commit culpable. La misma idea sirve dentro del código: comenta o desactiva la mitad de un flujo y mira de qué lado sigue el fallo. Y antes de bisecar, reduce el caso: un reproductor mínimo (el menor test o componente que todavía falla) hace cada paso más rápido y deja un test que evita que vuelva.",
  },
];
