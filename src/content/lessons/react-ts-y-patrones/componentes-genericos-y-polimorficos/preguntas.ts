import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cgp-inferencia-lista",
    kind: "opcion",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "base",
    prompt:
      "`List` es un componente genérico y `users` es un `User[]`. Con `strict`, ¿qué ocurre al compilar la última línea?",
    code: code("tsx", `
import type { Key, ReactNode } from "react";

type ListProps<T> = {
  items: readonly T[];
  renderItem: (item: T) => ReactNode;
  getKey: (item: T) => Key;
};

function List<T>({ items, renderItem, getKey }: ListProps<T>) {
  return <ul>{items.map((i) => <li key={getKey(i)}>{renderItem(i)}</li>)}</ul>;
}

type User = { id: number; name: string };
declare const users: User[];

const lista = <List items={users} renderItem={(u) => u.nombre} getKey={(u) => u.id} />;
`),
    options: opts(
      "Compila: `u` es `any`, porque el componente no recibe el tipo",
      "Error: `T` se infiere como `User` desde `items`, y `User` no tiene la propiedad `nombre`",
      "Error: hay que escribir `<List<User> …>` para que TypeScript sepa qué es `T`; sin eso el código no se puede comprobar",
      "Error en `items`: `User[]` no es asignable a `readonly T[]`",
    ),
    correct: "b",
    explanation:
      "TypeScript infiere `T` a partir de los datos que le pasas: `items={users}` fija `T = User` y, con ello, el parámetro de `renderItem` y de `getKey` es un `User`. `u.nombre` es entonces un error (TS2339: la propiedad no existe en `User`), y `u.id` está bien. Escribir `<List<User> …>` es posible pero innecesario aquí, y `User[]` sí es asignable a `readonly User[]`. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "cgp-flecha-generica-tsx",
    kind: "opcion",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "trampa",
    prompt:
      "En un archivo `.tsx`, ¿cuál de estas cuatro declaraciones **no** compila?",
    code: code("tsx", `
// a)
export const a = <T,>(x: T) => x;

// b)
export const b = <T extends unknown>(x: T) => x;

// c)
export function c<T>(x: T) {
  return x;
}

// d)
export const d = <T>(x: T) => x;
`),
    options: opts(
      "La a): la coma tras `T` no es sintaxis válida",
      "La b): `extends unknown` no es una restricción permitida",
      "La c): una declaración `function` no puede ser genérica en un `.tsx`",
      "La d): el analizador interpreta `<T>` como una etiqueta JSX sin cerrar",
    ),
    correct: "d",
    explanation:
      "En un `.tsx`, `<T>(x: T) => x` se lee como el inicio de un elemento JSX `<T>…`, y da errores (TS2304 «Cannot find name 'T'», TS17008 «JSX element 'T' has no corresponding closing tag» y otros). Las otras tres compilan: la coma de `<T,>` y el `extends unknown` son formas habituales de desambiguar, y una `function` declarada no tiene problema. En un archivo `.ts` la forma `<T>(x: T) => x` sí compila. Comprobado con TypeScript 5.9.3.",
  },
  {
    id: "cgp-select-noinfer",
    kind: "opcion",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "trampa",
    prompt:
      "Este `Select` genérico se usa con opciones `\"claro\"` y `\"oscuro\"`, y un `value` de `\"azul\"`. ¿Qué ocurre, y cómo se hace que `value` esté obligado a ser una de las opciones?",
    code: code("tsx", `
type SelectProps<T extends string | number> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

declare function Select<T extends string | number>(props: SelectProps<T>): null;

const a = (
  <Select options={["claro", "oscuro"]} value="azul" onChange={(v) => console.log(v)} />
);
`),
    options: opts(
      "Compila: `T` se infiere como `\"claro\" | \"oscuro\" | \"azul\"` porque `options` y `value` aportan candidatos; se corrige escribiendo `value: NoInfer<T>`",
      "Error en `value`: `T` se infiere como `\"claro\" | \"oscuro\"` desde `options` y `\"azul\"` no es uno de ellos",
      "Compila: `T` se infiere como `string`; se corrige con `T extends \"claro\" | \"oscuro\"`",
      "Error: `T extends string | number` no admite literales, hace falta `T extends string`",
    ),
    correct: "a",
    explanation:
      "TypeScript recoge candidatos para `T` de **todas** las posiciones donde aparece: `options` aporta `\"claro\"` y `\"oscuro\"` y `value` aporta `\"azul\"`; la unión de los tres satisface todo y no hay error, aunque `\"azul\"` no sea una opción. `NoInfer<T>` (TypeScript 5.4) excluye esa posición de la inferencia: `T` sale solo de `options` y `value=\"azul\"` pasa a ser un error. Es el mismo caso del manual con `createStreetLight`. Comprobado con TypeScript 5.9.3.",
  },
  {
    id: "cgp-select-valores-dom",
    kind: "predecir",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "trampa",
    prompt:
      "El DOM entrega el valor de un `<option>` siempre como cadena. Un `Select<T>` ingenuo busca la opción comparando con `===`, y otro compara por texto, y otro usa el índice. En JavaScript, ¿qué imprime esto?",
    code: code("js", `
const paises = [
  { value: 1, label: "España" },
  { value: 2, label: "Chile" },
];
const delDom = String(paises[1].value); // "2"

const ingenuo = paises.find((o) => o.value === delDom);
console.log(ingenuo === undefined ? "sin opción" : ingenuo.label);

const porTexto = paises.find((o) => String(o.value) === delDom);
console.log(porTexto.label);

const opciones = [
  { value: 1, label: "uno numérico" },
  { value: "1", label: "uno texto" },
];
const elegido = "1"; // el usuario eligió "uno texto", el índice 1
console.log(opciones.find((o) => String(o.value) === elegido).label);
console.log(opciones[1].label);
`),
    options: opts(
      "España\nChile\nuno texto\nuno texto",
      "sin opción\nChile\nuno texto\nuno texto",
      "sin opción\nChile\nuno numérico\nuno texto",
      "sin opción\nsin opción\nuno numérico\nuno texto",
    ),
    correct: "c",
    explanation:
      "Comparar `1 === \"2\"` nunca se cumple, así que la búsqueda ingenua no encuentra nada. Comparar por texto arregla los números, pero rompe con valores que se escriben igual: `String(1)` y `String(\"1\")` son ambos `\"1\"` y `find` devuelve la primera opción, no la elegida. Por eso un `Select<T>` genérico debe usar como valor del DOM el **índice** (o un id) y devolver `options[índice].value`, el dato original, sea número, cadena u objeto.",
  },
  {
    id: "cgp-tabla-claves",
    kind: "opcion",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "trampa",
    prompt:
      "Una tabla genérica define las columnas con `key: keyof T`. Dentro del componente, ¿qué tipo tiene `row[col.key]`, y cuál es la limitación?",
    code: code("tsx", `
type Column<T> = { key: keyof T; header: string };
type TableProps<T> = { rows: readonly T[]; columns: readonly Column<T>[] };

function Table<T>({ rows, columns }: TableProps<T>) {
  return (
    <table>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((col) => {
              const celda = row[col.key];
              return <td key={String(col.key)}>{String(celda)}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type Fila = { id: number; name: string; active: boolean };
`),
    options: opts(
      "`string`: las celdas siempre se pintan como texto",
      "`T[keyof T]`: la unión de los tipos de todas las propiedades (para `Fila`, `string | number | boolean`), no el tipo concreto de esa columna",
      "El tipo exacto de la columna, p. ej. `number` para la columna `id`",
      "`any`, porque `keyof T` es una unión que TypeScript no puede indexar",
    ),
    correct: "b",
    explanation:
      "`col.key` es cualquier clave de `T`, y TypeScript no sabe cuál: el valor es `T[keyof T]`, la unión de los tipos de todas las propiedades. Para que el compilador **relacione** cada clave con su valor (p. ej., que `render` de la columna `name` reciba un `string`) hace falta un tipo más elaborado: un tipo mapeado que genere una variante de columna por clave, `{ [K in keyof T]: { key: K; render?: (value: T[K]) => ReactNode } }[keyof T]`. Comprobado con TypeScript 5.9.3.",
  },
  {
    id: "cgp-forwardref-generico",
    kind: "opcion",
    concepts: ["reactts.componentes-genericos"],
    difficulty: "trampa",
    prompt:
      "Dos versiones de la misma lista genérica con `ref`. Con `@types/react` 19, ¿cuál conserva el tipo `T` para quien la usa (`render={(n) => n.toFixed()}` con `items={[1]}`)?",
    code: code("tsx", `
import { forwardRef, type ForwardedRef, type ReactNode, type Ref } from "react";

type P<T> = { items: T[]; render: (t: T) => ReactNode };

// Versión 1
const L1 = forwardRef(function L1<T>({ items, render }: P<T>, ref: ForwardedRef<HTMLUListElement>) {
  return <ul ref={ref}>{items.map(render)}</ul>;
});

// Versión 2 (React 19: ref es una prop)
function L2<T>({ items, render, ref }: P<T> & { ref?: Ref<HTMLUListElement> }) {
  return <ul ref={ref}>{items.map(render)}</ul>;
}

export const x1 = <L1 items={[1]} render={(n) => n.toFixed()} />;
export const x2 = <L2 items={[1]} render={(n) => n.toFixed()} />;
`),
    options: opts(
      "Las dos: `forwardRef` es genérico por diseño",
      "Ninguna: un componente con `ref` no puede ser genérico",
      "Solo la 1: `forwardRef` es la única forma de reenviar un `ref`",
      "Solo la 2: `forwardRef` devuelve un componente cuyas props ya no son genéricas (`T` pasa a `unknown`)",
    ),
    correct: "d",
    explanation:
      "`forwardRef` devuelve un componente cuyo tipo no conserva el parámetro de tipo de la función interior: `T` se pierde (aquí, `n` queda como `unknown` y `n.toFixed()` es un error). En React 19, `ref` es una prop más para los componentes de función (lo anuncia el blog de React 19), así que la versión 2 sigue siendo una función genérica normal y conserva `T`. El blog añade que `forwardRef` se deprecará en el futuro, aunque sigue funcionando. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "cgp-as-sin-tipos",
    kind: "predecir",
    concepts: ["reactts.polimorficos"],
    difficulty: "trampa",
    prompt:
      "Este `Box` en JavaScript imita lo que hace React con `as` (elige la etiqueta y reparte el resto de props como atributos). Sin tipos, ¿qué imprime?",
    code: code("js", `
function Box({ as = "button", variant, ...rest }) {
  const atributos = Object.entries(rest)
    .map(([nombre, valor]) => " " + nombre + '="' + valor + '"')
    .join("");
  return "<" + as + atributos + ' class="box-' + (variant ?? "base") + '">';
}

console.log(Box({ href: "/x" }));
console.log(Box({ as: "a", href: "/x", variant: "ghost" }));
console.log(Box({ as: "a", variant: "ghost", disabled: true }));
`),
    options: opts(
      '<button href="/x" class="box-base">\n<a href="/x" class="box-ghost">\n<a variant="ghost" disabled="true" class="box-ghost">',
      '<button class="box-base">\n<a href="/x" class="box-ghost">\n<a class="box-ghost">',
      '<button href="/x" class="box-base">\n<a href="/x" class="box-ghost">\n<a disabled="true" class="box-ghost">',
      '<div href="/x" class="box-base">\n<a href="/x" class="box-ghost">\n<a disabled="true" class="box-ghost">',
    ),
    correct: "c",
    explanation:
      "En tiempo de ejecución no hay nadie que revise nada: la primera llamada fabrica un `<button href=\"/x\">` (un botón con `href`, que no significa nada) y la tercera un `<a disabled>` (los enlaces no tienen `disabled`). `variant` se separó de `rest`, así que no llega a los atributos. Esas dos combinaciones sin sentido son justo lo que un componente polimórfico **tipado** debe convertir en errores de compilación: el JavaScript las acepta todas.",
  },
  {
    id: "cgp-poly-jsx-valido",
    kind: "opcion",
    concepts: ["reactts.polimorficos"],
    difficulty: "base",
    prompt:
      "Con este `Box` polimórfico, ¿cuál de estos cuatro usos **no** compila?",
    code: code("tsx", `
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

type PolyProps<E extends ElementType, Own = {}> = Own & { as?: E } &
  Omit<ComponentPropsWithoutRef<E>, keyof Own | "as">;
type BoxOwn = { variant?: "primary" | "ghost" };

declare function Box<E extends ElementType = "button">(props: PolyProps<E, BoxOwn>): ReactNode;
declare function Link(props: { to: string; children?: ReactNode }): ReactNode;

// ¿Cuál de las cuatro no compila?
const a = <Box as="a" disabled>x</Box>;
const b = <Box type="submit" disabled>x</Box>;
const c = <Box as="a" href="/x" variant="ghost">x</Box>;
const d = <Box as={Link} to="/x">x</Box>;
`),
    options: opts(
      "`<Box as=\"a\" disabled>`",
      "`<Box type=\"submit\" disabled>`",
      "`<Box as=\"a\" href=\"/x\" variant=\"ghost\">`",
      "`<Box as={Link} to=\"/x\">`",
    ),
    correct: "a",
    explanation:
      "Con `as=\"a\"`, `E` es `\"a\"` y las props válidas son las de `<a>` (`ComponentPropsWithoutRef<\"a\">`) más las propias: los enlaces no tienen `disabled` y el compilador lo rechaza. Sin `as`, `E` toma su valor por defecto, `\"button\"`, así que `type=\"submit\" disabled` es válido. Con `as={Link}`, las props son las de `Link` (`to`). El mensaje de error de TypeScript para la primera ocupa casi 500 caracteres, con el tipo de props entero, y su última línea es la que importa: «Property 'disabled' does not exist…». Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "cgp-componentprops-ref",
    kind: "opcion",
    concepts: ["reactts.polimorficos"],
    difficulty: "trampa",
    prompt:
      "Con `@types/react` 19.3.0, ¿qué afirmación sobre los tipos de props de un `<button>` es cierta?",
    options: opts(
      "`ComponentPropsWithoutRef<\"button\">` incluye `ref` y `ComponentProps<\"button\">` no",
      "Ni `ComponentProps<\"button\">` ni `ComponentPropsWithoutRef<\"button\">` incluyen `ref`: en React 19 el `ref` no es una prop",
      "Los dos incluyen `ref`; `WithoutRef` solo quita `key`",
      "`ComponentProps<\"button\">` incluye `ref` y `ComponentPropsWithoutRef<\"button\">` lo excluye",
    ),
    correct: "d",
    explanation:
      "`ComponentProps<\"button\">` da todas las props del elemento, `ref` incluido, y `ComponentPropsWithoutRef<\"button\">` las mismas sin `ref`. En un componente que extiende un elemento nativo conviene elegir según lo que quieras exponer: con `WithoutRef` el componente no acepta `ref` (a menos que lo declares), con `ComponentProps` (o `ComponentPropsWithRef`) sí, y en React 19 puede recibirlo directamente como prop. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "cgp-colision-size",
    kind: "opcion",
    concepts: ["reactts.polimorficos"],
    difficulty: "trampa",
    prompt:
      "Este componente añade su propia prop `size` (`\"sm\" | \"lg\"`) sobre las props de `<input>` **sin** `Omit`. ¿Por qué falla `<Campo size=\"sm\" />`?",
    code: code("tsx", `
import type { ComponentPropsWithoutRef, ElementType } from "react";

type Mala<E extends ElementType> = { size?: "sm" | "lg"; as?: E } & ComponentPropsWithoutRef<E>;

declare function Campo<E extends ElementType = "input">(props: Mala<E>): null;

const c = <Campo size="sm" />; // error
`),
    options: opts(
      "Porque `\"sm\"` no es un valor válido para ningún elemento HTML",
      "Porque `<input>` ya tiene una prop `size` (un número) y la intersección `(\"sm\" | \"lg\") & number` es `never`: la prop acaba aceptando solo `undefined`",
      "Porque `as` tiene un valor por defecto y TypeScript no permite combinarlo con props propias",
      "Porque `size` es una palabra reservada de JSX",
    ),
    correct: "b",
    explanation:
      "Al intersectar tipos, una propiedad que aparece en los dos lados recibe la intersección de sus tipos: `(\"sm\" | \"lg\") & number` no tiene ningún valor, es `never`, y la propiedad opcional queda reducida a `undefined`. Por eso la prop propia se declara con `Omit<ComponentPropsWithoutRef<E>, keyof Own | \"as\">`: las props propias sustituyen a las nativas homónimas. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
  {
    id: "cgp-polimorfico-ref",
    kind: "opcion",
    concepts: ["reactts.polimorficos"],
    difficulty: "trampa",
    prompt:
      "Con este `Box`, `<Box as=\"input\" ref={ref} />` da error aunque `ref` es un `useRef<HTMLInputElement>`. ¿Cuál es la causa y el arreglo?",
    code: code("tsx", `
import { useRef, type ComponentPropsWithoutRef, type ElementType } from "react";

type PolyProps<E extends ElementType> = { as?: E } & Omit<ComponentPropsWithoutRef<E>, "as">;

declare function Box<E extends ElementType = "div">(props: PolyProps<E>): null;

function Formulario() {
  const ref = useRef<HTMLInputElement>(null);
  return <Box as="input" ref={ref} />;
}
`),
    options: opts(
      "En React 19 las props de un componente no pueden llamarse `ref`; hay que usar `forwardRef`",
      "Un `<input>` no admite `ref`; hay que usar `useRef<any>`",
      "`ComponentPropsWithoutRef<E>` quita `ref` de las props; con `ComponentPropsWithRef<E>` el tipo del `ref` sigue al elemento elegido",
      "El `ref` solo funciona si `as` es una cadena fija, no un parámetro de tipo",
    ),
    correct: "c",
    explanation:
      "Con `ComponentPropsWithoutRef<E>` el tipo de props no contiene `ref`, y pasar uno es una propiedad desconocida. Si el componente quiere aceptar `ref`, se usa `ComponentPropsWithRef<E>`, y entonces el tipo del `ref` depende del elemento: con `as=\"input\"` acepta `Ref<HTMLInputElement>` y con `as=\"button\"` el mismo `ref` ya no encaja. En React 19, `ref` es una prop de los componentes de función, así que basta con pasarla hacia abajo con el resto. Comprobado con TypeScript 5.9.3 y @types/react 19.3.0.",
  },
];
