import type { ExerciseDef } from "@/content/types";

const SIMPLIFICACION =
  "Simplificación declarada: el sandbox de la plataforma no ejecuta Next.js ni Server Components, así que este ejercicio modela la regla con código propio. Se prueba la regla documentada, no el serializador real de React.";

const tipoSerializable: ExerciseDef = {
  id: "sd-ej-tipo-serializable",
  title: "Un tipo para lo que puede cruzar la frontera",
  language: "ts",
  concepts: ["next.serializacion"],
  instructions: `Los props que un Server Component pasa a un Client Component tienen que ser serializables. Según react.dev son: \`string\`, \`number\`, \`bigint\`, \`boolean\`, \`undefined\`, \`null\`; \`Date\`; arrays, \`Map\` y \`Set\` con contenido serializable; objetos planos con propiedades serializables; y promesas (de algo serializable). **No** lo son las funciones normales ni las instancias de clase.

En \`/serializable.ts\` exporta el tipo \`Serializable\` que describa esa lista (sin el caso de los símbolos registrados ni los TypedArray: se omiten). Debe ser recursivo y admitir objetos planos con cualquier cantidad de claves. No uses \`any\`, \`unknown\`, \`object\`, \`Function\` ni \`{}\`: el test rechaza el texto \`any\`, \`unknown\` y \`Function\`.

Los tests usan una función \`enviar<T extends Serializable>(props: T)\` para comprobar qué se acepta y qué no.

${SIMPLIFICACION} El compilador de TypeScript sí es el real.

Qué se prueba: que se pueden expresar las reglas de serialización como un tipo, y que el tipo solo protege donde lo usas: si un parámetro está tipado de forma estructural (\`{ nombre: string }\`), una instancia de clase con ese campo pasa el compilador y aun así React la rechaza en ejecución (segundo ejercicio).`,
  starter: {
    "/serializable.ts": `// TODO: describe lo que puede cruzar la frontera servidor -> cliente
export type Serializable = string;
`,
  },
  tests: {
    "/serializable.test.ts": `const base = \`
import type { Serializable } from "./serializable";
declare function enviar<T extends Serializable>(props: T): void;
\`;

const ok = \`
\${base}
type Usuario = { nombre: string; edad: number; creado: Date; etiquetas: string[]; bio?: string | null };
declare const u: Usuario;
enviar(u);
enviar("hola");
enviar(3n);
enviar([1, 2, { a: "b" }]);
enviar({ fecha: new Date(), mapa: new Map([["a", 1]]), conjunto: new Set(["x"]) });
enviar({ pendiente: Promise.resolve({ id: 1 }) });
enviar({ a: undefined, b: null, c: true });
\`;

const casoFalla = (cuerpo: string) => \`\${base}\\n\${cuerpo}\`;

test("el texto no usa any, unknown ni Function", () => {
  expect(studentFiles()["/serializable.ts"]).not.toMatch(/\\b(?:any|unknown|Function)\\b/);
});

test("acepta lo serializable", async () => {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": ok });
});

test("rechaza una función como prop", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": casoFalla("enviar({ formatear: (n: number) => String(n) });") }, 2345);
});

test("rechaza una función anidada en un array", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": casoFalla("enviar([() => 1]);") }, 2322);
});

test("rechaza un objeto con métodos (instancia de clase con comportamiento)", async () => {
  await expectTypeError(
    {
      ...studentFiles(),
      "/uso.ts": casoFalla("class Carrito { total = 0; sumar(n: number) { this.total += n; } }\\nenviar(new Carrito());"),
    },
    2345,
  );
});

test("rechaza un símbolo y una promesa de función", async () => {
  await expectTypeError({ ...studentFiles(), "/uso.ts": casoFalla("enviar(Symbol('x'));") }, 2345);
  await expectTypeError({ ...studentFiles(), "/uso.ts": casoFalla("enviar(Promise.resolve(() => 1));") }, 2345);
});

test("rechaza una interfaz (no tiene firma de índice implícita) pero acepta el mismo tipo como alias", async () => {
  await expectTypeError(
    { ...studentFiles(), "/uso.ts": casoFalla("interface P { n: number }\\ndeclare const p: P;\\nenviar(p);") },
    2345,
  );
  await expectNoTypeErrors({
    ...studentFiles(),
    "/uso.ts": casoFalla("type P = { n: number };\\ndeclare const p: P;\\nenviar(p);"),
  });
});
`,
  },
  solution: {
    "/serializable.ts": `export type Serializable =
  | string
  | number
  | bigint
  | boolean
  | undefined
  | null
  | Date
  | readonly Serializable[]
  | ReadonlyMap<Serializable, Serializable>
  | ReadonlySet<Serializable>
  | Promise<Serializable>
  | { readonly [clave: string]: Serializable };
`,
  },
  hints: [
    "Empieza por la unión de primitivos y añade Date; después los contenedores: readonly Serializable[], ReadonlyMap y ReadonlySet.",
    "Un objeto plano se escribe con una firma de índice: { readonly [clave: string]: Serializable }.",
    "Añade Promise<Serializable>; las funciones y las clases con métodos quedan fuera sin hacer nada más.",
  ],
};

