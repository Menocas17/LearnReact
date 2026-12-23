import type { ExerciseDef } from "@/content/types";

const resumenPedidos: ExerciseDef = {
  id: "scope-resumen-pedidos",
  title: "Arregla el resumen de pedidos",
  concepts: ["js.scope", "js.hoisting-tdz"],
  instructions:
    "resumirPedidos(pedidos, cupon) debe devolver { pedidos, total }: pedidos es un array { id, subtotal } con los pedidos que tienen al menos un item (subtotal = suma de precio * cantidad), y total es la suma de todos los subtotales. Si se pasa un cupón { porcentaje }, se descuenta ese porcentaje del total; sin cupón no hay descuento. El código tiene dos bugs causados por var. Arréglalos usando let/const, sin cambiar la firma de la función.",
  starter: {
    "/pedidos.js": `function sumar(items) {
  var suma = 0;
  for (var i = 0; i < items.length; i++) {
    suma += items[i].precio * items[i].cantidad;
  }
  return suma;
}

export function resumirPedidos(pedidos, cupon) {
  var total = 0;
  var resumen = [];

  for (var i = 0; i < pedidos.length; i++) {
    var pedido = pedidos[i];
    if (pedido.items.length > 0) {
      var total = sumar(pedido.items); // el total de este pedido
      resumen.push({ id: pedido.id, subtotal: total });
    }
  }

  for (var i = 0; i < resumen.length; i++) {
    total += resumen[i].subtotal;
  }

  if (cupon) {
    var descuento = cupon.porcentaje / 100;
  }

  return { pedidos: resumen, total: total * (1 - descuento) };
}
`,
  },
  tests: {
    "/pedidos.test.js": `import { resumirPedidos } from "./pedidos";

const pedidos = [
  { id: "a", items: [{ precio: 10, cantidad: 2 }] },
  { id: "b", items: [] },
  { id: "c", items: [{ precio: 5, cantidad: 1 }, { precio: 1, cantidad: 3 }] },
];

describe("resumirPedidos", () => {
  test("calcula el subtotal de cada pedido con items", () => {
    expect(resumirPedidos(pedidos).pedidos).toEqual([
      { id: "a", subtotal: 20 },
      { id: "c", subtotal: 8 },
    ]);
  });

  test("el total es la suma de los subtotales", () => {
    expect(resumirPedidos(pedidos).total).toBe(28);
  });

  test("aplica el cupón", () => {
    expect(resumirPedidos(pedidos, { porcentaje: 25 }).total).toBe(21);
  });

  test("sin pedidos el total es 0", () => {
    expect(resumirPedidos([])).toEqual({ pedidos: [], total: 0 });
  });
});
`,
  },
  solution: {
    "/pedidos.js": `function sumar(items) {
  let suma = 0;
  for (let i = 0; i < items.length; i++) {
    suma += items[i].precio * items[i].cantidad;
  }
  return suma;
}

export function resumirPedidos(pedidos, cupon) {
  let total = 0;
  const resumen = [];

  for (let i = 0; i < pedidos.length; i++) {
    const pedido = pedidos[i];
    if (pedido.items.length > 0) {
      const subtotal = sumar(pedido.items);
      resumen.push({ id: pedido.id, subtotal });
    }
  }

  for (let i = 0; i < resumen.length; i++) {
    total += resumen[i].subtotal;
  }

  let descuento = 0;
  if (cupon) {
    descuento = cupon.porcentaje / 100;
  }

  return { pedidos: resumen, total: total * (1 - descuento) };
}
`,
  },
  hints: [
    "var tiene scope de función: el var total de dentro del if no es una variable nueva, es el mismo total de arriba. ¿Qué valor tiene total cuando empieza el segundo bucle?",
    "Dale al total de cada pedido su propia variable de bloque (const subtotal dentro del if). Si la llamas también total con let, funciona por shadowing, pero un nombre distinto se lee mejor.",
    "Sin cupón, descuento existe (var se eleva) pero vale undefined, y 1 - undefined es NaN. Declara descuento con let y un valor inicial de 0 antes del if.",
  ],
};

const ordenDeInicializacion: ExerciseDef = {
  id: "scope-orden-de-inicializacion",
  title: "Un módulo que falla al importarse",
  concepts: ["js.hoisting-tdz"],
  instructions:
    "Este módulo de temas lanza \"ReferenceError: Cannot access ... before initialization\" en cuanto alguien lo importa, así que ningún test llega a ejecutarse. Arréglalo para que temaInicial sea el tema \"claro\" y crearTema(nombre) devuelva { nombre, fondo, texto } o lance Error(\"Tema desconocido: \" + nombre). Mantén los mismos exports.",
  starter: {
    "/tema.js": `export const temaInicial = crearTema("claro");

const paletas = {
  claro: { fondo: "#fff", texto: "#111" },
  oscuro: { fondo: "#111", texto: "#eee" },
};

export const crearTema = (nombre) => {
  const paleta = paletas[nombre];
  if (!paleta) throw new Error("Tema desconocido: " + nombre);
  return { nombre, ...paleta };
};
`,
  },
  tests: {
    "/tema.test.js": `import { temaInicial, crearTema } from "./tema";

describe("tema", () => {
  test("temaInicial es el tema claro", () => {
    expect(temaInicial).toEqual({ nombre: "claro", fondo: "#fff", texto: "#111" });
  });

  test("crearTema devuelve el tema pedido", () => {
    expect(crearTema("oscuro")).toEqual({ nombre: "oscuro", fondo: "#111", texto: "#eee" });
  });

  test("crearTema lanza con un tema desconocido", () => {
    expect(() => crearTema("sepia")).toThrow("Tema desconocido: sepia");
  });
});
`,
  },
  solution: {
    "/tema.js": `const paletas = {
  claro: { fondo: "#fff", texto: "#111" },
  oscuro: { fondo: "#111", texto: "#eee" },
};

export function crearTema(nombre) {
  const paleta = paletas[nombre];
  if (!paleta) throw new Error("Tema desconocido: " + nombre);
  return { nombre, ...paleta };
}

export const temaInicial = crearTema("claro");
`,
  },
  hints: [
    "Lee el error: ¿qué variable se usa en la primera línea y en qué línea se inicializa? Las const existen desde el inicio del módulo, pero hasta su línea están en la TDZ.",
    "Convertir crearTema en function declaration no basta: la función ya existiría en la línea 1, pero al ejecutarse leería paletas, que sigue en la TDZ.",
    "Ordena el módulo para que cada valor de nivel superior se calcule cuando todo lo que necesita ya está inicializado: primero paletas y crearTema, al final temaInicial.",
  ],
};


