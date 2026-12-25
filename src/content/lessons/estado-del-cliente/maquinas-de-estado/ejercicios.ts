import type { ExerciseDef } from "@/content/types";

const miniMaquina: ExerciseDef = {
  id: "maq-mini-maquina",
  title: "Una mini máquina de estados",
  concepts: ["state.maquinas"],
  instructions:
    "Es una simplificación propia de XState (que no está en el sandbox): implementa `crearMaquina(config)` en `/maquina.js`, que devuelve `{ estadoInicial, transicionar, puede }`. Un estado es `{ value, context }`. La config es `{ initial, context, guards, actions, states }` y cada estado declara `on: { EVENTO: destino }`, donde `destino` es un string (el estado al que se va) o `{ target, guard?, actions? }`. `guard` es el nombre de una función de `guards` `(context, evento) => boolean`; `actions` es una lista de nombres de `actions`, funciones `(context, evento) => parteDelContexto` cuyo resultado se mezcla con el contexto, en orden. Reglas: (1) `estadoInicial()` devuelve `{ value: initial, context }`. (2) `transicionar(estado, evento)` (el evento es `{ type, ... }`) devuelve un estado NUEVO si el estado actual maneja ese evento y su guard (si lo hay) da `true`; si el evento no se maneja, o el guard da `false`, devuelve **el mismo objeto** `estado`, sin lanzar nada. Nunca modifica `estado` ni su contexto. (3) `puede(estado, evento)` es `true` si `transicionar` tomaría la transición (hay manejador y el guard pasa). (4) Al crear la máquina, lanza `Error(\"Estado inicial desconocido: <x>\")` si `initial` no está en `states`, y `Error(\"Destino desconocido: <x>\")` si algún `target` no existe.",
  starter: {
    "/maquina.js": `export function crearMaquina(config) {
  return {
    estadoInicial() {
      return { value: config.initial, context: config.context };
    },
    transicionar(estado, evento) {
      // TODO: buscar el manejador del evento en el estado actual
      return estado;
    },
    puede(estado, evento) {
      return false;
    },
  };
}
`,
  },
  tests: {
    "/maquina.test.js": `import { crearMaquina } from "./maquina";

const config = {
  initial: "inactivo",
  context: { intentos: 0, error: null },
  guards: { quedanIntentos: (ctx) => ctx.intentos < 3 },
  actions: {
    sumar: (ctx) => ({ intentos: ctx.intentos + 1 }),
    guardarError: (ctx, ev) => ({ error: ev.error }),
    limpiarError: () => ({ error: null }),
  },
  states: {
    inactivo: { on: { PAGAR: { target: "enviando", actions: ["sumar", "limpiarError"] } } },
    enviando: { on: { OK: "pagado", FALLO: { target: "fallido", actions: ["guardarError"] } } },
    fallido: { on: { REINTENTAR: { target: "enviando", guard: "quedanIntentos", actions: ["sumar"] } } },
    pagado: {},
  },
};

function profundo(o) {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === "object") profundo(v);
  return o;
}
const congelado = (s) => profundo({ value: s.value, context: { ...s.context } });

describe("crearMaquina", () => {
  test("el estado inicial es { value, context }", () => {
    const m = crearMaquina(config);
    expect(m.estadoInicial()).toEqual({ value: "inactivo", context: { intentos: 0, error: null } });
  });

  test("un evento manejado cambia de estado y aplica las acciones en orden", () => {
    const m = crearMaquina(config);
    const s1 = m.transicionar(m.estadoInicial(), { type: "PAGAR" });
    expect(s1).toEqual({ value: "enviando", context: { intentos: 1, error: null } });
  });

  test("el destino puede ser un string", () => {
    const m = crearMaquina(config);
    const s = m.transicionar({ value: "enviando", context: { intentos: 1, error: null } }, { type: "OK" });
    expect(s.value).toBe("pagado");
    expect(s.context).toEqual({ intentos: 1, error: null });
  });

  test("las acciones reciben el evento", () => {
    const m = crearMaquina(config);
    const s = m.transicionar({ value: "enviando", context: { intentos: 1, error: null } }, { type: "FALLO", error: "tarjeta" });
    expect(s).toEqual({ value: "fallido", context: { intentos: 1, error: "tarjeta" } });
  });

  test("un evento que el estado no maneja se ignora: devuelve el mismo objeto", () => {
    const m = crearMaquina(config);
    const s = m.estadoInicial();
    expect(m.transicionar(s, { type: "OK" })).toBe(s);
    expect(m.transicionar(s, { type: "NO_EXISTE" })).toBe(s);
    const enviando = m.transicionar(s, { type: "PAGAR" });
    expect(m.transicionar(enviando, { type: "PAGAR" })).toBe(enviando);
  });

  test("un estado sin manejadores es terminal", () => {
    const m = crearMaquina(config);
    const fin = { value: "pagado", context: { intentos: 1, error: null } };
    expect(m.transicionar(fin, { type: "PAGAR" })).toBe(fin);
  });

  test("un guard que da false bloquea la transición", () => {
    const m = crearMaquina(config);
    const agotado = { value: "fallido", context: { intentos: 3, error: "x" } };
    expect(m.transicionar(agotado, { type: "REINTENTAR" })).toBe(agotado);
    const quedan = { value: "fallido", context: { intentos: 2, error: "x" } };
    expect(m.transicionar(quedan, { type: "REINTENTAR" })).toEqual({ value: "enviando", context: { intentos: 3, error: "x" } });
  });

  test("puede() dice si el evento sería aceptado", () => {
    const m = crearMaquina(config);
    const s = m.estadoInicial();
    expect(m.puede(s, { type: "PAGAR" })).toBe(true);
    expect(m.puede(s, { type: "OK" })).toBe(false);
    expect(m.puede({ value: "fallido", context: { intentos: 3, error: null } }, { type: "REINTENTAR" })).toBe(false);
    expect(m.puede({ value: "fallido", context: { intentos: 1, error: null } }, { type: "REINTENTAR" })).toBe(true);
  });

  test("no muta el estado ni el contexto de entrada", () => {
    const m = crearMaquina(config);
    const s = congelado(m.estadoInicial());
    const s2 = m.transicionar(s, { type: "PAGAR" });
    expect(s2).not.toBe(s);
    expect(s.context.intentos).toBe(0);
    expect(s2.context.intentos).toBe(1);
  });

  test("los estados iniciales son independientes entre llamadas", () => {
    const m = crearMaquina(config);
    expect(m.estadoInicial()).not.toBe(m.estadoInicial());
  });

  test("una config con estado inicial o destino inexistente lanza", () => {
    expect(() => crearMaquina({ ...config, initial: "volando" })).toThrow("Estado inicial desconocido: volando");
    expect(() =>
      crearMaquina({ initial: "a", context: {}, states: { a: { on: { IR: "b" } } } }),
    ).toThrow("Destino desconocido: b");
    expect(() =>
      crearMaquina({ initial: "a", context: {}, states: { a: { on: { IR: { target: "c" } } } } }),
    ).toThrow("Destino desconocido: c");
  });

  test("sin guards ni actions en la config también funciona", () => {
    const m = crearMaquina({ initial: "a", context: { n: 1 }, states: { a: { on: { IR: "b" } }, b: {} } });
    expect(m.transicionar(m.estadoInicial(), { type: "IR" })).toEqual({ value: "b", context: { n: 1 } });
  });
});
`,
  },
  solution: {
    "/maquina.js": `export function crearMaquina(config) {
  const { initial, context, states } = config;
  const guards = config.guards ?? {};
  const actions = config.actions ?? {};
  if (!(initial in states)) throw new Error("Estado inicial desconocido: " + initial);

  const normalizar = (destino) => (typeof destino === "string" ? { target: destino } : destino);
  for (const estado of Object.values(states)) {
    for (const destino of Object.values(estado.on ?? {})) {
      const { target } = normalizar(destino);
      if (!(target in states)) throw new Error("Destino desconocido: " + target);
    }
  }

  function buscar(estado, evento) {
    const on = states[estado.value]?.on;
    if (!on || !Object.hasOwn(on, evento.type)) return null;
    const transicion = normalizar(on[evento.type]);
    if (transicion.guard && !guards[transicion.guard](estado.context, evento)) return null;
    return transicion;
  }

  return {
    estadoInicial() {
      return { value: initial, context: { ...context } };
    },
    transicionar(estado, evento) {
      const transicion = buscar(estado, evento);
      if (!transicion) return estado;
      let nuevo = estado.context;
      for (const nombre of transicion.actions ?? []) {
        nuevo = { ...nuevo, ...actions[nombre](nuevo, evento) };
      }
      return { value: transicion.target, context: nuevo };
    },
    puede(estado, evento) {
      return buscar(estado, evento) !== null;
    },
  };
}
`,
  },
  hints: [
    "Busca el manejador en `states[estado.value].on[evento.type]`; si no existe, devuelve `estado` tal cual.",
    "Normaliza el destino: un string equivale a `{ target: string }`.",
    "Aplica las acciones con `nuevo = { ...nuevo, ...accion(nuevo, evento) }` para no mutar el contexto.",
    "Valida la config al crear la máquina, recorriendo `states` y los `target` de cada `on`.",
  ],
};