const validarProps: ExerciseDef = {
  id: "sd-ej-validar-props",
  title: "Dónde se rompe la serialización",
  language: "ts",
  concepts: ["next.serializacion"],
  instructions: `Los tipos no bastan para saber qué cruza la frontera: una instancia de clase con solo campos pasa el chequeo de tipos de muchas firmas, pero React la rechaza en ejecución. Implementa en \`/props.ts\` la función \`primerNoSerializable(props)\`, que devuelve la **ruta** del primer valor no serializable o \`null\` si todo cruza.

Reglas (las de react.dev para props de Client Components):
- Serializables: \`string\`, \`number\`, \`bigint\`, \`boolean\`, \`undefined\`, \`null\`, símbolos **registrados** con \`Symbol.for\` (un \`Symbol("x")\` no lo es: usa \`Symbol.keyFor\`), \`Date\`, \`ArrayBuffer\` y TypedArrays (no \`DataView\`), y las promesas (no se inspecciona lo que resuelven).
- Contenedores serializables si su contenido lo es: arrays, \`Map\` (claves y valores) y \`Set\`.
- Objetos planos (prototipo \`Object.prototype\`) con propiedades serializables. **No** lo son las funciones, las instancias de cualquier otra clase y los objetos con prototipo \`null\`.
- La ruta empieza en \`"props"\`. Para un objeto, añade \`.clave\`; para un array, \`[índice]\`. Para el contenido de un \`Map\` o un \`Set\` devuelve la ruta del propio \`Map\`/\`Set\`. Se recorren las claves en orden (\`Object.keys\`) y se devuelve la primera ruta que falle, en profundidad. No habrá ciclos.

${SIMPLIFICACION}

Qué se prueba: la lista exacta de lo que cruza y de lo que no, y que «parece un objeto» no es lo mismo que «es un objeto plano».`,
  starter: {
    "/props.ts": `export function primerNoSerializable(props: unknown, ruta = "props"): string | null {
  // TODO: devuelve la ruta del primer valor no serializable, o null
  return null;
}
`,
  },
  tests: {
    "/props.test.ts": `import { primerNoSerializable as f } from "./props";

class Usuario {
  constructor(public nombre: string) {}
}

describe("primerNoSerializable", () => {
  test("todo lo serializable devuelve null", () => {
    const todo = {
      s: "a", n: 1, b: true, g: 2n, u: undefined, nul: null,
      f: new Date(0), l: [1, [2, { x: 3 }]], m: new Map([["a", { b: 1 }]]), c: new Set([1, 2]),
      t: new Uint8Array(2), ab: new ArrayBuffer(4), p: Promise.resolve(() => 1), y: Symbol.for("registrado"),
    };
    expect(f(todo)).toBeNull();
  });

  test("una función es la causa más común", () => {
    expect(f({ formatear: (n: number) => n })).toBe("props.formatear");
  });

  test("una instancia de clase falla aunque solo tenga campos", () => {
    expect(f({ usuario: new Usuario("Ana") })).toBe("props.usuario");
  });

  test("un objeto sin prototipo falla", () => {
    expect(f({ datos: Object.create(null) })).toBe("props.datos");
  });

  test("un símbolo solo cruza si está registrado", () => {
    expect(f({ a: Symbol("x") })).toBe("props.a");
    expect(f({ a: Symbol.for("x") })).toBeNull();
  });

  test("la ruta atraviesa objetos y arrays", () => {
    expect(f({ lista: [1, 2, { ok: true, malo: () => 1 }] })).toBe("props.lista[2].malo");
    expect(f({ a: { b: { c: new Usuario("x") } } })).toBe("props.a.b.c");
  });

  test("el contenido de Map y Set también cuenta, con la ruta del contenedor", () => {
    expect(f({ m: new Map([["k", () => 1]]) })).toBe("props.m");
    expect(f({ s: new Set([new Usuario("x")]) })).toBe("props.s");
    expect(f({ m: new Map([[() => 1, 1]]) })).toBe("props.m");
  });

  test("se devuelve el primero en orden de claves", () => {
    expect(f({ z: 1, a: () => 1, b: () => 2 })).toBe("props.a");
  });

  test("un DataView no está en la lista", () => {
    expect(f({ d: new DataView(new ArrayBuffer(1)) })).toBe("props.d");
  });

  test("el propio valor raíz también se comprueba", () => {
    expect(f(() => 1)).toBe("props");
    expect(f("hola")).toBeNull();
  });
});
`,
  },
  solution: {
    "/props.ts": `export function primerNoSerializable(props: unknown, ruta = "props"): string | null {
  const v = props;
  if (v === null || v === undefined) return null;
  const tipo = typeof v;
  if (tipo === "string" || tipo === "number" || tipo === "boolean" || tipo === "bigint") return null;
  if (tipo === "symbol") return Symbol.keyFor(v as symbol) !== undefined ? null : ruta;
  if (tipo === "function") return ruta;
  if (v instanceof Date || v instanceof ArrayBuffer || v instanceof Promise) return null;
  if (ArrayBuffer.isView(v)) return v instanceof DataView ? ruta : null;
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) {
      const r = primerNoSerializable(v[i], \`\${ruta}[\${i}]\`);
      if (r) return r;
    }
    return null;
  }
  if (v instanceof Map) {
    for (const [k, val] of v) if (primerNoSerializable(k, ruta) || primerNoSerializable(val, ruta)) return ruta;
    return null;
  }
  if (v instanceof Set) {
    for (const val of v) if (primerNoSerializable(val, ruta)) return ruta;
    return null;
  }
  if (Object.getPrototypeOf(v) !== Object.prototype) return ruta;
  for (const clave of Object.keys(v as object)) {
    const r = primerNoSerializable((v as Record<string, unknown>)[clave], \`\${ruta}.\${clave}\`);
    if (r) return r;
  }
  return null;
}
`,
  },
  hints: [
    "Empieza por los casos fáciles: null/undefined y primitivos devuelven null; las funciones devuelven la ruta.",
    "Para un objeto, comprueba Object.getPrototypeOf(v) === Object.prototype antes de recorrer sus claves.",
    "En Map y Set, llama a la función recursivamente con la misma ruta y, si algo falla, devuelve la ruta del contenedor.",
  ],
};

