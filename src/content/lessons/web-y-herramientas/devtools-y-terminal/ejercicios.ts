import type { ExerciseDef } from "@/content/types";

const rutas: ExerciseDef = {
  id: "terminal-rutas-puras",
  title: "Rutas sin sistema de archivos: normalizar, unir y resolver",
  concepts: ["tools.terminal"],
  instructions:
    "El script de despliegue del ticket #1318 monta rutas a mano y se rompe con `..` y con barras duplicadas. Implementa tres funciones puras para rutas estilo Unix (separador `/`), sin usar el módulo path. `normalizePath(ruta)`: elimina segmentos vacíos y `.`, resuelve `..` (en una ruta absoluta no se puede subir por encima de la raíz; en una relativa, los `..` que no se pueden resolver se conservan), quita la barra final salvo en la raíz y devuelve `\".\"` si el resultado queda vacío (o la ruta es una cadena vacía). `joinPath(...partes)`: ignora las partes vacías, las une con `/` y normaliza; sin partes útiles devuelve `\".\"`. `resolvePath(cwd, ...partes)`: construye una ruta absoluta recorriendo las partes de derecha a izquierda hasta encontrar una absoluta; si ninguna lo es, parte de `cwd` (que es absoluto). Ignora las partes vacías y normaliza el resultado. Ojo: a diferencia de `path.normalize` de Node, que conserva la barra final, la nuestra la quita.",
  starter: {
    "/rutas.js": `export function normalizePath(ruta) {
  return ruta;
}

export function joinPath(...partes) {
  return partes.join("/");
}

export function resolvePath(cwd, ...partes) {
  return cwd + "/" + partes.join("/");
}
`,
  },
  tests: {
    "/rutas.test.js": `import { normalizePath, joinPath, resolvePath } from "./rutas";

describe("normalizePath", () => {
  test("quita segmentos vacíos y puntos", () => {
    expect(normalizePath("/app//src/./lib")).toBe("/app/src/lib");
    expect(normalizePath("a/./b//c")).toBe("a/b/c");
  });

  test("resuelve ..", () => {
    expect(normalizePath("/app/src/../lib")).toBe("/app/lib");
    expect(normalizePath("a/b/../../c")).toBe("c");
  });

  test("no se puede subir por encima de la raíz absoluta", () => {
    expect(normalizePath("/..")).toBe("/");
    expect(normalizePath("/a/../../b")).toBe("/b");
  });

  test("en rutas relativas se conservan los .. que no se pueden resolver", () => {
    expect(normalizePath("../a")).toBe("../a");
    expect(normalizePath("a/../..")).toBe("..");
    expect(normalizePath("../../x/../y")).toBe("../../y");
  });

  test("quita la barra final salvo en la raíz", () => {
    expect(normalizePath("/app/src/")).toBe("/app/src");
    expect(normalizePath("/")).toBe("/");
  });

  test("resultado vacío da punto", () => {
    expect(normalizePath("")).toBe(".");
    expect(normalizePath("a/..")).toBe(".");
    expect(normalizePath("./")).toBe(".");
  });
});

describe("joinPath", () => {
  test("une y normaliza", () => {
    expect(joinPath("/app", "src", "../lib", "./util.js")).toBe("/app/lib/util.js");
  });

  test("ignora partes vacías y evita barras dobles", () => {
    expect(joinPath("/a/", "", "/b")).toBe("/a/b");
  });

  test("sin partes útiles devuelve punto", () => {
    expect(joinPath()).toBe(".");
    expect(joinPath("", "")).toBe(".");
  });

  test("mantiene relativa la ruta relativa", () => {
    expect(joinPath("src", "..", "..", "x")).toBe("../x");
  });
});

describe("resolvePath", () => {
  test("una parte relativa cuelga de cwd", () => {
    expect(resolvePath("/app/src", "../data", "x.txt")).toBe("/app/data/x.txt");
  });

  test("la última parte absoluta manda sobre todo lo anterior", () => {
    expect(resolvePath("/app/src", "../data", "/tmp", "salida.txt")).toBe("/tmp/salida.txt");
    expect(resolvePath("/app", "/uno", "/dos")).toBe("/dos");
  });

  test("sin partes devuelve cwd normalizado", () => {
    expect(resolvePath("/app/src/")).toBe("/app/src");
  });

  test("ignora partes vacías y quita la barra final", () => {
    expect(resolvePath("/app", "", "build/")).toBe("/app/build");
  });

  test("no sale de la raíz", () => {
    expect(resolvePath("/app", "../../..")).toBe("/");
  });
});
`,
  },
  solution: {
    "/rutas.js": `export function normalizePath(ruta) {
  if (ruta === "") return ".";
  const absoluta = ruta.startsWith("/");
  const pila = [];
  for (const parte of ruta.split("/")) {
    if (parte === "" || parte === ".") continue;
    if (parte === "..") {
      if (pila.length > 0 && pila[pila.length - 1] !== "..") pila.pop();
      else if (!absoluta) pila.push("..");
    } else {
      pila.push(parte);
    }
  }
  const resultado = pila.join("/");
  if (absoluta) return "/" + resultado;
  return resultado === "" ? "." : resultado;
}

export function joinPath(...partes) {
  const utiles = partes.filter((p) => p !== "");
  return utiles.length === 0 ? "." : normalizePath(utiles.join("/"));
}

export function resolvePath(cwd, ...partes) {
  let ruta = "";
  for (let i = partes.length - 1; i >= 0; i--) {
    if (partes[i] === "") continue;
    ruta = ruta === "" ? partes[i] : partes[i] + "/" + ruta;
    if (partes[i].startsWith("/")) break;
  }
  if (!ruta.startsWith("/")) ruta = ruta === "" ? cwd : cwd + "/" + ruta;
  return normalizePath(ruta);
}
`,
  },
  hints: [
    "Para normalizePath, recorre ruta.split('/') con una pila: ignora '' y '.', y ante '..' saca el último segmento de la pila.",
    "Si la pila está vacía (o su último elemento ya es '..') y la ruta es relativa, el '..' se queda; si es absoluta, se descarta.",
    "resolvePath: recorre las partes desde el final, ve anteponiéndolas a la ruta acumulada y para al encontrar una que empiece por '/'. Si la ruta final no es absoluta, anteponle cwd.",
  ],
};

