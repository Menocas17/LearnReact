import type { ExerciseDef } from "@/content/types";

const arbol: ExerciseDef = {
  id: "tools-tree-shaking-grafo",
  title: "Un bundler de juguete: tree shaking sobre un grafo de módulos",
  language: "ts",
  concepts: ["tools.vite"],
  instructions:
    "Un bundler real analiza código fuente; aquí modelas solo la decisión de qué entra en el paquete, con un grafo ya construido (es una simplificación). Cada módulo es { imports: string[], exports: Record<string, string[]>, sideEffects?: boolean }: `imports` son las rutas que importa, y `exports` asocia cada export con las referencias que usa por dentro, con la forma \"ruta#nombre\" (p. ej. \"./fecha#formatear\"). Implementa treeShake(grafo, entrada), que devuelve { modulos, usados, descartados }. (1) Todos los exports de la entrada están usados. (2) Un export usado marca como usadas, de forma transitiva, las referencias que declara (cuidado con los ciclos). (3) Entra en el paquete la entrada, todo módulo con algún export usado y, además, todo módulo con efectos secundarios (`sideEffects` distinto de false: es el valor por defecto) que importe un módulo incluido, de forma transitiva: su código se ejecuta al importarlo aunque no se use ninguno de sus exports. Un módulo con `sideEffects: false` sin exports usados se descarta aunque alguien lo importe. (4) `modulos` son las rutas incluidas ordenadas alfabéticamente; `usados` y `descartados` asocian cada módulo incluido con sus exports usados / no usados (ordenados alfabéticamente). (5) Una referencia a un módulo o export que no existe lanza Error(`Referencia inválida: ${ref}`) y una entrada inexistente lanza Error(`Entrada inexistente: ${entrada}`).",
  starter: {
    "/arbol.ts": `export type Modulo = {
  imports: string[];
  exports: Record<string, string[]>;
  sideEffects?: boolean;
};

export type Resultado = {
  modulos: string[];
  usados: Record<string, string[]>;
  descartados: Record<string, string[]>;
};

export function treeShake(grafo: Record<string, Modulo>, entrada: string): Resultado {
  // Por ahora no se incluye nada
  return { modulos: [], usados: {}, descartados: {} };
}
`,
  },
  tests: {
    "/arbol.test.ts": `import { treeShake, type Modulo } from "./arbol";

const grafo: Record<string, Modulo> = {
  "./main": { imports: ["./fecha", "./iconos"], exports: { App: ["./fecha#formatear", "./iconos#Casa"] } },
  "./fecha": {
    imports: ["./utiles"],
    sideEffects: false,
    exports: { formatear: ["./utiles#pad"], parsear: ["./utiles#pad"], diferencia: [] },
  },
  "./utiles": { imports: [], sideEffects: false, exports: { pad: [], capitalizar: [], unico: [] } },
  "./iconos": { imports: [], sideEffects: false, exports: { Casa: [], Lupa: [], Reloj: [] } },
  "./analitica": { imports: [], exports: { track: [] } },
};

describe("treeShake", () => {
  test("incluye solo lo alcanzable desde los exports usados", () => {
    const r = treeShake(grafo, "./main");
    expect(r.modulos).toEqual(["./fecha", "./iconos", "./main", "./utiles"]);
  });

  test("distingue exports usados y descartados por módulo", () => {
    const r = treeShake(grafo, "./main");
    expect(r.usados).toEqual({
      "./fecha": ["formatear"],
      "./iconos": ["Casa"],
      "./main": ["App"],
      "./utiles": ["pad"],
    });
    expect(r.descartados).toEqual({
      "./fecha": ["diferencia", "parsear"],
      "./iconos": ["Lupa", "Reloj"],
      "./main": [],
      "./utiles": ["capitalizar", "unico"],
    });
  });

  test("un módulo con efectos secundarios importado se conserva aunque no se use nada", () => {
    const g: Record<string, Modulo> = {
      "./main": { imports: ["./analitica"], exports: { x: [] } },
      "./analitica": { imports: [], exports: { track: [] } },
    };
    const r = treeShake(g, "./main");
    expect(r.modulos).toEqual(["./analitica", "./main"]);
    expect(r.usados["./analitica"]).toEqual([]);
    expect(r.descartados["./analitica"]).toEqual(["track"]);
  });

  test("con sideEffects: false y sin exports usados se descarta aunque lo importen", () => {
    const g: Record<string, Modulo> = {
      "./main": { imports: ["./analitica"], exports: { x: [] } },
      "./analitica": { imports: [], sideEffects: false, exports: { track: [] } },
    };
    expect(treeShake(g, "./main").modulos).toEqual(["./main"]);
  });

  test("los efectos secundarios se propagan por los imports del módulo conservado", () => {
    const g: Record<string, Modulo> = {
      "./main": { imports: ["./a"], exports: { x: [] } },
      "./a": { imports: ["./b", "./c"], exports: {} },
      "./b": { imports: [], exports: { f: [] } },
      "./c": { imports: [], sideEffects: false, exports: { g: [] } },
    };
    expect(treeShake(g, "./main").modulos).toEqual(["./a", "./b", "./main"]);
  });

  test("un módulo con efectos que nadie importa no entra", () => {
    const g: Record<string, Modulo> = {
      "./main": { imports: [], exports: { x: [] } },
      "./suelto": { imports: [], exports: { y: [] } },
    };
    expect(treeShake(g, "./main").modulos).toEqual(["./main"]);
  });

  test("tolera ciclos entre referencias", () => {
    const g: Record<string, Modulo> = {
      "./main": { imports: ["./a", "./b"], exports: { x: ["./a#f"] } },
      "./a": { imports: ["./b"], sideEffects: false, exports: { f: ["./b#g"], h: [] } },
      "./b": { imports: ["./a"], sideEffects: false, exports: { g: ["./a#f"] } },
    };
    const r = treeShake(g, "./main");
    expect(r.usados["./a"]).toEqual(["f"]);
    expect(r.usados["./b"]).toEqual(["g"]);
    expect(r.descartados["./a"]).toEqual(["h"]);
  });

  test("referencias o entradas inexistentes lanzan error", () => {
    const g: Record<string, Modulo> = { "./main": { imports: [], exports: { x: ["./nada#y"] } } };
    expect(() => treeShake(g, "./main")).toThrow("Referencia inválida: ./nada#y");
    const g2: Record<string, Modulo> = { "./main": { imports: [], exports: { x: ["./main#nope"] } } };
    expect(() => treeShake(g2, "./main")).toThrow("Referencia inválida: ./main#nope");
    expect(() => treeShake(g, "./otra")).toThrow("Entrada inexistente: ./otra");
  });
});
`,
  },
  solution: {
    "/arbol.ts": `export type Modulo = {
  imports: string[];
  exports: Record<string, string[]>;
  sideEffects?: boolean;
};

export type Resultado = {
  modulos: string[];
  usados: Record<string, string[]>;
  descartados: Record<string, string[]>;
};

export function treeShake(grafo: Record<string, Modulo>, entrada: string): Resultado {
  if (!Object.hasOwn(grafo, entrada)) throw new Error(\`Entrada inexistente: \${entrada}\`);

  const usados = new Map<string, Set<string>>();
  const pendientes: string[] = Object.keys(grafo[entrada].exports).map((n) => \`\${entrada}#\${n}\`);
  while (pendientes.length > 0) {
    const ref = pendientes.pop()!;
    const [ruta, nombre] = ref.split("#");
    const modulo = Object.hasOwn(grafo, ruta) ? grafo[ruta] : undefined;
    if (!modulo || !Object.hasOwn(modulo.exports, nombre)) throw new Error(\`Referencia inválida: \${ref}\`);
    const set = usados.get(ruta) ?? new Set<string>();
    usados.set(ruta, set);
    if (set.has(nombre)) continue;
    set.add(nombre);
    pendientes.push(...modulo.exports[nombre]);
  }

  const incluidos = new Set<string>([entrada, ...usados.keys()]);
  const cola = [...incluidos];
  while (cola.length > 0) {
    const ruta = cola.pop()!;
    for (const importado of grafo[ruta].imports) {
      const m = grafo[importado];
      if (!m || incluidos.has(importado)) continue;
      if (m.sideEffects !== false) {
        incluidos.add(importado);
        cola.push(importado);
      }
    }
  }

  const modulos = [...incluidos].sort();
  const resultado: Resultado = { modulos, usados: {}, descartados: {} };
  for (const ruta of modulos) {
    const u = usados.get(ruta) ?? new Set<string>();
    const todos = Object.keys(grafo[ruta].exports);
    resultado.usados[ruta] = todos.filter((n) => u.has(n)).sort();
    resultado.descartados[ruta] = todos.filter((n) => !u.has(n)).sort();
  }
  return resultado;
}
`,
  },
  hints: [
    "Primero calcula los exports usados con una pila de referencias y un conjunto de visitados; después decide qué módulos entran.",
    "Los módulos con efectos entran si los importa uno ya incluido: repite hasta que no entre ninguno nuevo.",
  ],
};

