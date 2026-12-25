import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "tablas-orden-de-las-etapas",
    kind: "predecir",
    concepts: ["perf.tablas"],
    difficulty: "base",
    prompt:
      "Dos pantallas de DevBoard calculan «las filas de la página 0» de la misma tabla (tamaño de página 2, filtro «edad >= 30», orden por edad). Una pagina antes de filtrar; la otra, después. ¿Qué imprime?",
    code: code("js", `
const personas = [
  { nombre: "Dani", edad: 19 },
  { nombre: "Ana", edad: 30 },
  { nombre: "Eva", edad: 33 },
  { nombre: "Carla", edad: 41 },
  { nombre: "Beto", edad: 25 },
  { nombre: "Fer", edad: 50 },
];
const tam = 2;
const porEdad = (a, b) => a.edad - b.edad;
const nombres = (filas) => filas.map((p) => p.nombre).join(",");

// A: pagina primero y filtra lo que cabe en la página
const paginaA = personas.slice(0, tam).filter((p) => p.edad >= 30).sort(porEdad);

// B: filtra, ordena y pagina al final
const filtradas = personas.filter((p) => p.edad >= 30);
const paginaB = [...filtradas].sort(porEdad).slice(0, tam);

console.log("A: " + nombres(paginaA));
console.log("B: " + nombres(paginaB));
console.log("páginas de B: " + Math.ceil(filtradas.length / tam));
console.log("primera de la lista original: " + personas[0].nombre);
`),
    options: opts(
      "A: Ana,Dani\nB: Ana,Eva\npáginas de B: 2\nprimera de la lista original: Dani",
      "A: Ana\nB: Ana,Eva\npáginas de B: 3\nprimera de la lista original: Dani",
      "A: Ana\nB: Ana,Eva\npáginas de B: 2\nprimera de la lista original: Dani",
      "A: Ana\nB: Eva,Carla\npáginas de B: 2\nprimera de la lista original: Ana",
    ),
    correct: "c",
    explanation:
      "En A solo existen las dos primeras filas (Dani, Ana) cuando se filtra, así que el filtro deja a Ana y las demás filas, que sí cumplen el criterio, nunca llegan a la pantalla. En B el filtro ve las seis filas y deja cuatro (Ana, Eva, Carla, Fer); ordenadas por edad y cortadas a 2 salen Ana y Eva, y el número de páginas (ceil(4 / 2) = 2) sale de lo que queda tras filtrar. Una tabla de cliente hace siempre filtrar → ordenar → paginar: paginar es lo último porque «la página 3» solo tiene sentido sobre el resultado completo. La copia con [...filtradas] evita ordenar el array original, y personas[0] sigue siendo Dani.",
  },
  {
    id: "tablas-estado-de-ordenacion",
    kind: "opcion",
    concepts: ["perf.tablas"],
    difficulty: "base",
    prompt:
      "Con TanStack Table v9 (ordenación en cliente, ordenación múltiple por defecto) el usuario hace tres cosas seguidas sobre las cabeceras: (1) clic en «Edad» (columna con números), (2) clic en «Nombre» (columna con textos) SIN Shift, (3) Shift + clic en «Edad». Los ids de columna son `edad` y `nombre`. ¿Cuál es el valor de `table.state.sorting` al final?",
    options: opts(
      '[{ id: "nombre", desc: false }, { id: "edad", desc: true }]',
      '[{ id: "edad", desc: true }]',
      '[{ id: "edad", desc: true }, { id: "nombre", desc: false }]',
      '[{ id: "nombre", desc: false }, { id: "edad", desc: false }]',
    ),
    correct: "a",
    explanation:
      "El estado de ordenación es un array de { id, desc } en orden de prioridad. El primer clic en una columna numérica empieza en descendente (por defecto las columnas de números empiezan descendentes y las de texto, ascendentes): [{ edad, desc: true }]. Un clic sin Shift en «Nombre» sustituye la ordenación (columna de texto: ascendente): [{ nombre, desc: false }]. Shift + clic AÑADE un criterio secundario al final y «Edad» vuelve a empezar su ciclo, en descendente: [{ nombre, asc }, { edad, desc }]. Lo comprobamos ejecutando la librería con `toggleSorting(undefined, multi)` y con `getToggleSortingHandler()`.",
  },
  {
    id: "tablas-data-inestable",
    kind: "opcion",
    concepts: ["perf.tablas"],
    difficulty: "trampa",
    prompt:
      "La tabla de tareas de DevBoard usa paginación en cliente. Al pulsar «Siguiente» se ve un instante la página 2 y la tabla vuelve a la página 1. El código es este. ¿Cuál es la causa y el arreglo?",
    code: code("tsx", `
function TablaTareas({ tareas, soloPendientes }: Props) {
  const table = useTable({
    features,
    columns,
    data: tareas.filter((t) => !soloPendientes || !t.hecha),
  });
  // ...
}
`),
    options: opts(
      "`nextPage()` está roto en la v9: hay que sustituirlo por `setPageIndex(pageIndex + 1)`.",
      "Falta `manualPagination: true`: sin él la tabla siempre se queda en la primera página.",
      "El `filter` es lento: hay que ponerlo dentro de `startTransition` para que la página no se reinicie.",
      "`data` es un array nuevo en cada render, la tabla recalcula sus modelos de filas y `autoResetPageIndex` devuelve la paginación a la página 0: estabiliza `data` con `useMemo` (o `useState`).",
    ),
    correct: "d",
    explanation:
      "Cada render crea un array nuevo con `filter`, aunque su contenido sea idéntico. Con una referencia nueva la tabla recalcula los modelos de filas, y con paginación en cliente `autoResetPageIndex` (activo por defecto) devuelve `pageIndex` a 0 cuando se recalculan. Lo ejecutamos con la librería: con `data` inline, tras `nextPage()` el `pageIndex` queda en 0 (hubo 2 renders: el de la página y el del reinicio); con `useMemo(() => tareas.filter(...), [tareas, soloPendientes])` queda en 1. `manualPagination` sería para paginar en el servidor (la tabla no corta nada), y una transición no tiene relación con el reinicio de página. La guía de TanStack recomienda además estabilizar `columns`.",
  },
  {
    id: "tablas-paginacion-en-servidor",
    kind: "opcion",
    concepts: ["perf.tablas"],
    difficulty: "trampa",
    prompt:
      "Una tabla pide al servidor la página 3 (índice 3, 10 filas por página) de un total de 95 filas. Recibes exactamente las 10 filas de esa página y configuras la tabla con `manualPagination: true`, `rowCount: 95`, `state: { pagination: { pageIndex: 3, pageSize: 10 } }`. ¿Qué devuelven `table.getPageCount()` y `table.getRowModel().rows.length`?",
    options: opts(
      "9 páginas y 5 filas: la tabla calcula los índices 30 a 39 y recorta lo que sobra.",
      "10 páginas y 10 filas: calcula las páginas con `rowCount` y `pageSize`, y muestra tal cual las filas que le pasas.",
      "1 página y 10 filas: sin cargar el resto de filas, la tabla solo conoce una página.",
      "10 páginas y 0 filas: la tabla intentaría recortar `data` por `pageIndex`, y esa página no existe en un array de 10 elementos.",
    ),
    correct: "b",
    explanation:
      "Con `manualPagination: true` la tabla da por hecho que `data` ya es la página actual: no la recorta, y calcula `pageCount = ceil(rowCount / pageSize) = ceil(95 / 10) = 10`. La opción d describe lo que pasaría SIN `manualPagination`: la tabla aplicaría `pageIndex: 3` sobre un array de 10 elementos y quedarían 0 filas (lo comprobamos: pageCount 1 y 0 filas).",
  },
  {
    id: "resp-ceder-entre-lotes",
    kind: "predecir",
    concepts: ["perf.responsividad"],
    difficulty: "trampa",
    prompt:
      "Un clic llega mientras se procesa un informe por lotes. Lo simulamos con un temporizador que representa el clic. ¿Qué imprime?",
    code: code("js", `
const log = [];
const cederPaso = () => new Promise((resolver) => setTimeout(resolver, 0));

async function procesar(items, tam) {
  for (let i = 0; i < items.length; i += tam) {
    log.push("lote " + items.slice(i, i + tam).join("+"));
    await cederPaso();
  }
  log.push("fin");
}

setTimeout(() => log.push("clic"), 0);
procesar([1, 2, 3, 4, 5], 2).then(() => console.log(log.join(" | ")));
log.push("síncrono");
`),
    options: opts(
      "lote 1+2 | síncrono | clic | lote 3+4 | lote 5 | fin",
      "lote 1+2 | síncrono | lote 3+4 | lote 5 | fin | clic",
      "síncrono | lote 1+2 | clic | lote 3+4 | lote 5 | fin",
      "lote 1+2 | lote 3+4 | lote 5 | fin | síncrono | clic",
    ),
    correct: "a",
    explanation:
      "La llamada a `procesar` se ejecuta de forma síncrona hasta su primer `await`, así que `lote 1+2` entra antes que `síncrono`. El temporizador del clic se registró antes que el de `cederPaso`: cuando termina el script, el clic va primero y el lote siguiente después. Cada `await cederPaso()` termina la tarea actual (un `setTimeout`, aunque sea de 0, pone la continuación en una tarea nueva, al final de la cola) y deja que el navegador atienda lo que ha llegado entre lotes: por eso el clic se cuela entre el lote 1 y el lote 2 en vez de esperar a `fin`. Sin el `await` entre lotes todo el bucle sería una sola tarea larga y `clic` saldría el último.",
  },
  {
    id: "resp-dos-estados-con-transicion",
    kind: "opcion",
    concepts: ["perf.responsividad", "react.transiciones"],
    difficulty: "base",
    prompt:
      "Un buscador guarda `texto` (lo que se ve en el campo) y `filtro` (lo que usa la tabla) en dos estados, y en el `onChange` hace `setTexto(valor)` y `startTransition(() => setFiltro(valor))`, con `const [pendiente, startTransition] = useTransition()`. El componente se renderiza registrando `texto`, `filtro` y `pendiente`. Se escribe una «a». ¿Qué renders se registran?",
    options: opts(
      "Uno solo: texto=a filtro=a pendiente=false, porque React agrupa ambos `set`.",
      "Dos: texto=a filtro=a pendiente=false, y luego texto=a filtro=a pendiente=true.",
      "Dos: texto= filtro= pendiente=true, y luego texto=a filtro=a pendiente=false.",
      "Dos: texto=a filtro= pendiente=true, y luego texto=a filtro=a pendiente=false.",
    ),
    correct: "d",
    explanation:
      "`setTexto` es una actualización urgente y se pinta primero: el campo ya muestra «a» mientras `filtro` conserva el valor anterior y `isPending` está a true. La actualización marcada como transición se renderiza después (en segundo plano) y, al confirmarse, `filtro` pasa a «a» y `pendiente` vuelve a false. Lo comprobamos con React 19.3 real (react-dom/client + act): los dos renders registrados son `texto=a filtro= pendiente=true` y `texto=a filtro=a pendiente=false`. Que el campo no vaya con retraso depende de que NO sea él quien está dentro de la transición.",
  },
  {
    id: "resp-diferido-necesita-memo",
    kind: "opcion",
    concepts: ["perf.responsividad", "react.transiciones"],
    difficulty: "trampa",
    prompt:
      "Dos buscadores idénticos reciben `useDeferredValue(consulta)` y se la pasan a `<Lista consulta={diferida} />`. En el primero `Lista` es una función normal; en el segundo, `memo(function Lista…)`. Se teclea una letra. ¿Cuántas veces se renderiza `Lista` en cada uno por esa pulsación?",
    options: opts(
      "1 en ambos: `useDeferredValue` ya evita el render urgente de `Lista`.",
      "2 en el primero (render urgente con el valor viejo y render diferido con el nuevo) y 1 en el segundo (el urgente se salta porque sus props no cambian).",
      "1 en el primero y 2 en el segundo: `memo` añade una comprobación extra.",
      "2 en ambos: `memo` no influye en los renders causados por `useDeferredValue`.",
    ),
    correct: "b",
    explanation:
      "`useDeferredValue` hace dos renders del componente que lo usa: primero con el valor viejo (urgente) y después, en segundo plano, con el nuevo. Sin `memo`, `Lista` se renderiza también en el primero aunque su prop no haya cambiado, y no se gana nada: se paga el render caro dos veces. Con `memo`, el render urgente la salta (la prop diferida sigue valiendo lo mismo) y solo se renderiza en el diferido. Lo medimos con React 19.3: 2 renders por pulsación sin `memo` y 1 con `memo`. La documentación lo avisa y añade que `useDeferredValue` no acelera el render: solo permite que no bloquee las pulsaciones.",
  },
  {
    id: "resp-input-dentro-de-transicion",
    kind: "opcion",
    concepts: ["perf.responsividad", "react.transiciones"],
    difficulty: "trampa",
    prompt:
      "Un compañero «arregla» el buscador envolviendo TODO en una transición: `onChange={(e) => { const v = e.target.value; startTransition(() => setTexto(v)); }}`, con `texto` como valor del input controlado. ¿Qué observamos al ejecutarlo con React 19.3?",
    options: opts(
      "El campo se actualiza igual que antes: el input siempre es urgente y `startTransition` no le afecta.",
      "React lanza un error: un input controlado no puede cambiar dentro de una transición.",
      "En el primer render tras la pulsación el input sigue controlado con el valor ANTERIOR (`texto` vacío, `isPending` a true) y solo después se renderiza con «a»: el campo queda con retraso. La documentación indica que las transiciones no sirven para controlar un input de texto.",
      "El campo se actualiza al instante y la transición solo retrasa el resto de la pantalla, porque React separa el valor del input del estado.",
    ),
    correct: "c",
    explanation:
      "Una transición no es urgente: React atiende primero otras actualizaciones y renderiza esta después. Al escribir, el DOM ya cambió, pero el primer render usa todavía `texto` anterior (el valor controlado del input), de modo que el campo se desfasa. Lo vimos ejecutándolo: los renders registrados fueron `texto= pendiente=true` y `texto=a pendiente=false`. La documentación de `useTransition` lo dice así: «Transition updates can't be used to control text inputs» (el input debe actualizarse de forma síncrona). La solución es la de la pregunta anterior: un estado urgente para el campo y otro, derivado o en transición, para lo que tarda.",
  },
  {
    id: "resp-inp-que-cuenta",
    kind: "opcion",
    concepts: ["perf.responsividad", "perf.web-vitals"],
    difficulty: "base",
    prompt:
      "En una visita corta (menos de 50 interacciones) se miden estas latencias: un clic en «Guardar» tarda 80 ms; una pulsación de tecla en el buscador, 350 ms; un scroll largo, 900 ms; y pasar el ratón sobre un menú (hover), 700 ms. Según web.dev, ¿qué INP tiene la visita y cómo se califica?",
    options: opts(
      "900 ms: el INP es la interacción más lenta de la visita, sea cual sea; mala (más de 500 ms).",
      "Unos 215 ms: el INP es la media de clics y pulsaciones; necesita mejorar.",
      "700 ms: el scroll no cuenta pero el hover sí; mala (más de 500 ms).",
      "350 ms, la pulsación de tecla; necesita mejorar (entre 200 y 500 ms).",
    ),
    correct: "d",
    explanation:
      "Según web.dev, INP solo observa clics del ratón, toques en pantalla y pulsaciones de teclas; el hover y el scroll no se observan. En una página con pocas interacciones el valor es la interacción más larga (con 50 o más se ignora un valor extremo por cada 50), así que aquí es la pulsación de 350 ms. Los umbrales de web.dev, medidos en el percentil 75 de las visitas de campo: bueno hasta 200 ms, malo por encima de 500 ms, y entre ambos «necesita mejorar». La latencia de una interacción suma el retraso de entrada, el tiempo de los handlers y el retraso hasta que se pinta el siguiente fotograma, y es lo que las técnicas de esta lección reducen. Esta lección no mide INP real: el sandbox no tiene un navegador que lo mida.",
  },
  {
    id: "resp-como-ceder-el-hilo",
    kind: "opcion",
    concepts: ["perf.responsividad", "perf.web-vitals"],
    difficulty: "base",
    prompt:
      "Vas a trocear una tarea larga y cederás el hilo entre lotes. La web debe funcionar también en navegadores que no tienen `scheduler.yield()` (web.dev indica que Safari no lo admite). ¿Qué patrón recomienda web.dev?",
    options: opts(
      "Usar `await scheduler.yield()` cuando exista y, si no, una promesa con `setTimeout`: en los navegadores sin soporte se pierde la continuación priorizada, pero sigue cediendo.",
      "Llamar a `navigator.scheduling.isInputPending()` y ceder solo cuando devuelva true; es lo que web.dev recomienda hoy.",
      "Hacer `await Promise.resolve()` entre lotes: ya devuelve el control al navegador.",
      "Usar solo `await scheduler.yield()` sin comprobar nada: web.dev indica que ya funciona en todos los navegadores.",
    ),
    correct: "a",
    explanation:
      "web.dev recomienda comprobar que existan `scheduler` y `scheduler.yield` y, si no, ceder con `setTimeout`: «won't get the prioritized continuation, they will still yield». Con `setTimeout` la continuación va a una tarea nueva, al final de la cola. `isInputPending()` ya no se recomienda («We no longer recommend using this API») porque puede devolver false tras una interacción. Y `await Promise.resolve()` ni siquiera cede: la continuación es una microtarea y se ejecuta antes de que el navegador pinte o atienda un evento (el mismo orden que viste en la lección del event loop). El soporte de `scheduler.yield` cambia con las versiones: compruébalo en la tabla de compatibilidad de MDN antes de decidir.",
  },
  {
    id: "tablas-tipos-del-column-helper",
    kind: "opcion",
    concepts: ["perf.tablas"],
    difficulty: "trampa",
    prompt:
      "Con TypeScript 5.9 y TanStack Table v9 defines un `createColumnHelper<typeof features, Tarea>()` donde `type Tarea = { id: number; titulo: string; prioridad: number }`. ¿Qué dice el compilador de esta línea?",
    code: code("ts", `
const helper = createColumnHelper<typeof features, Tarea>();

const prioridad = helper.accessor("prioridad", {
  header: "Prioridad",
  cell: (info) => info.getValue().toUpperCase(),
});
`),
    options: opts(
      "Nada: `cell` recibe un contexto sin tipar y `getValue()` devuelve `any`.",
      "TS2345: `\"prioridad\"` no es una clave válida de `Tarea` y hay que usar `accessorKey`.",
      "TS2339: `getValue()` devuelve `number` (el tipo de `Tarea[\"prioridad\"]`) y `number` no tiene `toUpperCase`.",
      "Nada en compilación: falla en ejecución porque `toUpperCase` no existe sobre un número.",
    ),
    correct: "c",
    explanation:
      "El helper enlaza el nombre de la propiedad con el tipo de la celda: `accessor(\"prioridad\", …)` hace que `info.getValue()` sea `number`, y llamar a `toUpperCase` en un número da `TS2339: Property 'toUpperCase' does not exist on type 'number'` (lo comprobamos con el compilador 5.9.3 y la librería instalada; con `toFixed(0)` compila sin errores). Una clave inexistente (por ejemplo `\"nombre\"`) daría `TS2345`, no el caso. Los errores de este tipo se descubren al compilar en lugar de dejar una celda rota en producción.",
  },
];