const argumentos: ExerciseDef = {
  id: "terminal-parse-args",
  title: "Un mini parser de argumentos de línea de comandos",
  concepts: ["tools.terminal"],
  instructions:
    "Un comando como `build --out=dist -v --no-cache src` llega a un programa como un array de cadenas. Implementa `parseArgs(argv)` que devuelva `{ _: [...], flags: {...} }`. Reglas: los argumentos que no empiezan por `-` son posicionales y van a `_` en orden. `--nombre=valor` pone `flags.nombre = \"valor\"` (el valor es la cadena que sigue al primer `=`). `--nombre` pone `true`. `--no-nombre` pone `flags.nombre = false`. `-abc` activa cada letra como bandera corta: `a`, `b`, `c` en `true`. Un `-` solo es un posicional (por convención significa \"entrada estándar\"). Un `--` solo marca el final de las banderas: todo lo que viene después es posicional, aunque empiece por `-`. Si una bandera se repite, gana la última. Simplificación nuestra: `--nombre valor` (separado por espacio) no se entiende como pareja: `nombre` queda en `true` y `valor` es un posicional.",
  starter: {
    "/args.js": `export function parseArgs(argv) {
  return { _: argv, flags: {} };
}
`,
  },
  tests: {
    "/args.test.js": `import { parseArgs } from "./args";

describe("parseArgs", () => {
  test("el ejemplo completo del enunciado", () => {
    expect(parseArgs(["build", "--out=dist", "-v", "--no-cache", "src"])).toEqual({
      _: ["build", "src"],
      flags: { out: "dist", v: true, cache: false },
    });
  });

  test("sin argumentos", () => {
    expect(parseArgs([])).toEqual({ _: [], flags: {} });
  });

  test("solo posicionales", () => {
    expect(parseArgs(["a", "b", "c"])).toEqual({ _: ["a", "b", "c"], flags: {} });
  });

  test("--nombre sin valor es true", () => {
    expect(parseArgs(["--watch"]).flags).toEqual({ watch: true });
  });

  test("--nombre=valor conserva todo lo que hay tras el primer =", () => {
    expect(parseArgs(["--filtro=a=b"]).flags).toEqual({ filtro: "a=b" });
    expect(parseArgs(["--vacio="]).flags).toEqual({ vacio: "" });
  });

  test("los valores numéricos siguen siendo cadenas", () => {
    expect(parseArgs(["--puerto=3000"]).flags.puerto).toBe("3000");
  });

  test("las banderas cortas agrupadas activan cada letra", () => {
    expect(parseArgs(["-abc"]).flags).toEqual({ a: true, b: true, c: true });
    expect(parseArgs(["-l", "-a"]).flags).toEqual({ l: true, a: true });
  });

  test("un guion solo es un posicional", () => {
    expect(parseArgs(["-", "x"])).toEqual({ _: ["-", "x"], flags: {} });
  });

  test("-- termina las banderas", () => {
    expect(parseArgs(["--v", "--", "--no-cache", "-x", "archivo"])).toEqual({
      _: ["--no-cache", "-x", "archivo"],
      flags: { v: true },
    });
  });

  test("--nombre valor separado: el valor es posicional", () => {
    expect(parseArgs(["--out", "dist"])).toEqual({ _: ["dist"], flags: { out: true } });
  });

  test("si se repite una bandera, gana la última", () => {
    expect(parseArgs(["--modo=a", "--modo=b"]).flags.modo).toBe("b");
    expect(parseArgs(["--cache", "--no-cache"]).flags.cache).toBe(false);
  });
});
`,
  },
  solution: {
    "/args.js": `export function parseArgs(argv) {
  const resultado = { _: [], flags: {} };
  let soloPosicionales = false;
  for (const arg of argv) {
    if (soloPosicionales || arg === "-" || !arg.startsWith("-")) {
      resultado._.push(arg);
    } else if (arg === "--") {
      soloPosicionales = true;
    } else if (arg.startsWith("--no-") && arg.length > 5 && !arg.includes("=")) {
      resultado.flags[arg.slice(5)] = false;
    } else if (arg.startsWith("--")) {
      const igual = arg.indexOf("=");
      if (igual === -1) resultado.flags[arg.slice(2)] = true;
      else resultado.flags[arg.slice(2, igual)] = arg.slice(igual + 1);
    } else {
      for (const letra of arg.slice(1)) resultado.flags[letra] = true;
    }
  }
  return resultado;
}
`,
  },
  hints: [
    "Mantén una variable booleana que indique si ya has visto '--'. Mientras sea true, todo va a _.",
    "Comprueba los casos de más específico a menos: primero '-' y '--', luego '--no-', luego '--', y por último las cortas.",
    "Para separar en el primer '=' usa indexOf('='), y slice antes y después. No uses split('='), porque el valor puede contener más signos igual.",
  ],
};

