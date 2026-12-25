import type { ExerciseDef } from "@/content/types";

/** C: useTransition para no esconder lo que ya está a la vista, con indicador de pendiente. */
const pestanas: ExerciseDef = {
  id: "trans-pestanas-pendiente",
  title: "Pestañas que no se esconden al cambiar",
  language: "tsx",
  concepts: ["react.transiciones"],
  instructions:
    "En DevBoard, al pulsar «Informes» desaparece el panel de «Tareas» y aparece «Cargando panel...» hasta que llegan los datos. En /pestanas.tsx arregla `Pestanas` para que cambiar de pestaña sea una transición: (1) al pulsar una pestaña cuyo panel aún no ha cargado, sigue visible el panel anterior y NO aparece «Cargando panel...»; (2) mientras la transición está pendiente se ve un `<p>` con el texto «Cambiando de pestaña...» (y nada cuando no hay transición pendiente); (3) la primera carga (cuando aún no hay nada a la vista) sigue mostrando «Cargando panel...»; (4) volver a una pestaña ya cargada muestra su contenido al instante. Usa `useTransition`; no cambies `Panel`.",
  starter: {
    "/pestanas.tsx": `import { Suspense, use, useState } from "react";

function Panel({ nombre, cargar }: { nombre: string; cargar: (nombre: string) => Promise<string> }) {
  return <section>{use(cargar(nombre))}</section>;
}

export function Pestanas({ cargar }: { cargar: (nombre: string) => Promise<string> }) {
  const [tab, setTab] = useState("tareas");

  return (
    <div>
      <nav>
        <button onClick={() => setTab("tareas")}>Tareas</button>
        <button onClick={() => setTab("informes")}>Informes</button>
      </nav>
      <Suspense fallback={<p>Cargando panel...</p>}>
        <Panel nombre={tab} cargar={cargar} />
      </Suspense>
    </div>
  );
}
`,
  },
  tests: {
    "/pestanas.test.tsx": `import { render, act } from "learnreact/dom";
import { Pestanas } from "./pestanas";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function crearCargador() {
  const m = new Map<string, any>();
  const dif = (nombre: string) => {
    if (!m.has(nombre)) {
      let ok: any;
      const promesa = new Promise<string>((r) => {
        ok = r;
      });
      m.set(nombre, { promesa, ok });
    }
    return m.get(nombre);
  };
  return {
    cargar: (nombre: string) => dif(nombre).promesa,
    resolver: (nombre: string, valor: string) =>
      act(async () => {
        dif(nombre).ok(valor);
        await sleep(5);
      }),
  };
}

test("la primera carga muestra el fallback", async () => {
  const c = crearCargador();
  const view = await render(<Pestanas cargar={c.cargar} />);
  expect(view.html()).toContain("Cargando panel...");
  await c.resolver("tareas", "Contenido tareas");
  expect(view.text()).toContain("Contenido tareas");
  expect(view.html()).not.toContain("Cargando panel...");
  await view.unmount();
});

test("al cambiar a una pestaña sin cargar se conserva el panel anterior y no hay fallback", async () => {
  const c = crearCargador();
  const view = await render(<Pestanas cargar={c.cargar} />);
  await c.resolver("tareas", "Contenido tareas");
  await view.click(view.queryAll("button")[1]);
  expect(view.html()).not.toContain("Cargando panel...");
  expect(view.text()).toContain("Contenido tareas");
  expect(view.text()).toContain("Cambiando de pestaña...");
  await view.unmount();
});

test("al llegar los datos se muestra el panel nuevo y desaparece el indicador", async () => {
  const c = crearCargador();
  const view = await render(<Pestanas cargar={c.cargar} />);
  await c.resolver("tareas", "Contenido tareas");
  await view.click(view.queryAll("button")[1]);
  await c.resolver("informes", "Contenido informes");
  expect(view.text()).toContain("Contenido informes");
  expect(view.text()).not.toContain("Contenido tareas");
  expect(view.text()).not.toContain("Cambiando de pestaña...");
  await view.unmount();
});

test("volver a una pestaña ya cargada es inmediato", async () => {
  const c = crearCargador();
  const view = await render(<Pestanas cargar={c.cargar} />);
  await c.resolver("tareas", "Contenido tareas");
  await view.click(view.queryAll("button")[1]);
  await c.resolver("informes", "Contenido informes");
  await view.click(view.queryAll("button")[0]);
  await act(async () => {
    await sleep(5);
  });
  expect(view.text()).toContain("Contenido tareas");
  expect(view.html()).not.toContain("Cargando panel...");
  expect(view.text()).not.toContain("Cambiando de pestaña...");
  await view.unmount();
});
`,
  },
  solution: {
    "/pestanas.tsx": `import { Suspense, use, useState, useTransition } from "react";

function Panel({ nombre, cargar }: { nombre: string; cargar: (nombre: string) => Promise<string> }) {
  return <section>{use(cargar(nombre))}</section>;
}

export function Pestanas({ cargar }: { cargar: (nombre: string) => Promise<string> }) {
  const [tab, setTab] = useState("tareas");
  const [pendiente, startTransition] = useTransition();

  function ir(nombre: string) {
    startTransition(() => setTab(nombre));
  }

  return (
    <div>
      <nav>
        <button onClick={() => ir("tareas")}>Tareas</button>
        <button onClick={() => ir("informes")}>Informes</button>
      </nav>
      <p>{pendiente ? "Cambiando de pestaña..." : ""}</p>
      <Suspense fallback={<p>Cargando panel...</p>}>
        <Panel nombre={tab} cargar={cargar} />
      </Suspense>
    </div>
  );
}
`,
  },
  hints: [
    "`const [pendiente, startTransition] = useTransition()` te da el indicador y la función que marca la actualización como transición.",
    "Envuelve solo el `setTab` en `startTransition(() => setTab(nombre))`; el resto del manejador sigue siendo urgente.",
    "El texto de «pendiente» puede ir en un `<p>` fuera del `Suspense`, para que se vea mientras el panel anterior sigue visible.",
  ],
};

