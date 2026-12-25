import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "tp-union-literal",
    kind: "opcion",
    concepts: ["reactts.props"],
    difficulty: "trampa",
    prompt:
      "Quieres que `<Boton variante=\"primray\">` sea un error de compilación y que `variante` se pueda omitir (por defecto, `\"primario\"`). ¿Qué declaración de la prop lo consigue (con `strict`)?",
    code: code("tsx", `
interface BotonProps {
  variante?: /* ¿qué tipo? */;
  children: React.ReactNode;
}
`),
    options: opts(
      "`variante?: string`",
      "`variante?: string | \"primario\" | \"secundario\"`",
      "`variante: \"primario\" | \"secundario\"`",
      "`variante?: \"primario\" | \"secundario\"`",
    ),
    correct: "d",
    explanation:
      "Hace falta una unión de literales (para rechazar `\"primray\"`, error TS2322) y el `?` (para poder omitirla). `string` acepta cualquier cosa. `string | \"primario\" | \"secundario\"` se reduce a `string`: los literales desaparecen dentro del `string`, así que tampoco detecta el error. Sin `?`, omitir la prop es un error. Verificado con el compilador de TypeScript 5.9.3 y los tipos de `@types/react` 19.3 sobre las cuatro variantes.",
  },
  {
    id: "tp-children-tipo",
    kind: "opcion",
    concepts: ["reactts.props"],
    difficulty: "base",
    prompt:
      "`Card` debe aceptar como hijos texto, números, elementos, arrays y `null` (`<Card>hola</Card>`, `<Card>{3}</Card>`, `<Card><p /></Card>`…). ¿Qué tipo declaras para `children`?",
    options: opts(
      "`React.ReactNode`: la unión de todo lo que se puede pasar como hijo en JSX",
      "`React.ReactElement`: es el tipo de lo que devuelve JSX",
      "`JSX.Element`: el tipo del resultado de una expresión JSX",
      "`string | number`",
    ),
    correct: "a",
    explanation:
      "La documentación de React lo explica: `ReactNode` es la unión de todo lo que puede pasarse como hijo y `ReactElement` solo admite elementos JSX, no primitivos como cadenas o números (con `ReactElement`, `<Card>hola</Card>` da TS2747). `JSX.Element` ya no existe como espacio de nombres global con los tipos de React 19: el compilador da \"Cannot find namespace 'JSX'\" (en React 19 se usa `React.JSX`), y aunque existiera describe un elemento, no texto. Verificado con el compilador.",
  },
  {
    id: "tp-defaults-react19",
    kind: "opcion",
    concepts: ["reactts.props"],
    difficulty: "trampa",
    prompt:
      "En React 19, ¿cómo das el valor por defecto `2` a una prop opcional `nivel` de un componente de función y qué tipo tiene `nivel` dentro del componente?",
    options: opts(
      "Con `Tarjeta.defaultProps = { nivel: 2 }`, que React 19 sigue aplicando a componentes de función",
      "Con `static defaultProps = { nivel: 2 }` dentro del componente de función",
      "Con un parámetro desestructurado con valor por defecto, `function Tarjeta({ nivel = 2 }: Props)`, con `nivel?: number` en `Props`: dentro, `nivel` es `number`",
      "Con `const [nivel] = useState(2)`: es lo único que React 19 permite",
    ),
    correct: "c",
    explanation:
      "La guía de actualización a React 19 dice que se elimina `defaultProps` de los componentes de función a favor de los parámetros por defecto de ES6 (las clases lo conservan). Lo comprobamos ejecutando React 19.3: con JSX (`react/jsx-runtime`) y `Tarjeta.defaultProps = { nivel: 2 }` la prop sigue siendo `undefined`. Con `nivel = 2`, TypeScript quita `undefined` del tipo dentro del componente: `nivel` es `number`.",
  },
  {
    id: "tp-evento-extraido",
    kind: "opcion",
    concepts: ["reactts.eventos-refs"],
    difficulty: "base",
    prompt:
      "Con `strict`, `onChange={(e) => setQ(e.target.value)}` en línea compila. Pero al extraer la función da un error. ¿Por qué y cómo se arregla bien?",
    code: code("tsx", `
function Buscador() {
  const [q, setQ] = useState("");
  function alCambiar(e) {
    setQ(e.target.value);
  }
  return <input value={q} onChange={alCambiar} />;
}
`),
    options: opts(
      "Porque `e.target` no existe en los eventos de React; hay que usar `e.nativeEvent.target`",
      "Porque en línea TypeScript infiere `e` del tipo de la prop `onChange` (tipado contextual) y la función suelta no tiene ese contexto: `e` es `any` implícito (TS7006). Se arregla con `e: React.ChangeEvent<HTMLInputElement>`",
      "Porque solo las funciones flecha pueden ser manejadores de eventos",
      "Porque `e` es un `Event` del DOM; se arregla con `e: Event`",
    ),
    correct: "b",
    explanation:
      "La documentación de React: el tipo del evento suele poder inferirse del manejador, pero al extraer la función hay que declararlo explícitamente (su ejemplo es `React.ChangeEvent<HTMLInputElement>`). Comprobado con el compilador: sin tipo, TS7006 (`any` implícito); con `e: Event`, `onChange={alCambiar}` da TS2322 porque el evento de React no es un `Event` del DOM; las funciones `function` sirven igual que las flechas.",
  },
  {
    id: "tp-target-currenttarget",
    kind: "opcion",
    concepts: ["reactts.eventos-refs"],
    difficulty: "trampa",
    prompt:
      "El botón lleva `data-id=\"7\"` y contiene un `<span>`. Con `strict`, ¿cuál de estas expresiones, dentro de `alPulsar`, compila y devuelve siempre `\"7\"`, también cuando el usuario pulsa sobre el texto del `<span>`?",
    code: code("tsx", `
function alPulsar(e: React.MouseEvent<HTMLButtonElement>) {
  const id = /* ¿qué expresión? */;
}

<button data-id="7" onClick={alPulsar}>
  <span>Elegir</span>
</button>
`),
    options: opts(
      "`e.dataset.id`",
      "`e.target.dataset.id`",
      "`(e.target as HTMLButtonElement).dataset.id`",
      "`e.currentTarget.dataset.id`",
    ),
    correct: "d",
    explanation:
      "En `MouseEvent<HTMLButtonElement>`, `currentTarget` es `EventTarget & HTMLButtonElement`: el elemento donde está puesto el manejador, el botón. `target` es solo `EventTarget`: el nodo donde empezó el evento (puede ser el `<span>`), y por eso `e.target.dataset` no compila (TS2339). Con la aserción `as HTMLButtonElement` sí compila, pero es una mentira: al pulsar sobre el `<span>` el `target` es el `<span>`, y `dataset.id` es `undefined` (comprobado con React 19.3: `target` = SPAN, `currentTarget` = BUTTON).",
  },
  {
    id: "tp-useref-null",
    kind: "opcion",
    concepts: ["reactts.eventos-refs"],
    difficulty: "trampa",
    prompt:
      "Con `strict`, ¿qué dice el compilador sobre `inputRef.current.focus()` y qué corrección respeta lo que pasa en ejecución?",
    code: code("tsx", `
const inputRef = useRef<HTMLInputElement>(null);

function enfocar() {
  inputRef.current.focus();
}

return <input ref={inputRef} />;
`),
    options: opts(
      "Dice TS18047 (`'inputRef.current' is possibly 'null'`): el valor es `null` hasta que React monta el nodo y vuelve a serlo al desmontarlo. Se comprueba con `inputRef.current?.focus()`",
      "No dice nada: desde React 19 los tipos de `useRef` ya garantizan que `current` es el nodo",
      "Dice TS18047, y la corrección es `inputRef.current!.focus()`: el compilador se calla y el código es igual de seguro",
      "Dice que falta el argumento de `useRef`; se arregla con `useRef<HTMLInputElement>()`",
    ),
    correct: "a",
    explanation:
      "`useRef<HTMLInputElement>(null)` devuelve `RefObject<HTMLInputElement | null>` (verificado), y el compilador avisa con TS18047. La documentación de `useRef` dice que React asigna el nodo tras crearlo y vuelve a poner `current` a `null` cuando el nodo sale de la pantalla: la comprobación refleja esa realidad. `!` solo silencia al compilador, no hace que el nodo exista. La opción d es incorrecta por partida doble: el argumento sí está, y `useRef<HTMLInputElement>()` sin argumento es un error en los tipos de React 19 (TS2554), que la guía de actualización cita como cambio.",
  },
  {
    id: "tp-ref-como-prop",
    kind: "opcion",
    concepts: ["reactts.eventos-refs"],
    difficulty: "trampa",
    prompt:
      "`CampoTexto` recibe la ref del padre y se la pasa a su `<input>`. ¿Qué tipo debe tener la prop `inputRef` para aceptar lo que devuelve `useRef<HTMLInputElement>(null)`?",
    code: code("tsx", `
function CampoTexto({ inputRef }: { inputRef: /* ¿qué tipo? */ }) {
  return <input ref={inputRef} />;
}

function Formulario() {
  const r = useRef<HTMLInputElement>(null);
  return <CampoTexto inputRef={r} />;
}
`),
    options: opts(
      "`React.RefObject<HTMLInputElement>`",
      "`HTMLInputElement | null`",
      "`React.RefObject<HTMLInputElement | null>`",
      "`{ current: HTMLInputElement }`",
    ),
    correct: "c",
    explanation:
      "Lo que devuelve `useRef<HTMLInputElement>(null)` es un `RefObject<HTMLInputElement | null>`. Declarar la prop como `RefObject<HTMLInputElement>` da TS2322: `null` no es asignable a `HTMLInputElement` (comprobado con el compilador). `HTMLInputElement | null` es el tipo de `.current`, no de la ref, y `{ current: HTMLInputElement }` tiene el mismo problema que la opción a. Desde React 19 también puedes recibir `ref` como una prop normal (típicamente `Ref<HTMLInputElement>`).",
  },
  {
    id: "tp-formdata-tipo",
    kind: "opcion",
    concepts: ["reactts.eventos-refs"],
    difficulty: "trampa",
    prompt:
      "Con `strict`, ¿qué tipo tiene `q` y qué hace falta antes de pasarlo a `onBuscar(q: string)`?",
    code: code("tsx", `
function alEnviar(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const q = new FormData(e.currentTarget).get("q");
  onBuscar(q);
}
`),
    options: opts(
      "`string`: nada, ya se puede pasar",
      "`FormDataEntryValue | null` (`string | File | null`): hay que comprobar `typeof q === \"string\"` antes",
      "`string | null`: basta con descartar `null`",
      "`any`: `FormData` no tiene tipos",
    ),
    correct: "b",
    explanation:
      "`FormData.get` devuelve `FormDataEntryValue | null`, y `FormDataEntryValue` es `File | string`: un campo del formulario puede ser un archivo. Comprobado con el compilador (tipos DOM de TypeScript 5.9.3): pasar `q` sin más da TS2345. Descartar solo `null` no basta porque queda `File`. `e.currentTarget` está tipado como `EventTarget & HTMLFormElement` gracias al genérico de `FormEvent<HTMLFormElement>`.",
  },
  {
    id: "tp-modelo-defaults",
    kind: "predecir",
    concepts: ["reactts.props"],
    difficulty: "trampa",
    prompt:
      "Los props de un componente de función llegan en un objeto y se desestructuran como cualquier parámetro. Simulación en JS puro: ¿qué imprime?",
    code: code("js", `
function Etiqueta({ texto, color = "gris" }) {
  return texto + ":" + color;
}

const props = { texto: "a" };
console.log(
  Etiqueta(props),
  Etiqueta({ ...props, color: undefined }),
  Etiqueta({ ...props, color: null }),
  Etiqueta({ ...props, color: "" }),
);
`),
    options: opts(
      "a:gris a:gris a:gris a:gris",
      "a:gris a:gris a:null a:",
      "a:gris a:undefined a:null a:",
      "a:gris a:gris a:null a:gris",
    ),
    correct: "b",
    explanation:
      "Un valor por defecto de la desestructuración solo se aplica cuando el valor es `undefined`: ni `null` ni la cadena vacía lo activan. Comprobado también con React 19.3: `<Etiqueta color={undefined} />` usa `gris`, `<Etiqueta color={null} />` recibe `null`. Por eso, si quieres que `null` sea válido, hay que tiparlo (`color?: string | null`) y decidir qué hacer con él.",
  },
  {
    id: "tp-modelo-target",
    kind: "predecir",
    concepts: ["reactts.eventos-refs"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de un evento que burbujea: se pulsa un `<span>` dentro de un `<button>` con manejador. `target` es el nodo donde empezó el evento y `currentTarget` el nodo cuyo manejador se está ejecutando. ¿Qué imprime?",
    code: code("js", `
const boton = { tag: "BUTTON", padre: null };
const span = { tag: "SPAN", padre: boton };

const manejadores = new Map([
  [boton, (e) => console.log(e.target.tag + "/" + e.currentTarget.tag)],
]);

function despachar(origen) {
  const e = { target: origen, currentTarget: null };
  for (let nodo = origen; nodo; nodo = nodo.padre) {
    e.currentTarget = nodo;
    manejadores.get(nodo)?.(e);
  }
}

despachar(span);
`),
    options: opts("BUTTON/BUTTON", "SPAN/SPAN", "SPAN/BUTTON", "BUTTON/SPAN"),
    correct: "c",
    explanation:
      "El evento nace en el `span` (`target`) y sube hasta el `button`, donde está el manejador (`currentTarget`). Es lo que hace React 19.3 con un clic real sobre un `<span>` dentro de un `<button>`: `target` = SPAN y `currentTarget` = BUTTON (comprobado ejecutándolo). Por eso en los tipos `currentTarget` es el elemento del genérico (`HTMLButtonElement`) y `target` es solo `EventTarget`.",
  },
  {
    id: "tp-modelo-valor-string",
    kind: "predecir",
    concepts: ["reactts.eventos-refs"],
    difficulty: "base",
    prompt:
      "Un `<input type=\"number\">` entrega su valor en `e.target.value`. Simulación en JS con un evento falso con el mismo valor que daría el navegador (`\"5\"`): ¿qué imprime?",
    code: code("js", `
const e = { target: { type: "number", value: "5" } };

const cantidad = e.target.value;
console.log(typeof cantidad, cantidad + 1, Number(cantidad) + 1, cantidad * 2);
`),
    options: opts("string 51 6 10", "number 6 6 10", "string 6 6 10", "string 51 6 NaN"),
    correct: "a",
    explanation:
      "El valor de un input es siempre una cadena, también si es de tipo `number` (comprobado con React 19.3: `typeof e.target.value` es `string`). Por eso los tipos dicen `value: string` y `cantidad + 1` concatena (\"51\") sin ningún error de TypeScript. Hay que convertir explícitamente (`Number(...)`). El `*` sí convierte la cadena a número, por eso da 10.",
  },
];
