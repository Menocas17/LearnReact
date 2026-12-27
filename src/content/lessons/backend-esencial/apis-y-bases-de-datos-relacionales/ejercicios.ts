import type { ExerciseDef } from "@/content/types";

const apiProyectos: ExerciseDef = {
  id: "api-proyectos-http",
  title: "La API de proyectos de DevBoard",
  language: "ts",
  concepts: ["back.http-api"],
  instructions:
    "Implementa crearApi(): una función manejar(peticion) que modela, en memoria, la API de proyectos (simplificación: no hay red, base de datos ni Zod; es la lógica de decisión de un route handler). Una petición es { metodo, ruta, cuerpo? } y la respuesta { status, headers, cuerpo? }. Reglas: (1) POST /proyectos recibe { nombre, prioridad }. Si cuerpo no es un objeto responde 400 con cuerpo { error: 'cuerpo_invalido' }. Si es un objeto pero nombre no es un string de 1 a 50 caracteres (tras recortar espacios) o prioridad no es un entero de 1 a 5, responde 422 con cuerpo { error: 'validacion', campos: { nombre?: string, prioridad?: string } } (un mensaje por campo inválido, ambos si fallan los dos). Si ya existe un proyecto con ese nombre (sin distinguir mayúsculas) responde 409 con { error: 'nombre_duplicado' }. Si todo va bien guarda el proyecto con el nombre recortado, un id autoincremental desde 1 y responde 201 con cabecera Location '/proyectos/<id>' y como cuerpo el proyecto { id, nombre, prioridad }. (2) GET /proyectos responde 200 con la lista en orden de creación. (3) GET /proyectos/:id responde 200 con el proyecto o 404 { error: 'no_encontrado' } si no existe; si :id no es un entero positivo responde 400 { error: 'id_invalido' }. (4) PUT /proyectos/:id reemplaza el proyecto entero con las mismas validaciones del POST (400/422), responde 200 con el proyecto o 404 si no existe, y 409 si el nombre ya lo usa OTRO proyecto (renombrarse a sí mismo con el mismo nombre es válido). (5) DELETE /proyectos/:id responde 204 sin cuerpo si existía y 404 si no (repetirlo da 404, pero el estado final es el mismo). (6) Un método no admitido en una ruta que existe responde 405 con cabecera Allow ('GET, POST' en /proyectos y 'GET, PUT, DELETE' en /proyectos/:id). Cualquier otra ruta responde 404 { error: 'no_encontrado' }. Los headers son un objeto simple (vacío si no hay ninguno).",
  starter: {
    "/api.ts": `export type Metodo = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
export type Peticion = { metodo: Metodo; ruta: string; cuerpo?: unknown };
export type Respuesta = { status: number; headers: Record<string, string>; cuerpo?: unknown };

export function crearApi(): (peticion: Peticion) => Respuesta {
  return () => ({ status: 200, headers: {}, cuerpo: {} });
}
`,
  },
  tests: {
    "/api.test.ts": `import { crearApi } from "./api";

function nueva() {
  const api = crearApi();
  return {
    post: (cuerpo: unknown) => api({ metodo: "POST", ruta: "/proyectos", cuerpo }),
    get: (ruta: string) => api({ metodo: "GET", ruta }),
    put: (ruta: string, cuerpo: unknown) => api({ metodo: "PUT", ruta, cuerpo }),
    del: (ruta: string) => api({ metodo: "DELETE", ruta }),
    api,
  };
}

describe("crear", () => {
  test("201 con Location y el proyecto creado (nombre recortado)", () => {
    const { post } = nueva();
    const r = post({ nombre: "  Web  ", prioridad: 3 });
    expect(r.status).toBe(201);
    expect(r.headers.Location).toBe("/proyectos/1");
    expect(r.cuerpo).toEqual({ id: 1, nombre: "Web", prioridad: 3 });
    expect(post({ nombre: "API", prioridad: 1 }).headers.Location).toBe("/proyectos/2");
  });

  test("400 si el cuerpo no es un objeto", () => {
    const { post } = nueva();
    for (const malo of [undefined, null, "texto", 42, [1, 2]]) {
      const r = post(malo);
      expect(r.status).toBe(400);
      expect(r.cuerpo).toEqual({ error: "cuerpo_invalido" });
    }
  });

  test("422 con un mensaje por campo inválido", () => {
    const { post } = nueva();
    const a = post({ nombre: "   ", prioridad: 9 });
    expect(a.status).toBe(422);
    const cuerpo = a.cuerpo as { error: string; campos: Record<string, string> };
    expect(cuerpo.error).toBe("validacion");
    expect(Object.keys(cuerpo.campos).sort()).toEqual(["nombre", "prioridad"]);
    expect(typeof cuerpo.campos.nombre).toBe("string");
    const b = post({ nombre: "Web", prioridad: "3" });
    expect(Object.keys((b.cuerpo as { campos: object }).campos)).toEqual(["prioridad"]);
    expect(post({ nombre: "Web", prioridad: 2.5 }).status).toBe(422);
    expect(post({ nombre: "x".repeat(51), prioridad: 2 }).status).toBe(422);
    expect(post({ nombre: "x".repeat(50), prioridad: 5 }).status).toBe(201);
  });

  test("409 si el nombre ya existe, sin distinguir mayúsculas", () => {
    const { post, get } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    const r = post({ nombre: "WEB", prioridad: 2 });
    expect(r.status).toBe(409);
    expect(r.cuerpo).toEqual({ error: "nombre_duplicado" });
    expect((get("/proyectos").cuerpo as unknown[]).length).toBe(1);
  });
});

describe("leer", () => {
  test("lista en orden de creación y detalle", () => {
    const { post, get } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    post({ nombre: "API", prioridad: 2 });
    const lista = get("/proyectos");
    expect(lista.status).toBe(200);
    expect(lista.cuerpo).toEqual([
      { id: 1, nombre: "Web", prioridad: 1 },
      { id: 2, nombre: "API", prioridad: 2 },
    ]);
    expect(get("/proyectos/2").cuerpo).toEqual({ id: 2, nombre: "API", prioridad: 2 });
  });

  test("404 si no existe y 400 si el id no es un entero positivo", () => {
    const { get } = nueva();
    expect(get("/proyectos/99").status).toBe(404);
    expect(get("/proyectos/99").cuerpo).toEqual({ error: "no_encontrado" });
    for (const id of ["abc", "0", "-1", "1.5"]) {
      const r = get("/proyectos/" + id);
      expect(r.status).toBe(400);
      expect(r.cuerpo).toEqual({ error: "id_invalido" });
    }
  });
});

describe("reemplazar y borrar", () => {
  test("PUT reemplaza el recurso entero y es idempotente", () => {
    const { post, put, get } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    const a = put("/proyectos/1", { nombre: "Web nueva", prioridad: 4 });
    const b = put("/proyectos/1", { nombre: "Web nueva", prioridad: 4 });
    expect(a.status).toBe(200);
    expect(b).toEqual(a);
    expect(get("/proyectos/1").cuerpo).toEqual({ id: 1, nombre: "Web nueva", prioridad: 4 });
    expect((get("/proyectos").cuerpo as unknown[]).length).toBe(1);
  });

  test("PUT valida como POST, no crea y respeta nombres de otros", () => {
    const { post, put } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    post({ nombre: "API", prioridad: 1 });
    expect(put("/proyectos/9", { nombre: "X", prioridad: 1 }).status).toBe(404);
    expect(put("/proyectos/1", "mal").status).toBe(400);
    expect(put("/proyectos/1", { nombre: "", prioridad: 1 }).status).toBe(422);
    expect(put("/proyectos/1", { nombre: "api", prioridad: 1 }).status).toBe(409);
    expect(put("/proyectos/1", { nombre: "WEB", prioridad: 5 }).status).toBe(200);
  });

  test("DELETE: 204 sin cuerpo y después 404", () => {
    const { post, del, get } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    const primera = del("/proyectos/1");
    expect(primera.status).toBe(204);
    expect(primera.cuerpo).toBeUndefined();
    expect(del("/proyectos/1").status).toBe(404);
    expect(get("/proyectos/1").status).toBe(404);
  });

  test("el id no se reutiliza tras borrar", () => {
    const { post, del } = nueva();
    post({ nombre: "Web", prioridad: 1 });
    del("/proyectos/1");
    expect(post({ nombre: "Web", prioridad: 1 }).headers.Location).toBe("/proyectos/2");
  });
});

describe("rutas y métodos", () => {
  test("405 con Allow en rutas que existen", () => {
    const { api } = nueva();
    const a = api({ metodo: "DELETE", ruta: "/proyectos" });
    expect(a.status).toBe(405);
    expect(a.headers.Allow).toBe("GET, POST");
    const b = api({ metodo: "PATCH", ruta: "/proyectos/3" });
    expect(b.status).toBe(405);
    expect(b.headers.Allow).toBe("GET, PUT, DELETE");
    expect(api({ metodo: "POST", ruta: "/proyectos/3", cuerpo: {} }).status).toBe(405);
  });

  test("404 en el resto de rutas", () => {
    const { api } = nueva();
    expect(api({ metodo: "GET", ruta: "/tareas" }).status).toBe(404);
    expect(api({ metodo: "GET", ruta: "/proyectos/1/tareas" }).status).toBe(404);
  });
});
`,
  },
  solution: {
    "/api.ts": `export type Metodo = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
export type Peticion = { metodo: Metodo; ruta: string; cuerpo?: unknown };
export type Respuesta = { status: number; headers: Record<string, string>; cuerpo?: unknown };

type Proyecto = { id: number; nombre: string; prioridad: number };

function validar(cuerpo: unknown): { ok: true; nombre: string; prioridad: number } | { ok: false; respuesta: Respuesta } {
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) {
    return { ok: false, respuesta: { status: 400, headers: {}, cuerpo: { error: "cuerpo_invalido" } } };
  }
  const { nombre, prioridad } = cuerpo as Record<string, unknown>;
  const campos: Record<string, string> = {};
  const limpio = typeof nombre === "string" ? nombre.trim() : "";
  if (limpio.length < 1 || limpio.length > 50) campos.nombre = "El nombre debe tener entre 1 y 50 caracteres";
  if (typeof prioridad !== "number" || !Number.isInteger(prioridad) || prioridad < 1 || prioridad > 5) {
    campos.prioridad = "La prioridad debe ser un entero de 1 a 5";
  }
  if (Object.keys(campos).length > 0) {
    return { ok: false, respuesta: { status: 422, headers: {}, cuerpo: { error: "validacion", campos } } };
  }
  return { ok: true, nombre: limpio, prioridad: prioridad as number };
}

export function crearApi(): (peticion: Peticion) => Respuesta {
  const proyectos: Proyecto[] = [];
  let siguiente = 1;
  const json = (status: number, cuerpo: unknown, headers: Record<string, string> = {}): Respuesta => ({ status, headers, cuerpo });
  const noEncontrado = () => json(404, { error: "no_encontrado" });
  const duplicado = (nombre: string, salvo?: number) =>
    proyectos.some((p) => p.id !== salvo && p.nombre.toLowerCase() === nombre.toLowerCase());

  return ({ metodo, ruta, cuerpo }) => {
    if (ruta === "/proyectos") {
      if (metodo === "GET") return json(200, proyectos.map((p) => ({ ...p })));
      if (metodo === "POST") {
        const v = validar(cuerpo);
        if (!v.ok) return v.respuesta;
        if (duplicado(v.nombre)) return json(409, { error: "nombre_duplicado" });
        const proyecto = { id: siguiente++, nombre: v.nombre, prioridad: v.prioridad };
        proyectos.push(proyecto);
        return json(201, { ...proyecto }, { Location: "/proyectos/" + proyecto.id });
      }
      return json(405, undefined, { Allow: "GET, POST" });
    }
    const m = /^\\/proyectos\\/([^/]+)$/.exec(ruta);
    if (!m) return noEncontrado();
    if (metodo !== "GET" && metodo !== "PUT" && metodo !== "DELETE") {
      return json(405, undefined, { Allow: "GET, PUT, DELETE" });
    }
    if (!/^[1-9]\\d*$/.test(m[1])) return json(400, { error: "id_invalido" });
    const id = Number(m[1]);
    const indice = proyectos.findIndex((p) => p.id === id);
    if (indice === -1) return noEncontrado();
    if (metodo === "GET") return json(200, { ...proyectos[indice] });
    if (metodo === "DELETE") {
      proyectos.splice(indice, 1);
      return { status: 204, headers: {} };
    }
    const v = validar(cuerpo);
    if (!v.ok) return v.respuesta;
    if (duplicado(v.nombre, id)) return json(409, { error: "nombre_duplicado" });
    proyectos[indice] = { id, nombre: v.nombre, prioridad: v.prioridad };
    return json(200, { ...proyectos[indice] });
  };
}
`,
  },
  hints: [
    "Valida primero que cuerpo sea un objeto (400) y después los campos (422): son dos fallos distintos.",
    "Con :id, comprueba el formato (400) antes de buscar (404). Una expresión como /^[1-9]\\d*$/ sirve.",
    "Un 405 debe llevar la cabecera Allow con los métodos de esa ruta.",
  ],
};

