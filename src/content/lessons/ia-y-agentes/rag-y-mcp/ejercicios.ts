import type { ExerciseDef } from "@/content/types";

/** E1 (ai.rag): trocear un documento en fragmentos con solape. */
const chunking: ExerciseDef = {
  id: "rag-chunking-con-solape",
  title: "Trocear documentos con solape",
  concepts: ["ai.rag"],
  instructions:
    "Implementa chunkWords(texto, { size, overlap = 0 }), que parte un texto en fragmentos de como máximo `size` palabras. Cada fragmento empieza `size - overlap` palabras después del anterior, de modo que fragmentos contiguos comparten `overlap` palabras. Devuelve objetos { index, start, text }: `index` es la posición del fragmento (0, 1, 2…), `start` la posición de su primera palabra en el texto y `text` sus palabras unidas por un espacio. Las palabras se separan por cualquier espacio en blanco (espacios, tabuladores, saltos de línea). Reglas: un texto vacío o solo con espacios da []; en cuanto un fragmento llega hasta la última palabra se termina (no se genera un último fragmento que ya esté contenido en el anterior); si `size` no es un entero mayor que 0, o `overlap` no es un entero entre 0 y `size - 1`, lanza un Error. Es una versión simplificada que cuenta palabras: los sistemas reales suelen medir tokens.",
  starter: {
    "/chunk.js": `export function chunkWords(texto, { size, overlap = 0 }) {
  // Por ahora todo el texto es un único fragmento
  return [{ index: 0, start: 0, text: texto }];
}
`,
  },
  tests: {
    "/chunk.test.js": `import { chunkWords } from "./chunk";

describe("chunkWords", () => {
  test("fragmentos con solape: comparten las palabras del borde", () => {
    const r = chunkWords("a b c d e f g", { size: 3, overlap: 1 });
    expect(r.map((c) => c.text)).toEqual(["a b c", "c d e", "e f g"]);
    expect(r.map((c) => c.start)).toEqual([0, 2, 4]);
    expect(r.map((c) => c.index)).toEqual([0, 1, 2]);
  });

  test("sin solape (valor por defecto) los fragmentos no se tocan", () => {
    const r = chunkWords("a b c d e f g", { size: 3 });
    expect(r.map((c) => c.text)).toEqual(["a b c", "d e f", "g"]);
  });

  test("no genera un fragmento final contenido en el anterior", () => {
    const r = chunkWords("a b c d e", { size: 3, overlap: 1 });
    expect(r.map((c) => c.text)).toEqual(["a b c", "c d e"]);
    expect(chunkWords("a b c", { size: 3, overlap: 1 })).toEqual([{ index: 0, start: 0, text: "a b c" }]);
  });

  test("un texto más corto que size es un solo fragmento", () => {
    expect(chunkWords("hola mundo", { size: 10, overlap: 2 })).toEqual([{ index: 0, start: 0, text: "hola mundo" }]);
  });

  test("normaliza espacios, tabuladores y saltos de línea", () => {
    const r = chunkWords("  uno\\n\\ndos\\ttres   cuatro ", { size: 2, overlap: 0 });
    expect(r.map((c) => c.text)).toEqual(["uno dos", "tres cuatro"]);
  });

  test("texto vacío o en blanco: ningún fragmento", () => {
    expect(chunkWords("", { size: 3 })).toEqual([]);
    expect(chunkWords("   \\n ", { size: 3, overlap: 1 })).toEqual([]);
  });

  test("parámetros inválidos lanzan un Error", () => {
    expect(() => chunkWords("a b c", { size: 0 })).toThrow();
    expect(() => chunkWords("a b c", { size: 2.5 })).toThrow();
    expect(() => chunkWords("a b c", { size: 3, overlap: 3 })).toThrow();
    expect(() => chunkWords("a b c", { size: 3, overlap: 5 })).toThrow();
    expect(() => chunkWords("a b c", { size: 3, overlap: -1 })).toThrow();
    expect(() => chunkWords("a b c d", { size: 3, overlap: 1.5 })).toThrow();
  });

  test("cada palabra del texto aparece en algún fragmento", () => {
    const texto = Array.from({ length: 23 }, (_, i) => "w" + i).join(" ");
    const r = chunkWords(texto, { size: 5, overlap: 2 });
    const vistas = new Set(r.flatMap((c) => c.text.split(" ")));
    expect(vistas.size).toBe(23);
    expect(r.every((c) => c.text.split(" ").length <= 5)).toBe(true);
  });
});
`,
  },
  solution: {
    "/chunk.js": `export function chunkWords(texto, { size, overlap = 0 }) {
  if (!Number.isInteger(size) || size <= 0) throw new Error("size debe ser un entero mayor que 0");
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= size) {
    throw new Error("overlap debe ser un entero entre 0 y size - 1");
  }
  const palabras = texto.split(/\\s+/).filter(Boolean);
  const trozos = [];
  for (let start = 0; start < palabras.length; start += size - overlap) {
    trozos.push({ index: trozos.length, start, text: palabras.slice(start, start + size).join(" ") });
    if (start + size >= palabras.length) break;
  }
  return trozos;
}
`,
  },
  hints: [
    "El paso entre inicios es size - overlap. Valida los parámetros antes de mirar el texto.",
    "Después de añadir un fragmento, si start + size ya cubre todas las palabras, sal del bucle.",
  ],
};

