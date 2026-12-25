import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "mmjsx-forma-de-children",
    kind: "predecir",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt:
      "Esta función `h` imita la forma que tienen las props de un elemento de React (sin importar React). ¿Qué imprime?",
    code: code("js", `
function h(type, props, ...children) {
  const p = { ...props };
  if (children.length === 1) p.children = children[0];
  else if (children.length > 1) p.children = children;
  return { type, props: p };
}

const a = h("p", null);
const b = h("p", null, "hola");
const c = h("p", null, "hola", "mundo");
const d = h("p", null, ["hola", "mundo"]);

console.log("children" in a.props);
console.log(JSON.stringify(b.props.children));
console.log(Array.isArray(c.props.children));
console.log(Array.isArray(d.props.children), d.props.children.length);
`),
    options: opts(
      "true\n\"hola\"\ntrue\ntrue 1",
      "false\n\"hola\"\ntrue\ntrue 2",
      "false\n[\"hola\"]\ntrue\ntrue 2",
      "false\n\"hola\"\ntrue\ntrue 1",
    ),
    correct: "b",
    explanation:
      "Sin hijos la prop `children` no existe (false). Con un solo hijo, `children` es ese valor, no un array de un elemento: \"hola\". Con varios hijos es un array. Y si pasas un array como único hijo (como hace `{lista.map(...)}` en JSX), ese array es el valor de `children`: tiene 2 elementos. `createElement` y el JSX moderno de React 19 construyen las props con esta misma regla (comprobado con React 19.3).",
  },
  {
    id: "mmjsx-elemento-no-ejecuta",
    kind: "predecir",
    concepts: ["react.jsx", "react.modelo-mental"],
    difficulty: "trampa",
    prompt:
      "Una versión de juguete de `h` y de un `render` que llama a los componentes. ¿Qué imprime? (React también espera a renderizar para llamar a tus componentes.)",
    code: code("js", `
function h(type, props, ...children) {
  const p = { ...props };
  if (children.length === 1) p.children = children[0];
  else if (children.length > 1) p.children = children;
  return { type, props: p };
}

function render(el) {
  if (typeof el === "string") return el;
  if (typeof el.type === "function") return render(el.type(el.props));
  const hijos = [].concat(el.props.children ?? []).map(render).join("");
  return "<" + el.type + ">" + hijos + "</" + el.type + ">";
}

function Saludo({ nombre }) {
  console.log("Saludo se ejecuta");
  return h("p", null, "Hola, ", nombre);
}

console.log("1");
const el = h(Saludo, { nombre: "Ana" });
console.log("2", el.type === Saludo);
console.log(render(el));
console.log("3");
`),
    options: opts(
      "Saludo se ejecuta\n1\n2 false\n<p>Hola, Ana</p>\n3",
      "1\nSaludo se ejecuta\n2 true\n<p>Hola, Ana</p>\n3",
      "1\n2 true\nSaludo se ejecuta\n<p>Hola, Ana</p>\n3",
      "1\n2 true\n<p>Hola, Ana</p>\nSaludo se ejecuta\n3",
    ),
    correct: "c",
    explanation:
      "Crear el elemento con `h(Saludo, …)` solo construye un objeto cuyo `type` es la propia función: `Saludo` no se llama, y por eso `el.type === Saludo` es true. La función se ejecuta cuando `render` (en React, el renderizado) la llama, y eso ocurre dentro de `console.log(render(el))`: primero se evalúa `render(el)`, que imprime \"Saludo se ejecuta\", y después `console.log` imprime el resultado. En React ocurre lo mismo: `<Saludo />` es un objeto, y es React quien llama al componente al renderizar (comprobado con React 19.3).",
  },
  {
    id: "mmjsx-diff-de-juguete",
    kind: "predecir",
    concepts: ["react.modelo-mental"],
    difficulty: "base",
    prompt:
      "Versión de juguete de \"UI = f(estado)\": `vista` produce el plano y `diff` cuenta las reformas entre dos planos. ¿Qué imprime?",
    code: code("js", `
function vista({ nombre, pendientes }) {
  return { h1: "Hola, " + nombre, insignia: String(pendientes) };
}

function diff(antes, despues) {
  return Object.keys(despues)
    .filter((k) => antes[k] !== despues[k])
    .map((k) => k + ": " + antes[k] + " -> " + despues[k]);
}

const v1 = vista({ nombre: "Ana", pendientes: 3 });
const v2 = vista({ nombre: "Ana", pendientes: 4 });
const v3 = vista({ nombre: "Ana", pendientes: 4 });

console.log(diff(v1, v2).join("; "));
console.log(diff(v2, v3).length);
console.log(v2 === v3, JSON.stringify(v2) === JSON.stringify(v3));
`),
    options: opts(
      "insignia: 3 -> 4\n0\nfalse true",
      "h1: Hola, Ana -> Hola, Ana; insignia: 3 -> 4\n0\nfalse true",
      "insignia: 3 -> 4\n0\ntrue true",
      "insignia: 3 -> 4\n1\nfalse true",
    ),
    correct: "a",
    explanation:
      "`vista` es una función pura de sus datos: con las mismas entradas devuelve planos equivalentes (el JSON de v2 y v3 coincide) aunque sean objetos distintos (`v2 === v3` es false, porque cada llamada crea un objeto nuevo). El diff solo ve una diferencia entre v1 y v2: la insignia pasa de 3 a 4; el `h1` es igual, así que no genera reforma. Entre v2 y v3 no hay ninguna (0). React hace algo parecido con elementos y props, no con cadenas: solo cambia los nodos del DOM cuando hay diferencias entre renderizados.",
  },
  {
    id: "mmjsx-que-lanza-error",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "trampa",
    prompt:
      "Cuatro fragmentos escritos con la sintaxis de HTML que ya conoces. Al renderizarlos con React 19, ¿cuál lanza un **error** (no solo un aviso en la consola)?",
    options: opts(
      "<p class=\"aviso\">Guardado</p>",
      "<label for=\"email\">Correo</label>",
      "<p aria-label=\"Cerrar\" data-id={3}>×</p>",
      "<p style=\"color: red\">Guardado</p>",
    ),
    correct: "d",
    explanation:
      "`style` exige un objeto (`style={{ color: \"red\" }}`): con un texto React lanza \"The `style` prop expects a mapping from style properties to values, not a string\". Con `class` y con `for` React 19 emite igualmente `class=\"…\"` y `for=\"…\"`, pero en desarrollo avisa en consola (\"Invalid DOM property `class`. Did you mean `className`?\"; en producción no hay avisos). Los atributos `aria-*` y `data-*` se escriben con guiones y no dan ni aviso. Comprobado renderizando los cuatro con React 19.3.",
  },
  {
    id: "mmjsx-valores-en-llaves",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt: "¿Qué HTML genera este componente?",
    code: code("tsx", `
function Demo() {
  return <p>{0}{false}{null}{""}{undefined}</p>;
}
`),
    options: opts(
      "<p>0</p>",
      "<p></p>",
      "<p>0falsenull</p>",
      "<p>0false</p>",
    ),
    correct: "a",
    explanation:
      "`false`, `null`, `undefined` y la cadena vacía no producen nada; el número `0` sí se escribe como texto. Por eso `{cantidad && <Lista />}` pinta un 0 cuando `cantidad` vale 0. Comprobado con `renderToStaticMarkup` en React 19.3.",
  },
  {
    id: "mmjsx-que-es-un-elemento",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt: "Con esta línea, ¿qué valor guarda la constante `titulo`?",
    code: code("tsx", `const titulo = <h1 className="t">Hola</h1>;`),
    options: opts(
      "Un nodo del DOM (`HTMLHeadingElement`) que ya se ha insertado en la página.",
      "Una cadena de texto con el HTML: `\"<h1 class=\\\"t\\\">Hola</h1>\"`.",
      "Un objeto sencillo que describe el elemento: su `type` es `\"h1\"` y sus `props` son `{ className: \"t\", children: \"Hola\" }`.",
      "Una función que React llamará más tarde para crear el nodo.",
    ),
    correct: "c",
    explanation:
      "JSX se compila a una llamada (`jsx(\"h1\", { className: \"t\", children: \"Hola\" })`) que devuelve un elemento de React: un objeto con `type`, `props` y `key`. No es un nodo del DOM, ni una cadena HTML, ni una función; React lo usará en el renderizado para decidir qué poner en el DOM. En desarrollo el elemento y sus props se congelan. Comprobado con React 19.3.",
  },
  {
    id: "mmjsx-input-sobrevive",
    kind: "opcion",
    concepts: ["react.modelo-mental"],
    difficulty: "trampa",
    prompt:
      "El usuario escribe `bug` en el `<input>` de este componente (que no tiene `value`). Después el padre vuelve a renderizar `Cabecera` con `pendientes={4}` en lugar de 3. ¿Qué ocurre?",
    code: code("tsx", `
function Cabecera({ usuario, pendientes }) {
  return (
    <header>
      <h1>Hola, {usuario}</h1>
      <input id="q" />
      <span className="insignia">{pendientes}</span>
    </header>
  );
}
`),
    options: opts(
      "React descarta el DOM anterior y construye todo de nuevo: la insignia muestra 4 y el input queda vacío.",
      "React vuelve a ejecutar `Cabecera`, compara el resultado con el anterior y solo cambia el texto de la insignia: el input conserva `bug`.",
      "React no vuelve a ejecutar `Cabecera`; solo busca el `span` y actualiza su texto.",
      "React ejecuta `Cabecera`, pero la insignia sigue en 3 hasta que se llame a una función de refresco del DOM.",
    ),
    correct: "b",
    explanation:
      "Renderizar es llamar a `Cabecera` de nuevo para obtener un plano nuevo; React lo compara con el anterior y en el commit solo toca el DOM donde hay diferencias (aquí, el texto del `span`). Los nodos `header`, `h1` e `input` son los mismos que antes, por eso el input conserva lo escrito. Comprobado con React 19.3 y un DOM simulado: tras el renderizado el input es el mismo nodo y su valor sigue siendo `bug`.",
  },
  {
    id: "mmjsx-compilacion",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt:
      "Con el transform de JSX moderno (el que React 19 requiere), ¿a qué equivale este JSX, quitando el formato?",
    code: code("tsx", `const boton = <Boton color="rojo">Guardar</Boton>;`),
    options: opts(
      "`jsx(\"Boton\", { color: \"rojo\" }, \"Guardar\")`",
      "`jsx(Boton, { color: \"rojo\" }, \"Guardar\")`",
      "`new Boton({ color: \"rojo\", children: \"Guardar\" })`",
      "`jsx(Boton, { color: \"rojo\", children: \"Guardar\" })`",
    ),
    correct: "d",
    explanation:
      "Como `Boton` empieza por mayúscula, el `type` es la variable `Boton` (si fuera `<boton>` sería la cadena \"boton\"). El contenido entre etiquetas se pasa como la prop `children` dentro del objeto de props; el tercer argumento de `jsx` es la `key`, no un hijo. Y no se usa `new`: el componente no se llama al crear el elemento. Comprobado con el compilador del runner (sucrase, runtime automático): `_jsx(Boton, { color: \"rojo\", children: \"Guardar\" })`.",
  },
  {
    id: "mmjsx-fragment-con-key",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt:
      "Una lista de definiciones donde cada término genera un par `<dt>` y `<dd>`, que deben ser hijos directos del `<dl>`. Quieres darle `key` a cada par **sin añadir ningún elemento al DOM**. ¿Qué escribes dentro del `map`?",
    code: code("tsx", `
<dl>
  {terminos.map((t) => (
    // ¿qué envuelve el par dt/dd?
  ))}
</dl>
`),
    options: opts(
      "`<key={t.id}> <dt>…</dt> <dd>…</dd> </key>`",
      "`<> <dt key={t.id}>…</dt> <dd>…</dd> </>`",
      "`<Fragment key={t.id}> <dt>…</dt> <dd>…</dd> </Fragment>`",
      "`<div key={t.id}> <dt>…</dt> <dd>…</dd> </div>`",
    ),
    correct: "c",
    explanation:
      "La `key` tiene que estar en el elemento que devuelve el `map`. El Fragment abreviado `<>…</>` no admite atributos, así que para darle `key` hay que usar la forma explícita `<Fragment key={…}>` importada de `react`. La opción a no es JSX válido; la b pone la key en el `dt`, pero el elemento que devuelve el `map` es el Fragment sin key (React avisa); la d sí funciona con key, pero añade un `div` al DOM. Comprobado con React 19.3: la opción c no genera avisos y produce `<dl><dt>…</dt><dd>…</dd>…</dl>`.",
  },
  {
    id: "mmjsx-variable-local",
    kind: "opcion",
    concepts: ["react.modelo-mental"],
    difficulty: "trampa",
    prompt:
      "Tras pulsar el botón varias veces, `n` vale 3 dentro del manejador, pero la pantalla sigue mostrando 0. ¿Por qué?",
    code: code("tsx", `
function Contador({ inicial }) {
  let n = inicial;
  return <button onClick={() => { n += 1; }}>{n}</button>;
}
`),
    options: opts(
      "Pulsar el botón no vuelve a ejecutar `Contador`, así que no hay un plano nuevo; y aunque se ejecutara, `n` volvería a empezar en `inicial`.",
      "Porque `n += 1` no funciona con una variable declarada con `let` dentro de un componente.",
      "Porque React solo actualiza el DOM una vez por segundo.",
      "Porque hay que escribir `document.querySelector(\"button\").textContent = n` para ver el cambio.",
    ),
    correct: "a",
    explanation:
      "Cambiar una variable local no avisa a React: `Contador` no se vuelve a ejecutar, así que no hay plano nuevo que comparar. Y cada ejecución de la función empieza de cero, de modo que una variable local no recuerda nada entre renderizados. Comprobado con React 19.3 y un DOM simulado: tras dos clics el botón sigue mostrando 0 y `Contador` se ha ejecutado una sola vez; incluso tras volver a renderizar con las mismas props muestra 0. Para que los datos cambien y React lo sepa se usa estado (`useState`), que llegará más adelante.",
  },
  {
    id: "mmjsx-atributo-con-llaves",
    kind: "opcion",
    concepts: ["react.jsx"],
    difficulty: "base",
    prompt: "Con `const url = \"/ayuda\";`, ¿qué HTML genera este JSX?",
    code: code("tsx", `<a href="{url}">Ayuda</a>`),
    options: opts(
      "<a href=\"/ayuda\">Ayuda</a>",
      "<a href=\"{url}\">Ayuda</a>",
      "Lanza un error porque `href` debe usar llaves.",
      "<a href=\"undefined\">Ayuda</a>",
    ),
    correct: "b",
    explanation:
      "Entre comillas es una cadena literal: no hay ventana a JavaScript. Para usar la variable hay que escribir `href={url}`. Comprobado con React 19.3: el HTML resultante es `<a href=\"{url}\">Ayuda</a>`.",
  },
];
