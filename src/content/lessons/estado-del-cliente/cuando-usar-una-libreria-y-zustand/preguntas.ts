import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

/** Mini store simplificado de `zustand/vanilla` 5.1.1 (sin `replace` ni `getInitialState`; la lógica de merge y aviso es la de su código). */
const STORE = `function crearStore(inicial) {
  let estado;
  const oyentes = new Set();
  const setState = (parcial) => {
    const siguiente = typeof parcial === "function" ? parcial(estado) : parcial;
    if (!Object.is(siguiente, estado)) {
      const previo = estado;
      estado = Object.assign({}, estado, siguiente);
      oyentes.forEach((oyente) => oyente(estado, previo));
    }
  };
  const subscribe = (oyente) => {
    oyentes.add(oyente);
    return () => oyentes.delete(oyente);
  };
  estado = inicial(setState);
  return { getState: () => estado, setState, subscribe };
}
`;

export const preguntas: readonly Question[] = [
  {
    id: "czu-merge-y-suscripcion",
    kind: "predecir",
    concepts: ["state.zustand"],
    difficulty: "base",
    prompt:
      "Este mini store imita el núcleo de Zustand: `setState` mezcla (merge superficial) el estado nuevo con el anterior y avisa a los suscriptores con el estado nuevo y el previo. ¿Qué imprime el código?",
    code: code("js", `${STORE}
const store = crearStore((set) => ({
  count: 0,
  name: "Ana",
  inc: () => set((s) => ({ count: s.count + 1 })),
}));

const vistos = [];
const darDeBaja = store.subscribe((nuevo, previo) => vistos.push(previo.count + ">" + nuevo.count));

store.getState().inc();
store.setState({ count: 10 });
darDeBaja();
store.setState({ count: 99 });

console.log(vistos.join(" "));
console.log(store.getState().count, store.getState().name);
`),
    options: opts(
      "0>1 1>10 10>99\n99 undefined",
      "0>1 1>10\n99 Ana",
      "0>1 1>10\n10 Ana",
      "1>10\n99 Ana",
    ),
    correct: "b",
    explanation:
      "`setState` hace `Object.assign({}, estado, parcial)`: `name` y `inc` se conservan, solo cambia `count`. Los suscriptores ven las dos primeras transiciones (`0>1` y `1>10`); tras llamar a la función de baja que devolvió `subscribe`, el cambio a 99 ya no se registra, pero el estado sí cambia (`99`). Es la misma semántica que documenta Zustand: `set` hace por defecto un merge superficial y `subscribe` devuelve la función para darse de baja.",
  },
  {
    id: "czu-set-mismo-valor",
    kind: "predecir",
    concepts: ["state.zustand"],
    difficulty: "trampa",
    prompt:
      "Con el mismo mini store, un suscriptor cuenta cuántas veces se le avisa. ¿Qué imprime el código?",
    code: code("js", `${STORE}
const store = crearStore(() => ({ count: 5 }));
let avisos = 0;
store.subscribe(() => avisos++);

store.setState({ count: 5 });
store.setState(store.getState());
store.setState((s) => s);
store.setState({ count: 6 });

console.log(avisos);
`),
    options: opts("0", "1", "2", "4"),
    correct: "c",
    explanation:
      "`setState` solo se salta el aviso cuando el valor nuevo es **el mismo objeto** (`Object.is`) que el estado actual: eso ocurre con `setState(store.getState())` y con `(s) => s`. En cambio `setState({ count: 5 })` es un objeto nuevo aunque no cambie ningún valor, así que genera un estado nuevo y avisa (1), y `{ count: 6 }` también (2). Total: 2. Es el comportamiento del núcleo de Zustand 5.1.1; lo que evita el re-render de los componentes en el primer caso no es el store, sino que su selector devuelve el mismo valor.",
  },
  {
    id: "czu-selector-objeto-nuevo",
    kind: "predecir",
    concepts: ["state.zustand", "state.cuando"],
    difficulty: "trampa",
    prompt:
      "React y Zustand deciden si un componente debe volver a renderizar comparando con `Object.is` el resultado del selector (la «foto») con el anterior. ¿Qué imprime este código con tres selectores distintos sobre el mismo estado, sin que el estado cambie entre llamadas?",
    code: code("js", `
const estado = { count: 1, items: [1, 2, 3] };

const porCount = (s) => s.count;
const porObjeto = (s) => ({ count: s.count });
const filtrados = (s) => s.items.filter((n) => n > 1);

console.log(Object.is(porCount(estado), porCount(estado)));
console.log(Object.is(porObjeto(estado), porObjeto(estado)));
console.log(Object.is(filtrados(estado), filtrados(estado)));
`),
    options: opts(
      "true\nfalse\nfalse",
      "true\ntrue\ntrue",
      "true\ntrue\nfalse",
      "false\nfalse\nfalse",
    ),
    correct: "a",
    explanation:
      "Un número se compara por valor (`true`), pero un objeto literal o el array que devuelve `filter` son referencias nuevas en cada llamada (`false`), aunque su contenido sea idéntico. Por eso un selector que construye objetos o arrays se ve como «cambió» en cada render; con `useSyncExternalStore` (y con Zustand 5) eso acaba en un bucle infinito, como se ve en una pregunta posterior.",
  },
  {
    id: "czu-merge-superficial",
    kind: "predecir",
    concepts: ["state.zustand"],
    difficulty: "trampa",
    prompt:
      "El estado tiene un objeto anidado y quieres subir la edad. Con el mismo mini store (merge superficial, como `set` de Zustand), ¿qué imprime el código?",
    code: code("js", `${STORE}
const store = crearStore(() => ({
  user: { name: "Ana", age: 30 },
  tema: "claro",
}));

store.setState({ user: { age: 31 } });

console.log(JSON.stringify(store.getState().user));
console.log(store.getState().tema);
`),
    options: opts(
      '{"name":"Ana","age":31}\nclaro',
      '{"age":31}\nundefined',
      '{"age":31}\nclaro',
      '{"name":"Ana","age":30}\nclaro',
    ),
    correct: "c",
    explanation:
      "El merge es solo del primer nivel: `user` se **sustituye** por `{ age: 31 }` y pierde `name`, mientras `tema` se conserva. La documentación de `create` lo dice así: `set` hace un merge superficial y los objetos anidados hay que copiarlos con spread antes de cambiar un campo: `set((s) => ({ user: { ...s.user, age: 31 } }))`.",
  },
  {
    id: "czu-context-rerender",
    kind: "opcion",
    concepts: ["state.cuando"],
    difficulty: "trampa",
    prompt:
      "Un proveedor guarda `{ count, name }` en un único contexto. `Nombre` y `Contador` están envueltos en `memo` y cada uno lee solo su campo. Al ejecutarlo con React 19.3 (react-dom y act), se incrementó `count`. ¿Qué componentes se volvieron a renderizar?",
    code: code("tsx", `
const Ctx = createContext({ count: 0, name: "Ana" });

const Nombre = memo(function Nombre() {
  const { name } = useContext(Ctx);
  return <span>{name}</span>;
});
const Contador = memo(function Contador() {
  const { count } = useContext(Ctx);
  return <span>{count}</span>;
});

function Proveedor({ children }: { children: ReactNode }) {
  const [valor, setValor] = useState({ count: 0, name: "Ana" });
  // ...un botón llama a setValor((v) => ({ ...v, count: v.count + 1 }))
  return <Ctx value={valor}>{children}</Ctx>;
}
`),
    options: opts(
      "Solo `Contador`: `memo` evita el render de `Nombre`, que no usa `count`.",
      "Solo `Contador`: React compara los campos del valor y detecta cuáles cambiaron.",
      "Ninguno: el valor del contexto no cambia hasta que se recarga la página.",
      "Los dos: el valor del contexto es un objeto nuevo y todo componente que lo lea se renderiza, aunque use `memo`.",
    ),
    correct: "d",
    explanation:
      "React compara el valor del contexto entero con `Object.is`: al ser un objeto nuevo, vuelven a renderizar todos los componentes que lo leen con `useContext`, y react.dev avisa de que saltarse renders con `memo` no impide que reciban valores de contexto nuevos. Se comprobó ejecutándolo: tras incrementar `count`, se renderizaron `Nombre` y `Contador`. Un store con selectores, en cambio, solo renderiza a quien leyó el campo que cambió.",
  },
  {
    id: "czu-elegir-nivel",
    kind: "opcion",
    concepts: ["state.cuando"],
    difficulty: "base",
    prompt:
      "El estado `abierto` de un modal lo usan solo su botón y su panel, que son hijos del mismo componente `Ficha`. ¿Dónde debería vivir ese estado?",
    options: opts(
      "En un `useState` de `Ficha`, el padre común más cercano, pasándolo por props al botón y al panel.",
      "En un store de Zustand, para no pasar props.",
      "En un contexto global de la aplicación, para evitar el prop drilling.",
      "En el estado local de cada hijo, sincronizados con un efecto.",
    ),
    correct: "a",
    explanation:
      "react.dev define «levantar el estado» como moverlo al padre común más cercano y pasarlo por props: cada pieza de estado tiene un único dueño. Aquí solo hay una capa entre el dueño y los dos usuarios, así que el prop drilling no es un problema real. (b) y (c) añaden alcance global a algo local; (d) duplica el estado y obliga a mantenerlo sincronizado, cuando react.dev pide una única fuente de verdad para cada dato.",
  },
  {
    id: "czu-antes-del-contexto",
    kind: "opcion",
    concepts: ["state.cuando"],
    difficulty: "base",
    prompt:
      "Pasas `posts` por cuatro capas de componentes (`Page → Layout → Main → List`) y solo `List` lo usa. Según la sección «Before you use context» de react.dev, ¿qué conviene probar antes de recurrir a un contexto?",
    options: opts(
      "Convertir `posts` en una variable global del módulo.",
      "Meterlo siempre en un contexto: es la herramienta pensada para evitar pasar props.",
      "Empezar pasando las props de forma explícita y extraer componentes: que `Layout` reciba `children` y renderizar `<Layout><List posts={posts} /></Layout>`.",
      "Copiar `posts` en el estado de cada capa para que cada una tenga el suyo.",
    ),
    correct: "c",
    explanation:
      "La doc ofrece dos alternativas previas: pasar las props (deja claro quién usa qué dato) y extraer componentes y pasar JSX como `children`, que reduce las capas entre quien define el dato y quien lo usa. Solo si ninguna funciona bien se plantea el contexto. Las demás opciones o replican el problema o añaden estado duplicado.",
  },
  {
    id: "czu-selector-objeto-bucle",
    kind: "opcion",
    concepts: ["state.zustand"],
    difficulty: "trampa",
    prompt:
      "Con Zustand 5.1.1 y React 19.3, un componente usa este selector, que devuelve un objeto nuevo en cada llamada. Se renderizó el componente con `act`. ¿Qué ocurrió?",
    code: code("tsx", `
const useStore = create((set) => ({ count: 0, name: "Ana" }));

function Perfil() {
  const { name } = useStore((s) => ({ name: s.name })); // objeto nuevo en cada llamada
  return <span>{name}</span>;
}
`),
    options: opts(
      "Funcionó con normalidad: Zustand compara el contenido del objeto devuelto.",
      "Lanzó «Maximum update depth exceeded» (React avisó de que el resultado de `getSnapshot` debe estar cacheado); se evita seleccionando valores primitivos por separado o envolviendo el selector con `useShallow`.",
      "Se renderizó dos veces y se detuvo: React corta el bucle por sí solo sin errores.",
      "Zustand lanzó un error de TypeScript en compilación, no en ejecución.",
    ),
    correct: "b",
    explanation:
      "Zustand pasa a `useSyncExternalStore` un `getSnapshot` que aplica el selector; si devuelve una referencia nueva en cada llamada, React cree que el store cambió siempre y entra en un bucle (react.dev lo describe como el error «The result of getSnapshot should be cached»). Se comprobó ejecutándolo: lanzó «Maximum update depth exceeded». La doc de Zustand recomienda `useShallow` cuando el selector calcula un array u objeto: re-renderiza solo si el resultado es superficialmente igual al anterior. En esta versión no hay ningún error de compilación: el selector es válido para TypeScript.",
  },
  {
    id: "czu-por-debajo",
    kind: "opcion",
    concepts: ["state.zustand"],
    difficulty: "base",
    prompt:
      "Leyendo el código de `zustand` 5.1.1 (`esm/react.mjs`), ¿cómo hace el hook de un store para que el componente se vuelva a renderizar cuando cambia lo que seleccionó?",
    options: opts(
      "Llama a `React.useSyncExternalStore` con `api.subscribe` y un `getSnapshot` que aplica el selector al estado actual.",
      "Usa un `useEffect` que se suscribe y guarda el estado en un `useState`.",
      "Envuelve la aplicación en un `Context.Provider` y lo actualiza con cada `set`.",
      "Vuelve a renderizar toda la aplicación con `ReactDOM.render` en cada `set`.",
    ),
    correct: "a",
    explanation:
      "El hook es `useSyncExternalStore(api.subscribe, () => selector(api.getState()), () => selector(api.getInitialState()))`. Es el mismo hook de React que viste en la lección de stores externos: subscribe devuelve la baja, `getSnapshot` devuelve la foto (aquí, el valor seleccionado) y el tercer argumento es la foto del servidor. Zustand no necesita proveedor porque el store es un objeto fuera de React.",
  },
  {
    id: "czu-store-global-servidor",
    kind: "opcion",
    concepts: ["state.zustand", "state.cuando"],
    difficulty: "trampa",
    prompt:
      "En una app con renderizado en servidor (Next.js), alguien crea el store de Zustand en el nivel superior de un módulo y lo escribe durante el renderizado en el servidor con datos de la sesión del usuario. Según la guía de Next.js de Zustand, ¿cuál es el riesgo?",
    options: opts(
      "Ninguno: cada petición ejecuta el módulo de nuevo.",
      "Que Zustand no funciona con React 19.",
      "Un store de módulo vive tanto como el proceso del servidor y lo comparten todas las peticiones: los datos de un usuario podrían filtrarse al render de otro. Es seguro solo si en el servidor nada lo escribe; si no, se crea un store por petición.",
      "Que el store no se puede importar desde componentes de cliente.",
    ),
    correct: "c",
    explanation:
      "La guía de Zustand para Next.js explica que un store a nivel de módulo se comparte entre peticiones porque vive lo que vive el proceso del servidor, y que un store global es seguro solo si nada escribe en él en el servidor (estado inicial independiente de la petición, actualizaciones solo en manejadores de eventos y efectos del navegador). Cuando el estado inicial viene del servidor, recomienda crear el store dentro de un componente (por petición) y compartirlo con un contexto que guarda el store, no su estado.",
  },
  {
    id: "czu-que-va-en-el-store",
    kind: "opcion",
    concepts: ["state.cuando"],
    difficulty: "base",
    prompt:
      "Una app tiene cuatro datos. ¿Cuál es el mejor candidato para un store de cliente como Zustand (y no para estado local, ni para otra herramienta)?",
    options: opts(
      "El texto que el usuario escribe en un campo de búsqueda que solo usa ese componente.",
      "La lista de pedidos que llega de `/api/orders` y que hay que refrescar y cachear.",
      "El número de elementos filtrados, que se puede calcular a partir de la lista y del filtro.",
      "Si la barra lateral está abierta o cerrada, algo que leen y cambian la cabecera, la barra y varias páginas alejadas entre sí en el árbol.",
    ),
    correct: "d",
    explanation:
      "El estado de interfaz compartido entre componentes lejanos y que no viene del servidor es el caso típico de un store de cliente. (a) es estado local de un solo componente. (b) es estado del servidor: necesita caché, revalidación y estados de carga, el tema del módulo anterior. (c) es estado derivado: se calcula en el render; guardarlo duplica la fuente de verdad (react.dev recomienda evitar el estado redundante).",
  },
];
