import type { ExerciseDef } from "@/content/types";

/** B) Reimplementar utility types con tipos mapeados (estilo type-challenges). */
export const reimplementarUtilidades: ExerciseDef = {
  id: "mapped-reimplementar-utilidades",
  title: "Reescribe Pick, Omit, Readonly y Mutable",
  language: "ts",
  concepts: ["ts.mapped-types", "ts.keyof-typeof"],
  instructions:
    "Implementa con tipos mapeados, sin usar los utility types de la librería (`Pick`, `Omit`, `Readonly`, `Partial`, `Required`, `Record`; sí puedes usar `Exclude` y `keyof`): `MyPick<T, K>` (con `K` restringido a `keyof T`), `MyOmit<T, K>` (con `K extends keyof any`, como el `Omit` real: omitir una clave que no existe no es un error), `MyReadonly<T>` (todas las propiedades `readonly`) y `Mutable<T>` (quita `readonly`). Deben conservar los modificadores `?` y `readonly` que no toquen, y `MyReadonly` debe funcionar también con tuplas.",
  starter: {
    "/utilidades.ts": `// Sustituye cada \`never\` por un tipo mapeado.
export type MyPick<T, K> = never;
export type MyOmit<T, K> = never;
export type MyReadonly<T> = never;
export type Mutable<T> = never;
`,
  },
  tests: {
    "/utilidades.test.ts": `const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

const cabecera = [
  imp("type { MyPick, MyOmit, MyReadonly, Mutable }", "./utilidades"),
  "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
  "type Expect<A extends true> = A;",
  "interface Todo { readonly id: number; titulo: string; hecho?: boolean }",
];
const con = (...lineas) => ({ ...studentFiles(), "/casos.ts": [...cabecera, ...lineas].join("\\n") });

describe("utilidades con tipos mapeados", () => {
  test("no usa los utility types de la librería", () => {
    const src = studentFiles()["/utilidades.ts"];
    expect(src).not.toMatch(/(?<![A-Za-z])(Pick|Omit|Readonly|Partial|Required|Record)</);
    expect(src).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("MyPick conserva readonly y opcional", async () => {
    await expectNoTypeErrors(
      con('export type T = Expect<Equal<MyPick<Todo, "id" | "hecho">, { readonly id: number; hecho?: boolean }>>;'),
    );
  });

  test("MyPick rechaza claves que no existen (TS2344)", async () => {
    await expectTypeError(con('export type T = MyPick<Todo, "nope">;'), 2344);
  });

  test("MyOmit quita claves y tolera las inexistentes", async () => {
    await expectNoTypeErrors(
      con(
        'export type T1 = Expect<Equal<MyOmit<Todo, "id">, { titulo: string; hecho?: boolean }>>;',
        'export type T2 = Expect<Equal<MyOmit<Todo, "nope">, { readonly id: number; titulo: string; hecho?: boolean }>>;',
      ),
    );
  });

  test("MyReadonly pone readonly en todo y funciona con tuplas", async () => {
    await expectNoTypeErrors(
      con(
        "export type T1 = Expect<Equal<MyReadonly<Todo>, { readonly id: number; readonly titulo: string; readonly hecho?: boolean }>>;",
        "export type T2 = Expect<Equal<MyReadonly<[number, string]>, readonly [number, string]>>;",
      ),
    );
  });

  test("Mutable quita readonly y deja el resto", async () => {
    await expectNoTypeErrors(
      con(
        "export type T = Expect<Equal<Mutable<Todo>, { id: number; titulo: string; hecho?: boolean }>>;",
        "declare const t: MyReadonly<Todo>;",
        "export const m: Mutable<typeof t> = { id: 1, titulo: 'x' };",
        "m.id = 2;",
      ),
    );
  });

  test("MyReadonly impide reasignar (TS2540)", async () => {
    await expectTypeError(
      con("declare const t: MyReadonly<Todo>;", "t.titulo = 'otro';"),
      2540,
    );
  });
});
`,
  },
  solution: {
    "/utilidades.ts": `export type MyPick<T, K extends keyof T> = { [P in K]: T[P] };
export type MyOmit<T, K extends keyof any> = { [P in keyof T as Exclude<P, K>]: T[P] };
export type MyReadonly<T> = { readonly [P in keyof T]: T[P] };
export type Mutable<T> = { -readonly [P in keyof T]: T[P] };
`,
  },
  hints: [
    "`MyPick` itera sobre `K` (restringido a `keyof T`); los demás sobre `keyof T`.",
    "Para `MyOmit`, la cláusula `as Exclude<P, K>` descarta las claves que valen `never`.",
    "`-readonly` y `readonly` van antes del corchete: `{ -readonly [P in keyof T]: T[P] }`.",
  ],
};