/** C: useDeferredValue con Suspense: lista vieja a la vista sin fallback y con indicador de obsoleto. */
const buscador: ExerciseDef = {
  id: "trans-buscador-diferido",
  title: "Un buscador que no tapa los resultados",
  language: "tsx",
  concepts: ["react.transiciones"],
  instructions:
    "El buscador de tareas pide los resultados con `use` (una promesa por búsqueda). Ahora cada tecla hace que la lista se sustituya por «Cargando resultados...». En /buscador.tsx haz que: (1) el `<input>` se actualice al instante; (2) mientras llegan los resultados de la búsqueda nueva se siga viendo la lista anterior, sin el fallback; (3) mientras la lista no coincide con lo escrito se vea un `<small>` con «Actualizando...» (y no cuando coincide); (4) la primera carga (nada a la vista todavía) mantenga el fallback. Usa `useDeferredValue`.",
  starter: {
    "/buscador.tsx": `import { Suspense, use, useState } from "react";

function Resultados({ q, buscar }: { q: string; buscar: (q: string) => Promise<string[]> }) {
  const tareas = use(buscar(q));
  return (
    <ul>
      {tareas.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export function Buscador({ buscar }: { buscar: (q: string) => Promise<string[]> }) {
  const [q, setQ] = useState("");

  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tareas" />
      <Suspense fallback={<p>Cargando resultados...</p>}>
        <Resultados q={q} buscar={buscar} />
      </Suspense>
    </div>
  );
}
`,
  },
  tests: {
    "/buscador.test.tsx": `import { render, act } from "learnreact/dom";
import { Buscador } from "./buscador";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function crearBuscador() {
  const m = new Map<string, any>();
  const dif = (q: string) => {
    if (!m.has(q)) {
      let ok: any;
      const promesa = new Promise<string[]>((r) => {
        ok = r;
      });
      m.set(q, { promesa, ok });
    }
    return m.get(q);
  };
  return {
    buscar: (q: string) => dif(q).promesa,
    resolver: (q: string, valor: string[]) =>
      act(async () => {
        dif(q).ok(valor);
        await sleep(5);
      }),
  };
}

test("la primera carga muestra el fallback y luego la lista", async () => {
  const b = crearBuscador();
  const view = await render(<Buscador buscar={b.buscar} />);
  expect(view.html()).toContain("Cargando resultados...");
  await b.resolver("", ["Revisar PR", "Escribir tests"]);
  expect(view.queryAll("li").length).toBe(2);
  expect(view.html()).not.toContain("Actualizando...");
  await view.unmount();
});

test("al escribir, el input cambia al instante y la lista vieja sigue sin fallback", async () => {
  const b = crearBuscador();
  const view = await render(<Buscador buscar={b.buscar} />);
  await b.resolver("", ["Revisar PR", "Escribir tests"]);
  await view.type("input", "pr");
  expect(view.value("input")).toBe("pr");
  expect(view.html()).not.toContain("Cargando resultados...");
  expect(view.queryAll("li").length).toBe(2);
  expect(view.text()).toContain("Actualizando...");
  await view.unmount();
});

test("al llegar los resultados nuevos se actualiza la lista y desaparece el indicador", async () => {
  const b = crearBuscador();
  const view = await render(<Buscador buscar={b.buscar} />);
  await b.resolver("", ["Revisar PR", "Escribir tests"]);
  await view.type("input", "pr");
  await b.resolver("pr", ["Revisar PR"]);
  expect(view.queryAll("li").length).toBe(1);
  expect(view.text()).not.toContain("Actualizando...");
  expect(view.value("input")).toBe("pr");
  await view.unmount();
});
`,
  },
  solution: {
    "/buscador.tsx": `import { Suspense, use, useDeferredValue, useState } from "react";

function Resultados({ q, buscar }: { q: string; buscar: (q: string) => Promise<string[]> }) {
  const tareas = use(buscar(q));
  return (
    <ul>
      {tareas.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export function Buscador({ buscar }: { buscar: (q: string) => Promise<string[]> }) {
  const [q, setQ] = useState("");
  const diferida = useDeferredValue(q);

  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tareas" />
      {q !== diferida && <small>Actualizando...</small>}
      <Suspense fallback={<p>Cargando resultados...</p>}>
        <Resultados q={diferida} buscar={buscar} />
      </Suspense>
    </div>
  );
}
`,
  },
  hints: [
    "`const diferida = useDeferredValue(q)` devuelve primero el valor viejo y luego, en segundo plano, el nuevo.",
    "Pasa `diferida` (no `q`) a lo que suspende; el `<input>` sigue usando `q`.",
    "Compara `q !== diferida` para saber si la lista está obsoleta.",
  ],
};

