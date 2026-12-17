import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "prototipos-shadowing-delete",
    kind: "predecir",
    concepts: ["js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const base = { saludo: "hola" };
const obj = Object.create(base);
console.log(obj.saludo, Object.hasOwn(obj, "saludo"));
obj.saludo = "hey";
console.log(obj.saludo, base.saludo);
delete obj.saludo;
console.log(obj.saludo);
`),
    options: opts(
      "hola false\nhey hola\nhola",
      "hola true\nhey hola\nundefined",
      "hola false\nhey hey\nhey",
      "hola false\nhey hola\nundefined",
    ),
    correct: "a",
    explanation:
      "obj no tiene saludo propio: la lectura sube por la cadena y lo encuentra en base. Asignar obj.saludo crea una propiedad propia en obj que tapa (shadowing) a la de base, sin tocar base. Al borrarla con delete, la lectura vuelve a llegar hasta base y aparece otra vez \"hola\".",
  },
  {
    id: "prototipos-array-compartido",
    kind: "predecir",
    concepts: ["js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const proto = { tags: [] };
const a = Object.create(proto);
const b = Object.create(proto);
a.tags.push("js");
b.tags = ["react"];
console.log(JSON.stringify([a.tags, b.tags, proto.tags]));
`),
    options: opts(
      "[[\"js\"],[\"react\"],[]]",
      "[[\"js\"],[\"react\"],[\"js\"]]",
      "[[\"js\"],[\"react\",\"js\"],[\"js\"]]",
      "[[\"js\",\"react\"],[\"react\"],[\"js\"]]",
    ),
    correct: "b",
    explanation:
      "a.tags.push(\"js\") es una lectura (a.tags) seguida de una mutación: la lectura encuentra el array de proto y push lo modifica ahí, así que lo ven todos los que heredan de proto. b.tags = [...] es una asignación: crea una propiedad propia en b y tapa la del prototipo. Por eso el estado mutable no se pone en el prototipo, sino en cada instancia.",
  },
  {
    id: "prototipos-metodos-array",
    kind: "predecir",
    concepts: ["js.prototipos"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
const arr = [1, 2];
console.log(Object.hasOwn(arr, "map"), "map" in arr);
console.log(Object.getPrototypeOf(arr) === Array.prototype);
console.log(Object.getPrototypeOf(Array) === Array.prototype);
`),
    options: opts(
      "true true\ntrue\ntrue",
      "false true\ntrue\ntrue",
      "false true\ntrue\nfalse",
      "false false\nfalse\nfalse",
    ),
    correct: "c",
    explanation:
      "map no es propiedad propia del array: vive en Array.prototype, que es el [[Prototype]] de todo array, y el operador in sí mira la cadena. La última línea es la trampa: Array.prototype es el objeto que Array asigna como prototipo a los arrays que crea, no el prototipo de la propia función Array (ese es Function.prototype).",
  },
  {
    id: "clases-metodo-vs-campo-arrow",
    kind: "predecir",
    concepts: ["js.clases", "js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
class Boton {
  label = "OK";
  onClick = () => this.label;
  render() {
    return this.label;
  }
}
const a = new Boton();
const b = new Boton();
console.log(a.render === b.render, a.onClick === b.onClick);
console.log(Object.hasOwn(a, "render"), Object.hasOwn(a, "onClick"));
`),
    options: opts(
      "true true\nfalse false",
      "false false\ntrue true",
      "true false\nfalse true",
      "false true\ntrue false",
    ),
    correct: "c",
    explanation:
      "Los métodos se definen una sola vez en Boton.prototype: todas las instancias comparten la misma función. Los campos (también los que guardan una arrow function) se crean en cada instancia al construirla, así que cada objeto tiene su propia función onClick. Es el precio de fijar this con un campo arrow: una función por instancia.",
  },
  {
    id: "clases-privados-static-getter",
    kind: "predecir",
    concepts: ["js.clases"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
class Usuario {
  #password;
  static count = 0;
  constructor(name, password) {
    this.name = name;
    this.#password = password;
    Usuario.count++;
  }
  get initial() {
    return this.name[0];
  }
  check(p) {
    return p === this.#password;
  }
}
const u = new Usuario("Ana", "1234");
console.log(typeof Usuario, Object.keys(u).join(","));
console.log(u.initial, u.check("1234"), u.count, Usuario.count);
`),
    options: opts(
      "function name\nA true undefined 1",
      "class name,#password\nA true 1 1",
      "object name\nundefined true undefined 1",
      "function name,password\nA true 1 1",
    ),
    correct: "a",
    explanation:
      "Una clase es una función (typeof da \"function\"). Los campos # no son propiedades normales: no aparecen en Object.keys ni se pueden leer desde fuera de la clase. initial es un getter: se lee como propiedad, sin paréntesis. count es static: vive en la propia clase Usuario, no en las instancias.",
  },
  {
    id: "clases-error-propio",
    kind: "predecir",
    concepts: ["js.clases", "js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
class NotFoundError extends HttpError {
  constructor(url) {
    super(404, "No encontrado: " + url);
    this.name = "NotFoundError";
  }
}
try {
  throw new NotFoundError("/api/user");
} catch (e) {
  console.log(e instanceof HttpError, e instanceof Error, e.status);
  console.log(e.name + ": " + e.message);
  console.log(new HttpError(500, "x").name);
}
`),
    options: opts(
      "true true 404\nNotFoundError: No encontrado: /api/user\nHttpError",
      "false true 404\nNotFoundError: No encontrado: /api/user\nError",
      "true true 404\nNotFoundError: No encontrado: /api/user\nError",
      "true true undefined\nError: No encontrado: /api/user\nError",
    ),
    correct: "c",
    explanation:
      "instanceof recorre la cadena de prototipos: NotFoundError.prototype → HttpError.prototype → Error.prototype, así que ambas comprobaciones dan true. super(404, …) ejecuta el constructor de HttpError, que asigna status. La trampa: name no se deduce del nombre de la clase; HttpError no lo asigna, así que se hereda \"Error\" de Error.prototype.name.",
  },
  {
    id: "prototipos-for-in-heredadas",
    kind: "predecir",
    concepts: ["js.prototipos", "js.objetos-avanzado"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const base = { x: 1 };
const obj = Object.create(base);
obj.y = 2;
const claves = [];
for (const k in obj) claves.push(k);
console.log(claves.join(","), Object.keys(obj).join(","));
`),
    options: opts("y,x y", "x,y y", "y y", "y,x y,x"),
    correct: "a",
    explanation:
      "for...in recorre las propiedades enumerables propias y también las heredadas por la cadena de prototipos (primero las propias, luego las del jefe). Object.keys solo devuelve las propias. Por eso for...in sobre objetos con prototipo suele requerir Object.hasOwn, o usar Object.keys/entries directamente.",
  },
  {
    id: "prototipos-object-create-null",
    kind: "predecir",
    concepts: ["js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const o = Object.create(null);
o.a = 1;
console.log("toString" in o, typeof o.hasOwnProperty);
`),
    options: opts("false undefined", "true function", "false function", "TypeError"),
    correct: "a",
    explanation:
      "Object.create(null) crea un objeto sin jefe: ni siquiera Object.prototype está en su cadena. No hereda toString ni hasOwnProperty, así que in da false y o.hasOwnProperty es undefined. Por eso se usa para diccionarios sin claves heredadas, y por eso hay que usar Object.hasOwn(o, 'a') en lugar de o.hasOwnProperty('a').",
  },
  {
    id: "prototipos-reasignar-prototype",
    kind: "predecir",
    concepts: ["js.prototipos"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function Dog(name) {
  this.name = name;
}
const a = new Dog("a");
Dog.prototype.hola = () => "hola";
Dog.prototype = { adios: () => "adios" };
const b = new Dog("b");
console.log(typeof a.hola, typeof a.adios, typeof b.hola, typeof b.adios);
`),
    options: opts(
      "function undefined undefined function",
      "function function function function",
      "undefined undefined undefined function",
      "function undefined function function",
    ),
    correct: "a",
    explanation:
      "Añadir un método a Dog.prototype lo comparte con todas las instancias, también las que ya existían: a ve hola. Pero reasignar Dog.prototype por un objeto nuevo no cambia el jefe de a, que sigue enlazado al objeto anterior; solo las instancias creadas después (b) usan el nuevo, y ese ya no tiene hola.",
  },
  {
    id: "clases-super-en-cadena",
    kind: "predecir",
    concepts: ["js.clases"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
class A {
  saludo() {
    return "A";
  }
}
class B extends A {
  saludo() {
    return super.saludo() + "B";
  }
}
class C extends B {
  saludo() {
    return super.saludo() + "C";
  }
}
console.log(new C().saludo());
`),
    options: opts("ABC", "C", "CBA", "AC"),
    correct: "a",
    explanation:
      "super.saludo() busca el método en el prototipo de la clase donde está escrito el método (no en el del objeto): C llama al de B, que llama al de A. A devuelve \"A\", B le añade \"B\" y C le añade \"C\".",
  },
  {
    id: "clases-no-se-elevan",
    kind: "predecir",
    concepts: ["js.clases", "js.hoisting-tdz"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
try {
  new Foo();
} catch (e) {
  console.log(e.name);
}
class Foo {}
console.log(typeof Foo);
`),
    options: opts("ReferenceError\nfunction", "undefined\nfunction", "TypeError\nfunction", "function\nfunction"),
    correct: "a",
    explanation:
      "Una declaración de clase se comporta como let: existe desde el principio del bloque pero está en la zona temporal muerta hasta que se evalúa, así que usarla antes lanza ReferenceError. A diferencia de las declaraciones de función, que sí se pueden llamar antes de su línea. Después de la declaración, typeof Foo es \"function\".",
  },
  {
    id: "clases-orden-campos-constructor",
    kind: "predecir",
    concepts: ["js.clases"],
    difficulty: "trampa",
    prompt: "¿En qué orden se ejecuta todo?",
    code: code("js", `
const salida = [];
const log = (m) => {
  salida.push(m);
  return m;
};
class A {
  a = log("campo A");
  constructor() {
    log("ctor A");
  }
}
class B extends A {
  b = log("campo B");
  constructor() {
    super();
    log("ctor B");
  }
}
new B();
console.log(salida.join(" > "));
`),
    options: opts(
      "campo A > ctor A > campo B > ctor B",
      "campo A > campo B > ctor A > ctor B",
      "ctor A > campo A > ctor B > campo B",
      "campo B > campo A > ctor A > ctor B",
    ),
    correct: "a",
    explanation:
      "En una clase base los campos se inicializan justo antes de ejecutar el constructor. En una clase derivada, la instancia no existe hasta que super() termina, así que sus campos se inicializan justo después de super(), y antes del resto del constructor.",
  },
  {
    id: "clases-privados-misma-clase",
    kind: "predecir",
    concepts: ["js.clases"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
class P {
  #x;
  constructor(x) {
    this.#x = x;
  }
  static igual(a, b) {
    return a.#x === b.#x;
  }
}
const p = new P(1);
console.log(P.igual(p, new P(1)), Object.keys(p).length, JSON.stringify(p));
`),
    options: opts("true 0 {}", "false 0 {}", "true 1 {\"x\":1}", "SyntaxError"),
    correct: "a",
    explanation:
      "Un campo privado (#x) es privado de la clase, no de la instancia: cualquier código dentro de la clase puede leerlo en cualquier instancia, incluso otra (por eso igual funciona). Desde fuera es invisible: no aparece en Object.keys ni en JSON.stringify, y acceder a p.#x fuera del cuerpo de la clase es un SyntaxError.",
  },
  {
    id: "clases-es-azucar",
    kind: "opcion",
    concepts: ["js.clases", "js.prototipos"],
    difficulty: "base",
    prompt: "¿Cuál de estas afirmaciones sobre `class` en JavaScript es correcta?",
    options: opts(
      "Los métodos declarados en el cuerpo de la clase viven en Clase.prototype y son compartidos por todas las instancias",
      "Cada instancia recibe su propia copia de los métodos al construirse",
      "typeof MiClase es \"class\"",
      "class crea herencia por copia: los métodos de la clase base se copian en la hija",
    ),
    correct: "a",
    explanation:
      "class es sintaxis sobre funciones constructoras y prototipos: typeof MiClase es \"function\", los métodos viven una sola vez en MiClase.prototype (no se copian por instancia) y extends enlaza los prototipos. Solo los campos (incluidos los campos con arrow) se crean por instancia.",
  },
];