/** A + B) getProp y pick con K extends keyof T, comprobados en ejecución y en tipos. */
export const getPropYPick: ExerciseDef = {
  id: "keyof-getprop-pick",
  title: "getProp y pick sin perder tipos",
  language: "ts",
  concepts: ["ts.keyof-typeof", "ts.genericos"],
  instructions:
    "En el panel hay una función `get(obj, \"nmbre\")` que devuelve `any` y deja pasar el typo. Escribe en `/props.ts` (sin `any`): `getProp<T, K extends keyof T>(obj, key)` que devuelva `obj[key]` con tipo `T[K]`, y `pick<T, K extends keyof T>(obj, keys)` que devuelva un objeto nuevo con solo las claves pedidas (en el orden de `keys`), tipado como `Pick<T, K>`. El compilador debe rechazar claves que no existen.",
  starter: {
    "/props.ts": `// Sustituye los \`any\` por parámetros de tipo con keyof.
export function getProp(obj: any, key: any): any {
  return undefined;
}

export function pick(obj: any, keys: any): any {
  return {};
}
`,
  },
  tests: {
    "/props.test.ts": `import { getProp, pick } from "./props";
const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("en ejecución", () => {
  const usuario = { id: 1, nombre: "Ana", admin: false };

  test("getProp devuelve el valor de la clave", () => {
    expect(getProp(usuario, "nombre")).toBe("Ana");
    expect(getProp(usuario, "admin")).toBe(false);
  });

  test("pick copia solo las claves pedidas", () => {
    const out = pick(usuario, ["id", "nombre"]);
    expect(out).toEqual({ id: 1, nombre: "Ana" });
    expect(out).not.toBe(usuario);
    expect(usuario).toEqual({ id: 1, nombre: "Ana", admin: false });
  });

  test("pick con lista vacía", () => {
    expect(pick(usuario, [])).toEqual({});
  });
});

describe("en tipos", () => {
  const uso = (...lineas) => ({
    ...studentFiles(),
    "/uso.ts": [
      imp("{ getProp, pick }", "./props"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      "const usuario = { id: 1, nombre: 'Ana', admin: false };",
      ...lineas,
    ].join("\\n"),
  });

  test("no usa any", () => {
    expect(studentFiles()["/props.ts"]).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("getProp devuelve T[K]", async () => {
    await expectNoTypeErrors(
      uso(
        "const n = getProp(usuario, 'id');",
        "const s = getProp(usuario, 'nombre');",
        "export type T1 = Expect<Equal<typeof n, number>>;",
        "export type T2 = Expect<Equal<typeof s, string>>;",
        "const campo = Math.random() > 0.5 ? 'id' : 'nombre';",
        "const v = getProp(usuario, campo);",
        "export type T3 = Expect<Equal<typeof v, number | string>>;",
      ),
    );
  });

  test("getProp rechaza claves inexistentes (TS2345)", async () => {
    await expectTypeError(uso("getProp(usuario, 'nmbre');"), 2345);
  });

  test("pick devuelve Pick<T, K>", async () => {
    await expectNoTypeErrors(
      uso(
        "const p = pick(usuario, ['id', 'admin']);",
        "export type T = Expect<Equal<typeof p, { id: number; admin: boolean }>>;",
      ),
    );
  });

  test("pick rechaza claves inexistentes", async () => {
    await expectTypeError(uso("pick(usuario, ['id', 'nope']);"), 2322);
  });
});
`,
  },
  solution: {
    "/props.ts": `export function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

export function pick<T, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const key of keys) out[key] = obj[key];
  return out;
}
`,
  },
  hints: [
    "`K extends keyof T` relaciona la clave con el objeto: el compilador rechaza lo que no sea una clave de `T`.",
    "El tipo de retorno de `getProp` es `T[K]`.",
    "En `pick`, crea `{} as Pick<T, K>` y copia cada clave de `keys`.",
  ],
};

