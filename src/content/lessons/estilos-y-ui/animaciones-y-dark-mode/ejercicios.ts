import type { ExerciseDef } from "@/content/types";

/**
 * Los ejercicios modelan con código propio lo que el navegador (transiciones CSS, consultas de
 * medios, localStorage) y Motion hacen, porque el runner no tiene un navegador de verdad ni la
 * librería. Los casos esperados salen de la documentación (MDN, Tailwind, Motion y Next.js) o se
 * comprobaron ejecutando React 19 con linkedom.
 */

const transiciones: ExerciseDef = {
  id: "ui-transiciones-modelo",
  title: "Modela una transición CSS",
  language: "ts",
  concepts: ["ui.animaciones"],
  instructions:
    "Modelas (simplificado) cómo el navegador anima el cambio de estilos de una transición. Implementa en /transicion.ts: (1) `expandirLista(valores, n)`: devuelve una lista de longitud `n`; si `valores` es más corta se repite desde el principio (`[3, 5]` con `n = 4` da `[3, 5, 3, 5]`) y si es más larga se trunca; con `valores` vacío devuelve una lista vacía. Así trata CSS las listas de longitud distinta de `transition-property`, `transition-duration` y `transition-delay`. (2) `estiloEnInstante(desde, hasta, transicion, t)`: `desde` y `hasta` son objetos con las mismas propiedades numéricas, `transicion` es `{ property: string[], duration: number[], delay?: number[] }` (duraciones y retrasos en ms; `delay` por defecto `[0]`) y `t` los ms transcurridos desde que cambió el estilo. Para cada propiedad: se busca su posición en `property` (o, si no está, la de `\"all\"`); si no hay ninguna, el cambio es instantáneo y vale `hasta`. Si la hay, su duración y retraso son los de esa posición, tras expandir las listas a la longitud de `property`. Hasta `retraso` vale `desde`; después avanza de forma lineal (simplificación: CSS permite otras curvas) y a partir de `retraso + duración` vale `hasta`. Una duración `<= 0` hace el cambio instantáneo. Devuelve un objeto nuevo con el valor de cada propiedad en el instante `t`.",
  starter: {
    "/transicion.ts": `export function expandirLista<T>(valores: readonly T[], n: number): T[] {
  return [...valores];
}

type Transicion = { property: string[]; duration: number[]; delay?: number[] };

export function estiloEnInstante(
  desde: Record<string, number>,
  hasta: Record<string, number>,
  transicion: Transicion,
  t: number,
): Record<string, number> {
  return { ...hasta };
}
`,
  },
  tests: {
    "/transicion.test.ts": `import { expandirLista, estiloEnInstante } from "./transicion";

describe("expandirLista", () => {
  test("repite si es más corta", () => {
    expect(expandirLista([3000, 5000], 4)).toEqual([3000, 5000, 3000, 5000]);
    expect(expandirLista([2], 3)).toEqual([2, 2, 2]);
  });

  test("trunca si es más larga", () => {
    expect(expandirLista([1, 2, 3, 4], 2)).toEqual([1, 2]);
  });

  test("misma longitud, vacía y n = 0", () => {
    expect(expandirLista([1, 2], 2)).toEqual([1, 2]);
    expect(expandirLista([], 3)).toEqual([]);
    expect(expandirLista([1, 2], 0)).toEqual([]);
  });

  test("no modifica la lista original", () => {
    const original = [1, 2];
    expandirLista(original, 5);
    expect(original).toEqual([1, 2]);
  });
});

describe("estiloEnInstante", () => {
  const desde = { opacity: 0, left: 0 };
  const hasta = { opacity: 1, left: 100 };

  test("solo se animan las propiedades listadas; el resto cambia al instante", () => {
    const estilo = estiloEnInstante(desde, hasta, { property: ["opacity"], duration: [1000] }, 250);
    expect(estilo.opacity).toBeCloseTo(0.25);
    expect(estilo.left).toBe(100);
  });

  test("empieza en desde y termina en hasta", () => {
    const tr = { property: ["opacity", "left"], duration: [1000] };
    expect(estiloEnInstante(desde, hasta, tr, 0)).toEqual({ opacity: 0, left: 0 });
    expect(estiloEnInstante(desde, hasta, tr, 1000)).toEqual({ opacity: 1, left: 100 });
    expect(estiloEnInstante(desde, hasta, tr, 5000)).toEqual({ opacity: 1, left: 100 });
  });

  test("el retraso mantiene el valor inicial", () => {
    const tr = { property: ["opacity"], duration: [1000], delay: [500] };
    expect(estiloEnInstante(desde, hasta, tr, 500).opacity).toBe(0);
    expect(estiloEnInstante(desde, hasta, tr, 1000).opacity).toBeCloseTo(0.5);
    expect(estiloEnInstante(desde, hasta, tr, 1500).opacity).toBe(1);
  });

  test("cada propiedad usa su duración y las listas cortas se repiten", () => {
    const tr = { property: ["opacity", "left"], duration: [1000, 2000] };
    const estilo = estiloEnInstante(desde, hasta, tr, 1000);
    expect(estilo.opacity).toBe(1);
    expect(estilo.left).toBeCloseTo(50);

    const rep = { property: ["opacity", "left"], duration: [1000], delay: [0, 500] };
    const r = estiloEnInstante(desde, hasta, rep, 750);
    expect(r.opacity).toBe(0.75);
    expect(r.left).toBeCloseTo(25);

    const retrasoCorto = { property: ["opacity", "left"], duration: [1000], delay: [200] };
    const c = estiloEnInstante(desde, hasta, retrasoCorto, 700);
    expect(c.opacity).toBeCloseTo(0.5);
    expect(c.left).toBeCloseTo(50);
  });

  test("all cubre las propiedades no nombradas con su propia duración", () => {
    const tr = { property: ["opacity", "all"], duration: [1000, 2000] };
    const estilo = estiloEnInstante(desde, hasta, tr, 1000);
    expect(estilo.opacity).toBe(1);
    expect(estilo.left).toBeCloseTo(50);
  });

  test("una duración 0 cambia al instante", () => {
    const tr = { property: ["opacity"], duration: [0] };
    expect(estiloEnInstante(desde, hasta, tr, 0).opacity).toBe(1);
  });

  test("devuelve un objeto nuevo", () => {
    const tr = { property: ["opacity"], duration: [1000] };
    const estilo = estiloEnInstante(desde, hasta, tr, 100);
    expect(estilo).not.toBe(desde);
    expect(estilo).not.toBe(hasta);
    expect(desde).toEqual({ opacity: 0, left: 0 });
  });
});
`,
  },
  solution: {
    "/transicion.ts": `export function expandirLista<T>(valores: readonly T[], n: number): T[] {
  if (valores.length === 0) return [];
  return Array.from({ length: n }, (_, i) => valores[i % valores.length]);
}

type Transicion = { property: string[]; duration: number[]; delay?: number[] };

export function estiloEnInstante(
  desde: Record<string, number>,
  hasta: Record<string, number>,
  transicion: Transicion,
  t: number,
): Record<string, number> {
  const n = transicion.property.length;
  const duraciones = expandirLista(transicion.duration, n);
  const retrasos = expandirLista(transicion.delay ?? [0], n);
  const resultado: Record<string, number> = {};
  for (const nombre of Object.keys(hasta)) {
    let i = transicion.property.indexOf(nombre);
    if (i === -1) i = transicion.property.indexOf("all");
    const duracion = i === -1 ? 0 : duraciones[i];
    const retraso = i === -1 ? 0 : (retrasos[i] ?? 0);
    if (i === -1 || duracion === undefined || duracion <= 0) {
      resultado[nombre] = hasta[nombre];
    } else if (t <= retraso) {
      resultado[nombre] = desde[nombre];
    } else if (t >= retraso + duracion) {
      resultado[nombre] = hasta[nombre];
    } else {
      resultado[nombre] = desde[nombre] + ((hasta[nombre] - desde[nombre]) * (t - retraso)) / duracion;
    }
  }
  return resultado;
}
`,
  },
  hints: [
    "Para repetir una lista usa el índice módulo la longitud: valores[i % valores.length].",
    "Empieza resolviendo la posición de cada propiedad: indexOf(nombre) y, si es -1, indexOf('all').",
    "Interpolación lineal: desde + (hasta - desde) * progreso, con progreso = (t - retraso) / duración entre 0 y 1.",
  ],
};

