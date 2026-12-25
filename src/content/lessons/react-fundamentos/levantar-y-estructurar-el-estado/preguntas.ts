import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "react-estado-hermanos-sin-compartir",
    kind: "opcion",
    concepts: ["react.levantar-estado"],
    difficulty: "base",
    prompt:
      "`Lista` tiene que filtrar según `soloMias`, pero ese valor vive dentro de `Filtros`, su hermano. ¿Qué arreglo propone React?",
    code: code("tsx", `
function Filtros() {
  const [soloMias, setSoloMias] = useState(false);
  return (
    <label>
      <input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} />
      Solo mías
    </label>
  );
}

function Lista({ tareas }: { tareas: Tarea[] }) {
  /* necesita saber soloMias */
}

function Tablero({ tareas }: { tareas: Tarea[] }) {
  return (
    <>
      <Filtros />
      <Lista tareas={tareas} />
    </>
  );
}
`),
    options: opts(
      "Mover `soloMias` a `Tablero`, que es el padre común: `Tablero` pasa el valor y el callback a `Filtros` y el valor (o la lista ya filtrada) a `Lista`",
      "Declarar `let soloMias = false` en el módulo y que `Filtros` y `Lista` lo lean y lo modifiquen: así los dos ven el mismo valor",
      "Añadir otro `useState(false)` en `Lista` y que `Filtros` llame a los dos setters para mantenerlos sincronizados",
      "Dejar el estado en `Filtros` y pasárselo a `Lista` como prop: los datos fluyen hacia abajo y `Lista` puede leerlos de su hermano",
    ),
    correct: "a",
    explanation:
      "Los datos fluyen por props de padres a hijos, no entre hermanos. Si dos componentes necesitan el mismo estado, se *levanta* a su ancestro común más cercano, que lo posee y se lo pasa a ambos (con un callback para que el hijo pida cambios). Una variable de módulo no provoca renders al cambiar; dos estados sincronizados a mano son dos fuentes de verdad que acaban por divergir; y `Lista` no es hija de `Filtros`, así que no puede recibir props de él.",
  },
  {
    id: "react-estado-controlado-significado",
    kind: "opcion",
    concepts: ["react.levantar-estado"],
    difficulty: "base",
    prompt:
      "La documentación de React llama «controlado» al segundo `Panel`. ¿Qué lo distingue del primero?",
    code: code("tsx", `
// Versión 1
function Panel({ titulo, children }: PanelProps) {
  const [activo, setActivo] = useState(false);
  return (
    <section>
      <h3>{titulo}</h3>
      {activo ? <p>{children}</p> : <button onClick={() => setActivo(true)}>Mostrar</button>}
    </section>
  );
}

// Versión 2
function Panel({ titulo, activo, onMostrar, children }: PanelControladoProps) {
  return (
    <section>
      <h3>{titulo}</h3>
      {activo ? <p>{children}</p> : <button onClick={onMostrar}>Mostrar</button>}
    </section>
  );
}
`),
    options: opts(
      "Que usa la prop `children`, y así el contenido lo decide el padre",
      "Que tiene un manejador `onClick`: los componentes con eventos son los controlados",
      "Que lo importante (si está activo) lo dicta el padre por props, así que el padre puede decidir su comportamiento; en la versión 1 solo el propio `Panel` lo decide",
      "Que renderiza un botón: «controlado» se dice de los componentes que contienen `<input>` o `<button>`",
    ),
    correct: "c",
    explanation:
      "La guía de React llama «no controlado» a un componente con estado local que el padre no puede influir (versión 1) y «controlado» a uno cuya información importante viene de props (versión 2), lo que permite al padre especificar su comportamiento: por ejemplo, abrir solo un panel a la vez en un acordeón. No depende de usar `children`, de tener manejadores de eventos (los dos `Panel` los tienen) ni de contener inputs: depende de quién es el dueño de la información importante.",
  },
  {
    id: "react-estado-copia-seleccion",
    kind: "predecir",
    concepts: ["react.estructura-estado"],
    difficulty: "trampa",
    prompt:
      "Un tablero guarda la tarea seleccionada de dos formas a la vez. El usuario edita el título de la tarea 1 con una actualización inmutable, como se hace en React. ¿Qué imprime el programa?",
    code: code("js", `
let items = [
  { id: 1, titulo: "Revisar PR" },
  { id: 2, titulo: "Desplegar" },
];
let seleccionadaCopia = items[0]; // estado duplicado: el objeto entero
const seleccionadaId = 1; // estado mínimo: solo el id

// El usuario edita el título de la tarea 1
items = items.map((t) => (t.id === 1 ? { ...t, titulo: "Revisar PR #12" } : t));

console.log(seleccionadaCopia.titulo);
console.log(items.find((t) => t.id === seleccionadaId).titulo);
`),
    options: opts(
      "Revisar PR #12\nRevisar PR #12",
      "Revisar PR\nRevisar PR #12",
      "Revisar PR\nRevisar PR",
      "Revisar PR #12\nRevisar PR",
    ),
    correct: "b",
    explanation:
      "Una actualización inmutable crea un objeto nuevo para la tarea editada y deja intacto el anterior. La copia guardada sigue apuntando al objeto viejo («Revisar PR»), mientras que buscar por id en la lista actual encuentra siempre el objeto nuevo. Es exactamente el bug de la documentación de React: «la entrada se actualiza pero la etiqueta de abajo no», porque el objeto seleccionado estaba duplicado. Guardar solo el id y derivar el objeto al renderizar lo evita.",
  },
  {
    id: "react-estado-espejo-de-props",
    kind: "predecir",
    concepts: ["react.estructura-estado"],
    difficulty: "trampa",
    prompt:
      "Este mini-React reproduce una regla de `useState`: cada componente tiene una ranura de estado que se rellena con el argumento solo la primera vez. El componente copia una prop en el estado y el padre la cambia después. ¿Qué imprime?",
    code: code("js", `
let ranura;
let creada = false;
function useState(inicial) {
  if (!creada) {
    ranura = inicial;
    creada = true;
  }
  return ranura;
}

function Mensaje({ color }) {
  const colorEnEstado = useState(color);
  return color + " / " + colorEnEstado;
}

console.log(Mensaje({ color: "azul" }));
console.log(Mensaje({ color: "rojo" }));
`),
    options: opts(
      "azul / azul\nrojo / rojo",
      "azul / azul\nrojo / azul\nrojo / rojo",
      "azul / azul\nrojo / rojo\nrojo / azul",
      "azul / azul\nrojo / azul",
    ),
    correct: "d",
    explanation:
      "El argumento de `useState` solo se usa en el primer render; las props nuevas no actualizan un estado ya creado. Por eso la copia sigue en «azul» aunque la prop sea «rojo». La documentación de React lo explica con el mismo ejemplo (`const [color, setColor] = useState(messageColor)`) y recomienda leer la prop directamente, o llamar a la prop `initialColor` si de verdad se quiere ignorar sus cambios posteriores. El mini-React es una simplificación de la regla, no la implementación real.",
  },
  {
    id: "react-estado-que-sobra",
    kind: "opcion",
    concepts: ["react.estructura-estado"],
    difficulty: "base",
    prompt:
      "Un componente recibe `inicial` y filtra tareas. ¿Qué estados de esta lista se pueden eliminar sin perder información?",
    code: code("tsx", `
const [todos, setTodos] = useState(inicial);
const [filtro, setFiltro] = useState<"todas" | "hechas">("todas");
const [visibles, setVisibles] = useState(inicial);
const [total, setTotal] = useState(inicial.length);
`),
    options: opts(
      "Ninguno: cada uno guarda un dato distinto",
      "Solo `total`: `visibles` depende del filtro, que cambia con eventos",
      "`visibles` y `total`: se calculan a partir de `todos` y `filtro` durante el render",
      "`todos` y `filtro`: con `visibles` y `total` se puede reconstruir todo lo demás",
    ),
    correct: "c",
    explanation:
      "`todos` y `filtro` son el estado mínimo. `visibles` es `todos.filter(...)` según `filtro`, y `total` es `todos.length`: si los guardas aparte, cada vez que cambie la lista o el filtro tendrás que acordarte de actualizarlos. La regla de React es no poner en estado lo que se puede calcular a partir de props o de otro estado durante el render. Que `filtro` cambie con eventos no impide derivar `visibles`: el render se repite con cada cambio de estado.",
  },
  {
    id: "react-estado-booleanos-contradictorios",
    kind: "opcion",
    concepts: ["react.estructura-estado"],
    difficulty: "trampa",
    prompt:
      "Un formulario usa `isSending` e `isSent` (dos booleanos) para tres situaciones: escribiendo, enviando y enviado. ¿Cuál es el problema de este diseño y cuál es la solución que propone React?",
    options: opts(
      "Hay 4 combinaciones posibles y una es imposible (`isSending` e `isSent` a la vez): se sustituyen por una sola variable `status` con tres valores válidos",
      "Hay 2 combinaciones posibles y alcanza con un solo booleano `isSending`: `isSent` se deduce de que `isSending` sea falso",
      "Hay 3 combinaciones y todas son válidas: el diseño es correcto, aunque conviene envolver los dos booleanos en un objeto",
      "Hay 4 combinaciones y las cuatro son válidas: el problema es solo de rendimiento, porque se llama a dos setters",
    ),
    correct: "a",
    explanation:
      "Dos booleanos dan 4 combinaciones; solo 3 corresponden a situaciones reales (`false/false` escribiendo, `true/false` enviando, `false/true` enviado). Con `true/true` el estado se contradice, y basta olvidarse de llamar a un setter para llegar a él. La guía de React lo llama «evitar contradicciones en el estado»: una variable `status` con los tres valores válidos hace imposible representar el caso inválido, y `isSending`/`isSent` se pueden calcular como `status === 'sending'`.",
  },
  {
    id: "react-estado-donde-vive",
    kind: "opcion",
    concepts: ["react.levantar-estado"],
    difficulty: "base",
    prompt:
      "El árbol es `Tablero > [Cabecera > Filtro, Cuerpo > Lista, Pie]`. `Filtro` cambia un valor y `Lista` lo necesita para pintarse. ¿Dónde debe vivir ese estado?",
    options: opts(
      "En `Filtro`, que es quien lo modifica",
      "En `Cabecera` o en `Cuerpo`, el padre de cada uno",
      "En `Tablero`, el primer ancestro que contiene a `Filtro` y a `Lista`",
      "En `Pie`, porque no depende de ninguno de los dos",
    ),
    correct: "c",
    explanation:
      "Hay que buscar el padre común más cercano de todos los componentes que usan ese estado: el primero que contiene a `Filtro` y a `Lista` es `Tablero`. `Cabecera` no contiene a `Lista` y `Cuerpo` no contiene a `Filtro`, así que desde ellos un dato no llega al otro. Y `Pie` no es ancestro de ninguno de los dos. En los pasos de «Thinking in React»: identificar los componentes que usan el estado, encontrar su padre común más cercano y ponerlo ahí.",
  },
  {
    id: "react-estado-hijo-pide-cambio",
    kind: "opcion",
    concepts: ["react.levantar-estado"],
    difficulty: "base",
    prompt:
      "`Acordeon` es el dueño de `activeIndex`. El segundo `Panel` quiere abrirse al pulsar su botón. ¿Cómo lo hace?",
    code: code("tsx", `
function Acordeon() {
  const [activeIndex, setActiveIndex] = useState(0);
  return (
    <>
      <Panel titulo="Acerca de" isActive={activeIndex === 0} /* ¿? */ />
      <Panel titulo="Etimología" isActive={activeIndex === 1} /* ¿? */ />
    </>
  );
}
`),
    options: opts(
      "Asignando `props.isActive = true` dentro de `Panel` en el manejador del botón",
      "Recibiendo un callback por props (p. ej. `onShow={() => setActiveIndex(1)}`) y llamándolo en el manejador del botón",
      "Importando `activeIndex` desde el módulo de `Acordeon` y reasignándolo",
      "Llamando a `setActiveIndex` directamente desde `Panel`, que lo encuentra en el ámbito de `Acordeon`",
    ),
    correct: "b",
    explanation:
      "El estado es del padre: solo el padre puede llamar a su setter. Para que el hijo pida un cambio, el padre le pasa un callback por props (en la guía de React, `onShow`), y el hijo lo llama en su manejador de eventos. Las props son de solo lectura (mutarlas no provoca ningún render y es un error de diseño), `activeIndex` es una variable local del componente y no se puede importar, y el ámbito léxico de `Acordeon` no es visible desde otra función `Panel` declarada fuera.",
  },
  {
    id: "react-estado-espejo-y-key",
    kind: "opcion",
    concepts: ["react.estructura-estado"],
    difficulty: "trampa",
    prompt:
      "Un formulario de edición copia la prop en el estado. En `Pagina`, al elegir otro usuario, el formulario sigue mostrando el nombre del primero. ¿Cuál es la causa y el arreglo recomendado por React para este caso?",
    code: code("tsx", `
function Editor({ usuario }: { usuario: Usuario }) {
  const [nombre, setNombre] = useState(usuario.nombre);
  return <input value={nombre} onChange={(e) => setNombre(e.target.value)} />;
}

function Pagina({ usuario }: { usuario: Usuario }) {
  return <Editor usuario={usuario} />;
}
`),
    options: opts(
      "`useState` se vuelve a inicializar con cada prop nueva; el fallo está en que el input debería ser no controlado",
      "Es un bug de React: hay que llamar a `setNombre(usuario.nombre)` en el cuerpo del componente en cada render",
      "Hay que sustituir `useState` por `useRef`, que sí se actualiza con las props",
      "El argumento de `useState` solo se usa en el primer render. Si se quiere un borrador nuevo por usuario, se pasa `key={usuario.id}` a `Editor`: React crea un componente nuevo con su estado inicial",
    ),
    correct: "d",
    explanation:
      "El estado solo se inicializa en el primer render; cambiar la prop después no lo toca. Cuando lo que se quiere es un estado nuevo por cada usuario, la documentación de React recomienda dar una `key` distinta al componente: React lo trata como otro componente y descarta el estado del anterior. Llamar a un setter incondicionalmente durante el render provocaría un bucle infinito, `useRef` no vuelve a renderizar al cambiar y, aunque el input fuera no controlado, el problema es el mismo.",
  },
  {
    id: "react-estado-borrar-seleccionada",
    kind: "predecir",
    concepts: ["react.estructura-estado", "react.levantar-estado"],
    difficulty: "trampa",
    prompt:
      "Se borra la tarea 2, que era la seleccionada. Mira las dos formas de recordar la selección. ¿Qué imprime el programa?",
    code: code("js", `
let items = [
  { id: 1, titulo: "A" },
  { id: 2, titulo: "B" },
];
const copia = items[1]; // guarda el objeto
const seleccionadaId = 2; // guarda solo el id
const porId = () => items.find((t) => t.id === seleccionadaId)?.titulo ?? "ninguna";

items = items.filter((t) => t.id !== 2); // borrar la tarea 2

console.log(copia.titulo);
console.log(porId());
console.log(items.length);
`),
    options: opts(
      "B\nninguna\n1",
      "ninguna\nninguna\n1",
      "B\nB\n2",
      "B\nninguna\n2",
    ),
    correct: "a",
    explanation:
      "La copia sigue apuntando a un objeto que ya no está en la lista, así que la interfaz seguiría mostrando como seleccionada una tarea borrada. El id, en cambio, se resuelve contra la lista actual en cada render: `find` ya no la encuentra y la selección queda como «ninguna» sin ningún código extra. Es la ventaja de la fuente única de verdad: un solo lugar que se actualiza y todo lo demás se calcula a partir de él.",
  },
  {
    id: "react-estado-listas-duplicadas",
    kind: "opcion",
    concepts: ["react.estructura-estado"],
    difficulty: "base",
    prompt:
      "Un tablero guarda dos arrays en estado y mueve las tareas de uno a otro al completarlas. ¿Qué diseño sigue mejor la guía de React?",
    code: code("tsx", `
const [pendientes, setPendientes] = useState<Tarea[]>(inicial.filter((t) => !t.hecha));
const [hechas, setHechas] = useState<Tarea[]>(inicial.filter((t) => t.hecha));

function completar(tarea: Tarea) {
  setPendientes(pendientes.filter((t) => t.id !== tarea.id));
  setHechas([...hechas, { ...tarea, hecha: true }]);
}
`),
    options: opts(
      "Dejarlo así: los dos arrays están siempre sincronizados porque `completar` actualiza ambos",
      "Un único estado `tareas` con el campo `hecha` en cada tarea, y calcular `pendientes` y `hechas` filtrando al renderizar",
      "Guardar también un tercer estado `todas` con la unión de los dos arrays, para tener la lista completa a mano",
      "Guardar los dos arrays, pero en un solo objeto `{ pendientes, hechas }` para que sea un único estado",
    ),
    correct: "b",
    explanation:
      "Con dos arrays, la misma información («esta tarea está hecha») está en dos sitios, y cualquier manejador que olvide actualizar uno deja una tarea duplicada o perdida. Con una lista y un campo `hecha`, cada dato vive en un solo lugar y los dos grupos se obtienen filtrando. Un tercer estado `todas` añadiría más duplicación, y agrupar los arrays en un objeto no cambia que sigan duplicando la información (la guía de React lo llama «evitar duplicación en el estado»).",
  },
];
