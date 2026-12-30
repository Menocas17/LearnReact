import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "css-cascada-id-vs-clases",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt:
      "El párrafo `<p class=\"intro lead big\">` está dentro de `<section id=\"hero\">`. ¿De qué color se ve?",
    code: code("css", `
.intro.lead.big { color: crimson; }
#hero p { color: navy; }
`),
    options: opts(
      "navy: un id pesa más que cualquier número de clases, porque las columnas no se acarrean",
      "crimson: tres clases suman más que un id",
      "navy, pero solo porque esa regla está escrita después",
      "crimson, porque el selector de clases es más específico que uno de elemento",
    ),
    correct: "a",
    explanation:
      "La especificidad se compara columna a columna, de izquierda a derecha: `#hero p` es 1-0-1 y `.intro.lead.big` es 0-3-0. Gana la que tiene más en la columna de ids (1 frente a 0) sin mirar el resto; las clases nunca se \"acarrean\" a la columna de los ids. El orden de escritura solo desempata cuando la especificidad es igual, y aquí no lo es.",
  },
  {
    id: "css-cascada-where-empate",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt: "Un enlace dentro de `<div class=\"card\">`. ¿De qué color se ve?",
    code: code("css", `
:where(.card) a { color: red; }
a { color: blue; }
`),
    options: opts(
      "Rojo: `.card` es una clase y suma a la especificidad",
      "Azul: `:where()` aporta 0, las dos reglas empatan en 0-0-1 y gana la última",
      "Rojo: el selector con más piezas siempre gana",
      "Azul: `:where()` invalida el selector y la primera regla se ignora",
    ),
    correct: "b",
    explanation:
      "La especificidad de `:where()` y de sus argumentos es siempre 0-0-0, así que `:where(.card) a` vale 0-0-1, igual que `a`. Con la especificidad empatada decide el orden de aparición: gana la última (azul). La regla no se ignora ni es inválida: simplemente se queda fácil de sobrescribir, que es justo para lo que se usa.",
  },
  {
    id: "css-cascada-is-especificidad",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt:
      "¿Qué especificidad tiene `:is(.a, #b) p` cuando el `<p>` está dentro de `<div class=\"a\">` (un div sin id)?",
    options: opts(
      "0-1-1: solo cuenta la rama que realmente coincide",
      "0-2-1: se suman todas las ramas de la lista",
      "1-0-1: `:is()` toma la de su argumento más específico, coincida o no",
      "0-0-1: `:is()` no aporta especificidad, igual que `:where()`",
    ),
    correct: "c",
    explanation:
      "`:is()`, `:not()` y `:has()` no suman nada por sí mismos: su peso es el del selector más específico de su lista de argumentos, aunque ese argumento no sea el que coincide. Aquí `#b` pesa 1-0-0, y sumado al `p` da 1-0-1. Quien quiere especificidad cero usa `:where()`.",
  },
  {
    id: "css-cascada-capas-orden",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt: "Una tarjeta `<div class=\"card mt-0\">` dentro de `<div id=\"app\">`. ¿Qué `margin-top` tiene?",
    code: code("css", `
@layer base, components, utilities;

@layer components {
  #app .card { margin-top: 24px; }
}
@layer utilities {
  .mt-0 { margin-top: 0; }
}
`),
    options: opts(
      "24px: el selector con id es más específico",
      "24px: `components` aparece antes en el archivo, así que gana",
      "0: la capa `utilities` se declaró después en la lista de orden y las capas deciden antes que la especificidad",
      "0, pero solo porque `.mt-0` aparece después en el archivo",
    ),
    correct: "c",
    explanation:
      "El orden de las capas lo fija la primera declaración (aquí, la línea `@layer base, components, utilities;`). Para declaraciones normales, la capa declarada más tarde gana a las anteriores, y esa comparación ocurre antes que la especificidad. Por eso un `.mt-0` de una capa posterior vence a un `#app .card` de una capa anterior, y el orden de los bloques en el archivo ya no importa.",
  },
  {
    id: "css-cascada-sin-capa-gana",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt: "Un botón `<button class=\"btn\">` dentro de `<form id=\"checkout\">`. ¿Qué fondo tiene?",
    code: code("css", `
@layer components {
  #checkout .btn { background: blue; }
}

.btn { background: gray; }
`),
    options: opts(
      "Azul: `#checkout .btn` es mucho más específico",
      "Gris: lo que está fuera de toda capa gana a cualquier capa en declaraciones normales, sea cual sea la especificidad",
      "Azul: las capas siempre ganan a lo que no está en capa",
      "Gris, pero solo porque se escribió después",
    ),
    correct: "b",
    explanation:
      "Entre declaraciones normales de autor, los estilos sin capa vencen a todos los que están en capas, sin mirar la especificidad. Por eso conviene meter las bibliotecas y los resets en capas: tus estilos \"sueltos\" les ganan sin guerras de selectores. (Con `!important` el orden se invierte.)",
  },
  {
    id: "css-cascada-important-capas",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "trampa",
    prompt: "Con estas reglas, ¿de qué color es un párrafo?",
    code: code("css", `
@layer a, b;

@layer a { p { color: red !important; } }
@layer b { p { color: blue !important; } }

p { color: green !important; }
`),
    options: opts(
      "Verde: lo que no está en una capa siempre gana",
      "Azul: la última capa gana, como en las declaraciones normales",
      "Verde: con `!important` gana la regla que se escribe al final del archivo",
      "Rojo: con `!important` el orden de las capas se invierte (gana la primera) y las capas vencen a lo que no tiene capa",
    ),
    correct: "d",
    explanation:
      "En las declaraciones `!important` el orden se invierte respecto a las normales: las capas ganan a lo que no está en capa y, entre capas, gana la declarada primero (`a`). Resultado: rojo. Es una de las razones por las que `!important` en CSS moderno no es un \"gana siempre\" simple.",
  },
  {
    id: "css-cascada-unset",
    kind: "opcion",
    concepts: ["css.cascada"],
    difficulty: "base",
    prompt: "¿Qué valores tienen `margin` y `color` del `<p>` de este HTML?",
    code: code("html", `
<style>
  div { color: red; margin: 40px; }
  p   { color: unset; margin: unset; }
</style>
<div><p>Hola</p></div>
`),
    options: opts(
      "`margin: 40px` y `color: red`",
      "`margin: 0` y `color: red`",
      "`margin: 0` y `color` negro (valor inicial)",
      "`margin` el predeterminado del navegador para `p` y `color: red`",
    ),
    correct: "b",
    explanation:
      "`unset` actúa como `inherit` si la propiedad se hereda de forma natural y como `initial` si no. `color` se hereda, así que el `<p>` toma el rojo del `<div>`. `margin` no se hereda, así que vuelve a su valor inicial, 0 (no el margen que el navegador pone a los `<p>`: eso sería `revert`).",
  },
  {
    id: "css-box-model-ancho-total",
    kind: "opcion",
    concepts: ["css.box-model"],
    difficulty: "base",
    prompt:
      "Con `box-sizing: content-box` (el valor por defecto), ¿cuánto mide de ancho la caja hasta el borde exterior de su `border`, sin contar el margen?",
    code: code("css", `
.box {
  width: 300px;
  padding: 20px;
  border: 5px solid;
  margin: 10px;
}
`),
    options: opts(
      "300px",
      "320px",
      "350px",
      "370px",
    ),
    correct: "c",
    explanation:
      "Con `content-box`, `width` es solo el ancho del contenido: 300 + 2 x 20 de padding + 2 x 5 de borde = 350px hasta el borde exterior. Con el margen, la caja ocupa 370px en la línea, pero el margen queda fuera de la caja visible. Con `border-box` esos mismos 300px incluirían padding y borde.",
  },
  {
    id: "css-box-model-margenes-colapsan",
    kind: "opcion",
    concepts: ["css.box-model"],
    difficulty: "trampa",
    prompt:
      "Dos `<div>` hermanos: el primero con `margin-bottom: 32px` y el segundo con `margin-top: 16px`. ¿Qué separación hay entre ellos en flujo normal y qué separación si el padre es `display: flex; flex-direction: column`?",
    options: opts(
      "48px en los dos casos",
      "32px en flujo normal y 48px dentro del flex",
      "16px en flujo normal y 48px dentro del flex",
      "32px en los dos casos",
    ),
    correct: "b",
    explanation:
      "Los márgenes verticales de hermanos de bloque colapsan: con dos márgenes positivos la separación es el mayor (32px). Los márgenes no colapsan en un contenedor flex ni grid, así que ahí se suman: 32 + 16 = 48px.",
  },
  {
    id: "css-box-model-inline-width",
    kind: "opcion",
    concepts: ["css.box-model"],
    difficulty: "trampa",
    prompt:
      "Una etiqueta `<span class=\"tag\">` con `width: 120px; height: 32px` se ve exactamente igual que sin esas propiedades. ¿Por qué, y cuál es el arreglo mínimo?",
    options: opts(
      "Los `span` no aceptan CSS de tamaño; hay que cambiarlo por un `div`",
      "Falta `position: relative` para que el tamaño se aplique",
      "`width` y `height` no se aplican a elementos en línea no reemplazados; se arregla con `display: inline-block`",
      "Falta `box-sizing: border-box` para que el tamaño se aplique",
    ),
    correct: "c",
    explanation:
      "Según la especificación, `width` y `height` se aplican a todos los elementos salvo los elementos en línea no reemplazados (un `span`, un `a`, un `em`...). `display: inline-block` genera una caja de bloque que fluye en la línea como un elemento en línea, así que acepta tamaño sin romper la línea. Cambiar a `div` también funcionaría, pero cambia el flujo y la semántica.",
  },
  {
    id: "css-box-model-em-compuesto",
    kind: "opcion",
    concepts: ["css.box-model"],
    difficulty: "trampa",
    prompt:
      "Con `html { font-size: 16px }` y esta regla, ¿qué tamaño de fuente tiene el `<div class=\"a\">` más interno de `<div class=\"a\"><div class=\"a\">…</div></div>`?",
    code: code("css", `
.a { font-size: 1.5em; }
`),
    options: opts(
      "24px: `1.5em` siempre es 1.5 veces la raíz",
      "36px: en `font-size`, `em` es relativo al tamaño heredado del padre y se compone en cada nivel",
      "48px: cada nivel suma 24px",
      "16px: `em` se ignora dentro de `font-size`",
    ),
    correct: "b",
    explanation:
      "En la propiedad `font-size`, `em` se mide contra el tamaño de fuente heredado (el del padre). Así, el primer `.a` es 16 x 1,5 = 24px y el segundo, 24 x 1,5 = 36px: se compone. Quien quiere una escala predecible, sin efecto bola de nieve, usa `rem`, que siempre mira al `font-size` del elemento raíz.",
  },
];
