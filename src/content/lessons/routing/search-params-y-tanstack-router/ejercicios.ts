import type { ExerciseDef } from "@/content/types";

// ---------------------------------------------------------------------------------------------
// 1. Leer y escribir filtros en la URL
// ---------------------------------------------------------------------------------------------

const filtros_solucion = `export const POR_DEFECTO = { q: "", page: 1, estado: "todas", etiquetas: [] };

const ESTADOS = ["todas", "abiertas", "cerradas"];

/** Lee los filtros de una cadena de búsqueda (o de un URLSearchParams), con valores por defecto. */
export function leerFiltros(search) {
  const sp = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const bruto = sp.get("page");
  const page = bruto !== null && /^[1-9][0-9]*$/.test(bruto) ? Number(bruto) : 1;
  const estadoBruto = sp.get("estado");
  const estado = ESTADOS.includes(estadoBruto) ? estadoBruto : "todas";
  const etiquetas = [...new Set(sp.getAll("etiqueta").filter((e) => e !== ""))];
  return { q: sp.get("q") ?? "", page, estado, etiquetas };
}

/** Escribe los filtros omitiendo lo que vale lo mismo que el valor por defecto. */
export function escribirFiltros(filtros) {
  const sp = new URLSearchParams();
  if (filtros.q !== POR_DEFECTO.q) sp.set("q", filtros.q);
  if (filtros.page !== POR_DEFECTO.page) sp.set("page", String(filtros.page));
  if (filtros.estado !== POR_DEFECTO.estado) sp.set("estado", filtros.estado);
  for (const etiqueta of filtros.etiquetas) sp.append("etiqueta", etiqueta);
  const texto = sp.toString();
  return texto ? "?" + texto : "";
}
`;

const filtros_inicial = `// Los filtros de la lista de tareas viven en la URL: ?q=...&page=...&estado=...&etiqueta=a&etiqueta=b
export const POR_DEFECTO = { q: "", page: 1, estado: "todas", etiquetas: [] };

/** Lee los filtros de una cadena de búsqueda ("?q=hola&page=2") o de un URLSearchParams. */
export function leerFiltros(search) {
  return POR_DEFECTO;
}

/** Escribe los filtros como cadena de búsqueda, omitiendo lo que vale el valor por defecto. */
export function escribirFiltros(filtros) {
  return "";
}
`;

const filtros_test = `import { leerFiltros, escribirFiltros, POR_DEFECTO } from "./filtros.js";

describe("leerFiltros", () => {
  test("una cadena vacía da los valores por defecto", () => {
    expect(leerFiltros("")).toEqual({ q: "", page: 1, estado: "todas", etiquetas: [] });
    expect(leerFiltros("?")).toEqual({ q: "", page: 1, estado: "todas", etiquetas: [] });
  });

  test("lee cada filtro con su tipo: page es un número, etiqueta se repite", () => {
    const f = leerFiltros("?q=hola+mundo&page=4&estado=abiertas&etiqueta=urgente&etiqueta=facturas");
    expect(f).toEqual({ q: "hola mundo", page: 4, estado: "abiertas", etiquetas: ["urgente", "facturas"] });
    expect(typeof f.page).toBe("number");
  });

  test("acepta un URLSearchParams además de una cadena", () => {
    expect(leerFiltros(new URLSearchParams("page=3")).page).toBe(3);
  });

  test("una página que no es un entero positivo normal cae al valor por defecto (1)", () => {
    for (const malo of ["abc", "", "0", "-3", "2.5", "007", "1e2", " 4", "4abc"]) {
      expect(leerFiltros("?page=" + encodeURIComponent(malo)).page).toBe(1);
    }
    expect(leerFiltros("?page=12").page).toBe(12);
  });

  test("un estado desconocido cae a todas", () => {
    expect(leerFiltros("?estado=cancelada").estado).toBe("todas");
    expect(leerFiltros("?estado=cerradas").estado).toBe("cerradas");
  });

  test("las etiquetas vacías y repetidas se descartan", () => {
    expect(leerFiltros("?etiqueta=a&etiqueta=&etiqueta=b&etiqueta=a").etiquetas).toEqual(["a", "b"]);
  });

  test("no comparte el array por defecto entre llamadas", () => {
    const a = leerFiltros("");
    a.etiquetas.push("x");
    expect(leerFiltros("").etiquetas).toEqual([]);
    expect(POR_DEFECTO.etiquetas).toEqual([]);
  });
});

describe("escribirFiltros", () => {
  test("los valores por defecto no ensucian la URL", () => {
    expect(escribirFiltros(POR_DEFECTO)).toBe("");
    expect(escribirFiltros({ q: "", page: 1, estado: "todas", etiquetas: [] })).toBe("");
  });

  test("solo se escribe lo que cambia, con el espacio codificado como +", () => {
    expect(escribirFiltros({ q: "hola mundo", page: 1, estado: "todas", etiquetas: [] })).toBe("?q=hola+mundo");
    expect(escribirFiltros({ q: "", page: 4, estado: "abiertas", etiquetas: [] })).toBe("?page=4&estado=abiertas");
  });

  test("una lista se escribe repitiendo la clave", () => {
    expect(escribirFiltros({ q: "", page: 1, estado: "todas", etiquetas: ["a", "b c"] })).toBe("?etiqueta=a&etiqueta=b+c");
  });

  test("los caracteres especiales se codifican", () => {
    expect(escribirFiltros({ q: "a&b=c", page: 1, estado: "todas", etiquetas: [] })).toBe("?q=a%26b%3Dc");
  });
});

describe("ida y vuelta", () => {
  test("leer(escribir(f)) devuelve f", () => {
    const casos = [
      { q: "", page: 1, estado: "todas", etiquetas: [] },
      { q: "a&b", page: 7, estado: "cerradas", etiquetas: ["x", "y z"] },
      { q: "ñandú", page: 2, estado: "abiertas", etiquetas: [] },
    ];
    for (const f of casos) expect(leerFiltros(escribirFiltros(f))).toEqual(f);
  });
});
`;