const tiposApiResult: ExerciseDef = {
  id: "api-resultado-tipado",
  title: "El resultado de una llamada a la API, con tipos",
  language: "ts",
  concepts: ["back.http-api"],
  instructions:
    "El cliente de DevBoard devuelve el resultado de cada llamada como ApiResult<T>. Escribe en /tipos.ts el tipo ApiResult<T> como unión discriminada por la propiedad ok: (a) con ok: true, un status que solo puede ser 200 o 201 (un 204 no lleva datos y queda fuera) y la propiedad data de tipo T; (b) con ok: false, un status que solo puede ser 400, 401, 403, 404, 409, 422 o 500 y una propiedad error de tipo ApiError ({ code: string; message: string }, ya declarado). Debe compilar leer result.data dentro de if (result.ok), y debe ser un error leer result.data sin comprobar ok (TS2339) o declarar un fallo con status 200 (TS2322). No uses any ni unknown en tu solución.",
  starter: {
    "/tipos.ts": `export type ApiError = { code: string; message: string };

// Escribe ApiResult<T> como unión discriminada por \`ok\`.
export type ApiResult<T> = { ok: boolean; status: number; data?: T; error?: ApiError };
`,
  },
  tests: {
    "/tipos.test.ts": `const uso = (cuerpo: string) => \`
import type { ApiResult } from "./tipos";
\${cuerpo}
\`;

function fuente(): string {
  const files = studentFiles() as Record<string, string>;
  return files["/tipos.ts"];
}

test("leer data tras comprobar ok y error en la otra rama compila", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": uso(\`
export function mostrar(r: ApiResult<{ id: number }>): string {
  if (r.ok) {
    const id: number = r.data.id;
    const status: 200 | 201 = r.status;
    return String(id) + status;
  }
  const status: 400 | 401 | 403 | 404 | 409 | 422 | 500 = r.status;
  return r.error.message + r.error.code + status;
}
\`),
  });
});

test("leer data sin comprobar ok es un error TS2339", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": uso("export const f = (r: ApiResult<string>) => r.data;"),
    },
    2339,
  );
});

test("un fallo con status 200 no es asignable (TS2322)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": uso('export const mal: ApiResult<string> = { ok: false, status: 200, error: { code: "x", message: "y" } };'),
    },
    2322,
  );
});

test("un éxito con 404 o con datos de otro tipo no es asignable (TS2322)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": uso("export const mal: ApiResult<string> = { ok: true, status: 404, data: 'x' };"),
    },
    2322,
  );
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": uso("export const mal: ApiResult<string> = { ok: true, status: 200, data: 42 };"),
    },
    2322,
  );
});

test("un éxito válido y un fallo válido compilan", async () => {
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": uso(\`
export const a: ApiResult<string> = { ok: true, status: 201, data: "x" };
export const b: ApiResult<string> = { ok: false, status: 409, error: { code: "dup", message: "ya existe" } };
\`),
  });
});

test("la solución no usa any ni unknown", () => {
  expect(fuente()).not.toMatch(/\\b(any|unknown)\\b/);
});
`,
  },
  solution: {
    "/tipos.ts": `export type ApiError = { code: string; message: string };

export type ApiResult<T> =
  | { ok: true; status: 200 | 201; data: T }
  | { ok: false; status: 400 | 401 | 403 | 404 | 409 | 422 | 500; error: ApiError };
`,
  },
  hints: [
    "Una unión discriminada tiene una propiedad con un tipo literal distinto en cada miembro: aquí ok: true y ok: false.",
    "Cada miembro lleva sus propias propiedades: data solo en el éxito, error solo en el fallo.",
  ],
};