const movimiento: ExerciseDef = {
  id: "ui-movimiento-reducido-modelo",
  title: "Respeta prefers-reduced-motion",
  language: "ts",
  concepts: ["ui.animaciones"],
  instructions:
    "Modelas (simplificado) dos piezas de la accesibilidad del movimiento. (1) `coincideConsulta(consulta, sistemaReduce)`: dice si una consulta de medios sobre `prefers-reduced-motion` se cumple, siendo `sistemaReduce` `true` si el usuario ha activado la reducción de movimiento. Las consultas posibles son exactamente `\"(prefers-reduced-motion)\"` (sin valor equivale a `reduce`), `\"(prefers-reduced-motion: reduce)\"` y `\"(prefers-reduced-motion: no-preference)\"`; con cualquier otra cadena lanza un `Error`. (2) `animacionPermitida(reducedMotion, sistemaReduce, animacion)`, que imita la opción `reducedMotion` de `MotionConfig` según la documentación de Motion: con `\"user\"` se reduce solo si `sistemaReduce` es `true`; con `\"always\"` siempre; con `\"never\"` nunca. Cuando se reduce, se eliminan de `animacion` las propiedades de transformación (en este modelo: `x`, `y`, `z`, `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`, `rotateZ`, `skew`, `skewX`, `skewY`) y se conservan las demás (`opacity`, `backgroundColor`, …). Devuelve un objeto nuevo y no modifica el original. Un valor de `reducedMotion` desconocido lanza un `Error`.",
  starter: {
    "/movimiento.ts": `export function coincideConsulta(consulta: string, sistemaReduce: boolean): boolean {
  return sistemaReduce;
}

export function animacionPermitida(
  reducedMotion: "user" | "always" | "never",
  sistemaReduce: boolean,
  animacion: Record<string, unknown>,
): Record<string, unknown> {
  return animacion;
}
`,
  },
  tests: {
    "/movimiento.test.ts": `import { coincideConsulta, animacionPermitida } from "./movimiento";

describe("coincideConsulta", () => {
  test("reduce solo se cumple si el usuario pidió reducir", () => {
    expect(coincideConsulta("(prefers-reduced-motion: reduce)", true)).toBe(true);
    expect(coincideConsulta("(prefers-reduced-motion: reduce)", false)).toBe(false);
  });

  test("no-preference es lo contrario", () => {
    expect(coincideConsulta("(prefers-reduced-motion: no-preference)", false)).toBe(true);
    expect(coincideConsulta("(prefers-reduced-motion: no-preference)", true)).toBe(false);
  });

  test("sin valor equivale a reduce", () => {
    expect(coincideConsulta("(prefers-reduced-motion)", true)).toBe(true);
    expect(coincideConsulta("(prefers-reduced-motion)", false)).toBe(false);
  });

  test("una consulta desconocida lanza", () => {
    expect(() => coincideConsulta("(prefers-color-scheme: dark)", true)).toThrow();
    expect(() => coincideConsulta("prefers-reduced-motion", true)).toThrow();
  });
});

describe("animacionPermitida", () => {
  const animacion = { x: 100, opacity: 1, backgroundColor: "#ff0000", scale: 1.2, rotate: 45 };

  test("user: sigue la preferencia del sistema", () => {
    expect(animacionPermitida("user", true, animacion)).toEqual({ opacity: 1, backgroundColor: "#ff0000" });
    expect(animacionPermitida("user", false, animacion)).toEqual(animacion);
  });

  test("always reduce siempre y never no reduce nunca", () => {
    expect(animacionPermitida("always", false, animacion)).toEqual({ opacity: 1, backgroundColor: "#ff0000" });
    expect(animacionPermitida("never", true, animacion)).toEqual(animacion);
  });

  test("quita todas las transformaciones del modelo", () => {
    const todas = { x: 1, y: 1, z: 1, scale: 1, scaleX: 1, scaleY: 1, rotate: 1, rotateX: 1, rotateY: 1, rotateZ: 1, skew: 1, skewX: 1, skewY: 1, opacity: 0.5 };
    expect(animacionPermitida("always", false, todas)).toEqual({ opacity: 0.5 });
  });

  test("devuelve un objeto nuevo y no muta la entrada", () => {
    const copia = { ...animacion };
    const salida = animacionPermitida("never", false, animacion);
    expect(salida).not.toBe(animacion);
    animacionPermitida("always", false, animacion);
    expect(animacion).toEqual(copia);
  });

  test("un valor desconocido lanza", () => {
    expect(() => animacionPermitida("a veces" as never, true, animacion)).toThrow();
  });
});
`,
  },
  solution: {
    "/movimiento.ts": `const TRANSFORMACIONES = new Set([
  "x", "y", "z", "scale", "scaleX", "scaleY", "rotate", "rotateX", "rotateY", "rotateZ", "skew", "skewX", "skewY",
]);

export function coincideConsulta(consulta: string, sistemaReduce: boolean): boolean {
  if (consulta === "(prefers-reduced-motion)" || consulta === "(prefers-reduced-motion: reduce)") {
    return sistemaReduce;
  }
  if (consulta === "(prefers-reduced-motion: no-preference)") return !sistemaReduce;
  throw new Error("Consulta no soportada: " + consulta);
}

export function animacionPermitida(
  reducedMotion: "user" | "always" | "never",
  sistemaReduce: boolean,
  animacion: Record<string, unknown>,
): Record<string, unknown> {
  let reducir: boolean;
  if (reducedMotion === "user") reducir = sistemaReduce;
  else if (reducedMotion === "always") reducir = true;
  else if (reducedMotion === "never") reducir = false;
  else throw new Error("reducedMotion desconocido: " + String(reducedMotion));
  const salida: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(animacion)) {
    if (!(reducir && TRANSFORMACIONES.has(clave))) salida[clave] = valor;
  }
  return salida;
}
`,
  },
  hints: [
    "Resuelve primero un booleano 'reducir' y luego filtra las claves con un Set de transformaciones.",
    "La consulta sin valor y la de reduce son la misma condición; no-preference es su negación.",
  ],
};