const unionPago: ExerciseDef = {
  id: "maq-estados-imposibles-ts",
  title: "Que el compilador rechace los estados imposibles",
  language: "ts",
  concepts: ["state.maquinas"],
  instructions:
    "El tipo `Pago` de `/pago.ts` usa banderas opcionales y deja pasar combinaciones absurdas. Reescríbelo como una unión discriminada por la propiedad `estado` con cuatro miembros: `{ estado: \"inactivo\" }`, `{ estado: \"enviando\" }`, `{ estado: \"error\"; mensaje: string }` y `{ estado: \"pagado\"; recibo: string }`. Después reescribe `etiqueta(p: Pago): string` con un `switch` exhaustivo (con una rama `default` que asigne `p` a una variable de tipo `never`): `inactivo` devuelve `Pagar`, `enviando` devuelve `Enviando…`, `error` devuelve `Error: <mensaje>` y `pagado` devuelve `Pagado (<recibo>)`. No uses `any`.",
  starter: {
    "/pago.ts": `// Modelo con banderas: ¿qué impide { cargando: true, recibo: "R-1", error: "x" }?
export type Pago = {
  cargando: boolean;
  error?: string;
  recibo?: string;
};

export function etiqueta(p: Pago): string {
  if (p.cargando) return "Enviando…";
  if (p.error) return "Error: " + p.error;
  if (p.recibo) return "Pagado (" + p.recibo + ")";
  return "Pagar";
}
`,
  },
  tests: {
    "/pago.test.ts": `import { etiqueta } from "./pago";

const encabezado = 'import type { Pago } from "./pago";\\n';
const con = (codigo: string) => ({ ...studentFiles(), "/uso.ts": encabezado + codigo });

test("etiqueta devuelve el texto de cada estado", () => {
  expect(etiqueta({ estado: "inactivo" } as never)).toBe("Pagar");
  expect(etiqueta({ estado: "enviando" } as never)).toBe("Enviando…");
  expect(etiqueta({ estado: "error", mensaje: "tarjeta" } as never)).toBe("Error: tarjeta");
  expect(etiqueta({ estado: "pagado", recibo: "R-1" } as never)).toBe("Pagado (R-1)");
});

test("los cuatro estados válidos compilan", async () => {
  await expectNoTypeErrors(
    con(\`const a: Pago = { estado: "inactivo" };
const b: Pago = { estado: "enviando" };
const c: Pago = { estado: "error", mensaje: "tarjeta" };
const d: Pago = { estado: "pagado", recibo: "R-1" };
export { a, b, c, d };\`),
  );
});

test("un error sin mensaje no compila (TS2322)", async () => {
  await expectTypeError(con('export const p: Pago = { estado: "error" };'), 2322);
});

test("un pagado sin recibo no compila (TS2322)", async () => {
  await expectTypeError(con('export const p: Pago = { estado: "pagado" };'), 2322);
});

test("un estado con datos de otro estado no compila (TS2353)", async () => {
  await expectTypeError(con('export const p: Pago = { estado: "inactivo", mensaje: "x" };'), 2353);
  await expectTypeError(con('export const p: Pago = { estado: "enviando", recibo: "R-1" };'), 2353);
});

test("un estado inventado no compila (TS2322)", async () => {
  await expectTypeError(con('export const p: Pago = { estado: "cargando" };'), 2322);
});

test("sin comprobar el estado no se puede leer el recibo (TS2339)", async () => {
  await expectTypeError(con("export const r = (p: Pago) => p.recibo;"), 2339);
});

test("tras comprobar el estado sí se puede leer el dato", async () => {
  await expectNoTypeErrors(con('export const r = (p: Pago) => (p.estado === "pagado" ? p.recibo : "");'));
});

test("etiqueta usa una comprobación exhaustiva con never y no usa any", () => {
  const fuente = studentFiles()["/pago.ts"];
  expect(fuente).toMatch(/:\\s*never\\b/);
  expect(fuente).not.toMatch(/\\bany\\b/);
});

test("el archivo del alumno compila", async () => {
  await expectNoTypeErrors(studentFiles());
});
`,
  },
  solution: {
    "/pago.ts": `export type Pago =
  | { estado: "inactivo" }
  | { estado: "enviando" }
  | { estado: "error"; mensaje: string }
  | { estado: "pagado"; recibo: string };

export function etiqueta(p: Pago): string {
  switch (p.estado) {
    case "inactivo":
      return "Pagar";
    case "enviando":
      return "Enviando…";
    case "error":
      return "Error: " + p.mensaje;
    case "pagado":
      return "Pagado (" + p.recibo + ")";
    default: {
      const _imposible: never = p;
      return _imposible;
    }
  }
}
`,
  },
  hints: [
    "Cada miembro de la unión lleva solo los datos que existen en ese estado, más la propiedad `estado` con un tipo literal.",
    "Dentro de `case \"error\":` TypeScript ya sabe que `p` es el miembro con `mensaje`.",
    "En el `default`, `const _imposible: never = p;` falla si añades un estado y se te olvida tratarlo.",
  ],
};