const memoPorRender: ExerciseDef = {
  id: "sd-ej-memo-por-render",
  title: "Peticiones idénticas, una sola vez",
  language: "ts",
  concepts: ["next.data-fetching"],
  instructions: `En un Server Component puedes pedir los datos **en el componente que los necesita**, sin pasarlos por props, porque Next.js memoiza durante el render las peticiones \`fetch\` idénticas (mismo método GET, misma URL y mismas opciones): se ejecuta una sola vez y se comparte el resultado. La memoización dura **un único render**; la siguiente petición HTTP parte de cero.

En \`/render.ts\` implementa \`crearRender(fetcher)\`, que modela un render del servidor y devuelve \`{ pedir }\`. \`pedir(url, opciones?)\` llama a \`fetcher(url, opciones)\` solo la primera vez para esa combinación de URL y opciones **dentro del mismo \`crearRender\`**, y devuelve la misma promesa a quien repita. Dos opciones distintas (comparadas con \`JSON.stringify\`) o dos URL distintas son peticiones distintas. Dos llamadas a \`crearRender\` no comparten nada. Una promesa rechazada también se comparte (no la reintentes).

${SIMPLIFICACION}

Qué se prueba: que la memoización por render permite dejar de pasar datos por props («prop drilling») sin repetir peticiones, y que no es una caché entre peticiones.`,
  starter: {
    "/render.ts": `export type Fetcher = (url: string, opciones?: { method?: string; headers?: Record<string, string> }) => Promise<string>;

export function crearRender(fetcher: Fetcher) {
  return {
    pedir(url: string, opciones?: Parameters<Fetcher>[1]): Promise<string> {
      // TODO: memoiza por url + opciones dentro de este render
      return fetcher(url, opciones);
    },
  };
}
`,
  },
  tests: {
    "/render.test.ts": `import { crearRender } from "./render";

function falso() {
  const llamadas: string[] = [];
  const fetcher = async (url: string, opciones?: { method?: string; headers?: Record<string, string> }) => {
    llamadas.push(url + (opciones ? " " + JSON.stringify(opciones) : ""));
    return "datos de " + url;
  };
  return { llamadas, fetcher };
}

test("dos componentes piden lo mismo y solo hay una petición", async () => {
  const { llamadas, fetcher } = falso();
  const render = crearRender(fetcher);
  const [a, b] = await Promise.all([render.pedir("/api/usuario"), render.pedir("/api/usuario")]);
  expect(a).toBe("datos de /api/usuario");
  expect(b).toBe("datos de /api/usuario");
  expect(llamadas).toHaveLength(1);
});

test("devuelve la misma promesa", () => {
  const { fetcher } = falso();
  const render = crearRender(fetcher);
  expect(render.pedir("/x")).toBe(render.pedir("/x"));
});

test("URLs distintas son peticiones distintas", async () => {
  const { llamadas, fetcher } = falso();
  const render = crearRender(fetcher);
  await render.pedir("/a");
  await render.pedir("/b");
  expect(llamadas).toEqual(["/a", "/b"]);
});

test("las opciones forman parte de la clave", async () => {
  const { llamadas, fetcher } = falso();
  const render = crearRender(fetcher);
  await render.pedir("/a", { method: "GET" });
  await render.pedir("/a", { method: "GET" });
  await render.pedir("/a", { headers: { x: "1" } });
  await render.pedir("/a");
  expect(llamadas).toHaveLength(3);
});

test("cada render empieza de cero: no es una caché entre peticiones", async () => {
  const { llamadas, fetcher } = falso();
  await crearRender(fetcher).pedir("/a");
  await crearRender(fetcher).pedir("/a");
  expect(llamadas).toEqual(["/a", "/a"]);
});

test("un fallo se comparte y no se reintenta", async () => {
  let n = 0;
  const render = crearRender(async () => {
    n++;
    throw new Error("caído");
  });
  await expect(render.pedir("/a")).rejects.toThrow("caído");
  await expect(render.pedir("/a")).rejects.toThrow("caído");
  expect(n).toBe(1);
});
`,
  },
  solution: {
    "/render.ts": `export type Fetcher = (url: string, opciones?: { method?: string; headers?: Record<string, string> }) => Promise<string>;

export function crearRender(fetcher: Fetcher) {
  const memo = new Map<string, Promise<string>>();
  return {
    pedir(url: string, opciones?: Parameters<Fetcher>[1]): Promise<string> {
      const clave = url + "|" + JSON.stringify(opciones ?? null);
      let promesa = memo.get(clave);
      if (!promesa) {
        promesa = fetcher(url, opciones);
        memo.set(clave, promesa);
      }
      return promesa;
    },
  };
}
`,
  },
  hints: [
    "Un Map de clave -> promesa dentro del cierre de crearRender; cada llamada a crearRender crea el suyo.",
    "La clave puede ser url + '|' + JSON.stringify(opciones ?? null).",
    "Guarda la promesa, no el resultado: así dos peticiones simultáneas comparten la misma.",
  ],
};