/** B) Derivar tipos de objetos de configuración con typeof/keyof/T[number]. */
export const derivarDeConfig: ExerciseDef = {
  id: "typeof-derivar-de-config",
  title: "Una sola fuente de verdad",
  language: "ts",
  concepts: ["ts.keyof-typeof", "ts.mapped-types"],
  instructions:
    "`/config.ts` declara los estados y los permisos como valores `as const`, pero los tipos `Estado`, `Rol`, `Permiso`, `EtiquetasEstado` y `PermisosPorRol` están escritos como `string`. Redefínelos para que se **deriven** de `ESTADOS` y `PERMISOS` con `typeof`, `keyof` y `T[number]` (sin escribir literales entre comillas en las líneas `export type`). `EtiquetasEstado` debe tener una propiedad `string` por cada estado, y `PermisosPorRol` una propiedad `readonly Permiso[]` por cada rol; ambos con un tipo mapeado.",
  starter: {
    "/config.ts": `export const ESTADOS = ["borrador", "publicado", "archivado"] as const;

export const PERMISOS = {
  admin: ["leer", "escribir", "borrar"],
  editor: ["leer", "escribir"],
  lector: ["leer"],
} as const;

export type Estado = string;
export type Rol = string;
export type Permiso = string;
export type EtiquetasEstado = Record<string, string>;
export type PermisosPorRol = Record<string, readonly string[]>;

export const etiquetas: EtiquetasEstado = {
  borrador: "Borrador",
  publicado: "Publicado",
  archivado: "Archivado",
};
`,
  },
  tests: {
    "/config.test.ts": `const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("tipos derivados de la configuración", () => {
  const origen = () => studentFiles()["/config.ts"];

  test("las líneas export type no repiten literales ni usan any", () => {
    const tipos = origen().split("\\n").filter((l) => /^export type/.test(l));
    expect(tipos.length).toBe(5);
    for (const l of tipos) {
      expect(l).not.toMatch(/["']/);
      expect(l).not.toMatch(/\\bany\\b/);
    }
  });

  test("Estado, Rol y Permiso son las uniones de literales", async () => {
    const casos = [
      imp("type { Estado, Rol, Permiso }", "./config"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      'export type T1 = Expect<Equal<Estado, "borrador" | "publicado" | "archivado">>;',
      'export type T2 = Expect<Equal<Rol, "admin" | "editor" | "lector">>;',
      'export type T3 = Expect<Equal<Permiso, "leer" | "escribir" | "borrar">>;',
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/casos.ts": casos });
  });

  test("EtiquetasEstado y PermisosPorRol son objetos con una clave por miembro", async () => {
    const casos = [
      imp("type { EtiquetasEstado, PermisosPorRol }", "./config"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      "export type T1 = Expect<Equal<EtiquetasEstado, { borrador: string; publicado: string; archivado: string }>>;",
      "export type T2 = Expect<",
      "  Equal<PermisosPorRol, { admin: readonly ('leer' | 'escribir' | 'borrar')[]; editor: readonly ('leer' | 'escribir' | 'borrar')[]; lector: readonly ('leer' | 'escribir' | 'borrar')[] }>",
      ">;",
    ].join("\\n");
    await expectNoTypeErrors({ ...studentFiles(), "/casos.ts": casos });
  });

  test("falta una etiqueta o sobra una: el compilador lo detecta", async () => {
    const falta = [
      imp("type { EtiquetasEstado }", "./config"),
      "export const e: EtiquetasEstado = { borrador: 'B', publicado: 'P' };",
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/falta.ts": falta }, 2741);
    const sobra = [
      imp("type { EtiquetasEstado }", "./config"),
      "export const e: EtiquetasEstado = { borrador: 'B', publicado: 'P', archivado: 'A', otro: 'O' };",
    ].join("\\n");
    await expectTypeError({ ...studentFiles(), "/sobra.ts": sobra }, 2353);
  });

  test("el archivo compila", async () => {
    await expectNoTypeErrors(studentFiles());
  });
});
`,
  },
  solution: {
    "/config.ts": `export const ESTADOS = ["borrador", "publicado", "archivado"] as const;

export const PERMISOS = {
  admin: ["leer", "escribir", "borrar"],
  editor: ["leer", "escribir"],
  lector: ["leer"],
} as const;

export type Estado = (typeof ESTADOS)[number];
export type Rol = keyof typeof PERMISOS;
export type Permiso = (typeof PERMISOS)[Rol][number];
export type EtiquetasEstado = { [E in Estado]: string };
export type PermisosPorRol = { [R in Rol]: readonly Permiso[] };

export const etiquetas: EtiquetasEstado = {
  borrador: "Borrador",
  publicado: "Publicado",
  archivado: "Archivado",
};
`,
  },
  hints: [
    "`(typeof ESTADOS)[number]` es la unión de los elementos de la tupla.",
    "`keyof typeof PERMISOS` son las claves del objeto; `(typeof PERMISOS)[Rol][number]` junta todos los permisos.",
    "`{ [E in Estado]: string }` es un tipo mapeado: una propiedad por cada miembro de la unión.",
  ],
};

