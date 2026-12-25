import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "tw-clase-dinamica",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Con Tailwind v4 instalado, el componente se usa como `<Aviso color=\"red\" />`. En ningún otro archivo del proyecto aparece el texto `text-red-600`. ¿Qué pasa con el color del texto en producción?",
    code: code("tsx", `
function Aviso({ color }: { color: "red" | "green" }) {
  return <p className={\`text-\${color}-600\`}>Aviso</p>;
}
`),
    options: opts(
      "Funciona: Tailwind ejecuta el JavaScript en el build, calcula `text-red-600` y genera su CSS",
      "Funciona: Tailwind genera la clase en el navegador cuando `color` vale \"red\"",
      "No funciona: Tailwind lee el código como texto y `text-${color}-600` no contiene ninguna clase completa que genere CSS",
      "Funciona, pero genera las clases de todos los colores de la paleta por si acaso",
    ),
    correct: "c",
    explanation:
      "La doc de Tailwind lo explica: los archivos se leen como texto plano, sin intentar entender el código, y no hay forma de interpretar concatenaciones ni interpolaciones. El texto `text-${color}-600` no es una clase conocida, y `text-red-600` no aparece en ningún sitio, así que no se genera su CSS. La solución que recomienda la doc es mapear la prop a clases **completas** (`{ red: \"text-red-600\", green: \"text-green-600\" }`). Comprobado con el escáner de Tailwind 4.3.3 instalado en el proyecto: en un archivo con la plantilla y con el objeto completo, solo el objeto produce `text-red-600` y `text-blue-600` como candidatos.",
  },
  {
    id: "tw-modelo-escaner",
    kind: "predecir",
    concepts: ["ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Este código es un **modelo** propio (no Tailwind real) de cómo se detectan las clases: separa el texto del archivo en palabras y se queda con las que son clases conocidas. ¿Qué imprime?",
    code: code("js", `
const fuente =
  'const c = \`text-\${color}-600\`; const mapa = { red: "text-red-600", blue: "text-blue-600" };';

const palabras = new Set(fuente.match(/[^\\s"'\`{}(),;=<>]+/g));
const conocidas = ["text-red-600", "text-blue-600", "text-green-600"];

console.log(conocidas.filter((c) => palabras.has(c)).join(","));
`),
    options: opts(
      "text-red-600,text-blue-600,text-green-600",
      "text-red-600,text-blue-600",
      "text-red-600",
      "(una línea vacía)",
    ),
    correct: "b",
    explanation:
      "Las palabras del texto incluyen `text-red-600` y `text-blue-600` (están escritas completas dentro del objeto). La plantilla `text-${color}-600` se corta en trozos que no son clases y no puede \"adivinar\" `text-green-600`. Es la regla práctica de Tailwind: lo que no está escrito completo en el texto del código no existe para el generador.",
  },
  {
    id: "tw-theme-solo-usadas",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "base",
    prompt:
      "Defines dos tokens en el tema de Tailwind v4 y el proyecto solo usa `bg-brand` en sus archivos. ¿Qué variables CSS contiene el resultado compilado?",
    code: code("css", `
@import "tailwindcss";

@theme {
  --color-brand: #3b5bdb;
  --color-unused: #000000;
}
`),
    options: opts(
      "Solo `--color-brand`: por defecto se generan únicamente las variables del tema que se usan",
      "Las dos: `@theme` siempre vuelca todas las variables declaradas",
      "Ninguna: `@theme` solo crea clases utilitarias, nunca variables CSS",
      "Las dos, y además todas las variables de la paleta por defecto de Tailwind",
    ),
    correct: "a",
    explanation:
      "La doc de Tailwind dice que por defecto solo se generan las variables CSS que se usan, y que `@theme static` obliga a generarlas todas. Compilado con Tailwind 4.3.3: el resultado contiene `--color-brand` y no `--color-unused`. Por eso un token puede existir como clase (`bg-brand`) y también ser una variable `var(--color-brand)`: Tailwind emite ambas cosas cuando algo lo usa.",
  },
  {
    id: "tw-theme-inline",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Tu design system define el color en `:root` y lo conecta a Tailwind con `@theme inline`. ¿Qué declaración tiene la clase `.bg-surface` generada?",
    code: code("css", `
@import "tailwindcss";

:root { --bg: #ffffff; }

@theme inline {
  --color-surface: var(--bg);
}
`),
    options: opts(
      "`background-color: var(--color-surface)`, como con `@theme` normal",
      "`background-color: #ffffff`, porque Tailwind resuelve el valor en el build",
      "Ninguna: `inline` desactiva la generación de la clase",
      "`background-color: var(--bg)`, sin pasar por `--color-surface`",
    ),
    correct: "d",
    explanation:
      "Con `@theme inline` la utilidad usa el valor tal cual, es decir, `var(--bg)`. Sin `inline`, genera `var(--color-surface)` y esa variable se define en `:root` con valor `var(--bg)`. La doc lo recomienda cuando un token del tema referencia otra variable, para que `var()` se resuelva donde se usa la clase y no donde se declaró el token (por ejemplo, un tema por zonas). Comprobado compilando con Tailwind 4.3.3.",
  },
  {
    id: "tw-hover-media",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Compilas `hover:underline` con Tailwind v4. ¿Cómo queda la regla generada?",
    options: opts(
      "`.hover\\:underline:hover { text-decoration-line: underline }`, sin nada más, como en v3",
      "Dentro de `@media (hover: hover)`, y con el selector `:hover`",
      "Dentro de `@media (pointer: coarse)`, para que funcione en pantallas táctiles",
      "Como `.hover\\:underline { text-decoration-line: underline }` y un script añade la clase al pasar el ratón",
    ),
    correct: "b",
    explanation:
      "Desde la v4, la variante `hover` solo se aplica cuando el dispositivo de entrada principal admite hover; la guía de actualización lo muestra y se comprueba compilando: `@media (hover: hover) { .hover\\:underline:hover { … } }`. En un móvil sin hover, el estilo no se queda \"pegado\" tras tocar. Si necesitas el comportamiento antiguo, la misma guía propone redefinir la variante con `@custom-variant hover (&:hover);`.",
  },
  {
    id: "tw-mobile-first",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "base",
    prompt:
      "Con los breakpoints por defecto de Tailwind v4 (`md` = `48rem`, es decir 768 px con el tamaño de fuente raíz de 16 px), un elemento tiene `class=\"block md:flex\"`. ¿Qué `display` tiene con una ventana de 700 px y con una de 800 px?",
    options: opts(
      "700 px: `flex`; 800 px: `block`",
      "Siempre `block`: `md:` solo vale para impresión",
      "700 px: `block`; 800 px: `flex`",
      "700 px: `flex`; 800 px: `flex`",
    ),
    correct: "c",
    explanation:
      "Las utilidades sin prefijo se aplican siempre y `md:` se compila a `@media (width >= 48rem)` (comprobado compilando): es mobile-first, el prefijo significa \"desde este ancho en adelante\". Por debajo de 768 px solo actúa `block`; desde 768 px, `md:flex` añade su regla después y gana. Para limitar por arriba existen variantes como `max-md:`.",
  },
  {
    id: "tw-namespace-initial",
    kind: "opcion",
    concepts: ["ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Tu marca tiene su propia paleta cerrada. ¿Qué clases de color existen tras compilar esto con Tailwind v4?",
    code: code("css", `
@import "tailwindcss";

@theme {
  --color-*: initial;
  --color-midnight: #121063;
}
`),
    options: opts(
      "`bg-midnight` y `text-midnight`; `bg-red-500` ya no se genera",
      "Todas las de la paleta por defecto, más `midnight`: `initial` no borra nada",
      "Ninguna: `initial` desactiva todos los colores, también `midnight`",
      "`bg-midnight`, pero `text-midnight` no, porque `--color-*` solo afecta al fondo",
    ),
    correct: "a",
    explanation:
      "`--color-*: initial` restablece todo el espacio de nombres de colores del tema por defecto; después solo existen los que declares. La doc lo describe así (se eliminan utilidades como `bg-red-500` y quedan las tuyas). Compilado con 4.3.3: `bg-midnight` y `text-midnight` se generan y `bg-red-500` no.",
  },
  {
    id: "cm-nombres-locales",
    kind: "opcion",
    concepts: ["ui.css-modules"],
    difficulty: "base",
    prompt:
      "Dos módulos CSS definen la misma clase `.title`. Se importan los dos en la misma página. ¿Qué vale la comparación?",
    code: code("tsx", `
// card.module.css  →  .title { font-weight: 700; }
// modal.module.css →  .title { color: red; }

import cardStyles from "./card.module.css";
import modalStyles from "./modal.module.css";

console.log(cardStyles.title === modalStyles.title);
`),
    options: opts(
      "`true`: las dos son la clase `title` y sus reglas se mezclan en toda la página",
      "`true`, pero solo en desarrollo; en producción los nombres se minimizan",
      "`undefined`: un módulo CSS solo exporta si el nombre de la clase es único en el proyecto",
      "`false`: cada módulo exporta su propio nombre único, así que no chocan",
    ),
    correct: "d",
    explanation:
      "La doc de Next lo define así: los módulos CSS acotan el ámbito localmente generando nombres de clase únicos, de modo que puedes usar la misma clase en varios archivos sin colisiones. Cada módulo exporta un objeto con la correspondencia nombre local → nombre generado, y las dos cadenas son distintas. Comprobado con el plugin postcss-modules, que genera nombres que incluyen el archivo y un hash (el formato exacto depende de la herramienta).",
  },
  {
    id: "cm-global",
    kind: "opcion",
    concepts: ["ui.css-modules"],
    difficulty: "trampa",
    prompt:
      "En `card.module.css` escribes la segunda regla para que el tema oscuro, que añade la clase `dark` al `<html>`, cambie las tarjetas. ¿Qué elementos selecciona?",
    code: code("css", `
.card { padding: 8px; }

:global(.dark) .card { background: #000; }
`),
    options: opts(
      "Cualquier elemento con la clase literal `card` dentro de un elemento con la clase `dark`",
      "Los elementos que usan `styles.card`, dentro de un elemento con la clase literal `dark`",
      "Nada: `:global` solo puede usarse en un archivo que no sea módulo",
      "Los elementos con `styles.card` y `styles.dark`: ambas clases son locales",
    ),
    correct: "b",
    explanation:
      "Por defecto todo nombre de clase es local; `:global(...)` sale de ese ámbito y deja `.dark` tal cual, para que coincida con una clase del DOM que no viene del módulo. `.card` sigue siendo local, así que el selector coincide con elementos cuya clase es `styles.card`, no con la cadena literal `card`. Comprobado con postcss-modules: la salida es `.dark .card-module__card___… { … }`.",
  },
  {
    id: "cm-css-in-js",
    kind: "opcion",
    concepts: ["ui.css-modules"],
    difficulty: "base",
    prompt:
      "Quieres usar una librería de CSS-in-JS como styled-components en el App Router de Next 16. Según la documentación de Next incluida en el proyecto, ¿qué es cierto?",
    options: opts(
      "Funciona igual en Server Components que en Client Components, sin configuración",
      "Solo funciona con Tailwind; las librerías de CSS-in-JS no se admiten en el App Router",
      "Las librerías compatibles se admiten en Client Components y necesitas un registro de estilos que recoja las reglas durante el render y las inyecte con `useServerInsertedHTML`",
      "Hay que desactivar React 19, porque las librerías de CSS-in-JS dependen de React 17",
    ),
    correct: "c",
    explanation:
      "La guía de CSS-in-JS de Next (node_modules/next/dist/docs) lista librerías admitidas en Client Components en el directorio `app` y describe una configuración en tres pasos: un registro de estilos que recoja las reglas de un render, el hook `useServerInsertedHTML` para inyectarlas antes del contenido que las use y un Client Component que envuelva la app. También avisa de que usar CSS-in-JS con Server Components y streaming exige que los autores de la librería soporten la versión actual de React. Por eso, para componentes de servidor, Tailwind y los CSS Modules (CSS estático) son la opción sencilla.",
  },
  {
    id: "cm-regex-ingenuo",
    kind: "predecir",
    concepts: ["ui.css-modules"],
    difficulty: "trampa",
    prompt:
      "Un compañero escribe su propio \"mini CSS Modules\" con una expresión regular que prefija las clases. Compara su primera versión con una que solo toca los selectores (lo que va antes de `{`). ¿Qué imprime?",
    code: code("js", `
const css = ".hero{background:url(logo.png);margin:1.5rem}";

console.log(css.replace(/\\.([a-z][\\w-]*)/g, ".x_$1"));

console.log(
  css.replace(/[^{}]+\\{/g, (selector) => selector.replace(/\\.([a-z][\\w-]*)/g, ".x_$1")),
);
`),
    options: opts(
      ".x_hero{background:url(logo.x_png);margin:1.5rem}\n.x_hero{background:url(logo.png);margin:1.5rem}",
      ".x_hero{background:url(logo.png);margin:1.x_5rem}\n.x_hero{background:url(logo.png);margin:1.5rem}",
      ".x_hero{background:url(logo.png);margin:1.5rem}\n.x_hero{background:url(logo.png);margin:1.5rem}",
      ".x_hero{background:url(logo.x_png);margin:1.x_5rem}\n.x_hero{background:url(logo.x_png);margin:1.5rem}",
    ),
    correct: "a",
    explanation:
      "La primera versión reescribe todo lo que parece `.nombre`, incluida la extensión de `logo.png` dentro de la declaración: rompe la URL. (`1.5rem` se salva porque el nombre tiene que empezar por una letra.) La segunda solo toca el texto que va antes de `{`, que es donde están los selectores. Los CSS Modules reales analizan el CSS con un parser; por eso el ejercicio de esta lección, aunque simplificado, separa selector y cuerpo.",
  },
];