/** B + A: un modelo de «isPending hasta que acaben todas las Actions» con tipos. */
const modelo: ExerciseDef = {
  id: "actions-transicion-modelo",
  title: "Un modelo de Actions: pendiente hasta que acaben todas",
  language: "ts",
  concepts: ["react.actions"],
  instructions:
    "Simplificación: un modelo mínimo (sin React) de lo que documenta `useTransition`: `start` ejecuta la función de inmediato; si es async, la transición está pendiente desde que se lanza hasta que acaban TODAS las Actions en curso; el error de una Action va al manejador de errores (en React iría a un error boundary). En /transicion.ts: (1) `Accion` es `() => void | Promise<void>`: acepta funciones síncronas y async, pero `() => 42` debe dar error de tipos (2322) y una función con parámetros también (2345); (2) `crearTransicion(alError)` devuelve `{ start, pendiente, suscribir }`; (3) `start(accion)` llama a `accion` inmediatamente; si lanza de forma síncrona llama a `alError(error)`; si devuelve una promesa, cuenta como Action activa hasta que se asienta (si se rechaza, llama a `alError` con el motivo); una Action síncrona no deja nada pendiente; (4) `pendiente()` es `true` mientras haya alguna Action async activa; (5) `suscribir(oyente)` registra un oyente que recibe `true`/`false` solo cuando el valor de `pendiente()` CAMBIA, y devuelve la función que lo da de baja. No uses `any`.",
  starter: {
    "/transicion.ts": `export type Accion = () => void;

export type Transicion = {
  start(accion: Accion): void;
  pendiente(): boolean;
  suscribir(oyente: (pendiente: boolean) => void): () => void;
};

export function crearTransicion(alError: (error: unknown) => void): Transicion {
  return {
    start(accion) {
      accion();
    },
    pendiente() {
      return false;
    },
    suscribir(oyente) {
      return () => {};
    },
  };
}
`,
  },
  tests: {
    "/transicion.test.ts": `import { crearTransicion } from "./transicion";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts":
    'import { crearTransicion } from "./transicion";\\n' +
    "const t = crearTransicion(() => {});\\n" +
    cuerpo,
});

const esperar = () => new Promise((r) => setTimeout(r, 0));
function diferida() {
  let ok!: () => void;
  let ko!: (e: unknown) => void;
  const promesa = new Promise<void>((resolve, reject) => {
    ok = resolve;
    ko = reject;
  });
  return { promesa, ok, ko };
}

test("compila sin errores de tipos y sin any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/transicion.ts"]).not.toMatch(/\\bany\\b/);
});

test("start acepta funciones síncronas y async", async () => {
  await expectNoTypeErrors(uso("t.start(() => {});\\nt.start(async () => {});\\n"));
});

test("una Action que devuelve un valor es un error (2322)", async () => {
  await expectTypeError(uso("t.start(() => 42);\\n"), 2322);
  await expectTypeError(uso("t.start(async () => 42);\\n"), 2322);
});

test("una Action con parámetros es un error (2345)", async () => {
  await expectTypeError(uso("t.start((x: string) => {});\\n"), 2345);
});

test("start llama a la función de inmediato", () => {
  const t = crearTransicion(() => {});
  const orden: number[] = [];
  orden.push(1);
  t.start(() => {
    orden.push(2);
  });
  orden.push(3);
  expect(orden).toEqual([1, 2, 3]);
});

test("una Action síncrona no deja nada pendiente ni avisa", () => {
  const t = crearTransicion(() => {});
  const avisos: boolean[] = [];
  t.suscribir((p) => avisos.push(p));
  t.start(() => {});
  expect(t.pendiente()).toBe(false);
  expect(avisos).toEqual([]);
});

test("una Action async deja pendiente hasta que se asienta", async () => {
  const t = crearTransicion(() => {});
  const d = diferida();
  t.start(() => d.promesa);
  expect(t.pendiente()).toBe(true);
  d.ok();
  await esperar();
  expect(t.pendiente()).toBe(false);
});

test("con dos Actions solapadas sigue pendiente hasta que acaba la última y avisa solo en los cambios", async () => {
  const t = crearTransicion(() => {});
  const avisos: boolean[] = [];
  t.suscribir((p) => avisos.push(p));
  const a = diferida();
  const b = diferida();
  t.start(() => a.promesa);
  t.start(() => b.promesa);
  expect(avisos).toEqual([true]);
  a.ok();
  await esperar();
  expect(t.pendiente()).toBe(true);
  expect(avisos).toEqual([true]);
  b.ok();
  await esperar();
  expect(t.pendiente()).toBe(false);
  expect(avisos).toEqual([true, false]);
});

test("el error de una Action va a alError y deja de estar pendiente", async () => {
  const errores: unknown[] = [];
  const t = crearTransicion((e) => errores.push(e));
  const d = diferida();
  t.start(() => d.promesa);
  const motivo = new Error("sin conexión");
  d.ko(motivo);
  await esperar();
  expect(errores).toEqual([motivo]);
  expect(t.pendiente()).toBe(false);
});

test("un error síncrono también va a alError", () => {
  const errores: unknown[] = [];
  const t = crearTransicion((e) => errores.push(e));
  t.start(() => {
    throw new Error("sync");
  });
  expect(errores.length).toBe(1);
  expect(t.pendiente()).toBe(false);
});

test("dar de baja un oyente evita más avisos", async () => {
  const t = crearTransicion(() => {});
  const avisos: boolean[] = [];
  const baja = t.suscribir((p) => avisos.push(p));
  const d = diferida();
  t.start(() => d.promesa);
  baja();
  d.ok();
  await esperar();
  expect(avisos).toEqual([true]);
});
`,
  },
  solution: {
    "/transicion.ts": `export type Accion = () => void | Promise<void>;

export type Transicion = {
  start(accion: Accion): void;
  pendiente(): boolean;
  suscribir(oyente: (pendiente: boolean) => void): () => void;
};

export function crearTransicion(alError: (error: unknown) => void): Transicion {
  let activas = 0;
  const oyentes = new Set<(pendiente: boolean) => void>();

  const avisar = () => {
    for (const oyente of [...oyentes]) oyente(activas > 0);
  };

  const terminar = () => {
    activas--;
    if (activas === 0) avisar();
  };

  return {
    start(accion) {
      let resultado: void | Promise<void>;
      try {
        resultado = accion();
      } catch (error) {
        alError(error);
        return;
      }
      if (resultado instanceof Promise) {
        activas++;
        if (activas === 1) avisar();
        resultado.then(terminar, (error: unknown) => {
          alError(error);
          terminar();
        });
      }
    },
    pendiente() {
      return activas > 0;
    },
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
  };
}
`,
  },
  hints: [
    "Para el tipo, una unión de retornos: `void | Promise<void>`. Un número no es asignable a esa unión.",
    "Lleva la cuenta de Actions activas con un contador; `pendiente()` es `activas > 0`.",
    "Avisa a los oyentes solo al pasar de 0 a 1 y de 1 a 0 Actions activas.",
    "Si `accion()` devuelve una promesa, engánchale `then(alTerminar, alFallar)`; el que falla debe llamar a `alError` y también terminar.",
  ],
};

