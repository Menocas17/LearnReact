import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ui-transicion-propiedades-listadas",
    kind: "opcion",
    concepts: ["ui.animaciones"],
    difficulty: "base",
    prompt: "Con este CSS, ¿qué ocurre al pasar el ratón por encima del botón?",
    code: code("css", `
.boton {
  background-color: blue;
  color: white;
  transition: color 200ms;
}
.boton:hover {
  background-color: red;
  color: yellow;
}
`),
    options: opts(
      "Las dos propiedades cambian de forma gradual durante 200 ms, porque `transition` se aplica al elemento entero",
      "El color del texto cambia gradualmente durante 200 ms y el color de fondo cambia al instante: solo se animan las propiedades que aparecen en `transition-property`",
      "Ninguna se anima: una transición solo funciona si todas las propiedades que cambian están declaradas",
      "El fondo se anima durante 200 ms y el texto cambia al instante, porque la última propiedad declarada manda",
    ),
    correct: "b",
    explanation:
      "MDN lo dice sin rodeos: \"Only properties listed here are animated during transitions; changes to all other properties occur instantaneously as usual\". `transition: color 200ms` fija `transition-property: color`, así que el fondo salta de golpe. Por eso `transition: all` es tentador (anima cualquier propiedad que cambie) pero también anima las que no querías.",
  },
  {
    id: "ui-transicion-primer-estilo",
    kind: "opcion",
    concepts: ["ui.animaciones", "react.render-commit"],
    difficulty: "trampa",
    prompt:
      "En un componente React, el panel aparece con `{abierto && <div className=\"panel\" />}` y el CSS es `.panel { opacity: 1; transition: opacity 300ms; }`. Al poner `abierto` a `true`, ¿se ve un fundido de entrada?",
    options: opts(
      "Sí: `transition: opacity 300ms` anima cualquier aparición del elemento",
      "Sí, pero solo si React espera 300 ms antes de hacer el commit",
      "Depende del navegador: unos animan la primera aplicación de estilos y otros no",
      "No: el elemento se crea ya con `opacity: 1` y las transiciones no se disparan en la primera actualización de estilos de un elemento; hace falta `@starting-style` o mantenerlo montado y cambiar un atributo o clase",
    ),
    correct: "d",
    explanation:
      "MDN: \"By default, CSS transitions are not triggered on elements' first style updates when they first appear in the DOM\". Para ese caso existe `@starting-style`, que define los valores desde los que parte la transición (y se coloca después de la regla original, porque tienen la misma especificidad). Las animaciones CSS (`@keyframes`) no lo necesitan. React no tiene nada que ver con la espera: en el commit crea el nodo con sus clases finales.",
  },
  {
    id: "ui-transicion-modelo-lineal",
    kind: "predecir",
    concepts: ["ui.animaciones"],
    difficulty: "base",
    prompt:
      "Este modelo calcula el valor de una propiedad durante una transición lineal de 1000 ms con un retraso de 500 ms. ¿Qué imprime?",
    code: code("js", `
function valor(t, desde, hasta, duracion, retraso) {
  if (t <= retraso) return desde;
  if (t >= retraso + duracion) return hasta;
  return desde + ((hasta - desde) * (t - retraso)) / duracion;
}

const instantes = [0, 500, 1000, 1250, 1500, 2000];
console.log(instantes.map((t) => valor(t, 0, 1, 1000, 500)).join(","));
`),
    options: opts(
      "0,0,0.5,0.75,1,1",
      "0,0.5,1,1,1,1",
      "0,0,0.5,1,1,1",
      "0,0.25,0.5,0.75,1,1",
    ),
    correct: "a",
    explanation:
      "`transition-delay` es el tiempo entre el cambio de la propiedad y el inicio de la transición (MDN): durante los primeros 500 ms el valor sigue en `desde`. Después, la transición dura `duracion` ms: en t=1000 va por la mitad (0,5), en t=1250 por tres cuartos y en t=1500 termina. Es un modelo lineal; CSS permite otras curvas con `transition-timing-function`.",
  },
  {
    id: "ui-motion-safe-tailwind",
    kind: "opcion",
    concepts: ["ui.animaciones"],
    difficulty: "base",
    prompt:
      "Compilas Tailwind 4.3.3 y usas la clase `motion-safe:transition-transform`. ¿Qué CSS genera?",
    options: opts(
      "La regla de `transition-property: transform…` dentro de `@media (prefers-reduced-motion: reduce)`",
      "La regla sin condición, más un script que la desactiva si el sistema pide menos movimiento",
      "La regla de `transition-property: transform, translate, scale, rotate` dentro de `@media (prefers-reduced-motion: no-preference)`",
      "Una regla que pone `transition-property: none`",
    ),
    correct: "c",
    explanation:
      "Comprobado compilando: `motion-safe:` envuelve la utilidad en `@media (prefers-reduced-motion: no-preference)` (solo anima si el usuario no ha pedido reducir el movimiento) y `motion-reduce:` en `@media (prefers-reduced-motion: reduce)`; por ejemplo, `motion-reduce:transition-none` emite `transition-property: none` dentro de esa consulta. Son variantes que se resuelven en CSS, sin JavaScript.",
  },
  {
    id: "ui-motion-reduced-motion-user",
    kind: "opcion",
    concepts: ["ui.animaciones"],
    difficulty: "trampa",
    prompt:
      "Según la documentación de Motion, un usuario tiene activado \"Reducir movimiento\" en su sistema. ¿Qué pasa con este componente?",
    code: code("tsx", `
import { motion, MotionConfig } from "motion/react";

<MotionConfig reducedMotion="user">
  <motion.div animate={{ x: 100, opacity: 1, backgroundColor: "#ff0000" }} />
</MotionConfig>
`),
    options: opts(
      "Nada: `reducedMotion` solo afecta a las animaciones de entrada con `initial`",
      "Motion desactiva las animaciones de transformación y de layout (`x`), pero conserva las de valores como `opacity` y `backgroundColor`",
      "Motion desactiva todas las animaciones, incluida la de opacidad y color de fondo",
      "Lanza un error: `reducedMotion=\"user\"` no es un valor válido",
    ),
    correct: "b",
    explanation:
      "La guía de accesibilidad de Motion: con `reducedMotion=\"user\"` (sigue la preferencia del sistema), \"all motion components will automatically disable transform and layout animations\" \"while preserving the animation of other values like opacity and backgroundColor\". Es la lectura sensata de la preferencia: reducir el movimiento, no eliminar todo cambio visual. Además admite `\"always\"` y `\"never\"`, y el hook `useReducedMotion` devuelve un booleano para decidir tú.",
  },
  {
    id: "ui-desmontar-sin-salida",
    kind: "opcion",
    concepts: ["ui.animaciones", "react.render-commit"],
    difficulty: "trampa",
    prompt:
      "Con `{abierto && <Panel className=\"transition-opacity duration-300\" />}`, `abierto` pasa a `false`. Ejecutado con React 19 y un DOM de pruebas, ¿qué hay en el DOM justo después del render?",
    options: opts(
      "El panel sigue ahí 300 ms, desvaneciéndose, y luego React lo quita",
      "El panel sigue ahí hasta que se dispara `transitionend`",
      "Depende de la clase CSS: con `transition-opacity` React espera a que acabe",
      "Nada: React quita el nodo en el commit, así que no queda ningún elemento al que aplicar una transición de salida",
    ),
    correct: "d",
    explanation:
      "Comprobado ejecutando React 19: tras `setAbierto(false)` el panel desaparece del DOM en el mismo commit. React no conoce tus transiciones CSS ni espera a `transitionend`. Por eso las animaciones de salida requieren mantener el elemento montado un tiempo: con un atributo como `data-state=\"closed\"` que dispara la transición y lo quitas después, o con una utilidad como `AnimatePresence` de Motion, que existe precisamente para eso: mantiene el elemento montado el tiempo necesario para reproducir su animación `exit`. En la prueba, con `data-state` el elemento permanecía con `closed`.",
  },
  {
    id: "ui-media-reduce-sin-valor",
    kind: "opcion",
    concepts: ["ui.animaciones"],
    difficulty: "trampa",
    prompt:
      "Un usuario no ha tocado ninguna opción de accesibilidad de movimiento. ¿Se aplica esta regla?",
    code: code("css", `
@media (prefers-reduced-motion) {
  .spinner { animation: none; }
}
`),
    options: opts(
      "Sí, siempre: sin valor la consulta solo comprueba que el navegador soporta la característica",
      "Solo si el usuario ha elegido `no-preference` de forma explícita",
      "No: sin valor, la consulta equivale a `prefers-reduced-motion: reduce`, que solo se cumple si el usuario ha activado la reducción de movimiento",
      "No: la sintaxis es inválida y el navegador descarta el bloque",
    ),
    correct: "c",
    explanation:
      "MDN: `@media (prefers-reduced-motion)` es equivalente a `@media (prefers-reduced-motion: reduce)`, y `no-preference` en contexto booleano \"evaluates as false\". Con el valor por defecto (sin preferencia), la regla no se aplica. Es el patrón correcto: escribes la animación normal y el bloque `reduce` la suaviza para quien lo ha pedido.",
  },
  {
    id: "ui-tema-guardado-system",
    kind: "predecir",
    concepts: ["ui.dark-mode"],
    difficulty: "trampa",
    prompt:
      "Este es el criterio del fragmento de la documentación de Tailwind para decidir si aplicar el tema oscuro, con un objeto en lugar de `localStorage`. ¿Qué imprime?",
    code: code("js", `
function esOscuro(storage, sistemaOscuro) {
  return storage.theme === "dark" || (!("theme" in storage) && sistemaOscuro);
}

console.log(esOscuro({}, true));
console.log(esOscuro({ theme: "light" }, true));
console.log(esOscuro({ theme: "system" }, true));
console.log(esOscuro({ theme: "dark" }, false));
`),
    options: opts(
      "true\nfalse\nfalse\ntrue",
      "true\nfalse\ntrue\ntrue",
      "false\nfalse\nfalse\ntrue",
      "true\ntrue\ntrue\nfalse",
    ),
    correct: "a",
    explanation:
      "Sin clave guardada manda el sistema (`true`); `\"light\"` fuerza claro; `\"dark\"` fuerza oscuro. La trampa es `{ theme: \"system\" }`: la clave existe, así que el sistema no se consulta y el resultado es `false`. Por eso el patrón de Tailwind para la opción \"sistema\" no guarda la cadena `\"system\"`, sino que **elimina** la clave (`localStorage.removeItem(\"theme\")`).",
  },
  {
    id: "ui-dark-variante-por-defecto",
    kind: "opcion",
    concepts: ["ui.dark-mode", "ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Tu CSS es solo `@import \"tailwindcss\";` y un botón hace `document.documentElement.classList.toggle(\"dark\")`. El sistema está en modo claro y el HTML usa `bg-white dark:bg-black`. ¿Qué ocurre al pulsar el botón?",
    options: opts(
      "La página pasa a negro: `dark:` busca la clase `dark` en un ancestro",
      "La página pasa a negro solo tras recargar, porque Tailwind lee la clase `dark` al compilar",
      "Se produce un error de compilación porque falta configurar el modo oscuro",
      "Nada cambia: por defecto `dark:` se compila a `@media (prefers-color-scheme: dark)`; para que dependa de la clase hay que redefinir la variante con `@custom-variant dark (&:where(.dark, .dark *));`",
    ),
    correct: "d",
    explanation:
      "Comprobado compilando Tailwind 4.3.3: sin configuración, `dark:bg-black` se emite dentro de `@media (prefers-color-scheme: dark)`. Con `@custom-variant dark (&:where(.dark, .dark *));` se emite `.dark\\:bg-black:where(.dark, .dark *)`. Como `:where()` no suma especificidad y las variantes se emiten después de las utilidades base, con la clase `dark` puesta gana `dark:bg-black` a `bg-white`. En Tailwind v4 el cambio se hace en el propio CSS, con `@custom-variant`.",
  },
  {
    id: "ui-color-scheme-alcance",
    kind: "opcion",
    concepts: ["ui.dark-mode"],
    difficulty: "base",
    prompt:
      "Pones `:root { color-scheme: light dark; }` y no cambias nada más. Un usuario con el sistema en oscuro entra. Tu `.tarjeta { background: white; }` y un `<input>` sin estilos, ¿cómo se ven?",
    options: opts(
      "Los dos se ven oscuros: `color-scheme` recolorea toda la página",
      "El `<input>`, la barra de desplazamiento y el lienzo por defecto usan colores oscuros del navegador; `.tarjeta` sigue blanca porque tus propios colores no cambian",
      "La tarjeta se oscurece (porque es un color por defecto) y el `<input>` sigue claro",
      "No cambia nada visible: `color-scheme` solo afecta a las impresiones",
    ),
    correct: "b",
    explanation:
      "MDN: el agente de usuario ajusta con `color-scheme` el lienzo, los colores por defecto de los controles de formulario, las barras de desplazamiento y otros elementos del navegador. Para tus propios elementos, MDN indica usar `prefers-color-scheme` o la función `light-dark()`: `color-scheme` por sí solo no los repinta.",
  },
  {
    id: "ui-destello-tema-inicial",
    kind: "opcion",
    concepts: ["ui.dark-mode", "react.render-commit"],
    difficulty: "trampa",
    prompt:
      "La preferencia del tema está en `localStorage` y un Client Component la aplica con `useEffect(() => document.documentElement.classList.toggle(\"dark\", …), [])`. Los usuarios con tema oscuro ven un destello claro al recargar. Según la documentación de Next.js, ¿cuál es la solución?",
    options: opts(
      "Cambiar `useEffect` por `useState`, que corre antes del primer render",
      "Leer `localStorage` en un Server Component, que también corre en el servidor",
      "Un script en línea en el `<head>` que se ejecuta de forma síncrona mientras el navegador analiza el HTML, antes del primer pintado, y `suppressHydrationWarning` en el `<html>` porque el script cambia un atributo que React no conoce",
      "Esperar a la hidratación y ocultar el `<body>` con `visibility: hidden` hasta entonces",
    ),
    correct: "c",
    explanation:
      "La guía de Next.js \"How to prevent flash before hydration\": `useEffect` corre después de la hidratación y del pintado, así que se ve primero el valor del servidor; el servidor no tiene `localStorage`; y un Client Component que re-renderiza con valores del cliente causa un error de hidratación. Con un script en línea que \"runs synchronously as the browser parses the HTML\" actualizas el DOM antes del primer pintado. Incluso `useLayoutEffect` corre después de hidratar, y en conexiones lentas el navegador puede pintar el HTML antes de que cargue React.",
  },
];
