import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "bu-inicial-vs-total",
    kind: "opcion",
    concepts: ["perf.code-splitting"],
    difficulty: "trampa",
    prompt:
      "Dos builds de la misma app mínima (React 19.3 y la librería `marked`, Vite 8.4.6). Con `import Informes from \"./informes\"` sale un solo fichero JS de 282,72 kB. Con `await import(\"./informes\")` dentro de un clic sale uno de entrada de 219,77 kB y otro (`informes-…js`) de 64,50 kB. ¿Qué ha ocurrido?",
    options: opts(
      "El código total de la aplicación se ha reducido en unos 63 kB",
      "La librería `marked` ya no forma parte del build",
      "Baja en unos 63 kB el JavaScript que hay que descargar y ejecutar antes de la primera pantalla; el total (≈284 kB) no baja, sube un poco: lo que no hace falta al principio se pide más tarde",
      "Solo ha cambiado el tamaño comprimido; los ficheros sin comprimir pesan lo mismo",
    ),
    correct: "c",
    explanation:
      "Dividir no elimina código, lo **reparte**: los bytes de `marked` y del informe siguen existiendo (219,77 + 64,50 ≈ 284 kB frente a 282,72 kB) pero salen del camino crítico, y cada corte añade algo de sobrecarga. Medido con `vite build` sobre los dos proyectos (gzip: 88,68 kB frente a 68,91 + 20,52 kB). Lo que se elimina de verdad es lo que el tree shaking poda (ver la pregunta del lodash).",
  },
  {
    id: "bu-limite-aviso",
    kind: "opcion",
    concepts: ["perf.code-splitting"],
    difficulty: "base",
    prompt:
      "`vite build` avisa de que un chunk supera el límite por defecto de `build.chunkSizeWarningLimit` (500). ¿Con qué se compara ese límite?",
    options: opts(
      "Con el tamaño del chunk **sin comprimir**, en kB: la documentación de Vite lo justifica porque el tamaño del JavaScript en sí se relaciona con su tiempo de ejecución",
      "Con el tamaño gzip de todo el sitio",
      "Con el tamaño de la carpeta `dist` completa, incluidas las imágenes",
      "Con el tiempo de descarga estimado en una conexión lenta",
    ),
    correct: "a",
    explanation:
      "La documentación de `build.chunkSizeWarningLimit` indica un valor por defecto de 500 (kB) y que se compara con el tamaño sin comprimir del chunk, porque el JavaScript, descomprimido, es lo que hay que analizar y ejecutar. El tamaño gzip se muestra aparte (`build.reportCompressedSize`). Es un aviso orientativo: no cambia el build.",
  },
  {
    id: "bu-tree-shaking",
    kind: "opcion",
    concepts: ["perf.code-splitting"],
    difficulty: "trampa",
    prompt:
      "Tres módulos de entrada con la misma intención (usar `debounce`), construidos con Vite 8.4.6. ¿Por qué `lodash` pesa tanto más que las otras dos variantes?",
    code: code("js", `
// a) 70,66 kB
import _ from "lodash";
window.f = _.debounce(() => 1, 100);

// b) 2,74 kB
import { debounce } from "lodash-es";
window.f = debounce(() => 1, 100);

// c) 3,88 kB
import debounce from "lodash/debounce";
window.f = debounce(() => 1, 100);
`),
    options: opts(
      "Porque `debounce` de `lodash-es` es una implementación más pequeña",
      "Porque Vite comprime mejor los imports con nombre",
      "Porque el tamaño que se muestra en (a) es el gzip y en (b) y (c) el real",
      "Porque `lodash` es una librería CommonJS que se incluye entera al importarla; en `lodash-es` (módulos ES) el bundler puede ver qué export se usa y quitar el resto, y `lodash/debounce` es un único módulo",
    ),
    correct: "d",
    explanation:
      "Rollup lo resume: con CommonJS, hay que importar la herramienta o librería entera; con módulos ES se importa solo la función que necesitas y el resto se excluye por análisis estático. En el `package.json` de `lodash` no hay `module` ni `type: module`; el de `lodash-es` declara `type: module` y `sideEffects: false`. Medido: 70,66 kB (a), 2,74 kB (b) y 3,88 kB (c) de salida minificada. Es la misma función `debounce`: lo que cambia es cuánto se arrastra con ella.",
  },
  {
    id: "bu-que-dividir",
    kind: "opcion",
    concepts: ["perf.code-splitting"],
    difficulty: "base",
    prompt:
      "El panel de pedidos carga todo en un fichero. ¿Cuál de estas piezas es la mejor candidata para cargarla con `import()` bajo demanda?",
    options: opts(
      "`react` y `react-dom`: son lo más pesado del bundle",
      "El renderizador de Markdown de la vista previa de notas (decenas de kB), que solo se usa cuando el usuario pulsa «Vista previa»",
      "`formatearFecha`, un helper de unos 200 bytes que usa la tabla de la primera pantalla",
      "El componente de cabecera, que aparece en todas las rutas",
    ),
    correct: "b",
    explanation:
      "Un buen candidato reúne dos condiciones: pesa lo bastante para que merezca la petición extra y **no hace falta para pintar la primera pantalla**. React se necesita desde el principio; el helper diminuto ahorraría menos de lo que cuesta la petición; la cabecera se pinta siempre. web.dev recomienda dividir por ruta o por componente; la lección sobre code splitting por ruta cubre el caso de las rutas y esta el de las funciones pesadas que no se usan al principio.",
  },
  {
    id: "vz-ventana-fija",
    kind: "predecir",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "Lista de 10 000 filas de 40 px en un contenedor de 400 px de alto con overscan 5. Esta función calcula qué filas hay que montar. El navegador nunca deja que `scrollTop` supere `altura total - alto del contenedor`. ¿Qué imprime este módulo?",
    code: code("js", `
function ventana({ tamano, total, scrollTop, alto, overscan }) {
  const maxScroll = Math.max(0, total * tamano - alto);
  const top = Math.min(Math.max(scrollTop, 0), maxScroll);
  const primero = Math.floor(top / tamano);
  const ultimo = Math.min(total - 1, Math.ceil((top + alto) / tamano) - 1);
  const desde = Math.max(0, primero - overscan);
  const hasta = Math.min(total - 1, ultimo + overscan);
  return \`\${desde}-\${hasta} (\${hasta - desde + 1} filas)\`;
}

const base = { tamano: 40, total: 10000, alto: 400, overscan: 5 };
console.log(ventana({ ...base, scrollTop: 200010 }));
console.log(ventana({ ...base, scrollTop: 0 }));
console.log(ventana({ ...base, scrollTop: 399700 }));
`),
    options: opts(
      "4995-5014 (20 filas)\n0-14 (15 filas)\n9985-9999 (15 filas)",
      "4995-5015 (21 filas)\n0-9 (10 filas)\n9985-9999 (15 filas)",
      "4995-5015 (21 filas)\n0-14 (15 filas)\n9987-9999 (13 filas)",
      "4995-5015 (21 filas)\n0-14 (15 filas)\n9985-9999 (15 filas)",
    ),
    correct: "d",
    explanation:
      "Con `scrollTop` 200 010 la primera fila visible es la 5000 (a medias) y la ventana de 400 px alcanza hasta el píxel 200 410, que cae dentro de la fila 5010: 11 filas visibles, más 5 de overscan por cada lado, 4995-5015. Arriba del todo, el overscan solo se aplica por debajo: 0-9 visibles y 10-14 de reserva. Con 399 700 el navegador lo deja en 399 600 (40 × 10 000 − 400), así que la última ventana es 9985-9999 y no 9987-9999. Es el mismo cálculo que hace `getVirtualItems()`: en Chromium con TanStack Virtual 3.15.4, `overscan: 5` y la lista en el inicio montó 15 filas, y tras saltar a la fila 5000, 20.",
  },
  {
    id: "vz-ventana-variable",
    kind: "predecir",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "Ahora las filas miden distinto. Una fila entra en la ventana si termina después de `scrollTop` y empieza antes de `scrollTop + alto`. ¿Qué imprime este módulo?",
    code: code("js", `
const tamanos = [10, 20, 30, 40, 50, 60, 70, 80];

function ventana(scrollTop, alto, overscan) {
  const fin = [];
  let total = 0;
  for (const t of tamanos) fin.push((total += t));
  const top = Math.min(Math.max(scrollTop, 0), Math.max(0, total - alto));
  const inicio = (i) => fin[i] - tamanos[i];

  let primero = 0;
  while (fin[primero] <= top) primero++;
  let ultimo = primero;
  while (ultimo + 1 < tamanos.length && inicio(ultimo + 1) < top + alto) ultimo++;

  return [Math.max(0, primero - overscan), Math.min(tamanos.length - 1, ultimo + overscan), total];
}

console.log(ventana(95, 100, 1).slice(0, 2).join(".."));
console.log(ventana(10000, 100, 2).slice(0, 2).join(".."));
console.log(ventana(0, 25, 0).slice(0, 2).join(".."));
console.log("total " + ventana(0, 25, 0)[2]);
`),
    options: opts(
      "2..6\n4..7\n0..1\ntotal 360",
      "2..6\n6..7\n0..1\ntotal 360",
      "3..5\n4..7\n0..1\ntotal 360",
      "2..6\n4..7\n0..2\ntotal 360",
    ),
    correct: "a",
    explanation:
      "Las filas empiezan en 0, 10, 30, 60, 100, 150, 210 y 280 (total 360). Con `scrollTop` 95 y alto 100 el viewport es [95, 195): la primera que termina después de 95 es la 3 (60-100) y la última que empieza antes de 195 es la 5 (150): visibles 3-5, con overscan 1 da 2-6. Con 10 000 se recorta a 260 (360 − 100): visibles 6-7, con overscan 2 sale 4-7. Con alto 25 desde 0, el viewport [0, 25) toca las filas 0 y 1 (la 2 empieza en 30) y sin overscan queda 0..1. Contrastado con el `Virtualizer` de `@tanstack/virtual-core` 3.22.2 (la que instala `@tanstack/react-virtual` 3.15.4): mismos tamaños y mismo `scrollTop` dieron las filas 2 a 6, 4 a 7 y un total de 360.",
  },
  {
    id: "vz-nodos-dom",
    kind: "opcion",
    concepts: ["perf.virtualizacion"],
    difficulty: "base",
    prompt:
      "Una lista de 10 000 pedidos, con `<li>`, `<span>` y `<button>` por fila, deja `document.querySelectorAll(\"*\").length` en 30 007 en Chromium. Lighthouse avisa de «DOM excesivo» a partir de unos 800 nodos y marca error por encima de unos 1400 (nodos de `body`). Con la misma lista virtualizada con TanStack Virtual el contador marca 52 al inicio y 67 tras saltar a la fila 5000. ¿Qué se concluye?",
    options: opts(
      "Nada: los nodos fuera de pantalla no cuestan nada al navegador",
      "Que el único remedio es paginar la lista",
      "Que montar solo la ventana visible (más un margen) mantiene el DOM en decenas de nodos con una altura de scroll idéntica, mientras que montar todo supera unas 20 veces el umbral de error",
      "Que memoizar cada fila hace que los nodos desaparezcan del DOM",
    ),
    correct: "c",
    explanation:
      "Lighthouse explica que un DOM grande cuesta en red y carga, en tiempo de ejecución (el navegador recalcula posiciones y estilos de los nodos) y en memoria. Virtualizar no recorta los datos, solo lo que se monta: el `scrollHeight` del contenedor fue 400 000 px en ambas versiones. Memoizar evita volver a renderizar una fila, pero sus nodos siguen en el DOM; paginar es otra opción válida, no la única.",
  },
  {
    id: "vz-contenedor-sin-alto",
    kind: "opcion",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "El `useVirtualizer` está bien configurado (`count: 10000`, `estimateSize: () => 40`, `getScrollElement`), pero en la pantalla se montan las 10 000 filas y hay 30 007 nodos. El contenedor es `<div ref={ref} style={{ overflow: \"auto\" }}>` y el `ul` interior tiene `height: getTotalSize()`. ¿Qué falta?",
    options: opts(
      "Un `overscan` más alto",
      "Una altura limitada en el contenedor con scroll: sin ella el `div` crece con su contenido, así que «todo» entra en el área visible y se monta todo",
      "Cambiar `estimateSize` a 20",
      "Poner `position: relative` en el `div` exterior",
    ),
    correct: "b",
    explanation:
      "El virtualizador calcula qué filas son visibles a partir del tamaño del elemento con scroll. Si ese elemento no tiene altura propia, mide tanto como el contenido y no hay nada «fuera». Comprobado en Chromium: la misma página con `height: 400` en el contenedor montó 15 filas (52 nodos) y sin altura montó las 10 000 (30 007 nodos). Ni `overscan` ni `estimateSize` cambian eso.",
  },
  {
    id: "vz-medir-elemento",
    kind: "opcion",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "Las filas reales miden 80 px pero `estimateSize` devuelve 40 y no se usa `measureElement`. Cada fila se coloca con `transform: translateY(item.start)`. En Chromium, las cuatro primeras filas ocupan [8–88], [48–128], [88–168] y [128–208] px. ¿Qué lo corrige?",
    options: opts(
      "Aumentar `overscan`",
      "Añadir `getItemKey`",
      "Poner `position: relative` en cada fila",
      "Pasar `ref={virtualizer.measureElement}` a cada fila (con su `data-index`) para que el virtualizador mida su altura real en lugar de fiarse de la estimación",
    ),
    correct: "d",
    explanation:
      "`estimateSize` es una estimación: con ella se colocan las filas hasta que se miden. La documentación de TanStack Virtual explica que, por defecto, `measureElement` mide con `getBoundingClientRect()`. Con `measureElement` en la fila, las mismas cuatro filas quedaron en [8–88], [88–168], [168–248] y [248–328] px, sin solaparse. `getItemKey` solo sirve para identificar filas (por defecto usa el índice).",
  },
  {
    id: "vz-renders-padre",
    kind: "opcion",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "Un botón dentro del componente de la lista hace `setQ(q + 1)`. Las filas son `<Row i={i} />` sin `React.memo`. Contando las ejecuciones de `Row` en Chromium (build de producción) tras un clic, ¿qué se observa con 10 000 elementos?",
    options: opts(
      "Sin virtualizar, 10 000 ejecuciones de `Row`; virtualizada, 15 (solo las filas montadas)",
      "En ambas, 10 000: virtualizar solo cambia el DOM, no el renderizado",
      "En ambas, 15, porque React solo vuelve a renderizar lo visible",
      "Ninguna: `setQ` no vuelve a renderizar los hijos",
    ),
    correct: "a",
    explanation:
      "Cuando un componente cambia de estado, React vuelve a ejecutar sus hijos, salvo que estén memoizados. Sin virtualizar hay 10 000 `Row`; con TanStack Virtual el padre solo crea las filas de `getVirtualItems()`, así que solo se ejecutan esas 15. Medido: renders iniciales 10 000 frente a 15, y tras un clic otra vez 10 000 frente a 15. Virtualizar reduce nodos y renders a la vez.",
  },
  {
    id: "vz-buscar-y-aria",
    kind: "opcion",
    concepts: ["perf.virtualizacion"],
    difficulty: "trampa",
    prompt:
      "Tras virtualizar, `window.find(\"Fila 7000\")` devuelve `false` en Chromium (con la lista sin virtualizar devolvía `true`), y un lector de pantalla anunciaría solo 15 elementos. ¿Cómo lo tratas?",
    options: opts(
      "Subiendo `overscan` hasta 10 000: así vuelve a haber buscador",
      "No hace falta hacer nada: el scroll monta las filas y el buscador las encuentra",
      "Aceptando que el texto fuera de la ventana no está en el DOM: ofreces una búsqueda propia sobre los datos y marcas cada elemento con `aria-setsize` y `aria-posinset` para describir el conjunto completo",
      "Poniendo `aria-hidden=\"true\"` en las filas para que no se anuncien incompletas",
    ),
    correct: "c",
    explanation:
      "La búsqueda nativa recorre el DOM y las filas fuera de la ventana no existen. MDN explica que, cuando solo un subconjunto de elementos está en el DOM, el navegador solo cuenta los presentes y hay que usar `aria-setsize` (tamaño del conjunto completo) y `aria-posinset` (posición, entre 1 y ese tamaño) en cada elemento. Medido: `window.find(\"Fila 7000\")` fue `true` sin virtualizar y `false` virtualizada. Subir `overscan` a 10 000 deshace la virtualización; `aria-hidden` ocultaría el contenido a los lectores de pantalla.",
  },
];
