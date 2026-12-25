import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "a11y-tdd-predecir-triangulacion",
    kind: "predecir",
    concepts: ["test.tdd"],
    difficulty: "trampa",
    prompt:
      "Siguiendo TDD, el primer test pidió `calcularEnvio(10) === 4.99` y se escribió el código mínimo para ponerlo en verde. Después se añadieron dos tests más. ¿Qué imprime este mini-runner?",
    code: code("js", `
function calcularEnvio(subtotal) {
  return 4.99; // el código mínimo que dejó el primer test en verde
}

const pruebas = [
  ["ciclo 1: 10 da 4.99", () => calcularEnvio(10) === 4.99],
  ["ciclo 2: 80 da 0", () => calcularEnvio(80) === 0],
  ["ciclo 3: 49.99 da 4.99", () => calcularEnvio(49.99) === 4.99],
];

for (const [nombre, prueba] of pruebas) {
  console.log((prueba() ? "verde" : "ROJO") + " " + nombre);
}
`),
    options: opts(
      "verde ciclo 1: 10 da 4.99\nverde ciclo 2: 80 da 0\nverde ciclo 3: 49.99 da 4.99",
      "ROJO ciclo 1: 10 da 4.99\nROJO ciclo 2: 80 da 0\nverde ciclo 3: 49.99 da 4.99",
      "verde ciclo 1: 10 da 4.99\nROJO ciclo 2: 80 da 0\nROJO ciclo 3: 49.99 da 4.99",
      "verde ciclo 1: 10 da 4.99\nROJO ciclo 2: 80 da 0\nverde ciclo 3: 49.99 da 4.99",
    ),
    correct: "d",
    explanation:
      "Un valor fijo es legítimo cuando solo hay un test: es el código mínimo que lo pone en verde. El segundo test (80 da 0) lo pone en rojo y obliga a escribir la condición; el tercero (49.99 da 4.99) pasa por casualidad con el valor fijo, y por eso no aporta información nueva sobre la regla del umbral. Esto es la triangulación: varios ejemplos distintos para que el código tenga que generalizar. Un test que ya pasa antes de escribir código no demuestra que detecte nada.",
  },
  {
    id: "a11y-predecir-nombre-accesible",
    kind: "predecir",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "Modelo simplificado del cálculo del nombre accesible de un botón: primero `aria-label` (si no está vacío) y, si no, el texto de los hijos no ocultos. Una regla automática solo comprueba que el nombre NO esté vacío. ¿Qué imprime?",
    code: code("js", `
function nombre(el) {
  const aria = (el.ariaLabel ?? "").trim();
  if (aria) return aria;
  return el.hijos.filter((h) => !h.oculto).map((h) => h.texto).join("").trim();
}

const botones = [
  { id: "a", ariaLabel: "", hijos: [{ texto: "✕", oculto: true }] },
  { id: "b", ariaLabel: "Button", hijos: [{ texto: "✕", oculto: true }] },
  { id: "c", ariaLabel: "  ", hijos: [{ texto: "Guardar", oculto: false }] },
];

const sinNombre = botones.filter((b) => nombre(b) === "").map((b) => b.id);
console.log(sinNombre.join(",") || "ninguno");
console.log(botones.map((b) => nombre(b)).join("|"));
`),
    options: opts(
      "a,b\n|Button|Guardar",
      "a\n|Button|Guardar",
      "ninguno\n✕|Button|Guardar",
      "a,c\n|Button|",
    ),
    correct: "b",
    explanation:
      "El botón «a» no tiene `aria-label` y su único hijo está oculto: nombre vacío, y la regla lo marca. El «b» tiene un nombre (aunque inútil, «Button») y la regla no puede quejarse: comprobar que existe un nombre es mecánico, comprobar que es adecuado exige a una persona. En «c», el `aria-label` de solo espacios se ignora y se usa el texto visible, «Guardar». Es la diferencia entre lo que automatiza axe y lo que no.",
  },
  {
    id: "a11y-predecir-huellas-violaciones",
    kind: "predecir",
    concepts: ["test.a11y-visual"],
    difficulty: "base",
    prompt:
      "La guía de accesibilidad de Playwright desaconseja comparar la lista entera de `violations` (incluye fragmentos de HTML que cambian por motivos ajenos) y propone una «huella» por violación: regla más selectores. Con resultados con esta forma, ¿qué imprime?",
    code: code("js", `
const violations = [
  { id: "label", nodes: [{ target: ["#email"] }, { target: ["#nombre"] }] },
  { id: "button-name", nodes: [{ target: [".cerrar"] }] },
];

const huellas = violations.flatMap((v) =>
  v.nodes.map((n) => v.id + " " + n.target.join(" ")),
);
console.log(huellas.sort().join(" | "));
console.log(violations.length === 0 ? "verde" : "rojo");
`),
    options: opts(
      "button-name .cerrar | label #email | label #nombre\nrojo",
      "label #email | label #nombre | button-name .cerrar\nrojo",
      "button-name .cerrar | label #email | label #nombre\nverde",
      "label | button-name\nrojo",
    ),
    correct: "a",
    explanation:
      "Cada nodo de cada violación aporta una huella `regla selector`: tres en total. `sort()` las ordena alfabéticamente (`button-name` va antes que `label`, y `#email` antes que `#nombre`). Como hay violaciones, el resultado es rojo. La huella es estable: no cambia si cambia el HTML interno del elemento, y es lo que se guarda como referencia cuando se aceptan violaciones conocidas.",
  },
  {
    id: "a11y-axe-nombre-malo-pasa",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "Un test audita con axe-core 4.14 (en jsdom) este botón. ¿Qué resultado da y qué conclusión es correcta?",
    code: code("tsx", `
<button aria-label="Button">X</button>
`),
    options: opts(
      "Una violación `button-name` (crítica): `Button` no es un nombre válido",
      "Una violación `label`: falta una etiqueta de formulario",
      "Ninguna violación: axe comprueba que el botón tiene nombre, no que sea adecuado (solo lo deja como «a revisar» en `incomplete`)",
      "Falla con un error porque jsdom no soporta ARIA",
    ),
    correct: "c",
    explanation:
      "Comprobado ejecutando axe-core 4.14.1 sobre jsdom: no hay violaciones y la regla `label-content-name-mismatch` queda en `incomplete` («necesita revisión»). Un nombre existente es suficiente para la regla `button-name`, aunque diga «Button» sobre una «X». Por eso un test con axe no sustituye a la revisión humana: la documentación de accesibilidad de Playwright dice que muchos problemas solo se descubren con pruebas manuales.",
  },
  {
    id: "a11y-axe-contraste-jsdom-navegador",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "El texto `<p style=\"color:#999;background:#fff\">` tiene un contraste bajo. Lo auditas con axe-core 4.14 de dos formas: en un test con jsdom y con `@axe-core/playwright` sobre Chromium. ¿Qué ocurre?",
    options: opts(
      "En jsdom la regla `color-contrast` no puede decidir y queda en `incomplete` (sin violación); en Chromium real sí aparece como violación `serious`",
      "En ambos entornos aparece como violación `serious`",
      "En ninguno: el contraste solo lo detectan los revisores humanos",
      "En jsdom es violación y en Chromium queda como `incomplete`",
    ),
    correct: "a",
    explanation:
      "Comprobado ejecutando axe-core 4.14.1: en jsdom (sin layout ni canvas) `color-contrast` termina como `incomplete`; en Chromium, con `@axe-core/playwright`, el mismo fragmento da la violación `color-contrast` con impacto `serious`, mientras `#333` sobre blanco pasa. Conclusión práctica: los tests de componentes con jsdom sirven para reglas estructurales (nombres, alt, labels, roles); el contraste hay que auditarlo en un navegador real, por ejemplo en E2E.",
  },
  {
    id: "a11y-div-onclick-falso-verde",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "Un componente usa `<div onClick={cerrar}>Cerrar</div>`. Un test con Testing Library y user-event hace `click` sobre el texto y comprueba que `cerrar` se llamó: pasa. Además, axe-core no da violaciones. ¿Qué es cierto?",
    options: opts(
      "El componente es accesible: el clic funciona y axe no ve nada",
      "axe-core falla siempre con los `div` clicables",
      "`getByRole(\"button\")` lo encuentra porque tiene un `onClick`",
      "Para un usuario de teclado o lector de pantalla no es un botón: no tiene rol ni foco, y pulsar Enter no lo activa; solo un test por rol (`getByRole`) o por teclado lo detectaría",
    ),
    correct: "d",
    explanation:
      "Comprobado con React 19.3, Testing Library y user-event: el clic llama al manejador, axe-core 4.14 devuelve cero violaciones, `queryByRole(\"button\")` no encuentra el `div`, el `div` no recibe el foco con Tab y Enter no dispara el manejador; con un `<button>` real, Tab + Enter sí lo activa y `getByRole` lo encuentra. Los tests por rol y por teclado son el complemento natural de axe; la documentación de Storybook también recomienda consultas por rol frente a `data-testid`.",
  },
  {
    id: "a11y-playwright-analyze-estado",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "base",
    prompt:
      "Quieres auditar con `@axe-core/playwright` un diálogo que aparece al pulsar un botón. ¿Cómo lo haces para que la auditoría lo incluya?",
    options: opts(
      "Llamar a `analyze()` al cargar la página: axe espera por sí solo a que aparezca el diálogo",
      "Pulsar el botón, esperar a que el diálogo sea visible y entonces llamar a `analyze()`, que escanea la página en su estado actual",
      "Usar `exclude()` sobre el diálogo para que axe lo trate aparte",
      "No se puede: axe solo audita la carga inicial",
    ),
    correct: "b",
    explanation:
      "La documentación de Playwright dice que `AxeBuilder.analyze()` escanea la página «en su estado actual», así que hay que llegar antes al estado que quieres comprobar. La guía añade que, si no, axe podría no encontrar los elementos que esperas. `exclude()` hace lo contrario: omite el elemento y todos sus descendientes.",
  },
  {
    id: "a11y-storybook-a11y-test-modos",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "Según la documentación de Storybook, una story tiene `parameters: { a11y: { test: \"todo\" } }` y produce violaciones de axe. ¿Qué pasa?",
    options: opts(
      "Fallan los tests tanto en la interfaz como en CI, igual que `\"error\"`",
      "No se ejecuta ninguna comprobación, como con `\"off\"`",
      "Las violaciones se muestran solo como avisos en la interfaz: no hacen fallar los tests en CI (a diferencia de `\"error\"`)",
      "Storybook las corrige automáticamente al guardar",
    ),
    correct: "c",
    explanation:
      "La documentación de las pruebas de accesibilidad de Storybook define tres valores de `parameters.a11y.test`: `\"error\"` (las violaciones hacen fallar la prueba en la interfaz y en CLI/CI), `\"todo\"` (se muestran como avisos en la interfaz, sin errores ni salida en CI) y `\"off\"` (no se ejecutan, reservado para historias que no deben ser accesibles, como demos de antipatrones). `\"todo\"` sirve para marcar deuda conocida sin romper la integración continua, con el riesgo de que se quede ahí.",
  },
  {
    id: "a11y-storybook-play-function",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "base",
    prompt:
      "¿Qué afirmación sobre las pruebas de interacción de Storybook (`play`) coincide con su documentación?",
    options: opts(
      "La función `play` se ejecuta en el navegador después de renderizar la story; se consulta con `canvas` (consultas de Testing Library), se simula con `userEvent` y se afirma con `expect` de `storybook/test`, esperando (`await`) las llamadas",
      "Se ejecuta en Node, sin navegador, igual que un test de Vitest con jsdom",
      "Solo sirve para capturar imágenes y compararlas con una referencia",
      "Hay que usar `afterEach` para reiniciar el estado de la story después de cada test",
    ),
    correct: "a",
    explanation:
      "La documentación indica que `play` corre en el navegador tras renderizar la story, que se consulta con `canvas`, se simula con `userEvent`, se afirma con `expect` importado de `storybook/test` y que `userEvent` y `expect` deben esperarse con `await`. Para limpiar no se usa `afterEach` (la documentación lo reserva para comprobaciones finales tras `play`) sino la función de limpieza que devuelve `beforeEach`. La ejecución en CI se hace con el addon de Vitest, que requiere un framework basado en Vite. Las pruebas de interacción pueden ser costosas de mantener si se aplican a todos los componentes.",
  },
  {
    id: "a11y-visual-primera-ejecucion",
    kind: "opcion",
    concepts: ["test.a11y-visual"],
    difficulty: "trampa",
    prompt:
      "Es la primera vez que ejecutas un test de Playwright con `await expect(locator).toHaveScreenshot(\"boton.png\")` y todavía no hay imagen de referencia. ¿Qué ocurre?",
    options: opts(
      "Pasa en verde y la imagen se descarta",
      "El test falla avisando de que no existe la referencia y escribe la captura actual como referencia; las siguientes ejecuciones comparan contra ella. Las referencias dependen del navegador y de la plataforma",
      "El test se omite hasta que alguien suba una imagen a mano",
      "Playwright compara con la imagen de otro navegador",
    ),
    correct: "b",
    explanation:
      "Comprobado ejecutando Playwright 1.64 con Chromium: la primera ejecución falla con «A snapshot doesn't exist … writing actual», la segunda pasa y la referencia queda en una carpeta `*-snapshots` con la plataforma en el nombre (`-linux`). La documentación añade que, cuando el cambio es intencionado, se actualiza con `--update-snapshots`, y que para capturas consistentes hay que ejecutar los tests en el mismo entorno donde se generaron las referencias (el renderizado y las fuentes varían entre navegadores y plataformas). Ese es el origen de muchos falsos positivos visuales.",
  },
  {
    id: "a11y-tdd-test-nunca-rojo",
    kind: "opcion",
    concepts: ["test.tdd"],
    difficulty: "trampa",
    prompt:
      "Escribes el test «el botón de cerrar tiene nombre accesible» (con axe) para un bug que reportó un usuario, lo ejecutas antes de tocar el código y ya pasa. ¿Qué haces?",
    options: opts(
      "Lo das por bueno: si pasa, el bug está resuelto",
      "Lo subes igualmente: en TDD los tests pasan desde el principio",
      "Borras el código del componente y lo reescribes",
      "Desconfías del test: no ha demostrado que detecte el problema. Compruebas que el caso es el del bug (por ejemplo quitando el `aria-label`) y que falla por la razón correcta (`button-name`) antes de arreglarlo",
    ),
    correct: "d",
    explanation:
      "El rojo es la prueba de que el test es capaz de fallar. En la ejecución real de esta lección, el primer test falló con `expected [ 'button-name' ] to deeply equal []` y, tras añadir `aria-label`, pasó. Si el test pasa de entrada, o el bug no es ese, o la auditoría no cubre el caso (por ejemplo, porque el elemento no está en el DOM auditado). Hay que ver el rojo por la razón correcta antes de escribir el código mínimo que lo pone en verde, y refactorizar solo con los tests en verde.",
  },
];
