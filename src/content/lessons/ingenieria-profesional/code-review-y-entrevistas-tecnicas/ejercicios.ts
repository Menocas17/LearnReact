import type { ExerciseDef } from "@/content/types";

const comentarios: ExerciseDef = {
  id: "review-clasificar-y-decidir",
  title: "Clasificar comentarios de revisión y decidir",
  concepts: ["eng.code-review"],
  instructions:
    "Modela, con código propio y simplificado, las etiquetas de severidad que recomienda la guía de code review de Google (Nit, Optional/Consider, FYI) y la decisión que toma quien revisa. Implementa (1) clasificarComentario(texto): ignora los espacios iniciales y, sin distinguir mayúsculas, devuelve 'nit' si empieza por 'nit:', 'opcional' si empieza por 'optional:', 'opcional:', 'consider:' o 'considera:', 'fyi' si empieza por 'fyi:', y 'bloqueante' en cualquier otro caso (sin etiqueta se asume que hay que atenderlo; 'nitidez' no es 'nit:'). (2) decidirRevision(comentarios), donde cada comentario es { texto, resuelto = false }: ignora los resueltos, cuenta los bloqueantes sin resolver y devuelve { decision, bloqueantes, conComentarios }. decision es 'request-changes' si hay algún bloqueante sin resolver y 'approve' si no; conComentarios es true si, con decision 'approve', quedan comentarios sin resolver no bloqueantes (el «LGTM con comentarios»), y false en cualquier otro caso. Es un modelo didáctico: ninguna plataforma aplica exactamente esta regla.",
  starter: {
    "/revision.js": `export function clasificarComentario(texto) {
  return "bloqueante";
}

export function decidirRevision(comentarios) {
  return { decision: "approve", bloqueantes: 0, conComentarios: false };
}
`,
  },
  tests: {
    "/revision.test.js": `import { clasificarComentario, decidirRevision } from "./revision";

describe("clasificarComentario", () => {
  test("reconoce las etiquetas sin distinguir mayúsculas", () => {
    expect(clasificarComentario("Nit: renombra la variable")).toBe("nit");
    expect(clasificarComentario("NIT: espacios")).toBe("nit");
    expect(clasificarComentario("Optional: extrae esta función")).toBe("opcional");
    expect(clasificarComentario("opcional: otro nombre")).toBe("opcional");
    expect(clasificarComentario("Consider: usar useMemo")).toBe("opcional");
    expect(clasificarComentario("Considera: usar useMemo")).toBe("opcional");
    expect(clasificarComentario("FYI: hay una utilidad parecida")).toBe("fyi");
  });

  test("ignora los espacios iniciales", () => {
    expect(clasificarComentario("   nit: algo")).toBe("nit");
  });

  test("sin etiqueta es bloqueante", () => {
    expect(clasificarComentario("Esto falla con una lista vacía")).toBe("bloqueante");
    expect(clasificarComentario("")).toBe("bloqueante");
  });

  test("la etiqueta debe estar al principio y llevar dos puntos", () => {
    expect(clasificarComentario("nitidez de la imagen")).toBe("bloqueante");
    expect(clasificarComentario("nit sin dos puntos")).toBe("bloqueante");
    expect(clasificarComentario("Esto es un nit: no lo es")).toBe("bloqueante");
  });
});

describe("decidirRevision", () => {
  test("sin comentarios se aprueba", () => {
    expect(decidirRevision([])).toEqual({ decision: "approve", bloqueantes: 0, conComentarios: false });
  });

  test("un bloqueante pide cambios y los cuenta", () => {
    const r = decidirRevision([
      { texto: "Esto rompe con un array vacío" },
      { texto: "Nit: renombra" },
      { texto: "Falta un test para el error" },
    ]);
    expect(r).toEqual({ decision: "request-changes", bloqueantes: 2, conComentarios: false });
  });

  test("solo nits, opcionales y FYI: se aprueba con comentarios", () => {
    const r = decidirRevision([{ texto: "Nit: espacios" }, { texto: "FYI: mira esto" }, { texto: "Optional: extraer" }]);
    expect(r).toEqual({ decision: "approve", bloqueantes: 0, conComentarios: true });
  });

  test("los comentarios resueltos no cuentan", () => {
    const r = decidirRevision([
      { texto: "Esto falla", resuelto: true },
      { texto: "Nit: espacios", resuelto: true },
    ]);
    expect(r).toEqual({ decision: "approve", bloqueantes: 0, conComentarios: false });
  });

  test("mezcla de resueltos y pendientes", () => {
    const r = decidirRevision([
      { texto: "Esto falla", resuelto: true },
      { texto: "Nit: espacios" },
    ]);
    expect(r).toEqual({ decision: "approve", bloqueantes: 0, conComentarios: true });
  });

  test("no modifica el array recibido", () => {
    const entrada = [{ texto: "Falla" }];
    const copia = JSON.stringify(entrada);
    decidirRevision(entrada);
    expect(JSON.stringify(entrada)).toBe(copia);
  });
});
`,
  },
  solution: {
    "/revision.js": `const ETIQUETAS = [
  ["nit:", "nit"],
  ["optional:", "opcional"],
  ["opcional:", "opcional"],
  ["consider:", "opcional"],
  ["considera:", "opcional"],
  ["fyi:", "fyi"],
];

export function clasificarComentario(texto) {
  const t = texto.trimStart().toLowerCase();
  for (const [prefijo, nivel] of ETIQUETAS) {
    if (t.startsWith(prefijo)) return nivel;
  }
  return "bloqueante";
}

export function decidirRevision(comentarios) {
  const pendientes = comentarios.filter((c) => !c.resuelto);
  const niveles = pendientes.map((c) => clasificarComentario(c.texto));
  const bloqueantes = niveles.filter((n) => n === "bloqueante").length;
  if (bloqueantes > 0) return { decision: "request-changes", bloqueantes, conComentarios: false };
  return { decision: "approve", bloqueantes: 0, conComentarios: pendientes.length > 0 };
}
`,
  },
  hints: [
    "Normaliza una vez: texto.trimStart().toLowerCase(), y comprueba cada prefijo con startsWith.",
    "Primero filtra los comentarios resueltos y después clasifica los que quedan.",
    "conComentarios solo tiene sentido cuando se aprueba: si pides cambios, es false.",
  ],
};

