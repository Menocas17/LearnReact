import type { ExerciseDef } from "@/content/types";

/** Módulo semver completo, entregado ya hecho en los ejercicios 2, 3 y 4. */
const SEMVER_COMPLETO = `const SEMVER =
  /^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$/;

/** Devuelve { major, minor, patch, prerelease } o null si no es una versión semver válida. */
export function parsear(version) {
  if (typeof version !== "string") return null;
  const m = SEMVER.exec(version);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] === undefined ? [] : m[4].split(".").map((id) => (/^\\d+$/.test(id) ? Number(id) : id)),
  };
}

function compararIdentificador(a, b) {
  const numA = typeof a === "number";
  const numB = typeof b === "number";
  if (numA && numB) return a < b ? -1 : a > b ? 1 : 0;
  if (numA) return -1;
  if (numB) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** -1, 0 o 1 según la precedencia semver (los metadatos de compilación se ignoran). */
export function comparar(a, b) {
  const x = parsear(a);
  const y = parsear(b);
  if (!x || !y) throw new TypeError("Versión no válida: " + (x ? b : a));
  for (const campo of ["major", "minor", "patch"]) {
    if (x[campo] !== y[campo]) return x[campo] < y[campo] ? -1 : 1;
  }
  if (x.prerelease.length === 0 && y.prerelease.length === 0) return 0;
  if (x.prerelease.length === 0) return 1;
  if (y.prerelease.length === 0) return -1;
  const n = Math.min(x.prerelease.length, y.prerelease.length);
  for (let i = 0; i < n; i++) {
    const r = compararIdentificador(x.prerelease[i], y.prerelease[i]);
    if (r !== 0) return r;
  }
  return x.prerelease.length === y.prerelease.length ? 0 : x.prerelease.length < y.prerelease.length ? -1 : 1;
}
`;

const RANGOS_COMPLETO = `import { parsear, comparar } from "./semver";

const v = (major, minor, patch, pre = "") => major + "." + minor + "." + patch + pre;

/** Límites de un rango: { min, max } con max excluido (null = sin techo) y exacto si es una versión fija. */
function limites(rango) {
  const m = /^(\\^|~|>=)?(.+)$/.exec(String(rango).trim());
  const base = parsear(m[2]);
  if (!base) throw new Error("Rango no válido: " + rango);
  const { major: M, minor: n, patch: p } = base;
  const min = m[2];
  if (!m[1]) return { min, max: null, exacto: true };
  if (m[1] === ">=") return { min, max: null, exacto: false };
  if (m[1] === "~") return { min, max: v(M, n + 1, 0, "-0"), exacto: false };
  if (M > 0) return { min, max: v(M + 1, 0, 0, "-0"), exacto: false };
  if (n > 0) return { min, max: v(0, n + 1, 0, "-0"), exacto: false };
  return { min, max: v(0, 0, p + 1, "-0"), exacto: false };
}

export function satisface(version, rango) {
  const candidata = parsear(version);
  const { min, max, exacto } = limites(rango);
  if (!candidata) return false;
  if (exacto) return comparar(version, min) === 0;
  if (comparar(version, min) < 0) return false;
  if (max !== null && comparar(version, max) >= 0) return false;
  if (candidata.prerelease.length > 0) {
    // Una prerelease solo entra si el rango pide una prerelease de la misma terna major.minor.patch.
    const b = parsear(min);
    return (
      b.prerelease.length > 0 &&
      b.major === candidata.major &&
      b.minor === candidata.minor &&
      b.patch === candidata.patch
    );
  }
  return true;
}

export function maxSatisfying(versiones, rango) {
  let mejor = null;
  for (const version of versiones) {
    if (satisface(version, rango) && (mejor === null || comparar(version, mejor) > 0)) mejor = version;
  }
  return mejor;
}
`;

