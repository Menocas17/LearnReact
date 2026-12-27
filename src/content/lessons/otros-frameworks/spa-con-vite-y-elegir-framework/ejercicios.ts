import type { ExerciseDef } from "@/content/types";

const cargarEnv: ExerciseDef = {
  id: "fw-vite-cargar-env",
  title: "Qué variables llegan al navegador en una SPA con Vite",
  concepts: ["fw.vite-spa"],
  instructions:
    "Simplificación de la documentación de Vite (no ejecuta Vite). Implementa `cargarEnv(archivos, { modo, proceso })`: `archivos` es un objeto que asocia nombres de archivo con su texto (`\".env\"`, `\".env.local\"`, `\".env.production\"`…); se leen en este orden, y cada uno pisa al anterior: `.env`, `.env.local`, `.env.<modo>`, `.env.<modo>.local` (los archivos de otro modo no se leen y los que no existan se ignoran). Cada línea es `CLAVE=valor` (se ignoran las líneas vacías y las que empiezan por `#`; el valor es lo que sigue al primer `=`, sin espacios en los extremos). Al final, lo que ya existe en `proceso` (un objeto) tiene la máxima prioridad. Implementa también `entornoDelCliente(env, modo)`, que devuelve solo las variables que empiezan por `VITE_` más `MODE` con el modo actual (así se ve `import.meta.env` en el navegador).",
  starter: {
    "/env.js": `export function cargarEnv(archivos, { modo, proceso = {} }) {
  // Combina los archivos en el orden indicado y deja ganar a proceso
  return { ...proceso };
}

export function entornoDelCliente(env, modo) {
  return { ...env, MODE: modo };
}
`,
  },
  tests: {
    "/env.test.js": `import { cargarEnv, entornoDelCliente } from "./env";

const archivos = {
  ".env": "# base\\nVITE_A=env\\nVITE_B=env\\nVITE_C=env\\nVITE_D=env\\nDB_PASSWORD=secreto",
  ".env.local": "VITE_B=local\\nVITE_C=local\\nVITE_D=local",
  ".env.production": "VITE_C=production\\nVITE_D=production",
  ".env.production.local": "VITE_D=production-local",
  ".env.staging": "VITE_C=staging",
};

describe("cargarEnv", () => {
  test("cada archivo posterior pisa al anterior", () => {
    const env = cargarEnv(archivos, { modo: "production" });
    expect(env.VITE_A).toBe("env");
    expect(env.VITE_B).toBe("local");
    expect(env.VITE_C).toBe("production");
    expect(env.VITE_D).toBe("production-local");
  });

  test("lo que ya existe en el proceso gana siempre", () => {
    const env = cargarEnv(archivos, { modo: "production", proceso: { VITE_A: "proceso", VITE_D: "proceso" } });
    expect(env.VITE_A).toBe("proceso");
    expect(env.VITE_D).toBe("proceso");
    expect(env.VITE_C).toBe("production");
  });

  test("los archivos de otro modo no se leen", () => {
    const env = cargarEnv(archivos, { modo: "staging" });
    expect(env.VITE_C).toBe("staging");
    expect(env.VITE_D).toBe("local");
  });

  test("ignora comentarios, líneas vacías y respeta '=' dentro del valor", () => {
    const env = cargarEnv({ ".env": "# nada\\n\\nVITE_URL=https://a.example/?x=1\\n  VITE_B =  dos  " }, { modo: "development" });
    expect(env.VITE_URL).toBe("https://a.example/?x=1");
    expect(env.VITE_B).toBe("dos");
  });
});

describe("entornoDelCliente", () => {
  test("solo expone VITE_ y MODE", () => {
    const env = cargarEnv(archivos, { modo: "production", proceso: { HOME: "/root" } });
    const cliente = entornoDelCliente(env, "production");
    expect(Object.keys(cliente).sort()).toEqual(["MODE", "VITE_A", "VITE_B", "VITE_C", "VITE_D"]);
    expect(cliente.MODE).toBe("production");
    expect(cliente.DB_PASSWORD).toBeUndefined();
    expect(cliente.HOME).toBeUndefined();
  });
});
`,
  },
  solution: {
    "/env.js": `function leer(texto = "") {
  const resultado = {};
  for (const linea of texto.split("\\n")) {
    const limpia = linea.trim();
    if (limpia === "" || limpia.startsWith("#")) continue;
    const i = limpia.indexOf("=");
    if (i === -1) continue;
    resultado[limpia.slice(0, i).trim()] = limpia.slice(i + 1).trim();
  }
  return resultado;
}

export function cargarEnv(archivos, { modo, proceso = {} }) {
  const orden = [".env", ".env.local", ".env." + modo, ".env." + modo + ".local"];
  const env = {};
  for (const nombre of orden) Object.assign(env, leer(archivos[nombre]));
  return Object.assign(env, proceso);
}

export function entornoDelCliente(env, modo) {
  const cliente = {};
  for (const [nombre, valor] of Object.entries(env)) {
    if (nombre.startsWith("VITE_")) cliente[nombre] = valor;
  }
  return { ...cliente, MODE: modo };
}
`,
  },
  hints: [
    "`Object.assign(destino, origen)` copia las claves de `origen` encima de `destino`: aplícalo en orden, de menor a mayor prioridad.",
    "Para el valor usa `indexOf(\"=\")` y `slice`, no `split(\"=\")`: el valor puede contener más signos igual.",
  ],
};

