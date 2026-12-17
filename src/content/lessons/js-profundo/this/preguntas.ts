import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "this-depende-de-la-llamada",
    kind: "predecir",
    concepts: ["js.this"],
    difficulty: "base",
    prompt: "La misma función who se usa de tres formas. ¿Qué imprime?",
    code: code("js", `
function who() {
  return this?.name ?? "sin this";
}
function Persona(name) {
  this.name = name;
  this.who = who;
}
const ana = new Persona("Ana");
const suelta = ana.who;
const luis = { name: "Luis", who: ana.who };
console.log(ana.who());
console.log(suelta());
console.log(luis.who());
`),
    options: opts(
      "Ana\nsin this\nLuis",
      "Ana\nAna\nAna",
      "Ana\nsin this\nAna",
      "Ana\nAna\nLuis",
    ),
    correct: "a",
    explanation:
      "new Persona(\"Ana\") crea un objeto nuevo y lo usa como this dentro del constructor. Después, this se decide en cada llamada: ana.who() lo enlaza a ana, suelta() es una llamada simple (en un módulo, modo estricto, this es undefined) y luis.who() lo enlaza a luis. Que la función se haya \"sacado\" de ana no importa: no recuerda de dónde vino.",
  },
  {
    id: "this-arrow-en-callback",
    kind: "predecir",
    concepts: ["js.this"],
    difficulty: "trampa",
    prompt: "Dos métodos usan map con un callback. ¿Qué imprime?",
    code: code("js", `
const carrito = {
  iva: 0.21,
  conFunction(precios) {
    return precios.map(function (p) {
      return p * (1 + (this?.iva ?? 0));
    });
  },
  conArrow(precios) {
    return precios.map((p) => p * (1 + this.iva));
  },
};
console.log(carrito.conFunction([100]).join(","));
console.log(carrito.conArrow([100]).join(","));
`),
    options: opts("100\n121", "121\n121", "121\n100", "100\nUncaught TypeError"),
    correct: "a",
    explanation:
      "map llama al callback como una función simple (salvo que le pases un segundo argumento thisArg), así que dentro de la function this es undefined y se usa 0. La arrow function no tiene this propio: usa el de conArrow, que se llamó como carrito.conArrow(…), así que ve carrito.iva.",
  },
  {
    id: "this-bind-no-se-reenlaza",
    kind: "predecir",
    concepts: ["js.call-apply-bind", "js.this"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function saludar(saludo, signo) {
  return saludo + ", " + this.name + signo;
}
const ana = { name: "Ana" };
const luis = { name: "Luis" };
const hola = saludar.bind(ana, "Hola");
console.log(hola("!"));
console.log(hola.call(luis, "?"));
console.log(hola.bind(luis)("."));
console.log(saludar.apply(luis, ["Hey", "!"]));
`),
    options: opts(
      "Hola, Ana!\nHola, Ana?\nHola, Ana.\nHey, Luis!",
      "Hola, Ana!\nHola, Luis?\nHola, Luis.\nHey, Luis!",
      "Hola, Ana!\nHola, Luis?\nHola, Ana.\nHey, Luis!",
      "Hola, Ana!\n?, Luisundefined\n., Luisundefined\nHey, Luis!",
    ),
    correct: "a",
    explanation:
      "bind devuelve una función nueva con this fijado a ana y el primer argumento (\"Hola\") ya aplicado. Ese this no se puede cambiar después: call y un segundo bind sobre la función enlazada solo aportan argumentos, el this que pasan se ignora. apply sobre la función original sí fija this (y recibe los argumentos como array).",
  },
  {
    id: "this-listener-currenttarget",
    kind: "opcion",
    concepts: ["js.this"],
    difficulty: "base",
    prompt:
      "Este código está en un módulo ES (type=\"module\"). El botón contiene un <span> y haces click justo sobre el span. ¿Qué se imprime?",
    code: code("js", `
const button = document.querySelector("button");

button.addEventListener("click", function (e) {
  console.log("function:", this === e.currentTarget, this === e.target);
});

button.addEventListener("click", (e) => {
  console.log("arrow:", this === e.currentTarget);
});
`),
    options: opts(
      "function: true false\narrow: false",
      "function: true true\narrow: true",
      "function: false true\narrow: false",
      "function: true false\narrow: true",
    ),
    correct: "a",
    explanation:
      "Con una function normal, el navegador llama al listener con this igual al elemento que tiene el listener registrado, que es e.currentTarget (el button). e.target es el elemento donde se originó el click (el span), por eso la segunda comparación es false. La arrow function no recibe ese this: usa el del módulo, que es undefined.",
  },
  {
    id: "this-script-vs-modulo",
    kind: "opcion",
    concepts: ["js.modo-estricto", "js.this"],
    difficulty: "trampa",
    prompt:
      "Cargas este mismo archivo en el navegador de dos formas: con <script src=\"a.js\"> (clásico, sin \"use strict\") y con <script type=\"module\" src=\"a.js\">. ¿Qué imprime en cada caso?",
    code: code("js", `
function f() {
  return this === globalThis;
}
console.log(f());
`),
    options: opts(
      "Script clásico: true. Módulo: false",
      "Script clásico: true. Módulo: true",
      "Script clásico: false. Módulo: false",
      "Script clásico: false. Módulo: true",
    ),
    correct: "a",
    explanation:
      "En una llamada simple, el modo no estricto (sloppy) sustituye un this undefined por el objeto global (globalThis, que en el navegador es window). Los módulos ES son siempre estrictos, sin necesidad de \"use strict\", así que ahí this queda undefined y la comparación es false.",
  },
  {
    id: "this-estricto-errores",
    kind: "predecir",
    concepts: ["js.modo-estricto"],
    difficulty: "base",
    prompt: "Recuerda que el código se ejecuta como módulo ES. ¿Qué imprime?",
    code: code("js", `
const config = Object.freeze({ debug: false });
try {
  config.debug = true;
} catch (e) {
  console.log(e.name);
}
try {
  contador = 1;
} catch (e) {
  console.log(e.name);
}
console.log(typeof this);
`),
    options: opts(
      "TypeError\nReferenceError\nundefined",
      "ReferenceError\nobject",
      "TypeError\nobject",
      "TypeError\nReferenceError\nobject",
    ),
    correct: "a",
    explanation:
      "En modo estricto, asignar a una propiedad de solo lectura (un objeto congelado) lanza TypeError en vez de fallar en silencio, y asignar a una variable no declarada lanza ReferenceError en vez de crear una global. Además, en el nivel superior de un módulo this es undefined. En un script sloppy no se imprimiría ningún error y typeof this sería \"object\".",
  },
  {
    id: "this-foreach-thisarg",
    kind: "predecir",
    concepts: ["js.this", "js.call-apply-bind"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const salida = [];
[1, 2].forEach(function (n) {
  salida.push(this.factor * n);
}, { factor: 10 });
console.log(salida.join(","));
`),
    options: opts("10,20", "NaN,NaN", "TypeError", "1,2"),
    correct: "a",
    explanation:
      "forEach, map, filter y similares aceptan un segundo argumento, thisArg, que se usa como this de la callback (si es una function normal). Es una forma de apuntar el control remoto sin bind. Con una arrow function no funcionaría: ignora thisArg.",
  },
  {
    id: "this-arrow-metodo-literal",
    kind: "predecir",
    concepts: ["js.this"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (el código se ejecuta como módulo ES)",
    code: code("js", `
const usuario = {
  nombre: "Ana",
  saludar: () => "Hola, " + this.nombre,
};
try {
  console.log(usuario.saludar());
} catch (e) {
  console.log(e.name);
}
`),
    options: opts("TypeError", "Hola, Ana", "Hola, undefined", "ReferenceError"),
    correct: "a",
    explanation:
      "Una arrow function no tiene this propio: usa el del scope donde se escribió. Las llaves de un objeto literal no crean scope, así que ese scope es el nivel superior del módulo, donde this es undefined. Leer undefined.nombre lanza TypeError. Para métodos de objeto usa la sintaxis saludar() { … }.",
  },
  {
    id: "this-call-primitivo",
    kind: "predecir",
    concepts: ["js.this", "js.call-apply-bind", "js.modo-estricto"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (el código se ejecuta como módulo ES)",
    code: code("js", `
function tipoDeThis() {
  return typeof this;
}
console.log(tipoDeThis.call(5), tipoDeThis.call(null));
`),
    options: opts("number object", "object object", "number undefined", "undefined undefined"),
    correct: "a",
    explanation:
      "En modo estricto (los módulos lo son) call pasa this tal cual: con 5 es el primitivo 5 (typeof \"number\") y con null es null (typeof null es \"object\", la rareza de siempre). En modo sloppy sería distinto: el 5 se envolvería en un objeto Number y null se sustituiría por el objeto global.",
  },
  {
    id: "this-new-retorna-objeto",
    kind: "predecir",
    concepts: ["js.this", "js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function A() {
  this.x = 1;
  return { y: 2 };
}
function B() {
  this.x = 1;
  return 5;
}
console.log(JSON.stringify(new A()), JSON.stringify(new B()));
`),
    options: opts("{\"y\":2} {\"x\":1}", "{\"x\":1} {\"x\":1}", "{\"y\":2} 5", "{\"x\":1,\"y\":2} {\"x\":1}"),
    correct: "a",
    explanation:
      "new construye el objeto this y lo devuelve, a menos que el constructor devuelva explícitamente otro objeto: entonces ese objeto sustituye al resultado. Si devuelve un primitivo (como 5), se ignora y new devuelve this. Es un detalle de la especificación que explica por qué los constructores casi nunca usan return.",
  },
  {
    id: "this-bind-parcial",
    kind: "predecir",
    concepts: ["js.call-apply-bind"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
function suma(a, b) {
  return this.base + a + b;
}
const desde100 = suma.bind({ base: 100 }, 1);
console.log(desde100(2));
`),
    options: opts("103", "NaN", "3", "TypeError"),
    correct: "a",
    explanation:
      "bind fija this y, además, los primeros argumentos (aplicación parcial). desde100(2) llama a suma con this = { base: 100 }, a = 1 (el argumento ya fijado) y b = 2: 100 + 1 + 2.",
  },
  {
    id: "this-static-clase",
    kind: "predecir",
    concepts: ["js.this", "js.clases"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
class Base {
  static crear() {
    return new this();
  }
}
class Hija extends Base {}
console.log(Hija.crear() instanceof Hija, Base.crear() instanceof Hija);
`),
    options: opts("true false", "false false", "true true", "false true"),
    correct: "a",
    explanation:
      "En un método estático, this es la clase por la que se llama: Hija.crear() apunta a Hija, así que new this() construye una Hija; Base.crear() construye una Base, que no es instancia de Hija. La regla de siempre: el objeto antes del punto (aquí, una clase) es this.",
  },
  {
    id: "this-remove-listener-bind",
    kind: "opcion",
    concepts: ["js.this", "js.call-apply-bind"],
    difficulty: "trampa",
    prompt: "¿Qué ocurre con este listener al desmontar el componente?",
    code: code("jsx", `
componentDidMount() {
  window.addEventListener("keydown", this.onKey.bind(this));
}
componentWillUnmount() {
  window.removeEventListener("keydown", this.onKey.bind(this));
}
`),
    options: opts(
      "Se elimina: bind devuelve siempre la misma función para el mismo this",
      "No se elimina: cada bind crea una función nueva, y removeEventListener necesita la misma referencia que se registró",
      "Se elimina, pero lanza una advertencia en la consola",
      "No se elimina porque removeEventListener no funciona con métodos de clase",
    ),
    correct: "b",
    explanation:
      "removeEventListener compara por identidad con la función registrada. Cada llamada a bind fabrica una función distinta, así que la de componentWillUnmount no coincide con la de componentDidMount y el listener sigue activo (con fuga de memoria y un handler que llama a un componente desmontado). Hay que enlazar una vez, en el constructor o con un campo con arrow, y reutilizar esa referencia.",
  },
];
