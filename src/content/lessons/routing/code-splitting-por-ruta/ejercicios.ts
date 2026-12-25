import type { ExerciseDef } from "@/content/types";

const planificarChunks: ExerciseDef = {
  id: "routing-planificar-chunks",
  title: "Planifica los chunks del bundler",
  concepts: ["routing.code-splitting"],
  instructions: `Un bundler que divide el código parte el grafo de módulos en chunks (los ficheros JS que se generan). Modelo simplificado, el que aplica esbuild con \`splitting: true\` a los módulos de tu proyecto (Vite, que usa otro bundler, además deja en el chunk de la entrada lo que esta ya carga; no lo modelamos).

Implementa \`planificarChunks(grafo, entrada)\`. \`grafo\` es un objeto \`{ nombre: { estaticos?: string[], dinamicos?: string[] } }\`: \`estaticos\` son los \`import x from\` y \`dinamicos\` los \`import()\`. Un módulo que no aparece como clave no importa nada. Las reglas:

1. Las **raíces** son la \`entrada\` y todo módulo que se importe con \`import()\` desde algún módulo alcanzable desde la entrada (siguiendo imports estáticos o dinámicos).
2. La **clausura estática** de una raíz es la propia raíz más todo lo que alcanza siguiendo solo imports estáticos (cuidado con los ciclos).
3. Cada módulo alcanzable pertenece a las raíces cuya clausura estática lo contiene. Los módulos con el mismo conjunto de raíces forman un chunk.
4. El resultado es un objeto cuyas claves son los nombres de las raíces del conjunto, ordenados alfabéticamente y unidos con "+", y cuyos valores son los nombres de los módulos del chunk, ordenados alfabéticamente. Los módulos inalcanzables no aparecen.

Ejemplo: si \`main\` importa \`Home\` y \`shared\` de forma estática y \`Informes\` con \`import()\`, e \`Informes\` importa \`shared\`, el resultado es \`{ main: ["Home", "main"], Informes: ["Informes"], "Informes+main": ["shared"] }\`.`,
  starter: {
    "/chunks.js": `export function planificarChunks(grafo, entrada) {
  // Ahora todo va en un único chunk: es lo que pasa sin ningún import()
  return { [entrada]: [entrada] };
}
`,
  },
  tests: {
    "/chunks.test.js": `import { planificarChunks } from "./chunks";

describe("planificarChunks", () => {
  test("sin import() dinámico todo cae en el chunk de la entrada", () => {
    const g = { main: { estaticos: ["Home", "util"] }, Home: { estaticos: ["util"] } };
    expect(planificarChunks(g, "main")).toEqual({ main: ["Home", "main", "util"] });
  });

  test("un import() crea un chunk con lo que solo esa ruta usa", () => {
    const g = {
      main: { estaticos: ["Home"], dinamicos: ["Informes"] },
      Informes: { estaticos: ["chart"] },
    };
    expect(planificarChunks(g, "main")).toEqual({ main: ["Home", "main"], Informes: ["Informes", "chart"] });
  });

  test("lo que usan la entrada y una ruta perezosa va a un chunk compartido", () => {
    const g = {
      main: { estaticos: ["Home", "shared"], dinamicos: ["Informes"] },
      Home: { estaticos: ["shared"] },
      Informes: { estaticos: ["shared", "chart"] },
    };
    expect(planificarChunks(g, "main")).toEqual({
      main: ["Home", "main"],
      Informes: ["Informes", "chart"],
      "Informes+main": ["shared"],
    });
  });

  test("lo que usan solo dos rutas perezosas va a su propio chunk compartido", () => {
    const g = {
      main: { estaticos: ["Home"], dinamicos: ["Informes", "Ajustes"] },
      Informes: { estaticos: ["fmt", "chart"] },
      Ajustes: { estaticos: ["fmt"] },
    };
    expect(planificarChunks(g, "main")).toEqual({
      main: ["Home", "main"],
      Informes: ["Informes", "chart"],
      Ajustes: ["Ajustes"],
      "Ajustes+Informes": ["fmt"],
    });
  });

  test("una ruta perezosa puede importar otra ruta perezosa", () => {
    const g = {
      main: { dinamicos: ["Informes"] },
      Informes: { estaticos: ["util"], dinamicos: ["Exportar"] },
      Exportar: { estaticos: ["util", "pdf"] },
    };
    expect(planificarChunks(g, "main")).toEqual({
      main: ["main"],
      Informes: ["Informes"],
      Exportar: ["Exportar", "pdf"],
      "Exportar+Informes": ["util"],
    });
  });

  test("los ciclos de imports estáticos terminan", () => {
    const g = { main: { estaticos: ["a"] }, a: { estaticos: ["b"] }, b: { estaticos: ["a", "main"] } };
    expect(planificarChunks(g, "main")).toEqual({ main: ["a", "b", "main"] });
  });

  test("los módulos inalcanzables y los destinos de import() no alcanzables se ignoran", () => {
    const g = {
      main: { estaticos: ["Home"] },
      huerfano: { dinamicos: ["Fantasma"] },
      Fantasma: { estaticos: ["x"] },
    };
    expect(planificarChunks(g, "main")).toEqual({ main: ["Home", "main"] });
  });

  test("el mismo destino importado desde dos sitios es una sola raíz", () => {
    const g = {
      main: { estaticos: ["Nav"], dinamicos: ["Informes"] },
      Nav: { dinamicos: ["Informes"] },
      Informes: { estaticos: ["chart"] },
    };
    expect(planificarChunks(g, "main")).toEqual({ main: ["Nav", "main"], Informes: ["Informes", "chart"] });
  });
});
`,
  },
  solution: {
    "/chunks.js": `export function planificarChunks(grafo, entrada) {
  const estaticos = (m) => grafo[m]?.estaticos ?? [];
  const dinamicos = (m) => grafo[m]?.dinamicos ?? [];

  // 1. Raíces: la entrada y los destinos de import() alcanzables desde ella
  const vistos = new Set([entrada]);
  const pendientes = [entrada];
  const raices = new Set([entrada]);
  while (pendientes.length > 0) {
    const m = pendientes.pop();
    for (const d of dinamicos(m)) raices.add(d);
    for (const s of [...estaticos(m), ...dinamicos(m)]) {
      if (!vistos.has(s)) {
        vistos.add(s);
        pendientes.push(s);
      }
    }
  }

  // 2. Clausura estática de cada raíz
  const duenos = new Map();
  for (const raiz of raices) {
    const clausura = new Set([raiz]);
    const pila = [raiz];
    while (pila.length > 0) {
      const m = pila.pop();
      for (const s of estaticos(m)) {
        if (!clausura.has(s)) {
          clausura.add(s);
          pila.push(s);
        }
      }
    }
    for (const m of clausura) {
      if (!duenos.has(m)) duenos.set(m, []);
      duenos.get(m).push(raiz);
    }
  }

  // 3-4. Agrupar por conjunto de raíces
  const chunks = {};
  for (const [m, rs] of duenos) {
    const clave = [...rs].sort().join("+");
    (chunks[clave] ??= []).push(m);
  }
  for (const clave of Object.keys(chunks)) chunks[clave].sort();
  return chunks;
}
`,
  },
  hints: [
    "Calcula primero las raíces con un recorrido que siga imports estáticos y dinámicos, y después una clausura que siga solo los estáticos. Usa un Set de visitados para no entrar en bucle con los ciclos.",
    "Para cada módulo guarda la lista de raíces que lo contienen; la clave del chunk es esa lista ordenada y unida con '+'.",
  ],
};

