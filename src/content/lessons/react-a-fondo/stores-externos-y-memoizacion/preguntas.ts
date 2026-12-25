import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

/** Store mínimo que usan varios enunciados. */
const STORE = `
function crearStore(inicial) {
  let estado = inicial;
  const oyentes = new Set();
  return {
    getState: () => estado,
    setState(siguiente) {
      estado = siguiente;
      oyentes.forEach((oyente) => oyente());
    },
    subscribe(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
  };
}
`;

export const preguntas: readonly Question[] = [
  {
    id: "uses-lectura-directa",
    kind: "opcion",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "base",
    prompt:
      "Un componente lee un store externo directamente en el renderizado, sin suscribirse. Tras montarlo, el store cambia con `setState({ n: 1 })` y no hay ningún otro cambio de estado ni de props. ¿Qué muestra?",
    code: code("tsx", `
${STORE}
const store = crearStore({ n: 0 });

function Contador() {
  return <p>{store.getState().n}</p>;
}

// 1. se monta <Contador />
// 2. store.setState({ n: 1 })
`),
    options: opts(
      "<p>0</p>: nada avisa a React de que el store cambió, así que no vuelve a renderizar el componente",
      "<p>1</p>: React vigila las variables que lee el componente al renderizar",
      "<p>1</p>: `setState` del store provoca un nuevo renderizado de toda la aplicación",
      "Un error, porque los componentes no pueden leer datos de fuera de React",
    ),
    correct: "a",
    explanation:
      "React vuelve a renderizar un componente cuando cambia su estado, un contexto que lee o cuando se renderiza su padre: no \"observa\" variables externas. Leer un store mutable directamente en el render muestra una foto que se queda vieja (o aparece de golpe cuando otra cosa provoque un render). Para eso existe `useSyncExternalStore(subscribe, getSnapshot)`: `subscribe` le dice a React cuándo mirar de nuevo. Comprobado con React 19.3: tras `setState({ n: 1 })` el HTML seguía siendo `<p>0</p>`; con el hook, pasó a `<p>1</p>`.",
  },
  {
    id: "uses-snapshot-nuevo",
    kind: "opcion",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "trampa",
    prompt: "El store guarda `{ n: 0 }`. ¿Qué pasa al montar este componente?",
    code: code("tsx", `
function Contador() {
  const estado = useSyncExternalStore(
    store.subscribe,
    () => ({ n: store.getState().n }), // un objeto nuevo en cada llamada
  );
  return <p>{estado.n}</p>;
}
`),
    options: opts(
      "Un `TypeError`: `getSnapshot` solo puede devolver valores primitivos",
      "Funciona, pero renderiza una vez más de lo necesario",
      "Funciona igual que devolver `store.getState()`: React compara el contenido de los objetos",
      "React avisa «The result of getSnapshot should be cached to avoid an infinite loop» y el componente entra en un bucle de renderizados que React corta con «Maximum update depth exceeded»",
    ),
    correct: "d",
    explanation:
      "React compara cada snapshot con el anterior usando `Object.is`. Mientras el store no cambie, `getSnapshot` debe devolver el mismo valor: la documentación pide devolver un snapshot inmutable y, si el dato es mutable, el último snapshot en caché. Un objeto nuevo en cada llamada siempre parece \"cambiado\", así que React re-renderiza sin fin. Comprobado con la build de desarrollo de React 19.3: aparece el aviso citado y después el error «Maximum update depth exceeded». Lo mismo ocurre si `getSnapshot` devuelve un array o un objeto recién creado. Devuelve el propio dato del store o un valor primitivo derivado.",
  },
  {
    id: "uses-inmutable",
    kind: "predecir",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "trampa",
    prompt:
      "React decide si un componente debe re-renderizar comparando el snapshot nuevo con el anterior con `Object.is`. Este store tiene dos formas de cambiar. ¿Qué imprime?",
    code: code("js", `
function crearStore() {
  let estado = { n: 0 };
  return {
    getSnapshot: () => estado,
    mutar() {
      estado.n += 1;
    },
    reemplazar() {
      estado = { n: estado.n + 1 };
    },
  };
}

const store = crearStore();
const foto = store.getSnapshot();
console.log(Object.is(foto, store.getSnapshot()));
store.mutar();
console.log(Object.is(foto, store.getSnapshot()));
store.reemplazar();
console.log(Object.is(foto, store.getSnapshot()));
console.log(foto.n);
`),
    options: opts(
      "true\nfalse\nfalse\n2",
      "true\ntrue\nfalse\n1",
      "true\ntrue\nfalse\n2",
      "true\nfalse\ntrue\n1",
    ),
    correct: "b",
    explanation:
      "Al mutar, `estado` sigue siendo el mismo objeto: `Object.is` da `true` y React concluiría que nada cambió (aunque `foto.n` ahora vale 1, porque `foto` ES el objeto mutado). Al reemplazar se crea un objeto nuevo y `Object.is` da `false`; `foto` conserva su valor 1. Por eso react.dev exige que el snapshot sea inmutable: si el dato es mutable, hay que devolver un snapshot nuevo cuando cambie (y el último, en caché, mientras no cambie).",
  },
  {
    id: "uses-subscribe-inline",
    kind: "opcion",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "trampa",
    prompt:
      "Este componente se monta y después el usuario pulsa dos veces el botón, que solo cambia un estado local. `store.subscribe` cuenta cuántas veces se le llama. ¿Cuántas llamadas hay en total?",
    code: code("tsx", `
function Contador() {
  const [, forzar] = useState(0);
  const estado = useSyncExternalStore(
    (oyente) => store.subscribe(oyente), // una función nueva en cada render
    store.getState,
  );
  return <button onClick={() => forzar((x) => x + 1)}>{estado.n}</button>;
}
`),
    options: opts(
      "1: React se suscribe al montar y mantiene esa suscripción hasta desmontar",
      "2: una por cada pulsación",
      "3: una al montar y una por cada re-render, porque `subscribe` cambia de identidad en cada renderizado",
      "0: React solo se suscribe cuando el store cambia por primera vez",
    ),
    correct: "c",
    explanation:
      "Según react.dev, si se pasa una función `subscribe` distinta en un re-render, React se vuelve a suscribir con la nueva (y cancela la anterior). Una flecha definida dentro del componente es distinta en cada render, así que cada pulsación genera una cancelación y una suscripción. Con `store.subscribe` (declarado fuera del componente) hay una sola llamada. Si `subscribe` depende de props, `useCallback` con sus dependencias es la alternativa que propone la documentación. Comprobado con React 19.3: 3 llamadas con la flecha, 1 con la función estable.",
  },
  {
    id: "uses-selector-primitivo",
    kind: "opcion",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "base",
    prompt:
      "El store guarda `{ a: 0, b: 0 }` y se reemplaza por un objeto nuevo en cada cambio. Este componente solo lee `a`. Se monta, después cambia solo `b`, y después cambia `a`. ¿Cuántos renderizados lleva el componente tras cada paso?",
    code: code("tsx", `
function SoloA() {
  const a = useSyncExternalStore(
    store.subscribe,
    () => store.getState().a, // un valor primitivo
  );
  return <p>{a}</p>;
}
`),
    options: opts(
      "1 al montar, 1 tras cambiar b (no se renderiza), 2 tras cambiar a",
      "1 al montar, 2 tras cambiar b, 3 tras cambiar a",
      "1 al montar, 1 tras cambiar b, 1 tras cambiar a: el store no vuelve a renderizar nunca",
      "0 al montar, 1 tras cambiar b, 2 tras cambiar a",
    ),
    correct: "a",
    explanation:
      "Cuando el store avisa, React llama a `getSnapshot` y compara con `Object.is`: para `a` el valor sigue siendo 0 tras cambiar `b`, así que no re-renderiza; cuando cambia `a`, sí. Elegir un valor primitivo dentro de `getSnapshot` (un \"selector\") es la forma barata de suscribirse solo a lo que se usa. Cuidado: un selector que devuelve un objeto o un array nuevos cae en el problema de la pregunta anterior. Comprobado con React 19.3: 1, 1 y 2 renderizados.",
  },
  {
    id: "uses-servidor",
    kind: "opcion",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "base",
    prompt: "¿Qué ocurre al renderizar este componente en el servidor con `renderToString`?",
    code: code("tsx", `
function Contador() {
  const estado = useSyncExternalStore(store.subscribe, store.getState);
  return <p>{estado.n}</p>;
}

renderToString(<Contador />);
`),
    options: opts(
      "Devuelve `<p>0</p>` (o el valor actual): en el servidor se usa `getSnapshot`",
      "Lanza un error: «Missing getServerSnapshot, which is required for server-rendered content»",
      "Devuelve `<p></p>` y el cliente rellena el valor al hidratar",
      "Se queda esperando a que el store notifique su primer cambio",
    ),
    correct: "b",
    explanation:
      "El tercer argumento, `getServerSnapshot`, solo se usa al renderizar en el servidor y al hidratar; react.dev avisa de que si se omite, renderizar en el servidor lanza un error. Debe devolver el mismo dato en el servidor y en el cliente (normalmente serializado), para que la hidratación coincida. Con el tercer argumento (por ejemplo `store.getState` si el store ya tiene el dato inicial) el mismo componente da `<p>7</p>`. Comprobado con React 19.3: sin él, `renderToString` lanzó el error citado; con él, devolvió el HTML.",
  },
  {
    id: "uses-tearing",
    kind: "predecir",
    concepts: ["react.usesyncexternalstore"],
    difficulty: "trampa",
    prompt:
      "Modelo (no es React, solo la idea del «tearing»): un renderizado concurrente puede pausarse a mitad de camino para dejar paso al navegador, y mientras tanto un clic cambia el store. Un generador representa ese renderizado con una pausa. ¿Qué imprime?",
    code: code("js", `
let usuario = "Ana";
const pantalla = [];

function* renderConPausa() {
  pantalla.push("Cabecera: " + usuario);
  yield; // React cede el control al navegador
  pantalla.push("Pie: " + usuario);
}

const render = renderConPausa();
render.next();
usuario = "Beto"; // un clic cambia el store durante la pausa
render.next();
console.log(pantalla.join("\\n"));
`),
    options: opts(
      "Cabecera: Ana\nPie: Ana",
      "Cabecera: Beto\nPie: Beto",
      "Cabecera: Ana\nPie: Beto",
      "Cabecera: Beto\nPie: Ana",
    ),
    correct: "c",
    explanation:
      "La cabecera se pintó con el valor viejo y el pie con el nuevo: la misma pantalla muestra dos valores del mismo dato. Es el «tearing» tal como lo define el grupo de trabajo de React 18: una interfaz que muestra varios valores para el mismo estado, posible porque el renderizado concurrente cede el control. `useSyncExternalStore` fuerza lecturas coherentes: si el store cambia durante una actualización no bloqueante, React vuelve a llamar a `getSnapshot` antes de aplicar los cambios al DOM y, si el valor difiere, reinicia la actualización como bloqueante, para que todos los componentes en pantalla reflejen la misma versión del store.",
  },
  {
    id: "memo-objeto-inline",
    kind: "opcion",
    concepts: ["react.memo"],
    difficulty: "trampa",
    prompt:
      "`Fila` está envuelta en `memo`. Se monta `Padre` y el usuario pulsa una vez el botón (que solo cambia el estado de `Padre`). ¿Cuántas veces se ha ejecutado el cuerpo de `Fila` en total?",
    code: code("tsx", `
const Fila = memo(function Fila({ opciones }: { opciones: { color: string } }) {
  console.log("render Fila");
  return <li style={{ color: opciones.color }}>fila</li>;
});

function Padre() {
  const [veces, setVeces] = useState(0);
  return (
    <div>
      <button onClick={() => setVeces(veces + 1)}>{veces}</button>
      <Fila opciones={{ color: "rojo" }} />
    </div>
  );
}
`),
    options: opts(
      "1: `memo` evita el segundo render porque `opciones` tiene el mismo contenido",
      "3: `memo` solo funciona si `Padre` no cambia de estado",
      "1, porque React no ejecuta dos veces una función pura",
      "2: `{ color: \"rojo\" }` es un objeto nuevo en cada render de `Padre`, y `memo` compara con `Object.is`",
    ),
    correct: "d",
    explanation:
      "`memo` compara cada prop con `Object.is`: dos objetos con el mismo contenido pero distinta identidad no son iguales (`Object.is({}, {})` es `false`). El literal `{ color: \"rojo\" }` crea un objeto nuevo en cada render de `Padre`, así que `Fila` se vuelve a renderizar. Como dice react.dev, `memo` es inútil si las props son siempre distintas. Opciones: pasar valores primitivos (`color=\"rojo\"`), declarar el objeto fuera del componente si es constante, o memoizar el objeto con `useMemo`. Comprobado con React 19.3: 2 renderizados con el literal; 1 con el objeto memoizado.",
  },
  {
    id: "memo-callback",
    kind: "opcion",
    concepts: ["react.memo"],
    difficulty: "trampa",
    prompt:
      "Tres hijos reciben el mismo tipo de callback. `A` y `B` están envueltos en `memo`; `C` no. Se monta `Padre` y el usuario pulsa una vez el botón (cambia un estado local de `Padre`). ¿Qué hijos vuelven a ejecutar su render?",
    code: code("tsx", `
const A = memo(function A({ onPick }: Props) { return <button onClick={onPick}>A</button>; });
const B = memo(function B({ onPick }: Props) { return <button onClick={onPick}>B</button>; });
function C({ onPick }: Props) { return <button onClick={onPick}>C</button>; }

function Padre() {
  const [veces, setVeces] = useState(0);
  const estable = useCallback(() => {}, []);
  return (
    <div>
      <button onClick={() => setVeces(veces + 1)}>{veces}</button>
      <A onPick={() => {}} />
      <B onPick={estable} />
      <C onPick={estable} />
    </div>
  );
}
`),
    options: opts(
      "A y C: `A` recibe una función nueva en cada render, y `C` no está memoizado",
      "Solo A",
      "A, B y C: cuando el padre se renderiza, todos sus hijos se renderizan",
      "Solo C",
    ),
    correct: "a",
    explanation:
      "`useCallback` y `memo` solo funcionan juntos. `B` es la única combinación completa: `memo` + una función de identidad estable. `A` está memoizado, pero su función es nueva en cada render, así que `memo` ve una prop distinta. `C` recibe una función estable, pero sin `memo` se vuelve a renderizar siempre que se renderiza su padre: `useCallback` no impide que el hijo se renderice. react.dev lo resume: `useCallback` no evita crear la función, solo devuelve la guardada; y solo aporta cuando se pasa a un componente en `memo` o cuando es dependencia de otro hook. Comprobado con React 19.3.",
  },
  {
    id: "memo-contexto",
    kind: "opcion",
    concepts: ["react.memo"],
    difficulty: "base",
    prompt:
      "`Hijo` está en `memo`, no recibe props y lee un contexto con `useContext`. El proveedor cambia el valor del contexto. ¿Se vuelve a renderizar `Hijo`?",
    code: code("tsx", `
const Hijo = memo(function Hijo() {
  const valor = useContext(Ctx);
  return <p>{valor}</p>;
});

function App() {
  const [valor, setValor] = useState(0);
  return (
    <Ctx value={valor}>
      <button onClick={() => setValor(valor + 1)}>+</button>
      <Hijo />
    </Ctx>
  );
}
`),
    options: opts(
      "No: sin props nuevas, `memo` impide cualquier renderizado",
      "Sí: `memo` no impide el renderizado cuando cambia un contexto que el componente usa (ni cuando cambia su propio estado)",
      "Solo si pasas un segundo argumento `arePropsEqual` que devuelva `false`",
      "No se vuelve a renderizar, pero muestra el valor del contexto anterior",
    ),
    correct: "b",
    explanation:
      "`memo` solo compara props. react.dev lo dice así: un componente memoizado se vuelve a renderizar cuando cambia su propio estado o un contexto que usa. Por eso `memo` no sirve para cortar la propagación de un contexto que cambia a menudo (para eso hay que separar contextos o usar otras técnicas, tema de la lección de Context). Comprobado con React 19.3: el hijo se ejecutó con el valor 0 y de nuevo con el 1.",
  },
  {
    id: "memo-deps-modelo",
    kind: "predecir",
    concepts: ["react.memo"],
    difficulty: "trampa",
    prompt:
      "Modelo de cómo `useMemo` decide si recalcula: compara cada dependencia con la anterior mediante `Object.is`. ¿Cuántas veces se ejecuta `calcular`?",
    code: code("js", `
function crearMemo() {
  let anteriores;
  let valor;
  return (calcular, deps) => {
    const igual =
      anteriores &&
      deps.length === anteriores.length &&
      deps.every((dep, i) => Object.is(dep, anteriores[i]));
    if (!igual) {
      anteriores = deps;
      valor = calcular();
    }
    return valor;
  };
}

let llamadas = 0;
const calcular = () => ++llamadas;
const memo = crearMemo();
const config = { tema: "oscuro" };

memo(calcular, [config]);
memo(calcular, [config]);
memo(calcular, [{ tema: "oscuro" }]);
memo(calcular, [{ tema: "oscuro" }]);
memo(calcular, [NaN]);
memo(calcular, [NaN]);
console.log(llamadas);
`),
    options: opts(
      "2",
      "3",
      "4",
      "6",
    ),
    correct: "c",
    explanation:
      "Primera llamada: no hay dependencias anteriores, se calcula (1). Segunda: misma referencia `config`, se reutiliza. Tercera y cuarta: objetos nuevos con el mismo contenido, pero `Object.is` los distingue de los anteriores, así que se recalcula dos veces (2 y 3). Quinta: `NaN` frente a un objeto, se recalcula (4). Sexta: `Object.is(NaN, NaN)` es `true` (a diferencia de `NaN === NaN`), se reutiliza. Total: 4. Es la misma regla que usan `memo`, `useMemo`, `useCallback` y las dependencias de los efectos: identidad, no contenido.",
  },
];
