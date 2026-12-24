import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rc-dispatch-snapshot",
    kind: "opcion",
    concepts: ["react.usereducer"],
    difficulty: "base",
    prompt:
      "El contador arranca en 0 y el reducer suma 1 por cada acción. Haces clic una vez. ¿Qué escribe la consola y qué muestra el botón cuando termina el clic?",
    code: code("tsx", `
function Contador() {
  const [n, dispatch] = useReducer(
    (state: number, action: { type: "inc" }) => state + 1,
    0,
  );

  function handleClick() {
    console.log(n);
    dispatch({ type: "inc" });
    console.log(n);
  }

  return <button onClick={handleClick}>{n}</button>;
}
`),
    options: opts(
      "Consola: 0 y 1. Botón: 1",
      "Consola: 0 y 0. Botón: 1",
      "Consola: 1 y 1. Botón: 1",
      "Consola: 0 y 0. Botón: 0 hasta el siguiente clic",
    ),
    correct: "b",
    explanation:
      "El estado es una instantánea: `n` vale 0 durante todo este render y `dispatch` solo pide otro render con el estado siguiente. Los dos `console.log` ven 0 y, cuando termina el manejador, React renderiza con 1 y el botón lo muestra. Si necesitas el valor siguiente dentro del manejador, calcúlalo tú llamando al reducer (es una función pura). Comprobado con React 19.3 y un DOM simulado.",
  },
  {
    id: "rc-reducer-mutacion",
    kind: "predecir",
    concepts: ["react.usereducer"],
    difficulty: "trampa",
    prompt:
      "React decide si hay algo que mostrar comparando el estado anterior y el siguiente con `Object.is`. Dos reducers hacen lo mismo con dos estilos distintos. ¿Qué imprime este código?",
    code: code("js", `
function mutante(state, action) {
  state.items.push(action.item);
  return state;
}

function puro(state, action) {
  return { ...state, items: [...state.items, action.item] };
}

const a0 = { items: [] };
const a1 = mutante(a0, { item: "pan" });
console.log(Object.is(a0, a1));
console.log(a0.items.length);

const b0 = { items: [] };
const b1 = puro(b0, { item: "pan" });
console.log(Object.is(b0, b1));
console.log(b0.items.length);
`),
    options: opts(
      "false\n1\nfalse\n0",
      "true\n0\nfalse\n0",
      "true\n1\ntrue\n1",
      "true\n1\nfalse\n0",
    ),
    correct: "d",
    explanation:
      "El reducer mutante modifica el estado que recibió y devuelve ese mismo objeto: `Object.is(a0, a1)` es `true` y `a0` ya contiene el pan. Para React, \"mismo objeto\" significa \"no ha cambiado nada\", así que descartaría la actualización. El reducer puro devuelve un objeto nuevo y deja intacto el anterior (`b0.items.length` sigue en 0).",
  },
  {
    id: "rc-reducer-reduce",
    kind: "predecir",
    concepts: ["react.usereducer"],
    difficulty: "base",
    prompt:
      "Un reducer es, en el fondo, la función que le pasarías a `Array.prototype.reduce`. ¿Qué imprime este código?",
    code: code("js", `
function reducer(total, action) {
  switch (action.type) {
    case "added":
      return total + action.qty;
    case "removed":
      return total - action.qty;
    case "cleared":
      return 0;
    default:
      throw new Error("Acción desconocida: " + action.type);
  }
}

const actions = [
  { type: "added", qty: 3 },
  { type: "added", qty: 2 },
  { type: "removed", qty: 1 },
  { type: "cleared" },
  { type: "added", qty: 4 },
];

const states = actions.reduce((acc, a) => [...acc, reducer(acc[acc.length - 1], a)], [0]);
console.log(states.join(","));

try {
  reducer(4, { type: "oops" });
} catch (e) {
  console.log(e.message);
}
`),
    options: opts(
      "0,3,5,4,0,4\nAcción desconocida: oops",
      "3,5,4,0,4\nAcción desconocida: oops",
      "0,3,5,4,0,4\nundefined",
      "0,3,5,4,4,8\nAcción desconocida: oops",
    ),
    correct: "a",
    explanation:
      "Cada acción se aplica al estado que dejó la anterior: 0 → 3 → 5 → 4 → 0 (`cleared` ignora el estado previo) → 4. El primer elemento es el estado inicial, por eso salen seis valores. La acción desconocida entra por el `default`, que lanza un error con su `type`: es la forma recomendada por la documentación para no devolver `undefined` en silencio.",
  },
  {
    id: "rc-split-contexts",
    kind: "opcion",
    concepts: ["react.context", "react.usereducer"],
    difficulty: "trampa",
    prompt:
      "Un `CarritoProvider` usa `useReducer` y publica el estado en `EstadoContext` y el `dispatch` en `DispatchContext`. Recibe `children` desde fuera. `BotonAgregar` solo lee `DispatchContext`; `Insignia` solo lee `EstadoContext`. Al hacer clic en `BotonAgregar` se despacha una acción que cambia el estado. ¿Qué componentes se vuelven a renderizar?",
    code: code("tsx", `
function CarritoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(carritoReducer, carritoVacio);
  return (
    <EstadoContext value={state}>
      <DispatchContext value={dispatch}>{children}</DispatchContext>
    </EstadoContext>
  );
}

// En la página:
<CarritoProvider>
  <Insignia />
  <BotonAgregar />
</CarritoProvider>
`),
    options: opts(
      "Todos los descendientes del provider, porque cambió el estado",
      "Ninguno: cambiar el valor de un contexto nunca vuelve a renderizar a nadie",
      "`CarritoProvider` e `Insignia`; `BotonAgregar` no, porque su contexto no cambió y los `children` son los mismos elementos de antes",
      "Solo `BotonAgregar`, que es quien despachó",
    ),
    correct: "c",
    explanation:
      "Se renderiza el componente que tiene el estado (`CarritoProvider`) y los que leen el contexto cuyo valor cambió (`Insignia`). `BotonAgregar` solo lee el contexto de `dispatch`, que mantiene la misma identidad, y llega como `children`: son los mismos elementos que creó la página, así que React no vuelve a llamarlo. Comprobado con React 19.3: con un único contexto `{ state, dispatch }` se renderizarían los dos lectores.",
  },
  {
    id: "rc-mutacion-pantalla",
    kind: "opcion",
    concepts: ["react.usereducer"],
    difficulty: "trampa",
    prompt:
      "Este reducer muta el estado y lo devuelve. Haces clic dos veces en el botón. ¿Qué texto muestra después de cada clic?",
    code: code("tsx", `
function reducer(state: { n: number }, action: { type: "inc" }) {
  state.n++;
  return state;
}

function Contador() {
  const [state, dispatch] = useReducer(reducer, { n: 0 });
  return <button onClick={() => dispatch({ type: "inc" })}>n={state.n}</button>;
}
`),
    options: opts(
      "n=1 y después n=2",
      "n=0 y después n=0: el objeto es el mismo, así que React descarta la actualización",
      "n=2 tras el primer clic, porque el reducer corre dos veces",
      "Un error en el primer clic, porque React congela el estado",
    ),
    correct: "b",
    explanation:
      "El reducer devuelve el mismo objeto que recibió. React lo compara con `Object.is`, ve que \"no cambió\" y no actualiza la pantalla, aunque `state.n` ya valga 1 y luego 2. Es el síntoma de los errores de mutación: el dato interno y lo que ves se separan, y aparecen de golpe más tarde, cuando otro estado fuerza un render. No hay ningún error: React no congela el estado. Comprobado con React 19.3.",
  },
  {
    id: "rc-strictmode-reducer",
    kind: "opcion",
    concepts: ["react.usereducer"],
    difficulty: "trampa",
    prompt:
      "El reducer usa un contador de módulo para generar ids. La app está dentro de `<StrictMode>` en desarrollo y el usuario añade dos tareas. ¿Qué ids tienen en pantalla? (Medido con React 19.3.)",
    code: code("tsx", `
let nextId = 1;

function reducer(tasks: { id: number; text: string }[], action: { type: "added"; text: string }) {
  return [...tasks, { id: nextId++, text: action.text }];
}
`),
    options: opts(
      "1 y 2: el reducer corre una sola vez por acción",
      "2 y 3",
      "1 y 3",
      "2 y 4: el reducer corre dos veces por acción y el contador avanza en cada llamada",
    ),
    correct: "d",
    explanation:
      "En desarrollo, `StrictMode` llama al reducer dos veces por cada acción para delatar impurezas, y usa el resultado de una de las llamadas. Como `nextId++` es un efecto sobre algo externo, el contador avanza dos veces: con React 19.3 los ids visibles son 2 y 4 (sin `StrictMode` serían 1 y 2). La documentación no fija cuál de las dos llamadas se conserva: lo importante es que un reducer puro no se ve afectado. El id se genera en el manejador, antes de despachar.",
  },
  {
    id: "rc-init-solo-primera-vez",
    kind: "opcion",
    concepts: ["react.usereducer"],
    difficulty: "trampa",
    prompt:
      "`Perfil` se monta con `nombre=\"Ana\"`. Más tarde, el padre lo vuelve a renderizar en la misma posición con `nombre=\"Luis\"`. ¿Qué saludo muestra?",
    code: code("tsx", `
function crearEstado(nombre: string) {
  return { saludo: "Hola " + nombre };
}

function Perfil({ nombre }: { nombre: string }) {
  const [state] = useReducer(
    (s: { saludo: string }) => s,
    nombre,
    crearEstado,
  );
  return <p>{state.saludo}</p>;
}
`),
    options: opts(
      "Hola Luis: el inicializador se vuelve a ejecutar con el argumento nuevo",
      "Hola Luis, pero solo después de despachar alguna acción",
      "Hola Ana: el argumento inicial solo se usa en el primer render y el estado se conserva",
      "Un error, porque `nombre` cambió",
    ),
    correct: "c",
    explanation:
      "`initialArg` y `init` solo se usan para calcular el estado inicial, en el primer render. Después React conserva el estado: cambiar la prop no lo reinicia (para eso necesitas una `key` distinta o despachar una acción). Comprobado con React 19.3: el inicializador se ejecuta una sola vez aunque el padre renderice de nuevo.",
  },
  {
    id: "rc-context-default",
    kind: "opcion",
    concepts: ["react.context"],
    difficulty: "base",
    prompt:
      "¿Qué texto renderiza cada uno de estos tres usos de `Saludo`, en orden?",
    code: code("tsx", `
const IdiomaContext = createContext("es");

function Saludo() {
  return <p>{String(useContext(IdiomaContext))}</p>;
}

// 1
<Saludo />
// 2
<IdiomaContext value={undefined}>
  <Saludo />
</IdiomaContext>
// 3
<IdiomaContext value="en">
  <IdiomaContext value="fr">
    <Saludo />
  </IdiomaContext>
</IdiomaContext>
`),
    options: opts(
      "es, undefined, fr",
      "es, es, en",
      "es, es, fr",
      "undefined, undefined, fr",
    ),
    correct: "a",
    explanation:
      "El valor por defecto de `createContext` solo se usa cuando no hay ningún provider por encima. Un provider con `value={undefined}` sí existe, y entrega `undefined`. Si hay varios, gana el más cercano hacia arriba (`fr`). Comprobado con `renderToStaticMarkup` de React 19.3.",
  },
  {
    id: "rc-context-mismo-componente",
    kind: "opcion",
    concepts: ["react.context"],
    difficulty: "trampa",
    prompt: "¿Qué muestra `App`?",
    code: code("tsx", `
const TemaContext = createContext("claro");

function App() {
  const tema = useContext(TemaContext);
  return (
    <TemaContext value="oscuro">
      <p>{tema}</p>
    </TemaContext>
  );
}
`),
    options: opts("oscuro", "undefined", "Un error, porque el provider está en el mismo componente", "claro"),
    correct: "d",
    explanation:
      "`useContext` busca el provider más cercano **por encima** del componente que lo llama; no tiene en cuenta los providers que ese mismo componente devuelve. Aquí no hay ninguno por encima, así que `tema` es el valor por defecto, `\"claro\"`. Para que funcione, el provider debe estar en un padre. Es lo que dice la referencia de `useContext` y lo comprobé con React 19.3.",
  },
  {
    id: "rc-context-value-inline",
    kind: "opcion",
    concepts: ["react.context", "react.usereducer"],
    difficulty: "trampa",
    prompt:
      "En `Tienda`, el usuario escribe en el buscador (cambia `busqueda`, que no forma parte del carrito). `Catalogo` e `Insignia` están envueltos en `memo`; `Insignia` lee `CarritoContext`. ¿Qué se vuelve a renderizar?",
    code: code("tsx", `
function Tienda() {
  const [busqueda, setBusqueda] = useState("");
  const [items, dispatch] = useReducer(carritoReducer, []);

  return (
    <CarritoContext value={{ items, dispatch }}>
      <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      <Catalogo />
      <Insignia />
    </CarritoContext>
  );
}
`),
    options: opts(
      "Solo `Tienda`",
      "`Tienda` e `Insignia`: el objeto del `value` es nuevo en cada render de `Tienda`; `Catalogo` no se renderiza",
      "`Tienda`, `Catalogo` e `Insignia`",
      "`Tienda` y `Catalogo`; `Insignia` no, porque `items` no cambió",
    ),
    correct: "b",
    explanation:
      "`{ items, dispatch }` es un objeto distinto en cada render de `Tienda`, y React compara los valores de contexto con `Object.is`: para él, ha cambiado. Los consumidores se vuelven a renderizar aunque estén en `memo` (`memo` no frena un contexto que cambia). `Catalogo`, que no lee el contexto y no recibe props, se salta. Soluciones: memoizar el valor con `useMemo`, dividir en dos contextos o mover el estado del buscador a un hijo. Comprobado con React 19.3.",
  },
  {
    id: "rc-context-object-is",
    kind: "predecir",
    concepts: ["react.context"],
    difficulty: "base",
    prompt:
      "Esto simula, en JavaScript puro, lo que decide si los consumidores de un contexto se renderizan: la comparación con `Object.is` entre el valor del render anterior y el actual. ¿Qué imprime?",
    code: code("js", `
const dispatch = () => {};
const items = [];

function crearValor(items, dispatch) {
  return { items, dispatch };
}

// Provider sin memoizar: dos renders seguidos, nada ha cambiado
const v1 = crearValor(items, dispatch);
const v2 = crearValor(items, dispatch);
console.log(Object.is(v1, v2));
console.log(Object.is(v1.items, v2.items));

// Provider con memoización (como useMemo): reutiliza el valor si las dependencias son las mismas
let cache = null;
let deps = null;
function memoValor(items, dispatch) {
  if (deps && deps[0] === items && deps[1] === dispatch) return cache;
  deps = [items, dispatch];
  cache = crearValor(items, dispatch);
  return cache;
}

const m1 = memoValor(items, dispatch);
const m2 = memoValor(items, dispatch);
const m3 = memoValor([...items], dispatch);
console.log(Object.is(m1, m2));
console.log(Object.is(m2, m3));
`),
    options: opts(
      "true\ntrue\ntrue\ntrue",
      "false\nfalse\ntrue\nfalse",
      "false\ntrue\ntrue\nfalse",
      "false\ntrue\nfalse\nfalse",
    ),
    correct: "c",
    explanation:
      "Un objeto literal es un objeto nuevo cada vez: `Object.is(v1, v2)` es `false` aunque sus campos sean idénticos (`items` es el mismo array: `true`). Con la memoización, mientras las dependencias sean las mismas se devuelve el mismo objeto (`true`), y en cuanto cambia una (aquí un array nuevo) se crea otro (`false`). Es exactamente lo que hacen `useMemo` y `useCallback` con el `value` de un provider.",
  },
];
