import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ch-estado-independiente",
    kind: "opcion",
    concepts: ["react.custom-hooks"],
    difficulty: "base",
    prompt:
      "`Contador` y `Marcador` llaman al mismo custom hook. El usuario pulsa dos veces el botón de `Contador`. ¿Qué texto muestra cada uno?",
    code: code("tsx", `
function useContador() {
  const [n, setN] = useState(0);
  return [n, () => setN((x) => x + 1)] as const;
}

function Contador() {
  const [n, incrementar] = useContador();
  return <button onClick={incrementar}>A:{n}</button>;
}

function Marcador() {
  const [n] = useContador();
  return <span>B:{n}</span>;
}

// <Contador /> y <Marcador /> en la misma página
`),
    options: opts(
      "A:2 y B:2: el hook comparte su estado entre los componentes que lo llaman",
      "A:2 y B:0, pero B pasa a 2 cuando se vuelva a renderizar",
      "A:2 y B:0: cada llamada al hook tiene su propio estado",
      "A:1 y B:1: el segundo clic no cuenta",
    ),
    correct: "c",
    explanation:
      "Un custom hook comparte **lógica**, no estado. Cada componente que lo llama tiene sus propias celdas de estado, exactamente igual que si hubiera escrito el `useState` en su cuerpo. Para compartir un valor entre componentes hay que subirlo a un padre, o usar context o un store externo. Comprobado con React 19.3: tras dos clics, la página muestra `A:2` y `B:0`.",
  },
  {
    id: "ch-prefijo-use",
    kind: "opcion",
    concepts: ["react.custom-hooks", "react.reglas-hooks"],
    difficulty: "trampa",
    prompt:
      "Un compañero extrae la lógica de conexión a una función `getOnlineStatus` (que llama a `useState` y `useEffect` dentro) y la llama al principio de un componente. ¿Qué ocurre?",
    code: code("tsx", `
function getOnlineStatus() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    // suscripción a los eventos online/offline
    return () => {
      // limpieza
    };
  }, []);
  return online;
}

function Estado() {
  const online = getOnlineStatus();
  return <p>{online ? "Conectado" : "Sin conexión"}</p>;
}
`),
    options: opts(
      "Funciona al ejecutarse, pero la regla `rules-of-hooks` del linter lo reporta: llama a hooks desde una función que no se llama `useAlgo`",
      "Lanza un error en tiempo de ejecución, porque React solo permite hooks en funciones con prefijo `use`",
      "Funciona y el linter no dice nada, porque se llama desde un componente",
      "No funciona: el estado se reinicia en cada render por no ser un hook de verdad",
    ),
    correct: "a",
    explanation:
      "React no inspecciona nombres en tiempo de ejecución: lo que importa es que los hooks se llamen en el mismo orden durante el render, y aquí se cumple. Pero el prefijo `use` es la convención que permite al linter (y a quien lee) saber que una función puede contener estado: `rules-of-hooks` reporta que `useState` se llama en una función que no es ni un componente ni un hook. Comprobado: React 19.3 ejecuta el código sin error, y `eslint-plugin-react-hooks` 7.1.1 da el aviso.",
  },
  {
    id: "ch-orden-celdas",
    kind: "predecir",
    concepts: ["react.reglas-hooks"],
    difficulty: "trampa",
    prompt:
      "Este es un modelo mínimo (en JavaScript puro) de cómo React asocia cada llamada a un hook con su celda de memoria: una lista y un puntero que avanza en cada llamada. Es una simplificación, no el código de React. ¿Qué imprime?",
    code: code("js", `
let cells = [];
let cursor = 0;

function useState(initial) {
  const i = cursor++;
  if (!(i in cells)) cells[i] = initial;
  return [cells[i], (v) => { cells[i] = v; }];
}

function render(component, props) {
  cursor = 0;
  return component(props);
}

function Perfil({ invertido }) {
  let nombre;
  let apellido;
  if (invertido) {
    apellido = useState("Pérez");
    nombre = useState("Ana");
  } else {
    nombre = useState("Ana");
    apellido = useState("Pérez");
  }
  return nombre[0] + " " + apellido[0];
}

console.log(render(Perfil, { invertido: false }));
console.log(render(Perfil, { invertido: true }));
`),
    options: opts(
      "Ana Pérez\nAna Pérez",
      "Ana Pérez\nundefined undefined",
      "Pérez Ana\nAna Pérez",
      "Ana Pérez\nPérez Ana",
    ),
    correct: "d",
    explanation:
      "Las celdas se identifican **solo por su posición**: la primera llamada recibe siempre la celda 0, aunque ahora se llame para `apellido`. Al invertir el orden, `apellido` recibe la celda 0 (\"Ana\") y `nombre` la celda 1 (\"Pérez\"), así que sale `Pérez Ana`. Los argumentos iniciales se ignoran porque las celdas ya existen. React, con el mismo número y tipo de hooks, se comporta igual: no detecta el cambio y mezcla los valores sin error.",
  },
  {
    id: "ch-hook-tras-return",
    kind: "opcion",
    concepts: ["react.reglas-hooks"],
    difficulty: "trampa",
    prompt:
      "`ProfileCard` se monta con `user={null}` (muestra \"cargando\") y, cuando llegan los datos, el padre lo renderiza otra vez con un usuario. ¿Qué ocurre en el segundo render? (React 19.3, modo desarrollo.)",
    code: code("tsx", `
function ProfileCard({ user }: { user: string | null }) {
  const [expanded, setExpanded] = useState(false);

  if (!user) return <p>cargando</p>;

  const [tab, setTab] = useState("info");
  return <p>{user} {String(expanded)} {tab}</p>;
}
`),
    options: opts(
      "Funciona: React crea la celda que falta en cuanto se ejecuta el segundo `useState`",
      "Lanza el error \"Rendered more hooks than during the previous render\"",
      "Lanza el error en el primer render, porque hay un `return` antes de un hook",
      "Funciona, pero `expanded` se reinicia a `false`",
    ),
    correct: "b",
    explanation:
      "El primer render ejecutó un hook y el segundo ejecuta dos: el número de llamadas no coincide, y React lanza `Rendered more hooks than during the previous render`. El primer render no falla (no hay nada con qué comparar). La solución es llamar a **todos** los hooks antes de cualquier `return` condicional. Comprobado con React 19.3 y con `rules-of-hooks`, que reporta el segundo `useState` como llamado condicionalmente.",
  },
  {
    id: "ch-hook-en-manejador",
    kind: "opcion",
    concepts: ["react.reglas-hooks"],
    difficulty: "base",
    prompt:
      "Alguien llama a `useState` dentro de un manejador de clic para \"crear el estado cuando haga falta\". ¿Qué ocurre al hacer clic?",
    code: code("tsx", `
function Panel() {
  return (
    <button
      onClick={() => {
        const [abierto, setAbierto] = useState(false);
      }}
    >
      Abrir
    </button>
  );
}
`),
    options: opts(
      "Funciona: el estado se crea la primera vez que se hace clic",
      "Funciona, pero el estado se pierde al terminar el manejador",
      "React lo ignora en silencio",
      "Falla con un error en el clic (React avisa antes en consola con \"Invalid hook call\" en desarrollo), y el linter lo reporta sin ejecutar nada",
    ),
    correct: "d",
    explanation:
      "Los hooks solo pueden llamarse mientras React renderiza un componente (o desde otro hook). Un manejador de eventos se ejecuta fuera del render, y en React 19.3, en desarrollo, escribe en consola `Invalid hook call. Hooks can only be called inside of the body of a function component` y la llamada acaba lanzando un `TypeError` (`Cannot read properties of null`), porque no hay un render en curso. `rules-of-hooks` lo detecta estáticamente (\"cannot be called inside a callback\"). Comprobado con React 19.3 y con eslint-plugin-react-hooks 7.1.1.",
  },
  {
    id: "ch-orden-efectos",
    kind: "opcion",
    concepts: ["react.custom-hooks"],
    difficulty: "trampa",
    prompt:
      "Un componente llama dos veces a este hook, con `\"A\"` y con `\"B\"`. Se monta con `d=1` y luego se vuelve a renderizar con `d=2` (sin `StrictMode`). ¿Cuál es el registro, en orden?",
    code: code("tsx", `
function useRegistro(nombre: string, d: number) {
  useEffect(() => {
    log.push("on " + nombre + d);
    return () => {
      log.push("off " + nombre + d);
    };
  }, [d]);
}

function Componente({ d }: { d: number }) {
  useRegistro("A", d);
  useRegistro("B", d);
  return null;
}
`),
    options: opts(
      "on A1, on B1, off A1, off B1, on A2, on B2",
      "on A1, on B1, off A1, on A2, off B1, on B2",
      "on A1, on B1, on A2, on B2, off A1, off B1",
      "on A1, on B1, off B1, off A1, on A2, on B2",
    ),
    correct: "a",
    explanation:
      "Al cambiar `d`, React ejecuta primero las limpiezas de los efectos que cambian (en orden de declaración: A y luego B) y después los efectos nuevos (A y luego B). Un custom hook no cambia nada de esto: sus efectos son los del componente, en el orden en que se llaman. Medido con React 19.3. En producción no se debe depender de este orden fino entre efectos distintos: cada efecto debe limpiarse a sí mismo.",
  },
  {
    id: "ch-valores-reactivos",
    kind: "opcion",
    concepts: ["react.custom-hooks"],
    difficulty: "base",
    prompt:
      "El componente se renderiza con `roomId=\"a\"`, otra vez con `roomId=\"a\"` pero otro `n`, y por último con `roomId=\"b\"`. ¿Qué registro deja el hook?",
    code: code("tsx", `
function useRoom(roomId: string) {
  useEffect(() => {
    log.push("conecta " + roomId);
    return () => {
      log.push("desconecta " + roomId);
    };
  }, [roomId]);
}

function Sala({ roomId, n }: { roomId: string; n: number }) {
  useRoom(roomId);
  return <p>{n}</p>;
}
`),
    options: opts(
      "conecta a, desconecta a, conecta a, desconecta a, conecta b",
      "conecta a, conecta a, desconecta a, conecta b",
      "conecta a, desconecta a, conecta b",
      "conecta a, conecta b",
    ),
    correct: "c",
    explanation:
      "El código del hook se ejecuta en cada render (es parte del cuerpo del componente), pero el efecto solo se vuelve a ejecutar cuando cambian sus dependencias. Con `n` distinto y el mismo `roomId`, no hay ni limpieza ni conexión nueva. Al pasar a `\"b\"` se limpia la sala `a` y se conecta la `b`. Así es como un valor reactivo (`roomId`) fluye hacia dentro de un hook. Comprobado con React 19.3.",
  },
  {
    id: "ch-orden-intercambiado",
    kind: "opcion",
    concepts: ["react.reglas-hooks"],
    difficulty: "trampa",
    prompt:
      "El componente se monta con `invertido={false}` y después se renderiza con `invertido={true}`. ¿Qué muestra tras el segundo render? (React 19.3, modo desarrollo.)",
    code: code("tsx", `
function Perfil({ invertido }: { invertido: boolean }) {
  let nombre;
  let apellido;
  if (invertido) {
    apellido = useState("Pérez");
    nombre = useState("Ana");
  } else {
    nombre = useState("Ana");
    apellido = useState("Pérez");
  }
  return <p>{nombre[0]} {apellido[0]}</p>;
}
`),
    options: opts(
      "Ana Pérez: cada `useState` recuerda su argumento inicial",
      "Pérez Ana, sin ningún error: React solo ve \"dos `useState`\" y asigna las celdas por posición",
      "Error: \"Rendered more hooks than during the previous render\"",
      "Ana Ana",
    ),
    correct: "b",
    explanation:
      "El número y el tipo de hooks son los mismos en los dos renders, así que React no detecta nada: la primera llamada recibe siempre la primera celda, aunque ahora corresponda a `apellido`. Es el peor tipo de violación de las reglas: no hay error, solo datos cruzados. Comprobado con React 19.3, que devuelve los valores intercambiados y no lanza ni avisa en este caso (el aviso de desarrollo sobre el orden aparece cuando cambia el *tipo* de hook en una posición).",
  },
  {
    id: "ch-lint-rules-of-hooks",
    kind: "opcion",
    concepts: ["react.reglas-hooks"],
    difficulty: "trampa",
    prompt: "¿Cuál de estos fragmentos reporta la regla `react-hooks/rules-of-hooks`?",
    options: opts(
      "`const v = visible && useContext(TemaContext);` dentro del cuerpo de `function Boton({ visible })`",
      "`const [x, setX] = useState(0);` como primera línea de `function Boton()`",
      "`const t = useTema();` dentro de `function useBoton()`",
      "`const [x, setX] = useState(b);` en `function Boton()`, después de varias `const` normales",
    ),
    correct: "a",
    explanation:
      "Una llamada con cortocircuito (`&&`, `?:`, `if`) es condicional: unas veces se ejecuta y otras no, y el orden de las celdas cambiaría. El linter la marca como \"called conditionally\". Los otros tres son válidos: un hook al principio de un componente, un hook dentro de otro hook, y un hook después de código ordinario (lo que importa es que sea incondicional y esté en el nivel superior, no que sea la primera línea). Comprobado con `eslint-plugin-react-hooks` 7.1.1.",
  },
  {
    id: "ch-exhaustive-deps",
    kind: "opcion",
    concepts: ["react.custom-hooks", "react.reglas-hooks"],
    difficulty: "trampa",
    prompt:
      "Este hook lee `id` dentro del efecto pero declara `[]` como dependencias. ¿Qué dice la regla `exhaustive-deps` y qué hace el hook cuando `id` pasa de 1 a 2?",
    code: code("tsx", `
function useProducto(id: number) {
  useEffect(() => {
    cargarProducto(id);
  }, []);
}
`),
    options: opts(
      "No dice nada: `[]` siempre es válido en un custom hook",
      "Avisa de que falta `id` y el hook vuelve a llamar a `cargarProducto` en cada render",
      "Avisa y, además, React lanza un error al cambiar `id`",
      "Avisa de que falta la dependencia `id`; con `[]` el efecto solo corre al montar, así que el hook sigue con el producto 1",
    ),
    correct: "d",
    explanation:
      "`exhaustive-deps` (incluida en el preset recomendado de eslint-plugin-react-hooks) avisa: \"has a missing dependency: 'id'\". Con `[]` el efecto se ejecuta solo al montar y su closure conserva `id = 1`: al cambiar a 2, nada vuelve a ejecutarlo. Comprobado con React 19.3: el efecto se ejecutó una vez, con el id 1. El arreglo es poner `[id]`, no silenciar el linter.",
  },
  {
    id: "ch-objeto-nuevo-en-deps",
    kind: "opcion",
    concepts: ["react.custom-hooks"],
    difficulty: "trampa",
    prompt:
      "El componente se renderiza tres veces (monta y cambia `x` dos veces). ¿Cuántas veces se ejecuta el efecto de `useVigila`?",
    code: code("tsx", `
function useOpciones() {
  return { umbral: 1 };
}

function useVigila() {
  const opciones = useOpciones();
  useEffect(() => {
    // ...
  }, [opciones]);
}

function Panel({ x }: { x: number }) {
  useVigila();
  return <p>{x}</p>;
}
`),
    options: opts(
      "Una vez: el objeto siempre tiene el mismo contenido",
      "Dos veces",
      "Tres veces: `useOpciones` devuelve un objeto nuevo en cada llamada y las dependencias se comparan con `Object.is`",
      "Ninguna: los efectos no se ejecutan si el hook devuelve un objeto",
    ),
    correct: "c",
    explanation:
      "El cuerpo de un custom hook se ejecuta en cada render, como el de un componente. `{ umbral: 1 }` crea un objeto distinto cada vez, y las dependencias se comparan con `Object.is`, no por contenido: el efecto se considera \"cambiado\" y se ejecuta en cada render (3 veces). Si el objeto fuera una constante fuera del hook, se ejecutaría una sola vez. Comprobado con React 19.3.",
  },
];
