import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "comp-cache-simulada",
    kind: "predecir",
    concepts: ["react.compiler"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro de lo que hace el código que genera el React Compiler: guarda en una caché las entradas y el resultado, y solo recalcula si alguna entrada cambia (se compara con `!==`, es decir, por identidad). ¿Qué imprime? (cada línea es el resultado y cuántas veces se calculó)",
    code: code("js", `
let calculos = 0;

function crearRender() {
  const cache = [];
  return function render({ lista, filtro }) {
    if (cache[0] !== lista || cache[1] !== filtro) {
      calculos++;
      cache[2] = lista.filter((x) => x.includes(filtro));
      cache[0] = lista;
      cache[1] = filtro;
    }
    return cache[2].length;
  };
}

const render = crearRender();
const nombres = ["ana", "luis", "ada"];
console.log(render({ lista: nombres, filtro: "a" }), calculos);
console.log(render({ lista: nombres, filtro: "a" }), calculos);
console.log(render({ lista: [...nombres], filtro: "a" }), calculos);
console.log(render({ lista: nombres, filtro: "a" }), calculos);
`),
    options: opts(
      "2 1\n2 1\n2 1\n2 1",
      "2 1\n2 1\n2 2\n2 3",
      "2 1\n2 2\n2 3\n2 4",
      "2 1\n2 1\n2 2\n2 2",
    ),
    correct: "b",
    explanation:
      "La segunda llamada recibe la misma `lista` y el mismo `filtro`, así que reutiliza el resultado (1 cálculo). La tercera pasa una copia del array: tiene el mismo contenido pero otra identidad, y como se compara con `!==`, recalcula (2). La cuarta vuelve a pasar el array original, que ya no es el que guardó la caché (la copia), y recalcula otra vez (3). Esa es la forma del código compilado (se comprobó con la salida real del plugin: `if ($[0] !== a) { … }`): importa la identidad de las entradas, no su contenido, y por eso crear objetos nuevos en cada render sin necesidad estropea la memoización.",
  },
  {
    id: "comp-que-hace",
    kind: "opcion",
    concepts: ["react.compiler"],
    difficulty: "base",
    prompt:
      "`Hijo` no usa `memo`. Se monta `Padre` y se pulsa el botón dos veces. ¿Cuántas veces se ejecuta la función `Hijo` sin el compilador y con él?",
    code: code("tsx", `
function Hijo({ datos }) {
  vecesQueSeEjecutaHijo++;
  return <li>{datos.nombre}</li>;
}

function Padre() {
  const [n, setN] = useState(0);
  const datos = { nombre: "Ana" };

  return (
    <div>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <Hijo datos={datos} />
    </div>
  );
}
`),
    options: opts(
      "3 sin compilador y 1 con él: el compilador memoiza el objeto `datos` y el elemento `<Hijo />` (sus entradas no cambian), y React se salta a `Hijo`.",
      "3 en los dos casos: el compilador solo memoiza cálculos, no evita renderizar componentes hijos.",
      "1 en los dos casos: React ya se salta los componentes hijos cuando la prop es «la misma».",
      "3 sin compilador y 2 con él: el compilador solo evita el render de la primera pulsación.",
    ),
    correct: "a",
    explanation:
      "Sin compilador, `datos` es un objeto nuevo en cada render, así que `Hijo` recibe una prop distinta y se ejecuta 3 veces (montaje y dos clics). Con el compilador, `datos` no depende de nada que cambie y se guarda en la caché del componente, y el elemento `<Hijo />` también: React ve el mismo elemento y no vuelve a ejecutar `Hijo`. Es el primer caso de uso que cita la doc: evitar re-renderizados en cascada. Se midió compilando este componente con `babel-plugin-react-compiler` 1.0.0 y ejecutándolo con React 19.3: 3 ejecuciones sin compilador y 1 con él.",
  },
  {
    id: "comp-render-impuro",
    kind: "opcion",
    concepts: ["react.compiler"],
    difficulty: "trampa",
    prompt:
      "Se monta `Padre`, se pulsa el botón dos veces y se mira el número que enseña `Etiqueta` en cada render. ¿Cuántos números distintos ve el usuario sin el compilador y con él?",
    code: code("tsx", `
function Etiqueta() {
  const id = Math.random();
  return <i>{id}</i>;
}

function Padre() {
  const [n, setN] = useState(0);
  return (
    <div>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <Etiqueta />
    </div>
  );
}
`),
    options: opts(
      "3 en los dos casos: el compilador reconoce `Math.random` y no toca el componente.",
      "1 en los dos casos: `Etiqueta` no tiene props y React no la vuelve a ejecutar.",
      "1 sin compilador y 3 con él: el compilador fuerza que el componente se ejecute en cada render.",
      "3 sin compilador y 1 con él: el compilador asume que el render es puro, así que guarda el resultado de `Math.random()` y lo reutiliza.",
    ),
    correct: "d",
    explanation:
      "Sin compilador, `Etiqueta` se vuelve a ejecutar con cada render de `Padre` y saca un número nuevo (3 distintos). El compilador parte del contrato de las Reglas de React (los componentes son idempotentes: misma entrada, misma salida) y la expresión no depende de nada, así que la cachea para siempre: el usuario ve un único número. Se midió con `babel-plugin-react-compiler` 1.0.0 y React 19.3: el plugin compiló el componente sin error ni aviso. Por eso la doc insiste en seguir las Reglas de React y en usar el plugin de ESLint, que tiene una regla `purity` para funciones impuras conocidas: el compilador no puede detectar toda impureza.",
  },
  {
    id: "comp-no-compila",
    kind: "opcion",
    concepts: ["react.compiler"],
    difficulty: "trampa",
    prompt:
      "Este componente escribe en `ref.current` durante el render. ¿Qué hace el compilador con él?",
    code: code("tsx", `
function Contador() {
  const veces = useRef(0);
  veces.current += 1;
  return <p>Renders: {veces.current}</p>;
}
`),
    options: opts(
      "Detiene la compilación con un error: hay que arreglar el componente antes de poder hacer el build.",
      "Lo compila igual y ejecuta la escritura solo la primera vez.",
      "Lo salta: lo deja como lo escribiste, sin memoización automática, y el build sigue. La doc dice que el compilador omite el código que podría romper las reglas en vez de arriesgar el comportamiento.",
      "Convierte la ref en una variable de estado para que el componente sea puro.",
    ),
    correct: "c",
    explanation:
      "La doc de depuración lo dice así: ante código que podría romper las reglas, el compilador lo omite con seguridad en lugar de arriesgar el comportamiento de la app. En la prueba con `babel-plugin-react-compiler` 1.0.0 (configuración por defecto), este componente registró el diagnóstico «Cannot access refs during render», el código de salida no tenía la caché del compilador y la transformación no lanzó ningún error. Y el plugin de ESLint tiene una regla `refs` que avisa de lo mismo: según la doc, cuando una regla del compilador da error, el compilador omitirá ese componente o hook.",
  },
  {
    id: "comp-efecto-dependencia",
    kind: "opcion",
    concepts: ["react.compiler"],
    difficulty: "trampa",
    prompt:
      "El objeto `filtros` se crea en cada render y es dependencia del efecto. Se monta el componente y se pulsa el botón dos veces. ¿Cuántas veces se ejecuta el efecto sin el compilador y con él?",
    code: code("tsx", `
function Panel() {
  const [n, setN] = useState(0);
  const filtros = { tipo: "a" };

  useEffect(() => {
    registrarEfecto();
  }, [filtros]);

  return <button onClick={() => setN(n + 1)}>{n}</button>;
}
`),
    options: opts(
      "3 en los dos casos: el compilador no cambia cuándo se ejecutan los efectos.",
      "3 sin compilador y 1 con él: el compilador memoiza `filtros`, su identidad deja de cambiar y la dependencia no se «dispara».",
      "1 sin compilador y 3 con él.",
      "1 en los dos casos: React compara las dependencias por su contenido.",
    ),
    correct: "b",
    explanation:
      "Las dependencias de un efecto se comparan con `Object.is`, es decir, por identidad: un objeto nuevo en cada render dispara el efecto en cada render (3 ejecuciones). El compilador memoiza `filtros` (no depende de nada) y su identidad se mantiene (1 ejecución). Se midió con `babel-plugin-react-compiler` 1.0.0 y React 19.3. Es también la razón que la doc da para conservar `useMemo`/`useCallback` como «vía de escape» con el compilador: cuando un valor memoizado es dependencia de un efecto y quieres garantizar que no se dispare de más, controlas tú esa identidad.",
  },
  {
    id: "comp-que-compila",
    kind: "opcion",
    concepts: ["react.compiler"],
    difficulty: "base",
    prompt:
      "El compilador está activo con su configuración por defecto. ¿Cuáles de estas tres funciones analiza y memoiza como unidades propias?",
    code: code("tsx", `
function ListaPrecios({ productos }) {
  return <ul>{productos.map((p) => <li key={p.id}>{p.nombre}</li>)}</ul>;
}

function useDescuento(precio, porcentaje) {
  const [activo, setActivo] = useState(true);
  const final = activo ? precio * (1 - porcentaje) : precio;
  return [final, setActivo];
}

function calcularTotal(lineas) {
  return lineas.map((l) => l.precio * l.cantidad);
}
`),
    options: opts(
      "`ListaPrecios` y `useDescuento`: el compilador trata componentes y hooks, no funciones cualquiera.",
      "Las tres: memoiza cualquier función que se llame desde un componente.",
      "Solo `ListaPrecios`: los hooks personalizados no se compilan.",
      "Ninguna: hay que marcar cada función con `\"use memo\"`.",
    ),
    correct: "a",
    explanation:
      "La doc dice que el compilador solo memoiza componentes y hooks, no todas las funciones, y que su memoización no se comparte entre componentes y hooks. Lo que `calcularTotal` calcula sí puede quedar memoizado cuando se llama dentro de un componente o hook compilado (es el segundo caso de uso de la doc), pero ella no es una unidad. Se comprobó con `babel-plugin-react-compiler` 1.0.0: el componente y el hook se compilaron y la función corriente no. Lo de marcar con `\"use memo\"` solo hace falta en `compilationMode: 'annotation'`.",
  },
  {
    id: "ref-callback-simulada",
    kind: "predecir",
    concepts: ["react.ref-como-prop"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro del contrato de los callbacks de ref en React 19: si el callback devuelve una función, React la llama al desmontar y se salta la llamada con `null`; si no devuelve nada, React lo llama con `null` al desmontar. ¿Qué imprime?",
    code: code("js", `
const registro = [];

function montar(ref, nodo) {
  const limpieza = ref(nodo);
  return function desmontar() {
    if (typeof limpieza === "function") limpieza();
    else ref(null);
  };
}

const conLimpieza = (n) => {
  registro.push("asigna " + n);
  return () => registro.push("limpia");
};
const sinLimpieza = (n) => {
  registro.push("llamada con " + n);
};

montar(conLimpieza, "input")();
montar(sinLimpieza, "input")();
console.log(registro.join(", "));
`),
    options: opts(
      "asigna input, limpia, llamada con input",
      "asigna input, llamada con null, llamada con input, llamada con null",
      "asigna input, limpia, llamada con input, llamada con null",
      "asigna input, limpia, llamada con input, limpia",
    ),
    correct: "c",
    explanation:
      "Con limpieza, al desmontar se ejecuta la función devuelta y no se llama al callback con `null`. Sin limpieza, se conserva el comportamiento de siempre: el callback se llama con `null`. El anuncio de React 19 lo dice así: «si tu `ref` devuelve una función de limpieza, React se saltará este paso» (la llamada con `null`). Es una simulación del contrato descrito en la doc; el comportamiento real se comprobó aparte con React 19.3 (`ref(INPUT), limpieza` frente a `ref(INPUT), ref(null)`).",
  },
  {
    id: "ref-prop-funcion",
    kind: "opcion",
    concepts: ["react.ref-como-prop"],
    difficulty: "base",
    prompt:
      "Con React 19, se monta `Formulario`. ¿Qué contiene `r.current` cuando termina el montaje?",
    code: code("tsx", `
function Campo({ ref, ...resto }) {
  return <input ref={ref} {...resto} />;
}

function Formulario() {
  const r = useRef(null);
  return <Campo ref={r} placeholder="Nombre" />;
}
`),
    options: opts(
      "`null`: las refs no se pasan a los componentes de función.",
      "La instancia de `Campo`.",
      "`undefined`: `ref` no es una prop en los componentes de función.",
      "El elemento `<input>` del DOM: `Campo` recibe `ref` como una prop más y se la pasa al `<input>`.",
    ),
    correct: "d",
    explanation:
      "El anuncio de React 19 lo dice sin rodeos: «a partir de React 19, puedes acceder a `ref` como prop en componentes de función». `Campo` la recibe en sus props y se la pasa al `<input>`, de modo que `r.current` es el nodo del DOM. No hace falta `forwardRef`. Comprobado con React 19.3; sin destructurarla también llega: con `<input {...props} />` la `ref` viaja dentro de `props`.",
  },
  {
    id: "ref-callback-inline",
    kind: "opcion",
    concepts: ["react.ref-como-prop"],
    difficulty: "trampa",
    prompt:
      "El componente se monta (con `n = 0`) y se pulsa una vez el botón (`n` pasa a 1), sin desmontarlo. El callback de ref está escrito en línea y devuelve una limpieza. ¿Qué registra?",
    code: code("tsx", `
const registro = [];

function Panel() {
  const [n, setN] = useState(0);
  return (
    <div>
      <button onClick={() => setN(n + 1)}>{n}</button>
      <input
        ref={(el) => {
          registro.push("asigna " + n);
          return () => registro.push("limpia " + n);
        }}
      />
    </div>
  );
}
`),
    options: opts(
      "asigna 0, limpia 0, asigna 1",
      "asigna 0",
      "asigna 0, asigna 1",
      "asigna 0, limpia 0",
    ),
    correct: "a",
    explanation:
      "Un callback escrito en línea es una función nueva en cada render, y para React una `ref` distinta implica soltar la anterior y asignar la nueva: ejecuta la limpieza del callback viejo (`limpia 0`) y llama al nuevo (`asigna 1`). Si el callback se estabiliza (con `useCallback` o definido fuera del componente), solo se ejecuta al montar y al desmontar: en la prueba con React 19.3 un callback estable con `useCallback(…, [])` registró únicamente `asigna`.",
  },
  {
    id: "ref-callback-tipos",
    kind: "opcion",
    concepts: ["react.ref-como-prop"],
    difficulty: "trampa",
    prompt:
      "Con los tipos de React 19 (`@types/react` 19) y TypeScript en modo estricto, ¿cuáles de estas tres líneas dan un error de tipos?",
    code: code("tsx", `
let instancia: HTMLDivElement | null = null;

export const a = <div ref={(n) => (instancia = n)} />;
export const b = <div ref={(n) => { instancia = n; }} />;
export const c = <div ref={(n) => 42} />;
`),
    options: opts(
      "Ninguna: un callback de ref puede devolver cualquier cosa.",
      "Solo la `a`: devuelve el nodo, pero `42` no tiene tipo de error.",
      "La `a` y la `c`: un callback de ref solo puede devolver una función de limpieza (o nada). La `b` compila.",
      "Solo la `c`: la `a` devuelve un nodo, que es lo que se espera.",
    ),
    correct: "c",
    explanation:
      "Desde que los callbacks de ref pueden devolver una limpieza, los tipos de React 19 rechazan que devuelvan cualquier otra cosa: el anuncio de React 19 pone como ejemplo justo esto, el retorno implícito `(current => (instance = current))`, y la solución es usar llaves. Se comprobó con el compilador real (TypeScript 5.9.3 y `@types/react` 19.3.0): la `a` y la `c` dan TS2322 y la `b` compila sin errores.",
  },
  {
    id: "ref-prop-clase",
    kind: "opcion",
    concepts: ["react.ref-como-prop"],
    difficulty: "trampa",
    prompt:
      "`Formulario` es un componente de clase y se le pasa `ref={r}`. En React 19, ¿qué ocurre?",
    code: code("tsx", `
class Formulario extends React.Component {
  render() {
    return <p>{String("ref" in this.props)}</p>;
  }
}

const r = React.createRef();
// <Formulario ref={r} />
`),
    options: opts(
      "`r.current` es `null` y `this.props.ref` contiene el objeto `r`.",
      "`r.current` es la instancia de `Formulario` y `this.props.ref` no existe (el párrafo dice `false`): las refs de clase apuntan a la instancia y no se pasan como prop.",
      "`r.current` es el elemento `<p>` del DOM.",
      "React 19 lanza un error: los componentes de clase ya no admiten `ref`.",
    ),
    correct: "b",
    explanation:
      "El anuncio de React 19 lo precisa: «las `ref` que se pasan a clases no se pasan como props porque hacen referencia a la instancia del componente». La novedad de «`ref` como prop» es solo para componentes de función. Comprobado con React 19.3: el párrafo se pintó con `false` y `r.current instanceof Formulario` fue `true`.",
  },
];
