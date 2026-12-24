import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-uni-miembros-comunes",
    kind: "opcion",
    concepts: ["ts.uniones-literales"],
    difficulty: "base",
    prompt: "Con `id: string | number`, ¿cuál de estas expresiones compila sin estrechar antes el tipo?",
    options: opts(
      "`id.toUpperCase()`",
      "`id.toFixed(2)`",
      "`id.toString()`",
      "`id.length`",
    ),
    correct: "c",
    explanation:
      "TypeScript solo permite una operación sobre una unión si es válida para **todos** sus miembros. `toString` existe en `string` y en `number`; `toUpperCase` y `length` solo en `string`, y `toFixed` solo en `number` (TS2339).",
  },
  {
    id: "ts-uni-literal-inferencia",
    kind: "opcion",
    concepts: ["ts.uniones-literales"],
    difficulty: "trampa",
    prompt: "Con `type Metodo = \"GET\" | \"POST\"` y `function pedir(m: Metodo) {}`, ¿qué llamadas compilan?",
    code: code("ts", `
const a = "GET";
let b = "GET";
const o = { metodo: "GET" };

pedir(a); // (1)
pedir(b); // (2)
pedir(o.metodo); // (3)
`),
    options: opts(
      "Solo la (1): `const a` tiene el tipo literal `\"GET\"`; `b` y `o.metodo` se ensanchan a `string`",
      "Las tres: el valor es `\"GET\"` en los tres casos",
      "Ninguna: un literal nunca se acepta como `Metodo`",
      "(1) y (3): las propiedades de un objeto conservan el literal",
    ),
    correct: "a",
    explanation:
      "Con `const`, el valor no puede cambiar y el tipo es el literal `\"GET\"`. Con `let` y con las propiedades de un objeto, que pueden reasignarse, TypeScript infiere `string`. Es el ejemplo del manual con `req.method`. Se arregla anotando el tipo, con una aserción o con `as const` (que veremos más adelante).",
  },
  {
    id: "ts-nar-typeof-null",
    kind: "predecir",
    concepts: ["ts.narrowing"],
    difficulty: "trampa",
    prompt: "Este es el JavaScript de una función que clasifica valores. ¿Qué imprime?",
    code: code("js", `
function clasificar(valor) {
  if (typeof valor === "object") return "objeto";
  return typeof valor;
}

console.log(clasificar(null));
console.log(clasificar([]));
console.log(clasificar(undefined));
console.log(clasificar(() => 1));
`),
    options: opts(
      "null\nobject\nundefined\nfunction",
      "objeto\nobjeto\nundefined\nfunction",
      "objeto\nobjeto\nobjeto\nobjeto",
      "objeto\nobjeto\nundefined\nobject",
    ),
    correct: "b",
    explanation:
      "`typeof null` es `\"object\"` (una rareza histórica de JavaScript), así que `null` entra en la primera rama, igual que el array. `typeof undefined` es `\"undefined\"` y `typeof` de una función es `\"function\"`. Por eso TypeScript, tras `typeof x === \"object\"`, deja `null` en el tipo: tienes que descartarlo tú.",
  },
  {
    id: "ts-nar-truthiness-cero",
    kind: "predecir",
    concepts: ["ts.narrowing"],
    difficulty: "trampa",
    prompt: "Dos versiones de la misma etiqueta de cantidad. ¿Qué imprime?",
    code: code("js", `
function etiquetaA(cantidad) {
  return cantidad ? "Cantidad: " + cantidad : "Sin cantidad";
}
function etiquetaB(cantidad) {
  return cantidad != null ? "Cantidad: " + cantidad : "Sin cantidad";
}

console.log(etiquetaA(0));
console.log(etiquetaB(0));
console.log(etiquetaB(undefined));
`),
    options: opts(
      "Cantidad: 0\nCantidad: 0\nSin cantidad",
      "Sin cantidad\nSin cantidad\nSin cantidad",
      "Cantidad: 0\nCantidad: 0\nCantidad: undefined",
      "Sin cantidad\nCantidad: 0\nSin cantidad",
    ),
    correct: "d",
    explanation:
      "La comprobación de truthiness trata `0` como falso, así que `etiquetaA(0)` dice «Sin cantidad». `!= null` solo descarta `null` y `undefined` (por eso es la forma correcta de estrechar un `number | undefined`). TypeScript estrecha igual con ambas; la diferencia es de lógica, no de tipos: el manual avisa de que comprobar truthiness en primitivos es propenso a errores.",
  },
  {
    id: "ts-nar-in-resto",
    kind: "opcion",
    concepts: ["ts.narrowing"],
    difficulty: "base",
    prompt: "¿Qué tipo tiene `f` en la última línea, después del `if`?",
    code: code("ts", `
type Circulo = { radio: number };
type Cuadrado = { lado: number };

function area(f: Circulo | Cuadrado) {
  if ("radio" in f) {
    return Math.PI * f.radio ** 2;
  }
  return f; // ¿qué tipo tiene f aquí?
}
`),
    options: opts(
      "`Circulo | Cuadrado`: `in` no estrecha tipos",
      "`never`",
      "`Cuadrado`: la rama que no tiene `radio`",
      "`Circulo`",
    ),
    correct: "c",
    explanation:
      "`\"radio\" in f` estrecha: en la rama verdadera, a los miembros que tienen (o pueden tener) `radio`; en la falsa, a los que no la tienen. Como la rama verdadera retorna, tras el `if` queda `Cuadrado`. (Ojo: las propiedades opcionales aparecen en ambas ramas.)",
  },
  {
    id: "ts-nar-catch-unknown",
    kind: "opcion",
    concepts: ["ts.narrowing"],
    difficulty: "base",
    prompt: "Con `strict`, ¿qué dice el compilador sobre este `catch`?",
    code: code("ts", `
function leer(texto: string) {
  try {
    return JSON.parse(texto);
  } catch (e) {
    return e.message;
  }
}
`),
    options: opts(
      "Nada: `e` es `any` en un `catch`",
      "Error TS18046: `e` es de tipo `unknown`; hay que estrecharlo (por ejemplo con `e instanceof Error`) antes de usar `message`",
      "Error TS2339: `Error` no tiene la propiedad `message`",
      "Nada: `e` es `Error`",
    ),
    correct: "b",
    explanation:
      "`strict` activa `useUnknownInCatchVariables`: la variable del `catch` es `unknown` porque en JavaScript se puede lanzar cualquier cosa (`throw 42`). Estréchala con `instanceof Error` o `typeof`. Sin `strict`, la variable sería `any`.",
  },
  {
    id: "ts-nar-callback-pierde",
    kind: "opcion",
    concepts: ["ts.narrowing"],
    difficulty: "trampa",
    prompt: "Con `strict` y TypeScript 5.9, ¿qué funciones dan error?",
    code: code("ts", `
function f(usuario: { nombre?: string }) {
  if (usuario.nombre) {
    ["a"].forEach(() => usuario.nombre.toUpperCase());
  }
}

function g(nombre: string | undefined) {
  if (nombre) {
    ["a"].forEach(() => nombre.toUpperCase());
  }
}
`),
    options: opts(
      "Las dos: en un callback siempre se pierde el narrowing",
      "Solo `g`: los parámetros se reasignan con más facilidad",
      "Ninguna: el `if` protege todo su bloque",
      "Solo `f`: TS18048, el narrowing de `usuario.nombre` no sobrevive dentro del callback, porque el objeto puede mutar antes de que se ejecute",
    ),
    correct: "d",
    explanation:
      "Dentro de una función anidada, el compilador no puede garantizar cuándo se llamará ni si algo habrá mutado el objeto, así que no conserva el narrowing de una propiedad. Para un parámetro que no se reasigna sí lo conserva (y desde TypeScript 5.4, también para `let` y parámetros cuando la última asignación ocurre antes de crear la función). El arreglo habitual: guardar el valor en una `const` local.",
  },
  {
    id: "ts-nar-exhaustividad",
    kind: "opcion",
    concepts: ["ts.narrowing", "ts.uniones-literales"],
    difficulty: "base",
    prompt: "Se añade el miembro `\"cancelado\"` a la unión y no se toca la función. ¿Qué dice el compilador?",
    code: code("ts", `
type Estado = "pendiente" | "pagado" | "enviado" | "cancelado";

function etiqueta(e: Estado): string {
  switch (e) {
    case "pendiente":
      return "Pendiente";
    case "pagado":
      return "Pagado";
    case "enviado":
      return "Enviado";
    default: {
      const comprobacion: never = e;
      return comprobacion;
    }
  }
}
`),
    options: opts(
      "TS2322: el tipo `\"cancelado\"` no es asignable a `never`",
      "Nada: el `default` cubre el caso nuevo",
      "TS2366: la función no devuelve en todos los caminos",
      "Nada en compilación; en ejecución devuelve `undefined`",
    ),
    correct: "a",
    explanation:
      "Tras descartar los tres `case`, en el `default` la variable `e` conserva `\"cancelado\"`; asignarla a `never` falla con TS2322. Esa es la gracia de la comprobación exhaustiva: el compilador avisa donde hay que tratar el nuevo caso. Sin el `default`, el error sería TS2366 porque la función declara devolver `string`.",
  },
  {
    id: "ts-nar-unknown-vs-any",
    kind: "opcion",
    concepts: ["ts.narrowing"],
    difficulty: "base",
    prompt: "¿Cuál de estas afirmaciones sobre `unknown` es cierta?",
    code: code("ts", `
function longitud(x: unknown): number {
  if (typeof x === "string") return x.length;
  return x.length;
}
`),
    options: opts(
      "Compila: `unknown` y `any` se comportan igual",
      "Ninguna línea da error: `typeof` convierte `x` en `string` para todo el cuerpo",
      "La primera `x.length` compila (estrechada a `string`) y la segunda da TS18046: `x` sigue siendo `unknown`",
      "La primera línea da error porque `unknown` no admite `typeof`",
    ),
    correct: "c",
    explanation:
      "`unknown` es el tipo seguro: no puedes hacer nada con un valor `unknown` hasta estrecharlo. `typeof x === \"string\"` lo estrecha dentro de su rama; fuera, sigue siendo `unknown` y usarlo da TS18046. `any`, en cambio, desactiva la comprobación.",
  },
  {
    id: "ts-nar-igualdad",
    kind: "opcion",
    concepts: ["ts.narrowing"],
    difficulty: "trampa",
    prompt: "¿Qué ocurre con este código?",
    code: code("ts", `
function f(a: string | number, b: string | boolean) {
  if (a === b) {
    a.toUpperCase();
  }
}
`),
    options: opts(
      "Compila: si `a === b`, ambos solo pueden ser el tipo que tienen en común, `string`",
      "Error TS2339: `a` podría ser `number`",
      "Error TS2367: no se pueden comparar `a` y `b`",
      "Compila, pero `a` sigue siendo `string | number`",
    ),
    correct: "a",
    explanation:
      "La igualdad estrecha: si dos valores son estrictamente iguales, deben tener un tipo en común, y el único compartido entre `string | number` y `string | boolean` es `string`. Dentro del `if`, tanto `a` como `b` son `string`.",
  },
  {
    id: "ts-nar-datos-externos",
    kind: "predecir",
    concepts: ["ts.narrowing", "ts.uniones-literales"],
    difficulty: "trampa",
    prompt:
      "El JavaScript resultante de una función exhaustiva (con los tipos borrados) que recibe un dato de una API. ¿Qué imprime?",
    code: code("js", `
function etiqueta(estado) {
  switch (estado) {
    case "pendiente":
      return "Pendiente";
    case "pagado":
      return "Pagado";
    default:
      throw new Error("Estado no soportado: " + estado);
  }
}

const respuesta = { estado: "reembolsado" };
try {
  console.log(etiqueta(respuesta.estado));
} catch (e) {
  console.log(e.message);
}
console.log(etiqueta("pagado"));
`),
    options: opts(
      "undefined\nPagado",
      "Estado no soportado: reembolsado\nPagado",
      "Estado no soportado: reembolsado",
      "Pendiente\nPagado",
    ),
    correct: "b",
    explanation:
      "Los tipos se borran: el compilador solo garantiza lo que pasa dentro de tu código, no lo que llega de una API. La rama `default` que lanza un error es la defensa en ejecución para los valores que la unión de tipos no preveía; y como la excepción se captura, el programa continúa y la última línea imprime `Pagado`.",
  },
];