const leer_y_escribir_filtros: ExerciseDef = {
  id: "routing-leer-y-escribir-filtros",
  title: "Leer y escribir filtros en la URL",
  language: "js",
  concepts: ["routing.search-params"],
  instructions: `Pasa los filtros del ticket #1203 de \`useState\` a la URL. Usa \`URLSearchParams\` (la API que hay debajo de \`useSearchParams\`); no importes ninguna librería.

En \`/filtros.js\`:

- \`leerFiltros(search)\`: recibe una cadena (\`"?q=hola&page=2"\`, con o sin \`?\`) o un \`URLSearchParams\` y devuelve \`{ q, page, estado, etiquetas }\`:
  - \`q\`: el texto (\`""\` si falta).
  - \`page\`: un **número**. Solo vale un entero positivo escrito con dígitos y sin ceros a la izquierda (\`"4"\`, \`"12"\`); cualquier otra cosa (\`abc\`, \`""\`, \`0\`, \`-3\`, \`2.5\`, \`007\`, \`1e2\`, \`" 4"\`) da \`1\`.
  - \`estado\`: \`"todas"\`, \`"abiertas"\` o \`"cerradas"\`; cualquier otro valor (o ausente) da \`"todas"\`.
  - \`etiquetas\`: los valores de la clave repetida \`etiqueta\`, sin vacíos ni duplicados y en el orden en que aparecen.
  - No compartas el array por defecto entre llamadas: cada llamada devuelve un array nuevo.
- \`escribirFiltros(filtros)\`: devuelve la cadena de búsqueda (\`"?..."\`, o \`""\` si no hay nada que escribir) **omitiendo** lo que vale lo mismo que el valor por defecto. Orden: \`q\`, \`page\`, \`estado\` y una pareja \`etiqueta=...\` por etiqueta. Usa \`URLSearchParams\` para codificar.`,
  starter: { "/filtros.js": filtros_inicial },
  tests: { "/filtros.test.js": filtros_test },
  solution: { "/filtros.js": filtros_solucion },
  hints: [
    "`sp.get(\"page\")` devuelve `string | null`. Una expresión regular como `/^[1-9][0-9]*$/` decide si es un entero positivo sin ceros a la izquierda.",
    "`sp.getAll(\"etiqueta\")` devuelve todas las apariciones; `new Set(...)` quita duplicados conservando el orden.",
    "Escribe con `sp.set` / `sp.append` y devuelve `\"?\" + sp.toString()` solo si el resultado no está vacío.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 2. Actualizar la cadena de búsqueda
// ---------------------------------------------------------------------------------------------

const actualizar_solucion = `/**
 * Aplica "cambios" a una cadena de búsqueda y devuelve la nueva cadena ("?..." o "").
 * - string/number/boolean: reemplaza la clave. null/undefined: la borra. Array: una pareja por valor.
 * - Si cambia cualquier filtro y los cambios no tocan "page", se borra "page" (vuelve a la primera).
 */
export function actualizarSearch(search, cambios) {
  const sp = new URLSearchParams(search);
  let cambioFiltro = false;
  for (const [clave, valor] of Object.entries(cambios)) {
    const previo = sp.getAll(clave);
    if (valor === null || valor === undefined) sp.delete(clave);
    else if (Array.isArray(valor)) {
      sp.delete(clave);
      for (const v of valor) sp.append(clave, String(v));
    } else sp.set(clave, String(valor));
    const nuevo = sp.getAll(clave);
    const igual = previo.length === nuevo.length && previo.every((v, i) => v === nuevo[i]);
    if (clave !== "page" && !igual) cambioFiltro = true;
  }
  if (cambioFiltro && !("page" in cambios)) sp.delete("page");
  const texto = sp.toString();
  return texto ? "?" + texto : "";
}

/**
 * Un setSearchParams mínimo. render() toma una "foto" de la URL (como cada render de un
 * componente); setSearchParams recibe un valor o una función que parte de ESA foto.
 */
export function crearSetSearchParams(urlInicial) {
  let url = urlInicial;
  let foto = urlInicial;
  return {
    get url() {
      return url;
    },
    render() {
      foto = url;
    },
    setSearchParams(siguiente) {
      let nuevo;
      if (typeof siguiente === "function") {
        const copia = new URLSearchParams(foto);
        nuevo = siguiente(copia);
      } else {
        nuevo = siguiente;
      }
      const texto = new URLSearchParams(nuevo).toString();
      url = texto ? "?" + texto : "";
    },
  };
}
`;

const actualizar_inicial = `/**
 * Aplica "cambios" a una cadena de búsqueda ("?q=hola&page=3") y devuelve la nueva cadena.
 * Ver el enunciado.
 */
export function actualizarSearch(search, cambios) {
  return search;
}

/**
 * Un setSearchParams mínimo: render() toma una "foto" de la URL y setSearchParams parte de ella.
 * Ver el enunciado.
 */
export function crearSetSearchParams(urlInicial) {
  return {
    url: urlInicial,
    render() {},
    setSearchParams() {},
  };
}
`;

const actualizar_test = `import { actualizarSearch, crearSetSearchParams } from "./actualizar.js";

describe("actualizarSearch", () => {
  test("reemplaza una clave y conserva el resto", () => {
    expect(actualizarSearch("?q=hola&estado=todas", { estado: "abiertas" })).toBe("?q=hola&estado=abiertas");
  });

  test("añade claves nuevas, convierte números y booleanos a texto", () => {
    expect(actualizarSearch("", { page: 2, activo: true })).toBe("?page=2&activo=true");
  });

  test("null y undefined borran la clave", () => {
    expect(actualizarSearch("?q=hola&estado=abiertas", { q: null })).toBe("?estado=abiertas");
    expect(actualizarSearch("?q=hola", { q: undefined })).toBe("");
  });

  test("un array sustituye TODAS las apariciones de la clave por una pareja por valor", () => {
    expect(actualizarSearch("?etiqueta=a&etiqueta=b", { etiqueta: ["c", "d"] })).toBe("?etiqueta=c&etiqueta=d");
    expect(actualizarSearch("?etiqueta=a&etiqueta=b", { etiqueta: [] })).toBe("");
  });

  test("al cambiar un filtro se descarta la página, salvo que los cambios la indiquen", () => {
    expect(actualizarSearch("?estado=todas&page=4", { estado: "abiertas" })).toBe("?estado=abiertas");
    expect(actualizarSearch("?estado=todas&page=4", { estado: "abiertas", page: 2 })).toBe("?estado=abiertas&page=2");
  });

  test("cambiar solo la página no la descarta, y un filtro que no cambia de verdad tampoco", () => {
    expect(actualizarSearch("?estado=abiertas&page=4", { page: 5 })).toBe("?estado=abiertas&page=5");
    expect(actualizarSearch("?estado=abiertas&page=4", { estado: "abiertas" })).toBe("?estado=abiertas&page=4");
  });

  test("la codificación es la de URLSearchParams", () => {
    expect(actualizarSearch("", { q: "a b&c" })).toBe("?q=a+b%26c");
  });
});

describe("crearSetSearchParams (el setter parte de la foto del render)", () => {
  test("un objeto sustituye la cadena entera", () => {
    const nav = crearSetSearchParams("?q=hola&keep=1");
    nav.setSearchParams({ page: "2" });
    expect(nav.url).toBe("?page=2");
  });

  test("acepta cadena y URLSearchParams", () => {
    const nav = crearSetSearchParams("?a=1");
    nav.setSearchParams("b=2");
    expect(nav.url).toBe("?b=2");
    nav.setSearchParams(new URLSearchParams("c=3"));
    expect(nav.url).toBe("?c=3");
  });

  test("la forma funcional parte de los parámetros actuales", () => {
    const nav = crearSetSearchParams("?q=hola&page=3");
    nav.setSearchParams((prev) => {
      prev.set("page", "4");
      return prev;
    });
    expect(nav.url).toBe("?q=hola&page=4");
  });

  test("dos llamadas funcionales en el mismo ciclo (sin render entre medias) se pisan", () => {
    const nav = crearSetSearchParams("?page=3");
    nav.setSearchParams((p) => {
      p.set("a", "1");
      return p;
    });
    nav.setSearchParams((p) => {
      p.set("b", "2");
      return p;
    });
    expect(nav.url).toBe("?page=3&b=2");
  });

  test("tras un render nuevo, la siguiente llamada sí ve la URL anterior", () => {
    const nav = crearSetSearchParams("?page=3");
    nav.setSearchParams((p) => {
      p.set("a", "1");
      return p;
    });
    nav.render();
    nav.setSearchParams((p) => {
      p.set("b", "2");
      return p;
    });
    expect(nav.url).toBe("?page=3&a=1&b=2");
  });

  test("la foto se copia: modificar el URLSearchParams recibido no altera la URL hasta llamar al setter", () => {
    const nav = crearSetSearchParams("?x=1");
    nav.setSearchParams((p) => {
      p.set("x", "2");
      return new URLSearchParams("y=1");
    });
    expect(nav.url).toBe("?y=1");
  });
});
`;

const actualizar_search: ExerciseDef = {
  id: "routing-actualizar-search",
  title: "Actualizar la URL sin pisar el resto",
  language: "js",
  concepts: ["routing.search-params"],
  instructions: `Dos piezas en \`/actualizar.js\` sobre \`URLSearchParams\`. La segunda es una **simplificación propia** de \`setSearchParams\` de React Router, con el comportamiento comprobado contra el real.

**1. \`actualizarSearch(search, cambios)\`** devuelve la nueva cadena de búsqueda (\`"?..."\` o \`""\`). \`cambios\` es un objeto:

- Un valor (\`string\`, \`number\`, \`boolean\`) **reemplaza** la clave (conviértelo con \`String\`), que conserva su posición si ya existía.
- \`null\` o \`undefined\` **borra** la clave.
- Un array reemplaza todas las apariciones por una pareja por valor (un array vacío borra la clave).
- Si cambia el valor de cualquier clave que no sea \`page\` y los \`cambios\` no incluyen \`page\`, **borra \`page\`** (otro filtro empieza en la primera página). Si el valor «cambia» a lo mismo que ya había, no cuenta.

**2. \`crearSetSearchParams(urlInicial)\`** devuelve \`{ url, render(), setSearchParams(siguiente) }\` (\`url\` es un getter de la URL actual):

- \`render()\` guarda una **foto** de la URL actual (lo que ve un componente al renderizar). Al crearlo, la foto es la URL inicial.
- \`setSearchParams(siguiente)\`: si \`siguiente\` es una **función**, se llama con un \`URLSearchParams\` **nuevo copiado de la foto** (no de la URL actual) y su resultado es la nueva cadena; si no, \`siguiente\` (objeto, cadena o \`URLSearchParams\`) es la nueva cadena **entera**. La URL pasa a ser \`"?" + new URLSearchParams(resultado).toString()\` (o \`""\`).
- Consecuencia: dos llamadas funcionales sin \`render()\` entre ellas parten de la misma foto, y la segunda pisa a la primera.`,
  starter: { "/actualizar.js": actualizar_inicial },
  tests: { "/actualizar.test.js": actualizar_test },
  solution: { "/actualizar.js": actualizar_solucion },
  hints: [
    "Para decidir si un filtro cambió de verdad compara `getAll(clave)` antes de borrar con `getAll(clave)` después de añadir.",
    "En `crearSetSearchParams` necesitas dos variables: `url` (la actual) y `foto` (la del último `render`).",
    "`new URLSearchParams(valor)` acepta cadena, objeto plano y otro `URLSearchParams`, así que sirve para normalizar `siguiente`.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 3. Mini TanStack: parseo JSON, validateSearch y loaderDeps
// ---------------------------------------------------------------------------------------------

const mini_solucion = `/** Parser por defecto (simplificado): cada valor es JSON si es JSON válido; si no, un string. */
export function parsearSearch(cadena) {
  const sp = new URLSearchParams(cadena);
  const resultado = {};
  for (const clave of new Set(sp.keys())) {
    const valores = sp.getAll(clave).map((v) => {
      try {
        return JSON.parse(v);
      } catch {
        return v;
      }
    });
    resultado[clave] = valores.length === 1 ? valores[0] : valores;
  }
  return resultado;
}

/** Serializador inverso: lo que sería JSON se escribe como JSON; los strings, tal cual salvo que se confundan con JSON. */
export function stringifySearch(objeto) {
  const sp = new URLSearchParams();
  for (const [clave, valor] of Object.entries(objeto)) {
    if (valor === undefined) continue;
    if (typeof valor === "string") {
      let esJson = true;
      try {
        JSON.parse(valor);
      } catch {
        esJson = false;
      }
      sp.set(clave, esJson ? JSON.stringify(valor) : valor);
    } else {
      sp.set(clave, JSON.stringify(valor));
    }
  }
  const texto = sp.toString();
  return texto ? "?" + texto : "";
}

export function crearRuta(definicion) {
  return definicion;
}

const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function crearRouter(rutas) {
  let estado = { path: null, href: null, search: undefined, datos: undefined, error: null, cargas: 0 };
  let depsActuales;

  async function navegar(destino) {
    let path;
    let bruto;
    if (typeof destino === "string") {
      const url = new URL(destino, "http://localhost");
      path = url.pathname;
      bruto = parsearSearch(url.search);
    } else {
      path = destino.to;
      const pedido = destino.search;
      bruto = typeof pedido === "function" ? pedido(estado.search ?? {}) : (pedido ?? {});
    }
    const ruta = rutas.find((r) => r.path === path);
    if (!ruta) {
      estado = { ...estado, path, href: path, error: { codigo: "NOT_FOUND" } };
      return;
    }
    let search;
    try {
      search = ruta.validateSearch ? ruta.validateSearch(bruto) : bruto;
    } catch (e) {
      estado = { ...estado, path, href: path + stringifySearch(bruto), search: undefined, datos: undefined, error: { codigo: "VALIDATE_SEARCH", mensaje: e.message } };
      depsActuales = undefined;
      return;
    }
    const href = path + stringifySearch(search);
    const deps = ruta.loaderDeps ? ruta.loaderDeps({ search }) : {};
    const mismaRuta = estado.path === path && estado.error === null;
    if (ruta.loader && !(mismaRuta && iguales(deps, depsActuales))) {
      const datos = await ruta.loader({ deps });
      estado = { path, href, search, datos, error: null, cargas: estado.cargas + 1 };
    } else {
      estado = { ...estado, path, href, search, error: null };
    }
    depsActuales = deps;
  }

  return {
    get estado() {
      return estado;
    },
    navegar,
  };
}
`;

const mini_inicial = `/** Parser por defecto (simplificado): cada valor es JSON si es JSON válido; si no, un string. */
export function parsearSearch(cadena) {
  return {};
}

/** Serializador inverso. Devuelve "?..." o "". */
export function stringifySearch(objeto) {
  return "";
}

export function crearRuta(definicion) {
  return definicion;
}

/**
 * Un router mínimo con validateSearch y loaderDeps (simplificación propia de TanStack Router).
 * estado: { path, href, search, datos, error, cargas }
 */
export function crearRouter(rutas) {
  let estado = { path: null, href: null, search: undefined, datos: undefined, error: null, cargas: 0 };

  async function navegar(destino) {
    // TODO: ver el enunciado.
  }

  return {
    get estado() {
      return estado;
    },
    navegar,
  };
}
`;

const mini_test = `import { parsearSearch, stringifySearch, crearRuta, crearRouter } from "./mini.js";

describe("parsearSearch", () => {
  test("interpreta como JSON lo que lo es y deja el resto como texto", () => {
    expect(parsearSearch("?a=12&b=007&c=true&d=null&e=hola&f=1.50")).toEqual({
      a: 12,
      b: "007",
      c: true,
      d: null,
      e: "hola",
      f: 1.5,
    });
  });

  test("un valor entrecomillado es un string, y un JSON codificado da un array u objeto", () => {
    expect(parsearSearch('?a="12"&b=%5B1%2C2%5D&c=%7B%22x%22%3A1%7D')).toEqual({ a: "12", b: [1, 2], c: { x: 1 } });
  });

  test("una clave repetida da un array; sin parámetros, un objeto vacío", () => {
    expect(parsearSearch("?a=12&a=13")).toEqual({ a: [12, 13] });
    expect(parsearSearch("")).toEqual({});
    expect(parsearSearch("?")).toEqual({});
  });

  test("un valor vacío es un string vacío", () => {
    expect(parsearSearch("?a=")).toEqual({ a: "" });
  });
});

describe("stringifySearch", () => {
  test("escribe números, booleanos, null y estructuras como JSON", () => {
    expect(stringifySearch({ a: 12, b: true, c: null })).toBe("?a=12&b=true&c=null");
    expect(stringifySearch({ a: [1, 2] })).toBe("?a=%5B1%2C2%5D");
    expect(stringifySearch({ a: { x: 1 } })).toBe("?a=%7B%22x%22%3A1%7D");
  });

  test("un string normal va tal cual; uno que se confundiría con JSON va entrecomillado", () => {
    expect(stringifySearch({ a: "hola" })).toBe("?a=hola");
    expect(stringifySearch({ a: "12" })).toBe("?a=%2212%22");
    expect(stringifySearch({ a: "true" })).toBe("?a=%22true%22");
    expect(stringifySearch({ a: "[1]" })).toBe("?a=%22%5B1%5D%22");
    expect(stringifySearch({ a: "a b" })).toBe("?a=a+b");
  });

  test("ignora undefined y devuelve cadena vacía si no queda nada", () => {
    expect(stringifySearch({ a: undefined })).toBe("");
    expect(stringifySearch({})).toBe("");
  });

  test("ida y vuelta", () => {
    const casos = [{ a: "12" }, { a: 12 }, { a: "true" }, { a: [1, "x"] }, { a: { b: "c d" } }, { a: "hola" }];
    for (const objeto of casos) expect(parsearSearch(stringifySearch(objeto))).toEqual(objeto);
  });
});

function crearApp() {
  const llamadas = [];
  const productos = crearRuta({
    path: "/productos",
    validateSearch: (s) => ({
      page: Number.isInteger(s.page) && s.page >= 1 ? s.page : 1,
      q: typeof s.q === "string" ? s.q : "",
    }),
    loaderDeps: ({ search }) => ({ page: search.page }),
    loader: async ({ deps }) => {
      llamadas.push(deps.page);
      return "pagina " + deps.page;
    },
  });
  const estricta = crearRuta({
    path: "/estricta",
    validateSearch: (s) => {
      if (typeof s.n !== "number") throw new Error("n debe ser un número");
      return { n: s.n };
    },
    loader: async () => "cargada",
  });
  const simple = crearRuta({ path: "/simple" });
  return { llamadas, router: crearRouter([productos, estricta, simple]) };
}

describe("navegar y validateSearch", () => {
  test("valida la búsqueda y escribe la búsqueda validada (con los valores por defecto) en el href", async () => {
    const { router } = crearApp();
    await router.navegar("/productos?page=3&q=hola");
    expect(router.estado.search).toEqual({ page: 3, q: "hola" });
    expect(router.estado.href).toBe("/productos?page=3&q=hola");
    expect(router.estado.datos).toBe("pagina 3");
    expect(router.estado.error).toBeNull();
  });

  test("una búsqueda inválida se corrige con la validación", async () => {
    const { router } = crearApp();
    await router.navegar("/productos?page=abc");
    expect(router.estado.search).toEqual({ page: 1, q: "" });
    expect(router.estado.href).toBe("/productos?page=1&q=");
    await router.navegar("/productos?page=%222%22");
    expect(router.estado.search.page).toBe(1);
  });

  test("navegar con { to, search } usa el objeto tal cual (sin pasar por el texto)", async () => {
    const { router } = crearApp();
    await router.navegar({ to: "/productos", search: { page: 2, q: "a b" } });
    expect(router.estado.href).toBe("/productos?page=2&q=a+b");
    expect(router.estado.datos).toBe("pagina 2");
  });

  test("search puede ser una función que recibe la búsqueda validada actual", async () => {
    const { router } = crearApp();
    await router.navegar("/productos?page=2&q=hola");
    await router.navegar({ to: "/productos", search: (prev) => ({ ...prev, q: "zap" }) });
    expect(router.estado.search).toEqual({ page: 2, q: "zap" });
    expect(router.estado.href).toBe("/productos?page=2&q=zap");
  });

  test("si validateSearch lanza, el error queda en el estado y el loader no se ejecuta", async () => {
    const { router } = crearApp();
    await router.navegar("/estricta?n=x");
    expect(router.estado.error.codigo).toBe("VALIDATE_SEARCH");
    expect(router.estado.error.mensaje).toBe("n debe ser un número");
    expect(router.estado.datos).toBeUndefined();
    expect(router.estado.cargas).toBe(0);
    await router.navegar("/estricta?n=5");
    expect(router.estado.error).toBeNull();
    expect(router.estado.datos).toBe("cargada");
  });

  test("una ruta sin validateSearch conserva la búsqueda parseada", async () => {
    const { router } = crearApp();
    await router.navegar("/simple?a=1&b=x");
    expect(router.estado.search).toEqual({ a: 1, b: "x" });
    expect(router.estado.href).toBe("/simple?a=1&b=x");
  });
});

describe("loaderDeps: qué recarga qué", () => {
  test("el loader solo se vuelve a ejecutar si cambian las dependencias declaradas", async () => {
    const { llamadas, router } = crearApp();
    await router.navegar("/productos");
    await router.navegar("/productos?page=1&q=a");
    await router.navegar("/productos?page=1&q=b");
    expect(llamadas).toEqual([1]);
    await router.navegar("/productos?page=2&q=b");
    expect(llamadas).toEqual([1, 2]);
    expect(router.estado.datos).toBe("pagina 2");
    expect(router.estado.cargas).toBe(2);
  });

  test("al volver a una ruta tras visitar otra, el loader se ejecuta de nuevo", async () => {
    const { llamadas, router } = crearApp();
    await router.navegar("/productos?page=1");
    await router.navegar("/simple");
    await router.navegar("/productos?page=1");
    expect(llamadas).toEqual([1, 1]);
  });

  test("sin loaderDeps, una ruta con loader se carga una vez mientras no cambie de ruta", async () => {
    const llamadas = [];
    const r = crearRouter([crearRuta({ path: "/x", loader: async () => llamadas.push("x") })]);
    await r.navegar("/x?a=1");
    await r.navegar("/x?a=2");
    expect(llamadas).toHaveLength(1);
  });
});
`;

const mini_tanstack_search: ExerciseDef = {
  id: "routing-mini-tanstack-search",
  title: "Un mini TanStack Router: JSON, validateSearch y loaderDeps",
  language: "js",
  concepts: ["routing.tanstack-router", "routing.search-params"],
  instructions: `Modela tres mecanismos de TanStack Router. **Es una simplificación propia**: \`@tanstack/react-router\` no se importa en este entorno, pero el comportamiento está comprobado con la librería real (1.172).

En \`/mini.js\`:

1. \`parsearSearch(cadena)\` (cadena con o sin \`?\`): cada valor se interpreta con \`JSON.parse\` si es JSON válido y, si no, queda como string (\`12\` → número, \`007\` → \`"007"\`, \`true\` → booleano, \`"12"\` entrecomillado → \`"12"\`, \`%5B1%2C2%5D\` → \`[1, 2]\`). Una clave repetida da un array con todos sus valores ya interpretados; \`?a=\` da \`""\`.
2. \`stringifySearch(objeto)\`: inversa. Ignora \`undefined\`; los strings van tal cual salvo que \`JSON.parse\` los aceptaría (\`"12"\`, \`"true"\`, \`"[1]"\`), en cuyo caso se escriben con \`JSON.stringify\` para que vuelvan como strings; el resto de valores (números, booleanos, \`null\`, arrays y objetos) con \`JSON.stringify\`. Codifica con \`URLSearchParams\` y devuelve \`"?..."\` o \`""\`.
3. \`crearRouter(rutas)\` con \`navegar(destino)\` (asíncrona). \`destino\` es un href (\`"/productos?page=2"\`) o \`{ to, search }\` donde \`search\` es un objeto o una función \`(prev) => objeto\` que recibe la búsqueda validada actual. Cada ruta es \`{ path, validateSearch?, loaderDeps?, loader? }\`:
   - La búsqueda bruta es \`parsearSearch\` del href, o el \`search\` del destino. Se pasa por \`validateSearch\` (si existe) y el resultado es \`estado.search\`.
   - \`estado.href\` es \`path + stringifySearch(search)\`: la búsqueda **validada** (con sus valores por defecto) es la que se escribe.
   - Si \`validateSearch\` lanza: \`estado.error = { codigo: "VALIDATE_SEARCH", mensaje: e.message }\`, \`search\` y \`datos\` pasan a \`undefined\` y el loader no se ejecuta.
   - El loader recibe \`{ deps }\`, con \`deps = loaderDeps({ search })\` (o \`{}\`). Se ejecuta si la ruta es distinta de la actual (o venía de un error) o si \`deps\` cambia (compara con \`JSON.stringify\`); si no, se conservan \`datos\`. \`estado.cargas\` cuenta las ejecuciones de loader.
   - Estado: \`{ path, href, search, datos, error, cargas }\` (\`error\` es \`null\` si todo va bien).`,
  starter: { "/mini.js": mini_inicial },
  tests: { "/mini.test.js": mini_test },
  solution: { "/mini.js": mini_solucion },
  hints: [
    "`URLSearchParams.keys()` repite las claves duplicadas: usa `new Set(sp.keys())` y `sp.getAll(clave)` para agruparlas.",
    "Guarda las `deps` de la última carga junto al estado para compararlas con `JSON.stringify` en la siguiente navegación.",
    "Una ruta sin `loaderDeps` tiene `deps = {}`: la comparación es siempre igual, así que solo se carga al entrar en la ruta.",
  ],
};

// ---------------------------------------------------------------------------------------------
// 4. Tipos: de validateSearch a enlace
// ---------------------------------------------------------------------------------------------

const ruta_solucion = `export interface Ruta<S> {
  path: string;
  validar(entrada: Record<string, unknown>): S;
}

/** El tipo S de la búsqueda se deduce de lo que devuelve validateSearch. */
export function crearRuta<S>(config: {
  path: string;
  validateSearch: (entrada: Record<string, unknown>) => S;
}): Ruta<S> {
  return { path: config.path, validar: config.validateSearch };
}

/** Construye el href: la búsqueda debe tener exactamente el tipo S de esa ruta. */
export function enlace<S>(ruta: Ruta<S>, search: S): string {
  const entradas = Object.entries(search as Record<string, unknown>);
  return ruta.path + "?" + entradas.map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(String(v))).join("&");
}

/** Lee y valida la búsqueda de una URL: el resultado tiene el tipo S de la ruta. */
export function leerSearch<S>(ruta: Ruta<S>, url: string): S {
  const bruta: Record<string, unknown> = {};
  const consulta = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  for (const par of consulta.split("&")) {
    if (!par) continue;
    const [clave, valor = ""] = par.split("=");
    bruta[decodeURIComponent(clave)] = decodeURIComponent(valor);
  }
  return ruta.validar(bruta);
}
`;

const ruta_inicial = `// Tres funciones que ya funcionan en tiempo de ejecución. Tu trabajo es de TIPOS: haz que el tipo
// de la búsqueda viaje desde validateSearch hasta enlace y leerSearch, sin usar el tipo comodín.
export interface Ruta {
  path: string;
  validar(entrada: Record<string, unknown>): unknown;
}

export function crearRuta(config: {
  path: string;
  validateSearch: (entrada: Record<string, unknown>) => unknown;
}): Ruta {
  return { path: config.path, validar: config.validateSearch };
}

export function enlace(ruta: Ruta, search: unknown): string {
  const entradas = Object.entries(search as Record<string, unknown>);
  return ruta.path + "?" + entradas.map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(String(v))).join("&");
}

export function leerSearch(ruta: Ruta, url: string): unknown {
  const bruta: Record<string, unknown> = {};
  const consulta = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  for (const par of consulta.split("&")) {
    if (!par) continue;
    const [clave, valor = ""] = par.split("=");
    bruta[decodeURIComponent(clave)] = decodeURIComponent(valor);
  }
  return ruta.validar(bruta);
}
`;

const ruta_test = `const PRELUDIO = \`import { crearRuta, enlace, leerSearch } from "./ruta";
const productos = crearRuta({
  path: "/productos",
  validateSearch: (e): { page: number; q: string } => ({ page: Number(e.page) || 1, q: String(e.q ?? "") }),
});
const deducida = crearRuta({
  path: "/productos",
  validateSearch: (e) => ({ page: Number(e.page) || 1, q: String(e.q ?? "") }),
});
\`;

const con = (cuerpo) => ({ ...studentFiles(), "/uso.ts": PRELUDIO + cuerpo });

test("el módulo compila y no usa el tipo comodín", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/ruta.ts"]).not.toMatch(/\\bany\\b/);
});

test("el uso correcto compila (con el tipo anotado y con el tipo deducido)", async () => {
  await expectNoTypeErrors(
    con(\`
enlace(productos, { page: 2, q: "a" });
enlace(deducida, { page: 2, q: "a" });
const s = leerSearch(productos, "/productos?page=3");
const n: number = s.page;
const t: string = leerSearch(deducida, "/productos?q=x").q;
export { n, t };
\`),
  );
});

test("una propiedad con el tipo equivocado da TS2322", async () => {
  await expectTypeError(con('enlace(productos, { page: "dos", q: "a" });'), 2322);
  await expectTypeError(con('enlace(deducida, { page: "dos", q: "a" });'), 2322);
});

test("una clave que no existe en el tipo da TS2353", async () => {
  await expectTypeError(con('enlace(productos, { page: 1, q: "a", extra: true });'), 2353);
});

test("una búsqueda a la que le falta una propiedad da TS2345", async () => {
  await expectTypeError(con("enlace(productos, { page: 1 });"), 2345);
});

test("leerSearch devuelve el tipo de la ruta, no un tipo comodín: asignar page a string da TS2322", async () => {
  await expectTypeError(con('const mal: string = leerSearch(productos, "/productos").page; export { mal };'), 2322);
  await expectTypeError(con('const mal: string = leerSearch(deducida, "/productos").page; export { mal };'), 2322);
});

test("una propiedad inexistente al leer da un error de tipos", async () => {
  const d = await diagnostics(con('const x = leerSearch(productos, "/productos").inexistente; export { x };'));
  expect(d.length).toBeGreaterThan(0);
});

test("dos rutas con búsquedas distintas no se mezclan", async () => {
  await expectTypeError(
    con(\`
const orden = crearRuta({ path: "/orden", validateSearch: (e): { dir: "asc" | "desc" } => ({ dir: e.dir === "desc" ? "desc" : "asc" }) });
enlace(orden, { page: 1, q: "x" });
\`),
    2353,
  );
  await expectNoTypeErrors(
    con(\`
const orden = crearRuta({ path: "/orden", validateSearch: (e): { dir: "asc" | "desc" } => ({ dir: e.dir === "desc" ? "desc" : "asc" }) });
enlace(orden, { dir: "desc" });
\`),
  );
});

test("sigue funcionando en tiempo de ejecución", async () => {
  const { crearRuta, enlace, leerSearch } = await import("./ruta");
  const r = crearRuta({ path: "/p", validateSearch: (e) => ({ page: Number(e.page) || 1 }) });
  expect(enlace(r, { page: 2 })).toBe("/p?page=2");
  expect(leerSearch(r, "/p?page=5")).toEqual({ page: 5 });
  expect(leerSearch(r, "/p?page=abc")).toEqual({ page: 1 });
});
`;

const tipos_search_validado: ExerciseDef = {
  id: "routing-tipos-search-validado",
  title: "Del validateSearch al enlace: tipos que viajan",
  language: "ts",
  concepts: ["routing.tanstack-router"],
  instructions: `Esto es lo que hace TanStack Router por dentro para que \`<Link search={...}>\` esté tipado: el tipo que devuelve \`validateSearch\` se **deduce** y viaja hasta quien construye o lee la URL. En \`/ruta.ts\` las funciones ya funcionan en tiempo de ejecución; tu trabajo es de **tipos** (modela la idea, no la librería).

Haz que:

- \`crearRuta\` deduzca un tipo \`S\` de lo que devuelve \`validateSearch\` (también cuando no lo anotas) y devuelva una \`Ruta<S>\`.
- \`enlace(ruta, search)\` exija que \`search\` sea exactamente un \`S\`: una propiedad con el tipo equivocado debe dar **TS2322**, una clave que no existe **TS2353** y una propiedad que falta **TS2345**.
- \`leerSearch(ruta, url)\` devuelva un \`S\`.
- No uses el tipo comodín \`any\` en ningún sitio del archivo (ni siquiera en comentarios): hay que tipar de verdad.

Pista de forma: \`Ruta\` pasa a ser genérica, y \`crearRuta\`, \`enlace\` y \`leerSearch\` también.`,
  starter: { "/ruta.ts": ruta_inicial },
  tests: { "/ruta.test.ts": ruta_test },
  solution: { "/ruta.ts": ruta_solucion },
  hints: [
    "`export interface Ruta<S> { path: string; validar(entrada: Record<string, unknown>): S }`",
    "En `crearRuta<S>`, `validateSearch: (entrada: Record<string, unknown>) => S` hace que `S` se deduzca de lo que devuelve la función.",
    "`enlace<S>(ruta: Ruta<S>, search: S)`: `S` se deduce de la ruta y el segundo argumento se comprueba contra él.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [
  leer_y_escribir_filtros,
  actualizar_search,
  mini_tanstack_search,
  tipos_search_validado,
];
