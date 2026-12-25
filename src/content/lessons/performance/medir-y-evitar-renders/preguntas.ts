import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "perf-predecir-object-is-props",
    kind: "predecir",
    concepts: ["perf.memo"],
    difficulty: "base",
    prompt:
      "`memo` compara cada prop con la del render anterior usando `Object.is`. Este código aplica esa misma comparación a dos juegos de props que un padre habría generado en dos renders. ¿Qué imprime?",
    code: code("js", `
const rows = [1, 2, 3];
const antes = { rows, onPick: () => {}, titulo: "Lista" };
const despues = { rows, onPick: () => {}, titulo: "Lista" };

const distintas = Object.keys(antes).filter((k) => !Object.is(antes[k], despues[k]));
console.log(distintas.join(","));
console.log(Object.is(rows, rows.filter(() => true)));
console.log(Object.is(rows, rows));
`),
    options: opts(
      "rows,onPick\nfalse\ntrue",
      "onPick\ntrue\ntrue",
      "onPick\nfalse\ntrue",
      "rows,onPick\ntrue\ntrue",
    ),
    correct: "c",
    explanation:
      "`rows` es la misma referencia en los dos juegos de props, así que `Object.is` dice que no cambió. `onPick` es una función distinta en cada juego (dos expresiones `() => {}` crean dos funciones), igual que ocurriría con una función definida dentro del render del padre. `rows.filter(() => true)` tiene los mismos elementos pero es un array nuevo, y `Object.is` compara referencias, no contenido. Por eso la documentación de `memo` avisa de que un objeto o una función creados al renderizar rompen la memoización.",
  },
  {
    id: "perf-predecir-memo-simulado",
    kind: "predecir",
    concepts: ["perf.memo"],
    difficulty: "trampa",
    prompt:
      "Una versión simplificada de `memo` (solo recuerda las últimas props, como hace React) envuelve un componente. ¿Qué imprime la secuencia de llamadas? (El número es cuántas veces se ha ejecutado el componente de verdad tras cada llamada.)",
    code: code("js", `
function memoizar(componente) {
  let ultimas = null;
  let ultimo;
  return (props) => {
    const claves = Object.keys(props);
    const igual =
      ultimas !== null &&
      claves.length === Object.keys(ultimas).length &&
      claves.every((k) => Object.is(props[k], ultimas[k]));
    if (igual) return ultimo;
    ultimas = props;
    ultimo = componente(props);
    return ultimo;
  };
}

let llamadas = 0;
const Lista = memoizar(({ items }) => {
  llamadas++;
  return items.length;
});

const items = [1, 2];
const cuentas = [];
Lista({ items });
cuentas.push(llamadas);
Lista({ items });
cuentas.push(llamadas);
Lista({ items: [1, 2] });
cuentas.push(llamadas);
Lista({ items });
cuentas.push(llamadas);
Lista({ items });
cuentas.push(llamadas);
console.log(cuentas.join(","));
`),
    options: opts("1,1,2,3,3", "1,1,2,2,2", "1,1,1,1,1", "1,2,3,4,5"),
    correct: "a",
    explanation:
      "Primera llamada: se ejecuta (1). Segunda: mismo array, se salta (1). Tercera: `[1, 2]` es un array nuevo, se ejecuta (2) y pasa a ser las «últimas props». Cuarta: vuelve `items`, que ya no es el array guardado, así que se ejecuta otra vez (3). Quinta: mismo `items` que la cuarta, se salta (3). La memoización recuerda solo el render anterior, no todos, y un valor nuevo que parece igual cuenta como cambio. Es un modelo simplificado de `memo`; la regla de comparación (`Object.is` prop a prop) es la que documenta React.",
  },
  {
    id: "perf-predecir-render-recursivo",
    kind: "predecir",
    concepts: ["perf.memo", "perf.medir"],
    difficulty: "base",
    prompt:
      "Modelo simplificado del renderizado: cuando cambia el estado de un componente, se ejecuta ese componente y, recursivamente, todos los que devuelve. Aquí, primero cambia el estado de `Buscador` y después el de `App`. ¿Qué componentes se ejecutan en cada caso?",
    code: code("js", `
const llamadas = [];
function Hoja() { llamadas.push("Hoja"); return []; }
function Tabla() { llamadas.push("Tabla"); return [Hoja]; }
function Buscador() { llamadas.push("Buscador"); return []; }
function App() { llamadas.push("App"); return [Buscador, Tabla]; }

function renderizar(componente) {
  for (const hijo of componente()) renderizar(hijo);
}

renderizar(Buscador); // cambia el estado de Buscador
console.log(llamadas.join(","));
llamadas.length = 0;
renderizar(App); // cambia el estado de App
console.log(llamadas.join(","));
`),
    options: opts(
      "App,Buscador\nApp,Buscador,Tabla,Hoja",
      "Buscador\nBuscador,Tabla",
      "Buscador,Tabla,Hoja\nApp,Buscador,Tabla,Hoja",
      "Buscador\nApp,Buscador,Tabla,Hoja",
    ),
    correct: "d",
    explanation:
      "Un re-render empieza en el componente cuyo estado cambió y baja por todo lo que cuelga de él: no sube a los padres ni afecta a los hermanos. Si cambia `Buscador`, solo se ejecuta `Buscador`. Si cambia `App`, se ejecuta `App` y recursivamente `Buscador`, `Tabla` y `Hoja`, aunque `Tabla` no dependa de nada que cambiara. Es lo que dice la guía «Render and Commit» de react.dev: el proceso es recursivo y el comportamiento por defecto no es óptimo si el componente actualizado está muy arriba del árbol. Aquí no hay `memo` ni `children`; es el modelo de partida.",
  },
  {
    id: "perf-estado-arriba-cuenta",
    kind: "opcion",
    concepts: ["perf.memo", "perf.medir"],
    difficulty: "base",
    prompt:
      "Este componente se monta y el usuario escribe dos veces en el input (dos eventos `change`). `Tabla` es una función normal, sin `memo`, que no usa `q`. ¿Cuántas veces se ha ejecutado la función `Tabla` en total?",
    code: code("tsx", `
function Tabla({ rows }: { rows: string[] }) {
  return <ul>{rows.map((r) => <li key={r}>{r}</li>)}</ul>;
}

export function Catalogo({ rows }: { rows: string[] }) {
  const [q, setQ] = useState("");
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} />
      <Tabla rows={rows} />
    </div>
  );
}
`),
    options: opts(
      "1 vez: React ve que `rows` no cambió y no vuelve a ejecutarla",
      "3 veces: el montaje y una por cada cambio del estado `q`",
      "2 veces: el montaje y una más cuando termina de escribir",
      "6 veces: el input y la tabla se ejecutan dos veces por cambio",
    ),
    correct: "b",
    explanation:
      "Cada `setQ` programa un render de `Catalogo` y, como `Tabla` es hija suya y no está memoizada, se ejecuta de nuevo aunque sus props no hayan cambiado: 1 (montaje) + 2 (una por cambio) = 3. React no compara props por su cuenta; esa comparación solo existe si envuelves el componente en `memo`. Comprobado ejecutando React 19.3 con un DOM simulado (sin StrictMode). El DOM sí se queda igual (el commit solo toca lo que difiere), pero el trabajo de ejecutar `Tabla` ya se hizo.",
  },
  {
    id: "perf-children-composicion",
    kind: "opcion",
    concepts: ["perf.memo"],
    difficulty: "trampa",
    prompt:
      "Misma situación, pero ahora el estado vive en un envoltorio que recibe la tabla como `children`. Tras montar y escribir dos veces, ¿cuántas veces se ha ejecutado `Tabla` (sin `memo`)?",
    code: code("tsx", `
function Envoltorio({ children }: { children: React.ReactNode }) {
  const [q, setQ] = useState("");
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} />
      {children}
    </div>
  );
}

export function Catalogo({ rows }: { rows: string[] }) {
  return (
    <Envoltorio>
      <Tabla rows={rows} />
    </Envoltorio>
  );
}
`),
    options: opts(
      "3 veces: cualquier componente que cuelgue de `Envoltorio` se ejecuta con su estado",
      "2 veces: el montaje y una más al final",
      "0 veces: `children` nunca se ejecuta",
      "1 vez: el elemento `<Tabla />` lo crea `Catalogo`, que no se re-renderiza, así que `Envoltorio` recibe el mismo elemento y React no vuelve a ejecutarlo",
    ),
    correct: "d",
    explanation:
      "El elemento `<Tabla rows={rows} />` se crea al ejecutar `Catalogo`, no `Envoltorio`. Cuando cambia el estado de `Envoltorio`, `Catalogo` no se ejecuta, así que `children` es exactamente el mismo objeto que en el render anterior y React lo reutiliza sin llamar otra vez a `Tabla`. Es una de las recomendaciones de la documentación de `memo`: aceptar JSX como `children` para que las actualizaciones de estado del envoltorio no re-rendericen a sus hijos. Comprobado con React 19.3: una sola ejecución.",
  },
  {
    id: "perf-memo-props-inestables",
    kind: "opcion",
    concepts: ["perf.memo"],
    difficulty: "trampa",
    prompt:
      "`Lista` está envuelta en `memo`. El usuario pulsa dos veces el botón del contador. ¿Cuántas veces se ha ejecutado `Lista` en total (contando el montaje)?",
    code: code("tsx", `
const Lista = memo(function Lista({ items }: { items: Producto[] }) {
  return <ul>{items.map((p) => <li key={p.id}>{p.nombre}</li>)}</ul>;
});

export function Pantalla({ productos }: { productos: Producto[] }) {
  const [clics, setClics] = useState(0);
  const baratos = productos.filter((p) => p.precio < 50);
  return (
    <>
      <button onClick={() => setClics(clics + 1)}>{clics}</button>
      <Lista items={baratos} />
    </>
  );
}
`),
    options: opts(
      "3 veces: `filter` devuelve un array nuevo en cada render y `memo` lo ve como una prop distinta",
      "1 vez: `memo` solo mira los valores de los elementos del array",
      "1 vez: `memo` compara en profundidad el contenido de las props",
      "2 veces: `memo` se salta el primer cambio y después deja de funcionar",
    ),
    correct: "a",
    explanation:
      "`memo` compara cada prop con `Object.is`, es decir, por referencia. `productos.filter(...)` crea un array nuevo en cada render de `Pantalla`, aunque contenga los mismos productos, así que `items` siempre es «distinta» y `memo` no salta nada: 1 + 2 = 3. Se arregla estabilizando el valor (`useMemo(() => productos.filter(...), [productos])`) o evitando pasarlo. La documentación lo resume así: basta un único valor «siempre nuevo» para romper la memoización de un componente entero. Comprobado con React 19.3.",
  },
  {
    id: "perf-memo-estado-propio",
    kind: "opcion",
    concepts: ["perf.memo"],
    difficulty: "trampa",
    prompt:
      "`Favorito` está envuelto en `memo` y no recibe props. El usuario hace clic en su propio botón, que cambia su estado. ¿Se vuelve a ejecutar?",
    code: code("tsx", `
const Favorito = memo(function Favorito() {
  const [activo, setActivo] = useState(false);
  return <button onClick={() => setActivo(!activo)}>{activo ? "★" : "☆"}</button>;
});
`),
    options: opts(
      "No: `memo` hace que el componente no se vuelva a ejecutar mientras sus props no cambien, y no tiene props",
      "No, pero el DOM se actualiza igualmente porque React compara el resultado",
      "Sí: `memo` solo compara las props que llegan del padre; el cambio de su propio estado (o de un contexto que use) siempre provoca un render",
      "Solo si además se re-renderiza el padre",
    ),
    correct: "c",
    explanation:
      "La documentación de `memo` es explícita: incluso con `memo`, el componente se vuelve a renderizar si cambia su propio estado o un contexto que usa. La memoización solo se refiere a las props que le pasa el padre. Si el botón no pudiera cambiar al hacer clic, el componente no sería interactivo. Comprobado con React 19.3: el cuerpo se ejecuta otra vez tras el clic (y también cuando cambia el valor de un contexto que lee).",
  },
  {
    id: "perf-profiler-fases-produccion",
    kind: "opcion",
    concepts: ["perf.medir"],
    difficulty: "trampa",
    prompt:
      "Envuelves un contador con estado propio en `<Profiler id=\"C\" onRender={onRender}>` y `onRender` anota `id:phase`. Tras montar y hacer dos clics en el contador, en desarrollo, ¿qué se anota? Y si lo llevas a una build de producción estándar, ¿qué esperarías?",
    code: code("tsx", `
const onRender = (id, phase) => registro.push(id + ":" + phase);

<Profiler id="C" onRender={onRender}>
  <Contador />
</Profiler>
`),
    options: opts(
      "C:mount, C:mount, C:mount; y en producción sigue anotando igual",
      "C:mount, C:update, C:update; y en producción el `Profiler` está desactivado por defecto: hace falta la build de profiling de React",
      "C:update, C:update (el montaje no cuenta); y en producción anota lo mismo",
      "C:mount, C:update, C:update; y en producción anota lo mismo pero con más datos",
    ),
    correct: "b",
    explanation:
      "`phase` vale `\"mount\"` la primera vez que se monta el árbol perfilado y `\"update\"` cuando se vuelve a renderizar por cambios de props, estado o hooks (también existe `\"nested-update\"`). El primer resultado está comprobado ejecutando React 19.3. Sobre producción, la referencia de `<Profiler>` dice que el perfilado añade sobrecarga y por eso está desactivado en la build de producción por defecto; para medir en producción hay que usar la build especial con profiling (`react-dom/profiling`). En este sandbox no se mide rendimiento real del navegador: solo se cuentan fases y se comprueba que las duraciones son números.",
  },
  {
    id: "perf-strictmode-contador",
    kind: "opcion",
    concepts: ["perf.medir"],
    difficulty: "trampa",
    prompt:
      "Un compañero cuenta renders con un contador dentro del cuerpo del componente, en desarrollo y con `<StrictMode>`. Monta un componente sin estado y ve el número 2 en vez de 1. ¿Cuál es la explicación y qué implica para medir?",
    code: code("tsx", `
let renders = 0;
function Tabla() {
  renders++; // solo para este experimento
  return <p>tabla</p>;
}

createRoot(el).render(<StrictMode><Tabla /></StrictMode>);
`),
    options: opts(
      "Hay un bug: React ejecuta cada componente dos veces siempre, también en producción",
      "El componente se montó dos veces en el DOM",
      "En desarrollo, StrictMode ejecuta el cuerpo de cada componente dos veces para ayudar a detectar impurezas; el número absoluto no sirve, y los tiempos deben medirse en una build de producción",
      "El navegador ejecuta el script dos veces al recargar",
    ),
    correct: "c",
    explanation:
      "Con StrictMode en desarrollo React vuelve a ejecutar los cuerpos de los componentes para detectar impurezas, y la documentación de `useMemo` lo usa precisamente como motivo para medir en una build de producción (con Strict Mode activado, cada componente se renderiza dos veces). Comprobado con React 19.3: sin StrictMode el contador marca 1, con StrictMode marca 2. Un contador mutable en el render es además una impureza: vale para un experimento, no para dejarlo en el código.",
  },
  {
    id: "perf-devtools-grabar",
    kind: "opcion",
    concepts: ["perf.medir"],
    difficulty: "base",
    prompt:
      "Vas a grabar en el panel Performance de Chrome DevTools el trompicón al escribir en el buscador. ¿Qué preparación recomienda la documentación de Chrome DevTools?",
    options: opts(
      "Abrir una ventana de incógnito (sin extensiones que añadan ruido) y activar la ralentización de CPU (por ejemplo 4x) para aproximar un móvil; grabar unos segundos y parar",
      "Dejar la CPU sin ralentizar, porque tu máquina es la referencia de lo que ve el usuario",
      "Grabar solo con el código minificado para que las funciones tengan nombres cortos",
      "Desactivar las capturas de pantalla para que no afecten a las medidas",
    ),
    correct: "a",
    explanation:
      "La guía «Analyze runtime performance» de Chrome recomienda abrir Chrome en modo incógnito para partir de un estado limpio, mantener las capturas de pantalla activadas y configurar la CPU con una ralentización de 4x para aproximar un móvil; después, grabar unos segundos y detener. React coincide en el motivo: tu máquina probablemente es más rápida que la de tus usuarios. El panel muestra un gráfico de llamas de la actividad del hilo principal, con avisos de tareas largas. La documentación de React describe además unas «pistas de rendimiento de React» (pistas Scheduler y Components) que aparecen en ese mismo panel.",
  },
  {
    id: "perf-compiler-y-memo",
    kind: "opcion",
    concepts: ["perf.memo"],
    difficulty: "base",
    prompt:
      "Tu equipo evalúa React Compiler. ¿Qué afirmación coincide con la documentación de React?",
    options: opts(
      "Es obligatorio desde React 19: sin él `memo` deja de funcionar",
      "Con él ya no hace falta medir, porque memoiza todo automáticamente",
      "Convierte cualquier código en rápido, incluso si rompe las Reglas de React",
      "Es opcional y se integra en la herramienta de compilación; en código nuevo se confía en él y se reserva `useMemo`/`useCallback` para control preciso, y en código existente se puede dejar la memoización que ya hay",
    ),
    correct: "d",
    explanation:
      "La introducción oficial dice que React Compiler es una herramienta de compilación (hoy, opcional) que memoiza automáticamente componentes, hooks y valores, y que depende de que el código siga las Reglas de React. Para código nuevo recomienda apoyarse en el compilador y usar `useMemo`/`useCallback` solo donde haga falta control preciso (por ejemplo, un valor memoizado como dependencia de un efecto); en código existente, dejar la memoización o quitarla con pruebas cuidadosas. La página de `memo` añade que con el compilador normalmente no necesitas `React.memo`. Nada de esto sustituye a medir: el compilador no te dice si tu problema es de renders.",
  },
];
