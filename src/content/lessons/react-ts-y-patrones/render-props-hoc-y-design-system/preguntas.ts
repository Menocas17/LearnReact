import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rh-render-prop-estado",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "base",
    prompt:
      "`Toggle` es un componente con una render prop (`children` como función) que guarda su propio estado. Se usa dos veces. El usuario hace clic una sola vez en el botón A. ¿Qué texto muestra cada botón al terminar el clic?",
    code: code("tsx", `
function Toggle({ children }: { children: (s: { on: boolean; toggle: () => void }) => React.ReactNode }) {
  const [on, setOn] = useState(false);
  return children({ on, toggle: () => setOn((v) => !v) });
}

function App() {
  return (
    <>
      <Toggle>{({ on, toggle }) => <button id="a" onClick={toggle}>A {on ? "ON" : "OFF"}</button>}</Toggle>
      <Toggle>{({ on, toggle }) => <button id="b" onClick={toggle}>B {on ? "ON" : "OFF"}</button>}</Toggle>
    </>
  );
}
`),
    options: opts(
      "A ON y B ON: los dos Toggle comparten el estado",
      "A ON y B OFF: cada Toggle tiene su propio estado",
      "A OFF y B OFF: llamar a children como función no provoca un nuevo render",
      "Lanza un error: `children` no puede ser una función",
    ),
    correct: "b",
    explanation:
      "`Toggle` es un componente normal: cada vez que lo usas, React crea una instancia con su propio `useState`. La render prop solo le dice qué dibujar con ese estado; no lo comparte. El clic llama a `setOn` de la primera instancia, que se vuelve a renderizar y vuelve a llamar a su función hija. Comprobado con React 19.3 y un DOM simulado.",
  },
  {
    id: "rh-inline-memo",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "trampa",
    prompt:
      "`Lista` está envuelta en `memo` y recibe una render prop escrita en línea dentro del padre. El padre tiene un contador y el usuario hace clic dos veces en él. Contando el montaje inicial, ¿cuántas veces se ejecuta el cuerpo de `Lista`?",
    code: code("tsx", `
const Lista = memo(function Lista({ render }: { render: (s: string) => string }) {
  console.log("render de Lista");
  return <span>{render("x")}</span>;
});

function Padre() {
  const [n, setN] = useState(0);
  return (
    <div>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <Lista render={(s) => s.toUpperCase()} />
    </div>
  );
}
`),
    options: opts(
      "1: memo evita los demás renders porque la prop no cambia de significado",
      "2: una vez por cada clic, pero no en el montaje",
      "3: una vez en el montaje y otra por cada clic",
      "0: memo evita incluso el montaje inicial",
    ),
    correct: "c",
    explanation:
      "`memo` compara las props con `Object.is`. La función `(s) => s.toUpperCase()` se crea de nuevo en cada render del padre, así que es otra referencia aunque haga lo mismo, y `Lista` se vuelve a ejecutar. La doc heredada de React lo advierte para `PureComponent`: una render prop creada dentro de `render` anula su ventaja porque la comparación superficial siempre da `false`. Con una función declarada fuera del padre (referencia estable), el resultado sería 1. Comprobado con React 19.3.",
  },
  {
    id: "rh-hoc-identidad",
    kind: "predecir",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "trampa",
    prompt:
      "Un HOC es una función que recibe un componente y devuelve otro. Este código lo modela con funciones normales. ¿Qué imprime?",
    code: code("js", `
function withLabel(Component) {
  function WithLabel(props) {
    return Component({ ...props, label: "L" });
  }
  return WithLabel;
}

function Base() {
  return "x";
}
Base.estatico = "hola";

const fuera = withLabel(Base);
const dentro = () => withLabel(Base);

console.log(fuera === fuera);
console.log(dentro() === dentro());
console.log(fuera.estatico);
console.log(Base.estatico);
`),
    options: opts(
      "true\nfalse\nundefined\nhola",
      "true\ntrue\nundefined\nhola",
      "true\nfalse\nhola\nhola",
      "true\nfalse\nundefined\nundefined",
    ),
    correct: "a",
    explanation:
      "Cada llamada a `withLabel` crea una función `WithLabel` nueva: la que guardaste en `fuera` es siempre la misma, pero `dentro()` devuelve una distinta cada vez. En React, una identidad nueva en cada render significa un tipo de componente nuevo: el árbol se desmonta y se vuelve a montar y se pierde el estado (por eso la doc dice que no apliques un HOC dentro de render). Y las propiedades estáticas no se copian al componente envuelto: `fuera.estatico` es `undefined` y `Base.estatico` sigue siendo `\"hola\"`.",
  },
  {
    id: "rh-hoc-displayname",
    kind: "predecir",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "trampa",
    prompt:
      "Una convención de los HOC es dar al resultado un `displayName` que envuelva el del componente original, para que las DevTools lo muestren. ¿Qué imprime este código?",
    code: code("js", `
function named(prefix, Component) {
  const Wrapped = (props) => Component(props);
  Wrapped.displayName = prefix + "(" + (Component.displayName || Component.name) + ")";
  return Wrapped;
}

function Page() {}

const A = named("withAuth", named("withTheme", Page));
console.log(A.displayName);
console.log(Page.displayName);
console.log(named("connect", () => 1).displayName);
`),
    options: opts(
      "withAuth(withTheme(Page))\nundefined\nconnect(Wrapped)",
      "withAuth(withTheme(Page))\nPage\nconnect()",
      "withAuth(Wrapped)\nundefined\nconnect()",
      "withAuth(withTheme(Page))\nundefined\nconnect()",
    ),
    correct: "d",
    explanation:
      "Cada capa lee el `displayName` de la anterior, así que se anidan: `withAuth(withTheme(Page))`. `Page` no se toca (los HOC no deben mutar el original), por eso su `displayName` es `undefined`. La función flecha pasada directamente como argumento no recibe nombre (el nombre se infiere al asignar a una variable o propiedad, no al pasarla como argumento): `name` es una cadena vacía y queda `connect()`. Por eso un HOC real añade un valor de reserva como `\"Component\"`.",
  },
  {
    id: "rh-hook-no-comparte",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "base",
    prompt:
      "Sustituyes la render prop por un custom hook. `Cabecera` y `Lateral` llaman cada una a `useToggle()` y se muestran a la vez. El usuario hace clic en el botón de `Cabecera`. ¿Qué ve en `Lateral`?",
    code: code("tsx", `
function useToggle() {
  const [on, setOn] = useState(false);
  return [on, () => setOn((v) => !v)] as const;
}

function Cabecera() {
  const [on, toggle] = useToggle();
  return <button onClick={toggle}>Cabecera {String(on)}</button>;
}

function Lateral() {
  const [on] = useToggle();
  return <p>Lateral {String(on)}</p>;
}
`),
    options: opts(
      "Lateral true: el hook comparte el estado entre los componentes que lo llaman",
      "Lateral true, porque ambos componentes se renderizan en el mismo árbol",
      "Lateral false: cada llamada al hook tiene su estado independiente",
      "Un error: un hook solo puede llamarse una vez por árbol",
    ),
    correct: "c",
    explanation:
      "La doc de React lo dice con claridad: los custom hooks comparten *lógica con estado*, no el estado en sí; cada llamada es completamente independiente de las demás. Si `Cabecera` y `Lateral` deben compartir el valor, hay que subir el estado al padre (o usar context). Comprobado con React 19.3.",
  },
  {
    id: "rh-clase-heredada",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "base",
    prompt:
      "Tienes la clase `Vidas extends Component` y necesita el estado que ya ofrece el hook `useCounter`. No puedes reescribirla ahora. ¿Qué es lo correcto?",
    options: opts(
      "Llamar a `useCounter()` dentro de `render()` de la clase: los hooks funcionan en cualquier componente",
      "Envolverla con un componente de función (un HOC o un componente con render prop) que llame al hook y le pase el resultado por props",
      "Hacer que `Vidas` herede de `useCounter` con `extends`",
      "No hay forma: React obliga a reescribir toda clase como función antes de poder usar el estado de un hook",
    ),
    correct: "b",
    explanation:
      "Los hooks no funcionan dentro de clases (la doc heredada de hooks lo dice así: \"Hooks don’t work inside classes — they let you use React without classes\"). Pero un componente de función sí puede llamar al hook y entregar el valor a la clase por props: eso es exactamente lo que hace un HOC o un componente con render prop. Es una de las razones por las que aún los verás en código real. Comprobado con React 19.3: llamar a un hook en `render()` de una clase lanza un error de hook inválido.",
  },
  {
    id: "rh-ref-hoc",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "trampa",
    prompt:
      "En React 19.3, el HOC es un componente de función que reenvía `...props` al envuelto, y `Boton` lee `ref` como una prop normal y la pone en su `<button>`. ¿A qué apunta `r.current` tras montar?",
    code: code("tsx", `
function withLabel(C: React.ComponentType<any>) {
  return function WithLabel(props: any) {
    return <C {...props} label="L" />;
  };
}

function Boton({ label, ref }: { label: string; ref?: React.Ref<HTMLButtonElement> }) {
  return <button ref={ref}>{label}</button>;
}

const Envuelto = withLabel(Boton);
// ...
const r = createRef<HTMLButtonElement>();
render(<Envuelto ref={r} />);
`),
    options: opts(
      "A `null`: los refs nunca atraviesan un HOC",
      "A la instancia de `WithLabel`, el componente contenedor más externo",
      "A un objeto vacío: React no permite refs en componentes de función",
      "Al elemento `<button>` del DOM",
    ),
    correct: "d",
    explanation:
      "La doc heredada de HOCs dice que los refs no se pasan, y era cierto cuando `ref` no era una prop normal. Desde React 19 los componentes de función reciben `ref` como una prop más (el blog de React 19 lo anuncia), de modo que `...props` lo reenvía hasta `Boton`, que lo pone en el `<button>`. Comprobado ejecutando React 19.3: `r.current` es un `BUTTON`. Si el HOC no reenviara `...props`, el ref se quedaría en el HOC.",
  },
  {
    id: "rh-tokens-orden",
    kind: "predecir",
    concepts: ["patrones.design-system"],
    difficulty: "trampa",
    prompt:
      "Tu design system aplana tokens anidados en variables CSS. Fíjate en cómo declaras los tokens y en qué orden salen. ¿Qué imprime este código?",
    code: code("js", `
function toVars(node, path = []) {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "object"
      ? toVars(value, [...path, key])
      : ["--" + [...path, key].join("-") + ": " + value + ";"],
  );
}

const tokens = {
  color: { brand: { 700: "#2f4ab8", 500: "#3b5bdb" }, fg: "#111" },
  space: { 4: "1rem", 2: "0.5rem" },
};

console.log(toVars(tokens).join("\\n"));
`),
    options: opts(
      "--color-brand-500: #3b5bdb;\n--color-brand-700: #2f4ab8;\n--color-fg: #111;\n--space-2: 0.5rem;\n--space-4: 1rem;",
      "--color-brand-700: #2f4ab8;\n--color-brand-500: #3b5bdb;\n--color-fg: #111;\n--space-4: 1rem;\n--space-2: 0.5rem;",
      "--color-brand-700: #2f4ab8;\n--color-brand-500: #3b5bdb;\n--color-fg: #111;\n--space-2: 0.5rem;\n--space-4: 1rem;",
      "--color-fg: #111;\n--color-brand-500: #3b5bdb;\n--color-brand-700: #2f4ab8;\n--space-2: 0.5rem;\n--space-4: 1rem;",
    ),
    correct: "a",
    explanation:
      "Las claves que son enteros (como `500` o `4`) se recorren primero y en orden numérico ascendente, y las demás en orden de inserción: por eso `500` va antes que `700` y `2` antes que `4`, aunque los declaraste al revés. Un detalle más que conviene recordar: el orden de las variables CSS no cambia el resultado (son declaraciones con nombre), pero sí el texto generado, y por eso los tests de un generador de tokens no deben depender de un orden que escribiste a mano.",
  },
  {
    id: "rh-herencia-vars",
    kind: "opcion",
    concepts: ["patrones.design-system"],
    difficulty: "base",
    prompt:
      "Un tema se define con variables CSS. ¿De qué color queda el fondo de cada botón (A fuera de la sección, B dentro de ella, C dentro de un `div` dentro de ella)?",
    code: code("html", `
<style>
  :root { --accent: #3b5bdb; }          /* azul */
  .peligro { --accent: #e03131; }       /* rojo */
  .btn { background: var(--accent); }
</style>

<button class="btn">A</button>
<section class="peligro">
  <button class="btn">B</button>
  <div><button class="btn">C</button></div>
</section>
`),
    options: opts(
      "A azul, B rojo y C azul: la variable solo afecta a los hijos directos",
      "A azul, B rojo y C rojo: las propiedades personalizadas se heredan por todos los descendientes",
      "A, B y C azules: `:root` tiene prioridad sobre cualquier otra declaración de `--accent`",
      "A rojo, B rojo y C rojo: la última declaración de `--accent` gana en todo el documento",
    ),
    correct: "b",
    explanation:
      "Según MDN, una propiedad personalizada definida con `--` siempre hereda el valor de su padre y el selector donde se define marca el ámbito: el elemento y sus descendientes. `A` queda fuera de `.peligro` y usa el valor de `:root`; `B` y `C` heredan el de `.peligro`, sin importar la profundidad. Es la base de un tema por zonas y del modo oscuro con variables.",
  },
  {
    id: "rh-story-args",
    kind: "predecir",
    concepts: ["patrones.design-system"],
    difficulty: "trampa",
    prompt:
      "La doc de Storybook dice que los args del componente (en `meta`) se aplican a todas sus stories salvo que la story los sobrescriba. Este código modela esa regla con un spread de objetos. ¿Qué imprime?",
    code: code("js", `
const meta = { args: { label: "Guardar", tone: "info", disabled: false } };

const stories = {
  Default: {},
  Peligro: { args: { tone: "danger" } },
  Vacia: { args: { label: undefined } },
};

for (const [name, story] of Object.entries(stories)) {
  const args = { ...meta.args, ...story.args };
  console.log(name, args.label, args.tone, args.disabled);
}
`),
    options: opts(
      "Default Guardar info false\nPeligro Guardar danger false\nVacia Guardar info false",
      "Default undefined undefined undefined\nPeligro undefined danger undefined\nVacia undefined undefined undefined",
      "Default Guardar info false\nPeligro Guardar danger false\nVacia undefined info false",
      "Default Guardar info false\nPeligro Guardar danger false\nVacia Guardar info undefined",
    ),
    correct: "c",
    explanation:
      "`{ ...a, ...b }` copia las propiedades propias de `b` encima de las de `a`, y una propiedad con valor `undefined` también se copia: `Vacia` deja `label` en `undefined` en lugar de conservar `\"Guardar\"`. `{ ...undefined }` (la story `Default` no tiene `args`) no añade nada. Es solo un modelo en JS de la regla documentada; cómo trata Storybook un `undefined` explícito no lo hemos comprobado.",
  },
  {
    id: "rh-ventaja-hooks",
    kind: "opcion",
    concepts: ["patrones.render-props-hoc"],
    difficulty: "base",
    prompt:
      "Según la documentación de React de la versión que introdujo los hooks, ¿qué problema de reutilización de lógica con estado resuelven frente a las render props y los HOC?",
    options: opts(
      "Permiten reutilizar lógica con estado sin cambiar la jerarquía de componentes (sin envolver el componente en capas extra)",
      "Hacen que los componentes se rendericen siempre más rápido que con un HOC",
      "Comparten el mismo estado entre todos los componentes que los llaman",
      "Eliminan las render props y los HOC de la API de React, que dejaron de funcionar",
    ),
    correct: "a",
    explanation:
      "La introducción oficial a los hooks (v16.8.0) dice que permiten reutilizar lógica con estado sin cambiar la jerarquía de componentes, frente al \"wrapper hell\" de providers, consumers, HOCs y render props. No prometen velocidad; no comparten estado (cada llamada es independiente); y los patrones antiguos siguen funcionando (`Context.Consumer`, por ejemplo, es una render prop que sigue ahí, aunque la doc recomienda `useContext` para código nuevo).",
  },
];
