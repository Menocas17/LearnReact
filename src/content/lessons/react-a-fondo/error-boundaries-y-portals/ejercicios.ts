import type { ExerciseDef } from "@/content/types";

/** 1) Un error boundary reutilizable: es una clase, no hay equivalente con hooks. */
const boundary: ExerciseDef = {
  id: "eb-ejercicio-boundary",
  title: "Un ErrorBoundary con fallback y reintento",
  language: "tsx",
  concepts: ["react.error-boundaries"],
  instructions:
    "El ticket #812 pide proteger el panel de perfil. Escribe la clase `ErrorBoundary` en /boundary.tsx. Props: `children`, `fallback({ error, reset })` (una función que devuelve lo que se muestra cuando hay un error; `reset` vuelve a intentar renderizar los hijos) y `onError?(error, info)` (se llama una vez por error, con `info.componentStack` como cadena). Si no hay error, renderiza `children`. Los errores de renderizado de los hijos NO deben salir del boundary. Un boundary solo se puede escribir como clase: usa `static getDerivedStateFromError` para el estado (función pura) y `componentDidCatch` para llamar a `onError`.",
  starter: {
    "/boundary.tsx": `import { Component, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  fallback: (args: { error: unknown; reset: () => void }) => ReactNode;
  onError?: (error: unknown, info: { componentStack: string }) => void;
};

// TODO: un boundary captura errores de renderizado de sus hijos.
export class ErrorBoundary extends Component<Props> {
  render() {
    return this.props.children;
  }
}
`,
  },
  tests: {
    "/boundary.test.tsx": `import { render } from "learnreact/dom";
import { ErrorBoundary } from "./boundary";

let hayError = true;
function Fragil() {
  if (hayError) throw new Error("fallo de render");
  return <p>perfil</p>;
}

const consolaOriginal = console.error;
beforeEach(() => {
  hayError = true;
  console.error = () => {}; // React registra los errores capturados
});
afterEach(() => {
  console.error = consolaOriginal;
});

const fallback = ({ error, reset }: { error: unknown; reset: () => void }) => (
  <div role="alert">
    <span>{error instanceof Error ? error.message : "desconocido"}</span>
    <button onClick={reset}>Reintentar</button>
  </div>
);

test("sin error renderiza los hijos", async () => {
  hayError = false;
  const view = await render(<ErrorBoundary fallback={fallback}><Fragil /></ErrorBoundary>);
  expect(view.html()).toBe("<p>perfil</p>");
});

test("un error de render de un hijo muestra el fallback con el error", async () => {
  const view = await render(<ErrorBoundary fallback={fallback}><Fragil /></ErrorBoundary>);
  expect(view.query("[role=alert] span")?.textContent).toBe("fallo de render");
  expect(view.query("p")).toBeNull();
});

test("el resto de la pantalla sigue montado", async () => {
  const view = await render(
    <div>
      <h1>Ajustes</h1>
      <ErrorBoundary fallback={fallback}><Fragil /></ErrorBoundary>
    </div>,
  );
  expect(view.text()).toContain("Ajustes");
  expect(view.query("[role=alert]")).not.toBeNull();
});

test("onError se llama una vez con el error y la pila de componentes", async () => {
  const llamadas: { error: unknown; stack: unknown }[] = [];
  await render(
    <ErrorBoundary fallback={fallback} onError={(error, info) => llamadas.push({ error, stack: info.componentStack })}>
      <Fragil />
    </ErrorBoundary>,
  );
  expect(llamadas).toHaveLength(1);
  expect(llamadas[0].error).toBeInstanceOf(Error);
  expect(typeof llamadas[0].stack).toBe("string");
});

test("reset vuelve a renderizar los hijos", async () => {
  const view = await render(<ErrorBoundary fallback={fallback}><Fragil /></ErrorBoundary>);
  hayError = false; // el problema ya está resuelto
  await view.click("button");
  expect(view.html()).toBe("<p>perfil</p>");
});

test("si el problema sigue, reset vuelve a mostrar el fallback", async () => {
  const view = await render(<ErrorBoundary fallback={fallback}><Fragil /></ErrorBoundary>);
  await view.click("button");
  expect(view.query("[role=alert]")).not.toBeNull();
});

test("un boundary interno protege al externo", async () => {
  const view = await render(
    <ErrorBoundary fallback={() => <p>externo</p>}>
      <p>hola</p>
      <ErrorBoundary fallback={() => <p>interno</p>}><Fragil /></ErrorBoundary>
    </ErrorBoundary>,
  );
  expect(view.html()).toBe("<p>hola</p><p>interno</p>");
});
`,
  },
  solution: {
    "/boundary.tsx": `import { Component, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  fallback: (args: { error: unknown; reset: () => void }) => ReactNode;
  onError?: (error: unknown, info: { componentStack: string }) => void;
};

type State = { hasError: boolean; error: unknown };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  // Función pura: solo devuelve el estado que activa el fallback.
  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error };
  }

  // Aquí van los efectos secundarios: logging, monitorización…
  componentDidCatch(error: unknown, info: { componentStack?: string | null }) {
    this.props.onError?.(error, { componentStack: info.componentStack ?? "" });
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) return this.props.fallback({ error: this.state.error, reset: this.reset });
    return this.props.children;
  }
}
`,
  },
  hints: [
    "El estado indica si hay error: static getDerivedStateFromError(error) devuelve un objeto de estado nuevo.",
    "componentDidCatch(error, info) es donde se llama a onError. info.componentStack es una cadena.",
    "reset es un método que vuelve a poner el estado sin error con setState.",
  ],
};