const semver: ExerciseDef = {
  id: "node-semver-comparar",
  title: "Semver: parsear y comparar versiones",
  concepts: ["tools.node-npm"],
  instructions:
    "Implementa `parsear(version)`, que devuelve `{ major, minor, patch, prerelease }` (los identificadores de la prerelease que sean solo dígitos como número, el resto como texto) o `null` si no es semver válido (`\"1.2\"`, `\"v1.2.3\"` y `\"01.2.3\"` no lo son), y `comparar(a, b)`, que devuelve -1, 0 o 1 según la precedencia de semver.org: se comparan major, minor y patch **como números** (1.10.0 es mayor que 1.9.0); una versión con prerelease tiene menor precedencia que la normal (1.0.0-alpha < 1.0.0); los identificadores de prerelease se comparan de izquierda a derecha, los numéricos como números y por debajo de los alfanuméricos, estos en orden ASCII; si todos los comunes son iguales, gana el que tiene más identificadores. Los metadatos de compilación (`+build`) no cuentan. Si alguna versión no es válida, `comparar` lanza un `TypeError`.",
  starter: {
    "/semver.js": `export function parsear(version) {
  return null;
}

// Cuidado: comparar texto no es comparar versiones.
export function comparar(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
`,
  },
  tests: {
    "/semver.test.js": `import { parsear, comparar } from "./semver";

describe("parsear", () => {
  test("lee major, minor y patch como números", () => {
    expect(parsear("1.20.3")).toEqual({ major: 1, minor: 20, patch: 3, prerelease: [] });
  });

  test("lee la prerelease: números como número, el resto como texto", () => {
    expect(parsear("2.0.0-beta.11")).toEqual({ major: 2, minor: 0, patch: 0, prerelease: ["beta", 11] });
    expect(parsear("1.0.0-x.7.z.92").prerelease).toEqual(["x", 7, "z", 92]);
  });

  test("ignora los metadatos de compilación", () => {
    expect(parsear("1.0.0+20130313144700")).toEqual({ major: 1, minor: 0, patch: 0, prerelease: [] });
    expect(parsear("1.0.0-rc.1+build.5").prerelease).toEqual(["rc", 1]);
  });

  test("devuelve null si no es una versión válida", () => {
    for (const mala of ["1.2", "v1.2.3", "01.2.3", "1.2.3-", "1.2.3.4", "", "a.b.c"]) {
      expect(parsear(mala)).toBeNull();
    }
    expect(parsear(123)).toBeNull();
  });
});

describe("comparar", () => {
  test("compara los números como números, no como texto", () => {
    expect(comparar("1.10.0", "1.9.0")).toBe(1);
    expect(comparar("1.9.0", "1.10.0")).toBe(-1);
    expect(comparar("2.0.0", "10.0.0")).toBe(-1);
    expect(comparar("1.0.10", "1.0.9")).toBe(1);
  });

  test("versiones iguales", () => {
    expect(comparar("1.2.3", "1.2.3")).toBe(0);
  });

  test("una prerelease es menor que su versión normal", () => {
    expect(comparar("1.0.0-alpha", "1.0.0")).toBe(-1);
    expect(comparar("1.0.0", "1.0.0-rc.1")).toBe(1);
  });

  test("sigue la cadena de precedencia de semver.org", () => {
    const cadena = [
      "1.0.0-alpha",
      "1.0.0-alpha.1",
      "1.0.0-alpha.beta",
      "1.0.0-beta",
      "1.0.0-beta.2",
      "1.0.0-beta.11",
      "1.0.0-rc.1",
      "1.0.0",
    ];
    for (let i = 0; i < cadena.length - 1; i++) {
      expect(comparar(cadena[i], cadena[i + 1])).toBe(-1);
      expect(comparar(cadena[i + 1], cadena[i])).toBe(1);
    }
  });

  test("los metadatos de compilación no cuentan", () => {
    expect(comparar("1.0.0+a", "1.0.0+b")).toBe(0);
    expect(comparar("1.0.0+zzz", "1.0.1")).toBe(-1);
  });

  test("ordena una lista con sort", () => {
    const lista = ["1.10.0", "1.2.0", "1.9.0-rc.1", "1.9.0"];
    expect([...lista].sort(comparar)).toEqual(["1.2.0", "1.9.0-rc.1", "1.9.0", "1.10.0"]);
  });

  test("lanza TypeError con una versión inválida", () => {
    expect(() => comparar("1.2", "1.2.3")).toThrow(TypeError);
    expect(() => comparar("1.2.3", "x")).toThrow(TypeError);
  });
});
`,
  },
  solution: { "/semver.js": SEMVER_COMPLETO },
  hints: [
    "La expresión regular oficial de semver.org divide una versión en grupos; los metadatos de compilación son el último grupo y simplemente no se guardan.",
    "En comparar: primero major, minor y patch con números; después, la prerelease: vacía gana a no vacía; luego identificador a identificador.",
    "Entre identificadores: dos números se comparan como números; un número es menor que un texto; dos textos se comparan con < y >. Si uno es prefijo del otro, el más corto es menor.",
  ],
};

