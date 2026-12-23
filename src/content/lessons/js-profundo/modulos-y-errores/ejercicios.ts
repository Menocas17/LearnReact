import type { ExerciseDef } from "@/content/types";

export const registro: ExerciseDef = {
  id: "modulos-registro",
  title: "Un registro compartido entre módulos",
  concepts: ["js.modulos", "js.errores"],
  instructions:
    "Completa /registry.js. Debe exportar: `count` (un `export let` con el número de plugins registrados), `register(name)` (lo añade; si el nombre ya está registrado lanza un Error cuyo mensaje contiene \"ya está registrado\"), `getAll()` (devuelve una copia del array de nombres, en orden de registro) y `reset()` (vacía el registro y deja count en 0). Los archivos /analytics.js y /logger.js ya importan el registro y se registran al evaluarse: no los cambies. Los tests comprueban que ambos usan la misma instancia y que el `count` importado se actualiza solo.",
  starter: {
    "/registry.js": `export let count = 0;
const items = [];

export function register(name) {
  // Tu código aquí
}

export function getAll() {
  // Tu código aquí
}

export function reset() {
  // Tu código aquí
}
`,
    "/analytics.js": `import { register } from "./registry";

register("analytics");

export const plugin = "analytics";
`,
    "/logger.js": `import { register } from "./registry";

register("logger");

export const plugin = "logger";
`,
  },
  tests: {
    "/registry.test.js": `import { count, getAll, register, reset } from "./registry";
import "./analytics";
import "./logger";

describe("al cargar los módulos", () => {
  test("analytics y logger se registraron en la misma instancia", () => {
    expect(getAll()).toEqual(["analytics", "logger"]);
  });

  test("el count importado refleja el valor actual", () => {
    expect(count).toBe(2);
  });
});

describe("registry", () => {
  beforeEach(() => {
    reset();
  });

  test("reset vacía el registro y pone count a 0", () => {
    expect(getAll()).toEqual([]);
    expect(count).toBe(0);
  });

  test("register añade nombres en orden y actualiza count", () => {
    register("a");
    register("b");
    expect(getAll()).toEqual(["a", "b"]);
    expect(count).toBe(2);
  });

  test("un nombre repetido lanza un Error", () => {
    register("a");
    expect(() => register("a")).toThrow("ya está registrado");
    expect(count).toBe(1);
  });

  test("getAll devuelve una copia", () => {
    register("a");
    const list = getAll();
    list.push("intruso");
    expect(getAll()).toEqual(["a"]);
  });
});
`,
  },
  solution: {
    "/registry.js": `export let count = 0;
const items = [];

export function register(name) {
  if (items.includes(name)) {
    throw new Error('"' + name + '" ya está registrado');
  }
  items.push(name);
  count = items.length;
}

export function getAll() {
  return [...items];
}

export function reset() {
  items.length = 0;
  count = 0;
}
`,
    "/analytics.js": `import { register } from "./registry";

register("analytics");

export const plugin = "analytics";
`,
    "/logger.js": `import { register } from "./registry";

register("logger");

export const plugin = "logger";
`,
  },
  hints: [
    "No hace falta nada especial para que analytics.js y logger.js compartan el registro: registry.js se evalúa una sola vez y ambos reciben el mismo array items.",
    "Para que el count importado cambie, asigna a la variable count dentro de registry.js (count = items.length). Quien la importa la ve actualizada porque es un live binding.",
    "En reset no puedes hacer items = [] porque items es const: vacíalo con items.length = 0 (o declara items con let).",
  ],
};