const lazyConReintento: ExerciseDef = {
  id: "routing-lazy-con-reintento",
  title: "lazy que reintenta la descarga",
  language: "tsx",
  concepts: ["routing.code-splitting"],
  instructions:
    "Una red inestable hace que `import()` rechace de vez en cuando y la ruta cae en el error boundary. Implementa `lazyConReintento(load, intentos = 3)` en /cargador.tsx: devuelve un componente creado con `React.lazy` cuyo `load` llama a la función recibida hasta `intentos` veces seguidas y se queda con el primer resultado correcto; si los `intentos` fallan, rechaza con el último error. Los reintentos ocurren DENTRO de la función que recibe `lazy` (React cachea la promesa que esa función devuelve, y también su rechazo), y una vez resuelto no se vuelve a llamar a `load`. Aquí el reintento es inmediato; en un proyecto real añadirías una espera.",
  starter: {
    "/cargador.tsx": `import { lazy, type ComponentType } from "react";

export type Carga<P> = () => Promise<{ default: ComponentType<P> }>;

export function lazyConReintento<P extends object>(load: Carga<P>, intentos = 3) {
  // Ahora solo hay un intento
  return lazy(load);
}
`,
  },
  tests: {
    "/cargador.test.tsx": `import { Component, Suspense, type ReactNode } from "react";
import { render, act } from "learnreact/dom";
import { lazyConReintento } from "./cargador";

class Limite extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <p>Error: {this.state.error.message}</p> : this.props.children;
  }
}

const Informes = () => <p>Informes listos</p>;
const esperar = () => act(async () => { await new Promise((r) => setTimeout(r, 5)); });

function falla(veces: number) {
  const contador = { llamadas: 0 };
  const load = () => {
    contador.llamadas++;
    return contador.llamadas <= veces
      ? Promise.reject(new TypeError("fallo de red " + contador.llamadas))
      : Promise.resolve({ default: Informes });
  };
  return { load, contador };
}

async function montar(Ruta: React.ComponentType) {
  const view = await render(
    <Limite>
      <Suspense fallback={<p>Cargando…</p>}>
        <Ruta />
      </Suspense>
    </Limite>,
  );
  await esperar();
  return view;
}

describe("lazyConReintento", () => {
  test("si carga a la primera, llama a load una sola vez", async () => {
    const { load, contador } = falla(0);
    const view = await montar(lazyConReintento(load));
    expect(view.text()).toBe("Informes listos");
    expect(contador.llamadas).toBe(1);
  });

  test("se recupera de dos fallos con los 3 intentos por defecto", async () => {
    const { load, contador } = falla(2);
    const view = await montar(lazyConReintento(load));
    expect(view.text()).toBe("Informes listos");
    expect(contador.llamadas).toBe(3);
  });

  test("respeta el número de intentos indicado y propaga el último error", async () => {
    const { load, contador } = falla(100);
    const view = await montar(lazyConReintento(load, 2));
    expect(view.text()).toBe("Error: fallo de red 2");
    expect(contador.llamadas).toBe(2);
  });

  test("con un solo intento no reintenta", async () => {
    const { load, contador } = falla(1);
    const view = await montar(lazyConReintento(load, 1));
    expect(view.text()).toBe("Error: fallo de red 1");
    expect(contador.llamadas).toBe(1);
  });

  test("una vez cargado, volver a montar no vuelve a llamar a load", async () => {
    const { load, contador } = falla(1);
    const Ruta = lazyConReintento(load);
    const a = await montar(Ruta);
    expect(a.text()).toBe("Informes listos");
    const b = await montar(Ruta);
    expect(b.text()).toBe("Informes listos");
    expect(contador.llamadas).toBe(2);
  });
});
`,
  },
  solution: {
    "/cargador.tsx": `import { lazy, type ComponentType } from "react";

export type Carga<P> = () => Promise<{ default: ComponentType<P> }>;

export function lazyConReintento<P extends object>(load: Carga<P>, intentos = 3) {
  return lazy(async () => {
    let ultimo: unknown;
    for (let i = 0; i < intentos; i++) {
      try {
        return await load();
      } catch (error) {
        ultimo = error;
      }
    }
    throw ultimo;
  });
}
`,
  },
  hints: [
    "lazy recibe una función que puede ser async: dentro puedes hacer un bucle for con try/catch y devolver el resultado en cuanto un intento funcione.",
    "Guarda el último error en una variable y lánzalo al salir del bucle; el for tiene un máximo fijo de vueltas, así que no hay riesgo de bucle infinito.",
  ],
};