/** E2 (ai.rag): coseno, búsqueda de los k mejores, contexto numerado y comprobación de citas. */
const busqueda: ExerciseDef = {
  id: "rag-busqueda-y-citas",
  title: "Buscar los k fragmentos más cercanos y comprobar las citas",
  language: "ts",
  concepts: ["ai.rag"],
  instructions:
    "En /rag.ts implementa cuatro funciones. (1) coseno(a, b): similitud coseno de dos vectores; lanza un Error si tienen longitud distinta y devuelve NaN si alguno es el vector cero. (2) buscar(consulta, indice, { k, minimo }): puntúa cada fragmento del índice con coseno y devuelve como máximo k resultados { fragmento, score } con score >= minimo, del más al menos parecido (los fragmentos con score NaN se descartan). (3) contextoConFuentes(resultados): una línea por resultado con el formato `[n] fuente: texto`, con n empezando en 1 y las líneas unidas por \\n; si no hay resultados devuelve exactamente `(sin fuentes)`. (4) citasInvalidas(respuesta, total): busca las citas con forma [n] (n entero con dígitos) en la respuesta y devuelve, sin repetidos y de menor a mayor, las que no apuntan a una fuente existente (n < 1 o n > total). Es un modelo mínimo con vectores dados a mano: los embeddings reales los produce un modelo.",
  starter: {
    "/rag.ts": `export type Vector = number[];
export type Fragmento = { id: string; fuente: string; texto: string; vector: Vector };
export type Resultado = { fragmento: Fragmento; score: number };

export function coseno(a: Vector, b: Vector): number {
  // Producto escalar a secas: aún no divide por las normas
  return a.reduce((suma, x, i) => suma + x * b[i], 0);
}

export function buscar(consulta: Vector, indice: Fragmento[], opciones: { k: number; minimo: number }): Resultado[] {
  return [];
}

export function contextoConFuentes(resultados: Resultado[]): string {
  return "";
}

export function citasInvalidas(respuesta: string, total: number): number[] {
  return [];
}
`,
  },
  tests: {
    "/rag.test.ts": `import { buscar, citasInvalidas, contextoConFuentes, coseno, type Fragmento } from "./rag";

const frag = (id: string, vector: number[]): Fragmento => ({ id, fuente: id + ".md", texto: "texto de " + id, vector });

describe("coseno", () => {
  test("no depende de la longitud de los vectores", () => {
    expect(coseno([1, 0], [2, 0])).toBeCloseTo(1, 10);
    expect(coseno([1, 0], [1, 1])).toBeCloseTo(Math.SQRT1_2, 10);
    expect(coseno([1, 0], [0, 1])).toBeCloseTo(0, 10);
    expect(coseno([1, 0], [-3, 0])).toBeCloseTo(-1, 10);
  });
  test("dimensiones distintas: error", () => {
    expect(() => coseno([1, 0], [1, 0, 0])).toThrow();
  });
  test("el vector cero no tiene dirección: NaN", () => {
    expect(coseno([0, 0], [1, 0])).toBeNaN();
    expect(coseno([1, 0], [0, 0])).toBeNaN();
  });
});

describe("buscar", () => {
  const indice = [frag("a", [1, 0]), frag("b", [0.6, 0.8]), frag("c", [0, 1]), frag("d", [0, 0])];

  test("ordena de más a menos parecido y respeta k", () => {
    const r = buscar([1, 0.2], indice, { k: 2, minimo: -1 });
    expect(r.map((x) => x.fragmento.id)).toEqual(["a", "b"]);
    expect(r[0].score).toBeGreaterThan(r[1].score);
  });

  test("descarta lo que no llega al mínimo", () => {
    const r = buscar([1, 0.2], indice, { k: 10, minimo: 0.7 });
    expect(r.map((x) => x.fragmento.id)).toEqual(["a", "b"]);
  });

  test("el vector cero del índice nunca se devuelve", () => {
    const r = buscar([1, 1], indice, { k: 10, minimo: -1 });
    expect(r.map((x) => x.fragmento.id)).not.toContain("d");
    expect(r).toHaveLength(3);
  });

  test("sin nada suficientemente parecido, lista vacía", () => {
    expect(buscar([-1, -1], indice, { k: 3, minimo: 0.7 })).toEqual([]);
  });

  test("no modifica el índice", () => {
    const antes = indice.map((f) => f.id).join();
    buscar([0, 1], indice, { k: 4, minimo: -1 });
    expect(indice.map((f) => f.id).join()).toBe(antes);
  });
});

describe("contextoConFuentes", () => {
  test("numera desde 1 con fuente y texto", () => {
    const r = buscar([1, 0], [frag("a", [1, 0]), frag("b", [0.9, 0.1])], { k: 2, minimo: 0 });
    expect(contextoConFuentes(r)).toBe("[1] a.md: texto de a\\n[2] b.md: texto de b");
  });
  test("sin resultados lo dice explícitamente", () => {
    expect(contextoConFuentes([])).toBe("(sin fuentes)");
  });
});

describe("citasInvalidas", () => {
  test("detecta citas a fuentes que no existen", () => {
    expect(citasInvalidas("Son 14 días [1] y se factura a mes vencido [2], más un límite [3].", 2)).toEqual([3]);
  });
  test("el 0 y los números por encima del total son inválidos, sin repetir y ordenados", () => {
    expect(citasInvalidas("x [5] y [0] z [5] w [1] [4]", 3)).toEqual([0, 4, 5]);
  });
  test("ordena numéricamente, no como texto", () => {
    expect(citasInvalidas("[10] [9] [2] [100]", 1)).toEqual([2, 9, 10, 100]);
  });

  test("sin citas o todas válidas: lista vacía", () => {
    expect(citasInvalidas("Sin citas.", 2)).toEqual([]);
    expect(citasInvalidas("Todo bien [1][2].", 2)).toEqual([]);
  });
  test("solo cuentan los corchetes con un número entero", () => {
    expect(citasInvalidas("lista [a] y [1.5] y [] y [2]", 1)).toEqual([2]);
  });
});
`,
  },
  solution: {
    "/rag.ts": `export type Vector = number[];
export type Fragmento = { id: string; fuente: string; texto: string; vector: Vector };
export type Resultado = { fragmento: Fragmento; score: number };

export function coseno(a: Vector, b: Vector): number {
  if (a.length !== b.length) throw new Error(\`dimensiones distintas: \${a.length} y \${b.length}\`);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return NaN;
  return dot / Math.sqrt(na * nb);
}

export function buscar(consulta: Vector, indice: Fragmento[], { k, minimo }: { k: number; minimo: number }): Resultado[] {
  return indice
    .map((fragmento) => ({ fragmento, score: coseno(consulta, fragmento.vector) }))
    .filter((r) => r.score >= minimo)
    .sort((x, y) => y.score - x.score)
    .slice(0, k);
}

export function contextoConFuentes(resultados: Resultado[]): string {
  if (resultados.length === 0) return "(sin fuentes)";
  return resultados.map((r, i) => \`[\${i + 1}] \${r.fragmento.fuente}: \${r.fragmento.texto}\`).join("\\n");
}

export function citasInvalidas(respuesta: string, total: number): number[] {
  const citadas = [...respuesta.matchAll(/\\[(\\d+)\\]/g)].map((m) => Number(m[1]));
  return [...new Set(citadas.filter((n) => n < 1 || n > total))].sort((a, b) => a - b);
}
`,
  },
  hints: [
    "coseno = producto escalar / (norma de a * norma de b). Con el vector cero la división no tiene sentido: devuelve NaN.",
    "NaN >= minimo es false, así que un filter por score >= minimo ya descarta esos fragmentos.",
    "Para las citas usa /\\[(\\d+)\\]/g con matchAll y un Set para quitar repetidos.",
  ],
};