const config: ExerciseDef = {
  id: "tools-eslint-resolver-config",
  title: "Resolver una flat config de ESLint (versión simplificada)",
  language: "ts",
  concepts: ["tools.eslint-prettier"],
  instructions:
    "ESLint 9 usa «flat config»: un array de objetos que se aplican a cada archivo en orden y los últimos ganan. Aquí modelas una versión simplificada (no es ESLint real: sin plugins ni lenguajes). Implementa resolverConfig(config, archivo), que devuelve las reglas efectivas para ese archivo o null si no se analiza. Reglas del modelo: (1) un objeto con SOLO `ignores` es global: si algún patrón casa con el archivo, devuelve null, esté donde esté en el array. (2) Un objeto no global se aplica al archivo si no tiene `files` o algún patrón de `files` casa, y ningún patrón de su propio `ignores` casa. (3) Si ningún objeto que declare `files` se aplica al archivo, devuelve null (nadie lo cubre). (4) Los objetos aplicables se fusionan en orden; una regla posterior sustituye a la anterior. Cada regla es una severidad (\"off\"/0, \"warn\"/1, \"error\"/2) o un array [severidad, ...opciones]. Con el array, las opciones sustituyen a las anteriores; con una severidad suelta se conservan las opciones que ya tuviera la regla. (5) Devuelve { [regla]: { severity: \"off\" | \"warn\" | \"error\", options: unknown[] } } con las severidades como texto. El archivo /glob.ts ya trae casa(patron, ruta); no hace falta editarlo.",
  starter: {
    "/glob.ts": `// El asterisco simple casa dentro de un segmento; "doble asterisco y barra" casa cero o más carpetas; "doble asterisco" al final casa todo.
export function casa(patron: string, ruta: string): boolean {
  let re = "";
  for (let i = 0; i < patron.length; i++) {
    const c = patron[i];
    if (c === "*") {
      if (patron[i + 1] === "*") {
        if (patron[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else re += "[^/]*";
    } else re += c.replace(/\\W/g, "\\\\$&");
  }
  return new RegExp("^" + re + "$").test(ruta);
}
`,
    "/config.ts": `import { casa } from "./glob";

export type Severidad = "off" | "warn" | "error" | 0 | 1 | 2;
export type EntradaRegla = Severidad | [Severidad, ...unknown[]];
export type ObjetoConfig = {
  files?: string[];
  ignores?: string[];
  rules?: Record<string, EntradaRegla>;
};
export type ReglaResuelta = { severity: "off" | "warn" | "error"; options: unknown[] };

export function resolverConfig(
  config: ObjetoConfig[],
  archivo: string,
): Record<string, ReglaResuelta> | null {
  // Por ahora ningún archivo se analiza
  void casa;
  return null;
}
`,
  },
  tests: {
    "/config.test.ts": `import { resolverConfig, type ObjetoConfig } from "./config";

describe("resolverConfig", () => {
  const base: ObjetoConfig[] = [
    { files: ["**/*.ts", "**/*.tsx"], rules: { "no-unused-vars": "warn", eqeqeq: ["error", "always"] } },
    { files: ["src/**"], rules: { eqeqeq: "warn" } },
    { files: ["**/*.test.ts"], rules: { "no-unused-vars": 0, "max-lines": ["error", 300, "extra"] } },
  ];

  test("fusiona en orden y normaliza severidades a texto", () => {
    expect(resolverConfig(base, "lib/util.ts")).toEqual({
      "no-unused-vars": { severity: "warn", options: [] },
      eqeqeq: { severity: "error", options: ["always"] },
    });
  });

  test("una severidad suelta posterior conserva las opciones anteriores", () => {
    const r = resolverConfig(base, "src/util.ts")!;
    expect(r.eqeqeq).toEqual({ severity: "warn", options: ["always"] });
  });

  test("las severidades numéricas valen 0, 1 y 2", () => {
    const r = resolverConfig(
      [{ files: ["**/*.ts"], rules: { a: 0, b: 1, c: 2, d: ["warn"] } }],
      "x.ts",
    )!;
    expect(r.a.severity).toBe("off");
    expect(r.b.severity).toBe("warn");
    expect(r.c.severity).toBe("error");
    expect(r.d).toEqual({ severity: "warn", options: [] });
  });

  test("el array sustituye las opciones y las reglas nuevas se añaden", () => {
    const r = resolverConfig(base, "src/a.test.ts")!;
    expect(r["no-unused-vars"]).toEqual({ severity: "off", options: [] });
    expect(r["max-lines"]).toEqual({ severity: "error", options: [300, "extra"] });
  });

  test("un array posterior reemplaza las opciones", () => {
    const r = resolverConfig(
      [{ files: ["**/*.ts"], rules: { q: ["error", "always", { x: 1 }] } }, { rules: { q: ["error", "never"] } }],
      "a.ts",
    )!;
    expect(r.q).toEqual({ severity: "error", options: ["never"] });
  });

  test("un objeto sin files se aplica a cualquier archivo cubierto por otro", () => {
    const r = resolverConfig(
      [{ files: ["**/*.js"], rules: { a: "error" } }, { rules: { b: "warn" } }],
      "src/x.js",
    )!;
    expect(Object.keys(r).sort()).toEqual(["a", "b"]);
  });

  test("ignores globales: devuelven null estén donde estén", () => {
    const antes = [{ ignores: ["dist/**"] }, ...base];
    const despues = [...base, { ignores: ["dist/**"] }];
    expect(resolverConfig(antes, "dist/app.ts")).toBeNull();
    expect(resolverConfig(despues, "dist/app.ts")).toBeNull();
    expect(resolverConfig(despues, "src/app.ts")).not.toBeNull();
  });

  test("ignores dentro de un objeto con reglas solo excluyen a ese objeto", () => {
    const cfg: ObjetoConfig[] = [
      { files: ["**/*.ts"], rules: { a: "error" } },
      { files: ["**/*.ts"], ignores: ["gen/**"], rules: { b: "error" } },
    ];
    expect(Object.keys(resolverConfig(cfg, "gen/x.ts")!)).toEqual(["a"]);
    expect(Object.keys(resolverConfig(cfg, "src/x.ts")!).sort()).toEqual(["a", "b"]);
  });

  test("un archivo que ningún files cubre no se analiza", () => {
    expect(resolverConfig(base, "README.md")).toBeNull();
    expect(resolverConfig([{ rules: { a: "error" } }], "x.ts")).toBeNull();
  });
});
`,
  },
  solution: {
    "/glob.ts": `// El asterisco simple casa dentro de un segmento; "doble asterisco y barra" casa cero o más carpetas; "doble asterisco" al final casa todo.
export function casa(patron: string, ruta: string): boolean {
  let re = "";
  for (let i = 0; i < patron.length; i++) {
    const c = patron[i];
    if (c === "*") {
      if (patron[i + 1] === "*") {
        if (patron[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else re += "[^/]*";
    } else re += c.replace(/\\W/g, "\\\\$&");
  }
  return new RegExp("^" + re + "$").test(ruta);
}
`,
    "/config.ts": `import { casa } from "./glob";

export type Severidad = "off" | "warn" | "error" | 0 | 1 | 2;
export type EntradaRegla = Severidad | [Severidad, ...unknown[]];
export type ObjetoConfig = {
  files?: string[];
  ignores?: string[];
  rules?: Record<string, EntradaRegla>;
};
export type ReglaResuelta = { severity: "off" | "warn" | "error"; options: unknown[] };

const TEXTO: Record<string, ReglaResuelta["severity"]> = {
  off: "off",
  warn: "warn",
  error: "error",
  "0": "off",
  "1": "warn",
  "2": "error",
};

const esGlobal = (o: ObjetoConfig) => o.ignores !== undefined && o.files === undefined && o.rules === undefined;
const algunoCasa = (patrones: string[] | undefined, archivo: string) => (patrones ?? []).some((p) => casa(p, archivo));

export function resolverConfig(
  config: ObjetoConfig[],
  archivo: string,
): Record<string, ReglaResuelta> | null {
  if (config.some((o) => esGlobal(o) && algunoCasa(o.ignores, archivo))) return null;

  const resultado: Record<string, ReglaResuelta> = {};
  let cubierto = false;
  for (const objeto of config) {
    if (esGlobal(objeto)) continue;
    if (objeto.files && !algunoCasa(objeto.files, archivo)) continue;
    if (algunoCasa(objeto.ignores, archivo)) continue;
    if (objeto.files) cubierto = true;
    for (const [regla, entrada] of Object.entries(objeto.rules ?? {})) {
      const [sev, ...opciones] = Array.isArray(entrada) ? entrada : [entrada];
      const severity = TEXTO[String(sev)];
      const previas = resultado[regla]?.options ?? [];
      resultado[regla] = { severity, options: Array.isArray(entrada) ? opciones : previas };
    }
  }
  return cubierto ? resultado : null;
}
`,
  },
  hints: [
    "Recorre el array una vez: salta los objetos globales y los que no aplican, y fusiona los demás regla a regla.",
    "Una severidad suelta no borra las opciones: mira lo que ya había en el resultado.",
  ],
};

