import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-obj-opcional-undefined",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "base",
    prompt: "Con `strict` activado, ¿qué dice el compilador sobre esta función?",
    code: code("ts", `
interface Opciones {
  pageSize?: number;
}

function filasVisibles(o: Opciones) {
  return o.pageSize * 2;
}
`),
    options: opts(
      "Nada: una propiedad opcional toma por defecto el valor 0",
      "Error TS18048: `o.pageSize` posiblemente es `undefined`",
      "Error TS2339: la propiedad `pageSize` no existe en `Opciones`",
      "Nada en compilación, pero falla siempre en ejecución",
    ),
    correct: "b",
    explanation:
      "`pageSize?: number` significa que, si la propiedad existe, es un `number`; al leerla, con `strictNullChecks` su tipo es `number | undefined`, así que multiplicarla da TS18048. Las propiedades opcionales no tienen valor por defecto: eso lo pones tú en el código (`o.pageSize ?? 25`).",
  },
  {
    id: "ts-obj-excess-literal-vs-variable",
    kind: "opcion",
    concepts: ["ts.tipado-estructural"],
    difficulty: "trampa",
    prompt: "¿Qué líneas dan error de tipos?",
    code: code("ts", `
interface Plan {
  id: string;
  nombre: string;
}

const a: Plan = { id: "p1", nombre: "Pro", precio: 10 }; // (1)

const datos = { id: "p1", nombre: "Pro", precio: 10 };
const b: Plan = datos;                                    // (2)
`),
    options: opts(
      "Las dos: `Plan` no declara `precio`",
      "Ninguna: TypeScript ignora las propiedades que no conoce",
      "Solo la (1): TS2353, el literal escrito ahí tiene una propiedad que `Plan` no declara",
      "Solo la (2): el objeto de una variable se comprueba más estrictamente",
    ),
    correct: "c",
    explanation:
      "El exceso de propiedades solo se comprueba cuando se asigna un literal de objeto directamente a un destino con tipo. En (2) el valor viene de una variable: `datos` tiene al menos `id` y `nombre` de tipo `string`, y eso basta (tipado estructural). Es lo que pasaba en el ticket.",
  },
  {
    id: "ts-obj-readonly-alias",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "trampa",
    prompt: "¿Qué líneas dan error de tipos?",
    code: code("ts", `
interface Punto {
  readonly x: number;
}

const p: Punto = { x: 1 };    // (1)
const q: { x: number } = p;   // (2)
q.x = 5;                      // (3)
p.x = 2;                      // (4)
`),
    options: opts(
      "(2), (3) y (4): un `readonly` no se puede copiar a un tipo mutable",
      "(3) y (4): ambas modifican `x`",
      "(2) y (4)",
      "Solo la (4): TS2540, no se puede asignar a una propiedad de solo lectura",
    ),
    correct: "d",
    explanation:
      "`readonly` solo impide escribir a través de ese tipo. TypeScript no tiene en cuenta si las propiedades son `readonly` al comprobar compatibilidad, así que (2) compila y (3) escribe por la referencia mutable: `p.x` pasa a valer 5 sin que el compilador proteja nada. Solo (4) da TS2540.",
  },
  {
    id: "ts-obj-declaration-merging",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "base",
    prompt: "¿Qué ocurre con este código?",
    code: code("ts", `
interface Usuario {
  id: number;
}
interface Usuario {
  nombre: string;
}

const u: Usuario = { id: 1 };
`),
    options: opts(
      "Error TS2741: falta `nombre`; las dos declaraciones se fusionan en una sola interfaz",
      "Error TS2300: identificador duplicado `Usuario`",
      "Compila: la segunda declaración se ignora",
      "Compila: `Usuario` solo exige `nombre`, porque la última declaración gana",
    ),
    correct: "a",
    explanation:
      "Las interfaces con el mismo nombre se fusionan (declaration merging): `Usuario` es `{ id: number; nombre: string }`. Por eso falta `nombre`. Con `type Usuario = ...` dos veces sí obtendrías TS2300 (identificador duplicado): un alias no se puede reabrir.",
  },
  {
    id: "ts-obj-interseccion-vs-extends",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "trampa",
    prompt: "Dos tipos tienen la propiedad `id` con tipos incompatibles. ¿Cuál afirmación es correcta?",
    code: code("ts", `
interface A { id: string }
interface B { id: number }

type AB = A & B;            // (1)
interface C extends A { id: number }  // (2)
`),
    options: opts(
      "Las dos líneas dan error",
      "(1) compila y `AB[\"id\"]` es `never`; (2) da error TS2430 porque `C` extiende `A` de forma incorrecta",
      "Las dos compilan: `id` pasa a ser `string | number`",
      "(1) da error y (2) compila",
    ),
    correct: "b",
    explanation:
      "Con `extends`, TypeScript comprueba al declarar que la interfaz derivada es compatible con la base y avisa (TS2430). La intersección no protesta al declararse: la propiedad pasa a ser `string & number`, que es `never`, y el problema aparece después, al usar el tipo. Es una de las diferencias reales entre `extends` e `&`.",
  },
  {
    id: "ts-obj-indice-undefined",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "trampa",
    prompt:
      "Con la configuración `strict` (sin activar `noUncheckedIndexedAccess`), ¿qué hace el compilador con la última línea?",
    code: code("ts", `
interface Traducciones {
  [clave: string]: string;
}

const t: Traducciones = { saludo: "hola" };
const s = t.despedida;
s.toUpperCase();
`),
    options: opts(
      "Error: `despedida` no está declarada en `Traducciones`",
      "Error: `s` es posiblemente `undefined`",
      "Nada: `s` es `string`, y en ejecución lanza un `TypeError`",
      "Nada: en ejecución devuelve la cadena vacía",
    ),
    correct: "c",
    explanation:
      "Una index signature declara que cualquier clave `string` da un `string`, aunque la propiedad no exista. `strict` no incluye `noUncheckedIndexedAccess`, la opción que añadiría `undefined` a estas lecturas, así que compila y en ejecución `t.despedida` es `undefined` y falla con `TypeError`.",
  },
  {
    id: "ts-est-clases-estructurales",
    kind: "opcion",
    concepts: ["ts.tipado-estructural"],
    difficulty: "base",
    prompt: "¿Compila esta asignación entre dos clases sin relación entre sí?",
    code: code("ts", `
class Perro {
  nombre = "Rex";
}
class Gato {
  nombre = "Tom";
}

const g: Gato = new Perro();
`),
    options: opts(
      "Sí: `Perro` tiene todos los miembros públicos que `Gato` exige; no hace falta que se declaren relacionadas",
      "No: TS2322, `Perro` no es una subclase de `Gato`",
      "No: TS2741, falta una propiedad",
      "Sí, pero solo si las dos clases están declaradas en el mismo archivo",
    ),
    correct: "a",
    explanation:
      "TypeScript es estructural: lo que importa es que `Perro` tenga al menos los miembros de `Gato` con tipos compatibles, no cómo se declararon. En lenguajes nominales como Java o C# esto sería un error. (Las clases con miembros `private` o `protected` sí exigen la misma declaración de origen.)",
  },
  {
    id: "ts-est-weak-type",
    kind: "opcion",
    concepts: ["ts.tipado-estructural"],
    difficulty: "trampa",
    prompt: "¿Qué pasa con esta asignación desde una variable?",
    code: code("ts", `
interface Opts {
  color?: string;
  width?: number;
}

const o = { colour: "red" };
const x: Opts = o;
`),
    options: opts(
      "Compila: `o` es una variable, no un literal fresco, así que no hay comprobación de exceso",
      "Error TS2353: `colour` no existe en `Opts`",
      "Compila: todas las propiedades de `Opts` son opcionales, así que cualquier objeto cabe",
      "Error TS2559: `o` no tiene ninguna propiedad en común con `Opts`",
    ),
    correct: "d",
    explanation:
      "Un tipo con solo propiedades opcionales es un «weak type». Desde TypeScript 2.4 asignarle algo sin ninguna propiedad en común es un error (TS2559) aunque venga de una variable. Es una red de seguridad contra typos como `colour` frente a `color`. Si `o` tuviera `color` además de `colour`, sí compilaría.",
  },
  {
    id: "ts-est-marca",
    kind: "opcion",
    concepts: ["ts.tipado-estructural"],
    difficulty: "trampa",
    prompt: "¿Qué ocurre en cada caso?",
    code: code("ts", `
// Caso A
type UserId = string;
type OrderId = string;
function cancelar(id: OrderId) {}
const u: UserId = "u1";
cancelar(u);

// Caso B
type UserId2 = string & { readonly __marca: "UserId" };
type OrderId2 = string & { readonly __marca: "OrderId" };
function cancelar2(id: OrderId2) {}
declare const u2: UserId2;
cancelar2(u2);
`),
    options: opts(
      "A da error y B compila",
      "A compila (los alias son el mismo `string`) y B da error TS2345: las marcas son incompatibles",
      "Las dos compilan",
      "Las dos dan error",
    ),
    correct: "b",
    explanation:
      "Un alias solo da otro nombre al mismo tipo, así que `UserId` y `OrderId` son intercambiables: justo el hueco que deja el tipado estructural. Con una «marca» (branded type) cada tipo tiene una propiedad incompatible y se separan. La marca no existe en ejecución: sigue siendo un `string`. Lo veremos en serio más adelante.",
  },
  {
    id: "ts-obj-solo-type",
    kind: "opcion",
    concepts: ["ts.objetos-interfaces"],
    difficulty: "base",
    prompt: "¿Cuál de estas declaraciones solo se puede escribir con `type` y no con `interface`?",
    options: opts(
      "La forma de un objeto con dos propiedades",
      "Un objeto con un método",
      "`type Id = string | number`",
      "Un tipo que extiende a otro y añade una propiedad",
    ),
    correct: "c",
    explanation:
      "Una `interface` solo describe formas de objeto (incluidas las que se pueden invocar, con una call signature) y no puede renombrar primitivos ni uniones. Las otras tres tienen equivalente: `interface Obj { m(): void }` y `interface B extends A { extra: number }`. Por eso `type` es imprescindible para uniones.",
  },
  {
    id: "ts-obj-runtime-alias",
    kind: "predecir",
    concepts: ["ts.objetos-interfaces", "ts.tipado-estructural"],
    difficulty: "trampa",
    prompt:
      "Este es el JavaScript que queda tras borrar los tipos de un código con `interface Punto { readonly x: number }`. ¿Qué imprime?",
    code: code("js", `
const p = { x: 1 };
const q = p;
q.x = 5;
console.log(p.x);

const copia = { ...p, x: 9 };
console.log(copia.x, p.x);
`),
    options: opts("5\n9 5", "1\n9 1", "1\n9 5", "5\n9 9"),
    correct: "a",
    explanation:
      "`q` es una referencia al mismo objeto que `p`, así que `q.x = 5` cambia `p.x` (en TypeScript, el `readonly` de `Punto` no lo habría evitado a través de un alias mutable). `copia` es un objeto nuevo: su `x` es 9 y el original sigue en 5.",
  },
];