const precargaDeRuta: ExerciseDef = {
  id: "routing-precarga-de-ruta",
  title: "Precarga al pasar el ratón",
  language: "tsx",
  concepts: ["routing.code-splitting"],
  instructions:
    "Quieres que el chunk de /informes empiece a descargarse cuando el usuario pasa el ratón sobre el enlace, no cuando ya ha hecho clic. Implementa `crearRutaPerezosa(load)` en /ruta.tsx: devuelve `{ Componente, precargar }`. `precargar()` llama a `load` como máximo una vez y devuelve siempre la misma promesa mientras no haya fallado; si esa promesa rechaza, el siguiente `precargar()` vuelve a intentarlo llamando a `load` de nuevo. `Componente` es un `React.lazy` que usa `precargar` como su función de carga, de modo que renderizarlo después de precargar NO vuelve a llamar a `load`. (Es un modelo: `import()` ya evalúa el módulo una sola vez; lo que evitas aquí es la segunda petición por tu cuenta.)",
  starter: {
    "/ruta.tsx": `import { lazy, type ComponentType } from "react";

export type Carga<P> = () => Promise<{ default: ComponentType<P> }>;

export function crearRutaPerezosa<P extends object>(load: Carga<P>) {
  return { Componente: lazy(load), precargar: load };
}
`,
  },
  tests: {
    "/ruta.test.tsx": `import { Suspense } from "react";
import { render, act } from "learnreact/dom";
import { crearRutaPerezosa } from "./ruta";

const Informes = () => <p>Informes listos</p>;
const esperar = () => act(async () => { await new Promise((r) => setTimeout(r, 5)); });

function cargador(fallos = 0) {
  const estado = { llamadas: 0 };
  const load = () => {
    estado.llamadas++;
    return estado.llamadas <= fallos ? Promise.reject(new Error("sin red")) : Promise.resolve({ default: Informes });
  };
  return { load, estado };
}

describe("crearRutaPerezosa", () => {
  test("precargar() varias veces llama a load una sola vez y devuelve la misma promesa", async () => {
    const { load, estado } = cargador();
    const { precargar } = crearRutaPerezosa(load);
    const a = precargar();
    const b = precargar();
    expect(a).toBe(b);
    await a;
    expect(estado.llamadas).toBe(1);
  });

  test("renderizar después de precargar no vuelve a llamar a load", async () => {
    const { load, estado } = cargador();
    const { Componente, precargar } = crearRutaPerezosa(load);
    await precargar();
    const view = await render(
      <Suspense fallback={<p>Cargando…</p>}>
        <Componente />
      </Suspense>,
    );
    await esperar();
    expect(view.text()).toBe("Informes listos");
    expect(estado.llamadas).toBe(1);
  });

  test("sin precarga, renderizar carga la ruta una sola vez", async () => {
    const { load, estado } = cargador();
    const { Componente } = crearRutaPerezosa(load);
    const view = await render(
      <Suspense fallback={<p>Cargando…</p>}>
        <Componente />
      </Suspense>,
    );
    await esperar();
    expect(view.text()).toBe("Informes listos");
    expect(estado.llamadas).toBe(1);
  });

  test("si la precarga falla, un nuevo precargar() vuelve a intentarlo", async () => {
    const { load, estado } = cargador(1);
    const { precargar } = crearRutaPerezosa(load);
    await expect(precargar()).rejects.toThrow("sin red");
    expect(estado.llamadas).toBe(1);
    const modulo = await precargar();
    expect(modulo.default).toBe(Informes);
    expect(estado.llamadas).toBe(2);
    await precargar();
    expect(estado.llamadas).toBe(2);
  });
});
`,
  },
  solution: {
    "/ruta.tsx": `import { lazy, type ComponentType } from "react";

export type Carga<P> = () => Promise<{ default: ComponentType<P> }>;

export function crearRutaPerezosa<P extends object>(load: Carga<P>) {
  let promesa: ReturnType<Carga<P>> | null = null;
  const precargar = () => {
    if (!promesa) {
      promesa = load();
      promesa.catch(() => {
        promesa = null;
      });
    }
    return promesa;
  };
  return { Componente: lazy(precargar), precargar };
}
`,
  },
  hints: [
    "Guarda la promesa en una variable del cierre y créala solo si todavía no existe.",
    "Cuando la promesa rechace, vuelve a poner la variable a null para permitir un nuevo intento; recuerda que precargar() debe devolver la misma promesa mientras no haya fallado.",
  ],
};