const diff: ExerciseDef = {
  id: "review-analizar-diff",
  title: "Analizar un diff: tamaño y tests",
  concepts: ["eng.code-review"],
  instructions:
    "Implementa analizarDiff(texto) para un diff en formato unificado (el de `git diff`). Devuelve { archivos, anadidas, eliminadas, lineas, tamano, sinTests }. Cada archivo empieza en una línea 'diff --git a/<ruta> b/<ruta>' (la ruta es la parte de b/). Dentro de un archivo, solo se cuentan las líneas posteriores a la primera cabecera '@@': las que empiezan por '+' son añadidas y las que empiezan por '-' son eliminadas (cuidado: una línea eliminada cuyo contenido empieza por '-- ' aparece como '--- ' y es una eliminación real; las cabeceras '--- a/...' y '+++ b/...' están antes del primer '@@' y no cuentan). 'anadidas' y 'eliminadas' son los totales de todos los archivos. 'lineas' es el tamaño del cambio: añadidas + eliminadas de cada archivo, salvo que (a) un archivo borrado entero (línea 'deleted file mode') cuenta como UNA línea, como sugiere la guía de Google, y (b) los archivos generados 'pnpm-lock.yaml', 'package-lock.json' y 'yarn.lock' no suman líneas (criterio propio), aunque sí cuentan en 'archivos'. 'tamano' es 'pequeno' si lineas <= 100, 'grande' si lineas >= 1000 y 'mediano' en medio: son las órdenes de magnitud de la guía de Google (100 suele ser razonable y 1000 suele ser demasiado), no una regla estricta. 'sinTests' es true si algún archivo no borrado de código (.js, .jsx, .ts, .tsx) que no sea de test (nombre con '.test.' o '.spec.') ha cambiado y ningún archivo de test ha cambiado.",
  starter: {
    "/diff.js": `export function analizarDiff(texto) {
  return { archivos: 0, anadidas: 0, eliminadas: 0, lineas: 0, tamano: "pequeno", sinTests: false };
}
`,
  },
  tests: {
    "/diff.test.js": `import { analizarDiff } from "./diff";

const archivo = (ruta, cuerpo, extra = "") =>
  "diff --git a/" + ruta + " b/" + ruta + "\\n" + extra + "--- a/" + ruta + "\\n+++ b/" + ruta + "\\n@@ -1,3 +1,3 @@\\n" + cuerpo + "\\n";

const lineas = (prefijo, n) => Array.from({ length: n }, (_, i) => prefijo + "linea " + i).join("\\n");

describe("analizarDiff", () => {
  test("cuenta archivos, añadidas y eliminadas sin contar las cabeceras", () => {
    const d = archivo("src/a.ts", " contexto\\n-viejo\\n+nuevo\\n+otro") + archivo("src/a.test.ts", "+test");
    const r = analizarDiff(d);
    expect(r.archivos).toBe(2);
    expect(r.anadidas).toBe(3);
    expect(r.eliminadas).toBe(1);
    expect(r.lineas).toBe(4);
    expect(r.tamano).toBe("pequeno");
    expect(r.sinTests).toBe(false);
  });

  test("una línea eliminada que empieza por '-- ' (SQL) cuenta como eliminada", () => {
    const d = archivo("db/consulta.sql", "--- comentario sql\\n+-- comentario nuevo");
    const r = analizarDiff(d);
    expect(r.eliminadas).toBe(1);
    expect(r.anadidas).toBe(1);
  });

  test("un archivo borrado entero cuenta como una línea", () => {
    const borrado =
      "diff --git a/src/viejo.ts b/src/viejo.ts\\ndeleted file mode 100644\\n--- a/src/viejo.ts\\n+++ /dev/null\\n@@ -1,500 +0,0 @@\\n" +
      lineas("-", 500) + "\\n";
    const r = analizarDiff(borrado);
    expect(r.eliminadas).toBe(500);
    expect(r.lineas).toBe(1);
    expect(r.tamano).toBe("pequeno");
    expect(r.sinTests).toBe(false);
  });

  test("los lockfiles cuentan como archivos pero no como líneas", () => {
    const d = archivo("pnpm-lock.yaml", lineas("+", 800)) + archivo("src/b.ts", "+x") + archivo("src/b.test.ts", "+y");
    const r = analizarDiff(d);
    expect(r.archivos).toBe(3);
    expect(r.anadidas).toBe(802);
    expect(r.lineas).toBe(2);
  });

  test("los umbrales, contando la línea del test: hasta 100 es pequeño y desde 1000 es grande", () => {
    const con = (n) => archivo("src/a.ts", lineas("+", n)) + archivo("src/a.test.ts", "+t");
    expect(analizarDiff(con(99)).tamano).toBe("pequeno");
    expect(analizarDiff(con(100)).tamano).toBe("mediano");
    expect(analizarDiff(con(998)).tamano).toBe("mediano");
    expect(analizarDiff(con(999)).tamano).toBe("grande");
  });

  test("sinTests: código cambiado sin ningún test", () => {
    expect(analizarDiff(archivo("src/a.tsx", "+x")).sinTests).toBe(true);
    expect(analizarDiff(archivo("src/a.tsx", "+x") + archivo("src/b.spec.ts", "+y")).sinTests).toBe(false);
  });

  test("sinTests: documentación y estilos no exigen tests", () => {
    expect(analizarDiff(archivo("README.md", "+texto") + archivo("src/estilos.css", "+a")).sinTests).toBe(false);
  });

  test("un diff vacío", () => {
    expect(analizarDiff("")).toEqual({ archivos: 0, anadidas: 0, eliminadas: 0, lineas: 0, tamano: "pequeno", sinTests: false });
  });
});
`,
  },
  solution: {
    "/diff.js": `const GENERADOS = new Set(["pnpm-lock.yaml", "package-lock.json", "yarn.lock"]);
const esTest = (ruta) => /\\.(test|spec)\\./.test(ruta);
const esCodigo = (ruta) => /\\.(js|jsx|ts|tsx)$/.test(ruta);

export function analizarDiff(texto) {
  const archivos = [];
  let actual = null;
  let enHunk = false;
  for (const linea of texto.split("\\n")) {
    if (linea.startsWith("diff --git ")) {
      const ruta = linea.slice(linea.lastIndexOf(" b/") + 3);
      actual = { ruta, anadidas: 0, eliminadas: 0, borrado: false };
      archivos.push(actual);
      enHunk = false;
    } else if (!actual) {
      continue;
    } else if (!enHunk) {
      if (linea.startsWith("deleted file mode")) actual.borrado = true;
      else if (linea.startsWith("@@")) enHunk = true;
    } else if (linea.startsWith("+")) {
      actual.anadidas++;
    } else if (linea.startsWith("-")) {
      actual.eliminadas++;
    }
  }

  let anadidas = 0;
  let eliminadas = 0;
  let lineas = 0;
  for (const a of archivos) {
    anadidas += a.anadidas;
    eliminadas += a.eliminadas;
    const nombre = a.ruta.split("/").pop();
    if (GENERADOS.has(nombre)) continue;
    lineas += a.borrado ? 1 : a.anadidas + a.eliminadas;
  }
  const tamano = lineas <= 100 ? "pequeno" : lineas >= 1000 ? "grande" : "mediano";
  const vivos = archivos.filter((a) => !a.borrado);
  const hayTests = vivos.some((a) => esTest(a.ruta));
  const hayCodigo = vivos.some((a) => esCodigo(a.ruta) && !esTest(a.ruta));
  return { archivos: archivos.length, anadidas, eliminadas, lineas, tamano, sinTests: hayCodigo && !hayTests };
}
`,
  },
  hints: [
    "Recorre el texto línea a línea con un pequeño estado: archivo actual y si ya has visto su primer '@@'.",
    "Antes del primer '@@' solo buscas 'deleted file mode'; después, cada línea que empieza por '+' o '-' es contenido, aunque empiece por '+++' o '---'.",
    "Calcula 'lineas' al final: borrado = 1, lockfile = 0, resto = añadidas + eliminadas. Los umbrales de tamaño se aplican a ese valor.",
  ],
};

