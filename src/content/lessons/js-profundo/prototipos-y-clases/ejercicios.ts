import type { ExerciseDef } from "@/content/types";

export const erroresHttp: ExerciseDef = {
  id: "prototipos-y-clases-errores-http",
  title: "Jerarquía de errores HTTP",
  concepts: ["js.clases"],
  instructions:
    "Implementa dos clases de error. HttpError extiende Error: su constructor recibe (status, message, options), pasa message y options (para cause) al constructor de Error, guarda status y fija name a \"HttpError\". Tiene un getter isClientError (true si status está entre 400 y 499) y un método estático fromStatus(status, url) que devuelve un NotFoundError si status es 404 y, si no, un HttpError con el mensaje \"HTTP \" + status. NotFoundError extiende HttpError: su constructor recibe (url, options), usa status 404 y el mensaje \"No encontrado: \" + url, guarda url y fija name a \"NotFoundError\".",
  starter: {
    "/errores.js": `export class HttpError {
  // Tu código aquí
}

export class NotFoundError {
  // Tu código aquí
}
`,
  },
  tests: {
    "/errores.test.js": `import { HttpError, NotFoundError } from "./errores";

describe("HttpError", () => {
  test("es un Error con status, message y name", () => {
    const e = new HttpError(500, "Fallo del servidor");
    expect(e instanceof Error).toBe(true);
    expect(e instanceof HttpError).toBe(true);
    expect(e.status).toBe(500);
    expect(e.message).toBe("Fallo del servidor");
    expect(e.name).toBe("HttpError");
  });

  test("conserva la causa original", () => {
    const original = new TypeError("Failed to fetch");
    const e = new HttpError(503, "Sin conexión", { cause: original });
    expect(e.cause).toBe(original);
  });

  test("isClientError es un getter", () => {
    expect(new HttpError(404, "x").isClientError).toBe(true);
    expect(new HttpError(500, "x").isClientError).toBe(false);
    expect(new HttpError(399, "x").isClientError).toBe(false);
    expect(Object.hasOwn(new HttpError(400, "x"), "isClientError")).toBe(false);
  });
});

describe("NotFoundError", () => {
  test("hereda de HttpError y de Error", () => {
    const e = new NotFoundError("/api/users/7");
    expect(e instanceof NotFoundError).toBe(true);
    expect(e instanceof HttpError).toBe(true);
    expect(e instanceof Error).toBe(true);
    expect(Object.getPrototypeOf(NotFoundError.prototype)).toBe(HttpError.prototype);
  });

  test("tiene status 404, url, mensaje y name propios", () => {
    const e = new NotFoundError("/api/users/7");
    expect(e.status).toBe(404);
    expect(e.url).toBe("/api/users/7");
    expect(e.message).toBe("No encontrado: /api/users/7");
    expect(e.name).toBe("NotFoundError");
    expect(e.isClientError).toBe(true);
  });

  test("también acepta cause", () => {
    const original = new Error("404 del backend");
    expect(new NotFoundError("/x", { cause: original }).cause).toBe(original);
  });
});

describe("HttpError.fromStatus", () => {
  test("es estático y elige la clase según el status", () => {
    const notFound = HttpError.fromStatus(404, "/a");
    expect(notFound instanceof NotFoundError).toBe(true);
    expect(notFound.url).toBe("/a");

    const other = HttpError.fromStatus(500, "/a");
    expect(other instanceof NotFoundError).toBe(false);
    expect(other instanceof HttpError).toBe(true);
    expect(other.message).toBe("HTTP 500");
    expect(new HttpError(500, "x").fromStatus).toBe(undefined);
  });
});
`,
  },
  solution: {
    "/errores.js": `export class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);
    this.name = "HttpError";
    this.status = status;
  }

  get isClientError() {
    return this.status >= 400 && this.status <= 499;
  }

  static fromStatus(status, url) {
    if (status === 404) return new NotFoundError(url);
    return new HttpError(status, "HTTP " + status);
  }
}

export class NotFoundError extends HttpError {
  constructor(url, options) {
    super(404, "No encontrado: " + url, options);
    this.name = "NotFoundError";
    this.url = url;
  }
}
`,
  },
  hints: [
    "class HttpError extends Error. En el constructor, lo primero es llamar a super(message, options): hasta entonces this no existe.",
    "El getter se declara con get isClientError() { … } y el método estático con static fromStatus(status, url) { … }. Ambos quedan fuera de las instancias.",
    "NotFoundError extiende HttpError: su constructor llama a super(404, \"No encontrado: \" + url, options) y después asigna name y url.",
  ],
};

