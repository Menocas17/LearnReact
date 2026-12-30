import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "css-flex-eje-column",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "base",
    prompt: "Un menú con este CSS (alto 300px, sin más reglas). ¿Dónde quedan sus elementos?",
    code: code("css", `
.menu {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  height: 300px;
}
`),
    options: opts(
      "Centrados en horizontal y pegados arriba",
      "Centrados en vertical y pegados a la izquierda (en un idioma de izquierda a derecha)",
      "Centrados en vertical y en horizontal",
      "Pegados arriba y a la izquierda: `justify-content` solo actúa en horizontal",
    ),
    correct: "b",
    explanation:
      "`flex-direction: column` hace que el eje principal sea el vertical. `justify-content` alinea en el eje principal (centra en vertical) y `align-items` en el eje cruzado (aquí, el horizontal), donde `flex-start` es el inicio de la línea: la izquierda en un idioma de izquierda a derecha. Los ejes no son \"horizontal y vertical\": son principal y cruzado, y cambian con `flex-direction`.",
  },
  {
    id: "css-flex-align-stretch",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "base",
    prompt:
      "Una fila `display: flex` con tres tarjetas cuyo contenido tiene alturas distintas (sin `height` ni `align-items` declarados). ¿Qué altura tienen las tarjetas?",
    options: opts(
      "Cada una la de su contenido, alineadas arriba",
      "Todas la misma, la de la más alta de la línea: el valor inicial de `align-items` es `normal`, que en flexbox se comporta como `stretch`",
      "Todas 0, hasta que se declara una altura",
      "La del contenedor padre, siempre",
    ),
    correct: "b",
    explanation:
      "El valor inicial de `align-items` es `normal`, que en un contenedor flex se comporta como `stretch`: en el eje cruzado, los items sin tamaño fijo se estiran hasta ocupar la línea, que mide lo que el item más alto. Por eso un fondo en cada tarjeta forma una fila pareja sin hacer nada. Para que cada una mida lo de su contenido, hay que poner `align-items: flex-start` (o `start`).",
  },
  {
    id: "css-flex-grow-reparto",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "trampa",
    prompt:
      "Un contenedor flex de 600px sin gap con tres items de `flex-basis: 100px` y `flex-grow` 1, 1 y 2 (y `flex-shrink: 1`). ¿Qué anchos finales tienen?",
    options: opts(
      "200px, 200px y 200px",
      "150px, 150px y 300px",
      "175px, 175px y 250px",
      "100px, 100px y 400px",
    ),
    correct: "c",
    explanation:
      "El espacio libre es 600 - 3 x 100 = 300px y se reparte en proporción a `flex-grow`, que suma 4: 75, 75 y 150px. Cada item parte de su `flex-basis` y le suma su parte: 175, 175 y 250px. Reparte el espacio libre, no el ancho total: si `flex-basis` fuera 0, el reparto sería 150, 150 y 300px.",
  },
  {
    id: "css-flex-uno-vs-auto",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "trampa",
    prompt:
      "Un contenedor flex de 600px con dos items sin contenido que desborde, de `width: 100px` y `width: 300px`. ¿Qué anchos tienen si ambos usan `flex: 1`, y cuáles si ambos usan `flex: auto`?",
    options: opts(
      "Con `flex: 1`: 300px y 300px. Con `flex: auto`: 200px y 400px",
      "Con `flex: 1`: 200px y 400px. Con `flex: auto`: 300px y 300px",
      "En los dos casos 300px y 300px",
      "Con `flex: 1`: 100px y 300px. Con `flex: auto`: 300px y 300px",
    ),
    correct: "a",
    explanation:
      "`flex: 1` equivale a `1 1 0%`: la base es 0, así que todo el ancho (600px) es espacio libre y se reparte a partes iguales: 300 y 300px. `flex: auto` equivale a `1 1 auto`: la base es el `width` (100 y 300px), quedan 200px libres y cada uno recibe 100: 200 y 400px. Misma proporción de crecimiento, bases distintas.",
  },
  {
    id: "css-flex-shrink-ponderado",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "trampa",
    prompt:
      "Un contenedor `display: flex` de 400px (sin wrap) con dos items de `width: 400px` y `width: 200px`, sin más propiedades flex. ¿Qué anchos tienen?",
    options: opts(
      "200px y 200px, porque el factor de encogimiento es igual",
      "300px y 100px, porque cada uno cede los mismos 100px",
      "Aproximadamente 266,67px y 133,33px: el encogimiento se pondera por el tamaño base",
      "400px y 200px, desbordando el contenedor",
    ),
    correct: "c",
    explanation:
      "Los valores por defecto son `0 1 auto`: no crecen, pero sí se encogen (`flex-shrink: 1`). Faltan 200px de sitio. El reparto del encogimiento se pondera por `flex-shrink` x tamaño base: pesos 400 y 200, o sea, 2/3 y 1/3 de los 200px que desbordan: ceden 133,33 y 66,67px. Resultado: 266,67 y 133,33px. Los items grandes ceden más para que los pequeños no desaparezcan antes.",
  },
  {
    id: "css-flex-min-width-auto",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "trampa",
    prompt:
      "Una fila flex con `.panel { flex: 1 }` contiene una URL larga sin espacios que desborda el contenedor en pantallas estrechas. ¿Cuál es el arreglo?",
    options: opts(
      "`flex-basis: 0` en `.panel`: la base de `flex: 1` ya es 0, así que no cambia nada",
      "`min-width: 0` en `.panel` (y, para el texto, `overflow-wrap: anywhere` o similar)",
      "`flex-shrink: 5`, porque con un factor alto el item cede más",
      "`width: 100%`, que obliga al item a medir lo que el contenedor",
    ),
    correct: "b",
    explanation:
      "Por defecto, un item de flex no baja de su tamaño mínimo de contenido (su `min-width` automático): el texto sin espacios impide encogerse más. `flex-shrink` y `flex-basis` no cambian ese suelo (y `flex: 1` ya tiene base 0). Fijando `min-width: 0` (o un `overflow` que cree un contenedor de scroll, como `hidden` o `auto`) el item puede encogerse, y el texto largo se parte con `overflow-wrap`.",
  },
  {
    id: "css-flex-gap-bordes",
    kind: "opcion",
    concepts: ["css.flexbox"],
    difficulty: "base",
    prompt:
      "Un contenedor flex con `gap: 16px` y tres items, sin márgenes. ¿Cuánto espacio añade `gap` antes del primer item y después del último?",
    options: opts(
      "16px por cada lado, igual que un `padding`",
      "Ninguno: `gap` solo separa items adyacentes, y entre tres items añade dos huecos de 16px",
      "8px por cada lado",
      "16px a la izquierda y ninguno a la derecha",
    ),
    correct: "b",
    explanation:
      "`gap` crea huecos solo entre items (y entre líneas, si hay wrap), nunca en los bordes. Con tres items hay dos huecos de 16px. Por eso reemplaza con ventaja a los márgenes, que obligan a quitar el del primero o el último.",
  },
  {
    id: "css-grid-fr-reparto",
    kind: "opcion",
    concepts: ["css.grid"],
    difficulty: "trampa",
    prompt:
      "Un grid de 700px de ancho, sin gap y con `grid-template-columns: 1fr 2fr 100px`. ¿Cuánto mide cada columna?",
    options: opts(
      "233,33px, 466,67px y 100px, repartiendo los 700px entre las tres",
      "200px, 400px y 100px: la pista fija se resta y el resto se reparte en 3 partes",
      "175px, 350px y 175px",
      "300px, 300px y 100px, porque `fr` reparte a partes iguales",
    ),
    correct: "b",
    explanation:
      "El espacio sobrante para las pistas flexibles es lo que queda tras restar las pistas no flexibles: 700 - 100 = 600px. Se divide entre la suma de factores (1 + 2 = 3), así que 1fr = 200px: las columnas miden 200, 400 y 100px. La parte de cada pista es su factor x espacio sobrante / suma de factores.",
  },
  {
    id: "css-grid-auto-fit-fill",
    kind: "opcion",
    concepts: ["css.grid"],
    difficulty: "trampa",
    prompt:
      "Un grid de 600px con `repeat(auto-fit, minmax(100px, 1fr))` y solo 2 items. ¿Cuánto mide cada item? ¿Y con `auto-fill` en lugar de `auto-fit`?",
    options: opts(
      "Con `auto-fit`: 300px cada uno. Con `auto-fill`: 100px cada uno (las otras 4 pistas quedan vacías pero siguen ocupando sitio)",
      "Con `auto-fit`: 100px cada uno. Con `auto-fill`: 300px cada uno",
      "Con ambos: 300px cada uno",
      "Con ambos: 100px cada uno",
    ),
    correct: "a",
    explanation:
      "Los dos calculan el mismo número de repeticiones: 6 pistas de al menos 100px en 600px. La diferencia está en las pistas vacías: `auto-fill` las conserva (los 6 `1fr` miden 100px y los items ocupan las dos primeras) y `auto-fit` las colapsa a 0, así que las dos pistas ocupadas se reparten los 600px y miden 300px.",
  },
  {
    id: "css-grid-areas-rectangulares",
    kind: "opcion",
    concepts: ["css.grid"],
    difficulty: "trampa",
    prompt: "¿Qué ocurre con esta declaración?",
    code: code("css", `
.layout {
  display: grid;
  grid-template-areas:
    "a a"
    "b a";
}
`),
    options: opts(
      "Es válida: el área `a` ocupa tres celdas en forma de L",
      "Es válida, pero `b` se estira a todo el ancho",
      "Es inválida: cada área con nombre debe formar un rectángulo, así que el navegador descarta la declaración",
      "Es válida solo si se añade un `.` en la celda sobrante",
    ),
    correct: "c",
    explanation:
      "Las celdas con el mismo nombre deben formar un rectángulo; si no, la declaración no es válida y se ignora. Las áreas con forma de L no existen: se usa un `.` para dejar una celda vacía o se divide el diseño en dos nombres. También es obligatorio que todas las filas tengan el mismo número de celdas.",
  },
  {
    id: "css-flex-vs-grid-eleccion",
    kind: "opcion",
    concepts: ["css.flexbox", "css.grid"],
    difficulty: "base",
    prompt:
      "Una galería de tarjetas con títulos de distinta longitud. Quieres que, al envolver en varias filas, las tarjetas de una columna queden alineadas con las de las filas de arriba y abajo. ¿Qué eliges?",
    options: opts(
      "Flexbox con `flex-wrap: wrap`: cada fila se alinea con la anterior automáticamente",
      "Grid: controla filas y columnas a la vez, mientras que cada línea de un flex con wrap se dimensiona por su cuenta",
      "Flexbox, añadiendo `align-content: stretch` para alinear las líneas entre sí",
      "Da igual: son equivalentes cuando se usa `gap`",
    ),
    correct: "b",
    explanation:
      "Cuando los items de un flex hacen wrap, cada nueva fila es una línea independiente: sus items no se alinean con los de otras líneas. Grid es bidimensional: define columnas que valen para todas las filas. La regla práctica: si solo controlas filas o solo columnas, flexbox; si necesitas ambas a la vez, grid. Si te ves desactivando la flexibilidad de los items con anchos fijos para alinearlos, es señal de que querías grid.",
  },
];