const rangos: ExerciseDef = {
  id: "node-rangos-caret-tilde",
  title: "Rangos ^ y ~: qué versión instalaría npm",
  concepts: ["tools.node-npm"],
  instructions:
    "El módulo `/semver.js` ya está hecho (no lo edites). Implementa en `/rangos.js` `satisface(version, rango)` y `maxSatisfying(versiones, rango)`. Rangos a soportar, siempre con versión completa: una versión exacta (`\"1.2.3\"`), `\"^1.2.3\"` (permite cambios que no modifican el primer número distinto de cero de [major, minor, patch]: `^1.2.3` es `>=1.2.3 <2.0.0-0`, `^0.2.3` es `>=0.2.3 <0.3.0-0` y `^0.0.3` es `>=0.0.3 <0.0.4-0`), `\"~1.2.3\"` (`>=1.2.3 <1.3.0-0`) y `\">=1.2.3\"`. El `-0` del límite superior hace que ni siquiera una prerelease del siguiente salto entre. Una versión con prerelease solo satisface el rango si este contiene una prerelease de la **misma** terna major.minor.patch. `satisface` devuelve `false` para versiones inválidas y `maxSatisfying` devuelve la versión más alta que cumple (o `null`), sin modificar el array. Un rango inválido lanza Error.",
  starter: {
    "/semver.js": SEMVER_COMPLETO,
    "/rangos.js": `import { comparar } from "./semver";

export function satisface(version, rango) {
  return false;
}

export function maxSatisfying(versiones, rango) {
  return null;
}
`,
  },
  tests: {
    "/rangos.test.js": `import { satisface, maxSatisfying } from "./rangos";

describe("satisface: versión exacta y >=", () => {
  test("exacta", () => {
    expect(satisface("1.2.3", "1.2.3")).toBe(true);
    expect(satisface("1.2.4", "1.2.3")).toBe(false);
  });

  test(">= sin techo", () => {
    expect(satisface("9.0.0", ">=1.2.3")).toBe(true);
    expect(satisface("1.2.2", ">=1.2.3")).toBe(false);
  });
});

describe("satisface: caret", () => {
  test("^1.2.3 permite minor y patch pero no el siguiente major", () => {
    expect(satisface("1.2.3", "^1.2.3")).toBe(true);
    expect(satisface("1.9.9", "^1.2.3")).toBe(true);
    expect(satisface("2.0.0", "^1.2.3")).toBe(false);
    expect(satisface("1.2.2", "^1.2.3")).toBe(false);
  });

  test("^0.2.3 solo permite patch: el primer número distinto de cero es el minor", () => {
    expect(satisface("0.2.9", "^0.2.3")).toBe(true);
    expect(satisface("0.3.0", "^0.2.3")).toBe(false);
  });

  test("^0.0.3 solo permite exactamente 0.0.3", () => {
    expect(satisface("0.0.3", "^0.0.3")).toBe(true);
    expect(satisface("0.0.4", "^0.0.3")).toBe(false);
  });
});

describe("satisface: tilde", () => {
  test("~1.2.3 permite parches pero no el siguiente minor", () => {
    expect(satisface("1.2.9", "~1.2.3")).toBe(true);
    expect(satisface("1.3.0", "~1.2.3")).toBe(false);
    expect(satisface("1.2.2", "~1.2.3")).toBe(false);
  });

  test("~0.2.3 también se queda en 0.2.x", () => {
    expect(satisface("0.2.7", "~0.2.3")).toBe(true);
    expect(satisface("0.3.0", "~0.2.3")).toBe(false);
  });
});

describe("satisface: prereleases y casos raros", () => {
  test("una prerelease no entra en un rango sin prerelease", () => {
    expect(satisface("1.3.0-beta.1", "^1.2.3")).toBe(false);
    expect(satisface("2.0.0-alpha", "^1.2.3")).toBe(false);
  });

  test("una prerelease entra si el rango tiene una de la misma terna", () => {
    expect(satisface("1.2.3-beta.4", "^1.2.3-beta.2")).toBe(true);
    expect(satisface("1.2.3-beta.1", "^1.2.3-beta.2")).toBe(false);
    expect(satisface("1.4.0-beta.1", "^1.2.3-beta.2")).toBe(false);
    expect(satisface("1.2.3", "^1.2.3-beta.2")).toBe(true);
  });

  test("los metadatos de compilación se ignoran", () => {
    expect(satisface("1.2.3+build.5", "^1.2.3")).toBe(true);
  });

  test("una versión inválida no satisface y un rango inválido lanza", () => {
    expect(satisface("1.2", "^1.2.3")).toBe(false);
    expect(() => satisface("1.2.3", "^latest")).toThrow();
  });
});

describe("maxSatisfying", () => {
  const registro = ["1.2.3", "1.2.9", "1.10.0", "1.3.0", "2.0.0", "2.1.0-beta.1", "0.9.0"];

  test("elige la versión más alta que cumple el rango", () => {
    expect(maxSatisfying(registro, "^1.2.3")).toBe("1.10.0");
    expect(maxSatisfying(registro, "~1.2.3")).toBe("1.2.9");
    expect(maxSatisfying(registro, ">=1.2.3")).toBe("2.0.0");
  });

  test("devuelve null si ninguna cumple", () => {
    expect(maxSatisfying(registro, "^3.0.0")).toBeNull();
    expect(maxSatisfying([], "^1.0.0")).toBeNull();
  });

  test("no modifica el array", () => {
    const copia = [...registro];
    maxSatisfying(registro, "^1.2.3");
    expect(registro).toEqual(copia);
  });
});
`,
  },
  solution: { "/semver.js": SEMVER_COMPLETO, "/rangos.js": RANGOS_COMPLETO },
  hints: [
    "Transforma cada rango en un par de límites: mínimo incluido y máximo excluido. Para ^1.2.3 el máximo es 2.0.0-0; para ~1.2.3, 1.3.0-0.",
    "Para ^: si major > 0 sube el major; si no, si minor > 0 sube el minor; si no, sube el patch (siempre con sufijo -0 en el techo).",
    "Las prereleases son el caso difícil: acéptalas solo si pasan los límites Y el mínimo del rango tiene prerelease con la misma terna major.minor.patch.",
  ],
};