const which: ExerciseDef = {
  id: "terminal-which-path",
  title: "Buscar un comando en PATH, como hace el shell",
  concepts: ["tools.terminal"],
  instructions:
    "Para entender el `command not found` del ticket #1318, implementa `which(comando, PATH, existe, opciones)`. `PATH` es la cadena de carpetas separadas por `opciones.sep` (por defecto `\":\"`; en Windows es `\";\"`). `existe(ruta)` es una función inyectada que dice si un archivo existe (así no hace falta un sistema de archivos real). Se recorre PATH en orden y se devuelve la primera ruta `carpeta + dirSep + comando + extensión` para la que `existe` sea true, probando cada extensión de `opciones.exts` (por defecto `[\"\"]`; en Windows serían algo como `[\".exe\", \".cmd\"]`, como PATHEXT) antes de pasar a la siguiente carpeta. `dirSep` es `\"/\"` por defecto (`\"\\\\\"` en Windows). Las entradas vacías de PATH se ignoran. Si el comando contiene `dirSep` no se busca en PATH: se comprueba tal cual (con cada extensión). Si no se encuentra, devuelve `null`. Es una simplificación: no comprobamos el permiso de ejecución, y en un shell real una entrada vacía de PATH significa el directorio actual (aquí se ignora); los shells reales tienen más reglas.",
  starter: {
    "/which.js": `export function which(comando, PATH, existe, opciones = {}) {
  const dirs = PATH.split(":");
  return dirs.length > 0 ? dirs[0] + "/" + comando : null;
}
`,
  },
  tests: {
    "/which.test.js": `import { which } from "./which";

const sistema = (...archivos) => {
  const conjunto = new Set(archivos);
  return (ruta) => conjunto.has(ruta);
};

describe("which", () => {
  test("devuelve la ruta completa donde está el comando", () => {
    const existe = sistema("/usr/bin/git");
    expect(which("git", "/usr/local/bin:/usr/bin", existe)).toBe("/usr/bin/git");
  });

  test("gana la primera carpeta de PATH (el orden importa)", () => {
    const existe = sistema("/usr/bin/node", "/usr/local/bin/node");
    expect(which("node", "/usr/bin:/usr/local/bin", existe)).toBe("/usr/bin/node");
    expect(which("node", "/usr/local/bin:/usr/bin", existe)).toBe("/usr/local/bin/node");
  });

  test("devuelve null si ninguna carpeta lo tiene", () => {
    const existe = sistema("/home/ana/.local/bin/pnpm");
    expect(which("pnpm", "/usr/bin:/usr/local/bin", existe)).toBeNull();
  });

  test("al añadir la carpeta a PATH ya se encuentra", () => {
    const existe = sistema("/home/ana/.local/bin/pnpm");
    const PATH = "/usr/bin" + ":" + "/home/ana/.local/bin";
    expect(which("pnpm", PATH, existe)).toBe("/home/ana/.local/bin/pnpm");
  });

  test("ignora entradas vacías en PATH", () => {
    const existe = sistema("/x");
    expect(which("x", ":/usr/bin::", existe)).toBeNull();
  });

  test("un comando con ruta no se busca en PATH", () => {
    const existe = sistema("/usr/bin/git", "./scripts/deploy.sh");
    expect(which("./scripts/deploy.sh", "/usr/bin", existe)).toBe("./scripts/deploy.sh");
    expect(which("./otro.sh", "/usr/bin", existe)).toBeNull();
  });

  test("no llama a existe más de lo necesario", () => {
    const vistas = [];
    const existe = (ruta) => {
      vistas.push(ruta);
      return ruta === "/b/tool";
    };
    expect(which("tool", "/a:/b:/c", existe)).toBe("/b/tool");
    expect(vistas).toEqual(["/a/tool", "/b/tool"]);
  });

  test("estilo Windows: separador ; , barra invertida y extensiones", () => {
    const existe = sistema("C:\\\\Tools\\\\pnpm.cmd", "C:\\\\Windows\\\\node.exe");
    const opciones = { sep: ";", dirSep: "\\\\", exts: [".exe", ".cmd"] };
    expect(which("pnpm", "C:\\\\Windows;C:\\\\Tools", existe, opciones)).toBe("C:\\\\Tools\\\\pnpm.cmd");
    expect(which("node", "C:\\\\Windows;C:\\\\Tools", existe, opciones)).toBe("C:\\\\Windows\\\\node.exe");
    expect(which("git", "C:\\\\Windows;C:\\\\Tools", existe, opciones)).toBeNull();
  });

  test("en cada carpeta se prueban las extensiones en orden", () => {
    const existe = sistema("D:\\\\bin\\\\x.cmd", "D:\\\\bin\\\\x.exe");
    const opciones = { sep: ";", dirSep: "\\\\", exts: [".exe", ".cmd"] };
    expect(which("x", "D:\\\\bin", existe, opciones)).toBe("D:\\\\bin\\\\x.exe");
  });
});
`,
  },
  solution: {
    "/which.js": `export function which(comando, PATH, existe, { sep = ":", dirSep = "/", exts = [""] } = {}) {
  const candidatos = comando.includes(dirSep)
    ? [comando]
    : PATH.split(sep)
        .filter((dir) => dir !== "")
        .map((dir) => dir + dirSep + comando);
  for (const base of candidatos) {
    for (const ext of exts) {
      if (existe(base + ext)) return base + ext;
    }
  }
  return null;
}
`,
  },
  hints: [
    "Primero construye la lista de candidatos (carpeta + separador + comando) y después recorre candidatos y extensiones con dos bucles anidados: así el orden de PATH manda.",
    "PATH.split(sep).filter((d) => d !== '') descarta las entradas vacías.",
    "Si el comando ya contiene dirSep, la lista de candidatos es solo [comando].",
  ],
};

