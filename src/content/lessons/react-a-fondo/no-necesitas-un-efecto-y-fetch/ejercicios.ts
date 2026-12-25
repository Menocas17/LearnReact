import type { ExerciseDef } from "@/content/types";

const derivar: ExerciseDef = {
  id: "efecto-ej-derivar-en-render",
  title: "Lista filtrada sin efectos",
  language: "tsx",
  concepts: ["react.no-necesitas-efecto"],
  instructions:
    "El panel de tareas guarda en estado lo que se puede calcular: `visibles` y `total` se rellenan desde dos efectos encadenados, así que el primer render pinta una lista vacía (y el HTML del servidor sale vacío). Reescribe `ListaFiltrada` para que no use `useEffect` ni estado derivado: `visibles` son las tareas cuyo texto contiene `texto` sin distinguir mayúsculas de minúsculas (con `texto` vacío, todas) y `total` es su cantidad. Debe pintar `<section><p>Resultados: N</p><ul><li>…</li></ul></section>` ya en el primer render, no debe modificar el array `tareas` y debe actualizarse cuando cambian las props.",
  starter: {
    "/lista.tsx": `import { useEffect, useState } from "react";

export function ListaFiltrada({ tareas, texto }: { tareas: string[]; texto: string }) {
  const [visibles, setVisibles] = useState<string[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setVisibles(tareas.filter((t) => t.toLowerCase().includes(texto.toLowerCase())));
  }, [tareas, texto]);

  useEffect(() => {
    setTotal(visibles.length);
  }, [visibles]);

  return (
    <section>
      <p>Resultados: {total}</p>
      <ul>
        {visibles.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
`,
  },
  tests: {
    "/lista.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { ListaFiltrada } from "./lista";

const tareas = ["Comprar pan", "Pagar la luz", "Comprar leche"];

test("el primer render (también en servidor) ya trae la lista filtrada", () => {
  expect(renderToStaticMarkup(<ListaFiltrada tareas={tareas} texto="comprar" />)).toBe(
    "<section><p>Resultados: 2</p><ul><li>Comprar pan</li><li>Comprar leche</li></ul></section>",
  );
});

test("texto vacío: todas las tareas", () => {
  expect(renderToStaticMarkup(<ListaFiltrada tareas={tareas} texto="" />)).toBe(
    "<section><p>Resultados: 3</p><ul><li>Comprar pan</li><li>Pagar la luz</li><li>Comprar leche</li></ul></section>",
  );
});

test("sin coincidencias: lista vacía y total 0", () => {
  expect(renderToStaticMarkup(<ListaFiltrada tareas={tareas} texto="zzz" />)).toBe(
    "<section><p>Resultados: 0</p><ul></ul></section>",
  );
});

test("se actualiza cuando cambian las props", async () => {
  const view = await render(<ListaFiltrada tareas={tareas} texto="comprar" />);
  expect(view.text()).toBe("Resultados: 2Comprar panComprar leche");
  await view.rerender(<ListaFiltrada tareas={tareas} texto="luz" />);
  expect(view.text()).toBe("Resultados: 1Pagar la luz");
  await view.rerender(<ListaFiltrada tareas={[...tareas, "Llamar a Luz"]} texto="luz" />);
  expect(view.text()).toBe("Resultados: 2Pagar la luzLlamar a Luz");
});

test("no modifica el array de entrada", () => {
  const copia = [...tareas];
  renderToStaticMarkup(<ListaFiltrada tareas={copia} texto="pan" />);
  expect(copia).toEqual(tareas);
});
`,
  },
  solution: {
    "/lista.tsx": `export function ListaFiltrada({ tareas, texto }: { tareas: string[]; texto: string }) {
  const visibles = tareas.filter((t) => t.toLowerCase().includes(texto.toLowerCase()));

  return (
    <section>
      <p>Resultados: {visibles.length}</p>
      <ul>
        {visibles.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
`,
  },
  hints: [
    "Lo que se puede calcular con las props no necesita estado: una constante en el cuerpo del componente.",
    "`total` es `visibles.length`: tampoco hace falta guardarlo.",
  ],
};

const resetConKey: ExerciseDef = {
  id: "efecto-ej-reset-con-key",
  title: "Cambiar de usuario reinicia la ficha",
  language: "tsx",
  concepts: ["react.no-necesitas-efecto"],
  instructions:
    "La ficha `Perfil` tiene dos estados locales (el borrador de una nota y si está expandida) y solo resetea el borrador con un efecto cuando cambia `userId`, así que la ficha del usuario nuevo aparece expandida y el cuerpo llega a renderizar con el borrador del anterior. Haz que, al cambiar `userId`, TODO el estado de `Perfil` se reinicie sin ningún efecto (borra el `useEffect`). Mientras `userId` no cambie, el estado debe conservarse al volver a renderizar. Puedes modificar los dos archivos.",
  starter: {
    "/perfil.tsx": `import { useEffect, useState } from "react";

export function Perfil({ userId }: { userId: number }) {
  const [borrador, setBorrador] = useState("");
  const [expandido, setExpandido] = useState(false);

  useEffect(() => {
    setBorrador("");
  }, [userId]);

  return (
    <article>
      <h2>Usuario {userId}</h2>
      <button onClick={() => setBorrador((b) => b + "x")}>Añadir</button>
      <button onClick={() => setExpandido((e) => !e)}>{expandido ? "Contraer" : "Expandir"}</button>
      <p>Borrador: {borrador}</p>
    </article>
  );
}
`,
    "/pagina.tsx": `import { Perfil } from "./perfil";

export function Pagina({ userId }: { userId: number }) {
  return <Perfil userId={userId} />;
}
`,
  },
  tests: {
    "/pagina.test.tsx": `import { render } from "learnreact/dom";
import { Pagina } from "./pagina";

test("render inicial", async () => {
  const view = await render(<Pagina userId={1} />);
  expect(view.text()).toBe("Usuario 1AñadirExpandirBorrador: ");
});

test("el estado se conserva mientras no cambia userId", async () => {
  const view = await render(<Pagina userId={1} />);
  const boton = view.query("button");
  await view.click("button");
  await view.click("button");
  await view.rerender(<Pagina userId={1} />);
  expect(view.text()).toContain("Borrador: xx");
  expect(view.query("button")).toBe(boton);
});

test("al cambiar userId se reinician el borrador Y el panel expandido", async () => {
  const view = await render(<Pagina userId={1} />);
  await view.click("button");
  await view.click("button");
  await view.click("button:nth-of-type(2)");
  expect(view.text()).toContain("Contraer");
  await view.rerender(<Pagina userId={2} />);
  expect(view.text()).toBe("Usuario 2AñadirExpandirBorrador: ");
});

test("el reinicio es de verdad: React recrea el componente y sus elementos", async () => {
  const view = await render(<Pagina userId={1} />);
  const antes = view.query("button");
  await view.rerender(<Pagina userId={2} />);
  expect(view.query("button")).not.toBe(antes);
});
`,
  },
  solution: {
    "/perfil.tsx": `import { useState } from "react";

export function Perfil({ userId }: { userId: number }) {
  const [borrador, setBorrador] = useState("");
  const [expandido, setExpandido] = useState(false);

  return (
    <article>
      <h2>Usuario {userId}</h2>
      <button onClick={() => setBorrador((b) => b + "x")}>Añadir</button>
      <button onClick={() => setExpandido((e) => !e)}>{expandido ? "Contraer" : "Expandir"}</button>
      <p>Borrador: {borrador}</p>
    </article>
  );
}
`,
    "/pagina.tsx": `import { Perfil } from "./perfil";

export function Pagina({ userId }: { userId: number }) {
  return <Perfil key={userId} userId={userId} />;
}
`,
  },
  hints: [
    "Dos componentes con la misma posición y tipo comparten estado; una `key` distinta los convierte en componentes distintos.",
    "La `key` va donde se usa `Perfil`, en `Pagina`.",
  ],
};

const carrera: ExerciseDef = {
  id: "efecto-ej-carrera-en-efecto",
  title: "Carga sin carreras ni cancelaciones olvidadas",
  language: "tsx",
  concepts: ["react.fetch-en-efectos"],
  instructions:
    "`Usuario` carga un nombre con `cargar(id, signal)` (una función que devuelve una promesa). Tal como está, en una red lenta puede quedarse con el nombre de una petición anterior, nunca cancela nada y enseña el error de una petición cancelada. Arréglalo con un efecto que tenga limpieza: (1) mientras no haya respuesta para el `id` actual se muestra `Cargando…`, también justo después de cambiar de `id` (no se enseña el nombre del `id` anterior); (2) una respuesta o error de una petición obsoleta nunca toca el estado, aunque `cargar` no respete la señal; (3) la limpieza aborta el `AbortController` de esa petición, al cambiar de `id` y al desmontar; (4) un rechazo con `name === \"AbortError\"` no se muestra; cualquier otro error se muestra como `Error: mensaje` dentro de `<p role=\"alert\">`; (5) con respuesta se muestra el nombre en un `<p>`. Simplificación: `cargar` es un parámetro para poder controlarlo en los tests; en una app real sería un `fetch` con la señal.",
  starter: {
    "/usuario.tsx": `import { useEffect, useState } from "react";

type Props = { id: number; cargar: (id: number, signal: AbortSignal) => Promise<string> };

export function Usuario({ id, cargar }: Props) {
  const [nombre, setNombre] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cargar(id, new AbortController().signal)
      .then((n) => setNombre(n))
      .catch((e: Error) => setError(e.message));
  }, [id, cargar]);

  if (error) return <p role="alert">Error: {error}</p>;
  return <p>{nombre ?? "Cargando…"}</p>;
}
`,
  },
  tests: {
    "/usuario.test.tsx": `import { act, render } from "learnreact/dom";
import { Usuario } from "./usuario";

function crearCargador({ respetaSenal = true } = {}) {
  const peticiones: { id: number; signal: AbortSignal; ok: (n: string) => void; fallar: (e: unknown) => void }[] = [];
  const cargar = (id: number, signal: AbortSignal) =>
    new Promise<string>((ok, fallar) => {
      peticiones.push({ id, signal, ok, fallar });
      if (respetaSenal) signal.addEventListener("abort", () => fallar(signal.reason));
    });
  return { cargar, peticiones };
}

test("muestra Cargando… y luego el nombre", async () => {
  const { cargar, peticiones } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  expect(view.text()).toBe("Cargando…");
  await act(async () => peticiones[0].ok("Ana"));
  expect(view.text()).toBe("Ana");
  expect(view.query("p")).not.toBeNull();
});

test("al cambiar de id vuelve a Cargando… sin enseñar el nombre anterior", async () => {
  const { cargar, peticiones } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await act(async () => peticiones[0].ok("Ana"));
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  expect(view.text()).toBe("Cargando…");
  await act(async () => peticiones[1].ok("Beto"));
  expect(view.text()).toBe("Beto");
});

test("una respuesta tardía de un id obsoleto no pisa la actual (aunque cargar ignore la señal)", async () => {
  const { cargar, peticiones } = crearCargador({ respetaSenal: false });
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  await act(async () => peticiones[1].ok("Beto"));
  await act(async () => peticiones[0].ok("Ana"));
  expect(view.text()).toBe("Beto");
});

test("un error de una petición obsoleta no se muestra", async () => {
  const { cargar, peticiones } = crearCargador({ respetaSenal: false });
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  await act(async () => peticiones[0].fallar(new Error("caída")));
  expect(view.text()).toBe("Cargando…");
  await act(async () => peticiones[1].ok("Beto"));
  expect(view.text()).toBe("Beto");
});

test("la limpieza aborta la petición anterior al cambiar de id y la actual al desmontar", async () => {
  const { cargar, peticiones } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  expect(peticiones[0].signal.aborted).toBe(false);
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  expect(peticiones[0].signal.aborted).toBe(true);
  expect(peticiones[1].signal.aborted).toBe(false);
  await view.unmount();
  expect(peticiones[1].signal.aborted).toBe(true);
});

test("el AbortError de la petición cancelada no se enseña como error", async () => {
  const { cargar } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  expect(view.query("[role=alert]")).toBeNull();
  expect(view.text()).toBe("Cargando…");
});

test("un error real se muestra como alerta", async () => {
  const { cargar, peticiones } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await act(async () => peticiones[0].fallar(new Error("HTTP 500")));
  expect(view.query("[role=alert]")?.textContent).toBe("Error: HTTP 500");
});

test("tras un error, cambiar de id vuelve a cargar", async () => {
  const { cargar, peticiones } = crearCargador();
  const view = await render(<Usuario id={1} cargar={cargar} />);
  await act(async () => peticiones[0].fallar(new Error("HTTP 500")));
  await view.rerender(<Usuario id={2} cargar={cargar} />);
  expect(view.text()).toBe("Cargando…");
  await act(async () => peticiones[1].ok("Beto"));
  expect(view.text()).toBe("Beto");
});
`,
  },
  solution: {
    "/usuario.tsx": `import { useEffect, useState } from "react";

type Props = { id: number; cargar: (id: number, signal: AbortSignal) => Promise<string> };
type Resultado = { id: number; nombre: string } | { id: number; error: string };

export function Usuario({ id, cargar }: Props) {
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    let ignore = false;
    cargar(id, controlador.signal).then(
      (nombre) => {
        if (!ignore) setResultado({ id, nombre });
      },
      (e: unknown) => {
        if (ignore || (e as { name?: string } | null)?.name === "AbortError") return;
        setResultado({ id, error: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      ignore = true;
      controlador.abort();
    };
  }, [id, cargar]);

  if (resultado === null || resultado.id !== id) return <p>Cargando…</p>;
  if ("error" in resultado) return <p role="alert">Error: {resultado.error}</p>;
  return <p>{resultado.nombre}</p>;
}
`,
  },
  hints: [
    "El estado guarda el resultado junto con el id al que pertenece; si no coincide con el id actual, estás cargando (se deriva en el render).",
    "Dentro del efecto: crea un AbortController, un flag `ignore` y devuelve una limpieza que ponga el flag a true y llame a `abort()`.",
    "Un `AbortError` no es un error que enseñar: es la señal de que tú mismo cancelaste.",
  ],
};

const estadoPeticion: ExerciseDef = {
  id: "efecto-ej-estado-de-peticion",
  title: "El estado de una petición, con tipos y sin carreras",
  language: "ts",
  concepts: ["react.fetch-en-efectos"],
  instructions:
    "Modelar una petición con `{ cargando: boolean; datos?: T; error?: string }` permite estados imposibles (cargando y con error a la vez) y no impide una carrera: la respuesta de una petición vieja pisa a la nueva. En `/peticion.ts` define (sin usar `any`): (1) `Estado<T>` como unión discriminada por `fase`: `{ fase: \"inactivo\" }`, `{ fase: \"cargando\"; peticion: number }`, `{ fase: \"ok\"; peticion: number; datos: T }` y `{ fase: \"error\"; peticion: number; error: string }`; (2) `Accion<T>` como unión discriminada por `tipo`: `empezar` (con `peticion`), `resolver` (con `peticion` y `datos: T`) y `fallar` (con `peticion` y `error`); (3) `inicial: Estado<never>` en fase `inactivo`; (4) `reducir(estado, accion)`: `empezar` pasa a `cargando` con ese número de petición (aunque hubiera otra en curso); `resolver` y `fallar` solo se aplican si el estado es `cargando` Y su `peticion` coincide con la de la acción (una respuesta obsoleta o repetida devuelve el mismo objeto `estado`); (5) `describir(estado: Estado<string[]>)`: `Sin pedir`, `Cargando #N…`, `K resultados` o `Error: mensaje`, con un `switch` exhaustivo. Simplificación: es el modelo del patrón de petición con identificador (no hay efectos ni red).",
  starter: {
    "/peticion.ts": `export type Estado<T> = { cargando: boolean; datos?: T; error?: string };

export type Accion<T> = { tipo: string; peticion?: number; datos?: T; error?: string };

export const inicial: Estado<never> = { cargando: false };

export function reducir<T>(estado: Estado<T>, accion: Accion<T>): Estado<T> {
  if (accion.tipo === "empezar") return { cargando: true };
  if (accion.tipo === "resolver") return { cargando: false, datos: accion.datos };
  return { cargando: false, error: accion.error };
}

export function describir(estado: Estado<string[]>): string {
  if (estado.error) return "Error: " + estado.error;
  if (estado.cargando) return "Cargando…";
  return estado.datos ? estado.datos.length + " resultados" : "Sin pedir";
}
`,
  },
  tests: {
    "/peticion.test.ts": `import { reducir, describir, inicial } from "./peticion";

describe("reducir y describir (ejecución)", () => {
  test("empezar -> cargando con su número", () => {
    const s = reducir<string[]>(inicial, { tipo: "empezar", peticion: 1 });
    expect(s).toEqual({ fase: "cargando", peticion: 1 });
    expect(describir(s)).toBe("Cargando #1…");
  });

  test("resolver con la petición vigente -> ok", () => {
    const s1 = reducir<string[]>(inicial, { tipo: "empezar", peticion: 1 });
    const s2 = reducir(s1, { tipo: "resolver", peticion: 1, datos: ["a", "b"] });
    expect(s2).toEqual({ fase: "ok", peticion: 1, datos: ["a", "b"] });
    expect(describir(s2)).toBe("2 resultados");
  });

  test("fallar con la petición vigente -> error", () => {
    const s1 = reducir<string[]>(inicial, { tipo: "empezar", peticion: 4 });
    const s2 = reducir(s1, { tipo: "fallar", peticion: 4, error: "HTTP 500" });
    expect(s2).toEqual({ fase: "error", peticion: 4, error: "HTTP 500" });
    expect(describir(s2)).toBe("Error: HTTP 500");
  });

  test("una respuesta obsoleta no cambia el estado (mismo objeto)", () => {
    const s1 = reducir<string[]>(inicial, { tipo: "empezar", peticion: 1 });
    const s2 = reducir(s1, { tipo: "empezar", peticion: 2 });
    const tarde = reducir(s2, { tipo: "resolver", peticion: 1, datos: ["viejo"] });
    expect(tarde).toBe(s2);
    const tardeError = reducir(s2, { tipo: "fallar", peticion: 1, error: "viejo" });
    expect(tardeError).toBe(s2);
    const ok = reducir(s2, { tipo: "resolver", peticion: 2, datos: ["nuevo"] });
    expect(ok).toEqual({ fase: "ok", peticion: 2, datos: ["nuevo"] });
  });

  test("una respuesta repetida o fuera de una carga se ignora", () => {
    const ok = reducir<string[]>(reducir(inicial, { tipo: "empezar", peticion: 1 }), { tipo: "resolver", peticion: 1, datos: ["a"] });
    expect(reducir(ok, { tipo: "resolver", peticion: 1, datos: ["otro"] })).toBe(ok);
    expect(reducir(inicial, { tipo: "resolver", peticion: 1, datos: ["x"] })).toBe(inicial);
  });

  test("describir el estado inicial", () => {
    expect(describir(inicial)).toBe("Sin pedir");
  });
});

describe("tipos", () => {
  const modulo = (extra: string) => ({ ...studentFiles(), "/main.ts": 'import { Estado, Accion, reducir, inicial, describir } from "./peticion";\\n' + extra });

  test("sin any explícito y sin errores con strict", async () => {
    for (const codigo of Object.values(studentFiles())) expect(codigo).not.toMatch(/\\bany\\b/);
    await expectNoTypeErrors(studentFiles());
  });

  test("los estados válidos compilan", async () => {
    await expectNoTypeErrors(
      modulo(
        'export const a: Estado<number> = { fase: "inactivo" };\\n' +
          'export const b: Estado<number> = { fase: "cargando", peticion: 1 };\\n' +
          'export const c: Estado<number> = { fase: "ok", peticion: 1, datos: 3 };\\n' +
          'export const d: Estado<number> = { fase: "error", peticion: 1, error: "x" };\\n' +
          'export const e: Accion<number> = { tipo: "resolver", peticion: 1, datos: 2 };\\n' +
          "export const f = reducir<number>(inicial, e);\\n" +
          "export const g = describir({ fase: 'inactivo' });\\n",
      ),
    );
  });

  test("ok sin datos es un error TS2322", async () => {
    await expectTypeError(modulo('export const c: Estado<number> = { fase: "ok", peticion: 1 };'), 2322);
  });

  test("datos de otro tipo que T es un error TS2322", async () => {
    await expectTypeError(modulo('export const c: Estado<number> = { fase: "ok", peticion: 1, datos: "tres" };'), 2322);
  });

  test("una fase inexistente es un error TS2322", async () => {
    await expectTypeError(modulo('export const c: Estado<number> = { fase: "listo", peticion: 1 };'), 2322);
  });

  test("cargando con datos es un error TS2353 (propiedad que sobra)", async () => {
    await expectTypeError(modulo('export const c: Estado<number> = { fase: "cargando", peticion: 1, datos: 1 };'), 2353);
  });

  test("leer datos sin comprobar la fase es un error TS2339", async () => {
    await expectTypeError(modulo("export const leer = (e: Estado<number>) => e.datos;"), 2339);
  });

  test("al comprobar la fase, datos se puede leer", async () => {
    await expectNoTypeErrors(modulo('export const leer = (e: Estado<number>) => (e.fase === "ok" ? e.datos : 0);'));
  });

  test("una acción resolver sin datos es un error TS2322", async () => {
    await expectTypeError(modulo('export const a: Accion<number> = { tipo: "resolver", peticion: 1 };'), 2322);
  });

  test("las cuatro fases son exactamente esas: un switch sin una de ellas no devuelve siempre (TS2366)", async () => {
    await expectTypeError(
      modulo('export function f(e: Estado<number>): string { switch (e.fase) { case "inactivo": case "cargando": case "ok": return "x"; } }'),
      2366,
    );
    await expectNoTypeErrors(
      modulo('export function f(e: Estado<number>): string { switch (e.fase) { case "inactivo": case "cargando": case "ok": case "error": return "x"; } }'),
    );
  });
});
`,
  },
  solution: {
    "/peticion.ts": `export type Estado<T> =
  | { fase: "inactivo" }
  | { fase: "cargando"; peticion: number }
  | { fase: "ok"; peticion: number; datos: T }
  | { fase: "error"; peticion: number; error: string };

export type Accion<T> =
  | { tipo: "empezar"; peticion: number }
  | { tipo: "resolver"; peticion: number; datos: T }
  | { tipo: "fallar"; peticion: number; error: string };

export const inicial: Estado<never> = { fase: "inactivo" };

export function reducir<T>(estado: Estado<T>, accion: Accion<T>): Estado<T> {
  switch (accion.tipo) {
    case "empezar":
      return { fase: "cargando", peticion: accion.peticion };
    case "resolver":
      if (estado.fase !== "cargando" || estado.peticion !== accion.peticion) return estado;
      return { fase: "ok", peticion: accion.peticion, datos: accion.datos };
    case "fallar":
      if (estado.fase !== "cargando" || estado.peticion !== accion.peticion) return estado;
      return { fase: "error", peticion: accion.peticion, error: accion.error };
  }
}

export function describir(estado: Estado<string[]>): string {
  switch (estado.fase) {
    case "inactivo":
      return "Sin pedir";
    case "cargando":
      return "Cargando #" + estado.peticion + "…";
    case "ok":
      return estado.datos.length + " resultados";
    case "error":
      return "Error: " + estado.error;
  }
}
`,
  },
  hints: [
    "Cada miembro de la unión lleva su `fase` literal; `datos` solo existe en `ok` y `error` solo en `error`.",
    "En `reducir`, `resolver` y `fallar` empiezan comprobando que el estado es `cargando` y que el número de petición coincide; si no, devuelve `estado` tal cual.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [derivar, resetConKey, carrera, estadoPeticion];