const arbol: ExerciseDef = {
  id: "entrevista-arbol-de-comentarios",
  title: "Live coding: de lista plana a árbol de comentarios",
  concepts: ["eng.entrevistas"],
  instructions:
    "Un problema típico de live coding en frontend. Dada una lista plana de comentarios { id, padreId, texto } (padreId es null en los de primer nivel), implementa construirArbol(lista) que devuelve los de primer nivel como { id, texto, respuestas } con sus respuestas anidadas. Preguntas que harías al entrevistador, con sus respuestas: (1) el orden de la lista no garantiza que un padre aparezca antes que sus hijos; (2) las respuestas de un comentario conservan el orden relativo de la lista de entrada, y lo mismo los de primer nivel; (3) un comentario cuyo padreId no existe en la lista (huérfano) se trata como de primer nivel; (4) no modifiques la lista ni sus objetos; (5) si hay dos comentarios con el mismo id, lanza un Error; (6) los objetos devueltos solo tienen id, texto y respuestas. Supón que no hay ciclos. Debe funcionar en tiempo lineal y sin recursión profunda (una cadena de 20 000 respuestas no puede desbordar la pila).",
  starter: {
    "/arbol.js": `export function construirArbol(lista) {
  // Solución ingenua: solo mira el primer nivel
  return lista
    .filter((c) => c.padreId === null)
    .map((c) => ({ id: c.id, texto: c.texto, respuestas: [] }));
}
`,
  },
  tests: {
    "/arbol.test.js": `import { construirArbol } from "./arbol";

// recorre sin recursión y devuelve "id>hijo,hijo" por nodo
function aplanar(raices) {
  const salida = [];
  const pila = raices.map((n) => n).reverse();
  while (pila.length) {
    const n = pila.pop();
    salida.push(n.id + ">" + n.respuestas.map((r) => r.id).join(","));
    for (let i = n.respuestas.length - 1; i >= 0; i--) pila.push(n.respuestas[i]);
  }
  return salida;
}

describe("construirArbol", () => {
  test("lista vacía", () => {
    expect(construirArbol([])).toEqual([]);
  });

  test("anida respuestas en varios niveles", () => {
    const lista = [
      { id: 1, padreId: null, texto: "a" },
      { id: 2, padreId: 1, texto: "b" },
      { id: 3, padreId: 2, texto: "c" },
      { id: 4, padreId: null, texto: "d" },
    ];
    expect(construirArbol(lista)).toEqual([
      { id: 1, texto: "a", respuestas: [{ id: 2, texto: "b", respuestas: [{ id: 3, texto: "c", respuestas: [] }] }] },
      { id: 4, texto: "d", respuestas: [] },
    ]);
  });

  test("un hijo puede aparecer antes que su padre", () => {
    const lista = [
      { id: 3, padreId: 2, texto: "c" },
      { id: 2, padreId: 1, texto: "b" },
      { id: 1, padreId: null, texto: "a" },
    ];
    expect(aplanar(construirArbol(lista))).toEqual(["1>2", "2>3", "3>"]);
  });

  test("conserva el orden de la lista entre hermanos", () => {
    const lista = [
      { id: "r", padreId: null, texto: "" },
      { id: "z", padreId: "r", texto: "" },
      { id: "a", padreId: "r", texto: "" },
      { id: "m", padreId: "r", texto: "" },
    ];
    expect(aplanar(construirArbol(lista))[0]).toBe("r>z,a,m");
  });

  test("un huérfano se trata como de primer nivel", () => {
    const lista = [
      { id: 1, padreId: null, texto: "a" },
      { id: 9, padreId: 404, texto: "huérfano" },
    ];
    expect(construirArbol(lista).map((n) => n.id)).toEqual([1, 9]);
  });

  test("no modifica la entrada y no filtra padreId", () => {
    const lista = [
      { id: 1, padreId: null, texto: "a" },
      { id: 2, padreId: 1, texto: "b" },
    ];
    const copia = JSON.parse(JSON.stringify(lista));
    const arbol = construirArbol(lista);
    expect(lista).toEqual(copia);
    expect(Object.keys(arbol[0]).sort()).toEqual(["id", "respuestas", "texto"]);
    expect(Object.keys(arbol[0].respuestas[0]).sort()).toEqual(["id", "respuestas", "texto"]);
  });

  test("ids repetidos lanzan un Error", () => {
    expect(() => construirArbol([{ id: 1, padreId: null, texto: "" }, { id: 1, padreId: null, texto: "" }])).toThrow(Error);
  });

  test("una cadena muy profunda no desborda la pila", () => {
    const n = 20000;
    const lista = Array.from({ length: n }, (_, i) => ({ id: i, padreId: i === 0 ? null : i - 1, texto: "" }));
    const raices = construirArbol(lista);
    expect(raices).toHaveLength(1);
    let profundidad = 0;
    let nodo = raices[0];
    while (nodo.respuestas.length) {
      nodo = nodo.respuestas[0];
      profundidad++;
    }
    expect(profundidad).toBe(n - 1);
  });
});
`,
  },
  solution: {
    "/arbol.js": `export function construirArbol(lista) {
  const porId = new Map();
  for (const c of lista) {
    if (porId.has(c.id)) throw new Error("id repetido: " + c.id);
    porId.set(c.id, { id: c.id, texto: c.texto, respuestas: [] });
  }
  const raices = [];
  for (const c of lista) {
    const nodo = porId.get(c.id);
    const padre = c.padreId === null ? undefined : porId.get(c.padreId);
    if (padre) padre.respuestas.push(nodo);
    else raices.push(nodo);
  }
  return raices;
}
`,
  },
  hints: [
    "Dos pasadas: la primera crea un nodo por comentario en un Map por id; la segunda engancha cada nodo a su padre o lo deja en la raíz.",
    "Así no importa el orden de la lista y todo es O(n). No necesitas recursión para construir el árbol.",
    "Si el padreId no está en el Map, es un huérfano: va a la raíz.",
  ],
};