const entorno: ExerciseDef = {
  id: "terminal-env-config",
  title: "Leer variables de entorno como configuración tipada",
  concepts: ["tools.terminal"],
  instructions:
    "Las variables de entorno son siempre texto, y de ahí salen los bugs del ticket #1322 (\"DEBUG=false\" activa el modo depuración, el puerto se suma como cadena). Implementa `loadConfig(env, esquema)`: para cada clave del esquema, lee `env[clave]` y la convierte. Cada entrada del esquema es `{ type, required?, default?, values? }` con `type` entre `\"string\"`, `\"number\"`, `\"boolean\"`, `\"url\"` y `\"enum\"` (este con `values`). Una variable ausente o igual a la cadena vacía cuenta como no definida: si hay `default`, se usa tal cual (sin convertir); si no, y `required` no es `false`, es un problema `NOMBRE (falta)`; si `required` es `false`, la clave no aparece en el resultado. Conversiones: `number` acepta cadenas que `Number` convierte a un número finito (no vacías ni solo espacios); `boolean` acepta exactamente `\"true\"`, `\"false\"`, `\"1\"` y `\"0\"`; `url` acepta lo que el constructor `URL` acepta y se devuelve la cadena original; `enum` exige que el valor esté en `values`. Un valor no válido es un problema `NOMBRE (no es válido)`. Si hay problemas, lanza un único `Error` cuyo mensaje empieza por `Configuración inválida: ` y lista TODOS los problemas separados por coma; si no, devuelve el objeto con la configuración.",
  starter: {
    "/config.js": `export function loadConfig(env, esquema) {
  return { ...env };
}
`,
  },
  tests: {
    "/config.test.js": `import { loadConfig } from "./config";

const esquema = {
  PORT: { type: "number", default: 3000 },
  DEBUG: { type: "boolean", default: false },
  API_URL: { type: "url" },
  NODE_ENV: { type: "enum", values: ["development", "production"], default: "development" },
  APP_NAME: { type: "string", required: false },
};

function mensajeDe(fn) {
  try {
    fn();
  } catch (e) {
    return e.message;
  }
  return null;
}

describe("loadConfig", () => {
  test("convierte cada variable a su tipo", () => {
    const config = loadConfig(
      { PORT: "8080", DEBUG: "true", API_URL: "https://api.test/v1", NODE_ENV: "production", APP_NAME: "tienda" },
      esquema,
    );
    expect(config).toEqual({
      PORT: 8080,
      DEBUG: true,
      API_URL: "https://api.test/v1",
      NODE_ENV: "production",
      APP_NAME: "tienda",
    });
  });

  test("DEBUG=false es false (no la cadena truthy)", () => {
    const config = loadConfig({ DEBUG: "false", API_URL: "https://api.test" }, esquema);
    expect(config.DEBUG).toBe(false);
    expect(loadConfig({ DEBUG: "0", API_URL: "https://api.test" }, esquema).DEBUG).toBe(false);
    expect(loadConfig({ DEBUG: "1", API_URL: "https://api.test" }, esquema).DEBUG).toBe(true);
  });

  test("usa los valores por defecto cuando falta la variable", () => {
    const config = loadConfig({ API_URL: "https://api.test" }, esquema);
    expect(config.PORT).toBe(3000);
    expect(config.DEBUG).toBe(false);
    expect(config.NODE_ENV).toBe("development");
  });

  test("una variable opcional ausente no aparece en el resultado", () => {
    const config = loadConfig({ API_URL: "https://api.test" }, esquema);
    expect("APP_NAME" in config).toBe(false);
  });

  test("la cadena vacía cuenta como no definida", () => {
    const config = loadConfig({ PORT: "", API_URL: "https://api.test" }, esquema);
    expect(config.PORT).toBe(3000);
    expect(mensajeDe(() => loadConfig({ API_URL: "" }, esquema))).toContain("API_URL (falta)");
  });

  test("lanza si falta una variable obligatoria", () => {
    const mensaje = mensajeDe(() => loadConfig({}, esquema));
    expect(mensaje).toContain("Configuración inválida: ");
    expect(mensaje).toContain("API_URL (falta)");
  });

  test("informa de todos los problemas a la vez", () => {
    const mensaje = mensajeDe(() => loadConfig({ PORT: "abc", DEBUG: "yes", NODE_ENV: "test" }, esquema));
    expect(mensaje).toContain("PORT (no es válido)");
    expect(mensaje).toContain("DEBUG (no es válido)");
    expect(mensaje).toContain("NODE_ENV (no es válido)");
    expect(mensaje).toContain("API_URL (falta)");
  });

  test("los números dudosos no valen", () => {
    expect(mensajeDe(() => loadConfig({ PORT: "  ", API_URL: "https://a.test" }, esquema))).toContain("PORT (no es válido)");
    expect(mensajeDe(() => loadConfig({ PORT: "Infinity", API_URL: "https://a.test" }, esquema))).toContain("PORT (no es válido)");
    expect(loadConfig({ PORT: " 42 ", API_URL: "https://a.test" }, esquema).PORT).toBe(42);
  });

  test("boolean solo acepta true, false, 1 y 0 en minúsculas", () => {
    expect(mensajeDe(() => loadConfig({ DEBUG: "TRUE", API_URL: "https://a.test" }, esquema))).toContain("DEBUG (no es válido)");
  });

  test("una URL mal formada no vale", () => {
    expect(mensajeDe(() => loadConfig({ API_URL: "no es un url" }, esquema))).toContain("API_URL (no es válido)");
  });
});
`,
  },
  solution: {
    "/config.js": `function parsear(bruto, def) {
  switch (def.type) {
    case "number": {
      if (bruto.trim() === "") return { ok: false };
      const n = Number(bruto);
      return Number.isFinite(n) ? { ok: true, valor: n } : { ok: false };
    }
    case "boolean":
      if (bruto === "true" || bruto === "1") return { ok: true, valor: true };
      if (bruto === "false" || bruto === "0") return { ok: true, valor: false };
      return { ok: false };
    case "url":
      try {
        new URL(bruto);
        return { ok: true, valor: bruto };
      } catch {
        return { ok: false };
      }
    case "enum":
      return (def.values ?? []).includes(bruto) ? { ok: true, valor: bruto } : { ok: false };
    default:
      return { ok: true, valor: bruto };
  }
}

export function loadConfig(env, esquema) {
  const config = {};
  const problemas = [];
  for (const [nombre, def] of Object.entries(esquema)) {
    const bruto = env[nombre];
    if (bruto === undefined || bruto === "") {
      if ("default" in def) config[nombre] = def.default;
      else if (def.required !== false) problemas.push(nombre + " (falta)");
      continue;
    }
    const r = parsear(bruto, def);
    if (r.ok) config[nombre] = r.valor;
    else problemas.push(nombre + " (no es válido)");
  }
  if (problemas.length > 0) throw new Error("Configuración inválida: " + problemas.join(", "));
  return config;
}
`,
  },
  hints: [
    "Recorre Object.entries(esquema) y acumula dos cosas: el objeto de configuración y una lista de problemas. Lanza el error una sola vez, al final.",
    "Trata igual undefined y la cadena vacía antes de intentar convertir nada.",
    "Un switch sobre def.type con una función auxiliar que devuelva { ok, valor } mantiene el código ordenado.",
  ],
};