const servir: ExerciseDef = {
  id: "fw-vite-servir-spa",
  title: "Recargar en /clientes/42: el fallback de una SPA",
  concepts: ["fw.vite-spa"],
  instructions:
    "Simplificación (los hosts reales se configuran de formas distintas). Implementa `servir(archivos, url, { fallback })` para un host de ficheros estáticos. `archivos` es la lista de rutas que hay en `dist`, por ejemplo `[\"/index.html\", \"/assets/app.js\"]`; `url` es la ruta pedida (sin parámetros de consulta). Devuelve `{ status, archivo }`: si la ruta pedida existe, `200` con ese archivo (`\"/\"` equivale a `\"/index.html\"`); si no existe y `fallback` es `true` y la URL parece una navegación (su último tramo no contiene un punto, es decir, no tiene extensión de archivo), `200` con `\"/index.html\"` para que el router del cliente resuelva la ruta; en cualquier otro caso `404` con `archivo: null`. Esa distinción evita que un script o una imagen que falten se respondan con HTML y oculten el fallo.",
  starter: {
    "/servir.js": `export function servir(archivos, url, { fallback = false } = {}) {
  // Solo sirve lo que existe tal cual
  return archivos.includes(url) ? { status: 200, archivo: url } : { status: 404, archivo: null };
}
`,
  },
  tests: {
    "/servir.test.js": `import { servir } from "./servir";

const dist = ["/index.html", "/assets/app.js", "/favicon.svg"];

describe("servir", () => {
  test("sirve los archivos que existen y la raíz", () => {
    expect(servir(dist, "/assets/app.js")).toEqual({ status: 200, archivo: "/assets/app.js" });
    expect(servir(dist, "/")).toEqual({ status: 200, archivo: "/index.html" });
  });

  test("sin fallback, una ruta del cliente da 404 al recargar", () => {
    expect(servir(dist, "/clientes/42")).toEqual({ status: 404, archivo: null });
  });

  test("con fallback, las navegaciones reciben index.html", () => {
    expect(servir(dist, "/clientes/42", { fallback: true })).toEqual({ status: 200, archivo: "/index.html" });
    expect(servir(dist, "/clientes/", { fallback: true })).toEqual({ status: 200, archivo: "/index.html" });
  });

  test("con fallback, un archivo con extensión que falta sigue siendo 404", () => {
    expect(servir(dist, "/assets/otro.js", { fallback: true })).toEqual({ status: 404, archivo: null });
    expect(servir(dist, "/logo.png", { fallback: true })).toEqual({ status: 404, archivo: null });
  });

  test("solo cuenta el último tramo para detectar la extensión", () => {
    expect(servir(dist, "/v1.2/clientes", { fallback: true })).toEqual({ status: 200, archivo: "/index.html" });
  });
});
`,
  },
  solution: {
    "/servir.js": `export function servir(archivos, url, { fallback = false } = {}) {
  const pedido = url === "/" ? "/index.html" : url;
  if (archivos.includes(pedido)) return { status: 200, archivo: pedido };
  const ultimo = url.split("/").filter(Boolean).pop() ?? "";
  const pareceArchivo = ultimo.includes(".");
  if (fallback && !pareceArchivo) return { status: 200, archivo: "/index.html" };
  return { status: 404, archivo: null };
}
`,
  },
  hints: [
    "Primero comprueba si el archivo existe; el fallback solo se aplica cuando no existe.",
    "`url.split(\"/\")` te da los tramos; el último decide si hay extensión. Con una barra final, filtra los tramos vacíos.",
  ],
};