const indiceElegido: ExerciseDef = {
  id: "postgres-elegir-indice",
  title: "¿Qué índice puede usar esta consulta?",
  concepts: ["back.postgres"],
  instructions:
    "Modelo simplificado de la decisión del planificador (el de Postgres real usa estadísticas y costes; aquí no). Implementa elegirIndice(indices, igualdades): indices es una lista de { nombre, columnas: string[] } e igualdades la lista de columnas con una condición de igualdad en el WHERE. Un índice es 'útil' si su PRIMERA columna está en igualdades. Su 'prefijo' es cuántas columnas consecutivas, desde la primera, están todas en igualdades. Devuelve el nombre del índice útil con el prefijo más largo; si hay empate, el que tenga menos columnas (es más pequeño); si sigue el empate, el primero de la lista. Si ninguno es útil devuelve null (lectura secuencial de toda la tabla). Nota: en Postgres real un índice multicolumna también puede usarse sin su primera columna, pero es menos eficiente; el modelo se queda con la regla del prefijo.",
  starter: {
    "/indices.js": `export function elegirIndice(indices, igualdades) {
  // Por ahora devuelve el primer índice
  return indices.length > 0 ? indices[0].nombre : null;
}
`,
  },
  tests: {
    "/indices.test.js": `import { elegirIndice } from "./indices";

const indices = [
  { nombre: "tarea_proyecto_idx", columnas: ["proyecto_id"] },
  { nombre: "tarea_proyecto_estado_idx", columnas: ["proyecto_id", "estado"] },
  { nombre: "tarea_estado_idx", columnas: ["estado"] },
];

describe("elegirIndice", () => {
  test("sin índice útil: lectura secuencial (null)", () => {
    expect(elegirIndice(indices, ["titulo"])).toBeNull();
    expect(elegirIndice(indices, [])).toBeNull();
    expect(elegirIndice([], ["estado"])).toBeNull();
  });

  test("una igualdad elige el índice de esa columna", () => {
    expect(elegirIndice(indices, ["estado"])).toBe("tarea_estado_idx");
    expect(elegirIndice(indices, ["proyecto_id"])).toBe("tarea_proyecto_idx");
  });

  test("el prefijo más largo gana", () => {
    expect(elegirIndice(indices, ["estado", "proyecto_id"])).toBe("tarea_proyecto_estado_idx");
  });

  test("el orden de las columnas del índice importa: sin su primera columna no es útil", () => {
    const solo = [{ nombre: "ab", columnas: ["estado", "proyecto_id"] }];
    expect(elegirIndice(solo, ["proyecto_id"])).toBeNull();
    expect(elegirIndice(solo, ["estado"])).toBe("ab");
  });

  test("un hueco corta el prefijo", () => {
    const solo = [
      { nombre: "abc", columnas: ["a", "b", "c"] },
      { nombre: "a", columnas: ["a"] },
    ];
    // abc solo aporta el prefijo [a]; empata con a, que es más pequeño
    expect(elegirIndice(solo, ["a", "c"])).toBe("a");
    expect(elegirIndice(solo, ["a", "b"])).toBe("abc");
  });

  test("el empate final lo gana el primero de la lista", () => {
    const dos = [
      { nombre: "uno", columnas: ["x"] },
      { nombre: "dos", columnas: ["x"] },
    ];
    expect(elegirIndice(dos, ["x"])).toBe("uno");
  });
});
`,
  },
  solution: {
    "/indices.js": `export function elegirIndice(indices, igualdades) {
  const filtros = new Set(igualdades);
  let mejor = null;
  let mejorPrefijo = 0;
  for (const indice of indices) {
    let prefijo = 0;
    while (prefijo < indice.columnas.length && filtros.has(indice.columnas[prefijo])) prefijo++;
    if (prefijo === 0) continue;
    if (
      mejor === null ||
      prefijo > mejorPrefijo ||
      (prefijo === mejorPrefijo && indice.columnas.length < mejor.columnas.length)
    ) {
      mejor = indice;
      mejorPrefijo = prefijo;
    }
  }
  return mejor ? mejor.nombre : null;
}
`,
  },
  hints: ["Calcula el prefijo avanzando por las columnas del índice mientras estén en igualdades.", "Descarta los índices de prefijo 0."],
};