const redHar: ExerciseDef = {
  id: "devtools-analizar-registro-red",
  title: "Analizar un registro del panel Network",
  concepts: ["web.devtools"],
  instructions:
    "En el ticket #1311 te piden un informe del panel Network: «¿qué pasó al cargar la página?». Implementa `analyzeNetwork(entradas, opciones)` sobre un registro simplificado, parecido a un HAR. Cada entrada es `{ url, estado, tipo, bytes, inicio, duracion, desdeCache }` (`estado` 0 = la petición no llegó a completarse, `inicio` y `duracion` en ms). Devuelve `{ peticiones, bytesTransferidos, masLenta, fallidas, sinCache, cascada, porTipo, grandes, fin }`: `peticiones` es el número de entradas; `bytesTransferidos` suma los `bytes` solo de lo que no salió de la caché; `masLenta` es la `url` de mayor `duracion` (la primera si hay empate, `null` si no hay entradas); `fallidas` lista las `url` con estado 0 o 400 o superior (un 3xx o un 304 no es un fallo); `sinCache` lista las `url` con `desdeCache` falso; `cascada` ordena las `url` por `inicio` (empate: orden original, sin mutar la entrada); `porTipo` es un objeto `{ [tipo]: { peticiones, bytes } }` con los bytes transferidos; `grandes` lista las `url` cuyos `bytes` superan estrictamente `opciones.umbralGrande` (por defecto 100000); `fin` es el mayor `inicio + duracion` (0 si no hay entradas). Todas las listas conservan el orden del registro salvo `cascada`. Simplificaciones respecto a Chrome: el panel real tiene más columnas y estados, y su documentación no detalla cómo cuenta el tamaño de lo servido desde caché; aquí decidimos que una respuesta de caché no cuenta como transferida.",
  starter: {
    "/network.js": `export function analyzeNetwork(entradas, { umbralGrande = 100000 } = {}) {
  return {
    peticiones: entradas.length,
    bytesTransferidos: entradas.reduce((suma, e) => suma + e.bytes, 0),
    masLenta: entradas.length ? entradas[entradas.length - 1].url : null,
    fallidas: entradas.filter((e) => e.estado >= 400).map((e) => e.url),
    sinCache: [],
    cascada: entradas.map((e) => e.url),
    porTipo: {},
    grandes: entradas.filter((e) => e.bytes > umbralGrande).map((e) => e.url),
    fin: 0,
  };
}
`,
  },
  tests: {
    "/network.test.js": `import { analyzeNetwork } from "./network";

const e = (url, estado, tipo, bytes, inicio, duracion, desdeCache = false) => ({
  url,
  estado,
  tipo,
  bytes,
  inicio,
  duracion,
  desdeCache,
});

const registro = [
  e("/", 200, "document", 12000, 0, 120),
  e("/app.js", 200, "script", 250000, 130, 400),
  e("/estilos.css", 200, "stylesheet", 30000, 125, 90, true),
  e("/api/pedidos", 500, "fetch", 400, 540, 80),
  e("/logo.png", 200, "image", 8000, 135, 60, true),
  e("/api/usuario", 0, "fetch", 0, 545, 30),
  e("/hero.jpg", 200, "image", 180000, 140, 700),
];

describe("totales", () => {
  test("cuenta las peticiones", () => {
    expect(analyzeNetwork(registro).peticiones).toBe(7);
  });

  test("suma lo transferido: lo servido desde caché no viaja por la red", () => {
    expect(analyzeNetwork(registro).bytesTransferidos).toBe(12000 + 250000 + 400 + 0 + 180000);
  });

  test("fin es el instante en que termina la última petición", () => {
    expect(analyzeNetwork(registro).fin).toBe(840);
  });
});

describe("peticiones señaladas", () => {
  test("la más lenta es la de mayor duración (la primera si hay empate)", () => {
    expect(analyzeNetwork(registro).masLenta).toBe("/hero.jpg");
    expect(analyzeNetwork([e("/a", 200, "fetch", 1, 0, 50), e("/b", 200, "fetch", 1, 0, 50)]).masLenta).toBe("/a");
  });

  test("fallidas: estado 0 (no llegó respuesta) o 4xx/5xx, en el orden del registro", () => {
    expect(analyzeNetwork(registro).fallidas).toEqual(["/api/pedidos", "/api/usuario"]);
  });

  test("un 3xx o un 304 no es un fallo", () => {
    const r = analyzeNetwork([e("/a", 304, "fetch", 200, 0, 10), e("/b", 301, "document", 100, 0, 10)]);
    expect(r.fallidas).toEqual([]);
  });

  test("sinCache lista lo que no salió de la caché", () => {
    expect(analyzeNetwork(registro).sinCache).toEqual(["/", "/app.js", "/api/pedidos", "/api/usuario", "/hero.jpg"]);
  });

  test("grandes usa un umbral estricto y configurable", () => {
    expect(analyzeNetwork(registro).grandes).toEqual(["/app.js", "/hero.jpg"]);
    expect(analyzeNetwork(registro, { umbralGrande: 250000 }).grandes).toEqual([]);
    expect(analyzeNetwork(registro, { umbralGrande: 12000 }).grandes).toEqual(["/app.js", "/estilos.css", "/hero.jpg"]);
  });
});

describe("cascada y agrupación", () => {
  test("la cascada ordena por instante de inicio y respeta el orden del registro en los empates", () => {
    expect(analyzeNetwork(registro).cascada).toEqual([
      "/",
      "/estilos.css",
      "/app.js",
      "/logo.png",
      "/hero.jpg",
      "/api/pedidos",
      "/api/usuario",
    ]);
    const empate = analyzeNetwork([e("/b", 200, "fetch", 1, 5, 1), e("/a", 200, "fetch", 1, 5, 1)]);
    expect(empate.cascada).toEqual(["/b", "/a"]);
  });

  test("porTipo cuenta peticiones y bytes transferidos por tipo", () => {
    expect(analyzeNetwork(registro).porTipo).toEqual({
      document: { peticiones: 1, bytes: 12000 },
      script: { peticiones: 1, bytes: 250000 },
      stylesheet: { peticiones: 1, bytes: 0 },
      fetch: { peticiones: 2, bytes: 400 },
      image: { peticiones: 2, bytes: 180000 },
    });
  });

  test("no modifica el registro de entrada", () => {
    const copia = JSON.stringify(registro);
    analyzeNetwork(registro);
    expect(JSON.stringify(registro)).toBe(copia);
  });
});

describe("registro vacío", () => {
  test("devuelve ceros y null", () => {
    expect(analyzeNetwork([])).toEqual({
      peticiones: 0,
      bytesTransferidos: 0,
      masLenta: null,
      fallidas: [],
      sinCache: [],
      cascada: [],
      porTipo: {},
      grandes: [],
      fin: 0,
    });
  });
});
`,
  },
  solution: {
    "/network.js": `export function analyzeNetwork(entradas, { umbralGrande = 100000 } = {}) {
  const transferida = (e) => (e.desdeCache ? 0 : e.bytes);
  const fallida = (e) => e.estado === 0 || e.estado >= 400;

  let masLenta = null;
  for (const e of entradas) {
    if (masLenta === null || e.duracion > masLenta.duracion) masLenta = e;
  }

  const porTipo = {};
  for (const e of entradas) {
    porTipo[e.tipo] ??= { peticiones: 0, bytes: 0 };
    porTipo[e.tipo].peticiones += 1;
    porTipo[e.tipo].bytes += transferida(e);
  }

  return {
    peticiones: entradas.length,
    bytesTransferidos: entradas.reduce((suma, e) => suma + transferida(e), 0),
    masLenta: masLenta === null ? null : masLenta.url,
    fallidas: entradas.filter(fallida).map((e) => e.url),
    sinCache: entradas.filter((e) => !e.desdeCache).map((e) => e.url),
    cascada: entradas
      .map((e, i) => ({ e, i }))
      .sort((a, b) => a.e.inicio - b.e.inicio || a.i - b.i)
      .map(({ e }) => e.url),
    porTipo,
    grandes: entradas.filter((e) => e.bytes > umbralGrande).map((e) => e.url),
    fin: entradas.reduce((max, e) => Math.max(max, e.inicio + e.duracion), 0),
  };
}
`,
  },
  hints: [
    "Un solo recorrido con `reduce` o un bucle `for...of` por cada resultado basta; no hace falta ordenar nada salvo para `cascada`.",
    "Para `cascada`, copia el array antes de ordenar (`[...entradas]` o `map` con el índice) y desempata por posición original.",
    "Para `porTipo`, usa `porTipo[e.tipo] ??= { peticiones: 0, bytes: 0 }` y suma después."
  ],
};

export const ejercicios: readonly ExerciseDef[] = [rutas, argumentos, which, entorno, redHar];