/** 2) Un modal con portal: sale del contenedor y no filtra clics a los ancestros de React. */
const modal: ExerciseDef = {
  id: "portal-ejercicio-modal",
  title: "Un Modal con createPortal",
  language: "tsx",
  concepts: ["react.portals"],
  instructions:
    "El modal «Invitar» se ve cortado dentro de la tarjeta (overflow: hidden) y, al pulsarlo, la tarjeta también se cierra. Escribe `Modal({ open, title, onClose, children })` en /modal.tsx: si `open` es false no renderiza nada; si es true, pinta con `createPortal` en `document.body` un fondo con un `<div role=\"dialog\" aria-modal=\"true\" aria-label={title}>` que contiene `children`. Pulsar el fondo (fuera del cuadro) llama a `onClose`; pulsar dentro del cuadro no la llama. Ningún clic dentro del portal (ni en el fondo ni en el cuadro) debe llegar a los `onClick` de los ancestros de React: detén la propagación. Nota de simplificación: no se pide gestionar el foco ni la tecla Escape, que un modal accesible real sí necesita (WAI-ARIA Modal Dialog Pattern).",
  starter: {
    "/modal.tsx": `import type { ReactNode } from "react";

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

// TODO: ahora el modal se pinta dentro de su contenedor.
export function Modal({ open, title, onClose, children }: Props) {
  if (!open) return null;
  return (
    <div className="fondo" onClick={onClose}>
      <div role="dialog" aria-label={title}>
        {children}
      </div>
    </div>
  );
}
`,
  },
  tests: {
    "/modal.test.tsx": `import { render } from "learnreact/dom";
import { Modal } from "./modal";

type View = Awaited<ReturnType<typeof render>>;
const vistas: View[] = [];
afterEach(async () => {
  for (const v of vistas.splice(0)) await v.unmount();
});

async function montar(open: boolean, onClose: () => void, onTarjeta: () => void) {
  const view = await render(
    <section id="tarjeta" onClick={onTarjeta}>
      <Modal open={open} title="Invitar" onClose={onClose}>
        <button id="dentro">Enviar</button>
      </Modal>
    </section>,
  );
  vistas.push(view);
  return view;
}

test("cerrado no renderiza nada", async () => {
  const view = await montar(false, () => {}, () => {});
  expect(document.body.querySelector("[role=dialog]")).toBeNull();
  expect(view.container.querySelector("[role=dialog]")).toBeNull();
});

test("abierto se pinta en document.body, no dentro del contenedor", async () => {
  const view = await montar(true, () => {}, () => {});
  expect(view.container.querySelector("[role=dialog]")).toBeNull();
  const dialogo = document.body.querySelector("[role=dialog]");
  expect(dialogo).not.toBeNull();
  expect(dialogo?.getAttribute("aria-modal")).toBe("true");
  expect(dialogo?.getAttribute("aria-label")).toBe("Invitar");
  expect(dialogo?.textContent).toBe("Enviar");
  expect(document.body.contains(dialogo)).toBe(true);
});

test("pulsar dentro del cuadro no cierra ni llega a la tarjeta", async () => {
  let cierres = 0;
  let clicsTarjeta = 0;
  const view = await montar(true, () => cierres++, () => clicsTarjeta++);
  await view.click(document.body.querySelector("#dentro")!);
  await view.click(document.body.querySelector("[role=dialog]")!);
  expect(cierres).toBe(0);
  expect(clicsTarjeta).toBe(0);
});

test("pulsar el fondo cierra y tampoco llega a la tarjeta", async () => {
  let cierres = 0;
  let clicsTarjeta = 0;
  const view = await montar(true, () => cierres++, () => clicsTarjeta++);
  const fondo = document.body.querySelector("[role=dialog]")!.parentElement!;
  await view.click(fondo);
  expect(cierres).toBe(1);
  expect(clicsTarjeta).toBe(0);
});

test("la tarjeta sigue recibiendo sus propios clics", async () => {
  let clicsTarjeta = 0;
  const view = await montar(true, () => {}, () => clicsTarjeta++);
  await view.click("#tarjeta");
  expect(clicsTarjeta).toBe(1);
});

test("al desmontar, el modal desaparece del body", async () => {
  const view = await montar(true, () => {}, () => {});
  await view.unmount();
  vistas.pop();
  expect(document.body.querySelector("[role=dialog]")).toBeNull();
});
`,
  },
  solution: {
    "/modal.tsx": `import type { ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

export function Modal({ open, title, onClose, children }: Props) {
  if (!open) return null;
  return createPortal(
    <div
      className="fondo"
      onClick={(e) => {
        // Los eventos de un portal suben por el árbol de React: se detienen aquí.
        e.stopPropagation();
        onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
`,
  },
  hints: [
    "createPortal(hijos, document.body) devuelve un nodo que se puede retornar desde el componente.",
    "Los clics dentro de un portal suben por el árbol de React hasta el onClick de la tarjeta: usa e.stopPropagation().",
    "El cuadro detiene la propagación sin llamar a onClose; el fondo la detiene y llama a onClose.",
  ],
};

