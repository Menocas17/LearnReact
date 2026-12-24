import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ud-estados-imposibles",
    kind: "opcion",
    concepts: ["ts.uniones-discriminadas"],
    difficulty: "base",
    prompt:
      "Una pantalla de perfil modela su estado así. La app solo debería estar en uno de tres estados: cargando, éxito (con datos) o error (con mensaje). ¿Cuántas combinaciones distintas de `cargando`, `datos` (nulo o presente) y `error` (nulo o presente) admite el tipo?",
    code: code("ts", `
interface Estado {
  cargando: boolean;
  datos: User | null;
  error: string | null;
}
`),
    options: opts("3", "6", "8", "4"),
    correct: "c",
    explanation:
      "2 × 2 × 2 = 8 combinaciones (se comprobó asignando las ocho a `Estado`: todas compilan). Solo tres tienen sentido; las otras cinco (cargando y con error, con datos y con error, sin nada...) son estados imposibles que el tipo deja pasar y que acaban en pantallas rotas. Una unión discriminada representa solo los estados válidos.",
  },
  {
    id: "ud-estrechar-con-return",
    kind: "opcion",
    concepts: ["ts.uniones-discriminadas"],
    difficulty: "base",
    prompt: "Tras el `return` temprano, ¿qué tipo tiene `p` en la última línea?",
    code: code("ts", `
type Peticion =
  | { status: "cargando" }
  | { status: "exito"; datos: string[] }
  | { status: "error"; mensaje: string };

function pintar(p: Peticion) {
  if (p.status === "cargando") return;
  p; // ¿qué tipo tiene p aquí?
}
`),
    options: opts(
      "`Peticion`, sin cambios",
      "`{ status: \"exito\"; datos: string[] } | { status: \"error\"; mensaje: string }`",
      "`{ status: \"cargando\" }`",
      "`never`",
    ),
    correct: "b",
    explanation:
      "`status` es una propiedad con tipo literal distinto en cada miembro (el discriminante), así que la comparación `p.status === \"cargando\"` estrecha la unión. Tras el `return` el análisis de flujo sabe que ese miembro quedó descartado y `p` conserva solo los otros dos.",
  },
  {
    id: "ud-exhaustividad-never",
    kind: "opcion",
    concepts: ["ts.uniones-discriminadas"],
    difficulty: "trampa",
    prompt:
      "Añades el miembro `{ status: \"vacio\" }` a la unión `Peticion` y te olvidas de actualizar esta función. ¿Qué dice el compilador?",
    code: code("ts", `
type Peticion =
  | { status: "cargando" }
  | { status: "exito"; datos: string[] }
  | { status: "error"; mensaje: string }
  | { status: "vacio" };

function titulo(p: Peticion): string {
  switch (p.status) {
    case "cargando":
      return "Cargando";
    case "exito":
      return "Listo";
    case "error":
      return p.mensaje;
    default: {
      const _exhaustivo: never = p;
      return _exhaustivo;
    }
  }
}
`),
    options: opts(
      "Nada: el `default` cubre el caso que falta",
      "Error TS2322: `{ status: \"vacio\" }` no es asignable a `never`, en la línea de `_exhaustivo`",
      "Error TS2366: la función no devuelve un valor en todos los caminos",
      "Error TS2367: la comparación `p.status` no tiene solape",
    ),
    correct: "b",
    explanation:
      "En el `default` la unión ya ha perdido los miembros tratados y queda `{ status: \"vacio\" }`. Asignarlo a `never` es un error porque ningún tipo es asignable a `never` (salvo el propio `never`): ese error es el aviso. Si no hubiera comprobación en el `default`, el compilador no diría nada y el valor `\"vacio\"` caería en un camino que nadie escribió.",
  },
  {
    id: "ud-sin-default-ts2366",
    kind: "opcion",
    concepts: ["ts.uniones-discriminadas"],
    difficulty: "trampa",
    prompt:
      "La misma función, ahora sin `default`, con el tipo de retorno `string` declarado y el miembro `\"vacio\"` sin tratar. ¿Qué ocurre?",
    code: code("ts", `
type Peticion =
  | { status: "cargando" }
  | { status: "exito"; datos: string[] }
  | { status: "error"; mensaje: string }
  | { status: "vacio" };

function titulo(p: Peticion): string {
  switch (p.status) {
    case "cargando":
      return "Cargando";
    case "exito":
      return "Listo";
    case "error":
      return p.mensaje;
  }
}
`),
    options: opts(
      "Compila: en JavaScript la función devolvería `undefined` y no es un error",
      "Error TS2322: `undefined` no es asignable a `string`",
      "Error TS7030: no todos los caminos devuelven un valor",
      "Error TS2366: la función no tiene un `return` final y su tipo de retorno no incluye `undefined`",
    ),
    correct: "d",
    explanation:
      "Cuando el `switch` no cubre toda la unión, queda un camino sin `return` y el retorno declarado es `string`, no `string | undefined`: TS2366 (se comprobó con TypeScript 5.9.3). Es otra forma de exhaustividad. TS7030 solo aparece con la opción `noImplicitReturns`, que `strict` no activa. Lo que no sirve es un `default` que cubra todo con un valor por defecto: silencia al compilador.",
  },
  {
    id: "ud-literal-ensanchado",
    kind: "opcion",
    concepts: ["ts.uniones-discriminadas"],
    difficulty: "trampa",
    prompt: "Guardas la respuesta en una constante y se la pasas a la función. ¿Qué ocurre?",
    code: code("ts", `
type Peticion =
  | { status: "cargando" }
  | { status: "exito"; datos: string[] };

function mostrar(p: Peticion) {}

const respuesta = { status: "exito", datos: ["a"] };
mostrar(respuesta);
`),
    options: opts(
      "Error TS2345: la propiedad `status` se ha ensanchado a `string`, que no es el literal `\"exito\"`",
      "Compila: `const` hace que las propiedades del objeto sean literales",
      "Error TS2339: `datos` no existe en `{ status: string }`",
      "Error TS2322: la constante debería declarar el tipo `Peticion`",
    ),
    correct: "a",
    explanation:
      "`const` impide reasignar la variable, pero las propiedades de un objeto literal siguen siendo mutables y TypeScript las infiere ensanchadas: `{ status: string; datos: string[] }`, que no es asignable a la unión. Se arregla anotando el tipo (`const r: Peticion = ...`), con `as const` o con `satisfies Peticion` (todas lo resuelven).",
  },
  {
    id: "tg-predicado-else",
    kind: "opcion",
    concepts: ["ts.type-guards"],
    difficulty: "base",
    prompt: "¿Qué tipo tiene `v` dentro del `if`?",
    code: code("ts", `
function esTexto(x: unknown): x is string {
  return typeof x === "string";
}

function f(v: string | number) {
  if (!esTexto(v)) {
    v; // ¿qué tipo tiene v aquí?
  }
}
`),
    options: opts("`string`", "`string | number`", "`number`", "`never`"),
    correct: "c",
    explanation:
      "Un predicado de tipo `x is string` le dice al compilador: si la función devuelve `true`, el argumento es `string`; si devuelve `false`, no lo es. En la rama negada se descarta `string` de `string | number` y queda `number`.",
  },
  {
    id: "tg-guard-miente",
    kind: "opcion",
    concepts: ["ts.type-guards"],
    difficulty: "trampa",
    prompt: "El predicado de `esUser` no comprueba lo que promete. ¿Qué pasa con este código?",
    code: code("ts", `
interface User {
  id: number;
  nombre: string;
}

function esUser(x: unknown): x is User {
  return typeof x === "object";
}

const dato: unknown = JSON.parse('{"id":"7"}');

if (esUser(dato)) {
  const mayus = dato.nombre.toUpperCase();
}
`),
    options: opts(
      "Error TS2339: la propiedad `nombre` no existe en `User`",
      "Compila sin errores y en ejecución lanza un `TypeError` al leer `toUpperCase` de `undefined`",
      "Compila y `mayus` vale `undefined`",
      "Error TS2677: un predicado de tipo debe ser asignable a su parámetro",
    ),
    correct: "b",
    explanation:
      "El compilador **no comprueba** que el cuerpo del guard haga lo que dice el predicado: confía en él. `typeof x === \"object\"` es verdadero para el objeto parseado, así que `dato` pasa a ser `User` aunque `nombre` no exista, y `dato.nombre.toUpperCase()` lanza `TypeError: Cannot read properties of undefined`. Un guard que miente convierte `unknown` en una mentira con aspecto de tipo.",
  },
  {
    id: "tg-predicado-falsy",
    kind: "opcion",
    concepts: ["ts.type-guards"],
    difficulty: "trampa",
    prompt: "Este guard funciona con casi todos los valores. ¿Qué tipo infiere el compilador para `n` en el `else` y qué problema hay?",
    code: code("ts", `
function tieneValor(n: number | undefined): n is number {
  return !!n;
}

function f(n: number | undefined) {
  if (tieneValor(n)) {
    // n: number
  } else {
    n; // ¿qué tipo tiene n aquí?
  }
}
`),
    options: opts(
      "`number | undefined`: el compilador no estrecha en el `else`",
      "`0 | undefined`, que es exactamente lo que puede llegar",
      "`never`",
      "`undefined`, pero en ejecución también llega `0`: el predicado dice una mentira por el lado falso",
    ),
    correct: "d",
    explanation:
      "Los predicados tienen semántica \"si y solo si\": `true` significa que es `number`, y `false` que **no** lo es. El compilador así lo cree y deja `undefined` en el `else`, pero `!!0` es `false` y el `0` acaba ahí: el tipo dice `undefined` y el valor es `0`. El manual de TypeScript 5.5 lo explica con el filtro `score => !!score`, que descarta los ceros y falsea una media. Para filtrar nulos, compara de forma explícita: `n !== undefined`.",
  },
  {
    id: "tg-asserts-anotacion",
    kind: "opcion",
    concepts: ["ts.type-guards"],
    difficulty: "trampa",
    prompt: "Escribes la función de aserción como una flecha asignada a una constante, sin anotar su tipo. ¿Qué dice el compilador al usarla?",
    code: code("ts", `
const asegurarTexto = (x: unknown): asserts x is string => {
  if (typeof x !== "string") throw new Error("no es texto");
};

function f(v: unknown) {
  asegurarTexto(v);
  v.toUpperCase();
}
`),
    options: opts(
      "Error TS2775: las aserciones exigen que todo nombre del objetivo de la llamada tenga una anotación de tipo explícita; por eso `v` sigue siendo `unknown`",
      "Compila: tras la llamada `v` es `string`",
      "Error TS2322: una flecha no puede devolver `asserts`",
      "Error TS2677: `asserts` solo se puede usar con una condición, no con `is`",
    ),
    correct: "a",
    explanation:
      "Para que el análisis de flujo aplique una aserción, el nombre que se llama debe estar declarado con una anotación de tipo explícita; una declaración `function asegurarTexto(...)` lo cumple, una `const` con una flecha sin tipo no. El compilador da TS2775 y, como la aserción no se aplica, `v.toUpperCase()` también falla con TS18046 (`v` es `unknown`). Se comprobó con TypeScript 5.9.3; con una `function` normal compila.",
  },
  {
    id: "tg-filter-inferido",
    kind: "opcion",
    concepts: ["ts.type-guards"],
    difficulty: "trampa",
    prompt: "Con TypeScript 5.9 (recuerda que desde 5.5 se infieren algunos predicados), ¿qué tipo tienen `a` y `b`?",
    code: code("ts", `
const nums = [1, null, 3, null];

const a = nums.filter((n) => n !== null);
const b = nums.filter((n) => !!n);
`),
    options: opts(
      "`a` y `b` son `number[]`",
      "`a` y `b` son `(number | null)[]`",
      "`a` es `number[]` y `b` es `(number | null)[]`",
      "`a` es `(number | null)[]` y `b` es `number[]`",
    ),
    correct: "c",
    explanation:
      "Desde TypeScript 5.5 se infiere un predicado cuando la función es una expresión booleana ligada a un estrechamiento del parámetro y vale \"si y solo si\". `n !== null` cumple eso, así que `a` es `number[]`. `!!n` no: un `false` podría ser `null` **o** `0`, así que no se infiere predicado y `b` sigue siendo `(number | null)[]` (y, de paso, descartaría los ceros).",
  },
  {
    id: "ud-reductor-assertnever",
    kind: "predecir",
    concepts: ["ts.uniones-discriminadas", "ts.type-guards"],
    difficulty: "base",
    prompt:
      "Un reductor con un `default` que llama a `assertNever`. Los tipos ya están borrados. ¿Qué imprime este código?",
    code: code("js", `
function assertNever(x) {
  throw new Error(\`Acción desconocida: \${x.tipo}\`);
}

function reducir(total, accion) {
  switch (accion.tipo) {
    case "sumar":
      return total + accion.cantidad;
    case "reiniciar":
      return 0;
    default:
      return assertNever(accion);
  }
}

let total = 0;
const acciones = [
  { tipo: "sumar", cantidad: 5 },
  { tipo: "sumar", cantidad: 2 },
  { tipo: "reiniciar" },
  { tipo: "sumar", cantidad: 3 },
];
for (const accion of acciones) total = reducir(total, accion);
console.log(total);

try {
  reducir(total, { tipo: "restar", cantidad: 1 });
} catch (e) {
  console.log(e.message);
}
`),
    options: opts(
      "10\nAcción desconocida: restar",
      "3\nAcción desconocida: restar",
      "3\nundefined",
      "0\nAcción desconocida: restar",
    ),
    correct: "b",
    explanation:
      "5 + 2 = 7, `reiniciar` lo pone a 0 y la última suma deja 3. La acción `restar` no coincide con ningún `case`, cae en el `default` y `assertNever` lanza un `Error`. En compilación el `default` sirve para que añadir una acción nueva sin tratarla sea un error de tipos; en ejecución sirve de red de seguridad con datos que no cumplen el tipo.",
  },
];