/** E3 (ai.mcp): el protocolo por dentro, simulado: una línea JSON-RPC entra, una línea sale. */
const servidor: ExerciseDef = {
  id: "mcp-servidor-jsonrpc-simulado",
  title: "Un servidor MCP de juguete: JSON-RPC línea a línea",
  language: "ts",
  concepts: ["ai.mcp"],
  instructions:
    "Simplificación: esto NO usa el SDK oficial, solo modela los mensajes que verás en un servidor MCP por stdio. En /servidor.ts implementa crearServidor(herramientas), que devuelve una función manejar(linea) que recibe UNA línea de texto y devuelve la línea de respuesta (o null si no hay que responder). Cada herramienta es { name, description, inputSchema, validar(args): string | null, ejecutar(args): string }. Reglas. (1) Si la línea no es JSON válido, o es una notificación (un mensaje sin `id`), devuelve null. (2) method `tools/list`: respuesta { jsonrpc: '2.0', id, result: { tools: [{ name, description, inputSchema }, …] } } (sin validar ni ejecutar). (3) method `tools/call` con params { name, arguments }: si `name` no existe, respuesta de error JSON-RPC { jsonrpc: '2.0', id, error: { code: -32602, message: `Tool ${name} not found` } }; si `validar(arguments)` devuelve un texto, o si `ejecutar` lanza un Error, NO es un error JSON-RPC: es un resultado { content: [{ type: 'text', text }], isError: true } con ese texto (el mensaje del Error); si todo va bien, result { content: [{ type: 'text', text: <lo que devuelve ejecutar> }] }. (4) Cualquier otro method con id: error { code: -32601, message: 'Method not found' }. Toda respuesta se devuelve como JSON en una sola línea (sin saltos de línea dentro).",
  starter: {
    "/servidor.ts": `export type Herramienta = {
  name: string;
  description: string;
  inputSchema: object;
  validar(args: unknown): string | null;
  ejecutar(args: unknown): string;
};

export function crearServidor(herramientas: Herramienta[]) {
  return function manejar(linea: string): string | null {
    return null;
  };
}
`,
  },
  tests: {
    "/servidor.test.ts": `import { crearServidor, type Herramienta } from "./servidor";

const buscarDocs: Herramienta = {
  name: "buscar_docs",
  description: "Busca en la documentación",
  inputSchema: { type: "object", properties: { consulta: { type: "string" } }, required: ["consulta"] },
  validar: (args) => {
    const a = args as { consulta?: unknown };
    return typeof a?.consulta === "string" && a.consulta.length >= 2 ? null : "consulta: se esperaba un texto de al menos 2 caracteres";
  },
  ejecutar: (args) => {
    const { consulta } = args as { consulta: string };
    if (consulta === "boom") throw new Error("el índice no está disponible");
    return "[reembolsos-v2] 14 días para pedir un reembolso";
  },
};
const manejar = crearServidor([buscarDocs]);
const pedir = (msg: object) => manejar(JSON.stringify(msg));
const parse = (s: string | null) => JSON.parse(s as string);

describe("tools/list", () => {
  test("lista nombre, descripción y esquema; sin las funciones", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(r).toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: { tools: [{ name: "buscar_docs", description: "Busca en la documentación", inputSchema: buscarDocs.inputSchema }] },
    });
  });
});

describe("tools/call", () => {
  test("llamada correcta: un bloque de texto", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "buscar_docs", arguments: { consulta: "reembolso" } } }));
    expect(r).toEqual({ jsonrpc: "2.0", id: 7, result: { content: [{ type: "text", text: "[reembolsos-v2] 14 días para pedir un reembolso" }] } });
  });

  test("argumentos inválidos: resultado con isError, no error de protocolo", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "buscar_docs", arguments: { consulta: 5 } } }));
    expect(r.error).toBeUndefined();
    expect(r.result.isError).toBe(true);
    expect(r.result.content).toEqual([{ type: "text", text: "consulta: se esperaba un texto de al menos 2 caracteres" }]);
  });

  test("si la herramienta lanza, también es un resultado con isError", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "buscar_docs", arguments: { consulta: "boom" } } }));
    expect(r.error).toBeUndefined();
    expect(r.result).toEqual({ content: [{ type: "text", text: "el índice no está disponible" }], isError: true });
  });

  test("una herramienta que no existe sí es un error JSON-RPC", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: "abc", method: "tools/call", params: { name: "borrar_todo", arguments: {} } }));
    expect(r).toEqual({ jsonrpc: "2.0", id: "abc", error: { code: -32602, message: "Tool borrar_todo not found" } });
  });
});

describe("el resto del protocolo", () => {
  test("método desconocido con id: error -32601", () => {
    const r = parse(pedir({ jsonrpc: "2.0", id: 3, method: "no/existe" }));
    expect(r).toEqual({ jsonrpc: "2.0", id: 3, error: { code: -32601, message: "Method not found" } });
  });

  test("las notificaciones (sin id) y las líneas que no son JSON no se responden", () => {
    expect(pedir({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 1 } })).toBeNull();
    expect(manejar("esto no es json")).toBeNull();
  });

  test("cada respuesta cabe en una línea", () => {
    const salida = pedir({ jsonrpc: "2.0", id: 1, method: "tools/list" }) as string;
    expect(salida.includes("\\n")).toBe(false);
  });

  test("conserva el id tal cual (número o texto)", () => {
    expect(parse(pedir({ jsonrpc: "2.0", id: 0, method: "tools/list" })).id).toBe(0);
    expect(parse(pedir({ jsonrpc: "2.0", id: "x-1", method: "tools/list" })).id).toBe("x-1");
  });
});
`,
  },
  solution: {
    "/servidor.ts": `export type Herramienta = {
  name: string;
  description: string;
  inputSchema: object;
  validar(args: unknown): string | null;
  ejecutar(args: unknown): string;
};

type Mensaje = { id?: string | number | null; method?: string; params?: { name?: string; arguments?: unknown } };

export function crearServidor(herramientas: Herramienta[]) {
  return function manejar(linea: string): string | null {
    let msg: Mensaje;
    try {
      msg = JSON.parse(linea);
    } catch {
      return null;
    }
    if (msg === null || typeof msg !== "object" || msg.id === undefined) return null;
    const responder = (cuerpo: object) => JSON.stringify({ jsonrpc: "2.0", id: msg.id, ...cuerpo });

    if (msg.method === "tools/list") {
      return responder({
        result: { tools: herramientas.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) },
      });
    }
    if (msg.method === "tools/call") {
      const nombre = msg.params?.name;
      const herramienta = herramientas.find((h) => h.name === nombre);
      if (!herramienta) return responder({ error: { code: -32602, message: \`Tool \${nombre} not found\` } });
      const args = msg.params?.arguments;
      const fallo = herramienta.validar(args);
      if (fallo !== null) return responder({ result: { content: [{ type: "text", text: fallo }], isError: true } });
      try {
        return responder({ result: { content: [{ type: "text", text: herramienta.ejecutar(args) }] } });
      } catch (e) {
        const text = e instanceof Error ? e.message : String(e);
        return responder({ result: { content: [{ type: "text", text }], isError: true } });
      }
    }
    return responder({ error: { code: -32601, message: "Method not found" } });
  };
}
`,
  },
  hints: [
    "Distingue dos niveles: el protocolo (error JSON-RPC con code) y la herramienta (resultado normal con isError: true).",
    "Una notificación no lleva `id`: msg.id === undefined. Ojo con id 0: es un id válido.",
  ],
};