const imports: ExerciseDef = {
  id: "tools-ordenar-imports",
  title: "Un reordenador de imports (lo que automatiza una regla de lint)",
  language: "ts",
  concepts: ["tools.eslint-prettier"],
  instructions:
    "Muchos equipos automatizan el orden de los imports con una regla o un plugin. Implementa ordenarImports(fuente) con una versión mínima: solo reconoce imports de una línea (`import x from \"a\";`, `import { x } from 'a'`, `import \"a\";`). El bloque de imports es el conjunto de líneas del principio que son imports o están en blanco; en cuanto aparece otra línea (código o comentario) termina el bloque y el resto no se toca. Dentro del bloque: (1) los imports de efecto (`import \"./x.css\"`, sin `from`) van primero, en su orden original y sin reordenar, porque su orden puede importar. (2) Después, tres grupos separados por UNA línea en blanco: paquetes externos (el especificador no empieza por `.` ni por `@/`), alias del proyecto (`@/…`) y rutas relativas (`./…` o `../…`). (3) Dentro de cada grupo se ordena por especificador, comparando con `<` (orden de unidades de código); los empates conservan el orden original. (4) Los grupos que queden vacíos no dejan hueco. (5) Tras el bloque va una línea en blanco y el resto del código tal cual. Si no hay imports al principio, devuelve la fuente sin cambios. Debe ser idempotente.",
  starter: {
    "/imports.ts": `export function ordenarImports(fuente: string): string {
  // Por ahora devuelve la fuente tal cual
  return fuente;
}
`,
  },
  tests: {
    "/imports.test.ts": `import { ordenarImports } from "./imports";

const desordenado = [
  'import { Boton } from "./boton";',
  'import { useState } from "zod";',
  'import { cn } from "@/lib/cn";',
  'import Link from "next/link";',
  'import { api } from "../api";',
  "",
  "export function App() {}",
  "",
].join("\\n");

const ordenado = [
  'import Link from "next/link";',
  'import { useState } from "zod";',
  "",
  'import { cn } from "@/lib/cn";',
  "",
  'import { api } from "../api";',
  'import { Boton } from "./boton";',
  "",
  "export function App() {}",
  "",
].join("\\n");

describe("ordenarImports", () => {
  test("agrupa externos, alias y relativos y ordena cada grupo", () => {
    expect(ordenarImports(desordenado)).toBe(ordenado);
  });

  test("es idempotente", () => {
    expect(ordenarImports(ordenado)).toBe(ordenado);
    expect(ordenarImports(ordenarImports(desordenado))).toBe(ordenado);
  });

  test("los imports de efecto van primero y conservan su orden", () => {
    const fuente = ['import "./z.css";', 'import "./a.css";', 'import x from "b";', "", "x();", ""].join("\\n");
    const esperado = ['import "./z.css";', 'import "./a.css";', "", 'import x from "b";', "", "x();", ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(esperado);
    expect(ordenarImports(['import x from "b";', 'import "./z.css";', 'import "./a.css";', "", "x();", ""].join("\\n"))).toBe(esperado);
  });

  test("admite comillas simples y punto y coma opcional", () => {
    const fuente = ["import b from './b'", "import a from 'a';", "", "a(b);", ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(["import a from 'a';", "", "import b from './b'", "", "a(b);", ""].join("\\n"));
  });

  test("los grupos vacíos no dejan huecos", () => {
    const fuente = ['import b from "./b";', 'import a from "./a";', "", "export {};", ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(['import a from "./a";', 'import b from "./b";', "", "export {};", ""].join("\\n"));
  });

  test("el orden es por especificador, no por lo que se importa, y los empates son estables", () => {
    const fuente = ['import { z } from "m";', 'import { a } from "m";', 'import { y } from "k";', "", "z(a, y);", ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(['import { y } from "k";', 'import { z } from "m";', 'import { a } from "m";', "", "z(a, y);", ""].join("\\n"));
  });

  test("compara con < (unidades de código): las mayúsculas van antes que las minúsculas", () => {
    const fuente = ['import a from "alfa";', 'import z from "Zeta";', "", "a(z);", ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(['import z from "Zeta";', 'import a from "alfa";', "", "a(z);", ""].join("\\n"));
  });

  test("un comentario o código corta el bloque: lo que va después no se toca", () => {
    const fuente = ['import b from "b";', 'import a from "a";', "// aquí cambia", 'import z from "z";', 'import c from "c";', ""].join("\\n");
    expect(ordenarImports(fuente)).toBe(
      ['import a from "a";', 'import b from "b";', "", "// aquí cambia", 'import z from "z";', 'import c from "c";', ""].join("\\n"),
    );
  });

  test("sin imports al principio devuelve la fuente igual", () => {
    expect(ordenarImports("const a = 1;\\n")).toBe("const a = 1;\\n");
    expect(ordenarImports("")).toBe("");
  });

  test("un archivo que solo tiene imports termina con un salto de línea", () => {
    expect(ordenarImports('import b from "./b";\\nimport a from "a";\\n')).toBe('import a from "a";\\n\\nimport b from "./b";\\n');
  });
});
`,
  },
  solution: {
    "/imports.ts": `const CON_FROM = /^import\\s.*\\sfrom\\s+["']([^"']+)["'];?\\s*$/;
const EFECTO = /^import\\s+["']([^"']+)["'];?\\s*$/;

export function ordenarImports(fuente: string): string {
  const lineas = fuente.split("\\n");
  const efectos: string[] = [];
  const grupos: { linea: string; spec: string }[][] = [[], [], []];
  let fin = 0;
  let hayImports = false;
  while (fin < lineas.length) {
    const linea = lineas[fin];
    if (linea.trim() === "") {
      fin++;
      continue;
    }
    const conFrom = CON_FROM.exec(linea);
    const efecto = conFrom ? null : EFECTO.exec(linea);
    if (!conFrom && !efecto) break;
    hayImports = true;
    if (efecto) efectos.push(linea);
    else {
      const spec = conFrom![1];
      const g = spec.startsWith(".") ? 2 : spec.startsWith("@/") ? 1 : 0;
      grupos[g].push({ linea, spec });
    }
    fin++;
  }
  if (!hayImports) return fuente;

  const bloques: string[] = [];
  if (efectos.length > 0) bloques.push(efectos.join("\\n"));
  for (const grupo of grupos) {
    if (grupo.length === 0) continue;
    const ordenado = grupo
      .map((item, i) => ({ ...item, i }))
      .sort((a, b) => (a.spec < b.spec ? -1 : a.spec > b.spec ? 1 : a.i - b.i));
    bloques.push(ordenado.map((x) => x.linea).join("\\n"));
  }
  const resto = lineas.slice(fin).join("\\n");
  return bloques.join("\\n\\n") + (resto === "" ? "\\n" : "\\n\\n" + resto);
}
`,
  },
  hints: [
    "Recorre las líneas del principio hasta la primera que no sea import ni esté en blanco.",
    "Array.prototype.sort es estable en los motores actuales, pero comparar con < y guardar el índice original lo hace explícito.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [arbol, config, imports];