const PKG_INFORME = `import { satisface } from "./rangos";
import { comparar } from "./semver";
`;

const informe: ExerciseDef = {
  id: "node-informe-package-json",
  title: "Leer un package.json: scripts y dependencias desactualizadas",
  concepts: ["tools.node-npm"],
  instructions:
    "`/semver.js` y `/rangos.js` ya están hechos. En `/informe.js` implementa `listarScripts(textoJson)`, que recibe el contenido de un package.json como texto y devuelve `[{ nombre, comando }]` ordenado por nombre (lista vacía si no hay `scripts`), e `informe(textoJson, instaladas, ultimas)`, donde `instaladas` y `ultimas` son objetos `{ paquete: versión }`. Devuelve una entrada `{ nombre, tipo, rango, instalada, ultima, estado }` por cada dependencia: primero las de `dependencies` y luego las de `devDependencies`, ordenadas por nombre dentro de cada grupo (`tipo` es `\"dependencies\"` o `\"devDependencies\"`). `estado` es: `\"desincronizada\"` si la versión instalada no cumple el rango del package.json; si no, `\"al-dia\"` si la instalada es igual o mayor que la última; si no, `\"actualizable\"` si la última cabe en el rango; y `\"mayor\"` si la última queda fuera del rango (hay que editar el package.json). Un texto que no es JSON válido debe lanzar el error de `JSON.parse`.",
  starter: {
    "/semver.js": SEMVER_COMPLETO,
    "/rangos.js": RANGOS_COMPLETO,
    "/informe.js": `${PKG_INFORME}
export function listarScripts(textoJson) {
  return [];
}

export function informe(textoJson, instaladas, ultimas) {
  return [];
}
`,
  },
  tests: {
    "/informe.test.js": `import { listarScripts, informe } from "./informe";

const texto = JSON.stringify({
  name: "tienda",
  scripts: { test: "vitest run", build: "next build", dev: "next dev" },
  dependencies: { zod: "^3.22.0", react: "^18.2.0" },
  devDependencies: { vitest: "^1.0.0", typescript: "~5.3.0", eslint: "^8.0.0" },
});

describe("listarScripts", () => {
  test("lista los scripts ordenados por nombre", () => {
    expect(listarScripts(texto)).toEqual([
      { nombre: "build", comando: "next build" },
      { nombre: "dev", comando: "next dev" },
      { nombre: "test", comando: "vitest run" },
    ]);
  });

  test("sin scripts, lista vacía", () => {
    expect(listarScripts('{ "name": "x" }')).toEqual([]);
  });

  test("un JSON inválido lanza", () => {
    expect(() => listarScripts("{ scripts: ")).toThrow(SyntaxError);
  });
});

describe("informe", () => {
  const instaladas = { react: "18.2.0", zod: "3.22.4", vitest: "0.34.6", typescript: "5.3.3", eslint: "8.57.0" };
  const ultimas = { react: "19.1.0", zod: "3.25.1", vitest: "2.0.0", typescript: "5.3.3", eslint: "8.57.0" };
  const r = informe(texto, instaladas, ultimas);
  const por = (nombre) => r.find((e) => e.nombre === nombre);

  test("primero dependencies y luego devDependencies, ordenadas por nombre", () => {
    expect(r.map((e) => e.nombre)).toEqual(["react", "zod", "eslint", "typescript", "vitest"]);
    expect(r.map((e) => e.tipo)).toEqual([
      "dependencies",
      "dependencies",
      "devDependencies",
      "devDependencies",
      "devDependencies",
    ]);
  });

  test("copia rango, instalada y última", () => {
    expect(por("zod")).toEqual({
      nombre: "zod",
      tipo: "dependencies",
      rango: "^3.22.0",
      instalada: "3.22.4",
      ultima: "3.25.1",
      estado: "actualizable",
    });
  });

  test("mayor: la última queda fuera del rango", () => {
    expect(por("react").estado).toBe("mayor");
  });

  test("al-dia cuando la instalada ya es la última", () => {
    expect(por("typescript").estado).toBe("al-dia");
    expect(por("eslint").estado).toBe("al-dia");
  });

  test("desincronizada cuando lo instalado no cumple el rango", () => {
    expect(por("vitest").estado).toBe("desincronizada");
  });

  test("el tilde también limita: ~5.3.0 no acepta la 5.4.0", () => {
    const x = informe(texto, { ...instaladas }, { ...ultimas, typescript: "5.4.0" });
    expect(x.find((e) => e.nombre === "typescript").estado).toBe("mayor");
  });

  test("sin dependencias, informe vacío", () => {
    expect(informe('{ "name": "x" }', {}, {})).toEqual([]);
  });
});
`,
  },
  solution: {
    "/semver.js": SEMVER_COMPLETO,
    "/rangos.js": RANGOS_COMPLETO,
    "/informe.js": `${PKG_INFORME}
export function listarScripts(textoJson) {
  const pkg = JSON.parse(textoJson);
  return Object.entries(pkg.scripts ?? {})
    .map(([nombre, comando]) => ({ nombre, comando }))
    .sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}

function estadoDe(rango, instalada, ultima) {
  if (!satisface(instalada, rango)) return "desincronizada";
  if (comparar(instalada, ultima) >= 0) return "al-dia";
  return satisface(ultima, rango) ? "actualizable" : "mayor";
}

export function informe(textoJson, instaladas, ultimas) {
  const pkg = JSON.parse(textoJson);
  const resultado = [];
  for (const tipo of ["dependencies", "devDependencies"]) {
    const nombres = Object.keys(pkg[tipo] ?? {}).sort();
    for (const nombre of nombres) {
      const rango = pkg[tipo][nombre];
      const instalada = instaladas[nombre];
      const ultima = ultimas[nombre];
      resultado.push({ nombre, tipo, rango, instalada, ultima, estado: estadoDe(rango, instalada, ultima) });
    }
  }
  return resultado;
}
`,
  },
  hints: [
    "JSON.parse te da el objeto; las secciones que no existan se tratan como {} con ?? {}.",
    "Ordena con sort() sobre los nombres (las claves) antes de recorrer cada grupo.",
    "Decide el estado con if/else en este orden: desincronizada, al-dia, actualizable, mayor.",
  ],
};