/** E4 (ai.mcp): tipos de los bloques de contenido de un resultado de herramienta. */
const tipos: ExerciseDef = {
  id: "mcp-tipos-del-resultado",
  title: "Los bloques de contenido de una herramienta, con tipos",
  language: "ts",
  concepts: ["ai.mcp"],
  instructions:
    "Un resultado de herramienta MCP lleva `content`, una lista de bloques; según la documentación, un bloque de texto es { type: 'text', text } y un bloque de imagen es { type: 'image', data, mimeType } (data en base64). En /contenido.ts exporta: el tipo BloqueTexto, el tipo BloqueImagen, el tipo Bloque (unión discriminada por `type` de los dos), el tipo ResultadoHerramienta ({ content: Bloque[]; isError?: boolean }) y la función textoPlano(r), que une con \\n el texto de los bloques de texto e ignora los demás. Debe compilar con strict y sin usar `any`: el compilador tiene que poder estrechar cada bloque por su `type`. Es un modelo propio mínimo (el SDK real define más tipos de bloque: audio, resource, resource_link).",
  starter: {
    "/contenido.ts": `export type Bloque = { type: string; text?: string; data?: string; mimeType?: string };

export type ResultadoHerramienta = { content: Bloque[]; isError?: boolean };

export function textoPlano(r: ResultadoHerramienta): string {
  return r.content.map((b) => b.text).join("\\n");
}
`,
  },
  tests: {
    "/contenido.test.ts": `import { textoPlano, type ResultadoHerramienta } from "./contenido";

test("compila con strict", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("sin any: ni explícito ni implícito", async () => {
  expect(studentFiles()["/contenido.ts"]).not.toMatch(/\\bany\\b/);
  expect(await diagnostics(studentFiles(), { noImplicitAny: true })).toEqual([]);
});

test("un bloque de imagen sin mimeType no se puede construir", async () => {
  const codigo = \`import type { Bloque } from "./contenido";
export const b: Bloque = { type: "image", data: "aGVsbG8=" };\`;
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": codigo });
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
});

test("un bloque de texto con data en vez de text no es válido", async () => {
  const codigo = \`import type { Bloque } from "./contenido";
export const b: Bloque = { type: "text", data: "hola" };\`;
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": codigo });
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
});

test("un type desconocido tampoco", async () => {
  const codigo = \`import type { Bloque } from "./contenido";
export const b: Bloque = { type: "video", url: "x" };\`;
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": codigo });
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
});

test("los bloques correctos sí compilan y text es obligatorio en texto", async () => {
  const bien = \`import type { Bloque, ResultadoHerramienta } from "./contenido";
export const t: Bloque = { type: "text", text: "hola" };
export const i: Bloque = { type: "image", data: "aGVsbG8=", mimeType: "image/png" };
export const r: ResultadoHerramienta = { content: [t, i], isError: false };\`;
  expect(await diagnostics({ ...studentFiles(), "/uso.ts": bien })).toEqual([]);
  const sinTexto = \`import type { BloqueTexto } from "./contenido";
export const t: BloqueTexto = { type: "text" };\`;
  const d = await diagnostics({ ...studentFiles(), "/uso2.ts": sinTexto });
  expect(d.some((x) => x.file === "/uso2.ts")).toBe(true);
});

test("isError es opcional: un resultado correcto no lo lleva", async () => {
  const codigo = \`import type { ResultadoHerramienta } from "./contenido";
export const r: ResultadoHerramienta = { content: [{ type: "text", text: "ok" }] };\`;
  expect(await diagnostics({ ...studentFiles(), "/uso3.ts": codigo })).toEqual([]);
});

test("textoPlano solo junta el texto", () => {
  const r: ResultadoHerramienta = {
    content: [
      { type: "text", text: "uno" },
      { type: "image", data: "aGVsbG8=", mimeType: "image/png" },
      { type: "text", text: "dos" },
    ],
  };
  expect(textoPlano(r)).toBe("uno\\ndos");
  expect(textoPlano({ content: [] })).toBe("");
});
`,
  },
  solution: {
    "/contenido.ts": `export type BloqueTexto = { type: "text"; text: string };
export type BloqueImagen = { type: "image"; data: string; mimeType: string };
export type Bloque = BloqueTexto | BloqueImagen;

export type ResultadoHerramienta = { content: Bloque[]; isError?: boolean };

export function textoPlano(r: ResultadoHerramienta): string {
  const textos: string[] = [];
  for (const b of r.content) {
    if (b.type === "text") textos.push(b.text);
  }
  return textos.join("\\n");
}
`,
  },
  hints: [
    "Usa tipos literales ('text', 'image') en la propiedad type para que sea una unión discriminada.",
    "Dentro de if (b.type === 'text') el compilador ya sabe que b es BloqueTexto y que tiene text: string.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [chunking, busqueda, servidor, tipos];
