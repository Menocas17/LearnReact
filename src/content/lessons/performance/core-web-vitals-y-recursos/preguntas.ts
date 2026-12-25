import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "wv-lcp-candidatos",
    kind: "opcion",
    concepts: ["perf.web-vitals"],
    difficulty: "base",
    prompt:
      "Un `PerformanceObserver` de tipo `largest-contentful-paint` (con `buffered: true`) recibió dos entradas al cargar la landing: el `<h1>` a los 44 ms y la imagen hero a los 660 ms. Nadie ha tocado la página todavía. ¿Cuál es el LCP de esa carga?",
    options: opts(
      "44 ms: el LCP es lo primero que se pinta en la pantalla",
      "660 ms: el navegador emite una entrada nueva cada vez que aparece un elemento mayor que el anterior y el LCP es la última, mientras el usuario no interactúe",
      "352 ms: la media de los candidatos",
      "704 ms: la suma de los dos, porque los dos elementos cuentan",
    ),
    correct: "b",
    explanation:
      "Según web.dev, la página suele cargarse por etapas y el elemento más grande puede cambiar: cada vez que cambia, el navegador emite una entrada `largest-contentful-paint` nueva y solo hay que informar de la más reciente (el navegador deja de emitir cuando el usuario interactúa). «Lo primero que se pinta» es otra métrica (FCP).",
  },
  {
    id: "wv-formula-cls",
    kind: "predecir",
    concepts: ["perf.web-vitals"],
    difficulty: "trampa",
    prompt:
      "Un banner insertado arriba empuja 120 px hacia abajo un bloque de 400 × 200 px en un viewport de 400 × 800 px. La fórmula de web.dev es `impact fraction × distance fraction`. ¿Qué imprime este módulo?",
    code: code("js", `
const viewport = { ancho: 400, alto: 800 };
const antes = { y: 100, ancho: 400, alto: 200 };
const despues = { y: 220, ancho: 400, alto: 200 };

// Área que ocupa el elemento inestable en el fotograma anterior y en el actual (unión)
const arriba = Math.min(antes.y, despues.y);
const abajo = Math.max(antes.y + antes.alto, despues.y + despues.alto);
const impacto = ((abajo - arriba) * antes.ancho) / (viewport.ancho * viewport.alto);

// Mayor distancia recorrida entre la dimensión mayor del viewport
const distancia = Math.abs(despues.y - antes.y) / Math.max(viewport.ancho, viewport.alto);

console.log(Math.round(impacto * distancia * 1000) / 1000);
`),
    options: opts("0.038", "0.24", "0.55", "0.06"),
    correct: "d",
    explanation:
      "El área de impacto es la unión de las dos posiciones: del píxel 100 al 420, es decir 320 × 400 = 128 000 px², entre 320 000 de viewport da 0,4. La distancia es 120 entre 800 (la dimensión mayor del viewport) = 0,15. El producto es 0,06. `0.038` sale de contar solo la posición nueva (0,25 × 0,15); `0.24` de dividir la distancia entre el alto del elemento (0,6 × 0,4); `0.55` de sumar en lugar de multiplicar. Comprobado en Chromium real: un bloque con esa geometría produjo una entrada `layout-shift` con `value` 0,06.",
  },
  {
    id: "wv-umbrales-p75",
    kind: "opcion",
    concepts: ["perf.web-vitals"],
    difficulty: "base",
    prompt:
      "Los datos de campo de una página, en el percentil 75 de sus visitas, son: LCP 2,4 s, INP 230 ms y CLS 0,12. Con los umbrales de web.dev (LCP 2,5 s / 4 s, INP 200 ms / 500 ms, CLS 0,1 / 0,25), ¿qué métricas están en el rango «bueno»?",
    options: opts(
      "Solo el LCP: 2,4 s ≤ 2,5 s, mientras que 230 ms > 200 ms y 0,12 > 0,1 caen en «necesita mejorar»",
      "El LCP y el CLS: 0,12 redondea a 0,1",
      "El LCP y el INP: el INP admite hasta 250 ms",
      "Ninguna: «bueno» exige quedar por debajo de la mitad de cada umbral",
    ),
    correct: "a",
    explanation:
      "web.dev fija «bueno» en LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1, evaluados en el percentil 75 de las cargas (separando móvil y escritorio); «mal» es LCP > 4 s, INP > 500 ms y CLS > 0,25, y lo que queda en medio «necesita mejorar». No hay redondeos ni márgenes. Los mismos números aparecen como constantes en la librería `web-vitals` 6.2.3 (`[2500, 4000]`, `[200, 500]`, `[0.1, 0.25]`).",
  },
  {
    id: "wv-inp-valor",
    kind: "predecir",
    concepts: ["perf.web-vitals"],
    difficulty: "trampa",
    prompt:
      "Una visita con 49 interacciones y otra con 120 (las latencias están en ms). La función sigue la heurística de la librería `web-vitals`, coherente con web.dev: se ignora una de las peores interacciones por cada 50. ¿Qué imprime este módulo?",
    code: code("js", `
function inp(latencias) {
  const peores = [...latencias].sort((a, b) => b - a).slice(0, 10);
  const indice = Math.min(peores.length - 1, Math.floor(latencias.length / 50));
  return peores[indice];
}

const pocas = [120, 900, 300, ...Array(46).fill(80)];
const muchas = [700, 900, 120, 600, ...Array(116).fill(80)];

console.log(pocas.length + " interacciones", inp(pocas));
console.log(muchas.length + " interacciones", inp(muchas));
`),
    options: opts(
      "49 interacciones 900\n120 interacciones 900",
      "49 interacciones 900\n120 interacciones 700",
      "49 interacciones 900\n120 interacciones 600",
      "49 interacciones 700\n120 interacciones 600",
    ),
    correct: "c",
    explanation:
      "Con 49 interacciones `Math.floor(49 / 50)` es 0: se informa de la peor, 900. Con 120, `Math.floor(120 / 50)` es 2: se ignoran las dos peores (900 y 700) y se informa de la tercera, 600. web.dev lo describe así: normalmente se informa de la peor interacción y, en páginas con muchas, se ignora una de las más lentas por cada 50 interacciones. La librería `web-vitals` 6.2.3 guarda las 10 más largas y elige el índice `min(longitud - 1, floor(interacciones / 50))`.",
  },
  {
    id: "wv-inp-fases",
    kind: "opcion",
    concepts: ["perf.web-vitals"],
    difficulty: "trampa",
    prompt:
      "En `<Comprar>`, el handler de `onClick` tarda 40 ms. Pero cuando el usuario pulsa, un script de analítica acaba de empezar una tarea larga de 400 ms en el hilo principal. El INP de esa pulsación sale mal. ¿Qué fase de la interacción explica casi todo el retraso?",
    options: opts(
      "El retraso de entrada (input delay): el clic espera a que acabe la tarea antes de que se ejecute ningún callback",
      "La duración del procesamiento: el handler de React es lento",
      "El retraso de presentación: el navegador tarda en pintar el siguiente fotograma",
      "Ninguna: INP solo mide lo que tarda el handler, así que esta pulsación vale 40 ms",
    ),
    correct: "a",
    explanation:
      "web.dev divide cada interacción en tres fases: retraso de entrada (el tiempo antes de que se atienda ningún callback), duración del procesamiento (el tiempo de todos los callbacks) y retraso de presentación (desde que acaban los callbacks hasta que se presenta el fotograma). El INP es la latencia completa, no solo el handler. Aquí el handler dura 40 ms, pero el clic estuvo esperando a que terminase la tarea que ocupaba el hilo: eso es retraso de entrada.",
  },
  {
    id: "wv-cls-ventanas",
    kind: "predecir",
    concepts: ["perf.web-vitals"],
    difficulty: "trampa",
    prompt:
      "CLS es la mayor ráfaga («ventana de sesión»): una ventana sigue abierta mientras entre desplazamientos haya menos de 1 s y no pase de 5 s desde el primero; los desplazamientos con entrada reciente del usuario se ignoran. ¿Qué imprime este módulo?",
    code: code("js", `
function cls(cambios) {
  let max = 0, suma = 0, inicio = 0, previo = 0;
  for (const { t, valor, conInput } of cambios) {
    if (conInput) continue;
    if (suma > 0 && t - previo < 1000 && t - inicio < 5000) {
      suma += valor;
    } else {
      suma = valor;
      inicio = t;
    }
    previo = t;
    max = Math.max(max, suma);
  }
  return max;
}

const a = [
  { t: 1000, valor: 0.05 }, { t: 1500, valor: 0.05 },
  { t: 2800, valor: 0.08 }, { t: 3200, valor: 0.07 },
  { t: 3300, valor: 0.5, conInput: true },
  { t: 4100, valor: 0.02 }, { t: 5900, valor: 0.01 },
];
const b = Array.from({ length: 8 }, (_, i) => ({ t: i * 900, valor: 0.01 }));

console.log(cls(a).toFixed(2));
console.log(cls(b).toFixed(2));
`),
    options: opts("0.28\n0.08", "0.17\n0.08", "0.67\n0.06", "0.17\n0.06"),
    correct: "d",
    explanation:
      "En `a` hay tres ventanas: 1000 y 1500 ms suman 0,10; el salto a 2800 ms (1300 ms de hueco) abre otra que suma 0,08 + 0,07 + 0,02 = 0,17 (el de 3300 ms se ignora por la entrada reciente); 5900 ms abre una tercera de 0,01. Gana la mayor: 0,17. En `b` los desplazamientos llegan cada 900 ms, así que el hueco nunca llega a 1 s, pero el tope de 5 s corta: t = 0…4500 son 6 (0,06), t = 5400 abre otra de 0,02. Sin tope saldría 0,08; sumando todo en `a`, 0,28. El algoritmo es el de web.dev y el de `LayoutShiftManager` de `web-vitals` 6.2.3.",
  },
  {
    id: "wv-lab-vs-campo",
    kind: "opcion",
    concepts: ["perf.web-vitals"],
    difficulty: "trampa",
    prompt:
      "Lighthouse (perfil móvil por defecto) da a la landing 98 de rendimiento, LCP 2,3 s y CLS 0, pero el informe de campo (CrUX) marca un INP en el percentil 75 de 380 ms. ¿Por qué no es una contradicción?",
    options: opts(
      "Lighthouse tiene un fallo: si el INP de campo es malo, la puntuación no puede ser 98",
      "INP y TBT son la misma métrica, solo cambia el nombre en laboratorio",
      "Es una carga de laboratorio sin interacciones reales: no puede predecir cuándo y cómo interactuarán los usuarios, y el INP depende de eso; el campo es lo que viven las personas",
      "CrUX también es una medición de laboratorio, con un dispositivo más lento",
    ),
    correct: "c",
    explanation:
      "web.dev distingue datos de laboratorio (una carga en un entorno controlado, como Lighthouse) y de campo (usuarios reales, como CrUX en una ventana de 28 días, reportados como percentil). Sobre el INP dice que el laboratorio no puede predecir cuándo interactuará un usuario real; el TBT es un indicador de laboratorio del bloqueo del hilo durante la carga y una página puede tener buen TBT y mal INP. Comprobado: el informe JSON de Lighthouse 13.9.1 sobre nuestras páginas de prueba no incluye ninguna auditoría de INP.",
  },
  {
    id: "wv-img-dimensiones",
    kind: "opcion",
    concepts: ["perf.web-vitals", "perf.imagenes-fuentes"],
    difficulty: "base",
    prompt:
      "Una imagen hero de 800 × 400 llega 600 ms tarde y el párrafo de debajo salta (CLS distinto de 0). ¿Qué cambio lo evita?",
    options: opts(
      "Añadir `loading=\"lazy\"` a la imagen",
      "Declarar `width=\"800\" height=\"400\"` (con `max-width: 100%; height: auto` si es fluida): el navegador deduce la proporción y reserva el hueco antes de que llegue el archivo",
      "Añadir `fetchpriority=\"high\"`: la imagen llegará antes y no habrá salto",
      "Precargar la imagen con `<link rel=\"preload\">`",
    ),
    correct: "b",
    explanation:
      "web.dev recomienda incluir siempre `width` y `height` en imágenes y vídeo (o reservar el espacio con `aspect-ratio`). Las otras tres opciones pueden acelerar la llegada, pero no reservan sitio: si el archivo llega tarde por cualquier motivo, vuelve a saltar. Medido en Chromium con la imagen retrasada 600 ms: sin dimensiones, una entrada `layout-shift` de 0,0195; con `width`/`height`, CLS 0 y ninguna entrada.",
  },
  {
    id: "wv-lcp-descubrimiento",
    kind: "opcion",
    concepts: ["perf.web-vitals", "perf.imagenes-fuentes"],
    difficulty: "trampa",
    prompt:
      "El elemento LCP de una landing es una foto hero. Hoy un componente de cliente la pide en un `useEffect` tras hidratar y la pinta con `loading=\"lazy\"`. ¿Qué cambio ataca directamente el retraso de carga del recurso?",
    options: opts(
      "Poner la `<img>` en el HTML que sirve el servidor, sin `loading=\"lazy\"` y con `fetchpriority=\"high\"`, para que el navegador la descubra y la pida desde el principio",
      "Dejar `loading=\"lazy\"` y añadir `width` y `height`, que además arreglan el CLS",
      "Mover la petición a un `import()` dinámico que se resuelva después de hidratar",
      "Comprimir más el archivo para que pese menos",
    ),
    correct: "a",
    explanation:
      "web.dev (Optimize LCP) pide que el recurso LCP sea descubrible en el HTML, que nunca lleve `loading=\"lazy\"` y que se marque con `fetchpriority=\"high\"` si es probable que sea el LCP. Las opciones b y c no adelantan la petición; d reduce la duración de la descarga, no el retraso. En el laboratorio local la imagen insertada por un script llegó más tarde que la del HTML; no se dan cifras porque los milisegundos del sandbox no son representativos.",
  },
  {
    id: "wv-srcset-sizes",
    kind: "opcion",
    concepts: ["perf.imagenes-fuentes"],
    difficulty: "trampa",
    prompt:
      "Una pantalla de 480 px de ancho CSS con densidad de píxeles 2 carga esta imagen. ¿Qué archivo elige Chromium?",
    code: code("html", `
<img
  srcset="s480.png 480w, s800.png 800w, s1600.png 1600w"
  sizes="(width <= 600px) 480px, 800px"
  src="s800.png" alt="">
`),
    options: opts(
      "s480.png: la condición se cumple y el hueco es de 480 px",
      "s800.png: es el valor por defecto de `src`",
      "s1600.png: el hueco de 480 px × densidad 2 pide 960 px de imagen, y el primer candidato que alcanza esa anchura es el de 1600w",
      "Depende de lo que mida la imagen en la página, no de `sizes`",
    ),
    correct: "c",
    explanation:
      "Según MDN, el navegador busca la primera condición de `sizes` que se cumpla (aquí, la del hueco de 480 px) y carga el candidato de `srcset` con ese tamaño o, si no hay exacto, el primero mayor. Con densidad 2 hacen falta 960 píxeles reales, así que el primero que llega es 1600w. Medido con Chromium (Playwright) y un `<img id>` en una página local: 480 px × 1x → s480; 480 px × 2x → s1600; 1000 px × 1x → s800; 1000 px × 2x → s1600. `src` solo se usa si el navegador no entiende `srcset`.",
  },
  {
    id: "wv-fuente-preload",
    kind: "opcion",
    concepts: ["perf.imagenes-fuentes"],
    difficulty: "trampa",
    prompt:
      "Precargas una fuente propia con `<link rel=\"preload\" href=\"/f.ttf\" as=\"font\" type=\"font/ttf\">` y la usas con `@font-face { src: url(/f.ttf) }` en el mismo origen. En la pestaña Network el archivo aparece dos veces. ¿Qué falta?",
    options: opts(
      "Nada: así se comporta siempre un preload de fuentes, una petición es el aviso y otra la descarga",
      "Cambiar el `font-display` a `swap`: así el navegador reutiliza la petición",
      "Quitar el `preload`: las fuentes del mismo origen se descubren a tiempo",
      "El atributo `crossorigin` en el `<link>`: las fuentes se piden en modo CORS anónimo, también en el mismo origen, y sin él el preload no coincide con la petición real",
    ),
    correct: "d",
    explanation:
      "MDN: `font` y `fetch` exigen `crossorigin` en el preload, incluso si no es cross-origin, porque se descargan con CORS en modo anónimo; el atributo debe coincidir con el modo de la petición. Medido con Chromium y un servidor local con `cache-control: no-store`: sin `crossorigin`, 2 peticiones a `/f.ttf`; con `crossorigin`, 1. `font-display` regula cómo se pinta el texto mientras llega la fuente, no la caché de las peticiones.",
  },
];