const ci: ExerciseDef = {
  id: "node-npm-ci-simulado",
  title: "npm ci: el lockfile manda y no perdona",
  concepts: ["tools.node-npm"],
  instructions:
    "`/semver.js` y `/rangos.js` ya están hechos. En `/ci.js` implementa `npmCi(textoJson, lock, opciones = {})`, que modela `npm ci` con un lockfile simplificado `{ paquetes: { nombre: { version, dev } } }` (`dev` es `true` para lo que solo es de desarrollo). Reglas: si no hay `lock`, lanza un Error (npm ci exige un lockfile). Si alguna dependencia de `dependencies` o `devDependencies` del package.json no aparece en el lockfile o su versión bloqueada no cumple el rango, lanza un Error en lugar de actualizar nada (npm ci falla si lockfile y package.json no coinciden). Si todo cuadra, devuelve la lista ordenada de `\"nombre@versión\"` que quedaría instalada: todo lo que dice el lockfile, aunque no esté en el package.json (dependencias de dependencias). Con `{ omitirDev: true }` (como `--omit=dev`) se saltan las entradas con `dev: true`. Nunca modifiques los datos de entrada.",
  starter: {
    "/semver.js": SEMVER_COMPLETO,
    "/rangos.js": RANGOS_COMPLETO,
    "/ci.js": `import { satisface } from "./rangos";

export function npmCi(textoJson, lock, opciones = {}) {
  return [];
}
`,
  },
  tests: {
    "/ci.test.js": `import { npmCi } from "./ci";

const texto = JSON.stringify({
  dependencies: { react: "^18.2.0" },
  devDependencies: { vitest: "^1.0.0" },
});

const lock = () => ({
  paquetes: {
    react: { version: "18.2.0", dev: false },
    "loose-envify": { version: "1.4.0", dev: false },
    vitest: { version: "1.6.0", dev: true },
    tinypool: { version: "0.8.4", dev: true },
  },
});

describe("npmCi", () => {
  test("instala exactamente lo que dice el lockfile, ordenado", () => {
    expect(npmCi(texto, lock())).toEqual([
      "loose-envify@1.4.0",
      "react@18.2.0",
      "tinypool@0.8.4",
      "vitest@1.6.0",
    ]);
  });

  test("omitirDev se salta lo marcado como dev", () => {
    expect(npmCi(texto, lock(), { omitirDev: true })).toEqual(["loose-envify@1.4.0", "react@18.2.0"]);
  });

  test("sin lockfile falla", () => {
    expect(() => npmCi(texto, undefined)).toThrow(/lock/i);
    expect(() => npmCi(texto, null)).toThrow();
  });

  test("falla si el package.json pide un paquete que el lockfile no tiene", () => {
    const l = lock();
    delete l.paquetes.vitest;
    expect(() => npmCi(texto, l)).toThrow(/vitest/);
  });

  test("falla si la versión bloqueada ya no cumple el rango", () => {
    const l = lock();
    l.paquetes.react.version = "17.0.2";
    expect(() => npmCi(texto, l)).toThrow(/react/);
  });

  test("una versión bloqueada vieja pero dentro del rango se respeta", () => {
    const l = lock();
    l.paquetes.react.version = "18.2.0";
    const instalado = npmCi(JSON.stringify({ dependencies: { react: "^18.0.0" } }), l);
    expect(instalado).toContain("react@18.2.0");
  });

  test("no modifica el lockfile", () => {
    const l = lock();
    const antes = JSON.stringify(l);
    npmCi(texto, l, { omitirDev: true });
    expect(JSON.stringify(l)).toBe(antes);
  });
});
`,
  },
  solution: {
    "/semver.js": SEMVER_COMPLETO,
    "/rangos.js": RANGOS_COMPLETO,
    "/ci.js": `import { satisface } from "./rangos";

export function npmCi(textoJson, lock, opciones = {}) {
  if (!lock || !lock.paquetes) throw new Error("npm ci necesita un package-lock.json");
  const pkg = JSON.parse(textoJson);
  const pedidas = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const [nombre, rango] of Object.entries(pedidas)) {
    const entrada = lock.paquetes[nombre];
    if (!entrada || !satisface(entrada.version, rango)) {
      throw new Error("package.json y el lockfile no coinciden: " + nombre);
    }
  }
  return Object.entries(lock.paquetes)
    .filter(([, entrada]) => !(opciones.omitirDev && entrada.dev))
    .map(([nombre, entrada]) => nombre + "@" + entrada.version)
    .sort();
}
`,
  },
  hints: [
    "Primero valida: lockfile presente y cada dependencia pedida cubierta por el lockfile. Solo entonces calcula el resultado.",
    "Junta dependencies y devDependencies con spread y recórrelas con Object.entries; usa satisface(versiónBloqueada, rango).",
    "El resultado sale del lockfile, no del package.json: map a `nombre@versión`, filtra dev si hace falta y ordena.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [semver, rangos, informe, ci];
