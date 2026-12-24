import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "semantica-saltos-de-nivel",
    kind: "predecir",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Una auditoría recorre los niveles de los encabezados de una página en orden de aparición y anota cada vez que se baja más de un nivel de golpe. ¿Qué imprime?",
    code: code("js", `
const niveles = [1, 2, 4, 3, 3, 6];
const saltos = [];
let anterior = 0;
niveles.forEach((nivel, i) => {
  if (nivel > anterior + 1) saltos.push(i + ":" + anterior + ">" + nivel);
  anterior = nivel;
});
console.log(saltos.join(","));
`),
    options: opts(
      "2:2>4,5:3>6",
      "2:2>4,3:4>3,5:3>6",
      "2:2>4",
      "1:1>2,2:2>4,5:3>6",
    ),
    correct: "a",
    explanation:
      "Solo cuenta bajar más de un nivel de golpe: de h2 a h4 (índice 2) y de h3 a h6 (índice 5). Subir de h4 a h3 no es un salto, porque volver a un nivel superior para abrir una sección nueva es normal. Pasar de h1 a h2 baja exactamente un nivel, así que tampoco cuenta; y el primero (h1) no salta porque se parte de 0.",
  },
  {
    id: "semantica-alt-vacio-vs-ausente",
    kind: "predecir",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Una auditoría de imágenes debe marcar solo las que NO tienen atributo alt. Un compañero la escribe con `!img.alt`. ¿Qué imprime este código al compararla con la comprobación correcta?",
    code: code("js", `
const imagenes = [
  { src: "logo.png" },
  { src: "separador.svg", alt: "" },
  { src: "grafica.png", alt: "Ventas por trimestre" },
];
const ingenua = imagenes.filter((img) => !img.alt).length;
const correcta = imagenes.filter((img) => img.alt === undefined).length;
console.log(ingenua + " " + correcta);
`),
    options: opts("1 1", "2 2", "2 1", "1 2"),
    correct: "c",
    explanation:
      "La comprobación ingenua cuenta dos: la imagen sin alt y la que tiene alt vacío, porque la cadena vacía es falsy. Pero alt=\"\" no es un error: es la forma de decir que la imagen es decorativa. Un auditor que lo marque dará falsos positivos y empujará a poner textos de relleno. La correcta distingue 'ausente' de 'vacío' y cuenta solo una.",
  },
  {
    id: "semantica-header-landmark-contexto",
    kind: "predecir",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Cada fila es la cadena de ancestros de un <header>. Un header es landmark (banner) solo si no cuelga de main ni de un elemento de sección (article, aside, nav, section). ¿Cuántos de estos cuatro headers son landmark?",
    code: code("js", `
const secciones = ["article", "aside", "main", "nav", "section"];
const cabeceras = [
  ["body"],
  ["body", "main", "article"],
  ["body", "div"],
  ["body", "section"],
];
const landmarks = cabeceras.filter((ancestros) => !ancestros.some((a) => secciones.includes(a)));
console.log(landmarks.length);
`),
    options: opts("1", "2", "3", "4"),
    correct: "b",
    explanation:
      "Son landmark el que cuelga directamente de body y el que está dentro de un div (div no es elemento de sección ni de contenido principal). No lo son el que está dentro de main > article ni el que está dentro de section. Por eso una página con un <header> por cada artículo tiene un único banner: los demás son simples cabeceras de su sección.",
  },
  {
    id: "semantica-boton-vs-div",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "base",
    prompt:
      "Un compañero escribe `<div class=\"btn\" onclick=\"anadir()\">Añadir al carrito</div>` y dice que \"se ve y funciona igual\". ¿Qué pierde frente a `<button type=\"button\">Añadir al carrito</button>`?",
    options: opts(
      "Nada que no se pueda reproducir con CSS: es solo una cuestión de estilo.",
      "Recibir clics del ratón: un div no los detecta.",
      "Que el teclado la alcance con Tab, que se active con Enter y Espacio y que el software de asistencia la anuncie como botón: con <button> todo viene incluido.",
      "El soporte de `onclick`: solo los botones y los enlaces lo aceptan.",
    ),
    correct: "c",
    explanation:
      "Un div recibe clics, y `onclick` funciona en cualquier elemento, pero no es focusable, no se activa con el teclado y no expone el rol de botón. MDN advierte de que un componente interactivo construido con elementos no interactivos no aparece en el árbol de accesibilidad como tal, y la tercera regla de ARIA exige que un role=button reciba foco y se active con Enter y Espacio. Se puede parchear con tabindex, role y manejadores de teclado, pero es reescribir a mano lo que <button> trae de serie.",
  },
  {
    id: "semantica-enlace-vs-boton",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "base",
    prompt: "¿Cuál es la regla práctica para elegir entre `<a href>` y `<button>`?",
    options: opts(
      "Es indiferente: ambos se pueden estilar igual y reaccionan al clic.",
      "Un botón es para navegar y un enlace para enviar formularios.",
      "Un enlace sirve para todo si pones `href=\"#\"` y un manejador de clic.",
      "Un enlace lleva a otra dirección (otra página, un ancla, un archivo); un botón ejecuta una acción en la página actual (enviar, abrir un diálogo, borrar).",
    ),
    correct: "d",
    explanation:
      "La diferencia es de significado: el enlace navega a un destino, y de ahí vienen sus extras (abrir en pestaña nueva, copiar la dirección, marcarlo como favorito); el botón dispara una acción. MDN señala que usar `<a>` como falso botón con `href=\"#\"` o `javascript:void(0)` provoca comportamientos inesperados al copiar el enlace, abrirlo en otra pestaña, o si el script falla o aún no ha cargado.",
  },
  {
    id: "semantica-main-unico",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Una plantilla tiene dos `<main>`: el de la ficha de producto y otro con las reseñas, que lleva el atributo `hidden` hasta que se pulsa su pestaña. ¿Es válido?",
    options: opts(
      "No: nunca puede haber dos <main> en el mismo documento.",
      "Sí: un documento no debe tener más de un <main> que no esté oculto con `hidden`, y aquí solo uno es visible.",
      "Sí, cuantos quieras mientras estén dentro de <body>.",
      "Sí, siempre que cada <main> lleve su propio `aria-label`.",
    ),
    correct: "b",
    explanation:
      "MDN, siguiendo la especificación: un documento no debe tener más de un <main> que no tenga el atributo hidden. Es el caso de las vistas por pestañas en las que solo una es visible a la vez. Añadir aria-label no cambia la regla, y 'cuantos quieras' tampoco es cierto: dos <main> visibles a la vez no son válidos.",
  },
  {
    id: "semantica-section-sin-nombre",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Envuelves cada bloque de la página en `<section>`, sin encabezado ni `aria-label`. ¿Qué rol expone un `<section>` sin nombre accesible?",
    options: opts(
      "Ninguno: es un elemento genérico, igual que un div. Solo es landmark region cuando tiene nombre accesible.",
      "Siempre el de landmark region: <section> y 'región' son lo mismo.",
      "El de banner, porque es una sección de la página.",
      "El de complementary, porque es contenido adicional.",
    ),
    correct: "a",
    explanation:
      "Según MDN, el rol implícito de <section> es region si el elemento tiene nombre accesible (por ejemplo con aria-labelledby apuntando a su encabezado) y generic si no. Envolver todo en <section> sin nombre no añade landmarks: si solo necesitas un contenedor para el estilo, un <div> dice la verdad.",
  },
  {
    id: "semantica-alt-informativo",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "base",
    prompt:
      "Una imagen es la única fuente de un dato: un gráfico de barras que muestra que las ventas crecen de 12 a 19 millones a lo largo de 2026. ¿Qué `alt` cumple mejor la finalidad del criterio 1.1.1 de WCAG (una alternativa de texto que sirva el propósito equivalente)?",
    options: opts(
      "`alt=\"imagen\"`",
      "`alt=\"grafica-ventas-2026.png\"`",
      "`alt=\"\"`, porque un gráfico es decorativo.",
      "`alt=\"Ventas de 2026: crecen de 12 a 19 millones\"`",
    ),
    correct: "d",
    explanation:
      "El criterio 1.1.1 pide una alternativa de texto que cumpla el propósito equivalente. La imagen aquí transmite un dato, así que el texto debe transmitir el dato. 'imagen' y el nombre del archivo no dicen nada, y alt vacío es para imágenes decorativas, que no es este caso. Si el dato ya estuviera escrito en el texto de al lado, un alt breve o vacío sería correcto.",
  },
  {
    id: "semantica-tabla-cabeceras",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "base",
    prompt:
      "Una tabla de tallas tiene la primera fila y la primera columna en negrita, hecha con `<td><b>…</b></td>`. ¿Cómo se marca correctamente?",
    options: opts(
      "Con `<th scope=\"col\">` en las cabeceras de columna, `<th scope=\"row\">` en las de fila y un `<caption>` con el título de la tabla.",
      "Con `<div>` y CSS grid: así se controla el diseño.",
      "Con una imagen de la tabla y un `alt` que la describa entera.",
      "Con `<td>` y `aria-label` en cada celda de datos.",
    ),
    correct: "a",
    explanation:
      "Los <th> declaran qué celdas son cabecera y su atributo scope indica si encabezan una columna o una fila; el <caption> da título a la tabla. Así un lector de pantalla puede decir 'talla 42, largo 27' en lugar de leer números sueltos. La negrita es solo presentación: no transmite la relación.",
  },
  {
    id: "semantica-lang-pagina",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt:
      "Una página en español tiene `<html>` sin atributo `lang`. ¿Qué criterio de WCAG 2.2 incumple y de qué nivel?",
    options: opts(
      "1.4.3 Contraste (mínimo), nivel AA.",
      "3.1.2 Idioma de las partes, nivel AA.",
      "3.1.1 Idioma de la página, nivel A: el idioma por defecto debe poder determinarse programáticamente.",
      "2.4.1 Evitar bloques, nivel A.",
    ),
    correct: "c",
    explanation:
      "3.1.1 (nivel A) pide que el idioma por defecto de cada página pueda determinarse programáticamente, y en HTML eso es el atributo lang del elemento <html>. El 3.1.2 (AA) es otra cosa: pasajes concretos en otro idioma dentro de la página. Es un criterio de nivel A, el más básico, y se arregla con una línea.",
  },
  {
    id: "semantica-h1-unico",
    kind: "opcion",
    concepts: ["html.semantica"],
    difficulty: "trampa",
    prompt: "Una página tiene tres `<h1>`, ninguno dentro de otro. ¿Qué dice MDN?",
    options: opts(
      "Es un error de sintaxis: la especificación solo permite un h1.",
      "Es obligatorio: cada sección debe empezar con su propio h1.",
      "Da igual: los lectores de pantalla ignoran el nivel de los encabezados.",
      "La especificación HTML lo permite mientras no estén anidados, pero la buena práctica es un único h1 que describa la página, como el <title>.",
    ),
    correct: "d",
    explanation:
      "MDN: varios h1 están permitidos por el estándar siempre que no estén anidados, pero no se considera buena práctica; una página debería tener normalmente un único h1 que describa su contenido, de forma parecida al <title>. Anidar h1 en secciones se permitió en versiones antiguas del estándar y hoy es no conforme.",
  },
];
