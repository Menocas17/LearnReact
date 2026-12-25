import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ert-dispatch-valido",
    kind: "opcion",
    concepts: ["reactts.estado-reducers"],
    difficulty: "base",
    prompt:
      "El carrito usa esta unión de acciones con `useReducer`. Con `strict` activado, ¿cuál de estas cuatro llamadas a `dispatch` compila sin errores?",
    code: code("tsx", `
import { useReducer } from "react";

type Action =
  | { type: "add"; sku: string }
  | { type: "remove"; sku: string }
  | { type: "clear" };
type State = { items: string[] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return { items: [...state.items, action.sku] };
    case "remove":
      return { items: state.items.filter((s) => s !== action.sku) };
    case "clear":
      return { items: [] };
  }
}

function Carrito() {
  const [state, dispatch] = useReducer(reducer, { items: [] });
  // ¿cuál de las cuatro llamadas compila?
}
`),
    options: opts(
      'dispatch({ type: "add" })',
      'dispatch({ type: "clear", sku: "a" })',
      'dispatch({ type: "remove", sku: "a" })',
      'dispatch({ type: "ADD", sku: "a" })',
    ),
    correct: "c",
    explanation:
      "`dispatch` acepta un `Action`, y `Action` es una unión discriminada por `type`: cada variante exige exactamente sus campos. `{ type: \"add\" }` falla porque falta `sku` (TS2345); `{ type: \"clear\", sku: \"a\" }` falla porque `clear` no tiene `sku` (TS2353, propiedad de más en un literal); `\"ADD\"` no es ninguno de los literales (TS2820, con sugerencia «Did you mean \"add\"?»). Solo `remove` con `sku` encaja. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "ert-default-silencioso",
    kind: "predecir",
    concepts: ["reactts.estado-reducers"],
    difficulty: "trampa",
    prompt:
      "Dos reducers escritos en JavaScript puro, sin tipos, ante una acción con el `type` mal escrito. Cada línea de `console.log` muestra el resultado de uno. ¿Qué imprime el código?",
    code: code("js", `
function permisivo(state, action) {
  switch (action.type) {
    case "add":
      return [...state, action.sku];
    case "clear":
      return [];
    default:
      return state;
  }
}

function estricto(state, action) {
  switch (action.type) {
    case "add":
      return [...state, action.sku];
    case "clear":
      return [];
    default:
      throw new Error("Acción desconocida: " + action.type);
  }
}

const acciones = [
  { type: "add", sku: "a" },
  { type: "ADD", sku: "b" },
  { type: "add", sku: "c" },
];

let a = [];
for (const accion of acciones) a = permisivo(a, accion);
console.log(a.join());

let b = [];
try {
  for (const accion of acciones) b = estricto(b, accion);
} catch (e) {
  console.log(e.message + " | " + b.join());
}
`),
    options: opts(
      "a,b,c\nAcción desconocida: ADD | a,b",
      "a,c\nAcción desconocida: ADD | a",
      "a,c\nAcción desconocida: ADD | a,c",
      "a,b,c\nAcción desconocida: ADD | a",
    ),
    correct: "b",
    explanation:
      "El reducer permisivo ignora la acción `\"ADD\"` en la rama `default` y sigue: queda `a,c`, sin ningún aviso. El estricto lanza en cuanto la ve, y `b` conserva lo que había antes del fallo (`a`). Por eso un typo en `type` es un bug silencioso en JavaScript, y por eso lo útil es que el compilador lo rechace antes de ejecutar: los tipos no existen en tiempo de ejecución, así que en el navegador el reducer sigue siendo igual de permisivo.",
  },
  {
    id: "ert-exhaustividad",
    kind: "opcion",
    concepts: ["reactts.estado-reducers"],
    difficulty: "trampa",
    prompt:
      "Un compañero añade la acción `{ type: \"reset\" }` a la unión `Action` pero se olvida de escribir su `case` en el reducer, que no tiene `default` y declara el tipo de retorno `State`. Con `strict`, ¿qué ocurre al compilar?",
    code: code("ts", `
type State = { n: number };
type Action =
  | { type: "inc" }
  | { type: "dec" }
  | { type: "reset" }; // ← nueva

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "inc":
      return { n: state.n + 1 };
    case "dec":
      return { n: state.n - 1 };
  }
}
`),
    options: opts(
      "Compila sin avisos y, al despachar `reset`, el reducer devuelve `undefined` en ejecución",
      "Error en cada sitio donde se hace `dispatch({ type: \"reset\" })`, porque el reducer no lo admite",
      "Compila: `strict` no comprueba que un `switch` cubra todas las variantes",
      "Error en el reducer: la función no devuelve nada para `reset` y su tipo de retorno no incluye `undefined` (TS2366)",
    ),
    correct: "d",
    explanation:
      "Al añadir `reset`, el `switch` ya no cubre toda la unión y hay un camino que termina sin `return`; como el tipo de retorno es `State` (no incluye `undefined`), el compilador da TS2366 «Function lacks ending return statement and return type does not include 'undefined'» en el reducer. Los `dispatch({ type: \"reset\" })` son válidos (la unión lo admite): el error aparece donde falta el `case`, que es justo lo que quieres. Con un `default` que asigna `action` a una variable de tipo `never` obtienes el mismo aviso con un mensaje más explícito. Con `default: return state` no habría aviso ninguno. Comprobado con TypeScript 5.9.3.",
  },
  {
    id: "ert-context-null-bang",
    kind: "opcion",
    concepts: ["reactts.estado-reducers"],
    difficulty: "trampa",
    prompt:
      "Este contexto se crea con `null!`. `InsigniaCarrito` se monta en la página de error, que está **fuera** de `<CartProvider>`. ¿Qué ocurre?",
    code: code("tsx", `
import { createContext, useContext } from "react";

type CartContextValue = { count: number; add(): void };

const CartContext = createContext<CartContextValue>(null!);

export function useCart() {
  return useContext(CartContext);
}

export function InsigniaCarrito() {
  const cart = useCart();
  return <span>{cart.count}</span>;
}
`),
    options: opts(
      "Compila sin error de tipos, y al renderizar fuera del proveedor se lanza un TypeError (el valor es null)",
      "No compila: `null` no es asignable a `CartContextValue` (TS2345) y el código no llega a ejecutarse",
      "Compila, y fuera del proveedor `cart.count` vale `undefined`: la insignia se renderiza vacía",
      "Compila, y fuera del proveedor React lanza un error propio que dice qué proveedor falta",
    ),
    correct: "a",
    explanation:
      "`null!` (aserción de no nulo) le dice al compilador «confía en mí»: el argumento pasa de tipo `never` a `CartContextValue` y no hay error (un `null` a secas sí daría TS2345). Pero el valor real sigue siendo `null`: React devuelve el valor por defecto cuando no hay proveedor encima (así lo documenta react.dev), y `cart.count` sobre `null` lanza un `TypeError`. El tipo prometía un `CartContextValue` que en ese árbol no existe. Comprobado con TypeScript 5.9.3 y renderizando con React 19.3 (`react-dom/server`).",
  },
  {
    id: "ert-hook-con-guarda",
    kind: "opcion",
    concepts: ["reactts.estado-reducers"],
    difficulty: "base",
    prompt:
      "El contexto es `createContext<CartContextValue | null>(null)` y quieres un `useCart()` cuyo tipo de retorno sea `CartContextValue` (sin `null`). ¿Cuál de estas implementaciones es la correcta, es decir, la que además de dar el tipo avisa con un error claro si falta el proveedor?",
    code: code("tsx", `
import { createContext, useContext } from "react";

type CartContextValue = { count: number };
const CartContext = createContext<CartContextValue | null>(null);

// ¿Cuál de las cuatro versiones de useCart es la correcta?
`),
    options: opts(
      "`return useContext(CartContext)!;`",
      "`return useContext(CartContext) as CartContextValue;`",
      "`const v = useContext(CartContext); if (v === null) throw new Error(\"useCart requiere <CartProvider>\"); return v;`",
      "`return useContext(CartContext) ?? ({} as CartContextValue);`",
    ),
    correct: "c",
    explanation:
      "Las cuatro compilan y devuelven `CartContextValue`, pero solo la tercera lo garantiza: comprueba el `null` en tiempo de ejecución y lanza un error con un mensaje útil; el compilador estrecha `v` a `CartContextValue` después del `throw`. La `!` y el `as` son mentiras al compilador (el valor sigue siendo `null` fuera del proveedor), y `?? ({} as …)` fabrica un objeto vacío que se hace pasar por el valor y falla más tarde, lejos del origen. Es el patrón que recomienda react.dev: crear el contexto con `| null` y quitar el `null` en el hook con una comprobación.",
  },
  {
    id: "ert-estado-inicial-ensanchado",
    kind: "opcion",
    concepts: ["reactts.estado-reducers"],
    difficulty: "trampa",
    prompt: "¿Qué ocurre al compilar este componente con `strict`?",
    code: code("tsx", `
import { useReducer } from "react";

type State = { status: "idle" | "loading" };
type Action = { type: "start" };

function reducer(state: State, action: Action): State {
  return { status: "loading" };
}

const initialState = { status: "idle" };

export function Carga() {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <button onClick={() => dispatch({ type: "start" })}>{state.status}</button>;
}
`),
    options: opts(
      "Compila: `useReducer` toma el tipo del estado de `initialState` y lo ajusta al del reducer",
      "Error en la llamada a `useReducer`: `initialState` tiene `status: string`, que no es asignable a `State`; se arregla escribiendo `const initialState: State = …`",
      "Error en `dispatch`: la acción `start` no está declarada en el estado",
      "Error: `useReducer` exige pasar el tipo del estado como argumento de tipo, `useReducer<State>(…)`",
    ),
    correct: "b",
    explanation:
      "Al declarar `const initialState = { status: \"idle\" }` sin anotación, TypeScript ensancha el literal: la propiedad `status` es `string` (el objeto es mutable, así que `\"idle\"` no se conserva). `useReducer` comprueba ese valor contra el `State` del reducer y falla (TS2345). La documentación de React lo resuelve así: «a menudo es mejor» poner el tipo en el estado inicial (`const initialState: State = …`) que pasar un argumento de tipo a `useReducer`. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "ert-usestate-vacio",
    kind: "opcion",
    concepts: ["reactts.estado-reducers", "reactts.hooks-genericos"],
    difficulty: "base",
    prompt:
      "Guardas los skus seleccionados con `useState([])`. ¿Qué tipo infiere TypeScript para `skus` y qué pasa con `setSkus([\"a\"])`?",
    code: code("tsx", `
import { useState } from "react";

export function Seleccion() {
  const [skus, setSkus] = useState([]);
  return <button onClick={() => setSkus(["a"])}>{skus.length}</button>;
}
`),
    options: opts(
      "`skus` es `string[]`: TypeScript lo deduce de la llamada a `setSkus`",
      "`skus` es `any[]` y todo compila",
      "`skus` es `unknown[]` y `setSkus([\"a\"])` compila",
      "`skus` es `never[]` y `setSkus([\"a\"])` da error; se arregla con `useState<string[]>([])`",
    ),
    correct: "d",
    explanation:
      "Un array literal vacío en modo estricto se infiere como `never[]`, y `useState` fija ese tipo para el estado y para el setter: `setSkus([\"a\"])` intenta meter un `string` donde solo cabe `never` (TS2322). TypeScript no mira cómo se usa el setter después. La solución es un argumento de tipo explícito: `useState<string[]>([])`. Con `useState(null)` pasa algo parecido: el estado es `null` y el setter solo acepta `null`; ahí hace falta `useState<Usuario | null>(null)`. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "ert-tupla-as-const",
    kind: "opcion",
    concepts: ["reactts.hooks-genericos"],
    difficulty: "trampa",
    prompt:
      "Este custom hook devuelve `[value, setValue]` sin más anotaciones. ¿Qué tipo tiene `n` en `const [n, setN] = useContador(0)`?",
    code: code("ts", `
import { useState } from "react";

export function useContador<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  return [value, setValue];
}

const [n, setN] = useContador(0);
`),
    options: opts(
      "`number | Dispatch<SetStateAction<number>>`: el retorno se infiere como un array de unión, no como una tupla",
      "`number`: la desestructuración respeta la posición de cada elemento",
      "`[number, Dispatch<SetStateAction<number>>]`",
      "`unknown`: `T` no se puede inferir desde un argumento literal",
    ),
    correct: "a",
    explanation:
      "Un array literal que no se devuelve con contexto de tupla se infiere como array: `(number | Dispatch<SetStateAction<number>>)[]`. Al desestructurarlo, **cada** variable recibe el tipo del elemento, la unión; `n + 1` ni siquiera compila. Se arregla devolviendo `[value, setValue] as const` (tupla de solo lectura) o anotando el tipo de retorno. `T` sí se infiere bien (`number`): el problema es solo la forma del retorno. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "ert-literal-ensanchado",
    kind: "opcion",
    concepts: ["reactts.hooks-genericos"],
    difficulty: "trampa",
    prompt:
      "Con este hook genérico, ¿qué tipo tiene `tema` y qué ocurre con `setTema(\"azul\")`?",
    code: code("ts", `
import { useState } from "react";

function usePreferencia<T>(clave: string, inicial: T) {
  const [valor, setValor] = useState<T>(inicial);
  return [valor, setValor] as const;
}

type Tema = "claro" | "oscuro";

const [tema, setTema] = usePreferencia("tema", "claro");
setTema("azul");
`),
    options: opts(
      "`tema` es `\"claro\"` y `setTema(\"azul\")` da error",
      "`tema` es `Tema` porque `Tema` está declarado en el archivo",
      "`tema` es `string` y `setTema(\"azul\")` compila: se pierde la restricción",
      "`tema` es `\"claro\" | \"oscuro\"` y `setTema(\"azul\")` da error",
    ),
    correct: "c",
    explanation:
      "Cuando `T` no tiene una restricción que lo obligue a conservar literales, el argumento `\"claro\"` se ensancha a `string`: `T = string`. El tipo `Tema` declarado en el archivo no interviene, porque nada lo conecta con la llamada. El remedio es pedirlo explícitamente: `usePreferencia<Tema>(\"tema\", \"claro\")`, con lo que `setTema(\"azul\")` sí da error. Comprobado con TypeScript 5.9.3.",
  },
  {
    id: "ert-json-parse-promesa",
    kind: "predecir",
    concepts: ["reactts.hooks-genericos"],
    difficulty: "trampa",
    prompt:
      "Un hook `useLocalStorage<number>(\"pagina\", 1)` promete devolver un `number`. Esta es su lectura desnuda de React, en JavaScript. En el almacén alguien dejó la cadena `\"7\"` (con comillas, JSON válido). ¿Qué imprime el código?",
    code: code("js", `
function leer(clave, inicial, almacen) {
  const raw = almacen.get(clave);
  if (raw === undefined) return inicial;
  try {
    return JSON.parse(raw);
  } catch {
    return inicial;
  }
}

const almacen = new Map([
  ["pagina", '"7"'],
  ["roto", "{x"],
]);

console.log(typeof leer("pagina", 1, almacen));
console.log(leer("roto", 1, almacen));
console.log(leer("falta", 1, almacen));
console.log(leer("pagina", 1, almacen) + 1);
`),
    options: opts(
      "number\n1\n1\n8",
      "string\n1\n1\n71",
      "string\n1\n1\n8",
      "number\n{x\n1\n71",
    ),
    correct: "b",
    explanation:
      "`JSON.parse('\"7\"')` devuelve la **cadena** `7`, no el número: `typeof` es `string` y `\"7\" + 1` concatena: `71`. El JSON roto cae en el `catch` y devuelve el valor inicial (`1`), igual que la clave que falta. Lección para los hooks genéricos: el argumento de tipo `<number>` es una promesa al compilador, no una comprobación; en el límite con datos externos (localStorage, red) quien lee tiene que validar, como verás con Zod. El compilador borra los tipos antes de ejecutar.",
  },
  {
    id: "ert-t-sin-inferencia",
    kind: "opcion",
    concepts: ["reactts.hooks-genericos"],
    difficulty: "base",
    prompt:
      "`useFetch<T>` solo usa `T` en el tipo de retorno. ¿Qué ocurre con `data?.nombre` en el componente?",
    code: code("tsx", `
import { useState } from "react";

function useFetch<T>(url: string) {
  const [data] = useState<T | null>(null);
  // … aquí iría el fetch de \`url\`
  return { data };
}

export function Perfil() {
  const { data } = useFetch("/api/usuario");
  return <p>{data?.nombre}</p>;
}
`),
    options: opts(
      "`data` es `any` y compila",
      "TypeScript deduce `T` mirando el texto de la URL",
      "Error en `useFetch(\"/api/usuario\")`: falta el argumento de tipo, no se puede omitir",
      "`T` no aparece en ningún argumento, así que se infiere `unknown`, y `data?.nombre` da error; hay que escribir `useFetch<Usuario>(…)`",
    ),
    correct: "d",
    explanation:
      "Sin ningún argumento del que sacar candidatos, `T` se infiere como `unknown` (no `any`) y acceder a `.nombre` es un error. Escribe el argumento de tipo explícito: `useFetch<Usuario>(\"/api/usuario\")`. Esa anotación es una afirmación tuya sobre lo que devuelve el servidor, no una comprobación: nada garantiza que la respuesta tenga esa forma. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
];