const paginaEnParalelo: ExerciseDef = {
  id: "sd-ej-pagina-en-paralelo",
  title: "Una página que pide en paralelo",
  language: "tsx",
  concepts: ["next.data-fetching"],
  instructions: `Un Server Component puede ser una función \`async\`: espera sus datos con \`await\` y devuelve JSX, sin \`useState\` ni \`useEffect\`. Pero dos \`await\` seguidos se hacen **uno detrás de otro** aunque no dependan entre sí.

En \`/pagina.tsx\` implementa \`PaginaPerfil({ cargarUsuario, cargarPosts })\`:
- Es una función \`async\` que devuelve JSX: un \`<h1>\` con el nombre del usuario y una lista \`<ul>\` con un \`<li>\` por título de post (con \`key\`); si no hay posts, un \`<p>Sin posts</p>\` en lugar de la lista.
- \`cargarUsuario()\` devuelve una promesa de \`{ nombre }\` y \`cargarPosts()\` una de \`string[]\` (títulos). **Las dos peticiones deben iniciarse en cuanto se llama a la función**, antes de esperar ninguna (como indica la documentación de Next.js: iniciar las peticiones y esperarlas juntas con \`Promise.all\`).

Simplificación declarada: Next.js ejecuta las páginas \`async\` en el servidor; el sandbox no. Aquí llamamos a la función a mano y renderizamos su resultado con \`react-dom/server\`. Las promesas las controlan los tests (no hay red ni temporizadores).

Qué se prueba: que se obtienen datos en el propio componente sin \`useEffect\`, y que no se crea una cascada de peticiones innecesaria.`,
  starter: {
    "/pagina.tsx": `export async function PaginaPerfil({
  cargarUsuario,
  cargarPosts,
}: {
  cargarUsuario: () => Promise<{ nombre: string }>;
  cargarPosts: () => Promise<string[]>;
}) {
  const usuario = await cargarUsuario();
  const posts = await cargarPosts();
  return (
    <main>
      <h1>{usuario.nombre}</h1>
      <ul>
        {posts.map((titulo) => (
          <li key={titulo}>{titulo}</li>
        ))}
      </ul>
    </main>
  );
}
`,
  },
  tests: {
    "/pagina.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { PaginaPerfil } from "./pagina";

function diferido<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((r) => (resolver = r));
  return { promesa, resolver };
}

function montar() {
  const usuario = diferido<{ nombre: string }>();
  const posts = diferido<string[]>();
  const eventos: string[] = [];
  const props = {
    cargarUsuario: () => {
      eventos.push("pide usuario");
      return usuario.promesa;
    },
    cargarPosts: () => {
      eventos.push("pide posts");
      return posts.promesa;
    },
  };
  return { usuario, posts, eventos, props };
}

test("las dos peticiones empiezan antes de esperar ninguna", () => {
  const { eventos, props } = montar();
  void PaginaPerfil(props);
  expect(eventos).toEqual(["pide usuario", "pide posts"]);
});

test("renderiza el nombre y los posts", async () => {
  const { usuario, posts, props } = montar();
  const pagina = PaginaPerfil(props);
  posts.resolver(["Uno", "Dos"]);
  usuario.resolver({ nombre: "Ana" });
  expect(renderToStaticMarkup(await pagina)).toBe("<main><h1>Ana</h1><ul><li>Uno</li><li>Dos</li></ul></main>");
});

test("sin posts muestra un mensaje en lugar de la lista", async () => {
  const { usuario, posts, props } = montar();
  const pagina = PaginaPerfil(props);
  usuario.resolver({ nombre: "Ana" });
  posts.resolver([]);
  expect(renderToStaticMarkup(await pagina)).toBe("<main><h1>Ana</h1><p>Sin posts</p></main>");
});

test("no usa hooks (un Server Component no puede)", () => {
  expect(studentFiles()["/pagina.tsx"]).not.toMatch(/use(?:State|Effect|Ref|Reducer)\\b/);
});
`,
  },
  solution: {
    "/pagina.tsx": `export async function PaginaPerfil({
  cargarUsuario,
  cargarPosts,
}: {
  cargarUsuario: () => Promise<{ nombre: string }>;
  cargarPosts: () => Promise<string[]>;
}) {
  const usuarioP = cargarUsuario();
  const postsP = cargarPosts();
  const [usuario, posts] = await Promise.all([usuarioP, postsP]);
  return (
    <main>
      <h1>{usuario.nombre}</h1>
      {posts.length === 0 ? (
        <p>Sin posts</p>
      ) : (
        <ul>
          {posts.map((titulo) => (
            <li key={titulo}>{titulo}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
`,
  },
  hints: [
    "Llama a las dos funciones primero y guarda las promesas en variables, sin await.",
    "Espera las dos juntas: const [usuario, posts] = await Promise.all([usuarioP, postsP]).",
    "Renderiza <p>Sin posts</p> cuando posts.length === 0.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [tipoSerializable, validarProps, memoPorRender, paginaEnParalelo];