export const sinClass: ExerciseDef = {
  id: "prototipos-y-clases-sin-class",
  title: "Herencia sin class",
  concepts: ["js.prototipos"],
  instructions:
    "Sin usar class, construye una herencia con Object.create. animal ya está hecho. Crea dog: un objeto cuyo prototipo es animal y que tapa sound() para devolver \"guau\". Implementa createAnimal(name) y createDog(name): devuelven un objeto nuevo cuyo prototipo es animal (o dog) y cuya única propiedad propia es name. Los métodos no se copian: se heredan, y todos los perros comparten las mismas funciones.",
  starter: {
    "/animales.js": `export const animal = {
  describe() {
    return this.name + " hace " + this.sound();
  },
  sound() {
    return "...";
  },
};

export const dog = {
  sound() {
    return "guau";
  },
};

export function createAnimal(name) {
  return { ...animal, name };
}

export function createDog(name) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/animales.test.js": `import { animal, dog, createAnimal, createDog } from "./animales";

describe("cadena de prototipos", () => {
  test("dog hereda de animal", () => {
    expect(Object.getPrototypeOf(dog)).toBe(animal);
    expect(dog.describe).toBe(animal.describe);
  });

  test("createAnimal y createDog enlazan con el prototipo correcto", () => {
    expect(Object.getPrototypeOf(createAnimal("Nemo"))).toBe(animal);
    expect(Object.getPrototypeOf(createDog("Rex"))).toBe(dog);
  });
});

describe("propiedades propias vs heredadas", () => {
  test("la única propiedad propia es name", () => {
    const rex = createDog("Rex");
    const nemo = createAnimal("Nemo");
    expect(Object.keys(rex)).toEqual(["name"]);
    expect(Object.keys(nemo)).toEqual(["name"]);
    expect(Object.hasOwn(rex, "describe")).toBe(false);
    expect(Object.hasOwn(rex, "sound")).toBe(false);
  });

  test("los métodos se comparten entre instancias", () => {
    expect(createDog("a").describe).toBe(createDog("b").describe);
    expect(createDog("a").sound).toBe(createDog("b").sound);
  });
});

describe("búsqueda y shadowing", () => {
  test("describe usa el sound más cercano en la cadena", () => {
    expect(createAnimal("Nemo").describe()).toBe("Nemo hace ...");
    expect(createDog("Rex").describe()).toBe("Rex hace guau");
  });

  test("cambiar el prototipo afecta a todas las instancias", () => {
    const rex = createDog("Rex");
    const original = dog.sound;
    dog.sound = () => "woof";
    try {
      expect(rex.describe()).toBe("Rex hace woof");
    } finally {
      dog.sound = original;
    }
  });
});
`,
  },
  solution: {
    "/animales.js": `export const animal = {
  describe() {
    return this.name + " hace " + this.sound();
  },
  sound() {
    return "...";
  },
};

export const dog = Object.create(animal);
dog.sound = function () {
  return "guau";
};

export function createAnimal(name) {
  const obj = Object.create(animal);
  obj.name = name;
  return obj;
}

export function createDog(name) {
  const obj = Object.create(dog);
  obj.name = name;
  return obj;
}
`,
  },
  hints: [
    "Object.create(proto) devuelve un objeto vacío cuyo [[Prototype]] es proto. Úsalo para dog y para cada instancia.",
    "El spread ({ ...animal }) copia los métodos como propiedades propias: eso es justo lo que no quieres. Crea el objeto con Object.create y asígnale solo name.",
    "Para dog: crea el objeto con Object.create(animal) y después asígnale su propio sound, que tapará al de animal.",
  ],
};


export const recorrerCadena: ExerciseDef = {
  id: "prototipos-recorrer-cadena",
  title: "Recorrer la cadena de prototipos",
  concepts: ["js.prototipos"],
  instructions:
    "Implementa tres utilidades que recorren la cadena de prototipos sin usar instanceof: getChain(obj) devuelve el array de prototipos de obj, desde su jefe directo hasta el último (sin incluir null); ownerOf(obj, key) devuelve el primer objeto de la cadena (empezando por obj) que tiene key como propiedad propia, o null si nadie la tiene; inheritsFrom(obj, proto) dice si proto está en la cadena de obj (sin contar a obj mismo).",
  starter: {
    "/cadena.js": `export function getChain(obj) {
  // Tu código aquí
}

export function ownerOf(obj, key) {
  // Tu código aquí
}

export function inheritsFrom(obj, proto) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/cadena.test.js": `import { getChain, ownerOf, inheritsFrom } from "./cadena";

const animal = { sound() { return "..."; } };
const dog = Object.create(animal);
dog.tricks = 2;
const rex = Object.create(dog);
rex.name = "Rex";

describe("getChain", () => {
  test("lista los prototipos en orden, de abajo a arriba", () => {
    expect(getChain(rex)).toEqual([dog, animal, Object.prototype]);
  });

  test("un objeto literal solo tiene Object.prototype", () => {
    expect(getChain({})).toEqual([Object.prototype]);
  });

  test("un objeto sin jefe tiene cadena vacía", () => {
    expect(getChain(Object.create(null))).toEqual([]);
  });
});

describe("ownerOf", () => {
  test("encuentra la propiedad propia", () => {
    expect(ownerOf(rex, "name")).toBe(rex);
  });

  test("encuentra la propiedad heredada y devuelve quién la tiene", () => {
    expect(ownerOf(rex, "tricks")).toBe(dog);
    expect(ownerOf(rex, "sound")).toBe(animal);
    expect(ownerOf(rex, "toString")).toBe(Object.prototype);
  });

  test("devuelve null si nadie la tiene", () => {
    expect(ownerOf(rex, "inexistente")).toBeNull();
  });

  test("el shadowing: gana el más cercano", () => {
    const loud = Object.create(animal);
    loud.sound = () => "GUAU";
    expect(ownerOf(loud, "sound")).toBe(loud);
  });

  test("funciona con objetos sin jefe", () => {
    const bare = Object.create(null);
    bare.a = 1;
    expect(ownerOf(bare, "a")).toBe(bare);
    expect(ownerOf(bare, "toString")).toBeNull();
  });
});

describe("inheritsFrom", () => {
  test("detecta antepasados directos e indirectos", () => {
    expect(inheritsFrom(rex, dog)).toBe(true);
    expect(inheritsFrom(rex, animal)).toBe(true);
    expect(inheritsFrom(rex, Object.prototype)).toBe(true);
  });

  test("un objeto no hereda de sí mismo", () => {
    expect(inheritsFrom(rex, rex)).toBe(false);
  });

  test("no hereda hacia abajo", () => {
    expect(inheritsFrom(animal, rex)).toBe(false);
  });
});
`,
  },
  solution: {
    "/cadena.js": `export function getChain(obj) {
  const chain = [];
  let current = Object.getPrototypeOf(obj);
  while (current !== null) {
    chain.push(current);
    current = Object.getPrototypeOf(current);
  }
  return chain;
}

export function ownerOf(obj, key) {
  let current = obj;
  while (current !== null) {
    if (Object.hasOwn(current, key)) return current;
    current = Object.getPrototypeOf(current);
  }
  return null;
}

export function inheritsFrom(obj, proto) {
  return getChain(obj).includes(proto);
}
`,
  },
  hints: [
    "Object.getPrototypeOf(obj) devuelve el jefe de obj, y null cuando no hay más. Un bucle while que sube hasta null recorre toda la cadena.",
    "Para ownerOf usa Object.hasOwn(actual, key), no in: in también mira la cadena, y lo que buscas es quién la tiene propia.",
    "inheritsFrom se resuelve en una línea si ya tienes getChain.",
  ],
};

export const myNew: ExerciseDef = {
  id: "prototipos-my-new",
  title: "Tu propio new",
  concepts: ["js.prototipos", "js.this"],
  instructions:
    "Implementa myNew(Constructor, ...args) siguiendo los pasos de new: crea un objeto cuyo prototipo sea Constructor.prototype, ejecuta Constructor con this apuntando a ese objeto y los args, y devuelve el objeto. Si el constructor devuelve explícitamente un objeto (o una función), devuelve ese en su lugar; un primitivo se ignora.",
  starter: {
    "/mynew.js": `export function myNew(Constructor, ...args) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/mynew.test.js": `import { myNew } from "./mynew";

function Persona(nombre, edad) {
  this.nombre = nombre;
  this.edad = edad;
}
Persona.prototype.saludar = function () {
  return "Hola, soy " + this.nombre;
};

describe("myNew", () => {
  test("construye el objeto con las propiedades", () => {
    const ana = myNew(Persona, "Ana", 30);
    expect(ana.nombre).toBe("Ana");
    expect(ana.edad).toBe(30);
  });

  test("enlaza el prototipo del constructor", () => {
    const ana = myNew(Persona, "Ana", 30);
    expect(Object.getPrototypeOf(ana)).toBe(Persona.prototype);
    expect(ana instanceof Persona).toBe(true);
    expect(ana.saludar()).toBe("Hola, soy Ana");
  });

  test("los métodos se comparten, no se copian", () => {
    const a = myNew(Persona, "A", 1);
    const b = myNew(Persona, "B", 2);
    expect(Object.hasOwn(a, "saludar")).toBe(false);
    expect(a.saludar).toBe(b.saludar);
  });

  test("si el constructor devuelve un objeto, gana ese", () => {
    function Fabrica() {
      this.x = 1;
      return { otro: true };
    }
    expect(myNew(Fabrica)).toEqual({ otro: true });
  });

  test("si devuelve un primitivo, se ignora", () => {
    function Primitivo() {
      this.x = 1;
      return 5;
    }
    const obj = myNew(Primitivo);
    expect(obj.x).toBe(1);
    expect(obj instanceof Primitivo).toBe(true);
  });

  test("funciona sin argumentos", () => {
    function Vacio() {
      this.listo = true;
    }
    expect(myNew(Vacio).listo).toBe(true);
  });
});
`,
  },
  solution: {
    "/mynew.js": `export function myNew(Constructor, ...args) {
  const instance = Object.create(Constructor.prototype);
  const result = Constructor.apply(instance, args);
  const isObject = result !== null && (typeof result === "object" || typeof result === "function");
  return isObject ? result : instance;
}
`,
  },
  hints: [
    "Object.create(Constructor.prototype) crea el objeto vacío ya enlazado a su jefe.",
    "Llama al constructor con apply (o call) para fijar this a ese objeto.",
    "Recuerda que typeof null es \"object\": comprueba null aparte.",
  ],
};

export const pilaPrivada: ExerciseDef = {
  id: "clases-pila-privada",
  title: "Una pila con estado privado",
  concepts: ["js.clases"],
  instructions:
    "Implementa la clase Stack con un campo privado #items. Métodos: push(x) (devuelve this para encadenar), pop() (saca y devuelve el último, o undefined si está vacía), peek() (mira el último sin sacarlo) y un getter size. Añade el método estático Stack.from(iterable) que crea una pila con los elementos en orden y haz la pila iterable de arriba hacia abajo (el último elemento primero) con [Symbol.iterator]. Desde fuera no debe verse ninguna propiedad.",
  starter: {
    "/stack.js": `export class Stack {
  // Tu código aquí
}
`,
  },
  tests: {
    "/stack.test.js": `import { Stack } from "./stack";

describe("Stack", () => {
  test("push y pop siguen el orden LIFO", () => {
    const s = new Stack();
    s.push(1).push(2).push(3);
    expect(s.pop()).toBe(3);
    expect(s.pop()).toBe(2);
    expect(s.size).toBe(1);
  });

  test("peek no saca el elemento", () => {
    const s = new Stack();
    s.push("a");
    expect(s.peek()).toBe("a");
    expect(s.size).toBe(1);
  });

  test("pop y peek en una pila vacía devuelven undefined", () => {
    const s = new Stack();
    expect(s.pop()).toBeUndefined();
    expect(s.peek()).toBeUndefined();
    expect(s.size).toBe(0);
  });

  test("push devuelve la propia pila", () => {
    const s = new Stack();
    expect(s.push(1)).toBe(s);
  });

  test("Stack.from respeta el orden", () => {
    const s = Stack.from([1, 2, 3]);
    expect(s.peek()).toBe(3);
    expect(s.size).toBe(3);
    expect(Stack.from(new Set(["x", "y"])).pop()).toBe("y");
  });

  test("es iterable de arriba hacia abajo", () => {
    const s = Stack.from([1, 2, 3]);
    expect([...s]).toEqual([3, 2, 1]);
    expect(s.size).toBe(3);
  });

  test("no expone el estado", () => {
    const s = new Stack();
    s.push(1);
    expect(Object.keys(s)).toEqual([]);
    expect(JSON.stringify(s)).toBe("{}");
  });

  test("cada pila tiene su estado", () => {
    const a = new Stack();
    const b = new Stack();
    a.push(1);
    expect(b.size).toBe(0);
  });

  test("size es un getter (no se puede asignar)", () => {
    const s = new Stack();
    expect(() => {
      s.size = 10;
    }).toThrow();
  });
});
`,
  },
  solution: {
    "/stack.js": `export class Stack {
  #items = [];

  push(x) {
    this.#items.push(x);
    return this;
  }

  pop() {
    return this.#items.pop();
  }

  peek() {
    return this.#items[this.#items.length - 1];
  }

  get size() {
    return this.#items.length;
  }

  static from(iterable) {
    const stack = new this();
    for (const item of iterable) stack.push(item);
    return stack;
  }

  *[Symbol.iterator]() {
    for (let i = this.#items.length - 1; i >= 0; i--) yield this.#items[i];
  }
}
`,
  },
  hints: [
    "Un campo privado se declara en el cuerpo de la clase: #items = []. Solo el código de la clase puede leerlo.",
    "get size() { … } define un getter; sin setter, asignar size lanza TypeError en un módulo (modo estricto).",
    "Un método generador con nombre computado: *[Symbol.iterator]() { yield … }. Recorre el array de atrás hacia delante.",
  ],
};

export const formas: ExerciseDef = {
  id: "clases-herencia-formas",
  title: "Herencia con super",
  concepts: ["js.clases"],
  instructions:
    "Construye la jerarquía: Shape es abstracta (new Shape() lanza Error; usa new.target) y define describe() que devuelve \"<nombre>: área <área con 2 decimales>\" usando this.area() y this.name. Circle(radio) y Rect(ancho, alto) heredan de Shape y definen area(); Square(lado) hereda de Rect (usa super) y su name es \"Square\". Cada clase fija su name: Circle, Rect y Square. Shape debe lanzar también si una subclase no implementa area().",
  starter: {
    "/shapes.js": `export class Shape {
  describe() {
    return "";
  }
}

export class Circle extends Shape {}
export class Rect extends Shape {}
export class Square extends Rect {}
`,
  },
  tests: {
    "/shapes.test.js": `import { Shape, Circle, Rect, Square } from "./shapes";

describe("Shape", () => {
  test("no se puede instanciar directamente", () => {
    expect(() => new Shape()).toThrow();
  });

  test("una subclase sin area() lanza al describirse", () => {
    class Rara extends Shape {}
    expect(() => new Rara().describe()).toThrow();
  });
});

describe("Circle", () => {
  test("calcula su área", () => {
    expect(new Circle(1).area()).toBeCloseTo(Math.PI, 5);
  });

  test("describe usa el nombre y el área con 2 decimales", () => {
    expect(new Circle(2).describe()).toBe("Circle: área 12.57");
  });
});

describe("Rect", () => {
  test("calcula su área", () => {
    expect(new Rect(3, 4).area()).toBe(12);
  });

  test("describe", () => {
    expect(new Rect(3, 4).describe()).toBe("Rect: área 12.00");
  });
});

describe("Square", () => {
  test("es un Rect y una Shape", () => {
    const s = new Square(5);
    expect(s instanceof Square).toBe(true);
    expect(s instanceof Rect).toBe(true);
    expect(s instanceof Shape).toBe(true);
  });

  test("hereda area de Rect con ancho = alto", () => {
    expect(new Square(5).area()).toBe(25);
  });

  test("tiene su propio nombre", () => {
    expect(new Square(2).describe()).toBe("Square: área 4.00");
  });

  test("el prototipo de Square.prototype es Rect.prototype", () => {
    expect(Object.getPrototypeOf(Square.prototype)).toBe(Rect.prototype);
  });
});
`,
  },
  solution: {
    "/shapes.js": `export class Shape {
  constructor() {
    if (new.target === Shape) throw new Error("Shape es abstracta");
  }

  get name() {
    return this.constructor.name;
  }

  area() {
    throw new Error("area() no implementada");
  }

  describe() {
    return this.name + ": área " + this.area().toFixed(2);
  }
}

export class Circle extends Shape {
  constructor(radius) {
    super();
    this.radius = radius;
  }

  area() {
    return Math.PI * this.radius ** 2;
  }
}

export class Rect extends Shape {
  constructor(width, height) {
    super();
    this.width = width;
    this.height = height;
  }

  area() {
    return this.width * this.height;
  }
}

export class Square extends Rect {
  constructor(side) {
    super(side, side);
  }
}
`,
  },
  hints: [
    "new.target es la clase con la que se llamó a new; dentro de Shape, si es Shape misma, nadie la ha extendido.",
    "El nombre puede salir de this.constructor.name: this.constructor es la clase real de la instancia.",
    "Square no necesita area(): llama a super(side, side) y hereda la de Rect.",
  ],
};

export const mixin: ExerciseDef = {
  id: "clases-mixin",
  title: "Mixins con clases",
  concepts: ["js.clases", "js.prototipos"],
  instructions:
    "Un mixin es una función que recibe una clase y devuelve otra que la extiende. Implementa Serializable(Base), que añade toJSONString() (JSON.stringify de las propiedades propias) y la estática fromJSON(texto), que construye una instancia con Object.assign; y Timestamped(Base), cuyo constructor registra createdAt = new Date() y añade touch(), que actualiza updatedAt. Deben poder combinarse: Timestamped(Serializable(Modelo)).",
  starter: {
    "/mixins.js": `export const Serializable = (Base) => class extends Base {
  // Tu código aquí
};

export const Timestamped = (Base) => class extends Base {
  // Tu código aquí
};
`,
  },
  tests: {
    "/mixins.test.js": `import { Serializable, Timestamped } from "./mixins";

class Modelo {
  constructor(datos = {}) {
    Object.assign(this, datos);
  }
}

describe("Serializable", () => {
  test("toJSONString serializa las propiedades propias", () => {
    const Usuario = Serializable(Modelo);
    const u = new Usuario({ nombre: "Ana", edad: 30 });
    expect(u.toJSONString()).toBe('{"nombre":"Ana","edad":30}');
  });

  test("fromJSON reconstruye una instancia de la clase", () => {
    const Usuario = Serializable(Modelo);
    const u = Usuario.fromJSON('{"nombre":"Luis"}');
    expect(u instanceof Usuario).toBe(true);
    expect(u.nombre).toBe("Luis");
  });

  test("conserva la herencia de la clase base", () => {
    const Usuario = Serializable(Modelo);
    expect(new Usuario() instanceof Modelo).toBe(true);
  });

  test("no modifica la clase original", () => {
    Serializable(Modelo);
    expect(Modelo.prototype.toJSONString).toBeUndefined();
  });
});

describe("Timestamped", () => {
  test("registra createdAt al construir", () => {
    const Doc = Timestamped(Modelo);
    const antes = Date.now();
    const d = new Doc({ titulo: "x" });
    expect(d.createdAt instanceof Date).toBe(true);
    expect(d.createdAt.getTime()).toBeGreaterThan(antes - 1);
    expect(d.titulo).toBe("x");
  });

  test("touch actualiza updatedAt", () => {
    const Doc = Timestamped(Modelo);
    const d = new Doc();
    expect(d.updatedAt).toBeUndefined();
    d.touch();
    expect(d.updatedAt instanceof Date).toBe(true);
  });
});

describe("combinados", () => {
  test("se pueden apilar", () => {
    const Doc = Timestamped(Serializable(Modelo));
    const d = new Doc({ titulo: "y" });
    expect(d instanceof Modelo).toBe(true);
    expect(JSON.parse(d.toJSONString()).titulo).toBe("y");
    expect(typeof d.touch).toBe("function");
  });

  test("fromJSON también funciona al apilar", () => {
    const Doc = Timestamped(Serializable(Modelo));
    const d = Doc.fromJSON('{"titulo":"z"}');
    expect(d.titulo).toBe("z");
    expect(d.createdAt instanceof Date).toBe(true);
  });
});
`,
  },
  solution: {
    "/mixins.js": `export const Serializable = (Base) =>
  class extends Base {
    toJSONString() {
      return JSON.stringify(this);
    }

    static fromJSON(text) {
      return Object.assign(new this(), JSON.parse(text));
    }
  };

export const Timestamped = (Base) =>
  class extends Base {
    constructor(...args) {
      super(...args);
      this.createdAt = new Date();
    }

    touch() {
      this.updatedAt = new Date();
    }
  };
`,
  },
  hints: [
    "Una expresión de clase (class extends Base { … }) es un valor: puedes devolverla desde una función.",
    "Timestamped necesita un constructor que reenvíe ...args a super antes de tocar this.",
    "En el método estático, this es la clase por la que se llamó: new this() construye la clase correcta aunque se apile.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [recorrerCadena, sinClass, myNew, pilaPrivada, formas, mixin, erroresHttp];