const presencia: ExerciseDef = {
  id: "ui-presencia-salida",
  title: "Mantén montado el panel mientras sale",
  language: "tsx",
  concepts: ["ui.animaciones"],
  instructions:
    "React quita un elemento del DOM en el commit en cuanto deja de renderizarse, así que no hay nada a lo que aplicar una transición de salida. Modelas (simplificado) lo que hace `AnimatePresence` de Motion. Implementa el componente `Presencia({ show, duration, reducedMotion = false, children })` en /presencia.tsx: renderiza un `<div data-state=\"open\">` con los hijos mientras `show` es `true`. Cuando `show` pasa a `false`: si `reducedMotion` es `true` o `duration <= 0`, deja de renderizar al instante (devuelve `null`); si no, sigue renderizando el `<div>` con `data-state=\"closed\"` durante `duration` ms y después lo quita. Si `show` vuelve a `true` antes de que acabe la espera, se cancela y vuelve a `data-state=\"open\"`. Al desmontar el componente no debe quedar ningún temporizador pendiente. Con `show` `false` desde el principio no renderiza nada.",
  starter: {
    "/presencia.tsx": `export function Presencia({ show, duration, reducedMotion = false, children }) {
  return show ? <div data-state="open">{children}</div> : null;
}
`,
  },
  tests: {
    "/presencia.test.tsx": `import { act, render } from "learnreact/dom";
import { Presencia } from "./presencia";

const esperar = (ms: number) => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)); });

// Espía los temporizadores con una duración concreta (7777 ms) para comprobar, sin esperar al reloj, que se cancelan.
function espiarTemporizadores(duracion: number) {
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  const pendientes = new Set<unknown>();
  globalThis.setTimeout = ((fn: () => void, ms?: number, ...args: unknown[]) => {
    if (ms !== duracion) return realSet(fn, ms, ...args);
    const id = realSet(() => { pendientes.delete(id); fn(); }, 1_000_000);
    pendientes.add(id);
    return id;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((id: unknown) => { pendientes.delete(id); realClear(id as never); }) as typeof clearTimeout;
  return {
    pendientes: () => pendientes.size,
    restaurar() {
      for (const id of pendientes) realClear(id as never);
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

test("visible con data-state open", async () => {
  const view = await render(<Presencia show duration={50}>hola</Presencia>);
  expect(view.query("[data-state]")?.getAttribute("data-state")).toBe("open");
  expect(view.text()).toBe("hola");
  await view.unmount();
});

test("no renderiza nada si show es false desde el principio", async () => {
  const view = await render(<Presencia show={false} duration={50}>hola</Presencia>);
  expect(view.query("[data-state]")).toBeNull();
  await view.unmount();
});

test("al ocultar sigue montado con data-state closed y después desaparece", async () => {
  const view = await render(<Presencia show duration={30}>hola</Presencia>);
  await view.rerender(<Presencia show={false} duration={30}>hola</Presencia>);
  expect(view.query("[data-state]")?.getAttribute("data-state")).toBe("closed");
  expect(view.text()).toBe("hola");
  await esperar(300);
  expect(view.query("[data-state]")).toBeNull();
  await view.unmount();
});

test("si vuelve a mostrarse durante la salida vuelve a open y el temporizador se cancela", async () => {
  const espia = espiarTemporizadores(7777);
  try {
    const view = await render(<Presencia show duration={7777}>hola</Presencia>);
    await view.rerender(<Presencia show={false} duration={7777}>hola</Presencia>);
    expect(view.query("[data-state]")?.getAttribute("data-state")).toBe("closed");
    await view.rerender(<Presencia show duration={7777}>hola</Presencia>);
    expect(view.query("[data-state]")?.getAttribute("data-state")).toBe("open");
    expect(espia.pendientes()).toBe(0);
    await view.unmount();
  } finally {
    espia.restaurar();
  }
});

test("al desmontar durante la salida no queda ningún temporizador pendiente", async () => {
  const espia = espiarTemporizadores(7777);
  try {
    const view = await render(<Presencia show duration={7777}>hola</Presencia>);
    await view.rerender(<Presencia show={false} duration={7777}>hola</Presencia>);
    await view.unmount();
    expect(espia.pendientes()).toBe(0);
  } finally {
    espia.restaurar();
  }
});

test("con movimiento reducido se quita al instante", async () => {
  const view = await render(<Presencia show duration={200} reducedMotion>hola</Presencia>);
  await view.rerender(<Presencia show={false} duration={200} reducedMotion>hola</Presencia>);
  expect(view.query("[data-state]")).toBeNull();
  await view.unmount();
});

test("con duración 0 se quita al instante", async () => {
  const view = await render(<Presencia show duration={0}>hola</Presencia>);
  await view.rerender(<Presencia show={false} duration={0}>hola</Presencia>);
  expect(view.query("[data-state]")).toBeNull();
  await view.unmount();
});

test("reaparece con show true tras haberse quitado", async () => {
  const view = await render(<Presencia show duration={0}>hola</Presencia>);
  await view.rerender(<Presencia show={false} duration={0}>hola</Presencia>);
  await view.rerender(<Presencia show duration={0}>hola</Presencia>);
  expect(view.query("[data-state]")?.getAttribute("data-state")).toBe("open");
  await view.unmount();
});
`,
  },
  solution: {
    "/presencia.tsx": `import { useEffect, useState } from "react";

export function Presencia({ show, duration, reducedMotion = false, children }) {
  const [montado, setMontado] = useState(show);

  useEffect(() => {
    if (show) {
      setMontado(true);
      return;
    }
    if (reducedMotion || duration <= 0) {
      setMontado(false);
      return;
    }
    const id = setTimeout(() => setMontado(false), duration);
    return () => clearTimeout(id);
  }, [show, duration, reducedMotion]);

  if (show) return <div data-state="open">{children}</div>;
  if (montado && !reducedMotion && duration > 0) return <div data-state="closed">{children}</div>;
  return null;
}
`,
  },
  hints: [
    "Necesitas un estado 'montado' que empiece igual que show y pase a false cuando se cumpla el temporizador de salida.",
    "Devuelve la función de limpieza del efecto con clearTimeout para cancelar al volver a mostrar o al desmontar.",
    "Si show es true se renderiza 'open'; si es false y sigue montado (y hay duración y no hay movimiento reducido), 'closed'; si no, null.",
  ],
};