/** A + B) Función con tipo de retorno mapeado homomórfico. */
export const mapValuesTipado: ExerciseDef = {
  id: "mapped-map-values",
  title: "mapValues con tipo de retorno mapeado",
  language: "ts",
  concepts: ["ts.mapped-types", "ts.keyof-typeof", "ts.genericos"],
  instructions:
    "Implementa `mapValues<T extends object, R>(obj, fn)` que devuelva un objeto nuevo con las mismas claves y `fn(valor, clave)` aplicado a cada valor. Su tipo de retorno es `{ [K in keyof T]: R }`: las mismas claves que `T` con todos los valores de tipo `R`, y como el mapeo es homomórfico conserva `readonly` y `?`. El parámetro `fn` recibe `(valor: T[keyof T], clave: keyof T)`. Sin `any`.",
  starter: {
    "/map-values.ts": `export function mapValues(obj: any, fn: any): any {
  return obj;
}
`,
  },
  tests: {
    "/map-values.test.ts": `import { mapValues } from "./map-values";
const Q = '"';
const imp = (what, from) => "import " + what + " from " + Q + from + Q + ";";

describe("en ejecución", () => {
  test("aplica fn a cada valor y conserva las claves", () => {
    expect(mapValues({ a: 1, b: 2 }, (v) => (v as number) * 2)).toEqual({ a: 2, b: 4 });
  });

  test("fn recibe valor y clave", () => {
    expect(mapValues({ x: 1, y: 2 }, (v, k) => String(k) + String(v))).toEqual({ x: "x1", y: "y2" });
  });

  test("objeto vacío y sin mutar el original", () => {
    expect(mapValues({}, () => 1)).toEqual({});
    const original = { a: 1 };
    const out = mapValues(original, () => 0);
    expect(original).toEqual({ a: 1 });
    expect(out).not.toBe(original);
  });
});

describe("en tipos", () => {
  const uso = (...lineas) => ({
    ...studentFiles(),
    "/uso.ts": [
      imp("{ mapValues }", "./map-values"),
      "type Equal<X, Y> = (<A>() => A extends X ? 1 : 2) extends (<A>() => A extends Y ? 1 : 2) ? true : false;",
      "type Expect<A extends true> = A;",
      ...lineas,
    ].join("\\n"),
  });

  test("no usa any", () => {
    expect(studentFiles()["/map-values.ts"]).not.toMatch(/(:|<|as)\\s*any\\b/);
  });

  test("el resultado tiene las mismas claves con valores de tipo R", async () => {
    await expectNoTypeErrors(
      uso(
        "const r = mapValues({ a: 1, b: 'x' }, (v) => String(v));",
        "export type T1 = Expect<Equal<typeof r, { a: string; b: string }>>;",
        "// @ts-expect-error: la clave c no existe",
        "r.c;",
      ),
    );
  });

  test("conserva readonly y opcional (mapeo homomórfico)", async () => {
    await expectNoTypeErrors(
      uso(
        "declare const cfg: { readonly host: string; puerto?: number };",
        "const r = mapValues(cfg, (v) => String(v));",
        "export type T = Expect<Equal<typeof r, { readonly host: string; puerto?: string }>>;",
      ),
    );
  });

  test("fn recibe el valor como T[keyof T] y la clave como keyof T", async () => {
    await expectNoTypeErrors(
      uso(
        "mapValues({ a: 1, b: 'x' }, (v, k) => {",
        "  const valor: number | string = v;",
        "  const clave: 'a' | 'b' = k;",
        "  return [valor, clave];",
        "});",
      ),
    );
  });
});
`,
  },
  solution: {
    "/map-values.ts": `export function mapValues<T extends object, R>(
  obj: T,
  fn: (valor: T[keyof T], clave: keyof T) => R,
): { [K in keyof T]: R } {
  const out = {} as { [K in keyof T]: R };
  for (const clave of Object.keys(obj) as (keyof T)[]) {
    out[clave] = fn(obj[clave], clave);
  }
  return out;
}
`,
  },
  hints: [
    "Dos parámetros de tipo: `T extends object` para el objeto y `R` para lo que devuelve `fn`.",
    "El retorno es el tipo mapeado `{ [K in keyof T]: R }`.",
    "`Object.keys` devuelve `string[]`: asegúralo como `(keyof T)[]` para indexar `obj`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [reimplementarUtilidades, getPropYPick, derivarDeConfig, mapValuesTipado];