const botonPagar: ExerciseDef = {
  id: "maq-boton-pagar-react",
  title: "El botón que cobraba dos veces",
  language: "tsx",
  concepts: ["state.maquinas"],
  instructions:
    "Es el ticket de la lección. Reescribe `BotonPagar({ cobrar })` en `/boton-pagar.tsx` con un `useReducer` cuyo estado sea una unión discriminada: `inactivo`, `enviando`, `error` (con `mensaje`) y `pagado` (con `recibo`). `cobrar()` devuelve una promesa que se resuelve con el recibo (string) o se rechaza con un `Error`. El componente es un `<form onSubmit>` con las vistas: `inactivo` → botón `Pagar`; `enviando` → botón `Enviando…` con `disabled`; `error` → un `<p role=\"alert\">` con `Error: <mensaje>` y un botón `Reintentar`; `pagado` → `<p>Pagado: <recibo></p>` y ningún botón. Un envío solo se acepta desde `inactivo` o `error`: en `enviando` y en `pagado` el evento se ignora y **`cobrar` no se llama** (ojo: un `disabled` no basta, porque un envío puede llegar por otras vías, por ejemplo `requestSubmit()`). Cada intento llama a `cobrar` exactamente una vez.",
  starter: {
    "/boton-pagar.tsx": `import { useState } from "react";

export function BotonPagar({ cobrar }: { cobrar: () => Promise<string> }) {
  const [cargando, setCargando] = useState(false);
  const [pagado, setPagado] = useState(false);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    cobrar().then(() => {
      setPagado(true);
      setCargando(false);
    });
  }

  return (
    <form onSubmit={enviar}>
      <button disabled={cargando}>{pagado ? "Pagado" : cargando ? "Enviando…" : "Pagar"}</button>
    </form>
  );
}
`,
  },
  tests: {
    "/boton-pagar.test.tsx": `import { render, act } from "learnreact/dom";
import { BotonPagar } from "./boton-pagar";

function diferido() {
  let resolve!: (v: string) => void;
  let reject!: (e: Error) => void;
  const promesa = new Promise<string>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  promesa.catch(() => {});
  return { promesa, resolve, reject };
}

describe("BotonPagar", () => {
  test("estado inicial: un botón Pagar", async () => {
    const view = await render(<BotonPagar cobrar={() => new Promise(() => {})} />);
    expect(view.text()).toBe("Pagar");
    expect(view.query("button").hasAttribute("disabled")).toBe(false);
  });

  test("enviar llama a cobrar una vez y deshabilita el botón", async () => {
    let llamadas = 0;
    const d = diferido();
    const view = await render(<BotonPagar cobrar={() => (llamadas++, d.promesa)} />);
    await view.click("button");
    expect(llamadas).toBe(1);
    expect(view.text()).toBe("Enviando…");
    expect(view.query("button").hasAttribute("disabled")).toBe(true);
  });

  test("un segundo envío mientras se cobra se ignora (Enter, requestSubmit…)", async () => {
    let llamadas = 0;
    const d = diferido();
    const view = await render(<BotonPagar cobrar={() => (llamadas++, d.promesa)} />);
    await view.submit("form");
    await view.submit("form");
    await view.submit("form");
    expect(llamadas).toBe(1);
    expect(view.text()).toBe("Enviando…");
  });

  test("si cobrar se resuelve: muestra el recibo, sin botones, y no admite más envíos", async () => {
    let llamadas = 0;
    const d = diferido();
    const view = await render(<BotonPagar cobrar={() => (llamadas++, d.promesa)} />);
    await view.click("button");
    await act(async () => {
      d.resolve("R-77");
      await d.promesa;
    });
    expect(view.text()).toBe("Pagado: R-77");
    expect(view.queryAll("button")).toHaveLength(0);
    await view.submit("form");
    expect(llamadas).toBe(1);
  });

  test("si cobrar falla: muestra el error y ofrece Reintentar", async () => {
    const d = diferido();
    const view = await render(<BotonPagar cobrar={() => d.promesa} />);
    await view.click("button");
    await act(async () => {
      d.reject(new Error("tarjeta rechazada"));
      await d.promesa.catch(() => {});
    });
    expect(view.query('[role="alert"]').textContent).toBe("Error: tarjeta rechazada");
    expect(view.queryAll("button")).toHaveLength(1);
    expect(view.query("button").textContent).toBe("Reintentar");
  });

  test("Reintentar vuelve a cobrar (una vez) y puede acabar bien", async () => {
    let llamadas = 0;
    const intentos = [diferido(), diferido()];
    const view = await render(<BotonPagar cobrar={() => intentos[llamadas++].promesa} />);
    await view.click("button");
    await act(async () => {
      intentos[0].reject(new Error("sin fondos"));
      await intentos[0].promesa.catch(() => {});
    });
    await view.click("button");
    expect(llamadas).toBe(2);
    expect(view.text()).toBe("Enviando…");
    expect(view.queryAll('[role="alert"]')).toHaveLength(0);
    await view.submit("form");
    expect(llamadas).toBe(2);
    await act(async () => {
      intentos[1].resolve("R-2");
      await intentos[1].promesa;
    });
    expect(view.text()).toBe("Pagado: R-2");
  });
});
`,
  },
  solution: {
    "/boton-pagar.tsx": `import { useReducer } from "react";

type Estado =
  | { estado: "inactivo" }
  | { estado: "enviando" }
  | { estado: "error"; mensaje: string }
  | { estado: "pagado"; recibo: string };

type Evento =
  | { tipo: "PAGAR" }
  | { tipo: "OK"; recibo: string }
  | { tipo: "FALLO"; mensaje: string };

function reducer(s: Estado, e: Evento): Estado {
  switch (s.estado) {
    case "inactivo":
    case "error":
      return e.tipo === "PAGAR" ? { estado: "enviando" } : s;
    case "enviando":
      if (e.tipo === "OK") return { estado: "pagado", recibo: e.recibo };
      if (e.tipo === "FALLO") return { estado: "error", mensaje: e.mensaje };
      return s;
    case "pagado":
      return s;
  }
}

export function BotonPagar({ cobrar }: { cobrar: () => Promise<string> }) {
  const [s, dispatch] = useReducer(reducer, { estado: "inactivo" } as Estado);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (s.estado !== "inactivo" && s.estado !== "error") return;
    dispatch({ tipo: "PAGAR" });
    cobrar().then(
      (recibo) => dispatch({ tipo: "OK", recibo }),
      (err: Error) => dispatch({ tipo: "FALLO", mensaje: err.message }),
    );
  }

  return (
    <form onSubmit={enviar}>
      {s.estado === "inactivo" && <button>Pagar</button>}
      {s.estado === "enviando" && <button disabled>Enviando…</button>}
      {s.estado === "error" && (
        <>
          <p role="alert">Error: {s.mensaje}</p>
          <button>Reintentar</button>
        </>
      )}
      {s.estado === "pagado" && <p>Pagado: {s.recibo}</p>}
    </form>
  );
}
`,
  },
  hints: [
    "El reducer decide según el estado ACTUAL: `inactivo` y `error` aceptan PAGAR; `enviando` solo acepta OK y FALLO; `pagado` no acepta nada.",
    "El efecto (`cobrar()`) no está en el reducer: lo lanza el manejador, y solo si el estado actual acepta el envío.",
    "`cobrar().then(ok, fallo)` despacha OK o FALLO; no hace falta `async/await` ni `try/catch`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniMaquina, unionPago, botonPagar];