const estrategia: ExerciseDef = {
  id: "fw-elegir-estrategia-renderizado",
  title: "Renderizado y despliegue: de las rutas al hosting",
  language: "ts",
  concepts: ["fw.elegir"],
  instructions:
    "Modela dos de los cuatro criterios de la lección (renderizado y despliegue). Es una simplificación con reglas del ejercicio, no una receta oficial. Implementa `estrategia(ruta)`: si la ruta no es `indexable` (por ejemplo el panel tras un login) devuelve `\"csr\"`; si es indexable y `personalizadaPorUsuario`, `\"ssr\"` (el HTML depende de la petición); si es indexable, no personalizada y `cambiaPoco`, `\"prerender\"` (se genera en el build); si es indexable, no personalizada y cambia a menudo, `\"ssr\"`. Implementa también `hospedaje(rutas)`: `\"estatico\"` si ninguna ruta necesita `\"ssr\"` y `\"servidor\"` en caso contrario. Y `rutasQueObligan(rutas)`, que devuelve las rutas (`ruta.ruta`) que necesitan `\"ssr\"`, en el orden recibido.",
  starter: {
    "/estrategia.ts": `export type Estrategia = "csr" | "prerender" | "ssr";

export type Ruta = {
  ruta: string;
  indexable: boolean;
  personalizadaPorUsuario: boolean;
  cambiaPoco: boolean;
};

export function estrategia(ruta: Ruta): Estrategia {
  return "csr";
}

export function hospedaje(rutas: Ruta[]): "estatico" | "servidor" {
  return "estatico";
}

export function rutasQueObligan(rutas: Ruta[]): string[] {
  return [];
}
`,
  },
  tests: {
    "/estrategia.test.ts": `import { estrategia, hospedaje, rutasQueObligan } from "./estrategia";

const panel = { ruta: "/panel", indexable: false, personalizadaPorUsuario: true, cambiaPoco: false };
const precios = { ruta: "/precios", indexable: true, personalizadaPorUsuario: false, cambiaPoco: true };
const inicioLogueado = { ruta: "/", indexable: true, personalizadaPorUsuario: true, cambiaPoco: false };
const noticias = { ruta: "/noticias", indexable: true, personalizadaPorUsuario: false, cambiaPoco: false };

describe("estrategia", () => {
  test("lo que no se indexa puede vivir en el cliente", () => {
    expect(estrategia(panel)).toBe("csr");
  });
  test("lo indexable y estable se prerrenderiza en el build", () => {
    expect(estrategia(precios)).toBe("prerender");
  });
  test("lo indexable y personalizado necesita servidor", () => {
    expect(estrategia(inicioLogueado)).toBe("ssr");
  });
  test("lo indexable que cambia a menudo también", () => {
    expect(estrategia(noticias)).toBe("ssr");
  });
});

describe("hospedaje", () => {
  test("sin rutas ssr basta un host estático", () => {
    expect(hospedaje([panel, precios])).toBe("estatico");
    expect(hospedaje([])).toBe("estatico");
  });
  test("una sola ruta ssr obliga a tener servidor", () => {
    expect(hospedaje([panel, precios, noticias])).toBe("servidor");
  });
});

describe("rutasQueObligan", () => {
  test("lista las rutas ssr en orden", () => {
    expect(rutasQueObligan([noticias, panel, inicioLogueado, precios])).toEqual(["/noticias", "/"]);
    expect(rutasQueObligan([panel, precios])).toEqual([]);
  });
});
`,
  },
  solution: {
    "/estrategia.ts": `export type Estrategia = "csr" | "prerender" | "ssr";

export type Ruta = {
  ruta: string;
  indexable: boolean;
  personalizadaPorUsuario: boolean;
  cambiaPoco: boolean;
};

export function estrategia(ruta: Ruta): Estrategia {
  if (!ruta.indexable) return "csr";
  if (ruta.personalizadaPorUsuario) return "ssr";
  return ruta.cambiaPoco ? "prerender" : "ssr";
}

export function hospedaje(rutas: Ruta[]): "estatico" | "servidor" {
  return rutas.some((r) => estrategia(r) === "ssr") ? "servidor" : "estatico";
}

export function rutasQueObligan(rutas: Ruta[]): string[] {
  return rutas.filter((r) => estrategia(r) === "ssr").map((r) => r.ruta);
}
`,
  },
  hints: [
    "Empieza por `estrategia` con un par de `if`; las otras dos funciones se apoyan en ella.",
    "`rutas.some(...)` para el hospedaje y `filter` + `map` para listar las rutas.",
  ],
};