export const validacion: ExerciseDef = {
  id: "errores-validacion",
  title: "ValidationError, parseUser y safe",
  concepts: ["js.errores"],
  instructions:
    "En /errors.js: (1) `class ValidationError extends Error` con constructor(message, { field, cause } = {}): su name debe ser \"ValidationError\", debe guardar `field` y pasar `cause` a Error. (2) `parseUser(json)`: parsea con JSON.parse; si falla con SyntaxError lanza `new ValidationError(\"JSON inválido\", { cause })` con el error original como cause; cualquier otro error se relanza tal cual. Después valida: si el resultado no es un objeto o `name` no es un string no vacío, lanza ValidationError con field \"name\"; si `age` no es un entero mayor o igual que 0, lanza ValidationError con field \"age\". Devuelve `{ name, age }`. (3) `safe(fn)`: ejecuta fn() y devuelve `{ ok: true, value }` o, si lanza, `{ ok: false, error }`.",
  starter: {
    "/errors.js": `export class ValidationError extends Error {
  constructor(message, { field, cause } = {}) {
    super(message);
  }
}

export function parseUser(json) {
  const data = JSON.parse(json);
  return { name: data.name, age: data.age };
}

export function safe(fn) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/errors.test.js": `import { ValidationError, parseUser, safe } from "./errors";

describe("ValidationError", () => {
  test("es un Error con name, field y cause", () => {
    const original = new Error("original");
    const e = new ValidationError("mal", { field: "age", cause: original });
    expect(e).toBeInstanceOf(Error);
    expect(e).toBeInstanceOf(ValidationError);
    expect(e.name).toBe("ValidationError");
    expect(e.message).toBe("mal");
    expect(e.field).toBe("age");
    expect(e.cause).toBe(original);
  });
});

describe("parseUser", () => {
  test("devuelve name y age de un JSON válido", () => {
    expect(parseUser('{"name":"Ana","age":30,"extra":true}')).toEqual({ name: "Ana", age: 30 });
  });

  test("envuelve el SyntaxError en un ValidationError con cause", () => {
    let caught;
    try {
      parseUser("{ roto");
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect(caught.message).toBe("JSON inválido");
    expect(caught.cause).toBeInstanceOf(SyntaxError);
  });

  test("relanza tal cual los errores que no son de sintaxis", () => {
    const raro = {
      toString() {
        throw new RangeError("fallo interno");
      },
    };
    expect(() => parseUser(raro)).toThrow(RangeError);
  });

  test("valida name", () => {
    for (const json of ['{"age":3}', '{"name":"","age":3}', "null", "42"]) {
      let caught;
      try {
        parseUser(json);
      } catch (e) {
        caught = e;
      }
      expect(caught).toBeInstanceOf(ValidationError);
      expect(caught.field).toBe("name");
    }
  });

  test("valida age", () => {
    for (const json of ['{"name":"Ana"}', '{"name":"Ana","age":-1}', '{"name":"Ana","age":2.5}', '{"name":"Ana","age":"30"}']) {
      let caught;
      try {
        parseUser(json);
      } catch (e) {
        caught = e;
      }
      expect(caught).toBeInstanceOf(ValidationError);
      expect(caught.field).toBe("age");
    }
  });
});

describe("safe", () => {
  test("devuelve ok: true con el valor", () => {
    expect(safe(() => 42)).toEqual({ ok: true, value: 42 });
  });

  test("devuelve ok: false con el error en vez de lanzar", () => {
    const result = safe(() => parseUser("{ roto"));
    expect(result.ok).toBe(false);
    expect(result.error).toBeInstanceOf(ValidationError);
  });
});
`,
  },
  solution: {
    "/errors.js": `export class ValidationError extends Error {
  constructor(message, { field, cause } = {}) {
    super(message, { cause });
    this.name = "ValidationError";
    this.field = field;
  }
}

export function parseUser(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch (e) {
    if (e instanceof SyntaxError) {
      throw new ValidationError("JSON inválido", { cause: e });
    }
    throw e;
  }

  if (typeof data !== "object" || data === null || typeof data.name !== "string" || data.name === "") {
    throw new ValidationError("name es obligatorio", { field: "name" });
  }
  if (!Number.isInteger(data.age) || data.age < 0) {
    throw new ValidationError("age debe ser un entero mayor o igual que 0", { field: "age" });
  }
  return { name: data.name, age: data.age };
}

export function safe(fn) {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return { ok: false, error };
  }
}
`,
  },
  hints: [
    "En el constructor llama a super(message, { cause }) y después asigna this.name y this.field.",
    "Pon dentro del try solo JSON.parse. En el catch comprueba e instanceof SyntaxError: si lo es, lanza el ValidationError con cause: e; si no, haz throw e.",
    "typeof null es \"object\": compruébalo aparte. Para la edad, Number.isInteger descarta strings, decimales y undefined.",
  ],
};

export const barrel: ExerciseDef = {
  id: "modulos-barrel-reexports",
  title: "Un archivo índice con re-exports",
  concepts: ["js.modulos"],
  instructions:
    "El proyecto tiene tres módulos: /Button.js (export named Button), /Modal.js (export default Modal) y /forms.js (varios exports named: Input, Select). Completa /index.js para que, desde él, se pueda importar todo: Button, Modal (como named export, aunque en su archivo sea default), Input y Select. Usa re-exports (export … from), sin importar y volver a exportar a mano, y exporta también una constante VERSION = \"1.0\" propia del índice.",
  starter: {
    "/Button.js": `export function Button() {
  return "button";
}
`,
    "/Modal.js": `export default function Modal() {
  return "modal";
}
`,
    "/forms.js": `export function Input() {
  return "input";
}

export function Select() {
  return "select";
}
`,
    "/index.js": `// Tu código aquí
`,
  },
  tests: {
    "/index.test.js": `import * as ui from "./index";
import { Button } from "./index";
import ModalDirecto from "./Modal";
import { Button as ButtonDirecto } from "./Button";

describe("índice de componentes", () => {
  test("re-exporta el named export", () => {
    expect(Button()).toBe("button");
    expect(ui.Button).toBe(ButtonDirecto);
  });

  test("re-exporta el default como named export Modal", () => {
    expect(typeof ui.Modal).toBe("function");
    expect(ui.Modal()).toBe("modal");
    expect(ui.Modal).toBe(ModalDirecto);
  });

  test("re-exporta todo lo de forms", () => {
    expect(ui.Input()).toBe("input");
    expect(ui.Select()).toBe("select");
  });

  test("tiene su propio VERSION", () => {
    expect(ui.VERSION).toBe("1.0");
  });

  test("expone exactamente los nombres esperados", () => {
    expect(Object.keys(ui).sort()).toEqual(["Button", "Input", "Modal", "Select", "VERSION"]);
  });
});
`,
  },
  solution: {
    "/Button.js": `export function Button() {
  return "button";
}
`,
    "/Modal.js": `export default function Modal() {
  return "modal";
}
`,
    "/forms.js": `export function Input() {
  return "input";
}

export function Select() {
  return "select";
}
`,
    "/index.js": `export { Button } from "./Button";
export { default as Modal } from "./Modal";
export * from "./forms";
export const VERSION = "1.0";
`,
  },
  hints: [
    "export { Button } from \"./Button\" re-exporta sin crear una variable local.",
    "El default de un módulo tiene el nombre \"default\": export { default as Modal } from \"./Modal\".",
    "export * from \"./forms\" re-exporta todos los named exports (pero no el default).",
  ],
};

export const loadOnce: ExerciseDef = {
  id: "modulos-load-once",
  title: "Cargar un módulo bajo demanda, una sola vez",
  concepts: ["js.modulos", "js.closures"],
  instructions:
    "Implementa loadOnce(importer), donde importer es una función async que carga algo (en la vida real, () => import(\"./pesado.js\")). loadOnce devuelve una función load() que llama a importer solo la primera vez y devuelve siempre la misma promesa, aunque se llame varias veces a la vez. Si la carga falla, la promesa rechazada no se queda guardada: la siguiente llamada a load() debe volver a intentarlo.",
  starter: {
    "/load.js": `export function loadOnce(importer) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/load.test.js": `import { loadOnce } from "./load";

describe("loadOnce", () => {
  test("llama a importer una sola vez", async () => {
    let calls = 0;
    const load = loadOnce(async () => {
      calls++;
      return { nombre: "pesado" };
    });
    const a = await load();
    const b = await load();
    expect(a).toBe(b);
    expect(calls).toBe(1);
  });

  test("llamadas simultáneas comparten la misma promesa", async () => {
    let calls = 0;
    const load = loadOnce(
      () =>
        new Promise((resolve) => {
          calls++;
          setTimeout(() => resolve("listo"), 20);
        }),
    );
    const [x, y] = await Promise.all([load(), load()]);
    expect(x).toBe("listo");
    expect(y).toBe("listo");
    expect(calls).toBe(1);
  });

  test("si falla, rechaza", async () => {
    const load = loadOnce(async () => {
      throw new Error("sin red");
    });
    let error;
    try {
      await load();
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("sin red");
  });

  test("tras un fallo, la siguiente llamada reintenta", async () => {
    let calls = 0;
    const load = loadOnce(async () => {
      calls++;
      if (calls === 1) throw new Error("falla la primera vez");
      return "ok";
    });
    await load().catch(() => {});
    expect(await load()).toBe("ok");
    expect(calls).toBe(2);
  });

  test("cada loadOnce tiene su propia caché", async () => {
    const a = loadOnce(async () => "a");
    const b = loadOnce(async () => "b");
    expect(await a()).toBe("a");
    expect(await b()).toBe("b");
  });
});
`,
  },
  solution: {
    "/load.js": `export function loadOnce(importer) {
  let promise = null;
  return function load() {
    if (!promise) {
      promise = Promise.resolve()
        .then(importer)
        .catch((error) => {
          promise = null;
          throw error;
        });
    }
    return promise;
  };
}
`,
  },
  hints: [
    "Guarda la promesa, no el resultado: así las llamadas simultáneas (antes de que termine) también la comparten.",
    "Cuando la promesa se rechaza, vuelve a poner la variable en null antes de relanzar el error.",
    "No uses async en load: devolvería una promesa nueva cada vez y no sería la misma referencia.",
  ],
};

export const retry: ExerciseDef = {
  id: "errores-retry",
  title: "Reintentar con cause",
  concepts: ["js.errores", "async.async-await"],
  instructions:
    "Implementa async retry(fn, { times = 3 } = {}): llama a fn() hasta times veces y devuelve el primer resultado que no lance. Si las times llamadas fallan, lanza un Error con el mensaje \"Falló tras N intentos\" (N = times), con cause igual al último error y una propiedad attempts con el número de intentos. Si times no es un entero >= 1, lanza un RangeError sin llamar a fn.",
  starter: {
    "/retry.js": `export async function retry(fn, { times = 3 } = {}) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/retry.test.js": `import { retry } from "./retry";

describe("retry", () => {
  test("devuelve el resultado si no falla", async () => {
    let calls = 0;
    const result = await retry(async () => {
      calls++;
      return "ok";
    });
    expect(result).toBe("ok");
    expect(calls).toBe(1);
  });

  test("reintenta hasta que funcione", async () => {
    let calls = 0;
    const result = await retry(async () => {
      calls++;
      if (calls < 3) throw new Error("falla " + calls);
      return "por fin";
    });
    expect(result).toBe("por fin");
    expect(calls).toBe(3);
  });

  test("acepta funciones síncronas que lanzan", async () => {
    let calls = 0;
    const result = await retry(() => {
      calls++;
      if (calls === 1) throw new Error("sync");
      return 42;
    });
    expect(result).toBe(42);
  });

  test("al agotar los intentos lanza con cause y attempts", async () => {
    let calls = 0;
    let error;
    try {
      await retry(
        async () => {
          calls++;
          throw new Error("error " + calls);
        },
        { times: 4 },
      );
    } catch (e) {
      error = e;
    }
    expect(calls).toBe(4);
    expect(error instanceof Error).toBe(true);
    expect(error.message).toBe("Falló tras 4 intentos");
    expect(error.cause.message).toBe("error 4");
    expect(error.attempts).toBe(4);
  });

  test("times: 1 no reintenta", async () => {
    let calls = 0;
    await retry(
      async () => {
        calls++;
        throw new Error("x");
      },
      { times: 1 },
    ).catch(() => {});
    expect(calls).toBe(1);
  });

  test("times inválido lanza RangeError sin llamar a fn", async () => {
    let calls = 0;
    const fn = async () => {
      calls++;
    };
    for (const times of [0, -1, 1.5, NaN]) {
      let error;
      try {
        await retry(fn, { times });
      } catch (e) {
        error = e;
      }
      expect(error instanceof RangeError).toBe(true);
    }
    expect(calls).toBe(0);
  });
});
`,
  },
  solution: {
    "/retry.js": `export async function retry(fn, { times = 3 } = {}) {
  if (!Number.isInteger(times) || times < 1) {
    throw new RangeError("times debe ser un entero >= 1");
  }
  let lastError;
  for (let attempt = 1; attempt <= times; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
    }
  }
  const error = new Error("Falló tras " + times + " intentos", { cause: lastError });
  error.attempts = times;
  throw error;
}
`,
  },
  hints: [
    "Un bucle for con try/catch dentro: si fn() funciona, return; si lanza, guarda el error y sigue.",
    "return await fn() es necesario aquí: sin await, el rechazo escaparía del try/catch.",
    "new Error(mensaje, { cause }) guarda el error original; attempts puedes asignarlo después como propiedad.",
  ],
};

export const withResource: ExerciseDef = {
  id: "errores-finally-recurso",
  title: "Liberar siempre con finally",
  concepts: ["js.errores"],
  instructions:
    "Implementa async withResource(open, use): abre un recurso con open(), se lo pasa a use(recurso) y devuelve su resultado. El recurso (que tiene un método close()) debe cerrarse siempre, tanto si use termina bien como si lanza. Si use lanza, ese error original debe propagarse (aunque close() también falle); si use funciona pero close() lanza, se propaga el error de close(). Si open() falla no hay nada que cerrar.",
  starter: {
    "/resource.js": `export async function withResource(open, use) {
  // Tu código aquí
}
`,
  },
  tests: {
    "/resource.test.js": `import { withResource } from "./resource";

function makeResource(log, { failClose = false } = {}) {
  return {
    name: "recurso",
    close() {
      log.push("close");
      if (failClose) throw new Error("close falló");
    },
  };
}

describe("withResource", () => {
  test("devuelve el resultado de use y cierra", async () => {
    const log = [];
    const result = await withResource(
      async () => makeResource(log),
      async (r) => {
        log.push("use " + r.name);
        return 42;
      },
    );
    expect(result).toBe(42);
    expect(log).toEqual(["use recurso", "close"]);
  });

  test("cierra aunque use lance, y propaga ese error", async () => {
    const log = [];
    let error;
    try {
      await withResource(
        async () => makeResource(log),
        async () => {
          throw new Error("use falló");
        },
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("use falló");
    expect(log).toEqual(["close"]);
  });

  test("si use y close fallan, gana el error de use", async () => {
    const log = [];
    let error;
    try {
      await withResource(
        async () => makeResource(log, { failClose: true }),
        async () => {
          throw new Error("use falló");
        },
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("use falló");
    expect(log).toEqual(["close"]);
  });

  test("si solo close falla, se propaga el error de close", async () => {
    const log = [];
    let error;
    try {
      await withResource(
        async () => makeResource(log, { failClose: true }),
        async () => "ok",
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("close falló");
  });

  test("si open falla, no se llama a use ni a close", async () => {
    const log = [];
    let error;
    try {
      await withResource(
        async () => {
          throw new Error("open falló");
        },
        async () => log.push("use"),
      );
    } catch (e) {
      error = e;
    }
    expect(error.message).toBe("open falló");
    expect(log).toEqual([]);
  });

  test("espera a que use termine antes de cerrar", async () => {
    const log = [];
    await withResource(
      async () => makeResource(log),
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        log.push("use terminó");
      },
    );
    expect(log).toEqual(["use terminó", "close"]);
  });
});
`,
  },
  solution: {
    "/resource.js": `export async function withResource(open, use) {
  const resource = await open();
  let failed = false;
  let failure;
  let result;
  try {
    result = await use(resource);
  } catch (error) {
    failed = true;
    failure = error;
  }
  try {
    await resource.close();
  } catch (closeError) {
    if (!failed) throw closeError;
  }
  if (failed) throw failure;
  return result;
}
`,
  },
  hints: [
    "open() va fuera del try: si falla, no hay recurso que cerrar.",
    "try { return await use(r) } finally { await r.close() } cierra siempre, pero si close lanza en el finally, tapa el error de use. Piensa cómo evitarlo.",
    "Una opción: capturar el error de use en una variable, cerrar en su propio try/catch, y relanzar el original después.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [registro, barrel, loadOnce, validacion, retry, withResource];