const claveForanea: ExerciseDef = {
  id: "postgres-claves-foraneas",
  title: "Claves foráneas y JOIN a mano",
  concepts: ["back.postgres"],
  instructions:
    "Modelo en memoria de dos comportamientos de SQL (simplificación: sin transacciones ni SQL real). La base es { proyectos: [{ id, nombre }], tareas: [{ id, proyectoId, titulo }] } y proyectoId puede ser null. (1) insertarTarea(db, tarea) devuelve una base nueva con la tarea añadida; si tarea.proyectoId no es null y no existe ese proyecto lanza un Error con code '23503' (violación de clave foránea). (2) borrarProyecto(db, id, accion) devuelve una base nueva sin ese proyecto y aplica la acción sobre sus tareas: 'NO ACTION' o 'RESTRICT' lanzan un Error con code '23503' si tiene tareas (y no cambian nada); 'CASCADE' borra también sus tareas; 'SET NULL' deja las tareas con proyectoId null. (3) tareasPorProyecto(db) equivale a SELECT p.nombre, count(t.id) FROM proyecto p LEFT JOIN tarea t ON t.proyecto_id = p.id GROUP BY p.nombre ORDER BY p.nombre: devuelve [{ nombre, total }] con TODOS los proyectos (también los de 0 tareas) ordenados por nombre con el orden de localeCompare('es'). Las tareas con proyectoId null no cuentan para nadie. No modifiques la base recibida.",
  starter: {
    "/sql.js": `export function insertarTarea(db, tarea) {
  return { ...db, tareas: [...db.tareas, tarea] };
}

export function borrarProyecto(db, id, accion) {
  return { ...db, proyectos: db.proyectos.filter((p) => p.id !== id) };
}

export function tareasPorProyecto(db) {
  return db.proyectos.map((p) => ({ nombre: p.nombre, total: db.tareas.filter((t) => t.proyectoId === p.id).length }));
}
`,
  },
  tests: {
    "/sql.test.js": `import { insertarTarea, borrarProyecto, tareasPorProyecto } from "./sql";

const base = () => ({
  proyectos: [
    { id: 1, nombre: "web" },
    { id: 2, nombre: "api" },
    { id: 3, nombre: "vacío" },
  ],
  tareas: [
    { id: 1, proyectoId: 1, titulo: "a" },
    { id: 2, proyectoId: 1, titulo: "b" },
    { id: 3, proyectoId: 2, titulo: "c" },
    { id: 4, proyectoId: null, titulo: "huérfana" },
  ],
});

function codigo(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return undefined;
}

describe("insertarTarea", () => {
  test("añade y no muta", () => {
    const db = base();
    const nueva = insertarTarea(db, { id: 5, proyectoId: 3, titulo: "x" });
    expect(nueva.tareas).toHaveLength(5);
    expect(db.tareas).toHaveLength(4);
  });

  test("proyectoId null es válido; un proyecto inexistente viola la clave foránea", () => {
    expect(insertarTarea(base(), { id: 5, proyectoId: null, titulo: "x" }).tareas).toHaveLength(5);
    expect(codigo(() => insertarTarea(base(), { id: 5, proyectoId: 99, titulo: "x" }))).toBe("23503");
  });
});

describe("borrarProyecto", () => {
  test("NO ACTION y RESTRICT rechazan si hay tareas", () => {
    expect(codigo(() => borrarProyecto(base(), 1, "NO ACTION"))).toBe("23503");
    expect(codigo(() => borrarProyecto(base(), 1, "RESTRICT"))).toBe("23503");
  });

  test("un proyecto sin tareas se borra con cualquier acción", () => {
    for (const accion of ["NO ACTION", "RESTRICT", "CASCADE", "SET NULL"]) {
      const db = borrarProyecto(base(), 3, accion);
      expect(db.proyectos.map((p) => p.id)).toEqual([1, 2]);
      expect(db.tareas).toHaveLength(4);
    }
  });

  test("CASCADE borra también las tareas", () => {
    const db = borrarProyecto(base(), 1, "CASCADE");
    expect(db.proyectos.map((p) => p.id)).toEqual([2, 3]);
    expect(db.tareas.map((t) => t.id)).toEqual([3, 4]);
  });

  test("SET NULL conserva las tareas sin proyecto y no muta la base original", () => {
    const original = base();
    const db = borrarProyecto(original, 1, "SET NULL");
    expect(db.tareas.map((t) => [t.id, t.proyectoId])).toEqual([
      [1, null],
      [2, null],
      [3, 2],
      [4, null],
    ]);
    expect(original.tareas[0].proyectoId).toBe(1);
    expect(original.proyectos).toHaveLength(3);
  });
});

describe("tareasPorProyecto (LEFT JOIN + GROUP BY)", () => {
  test("incluye los proyectos sin tareas y ordena por nombre", () => {
    expect(tareasPorProyecto(base())).toEqual([
      { nombre: "api", total: 1 },
      { nombre: "vacío", total: 0 },
      { nombre: "web", total: 2 },
    ]);
  });

  test("el orden respeta el español (las letras con tilde no van al final)", () => {
    const db = { proyectos: [{ id: 1, nombre: "zeta" }, { id: 2, nombre: "Árbol" }], tareas: [] };
    expect(tareasPorProyecto(db).map((r) => r.nombre)).toEqual(["Árbol", "zeta"]);
  });

  test("las tareas sin proyecto no cuentan", () => {
    const db = { proyectos: [{ id: 1, nombre: "solo" }], tareas: [{ id: 1, proyectoId: null, titulo: "x" }] };
    expect(tareasPorProyecto(db)).toEqual([{ nombre: "solo", total: 0 }]);
  });
});
`,
  },
  solution: {
    "/sql.js": `function violacion(mensaje) {
  const error = new Error(mensaje);
  error.code = "23503";
  return error;
}

export function insertarTarea(db, tarea) {
  if (tarea.proyectoId !== null && !db.proyectos.some((p) => p.id === tarea.proyectoId)) {
    throw violacion("la tarea apunta a un proyecto que no existe");
  }
  return { ...db, tareas: [...db.tareas, tarea] };
}

export function borrarProyecto(db, id, accion) {
  const proyectos = db.proyectos.filter((p) => p.id !== id);
  const tiene = db.tareas.some((t) => t.proyectoId === id);
  if (!tiene) return { ...db, proyectos };
  if (accion === "NO ACTION" || accion === "RESTRICT") throw violacion("el proyecto tiene tareas");
  if (accion === "CASCADE") return { proyectos, tareas: db.tareas.filter((t) => t.proyectoId !== id) };
  return { proyectos, tareas: db.tareas.map((t) => (t.proyectoId === id ? { ...t, proyectoId: null } : t)) };
}

export function tareasPorProyecto(db) {
  return db.proyectos
    .map((p) => ({ nombre: p.nombre, total: db.tareas.filter((t) => t.proyectoId === p.id).length }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
`,
  },
  hints: [
    "Un LEFT JOIN conserva todas las filas de la izquierda aunque no tengan pareja: cuenta 0, no las omitas.",
    "Crea el Error y asígnale code = '23503' antes de lanzarlo.",
  ],
};

export const ejercicios = [apiProyectos, tiposApiResult, indiceElegido, claveForanea] as const;