/** C: el bug de «guardar y ver la lista nueva»: la actualización tras el await debe seguir siendo transición. */
const guardar: ExerciseDef = {
  id: "actions-guardar-nota",
  title: "Guardar sin que parpadee la lista",
  language: "tsx",
  concepts: ["react.actions"],
  instructions:
    "En DevBoard, al pulsar «Guardar» se llama a `guardar()` (async) y, cuando termina, se sube la `version` para que `Lista` vuelva a leer las notas con `use`. Hoy ese cambio provoca el fallback «Cargando lista...» y el botón no da feedback. En /editor.tsx rehaz `Editor` con una Action: (1) al pulsar el botón se ejecuta `guardar()` dentro de una Action de `useTransition` y, mientras dura TODO el proceso (guardar y recargar la lista), el botón está deshabilitado y dice «Guardando...» (si no, «Guardar»); (2) cuando `guardar()` termina, la subida de `version` no debe hacer aparecer «Cargando lista...»: se sigue viendo la lista anterior hasta que la nueva esté lista; (3) si `guardar()` se rechaza no captures el error: el `ErrorBoundary` de /limites.tsx (que usan los tests) mostrará «No se pudo guardar». No cambies `Lista`.",
  starter: {
    "/limites.tsx": `import { Component } from "react";

export class ErrorBoundary extends Component<{ fallback: any; children: any }, { error: boolean }> {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
`,
    "/editor.tsx": `import { Suspense, use, useState } from "react";

function Lista({ version, cargarNotas }: { version: number; cargarNotas: (version: number) => Promise<string> }) {
  return <p>{use(cargarNotas(version))}</p>;
}

export function Editor({
  guardar,
  cargarNotas,
}: {
  guardar: () => Promise<void>;
  cargarNotas: (version: number) => Promise<string>;
}) {
  const [version, setVersion] = useState(0);

  function manejarGuardar() {
    guardar().then(() => setVersion((v) => v + 1));
  }

  return (
    <div>
      <button onClick={manejarGuardar}>Guardar</button>
      <Suspense fallback={<p>Cargando lista...</p>}>
        <Lista version={version} cargarNotas={cargarNotas} />
      </Suspense>
    </div>
  );
}
`,
  },
  tests: {
    "/editor.test.tsx": `import { render, act } from "learnreact/dom";
import { Editor } from "./editor";
import { ErrorBoundary } from "./limites";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function crearEntorno() {
  const notas = new Map<number, any>();
  const dif = (version: number) => {
    if (!notas.has(version)) {
      let ok: any;
      const promesa = new Promise<string>((r) => {
        ok = r;
      });
      notas.set(version, { promesa, ok });
    }
    return notas.get(version);
  };
  let guardado: any = null;
  return {
    cargarNotas: (version: number) => dif(version).promesa,
    guardar: () =>
      new Promise<void>((ok, ko) => {
        guardado = { ok, ko };
      }),
    resolverNotas: (version: number, texto: string) =>
      act(async () => {
        dif(version).ok(texto);
        await sleep(5);
      }),
    terminarGuardado: () =>
      act(async () => {
        guardado.ok();
        await sleep(5);
      }),
    fallarGuardado: () =>
      act(async () => {
        guardado.ko(new Error("sin conexión"));
        await sleep(10);
      }),
  };
}

const boton = (view: any) => view.query("button");

test("al principio muestra las notas y el botón Guardar", async () => {
  const e = crearEntorno();
  const view = await render(<Editor guardar={e.guardar} cargarNotas={e.cargarNotas} />);
  await e.resolverNotas(0, "Notas v0");
  expect(view.text()).toContain("Notas v0");
  expect(boton(view).textContent).toBe("Guardar");
  expect(boton(view).disabled).toBe(false);
  await view.unmount();
});

test("mientras se guarda, el botón dice Guardando... y está deshabilitado", async () => {
  const e = crearEntorno();
  const view = await render(<Editor guardar={e.guardar} cargarNotas={e.cargarNotas} />);
  await e.resolverNotas(0, "Notas v0");
  await view.click("button");
  expect(boton(view).textContent).toBe("Guardando...");
  expect(boton(view).disabled).toBe(true);
  // Termina la Action para no dejar una transición asíncrona colgada que afecte a los demás tests.
  await e.terminarGuardado();
  await e.resolverNotas(1, "Notas v1");
  await view.unmount();
});

test("al terminar de guardar no aparece el fallback y sigue Guardando... hasta que llega la lista nueva", async () => {
  const e = crearEntorno();
  const view = await render(<Editor guardar={e.guardar} cargarNotas={e.cargarNotas} />);
  await e.resolverNotas(0, "Notas v0");
  await view.click("button");
  await e.terminarGuardado();
  expect(view.html()).not.toContain("Cargando lista...");
  expect(view.text()).toContain("Notas v0");
  expect(boton(view).textContent).toBe("Guardando...");
  await e.resolverNotas(1, "Notas v1");
  expect(view.text()).toContain("Notas v1");
  expect(view.text()).not.toContain("Notas v0");
  expect(boton(view).textContent).toBe("Guardar");
  expect(boton(view).disabled).toBe(false);
  await view.unmount();
});

test("si guardar falla, el error boundary muestra el mensaje", async () => {
  const oe = console.error;
  console.error = () => {};
  try {
    const e = crearEntorno();
    const view = await render(
      <ErrorBoundary fallback={<p>No se pudo guardar</p>}>
        <Editor guardar={e.guardar} cargarNotas={e.cargarNotas} />
      </ErrorBoundary>,
    );
    await e.resolverNotas(0, "Notas v0");
    await view.click("button");
    await e.fallarGuardado();
    expect(view.text()).toBe("No se pudo guardar");
    await view.unmount();
  } finally {
    console.error = oe;
  }
});
`,
  },
  solution: {
    "/limites.tsx": `import { Component } from "react";

export class ErrorBoundary extends Component<{ fallback: any; children: any }, { error: boolean }> {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
`,
    "/editor.tsx": `import { Suspense, startTransition, use, useState, useTransition } from "react";

function Lista({ version, cargarNotas }: { version: number; cargarNotas: (version: number) => Promise<string> }) {
  return <p>{use(cargarNotas(version))}</p>;
}

export function Editor({
  guardar,
  cargarNotas,
}: {
  guardar: () => Promise<void>;
  cargarNotas: (version: number) => Promise<string>;
}) {
  const [version, setVersion] = useState(0);
  const [pendiente, iniciar] = useTransition();

  function manejarGuardar() {
    iniciar(async () => {
      await guardar();
      // Tras un await la actualización ya no cuenta como transición: hay que volver a marcarla.
      startTransition(() => setVersion((v) => v + 1));
    });
  }

  return (
    <div>
      <button onClick={manejarGuardar} disabled={pendiente}>
        {pendiente ? "Guardando..." : "Guardar"}
      </button>
      <Suspense fallback={<p>Cargando lista...</p>}>
        <Lista version={version} cargarNotas={cargarNotas} />
      </Suspense>
    </div>
  );
}
`,
  },
  hints: [
    "`const [pendiente, iniciar] = useTransition()` y `iniciar(async () => { await guardar(); ... })` convierten el guardado en una Action.",
    "Las actualizaciones de estado posteriores a un `await` no se marcan como transición: vuelve a envolver el `setVersion` en `startTransition(...)`.",
    "No hace falta `try/catch`: si la Action se rechaza, el error llega al error boundary.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [pestanas, buscador, modelo, guardar];