const desgloseIva: ExerciseDef = {
  id: "scope-desglose-iva",
  title: "Un const que se lee a sí mismo",
  concepts: ["js.scope", "js.hoisting-tdz"],
  instructions:
    "desglose(precio) debe devolver { neto, iva, total } aplicando el IVA del módulo (21 %). Ahora lanza un ReferenceError siempre, porque la const de dentro de la función tapa a la del módulo en todo su scope. Arréglalo sin cambiar el valor de IVA ni la firma, dando a la variable local un nombre que no tape a la otra.",
  starter: {
    "/iva.js": `const IVA = 21;

export function desglose(precio) {
  const IVA = IVA / 100;
  const iva = precio * IVA;
  return { neto: precio, iva, total: precio + iva };
}
`,
  },
  tests: {
    "/iva.test.js": `import { desglose } from "./iva";

describe("desglose", () => {
  test("aplica el 21 %", () => {
    const r = desglose(200);
    expect(r.neto).toBe(200);
    expect(r.iva).toBeCloseTo(42);
    expect(r.total).toBeCloseTo(242);
  });

  test("con precio 0 todo es 0", () => {
    expect(desglose(0)).toEqual({ neto: 0, iva: 0, total: 0 });
  });
});
`,
  },
  solution: {
    "/iva.js": `const IVA = 21;

export function desglose(precio) {
  const tasa = IVA / 100;
  const iva = precio * tasa;
  return { neto: precio, iva, total: precio + iva };
}
`,
  },
  hints: [
    "const IVA = IVA / 100 declara un casillero IVA local en toda la función; el IVA de la derecha es ese mismo, todavía en su TDZ.",
    "El casillero de dentro tapa al de fuera desde la primera línea del scope. Dale otro nombre (por ejemplo tasa) y deja que IVA se refiera al del módulo.",
  ],
};

const configPerezosa: ExerciseDef = {
  id: "scope-config-perezosa",
  title: "Configuración que se calcula al primer uso",
  concepts: ["js.hoisting-tdz", "js.scope", "js.closures"],
  instructions:
    "Este módulo calcula config al importarse y lee defaults, que se declara más abajo, así que revienta al cargarlo. Hazlo perezoso: getConfig() construye la configuración la primera vez que se llama (llamando a construirConfig una sola vez) y las siguientes veces devuelve la misma. contarCargas() devuelve cuántas veces se ha construido (0 antes de la primera llamada). Mantén los exports.",
  starter: {
    "/config.js": `let cargas = 0;
const config = construirConfig();

export function getConfig() {
  return config;
}

export function contarCargas() {
  return cargas;
}

const defaults = { retries: 3, timeout: 1000 };

function construirConfig() {
  cargas++;
  return { ...defaults, modo: "dev" };
}
`,
  },
  tests: {
    "/config.test.js": `import { getConfig, contarCargas } from "./config";

describe("config perezosa", () => {
  test("al importar no se construye nada", () => {
    expect(contarCargas()).toBe(0);
  });

  test("la primera llamada construye la configuración", () => {
    expect(getConfig()).toEqual({ retries: 3, timeout: 1000, modo: "dev" });
    expect(contarCargas()).toBe(1);
  });

  test("las siguientes llamadas devuelven la misma sin reconstruir", () => {
    expect(getConfig()).toBe(getConfig());
    expect(contarCargas()).toBe(1);
  });
});
`,
  },
  solution: {
    "/config.js": `const defaults = { retries: 3, timeout: 1000 };
let cargas = 0;
let config = null;

function construirConfig() {
  cargas++;
  return { ...defaults, modo: "dev" };
}

export function getConfig() {
  if (config === null) config = construirConfig();
  return config;
}

export function contarCargas() {
  return cargas;
}
`,
  },
  hints: [
    "El error nace en el nivel superior: config se calcula al cargar el módulo, antes de que defaults salga de la TDZ.",
    "Mueve la llamada a construirConfig dentro de getConfig, que se ejecuta mucho después de que el módulo terminó de evaluarse.",
    "Guarda el resultado en un let inicializado a null y construye solo si sigue siendo null.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [resumenPedidos, ordenDeInicializacion, desgloseIva, configPerezosa];