/** 3) Tipos: lo que se captura con `catch` es `unknown`, no `Error`. */
const mensaje: ExerciseDef = {
  id: "eb-ejercicio-mensaje-error",
  title: "Un mensaje de error para cualquier valor lanzado",
  language: "ts",
  concepts: ["react.error-boundaries"],
  instructions:
    "En JavaScript se puede lanzar cualquier valor: react.dev lo recuerda en `componentDidCatch` (una cadena, incluso `null`). Un fallback seguro no puede suponer que recibe un `Error`. Escribe en /errores.ts `export function mensajeDeError(error: unknown): string` que devuelva: el `message` si es una instancia de `Error`; la propia cadena si es un `string`; el `message` si es un objeto con una propiedad `message` de tipo string; y «Error desconocido» en cualquier otro caso (`null`, `undefined`, números…). Debe compilar en modo estricto y NO puede usar `any` (ni explícito ni con `as any`): estrecha el tipo con comprobaciones.",
  starter: {
    "/errores.ts": `// Ahora asume que siempre llega un Error y se rompe con otros valores.
export function mensajeDeError(error: Error): string {
  return error.message;
}
`,
  },
  tests: {
    "/errores.test.ts": `import { mensajeDeError } from "./errores";

const uso = \`
import { mensajeDeError } from "./errores";
const a: string = mensajeDeError(null);
mensajeDeError(undefined);
mensajeDeError(42);
mensajeDeError("texto");
mensajeDeError(new Error("x"));
mensajeDeError({ message: "m" });
\`;

test("devuelve el message de un Error y de un subtipo", () => {
  expect(mensajeDeError(new Error("falló"))).toBe("falló");
  expect(mensajeDeError(new TypeError("tipo"))).toBe("tipo");
});

test("una cadena lanzada se devuelve tal cual", () => {
  expect(mensajeDeError("algo salió mal")).toBe("algo salió mal");
});

test("un objeto con message de tipo string", () => {
  expect(mensajeDeError({ message: "de la API" })).toBe("de la API");
});

test("el resto de valores da el mensaje genérico", () => {
  expect(mensajeDeError(null)).toBe("Error desconocido");
  expect(mensajeDeError(undefined)).toBe("Error desconocido");
  expect(mensajeDeError(42)).toBe("Error desconocido");
  expect(mensajeDeError({ message: 3 })).toBe("Error desconocido");
  expect(mensajeDeError({})).toBe("Error desconocido");
});

test("compila en modo estricto y acepta cualquier valor lanzado", async () => {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": uso });
});

test("el parámetro no es un tipo estrecho: un Error obligatorio no vale", async () => {
  await expectNoTypeErrors({ ...studentFiles(), "/uso2.ts": 'import { mensajeDeError } from "./errores";\\nmensajeDeError(null);' });
});

test("devuelve string, no any", async () => {
  await expectTypeError(
    { ...studentFiles(), "/uso3.ts": 'import { mensajeDeError } from "./errores";\\nconst n: number = mensajeDeError(1);' },
    2322,
  );
});

test("no usa any", () => {
  expect(studentFiles()["/errores.ts"]).not.toMatch(/\\bany\\b/);
});
`,
  },
  solution: {
    "/errores.ts": `export function mensajeDeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Error desconocido";
}
`,
  },
  hints: [
    "El parámetro se escribe como unknown: obliga a estrechar el tipo antes de usarlo.",
    "Para un objeto: typeof error === \"object\", error !== null y \"message\" in error; después typeof error.message === \"string\".",
  ],
};