const cargaNombrada: ExerciseDef = {
  id: "routing-carga-nombrada-tipada",
  title: "Adapta una exportación con nombre a lazy",
  language: "ts",
  concepts: ["routing.code-splitting"],
  instructions:
    "`React.lazy` espera una función cuya promesa resuelva a `{ default: componente }`, pero tu módulo exporta `Informes` con nombre. Escribe en /carga.ts el tipo `Carga<T>` (una función sin parámetros que devuelve una promesa de `{ default: T }`) y la función genérica `comoDefault(load, nombre)`, que recibe `load: () => Promise<M>` (M es el tipo del módulo) y el nombre de una exportación, y devuelve una `Carga` cuyo `default` es esa exportación, con su tipo exacto (`M[K]`). Debe compilar en modo estricto SIN usar `any` (ni explícito ni inferido) y rechazar con un error de tipos un nombre que no exista en el módulo. Los componentes de React se sustituyen aquí por funciones normales porque el sandbox no incluye los tipos de React.",
  starter: {
    "/carga.ts": `export type Carga<T> = () => Promise<unknown>;

export function comoDefault(load: () => Promise<any>, nombre: string): Carga<any> {
  return load;
}
`,
  },
  tests: {
    "/carga.test.ts": `import { comoDefault } from "./carga";

const USO = \`
import { comoDefault, type Carga } from "./carga";

const modulo = {
  Informes: (props: { anio: number }) => props.anio * 2,
  VERSION: "1.0",
};
const load = async () => modulo;
\`;

const fuente = () => studentFiles()["/carga.ts"].replace(/\\/\\*[\\s\\S]*?\\*\\/|\\/\\/.*$/gm, "");

describe("tipos de comoDefault", () => {
  test("el fichero compila en modo estricto", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("no se escapa por any", () => {
    expect(fuente()).not.toMatch(/\\bany\\b/);
  });

  test("el uso correcto compila y conserva el tipo exacto de la exportación", async () => {
    const uso = USO + \`
async function main() {
  const carga = comoDefault(load, "Informes");
  const componente: (props: { anio: number }) => number = (await carga()).default;
  const v: Carga<string> = comoDefault(load, "VERSION");
  return [componente({ anio: 2 }), v];
}
main();
\`;
    await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
  });

  test("el default NO es any: asignarlo a un tipo incompatible da TS2322", async () => {
    const uso = USO + \`
async function main() {
  const carga = comoDefault(load, "Informes");
  const mal: string = (await carga()).default;
  return mal;
}
main();
\`;
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322);
  });

  test("Carga<string> no admite una exportación de otro tipo (TS2322)", async () => {
    const uso = USO + \`
const mal: Carga<number> = comoDefault(load, "VERSION");
void mal;
\`;
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2322);
  });

  test("un nombre que no existe en el módulo da TS2345", async () => {
    const uso = USO + \`
comoDefault(load, "Inexistente");
\`;
    await expectTypeError({ ...studentFiles(), "/uso.ts": uso }, 2345);
  });
});

describe("comportamiento de comoDefault", () => {
  test("resuelve a un objeto con default igual a la exportación pedida", async () => {
    const modulo = { Informes: () => "x", VERSION: "1.0" };
    const carga = comoDefault(async () => modulo, "Informes");
    const resultado = await carga();
    expect(Object.keys(resultado)).toEqual(["default"]);
    expect(resultado.default).toBe(modulo.Informes);
  });

  test("no llama a load hasta que se invoca la carga", async () => {
    let llamadas = 0;
    const carga = comoDefault(async () => { llamadas++; return { a: 1 }; }, "a");
    expect(llamadas).toBe(0);
    await carga();
    expect(llamadas).toBe(1);
  });
});
`,
  },
  solution: {
    "/carga.ts": `export type Carga<T> = () => Promise<{ default: T }>;

export function comoDefault<M, K extends keyof M>(load: () => Promise<M>, nombre: K): Carga<M[K]> {
  return async () => {
    const modulo = await load();
    return { default: modulo[nombre] };
  };
}
`,
  },
  hints: [
    "Necesitas dos parámetros de tipo: M para el módulo y K extends keyof M para el nombre. El tipo de retorno depende de ambos.",
    "El valor que devuelve la carga es { default: modulo[nombre] }, y su tipo es M[K].",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [planificarChunks, lazyConReintento, precargaDeRuta, cargaNombrada];
