import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "resp-sin-viewport",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "base",
    prompt:
      "Una página con @media (max-width: 600px) { … } se ve bien al redimensionar la ventana del escritorio, pero en un móvil de 390 px de ancho se muestra como una versión diminuta de la web de escritorio y esas reglas nunca se aplican. El <head> no tiene <meta name=\"viewport\">. ¿Cuál es la causa más probable?",
    options: opts(
      "Los móviles ignoran las media queries de tipo max-width",
      "Sin la etiqueta, el navegador móvil maqueta la página en un viewport virtual más ancho que la pantalla (por ejemplo, de 980 px) y luego la reduce, así que la media query evalúa un ancho que no es 390 px",
      "El móvil aplica la media query, pero con el ancho físico en píxeles del panel en lugar de píxeles CSS",
      "Hace falta user-scalable=no para que el navegador respete el ancho real",
    ),
    correct: "b",
    explanation:
      "Sin width=device-width los navegadores móviles renderizan en un viewport virtual más ancho que la pantalla (MDN da como ejemplo 980 px) y encogen el resultado. Las media queries comparan contra ese ancho virtual, por eso una consulta de 600 px no se cumple. Las media queries max-width funcionan en móvil, y user-scalable=no no soluciona nada y además impide hacer zoom a quien lo necesita.",
  },
  {
    id: "resp-media-orden",
    kind: "opcion",
    concepts: ["css.responsive", "css.cascada"],
    difficulty: "trampa",
    prompt:
      "El CSS de una tarjeta se escribió así, con la media query primero. En una ventana de 1000 px de ancho, ¿qué padding tiene .tarjeta?\n\n@media (min-width: 40rem) { .tarjeta { padding: 2rem; } }\n.tarjeta { padding: 1rem; }",
    options: opts(
      "2rem, porque la regla dentro de una media query es más específica",
      "1rem: la media query se cumple, pero no añade especificidad; empatan y gana la que aparece después",
      "2rem, porque las reglas con media query siempre tienen prioridad sobre las del nivel superior",
      "Es un error de sintaxis: una regla no puede repetir el selector fuera de la media query",
    ),
    correct: "b",
    explanation:
      "Estar dentro de una @media no cambia la especificidad del selector. Las dos reglas tienen la misma, así que el desempate es el orden en el código: gana padding: 1rem, la última. Por eso en mobile-first las reglas base van primero y las media queries después. Repetir un selector es perfectamente válido.",
  },
  {
    id: "resp-min-width-mobile-first",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "base",
    prompt:
      "¿Cuál es la razón de peso para escribir el diseño «mobile-first», es decir, estilos base para pantallas pequeñas y media queries min-width que van añadiendo?",
    options: opts(
      "Las media queries min-width se evalúan más rápido que las max-width",
      "El estándar solo permite min-width en dispositivos táctiles",
      "Los estilos base son el caso más simple y cada consulta solo añade o ajusta; con max-width tendrías que deshacer en las pantallas pequeñas lo que escribiste para las grandes",
      "Con min-width el navegador descarga únicamente el CSS del tamaño de pantalla actual",
    ),
    correct: "c",
    explanation:
      "Mobile-first es una cuestión de cómo se organiza el CSS: la base es el diseño de una columna y cada breakpoint añade complejidad por encima. No hay diferencia de velocidad de evaluación, el estándar no limita min-width a dispositivos táctiles, y el navegador descarga la hoja de estilos entera con independencia de las media queries internas.",
  },
  {
    id: "resp-container-descendientes",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "trampa",
    prompt:
      "Declaras .panel { container-type: inline-size; } y escribes @container (width > 700px) { … }. Según la especificación (CSS Conditional Rules), ¿a qué elementos pueden aplicarse las reglas que van dentro de esa @container?",
    options: opts(
      "A cualquier elemento del documento, igual que una media query",
      "A los hermanos del contenedor, que comparten el mismo padre",
      "Solo al propio contenedor, porque es el que se mide",
      "A los descendientes del contenedor consultado (.panel es lo que se mide, lo que se estiliza está dentro)",
    ),
    correct: "d",
    explanation:
      "La especificación dice que las reglas de estilo aplicables a los descendientes del contenedor de consultas pueden condicionarse consultándolo con @container. Por eso el contenedor y el componente que cambia de aspecto son elementos distintos: .panel mide, .panel .tarjeta se adapta.",
  },
  {
    id: "resp-clamp-predecir",
    kind: "predecir",
    concepts: ["css.responsive"],
    difficulty: "trampa",
    prompt:
      "Modelamos clamp(mín, valor, máx) con su definición max(mín, min(valor, máx)). El valor preferido es el ancho del viewport entre 40. ¿Qué imprime?",
    code: code("js", `
const clamp = (min, val, max) => Math.max(min, Math.min(val, max));
const fluido = (ancho) => clamp(16, ancho / 40, 32);
console.log([320, 800, 1600].map(fluido).join(","));
console.log(clamp(40, 50, 20));
`),
    options: opts("16,20,32\n40", "16,20,32\n20", "8,20,40\n40", "16,20,32\n50"),
    correct: "a",
    explanation:
      "A 320 px el preferido vale 8 y sube al mínimo (16); a 800 px vale 20, dentro del rango; a 1600 px vale 40 y baja al máximo (32). Con el mínimo mayor que el máximo, min(50, 20) da 20 y max(40, 20) da 40: el mínimo gana siempre.",
  },
  {
    id: "resp-clamp-texto",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "trampa",
    prompt:
      "Quieres un font-size fluido que respete el zoom y el tamaño de fuente del usuario. Según la guía de accesibilidad de MDN para clamp() (WCAG 1.4.4, cambio de tamaño del texto), ¿cuál sigue la recomendación?",
    options: opts(
      "font-size: 2.5vw",
      "font-size: clamp(1rem, 2.5vw, 1.25rem)",
      "font-size: clamp(1rem, 2.5vw, 2rem)",
      "font-size: clamp(16px, 2.5vw, 20px)",
    ),
    correct: "c",
    explanation:
      "MDN recomienda que el máximo sea una unidad relativa y valga al menos el doble del mínimo, para que el texto pueda llegar al 200 % al hacer zoom. Solo 1rem-2rem cumple las dos cosas: las otras opciones tienen un máximo menor del doble del mínimo, y 2.5vw a secas no crece cuando el usuario amplía el texto.",
  },
  {
    id: "resp-dvh",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "trampa",
    prompt:
      "Un hero con min-height: 100vh tiene su botón principal al fondo. En el móvil, al cargar, el botón queda tapado por la barra de direcciones del navegador y solo aparece tras hacer scroll. ¿Qué cambio resuelve el problema de forma estable?",
    options: opts(
      "Seguir con vh: en móvil ya equivale al viewport pequeño",
      "Usar 100svh, el viewport pequeño: tiene el tamaño con la interfaz del navegador desplegada y no cambia mientras se hace scroll",
      "Usar 100lvh, el viewport grande, porque es el que más espacio da",
      "Usar 100vw, que no depende de la barra",
    ),
    correct: "b",
    explanation:
      "vh equivale a lvh, el viewport grande (con la interfaz retraída), y por eso puede quedar tapado al cargar. svh usa el viewport pequeño y es estable; dvh se ajusta en cada momento pero sus tamaños cambian mientras el usuario hace scroll, con coste de rendimiento. lvh repite el problema, y vw mide el ancho, no el alto.",
  },
  {
    id: "resp-srcset-sin-sizes",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "trampa",
    prompt:
      "Una miniatura se muestra siempre en un hueco de 300 px dentro de una ventana de 1200 px. Su <img> lleva srcset=\"a-400.jpg 400w, a-800.jpg 800w, a-1600.jpg 1600w\" pero no sizes. En una pantalla con ratio de píxeles 1, ¿qué hace el navegador?",
    options: opts(
      "Mide el elemento ya maquetado y elige a-400.jpg, la mejor para 300 px",
      "Ignora el srcset cuando falta sizes y descarga la imagen de src",
      "Asume que la imagen ocupa 100vw (1200 px), calcula la densidad de cada candidata sobre esa base y elige una mayor de lo necesario",
      "Elige siempre la candidata más pequeña para ahorrar datos",
    ),
    correct: "c",
    explanation:
      "Con descriptores w, el navegador elige la imagen antes de maquetar (carga las imágenes sin esperar al CSS), así que necesita sizes; si falta, la especificación usa 100vw. Con un ancho de 1200 px la candidata de 1600w sale a 1,33x y la de 800w a 0,67x, así que la primera que alcanza la densidad 1 es la de 1600w. Declarar sizes=\"300px\" hace que a-400.jpg sea suficiente.",
  },
  {
    id: "resp-picture-art-direction",
    kind: "opcion",
    concepts: ["css.responsive"],
    difficulty: "base",
    prompt:
      "En el móvil quieres un recorte vertical de la foto (otra composición) y en escritorio la panorámica completa. ¿Qué herramienta de HTML es la adecuada?",
    options: opts(
      "<picture> con <source media=\"…\"> y un <img> final: es la forma de cambiar de imagen según condiciones («art direction»)",
      "Un solo <img> con srcset en descriptores w: el navegador elegirá el recorte vertical en pantallas estrechas",
      "<img> con sizes y media queries: sizes decide qué archivo se descarga",
      "Una imagen con object-fit y JavaScript que cambie el src al leer el ancho",
    ),
    correct: "a",
    explanation:
      "srcset + sizes hace cambio de resolución (la misma imagen en distintos tamaños, y el navegador decide cuál); no te deja dictar qué composición se ve. Para eso está <picture>: el navegador usa el primer <source> cuya media se cumple y el <img> final es obligatorio. Cambiar el src con JavaScript llega tarde: el navegador precarga las imágenes antes de analizar CSS y JS.",
  },
  {
    id: "resp-var-herencia",
    kind: "opcion",
    concepts: ["css.variables"],
    difficulty: "trampa",
    prompt:
      "Con este CSS y un botón .btn dentro de una .tarjeta y otro .btn suelto en el <body>, ¿de qué color es el texto de cada uno (tarjeta, suelto)?\n\n:root { --fg: #111; }\n.tarjeta { --fg: #eee; }\n.btn { color: var(--fg, black); }",
    options: opts(
      "#eee y #111",
      "#111 y #111",
      "#eee y black",
      "black y black, porque el fallback tiene prioridad sobre las variables heredadas",
    ),
    correct: "a",
    explanation:
      "Las custom properties se heredan y su valor es el de la declaración que gana en la cascada para ese elemento. El botón de la tarjeta hereda --fg: #eee de .tarjeta; el suelto hereda #111 de :root. El fallback de var() solo se usa cuando la variable no está definida (o su valor es inválido): aquí siempre lo está.",
  },
  {
    id: "resp-color-scheme",
    kind: "opcion",
    concepts: ["css.variables"],
    difficulty: "trampa",
    prompt:
      "Tu página declara :root { color-scheme: light dark; } pero no tiene ninguna media query prefers-color-scheme ni colores propios. Con el sistema en modo oscuro, ¿qué ocurre?",
    options: opts(
      "Nada: color-scheme por sí solo no cambia ningún color",
      "Toda la página, incluidos tus componentes con colores propios, se pone en modo oscuro",
      "El navegador usa sus colores por defecto en esquema oscuro (fondo del lienzo, texto, controles de formulario, barras de desplazamiento), pero tus propios colores no se tocan",
      "Se activa prefers-color-scheme: light para evitar conflictos",
    ),
    correct: "c",
    explanation:
      "color-scheme solo indica qué esquemas admite el elemento y el navegador ajusta sus propios colores: lienzo, controles de formulario, barras de desplazamiento y los colores de sistema. No estiliza tus elementos: para eso hacen falta tus reglas con prefers-color-scheme. Y tampoco altera la preferencia del usuario que esa media query lee.",
  },
];
