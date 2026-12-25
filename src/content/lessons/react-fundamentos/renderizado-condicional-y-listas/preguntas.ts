import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rcl-and-devuelve-valor",
    kind: "predecir",
    concepts: ["react.renderizado-condicional"],
    difficulty: "base",
    prompt:
      "Esto es JavaScript puro, sin React: `&&` devuelve un valor, no un booleano. ¿Qué imprime? (`String(null)` es `\"null\"` y `String(\"\")` es la cadena vacía.)",
    code: code("js", `
const valores = [0, "", NaN, 1, "texto", null];
const resultados = valores.map((v) => v && "MOSTRAR");
console.log(resultados.map(String).join("|"));
`),
    options: opts(
      "false|false|false|MOSTRAR|MOSTRAR|false",
      "0||NaN|MOSTRAR|MOSTRAR|null",
      "0|false|NaN|MOSTRAR|MOSTRAR|null",
      "||||MOSTRAR|MOSTRAR|",
    ),
    correct: "b",
    explanation:
      "`a && b` devuelve `a` si `a` es falsy y `b` en otro caso: no convierte nada a booleano, solo lo usa para decidir. Por eso `0 && \"MOSTRAR\"` es `0`, `\"\" && …` es la cadena vacía, `NaN && …` es `NaN` y `null && …` es `null`. Esa es la raíz de la trampa del 0 en JSX: el resultado de la expresión, tal cual, es lo que React recibe como hijo.",
  },
  {
    id: "rcl-map-sin-return",
    kind: "predecir",
    concepts: ["react.listas-keys"],
    difficulty: "base",
    prompt:
      "Es el fallo clásico al convertir un `map` de una línea en uno con llaves. ¿Qué imprime? (`JSON.stringify` escribe `undefined` dentro de un array como `null`.)",
    code: code("js", `
const ids = [1, 2];
const a = ids.map((id) => { id * 2; });
const b = ids.map((id) => id * 2);
console.log(JSON.stringify(a), JSON.stringify(b));
`),
    options: opts(
      "[] [2,4]",
      "[2,4] [2,4]",
      "[undefined,undefined] [2,4]",
      "[null,null] [2,4]",
    ),
    correct: "d",
    explanation:
      "Una flecha con `=>` seguido de `{` tiene cuerpo de bloque: no devuelve nada salvo que escribas `return`. `map` produce igualmente un array de la misma longitud, pero con `undefined` en cada hueco (`JSON.stringify` los muestra como `null`). En JSX eso significa una lista que se pinta vacía y sin error. La doc de react.dev avisa de este mismo descuido.",
  },
  {
    id: "rcl-trampa-del-cero",
    kind: "opcion",
    concepts: ["react.renderizado-condicional"],
    difficulty: "trampa",
    prompt:
      "El carrito llega vacío (`items = []`). ¿Qué ve el usuario dentro del `<section>`? (React 19; `Lista` es un componente que pinta los productos.)",
    code: code("tsx", `
function Carrito({ items }) {
  return (
    <section>
      {items.length && <Lista items={items} />}
    </section>
  );
}
`),
    options: opts(
      "Un `0` suelto: `items.length && …` vale `0` y React pinta el número",
      "Nada: `0` es falsy y React no pinta valores falsy",
      "Un error en consola: React no admite números como resultado de una condición",
      "El texto `false`",
    ),
    correct: "a",
    explanation:
      "`0 && <Lista />` se evalúa a `0` (el primer operando falsy) y React pinta los números, también el 0. Se comprobó renderizando con React 19: `<section>0</section>`. React solo omite `null`, `undefined`, `true` y `false`; no omite el 0. Arreglo: `items.length > 0 && …` (la izquierda pasa a ser un booleano).",
  },
  {
    id: "rcl-que-expresion-pinta-cero",
    kind: "opcion",
    concepts: ["react.renderizado-condicional"],
    difficulty: "trampa",
    prompt: "Con `count = 0`, ¿cuál de estas cuatro expresiones deja un `0` visible dentro del `<div>`?",
    code: code("tsx", `
// <div>{ EXPRESIÓN }</div>
//
// 1)  count > 0 && <b>nuevos</b>
// 2)  !!count && <b>nuevos</b>
// 3)  count && <b>nuevos</b>
// 4)  count ? <b>nuevos</b> : null
`),
    options: opts(
      "La 1: `count > 0` vale `false`, pero React convierte `false` en `0`",
      "La 2: `!!count` conserva el número original",
      "La 3: `count && …` devuelve el propio `0`",
      "La 4: el ternario devuelve `0` cuando `count` es falsy",
    ),
    correct: "c",
    explanation:
      "Solo `count && <b/>` devuelve el `0` original. `count > 0` y `!!count` son booleanos `false` (React no pinta nada) y el ternario devuelve `null` en su rama falsa. Comprobado con `renderToStaticMarkup` de React 19: la 3 da `<div>0</div>` y las otras tres `<div></div>`.",
  },
  {
    id: "rcl-valores-que-se-pintan",
    kind: "opcion",
    concepts: ["react.renderizado-condicional"],
    difficulty: "base",
    prompt:
      "Seis valores se usan como único hijo de un `<div>`: `0`, `\"\"`, `NaN`, `null`, `false` y `undefined`. ¿Cuáles dejan un texto visible?",
    options: opts(
      "`0`, `\"\"` y `NaN`",
      "Solo `0` y `NaN`",
      "Solo `0`",
      "`0`, `NaN` y `false`",
    ),
    correct: "b",
    explanation:
      "React pinta los números como texto, incluidos `0` y `NaN` (en desarrollo, además, avisa por consola de que recibió `NaN`). La cadena vacía no muestra nada, y `null`, `undefined` y `false` son huecos: no producen nada. Comprobado con `renderToStaticMarkup` de React 19: `<div>0</div>`, `<div></div>`, `<div>NaN</div>`, y `<div></div>` para los otros tres.",
  },
  {
    id: "rcl-key-indice-estado",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "trampa",
    prompt:
      "Cada `Fila` guarda en su propio estado si está marcada. La lista es A, B, C con `key={index}`. El usuario marca A y pulsa «Quitar primera» (la lista pasa a ser B, C). ¿Qué fila aparece marcada?",
    code: code("tsx", `
function Fila({ texto }) {
  const [hecha, setHecha] = useState(false);
  return <li onClick={() => setHecha(!hecha)}>{hecha ? "[x] " : "[ ] "}{texto}</li>;
}

// dentro de la lista:
{items.map((item, index) => <Fila key={index} texto={item.texto} />)}
`),
    options: opts(
      "Ninguna: al quitar A se descarta también su marca",
      "C, la última",
      "A, que sigue en su sitio",
      "B, que ahora es la primera",
    ),
    correct: "d",
    explanation:
      "Con `key={index}`, la clave 0 sigue existiendo tras quitar A: React conserva el componente de la clave 0 (con su estado «marcada») y solo le cambia el texto a B. Resultado comprobado con React 19: `[x] B` y `[ ] C`. Con `key={item.id}` desaparece la fila A y su estado con ella. La clave tiene que identificar al dato, no a la posición.",
  },
  {
    id: "rcl-key-random",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "trampa",
    prompt:
      "Alguien «arregla» el aviso de keys con `key={Math.random()}`. El usuario marca una fila y luego cambia otro estado del padre que la vuelve a renderizar. ¿Qué pasa con la marca?",
    code: code("tsx", `
{items.map((item) => <Fila key={Math.random()} texto={item.texto} />)}
`),
    options: opts(
      "Se pierde: la clave cambia en cada render, así que React trata cada fila como una nueva y la recrea con el estado inicial",
      "Se conserva: React ignora keys aleatorias y compara por posición",
      "Se conserva, pero la lista tarda más en pintarse",
      "Aparece un error: una key tiene que ser un string estable",
    ),
    correct: "a",
    explanation:
      "Una key que cambia en cada render nunca coincide con la anterior, así que React descarta el componente y monta otro desde cero: se pierde el estado (aquí la marca) y se repinta el DOM. Lo comprobé con React 19: tras el re-render la fila vuelve a `[ ] r`. La doc oficial lo dice así: no generes keys durante el render. Genéralas al crear el dato.",
  },
  {
    id: "rcl-key-no-es-prop",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "base",
    prompt:
      "Un componente recibe `<Item key=\"x\" />` y por dentro hace `return <li>{props.key}</li>`. ¿Qué se pinta?",
    options: opts(
      "`x`, como cualquier otra prop",
      "`undefined` como texto",
      "Un `<li>` vacío: `key` no llega al componente como prop (y en desarrollo React avisa)",
      "Un error que rompe el render",
    ),
    correct: "c",
    explanation:
      "`key` es una pista para React, no una prop: el componente no la recibe. Leer `props.key` da `undefined` y React 19 avisa en desarrollo («`key` is not a prop…»). Se comprobó: `<li>k=undefined</li>` al concatenar el valor. Si el componente necesita el id, pásalo con otro nombre: `<Item key={id} id={id} />`.",
  },
  {
    id: "rcl-key-lugar",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "base",
    prompt: "¿Dónde hay que poner la `key` para que React no avise de que faltan keys en la lista?",
    code: code("tsx", `
function Fila({ texto }) {
  return <li>{texto}</li>;
}

function Lista({ items }) {
  return <ul>{items.map((item) => <Fila texto={item.texto} />)}</ul>;
}
`),
    options: opts(
      "Dentro de `Fila`, en el `<li>`: `<li key={texto}>`",
      "En el `<ul>`: `<ul key=\"lista\">`",
      "En `Fila` como parámetro: `function Fila({ texto, key })`",
      "En el elemento que crea el `map`: `<Fila key={item.id} texto={item.texto} />`",
    ),
    correct: "d",
    explanation:
      "La key va en el elemento que el `map` devuelve para cada dato, es decir, en `<Fila …/>`, porque es lo que React compara entre renders dentro del array. Ponerla en el `<li>` interno no sirve (React avisa: «Check the top-level render call using <Row>», probado con un componente igual) y `key` no se recibe como parámetro. Una key en el `<ul>` identifica al `<ul>`, no a sus hijos.",
  },
  {
    id: "rcl-fragment-key",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "base",
    prompt:
      "Cada elemento de datos genera un par `<dt>`/`<dd>` dentro de un `<dl>`. ¿Cómo das la key al grupo sin añadir un nodo extra al DOM?",
    code: code("tsx", `
<dl>
  {glosario.map((g) => (
    /* ¿key? */
    <dt>{g.termino}</dt>
    <dd>{g.definicion}</dd>
  ))}
</dl>
`),
    options: opts(
      "Con la forma corta: `<key={g.id}> … </>`",
      "Con `Fragment` explícito: `<Fragment key={g.id}> … </Fragment>`",
      "Poniendo `key={g.id}` solo en el `<dt>`",
      "Poniendo `key={g.id}` en el `<dt>` y en el `<dd>`",
    ),
    correct: "b",
    explanation:
      "La forma corta `<>…</>` no admite atributos, así que no puede llevar `key`: la doc exige importar `Fragment` y escribir `<Fragment key={…}>`. Un Fragment no crea nodos en el DOM. Poner la key en los hijos del Fragment no sirve: lo que React compara en el array es el Fragment (probado con React 19: sigue avisando de que falta la key). Y sin un único elemento raíz, la flecha tampoco devuelve un par válido.",
  },
  {
    id: "rcl-key-ambito",
    kind: "opcion",
    concepts: ["react.listas-keys"],
    difficulty: "base",
    prompt:
      "En una pantalla hay dos listas `<ul>` hermanas, «Pendientes» y «Hechas», y los ids de las tareas de ambas se repiten (las dos contienen tareas con id 1, 2 y 3). Cada lista usa `key={tarea.id}`. ¿Qué dice la regla de las keys?",
    options: opts(
      "Cada key tiene que ser única entre los hermanos de su propia lista; dos listas distintas pueden repetir valores",
      "Cada key tiene que ser única en toda la página",
      "Cada key tiene que ser única en todo el componente que contiene la lista, aunque haya varias listas",
      "Las keys tienen que ser números enteros crecientes",
    ),
    correct: "a",
    explanation:
      "Según react.dev, las keys deben ser únicas entre hermanos (no globalmente) y no pueden cambiar. Se comprobó con React 19: dos `<ul>` con keys 1 y 2 en cada una no producen aviso alguno. Una key puede ser un string o un número cualquiera mientras identifique de forma estable al dato dentro de su lista.",
  },
];