const star: ExerciseDef = {
  id: "entrevista-revisar-respuesta-star",
  title: "Revisar una respuesta de comportamiento (STAR)",
  concepts: ["eng.entrevistas"],
  instructions:
    "STAR (Situación, Tarea, Acción, Resultado) es un esquema habitual para estructurar respuestas de comportamiento; en esta lección es criterio propio, no una norma. Implementa revisarRespuestaStar({ situacion, tarea, accion, resultado }), una lista de comprobación mecánica y simplificada que devuelve un array de códigos en este orden: (1) 'falta-<sección>' por cada sección que no sea un string o que esté vacía tras recortar espacios, en el orden situacion, tarea, accion, resultado; (2) 'corta-<sección>' por cada sección presente con menos de 20 caracteres tras recortar, en el mismo orden; (3) 'resultado-sin-dato' si el resultado está presente (no falta) y no contiene ningún dígito (0-9). Un array vacío significa «pasa la lista». Ojo: que pase no significa que la respuesta sea buena; solo que tiene las cuatro partes y un dato verificable.",
  starter: {
    "/star.js": `export function revisarRespuestaStar(respuesta) {
  return [];
}
`,
  },
  tests: {
    "/star.test.js": `import { revisarRespuestaStar } from "./star";

const buena = {
  situacion: "El listado de pedidos tardaba mucho en cargar con filtros.",
  tarea: "Me tocó reducir el tiempo de carga antes del lanzamiento.",
  accion: "Medí con el profiler, memoricé el cálculo caro y paginé la consulta.",
  resultado: "La carga bajó de 4 s a 1,2 s y no hubo incidencias en el lanzamiento.",
};

describe("revisarRespuestaStar", () => {
  test("una respuesta completa pasa", () => {
    expect(revisarRespuestaStar(buena)).toEqual([]);
  });

  test("detecta secciones que faltan, en orden", () => {
    expect(revisarRespuestaStar({ ...buena, tarea: "", resultado: "   " })).toEqual(["falta-tarea", "falta-resultado"]);
    expect(revisarRespuestaStar({ situacion: buena.situacion })).toEqual(["falta-tarea", "falta-accion", "falta-resultado"]);
  });

  test("un valor que no es string cuenta como falta", () => {
    expect(revisarRespuestaStar({ ...buena, accion: 42 })).toEqual(["falta-accion"]);
    expect(revisarRespuestaStar({ ...buena, accion: null })).toEqual(["falta-accion"]);
  });

  test("detecta secciones demasiado cortas tras recortar", () => {
    expect(revisarRespuestaStar({ ...buena, situacion: "  Un bug.  " })).toEqual(["corta-situacion"]);
    expect(revisarRespuestaStar({ ...buena, tarea: "1234567890123456789" })).toEqual(["corta-tarea"]);
    expect(revisarRespuestaStar({ ...buena, tarea: "12345678901234567890" })).toEqual([]);
  });

  test("el resultado necesita al menos un dígito", () => {
    expect(revisarRespuestaStar({ ...buena, resultado: "Mejoró mucho y todos quedaron muy contentos." })).toEqual(["resultado-sin-dato"]);
  });

  test("orden: faltas, luego cortas, luego dato", () => {
    const r = revisarRespuestaStar({ situacion: "corta", tarea: "", accion: "x", resultado: "bien" });
    expect(r).toEqual(["falta-tarea", "corta-situacion", "corta-accion", "corta-resultado", "resultado-sin-dato"]);
  });

  test("si falta el resultado no se pide el dato", () => {
    expect(revisarRespuestaStar({ ...buena, resultado: undefined })).toEqual(["falta-resultado"]);
  });
});
`,
  },
  solution: {
    "/star.js": `const SECCIONES = ["situacion", "tarea", "accion", "resultado"];

export function revisarRespuestaStar(respuesta) {
  const texto = (s) => (typeof respuesta?.[s] === "string" ? respuesta[s].trim() : "");
  const problemas = [];
  for (const s of SECCIONES) if (texto(s) === "") problemas.push("falta-" + s);
  for (const s of SECCIONES) {
    const t = texto(s);
    if (t !== "" && t.length < 20) problemas.push("corta-" + s);
  }
  const resultado = texto("resultado");
  if (resultado !== "" && !/[0-9]/.test(resultado)) problemas.push("resultado-sin-dato");
  return problemas;
}
`,
  },
  hints: [
    "Una función auxiliar que devuelva el texto recortado, o '' si no es un string, simplifica las tres comprobaciones.",
    "Haz tres bucles separados para respetar el orden: primero todas las faltas, luego todas las cortas.",
    "El dato se busca con una expresión regular de dígitos y solo si el resultado existe.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [comentarios, diff, arbol, star];