/** 4) Modelo de propagación: árbol de React frente a árbol del DOM. */
const rutas: ExerciseDef = {
  id: "portal-ejercicio-rutas",
  title: "Dos árboles: la ruta de un clic en un portal",
  concepts: ["react.portals"],
  instructions:
    "Modelo simplificado (no usa React): un árbol de nodos `{ [id]: { react, dom?, onClick?, nativo?, detiene? } }`. `react` es el id del padre en el árbol de React (o null); `dom` es el id del padre en el DOM y, si falta, coincide con `react` (en el contenido de un portal es distinto). Escribe en /rutas.js: `rutaReact(nodos, id)` y `rutaDom(nodos, id)` (arrays de ids desde `id` hasta la raíz, incluido `id`, subiendo por `react` o por `dom ?? react`); `manejadoresReact(nodos, id)`: los ids con `onClick: true` por los que pasa el evento, en orden, subiendo por el árbol de React, deteniéndose después del primer nodo con `detiene: true` (su manejador sí se ejecuta, los siguientes no); y `oyentesNativos(nodos, id)`: los ids con `nativo: true` en la ruta del DOM, en orden. Si un id no existe, lanza un `Error`; si hay un ciclo, lanza un `Error` (nunca debe quedarse en bucle).",
  starter: {
    "/rutas.js": `export function rutaReact(nodos, id) {
  return [];
}
export function rutaDom(nodos, id) {
  return [];
}
export function manejadoresReact(nodos, id) {
  return [];
}
export function oyentesNativos(nodos, id) {
  return [];
}
`,
  },
  tests: {
    "/rutas.test.js": `import { rutaReact, rutaDom, manejadoresReact, oyentesNativos } from "./rutas";

const nodos = {
  body: { react: null, nativo: true },
  app: { react: null, dom: "body" },
  tarjeta: { react: "app", dom: "app", onClick: true, nativo: true },
  modal: { react: "tarjeta", dom: "body", onClick: true },
  boton: { react: "modal", dom: "modal" },
};

describe("rutas", () => {
  test("rutaReact sube por el padre de React", () => {
    expect(rutaReact(nodos, "boton")).toEqual(["boton", "modal", "tarjeta", "app"]);
  });

  test("rutaDom sube por el padre del DOM (el portal cuelga de body)", () => {
    expect(rutaDom(nodos, "boton")).toEqual(["boton", "modal", "body"]);
  });

  test("sin dom explícito coincide con react", () => {
    expect(rutaDom(nodos, "tarjeta")).toEqual(["tarjeta", "app", "body"]);
    expect(rutaReact(nodos, "app")).toEqual(["app"]);
  });

  test("los manejadores de React incluyen a la tarjeta aunque el DOM no", () => {
    expect(manejadoresReact(nodos, "boton")).toEqual(["modal", "tarjeta"]);
  });

  test("stopPropagation: el nodo que detiene se ejecuta, los siguientes no", () => {
    const con = { ...nodos, modal: { ...nodos.modal, detiene: true } };
    expect(manejadoresReact(con, "boton")).toEqual(["modal"]);
  });

  test("detiene en el propio nodo de origen", () => {
    const con = { ...nodos, boton: { react: "modal", dom: "modal", onClick: true, detiene: true } };
    expect(manejadoresReact(con, "boton")).toEqual(["boton"]);
  });

  test("los oyentes nativos siguen el DOM: no ven la tarjeta", () => {
    expect(oyentesNativos(nodos, "boton")).toEqual(["body"]);
    expect(oyentesNativos(nodos, "tarjeta")).toEqual(["tarjeta", "body"]);
  });

  test("un id desconocido lanza", () => {
    expect(() => rutaReact(nodos, "nada")).toThrow();
    expect(() => rutaDom(nodos, "nada")).toThrow();
  });

  test("un padre que no existe lanza", () => {
    expect(() => rutaReact({ a: { react: "b" } }, "a")).toThrow();
  });

  test("un ciclo lanza en lugar de colgarse", () => {
    // El proxy corta con "BUCLE" a quien siga dando vueltas: debe lanzar su propio error antes.
    const vigilado = (datos) => {
      let accesos = 0;
      return new Proxy(datos, {
        get(t, k) {
          if (typeof k === "string" && ++accesos > 100) throw new Error("BUCLE");
          return t[k];
        },
        has(t, k) {
          if (++accesos > 100) throw new Error("BUCLE");
          return k in t;
        },
      });
    };
    const mensaje = (fn) => {
      try {
        fn();
      } catch (e) {
        return e.message;
      }
      return null;
    };
    const ciclo = { a: { react: "b" }, b: { react: "a" } };
    for (const fn of [rutaReact, rutaDom, manejadoresReact, oyentesNativos]) {
      const m = mensaje(() => fn(vigilado(ciclo), "a"));
      expect(m).not.toBeNull();
      expect(m).not.toBe("BUCLE");
    }
  });
});
`,
  },
  solution: {
    "/rutas.js": `function subir(nodos, id, padreDe) {
  const ruta = [];
  const vistos = new Set();
  let actual = id;
  while (actual !== null && actual !== undefined) {
    if (!(actual in nodos)) throw new Error("Nodo desconocido: " + actual);
    if (vistos.has(actual)) throw new Error("Ciclo en el árbol: " + actual);
    vistos.add(actual);
    ruta.push(actual);
    actual = padreDe(nodos[actual]);
  }
  return ruta;
}

export function rutaReact(nodos, id) {
  return subir(nodos, id, (n) => n.react);
}

export function rutaDom(nodos, id) {
  return subir(nodos, id, (n) => n.dom ?? n.react);
}

export function manejadoresReact(nodos, id) {
  const resultado = [];
  for (const nodo of rutaReact(nodos, id)) {
    if (nodos[nodo].onClick) resultado.push(nodo);
    if (nodos[nodo].detiene) break;
  }
  return resultado;
}

export function oyentesNativos(nodos, id) {
  return rutaDom(nodos, id).filter((nodo) => nodos[nodo].nativo);
}
`,
  },
  hints: [
    "Las dos rutas son el mismo bucle con distinto «padre»: n.react o n.dom ?? n.react.",
    "Guarda los ids ya vistos en un Set para detectar ciclos.",
    "manejadoresReact recorre rutaReact y se detiene después del primer nodo con detiene.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [boundary, modal, mensaje, rutas];