const matriz: ExerciseDef = {
  id: "fw-elegir-matriz-criterios",
  title: "La matriz de decisión, con tipos que no dejan olvidar un criterio",
  language: "ts",
  concepts: ["fw.elegir"],
  instructions:
    "Para comparar frameworks sin sesgos hay que rellenar los mismos criterios para cada opción. Escribe en `/matriz.ts`: el tipo `Criterio` (unión de los literales `\"renderizado\"`, `\"datos\"`, `\"despliegue\"` y `\"equipo\"`), el tipo `Matriz` (un objeto con una nota de tipo `string` para **cada** criterio, sin permitir que falte ni sobre ninguno: usa `Record<Criterio, string>`) y la función `criteriosSinNotas(notas: Partial<Matriz>): Criterio[]`, que devuelve los criterios que faltan o cuya nota está vacía (solo espacios cuenta como vacía), en el orden `renderizado`, `datos`, `despliegue`, `equipo`. Los tests comprueban con el compilador que una matriz incompleta da error (TS2741), que un criterio inventado también (TS2353) y que el resultado no es un simple `string[]`. No uses `any`.",
  starter: {
    "/matriz.ts": `// Define los criterios y la matriz sin usar el tipo comodín
export type Criterio = string;

export type Matriz = Record<string, string>;

export function criteriosSinNotas(notas: Partial<Matriz>): Criterio[] {
  return [];
}
`,
  },
  tests: {
    "/matriz.test.ts": `import { criteriosSinNotas } from "./matriz";

const cabecera = 'import { criteriosSinNotas, type Criterio, type Matriz } from "./matriz";\\n';
const uso = (codigo: string) => ({ ...studentFiles(), "/uso.ts": cabecera + codigo });

describe("criteriosSinNotas (ejecución)", () => {
  test("devuelve los que faltan o están vacíos, en orden", () => {
    expect(criteriosSinNotas({ datos: "loaders", equipo: "   " })).toEqual(["renderizado", "despliegue", "equipo"]);
  });
  test("una matriz completa no deja huecos", () => {
    expect(criteriosSinNotas({ renderizado: "a", datos: "b", despliegue: "c", equipo: "d" })).toEqual([]);
  });
});

describe("Matriz (tipos)", () => {
  test("sin el tipo comodín", () => {
    expect(studentFiles()["/matriz.ts"]).not.toMatch(/\\bany\\b/);
  });

  test("una matriz completa compila y el resultado es de tipo Criterio", async () => {
    await expectNoTypeErrors(
      uso(
        [
          'const m: Matriz = { renderizado: "a", datos: "b", despliegue: "c", equipo: "d" };',
          "const faltan: Criterio[] = criteriosSinNotas(m);",
          "const primero: Criterio | undefined = faltan[0];",
          "void primero;",
        ].join("\\n"),
      ),
    );
  });

  test("faltar un criterio es un error (TS2741)", async () => {
    await expectTypeError(uso('const m: Matriz = { renderizado: "a", datos: "b", despliegue: "c" };\\nvoid m;'), 2741);
  });

  test("un criterio inventado es un error (TS2353)", async () => {
    await expectTypeError(
      uso('const m: Matriz = { renderizado: "a", datos: "b", despliegue: "c", equipo: "d", coste: "e" };\\nvoid m;'),
      2353,
    );
  });

  test("Criterio no admite cualquier cadena (TS2322)", async () => {
    await expectTypeError(uso('const c: Criterio = "coste";\\nvoid c;'), 2322);
  });

  test("criteriosSinNotas acepta una matriz parcial", async () => {
    await expectNoTypeErrors(uso('criteriosSinNotas({ datos: "x" });'));
  });
});
`,
  },
  solution: {
    "/matriz.ts": `export type Criterio = "renderizado" | "datos" | "despliegue" | "equipo";

export type Matriz = Record<Criterio, string>;

const CRITERIOS: Criterio[] = ["renderizado", "datos", "despliegue", "equipo"];

export function criteriosSinNotas(notas: Partial<Matriz>): Criterio[] {
  return CRITERIOS.filter((criterio) => (notas[criterio] ?? "").trim() === "");
}
`,
  },
  hints: [
    "`Record<Criterio, string>` obliga a tener todas las claves de la unión y ninguna más.",
    "Guarda los criterios en un arreglo tipado `Criterio[]` y filtra: así el resultado conserva el tipo y el orden.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cargarEnv, servir, estrategia, matriz];