const tema: ExerciseDef = {
  id: "ui-tema-inicial-script",
  title: "El tema antes del primer pintado",
  language: "ts",
  concepts: ["ui.dark-mode"],
  instructions:
    "Modelas la lógica del script que se ejecuta en el `<head>` para evitar el destello del tema. Implementa en /tema.ts: (1) `temaEfectivo(guardado, sistemaOscuro)`: `guardado` es lo que hay en `localStorage` bajo la clave `\"theme\"` (`string | null`); devuelve `\"dark\"` si vale `\"dark\"`, `\"light\"` si vale `\"light\"` y, con cualquier otro valor (incluido `null`, `\"system\"` o basura), el tema que indique el sistema (`sistemaOscuro` → `\"dark\"`, si no `\"light\"`). Es deliberadamente más robusto que el fragmento de la documentación de Tailwind, que solo consulta el sistema cuando la clave no existe. (2) `aplicarTemaInicial(storage, prefiereOscuro, root)`: lee `\"theme\"` con `storage.getItem` (si lanza una excepción, por ejemplo con el almacenamiento bloqueado, se trata como `null`), llama a `prefiereOscuro()` para saber la preferencia del sistema, calcula el tema, llama a `root.classList.toggle(\"dark\", esOscuro)` y devuelve el tema. (3) `guardarPreferencia(storage, preferencia)`, con `preferencia` `\"light\" | \"dark\" | \"system\"`: para `\"system\"` ELIMINA la clave (`removeItem(\"theme\")`) y para las otras la guarda (`setItem(\"theme\", preferencia)`), como en el patrón de Tailwind. (4) `siguientePreferencia(actual)`: cicla `\"light\"` → `\"dark\"` → `\"system\"` → `\"light\"`.",
  starter: {
    "/tema.ts": `export type Preferencia = "light" | "dark" | "system";

export function temaEfectivo(guardado: string | null, sistemaOscuro: boolean): "light" | "dark" {
  return sistemaOscuro ? "dark" : "light";
}

type Almacen = { getItem(clave: string): string | null; setItem(clave: string, valor: string): void; removeItem(clave: string): void };
type Raiz = { classList: { toggle(clase: string, forzar: boolean): void } };

export function aplicarTemaInicial(
  storage: Pick<Almacen, "getItem">,
  prefiereOscuro: () => boolean,
  root: Raiz,
): "light" | "dark" {
  return "light";
}

export function guardarPreferencia(storage: Pick<Almacen, "setItem" | "removeItem">, preferencia: Preferencia): void {}

export function siguientePreferencia(actual: Preferencia): Preferencia {
  return actual;
}
`,
  },
  tests: {
    "/tema.test.ts": `import { temaEfectivo, aplicarTemaInicial, guardarPreferencia, siguientePreferencia } from "./tema";

describe("temaEfectivo", () => {
  test("una elección explícita manda sobre el sistema", () => {
    expect(temaEfectivo("dark", false)).toBe("dark");
    expect(temaEfectivo("light", true)).toBe("light");
  });

  test("sin valor, o con un valor no válido, manda el sistema", () => {
    expect(temaEfectivo(null, true)).toBe("dark");
    expect(temaEfectivo(null, false)).toBe("light");
    expect(temaEfectivo("system", true)).toBe("dark");
    expect(temaEfectivo("system", false)).toBe("light");
    expect(temaEfectivo("morado", true)).toBe("dark");
    expect(temaEfectivo("", false)).toBe("light");
  });
});

describe("aplicarTemaInicial", () => {
  const raiz = () => {
    const llamadas: [string, boolean][] = [];
    return { llamadas, root: { classList: { toggle: (c: string, f: boolean) => void llamadas.push([c, f]) } } };
  };

  test("aplica la clase dark según el tema guardado", () => {
    const { llamadas, root } = raiz();
    const tema = aplicarTemaInicial({ getItem: () => "dark" }, () => false, root);
    expect(tema).toBe("dark");
    expect(llamadas).toEqual([["dark", true]]);
  });

  test("quita la clase si el tema es claro", () => {
    const { llamadas, root } = raiz();
    const tema = aplicarTemaInicial({ getItem: () => "light" }, () => true, root);
    expect(tema).toBe("light");
    expect(llamadas).toEqual([["dark", false]]);
  });

  test("sin preferencia guardada, usa el sistema", () => {
    const a = raiz();
    expect(aplicarTemaInicial({ getItem: () => null }, () => true, a.root)).toBe("dark");
    expect(a.llamadas).toEqual([["dark", true]]);
    const b = raiz();
    expect(aplicarTemaInicial({ getItem: () => null }, () => false, b.root)).toBe("light");
    expect(b.llamadas).toEqual([["dark", false]]);
  });

  test("lee la clave theme", () => {
    const claves: string[] = [];
    const { root } = raiz();
    aplicarTemaInicial({ getItem: (k: string) => (claves.push(k), null) }, () => false, root);
    expect(claves).toEqual(["theme"]);
  });

  test("si el almacenamiento lanza, se comporta como si no hubiera valor", () => {
    const { llamadas, root } = raiz();
    const bloqueado = {
      getItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(aplicarTemaInicial(bloqueado, () => true, root)).toBe("dark");
    expect(llamadas).toEqual([["dark", true]]);
  });
});

describe("guardarPreferencia", () => {
  const almacen = () => {
    const datos = new Map<string, string>([["theme", "light"]]);
    return {
      datos,
      storage: {
        setItem: (k: string, v: string) => void datos.set(k, v),
        removeItem: (k: string) => void datos.delete(k),
      },
    };
  };

  test("light y dark se guardan", () => {
    const { datos, storage } = almacen();
    guardarPreferencia(storage, "dark");
    expect(datos.get("theme")).toBe("dark");
    guardarPreferencia(storage, "light");
    expect(datos.get("theme")).toBe("light");
  });

  test("system elimina la clave en vez de guardar la cadena", () => {
    const { datos, storage } = almacen();
    guardarPreferencia(storage, "system");
    expect(datos.has("theme")).toBe(false);
  });
});

describe("siguientePreferencia", () => {
  test("cicla light, dark y system", () => {
    expect(siguientePreferencia("light")).toBe("dark");
    expect(siguientePreferencia("dark")).toBe("system");
    expect(siguientePreferencia("system")).toBe("light");
  });
});
`,
  },
  solution: {
    "/tema.ts": `export type Preferencia = "light" | "dark" | "system";

export function temaEfectivo(guardado: string | null, sistemaOscuro: boolean): "light" | "dark" {
  if (guardado === "dark" || guardado === "light") return guardado;
  return sistemaOscuro ? "dark" : "light";
}

type Almacen = { getItem(clave: string): string | null; setItem(clave: string, valor: string): void; removeItem(clave: string): void };
type Raiz = { classList: { toggle(clase: string, forzar: boolean): void } };

export function aplicarTemaInicial(
  storage: Pick<Almacen, "getItem">,
  prefiereOscuro: () => boolean,
  root: Raiz,
): "light" | "dark" {
  let guardado: string | null = null;
  try {
    guardado = storage.getItem("theme");
  } catch {
    guardado = null;
  }
  const tema = temaEfectivo(guardado, prefiereOscuro());
  root.classList.toggle("dark", tema === "dark");
  return tema;
}

export function guardarPreferencia(storage: Pick<Almacen, "setItem" | "removeItem">, preferencia: Preferencia): void {
  if (preferencia === "system") storage.removeItem("theme");
  else storage.setItem("theme", preferencia);
}

const CICLO: Preferencia[] = ["light", "dark", "system"];

export function siguientePreferencia(actual: Preferencia): Preferencia {
  return CICLO[(CICLO.indexOf(actual) + 1) % CICLO.length];
}
`,
  },
  hints: [
    "temaEfectivo: si el valor es 'dark' o 'light' devuélvelo; en cualquier otro caso mira el sistema.",
    "Envuelve getItem en try/catch: el script del head no puede romperse si el almacenamiento está bloqueado.",
    "Para el ciclo, un array ['light','dark','system'] y el índice siguiente módulo 3.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [transiciones, movimiento, presencia, tema];
