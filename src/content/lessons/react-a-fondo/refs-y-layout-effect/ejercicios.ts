import type { ExerciseDef } from "@/content/types";

const temporizador: ExerciseDef = {
  id: "ref-ej-temporizador",
  title: "Un cronómetro que sí se detiene",
  language: "tsx",
  concepts: ["react.useref"],
  instructions:
    "El cronómetro del ticket #2207 no se detiene: guarda el id del intervalo en una variable local del componente, que se recrea en cada render, así que `Detener` cancela `null`. Arréglalo con `useRef`. Comportamiento: muestra `<p>{n}s</p>`; `Iniciar` programa con `programar(fn, 1000)` un intervalo que suma 1 al contador en cada tick; si ya está en marcha, `Iniciar` no hace nada (no se acumulan intervalos); `Detener` cancela el intervalo con `cancelar(id)` y permite volver a iniciar; al desmontar el componente, si el intervalo sigue en marcha, también se cancela. `programar` y `cancelar` son props (por defecto `setInterval` y `clearInterval`) para poder controlar el tiempo en los tests.",
  starter: {
    "/cronometro.tsx": `import { useState } from "react";

type Props = {
  programar?: (fn: () => void, ms: number) => unknown;
  cancelar?: (id: unknown) => void;
};

export function Cronometro({
  programar = (fn, ms) => setInterval(fn, ms),
  cancelar = (id) => clearInterval(id as ReturnType<typeof setInterval>),
}: Props) {
  const [n, setN] = useState(0);
  let intervaloId: unknown = null;

  function iniciar() {
    if (intervaloId !== null) return;
    intervaloId = programar(() => setN((x) => x + 1), 1000);
  }

  function detener() {
    cancelar(intervaloId);
    intervaloId = null;
  }

  return (
    <div>
      <p>{n}s</p>
      <button onClick={iniciar}>Iniciar</button>
      <button onClick={detener}>Detener</button>
    </div>
  );
}
`,
  },
  tests: {
    "/cronometro.test.tsx": `import { act, render } from "learnreact/dom";
import { Cronometro } from "./cronometro";

function reloj() {
  const programados: { id: number; fn: () => void; ms: number }[] = [];
  const cancelados: unknown[] = [];
  let siguiente = 100;
  return {
    programados,
    cancelados,
    programar: (fn: () => void, ms: number) => {
      const id = siguiente++;
      programados.push({ id, fn, ms });
      return id;
    },
    cancelar: (id: unknown) => {
      cancelados.push(id);
    },
  };
}

const botones = (view: { queryAll(s: string): Element[] }) => view.queryAll("button");

test("empieza en 0s sin programar nada", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  expect(view.query("p")?.textContent).toBe("0s");
  expect(r.programados).toHaveLength(0);
});

test("Iniciar programa un intervalo de 1000 ms y cada tick suma 1", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[0]);
  expect(r.programados).toHaveLength(1);
  expect(r.programados[0].ms).toBe(1000);
  await act(async () => r.programados[0].fn());
  expect(view.query("p")?.textContent).toBe("1s");
  await act(async () => r.programados[0].fn());
  expect(view.query("p")?.textContent).toBe("2s");
});

test("Iniciar dos veces no acumula intervalos, aunque haya renders entre medias", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[0]);
  await act(async () => r.programados[0].fn());
  await view.click(botones(view)[0]);
  expect(r.programados).toHaveLength(1);
});

test("Detener cancela el id del intervalo aunque el componente haya vuelto a renderizar", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[0]);
  await act(async () => r.programados[0].fn()); // render intermedio
  await view.click(botones(view)[1]);
  expect(r.cancelados).toEqual([100]);
});

test("tras Detener se puede volver a iniciar, con un intervalo nuevo", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[0]);
  await view.click(botones(view)[1]);
  await view.click(botones(view)[0]);
  expect(r.programados).toHaveLength(2);
  await view.click(botones(view)[1]);
  expect(r.cancelados).toEqual([100, 101]);
});

test("Detener sin haber iniciado no cancela nada", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[1]);
  expect(r.cancelados).toEqual([]);
});

test("al desmontar con el intervalo en marcha se cancela; ya detenido, no se cancela dos veces", async () => {
  const r = reloj();
  const view = await render(<Cronometro programar={r.programar} cancelar={r.cancelar} />);
  await view.click(botones(view)[0]);
  await view.unmount();
  expect(r.cancelados).toEqual([100]);

  const r2 = reloj();
  const view2 = await render(<Cronometro programar={r2.programar} cancelar={r2.cancelar} />);
  await view2.click(botones(view2)[0]);
  await view2.click(botones(view2)[1]);
  await view2.unmount();
  expect(r2.cancelados).toEqual([100]);
});
`,
  },
  solution: {
    "/cronometro.tsx": `import { useEffect, useEffectEvent, useRef, useState } from "react";

type Props = {
  programar?: (fn: () => void, ms: number) => unknown;
  cancelar?: (id: unknown) => void;
};

export function Cronometro({
  programar = (fn, ms) => setInterval(fn, ms),
  cancelar = (id) => clearInterval(id as ReturnType<typeof setInterval>),
}: Props) {
  const [n, setN] = useState(0);
  const intervaloId = useRef<unknown>(null);

  function iniciar() {
    if (intervaloId.current !== null) return;
    intervaloId.current = programar(() => setN((x) => x + 1), 1000);
  }

  function detener() {
    if (intervaloId.current === null) return;
    cancelar(intervaloId.current);
    intervaloId.current = null;
  }

  const cancelarSiHayUno = useEffectEvent(() => {
    if (intervaloId.current !== null) cancelar(intervaloId.current);
  });

  useEffect(() => () => cancelarSiHayUno(), []);

  return (
    <div>
      <p>{n}s</p>
      <button onClick={iniciar}>Iniciar</button>
      <button onClick={detener}>Detener</button>
    </div>
  );
}
`,
  },
  hints: [
    "`useRef(null)` te da un objeto que React conserva entre renders; el id va en `ref.current`, y leerlo o escribirlo desde manejadores y efectos está permitido.",
    "La limpieza de un `useEffect` con `[]` corre al desmontar: ahí cancelas lo que siga en marcha.",
    "Actualiza el contador con la forma funcional (`setN((x) => x + 1)`): el intervalo conserva la closure del render en que se creó.",
  ],
};

const refsDom: ExerciseDef = {
  id: "ref-ej-refs-al-dom",
  title: "Enfocar el campo y desplazar al último mensaje",
  language: "tsx",
  concepts: ["react.useref"],
  instructions:
    "El chat del ticket tiene dos botones que no hacen nada. Implementa con refs (sin `document.querySelector` ni `getElementById`: puede haber varios chats en la página): `Enfocar` llama a `focus()` en el `<input>` de ESE chat y `Ir al último` llama a `scrollIntoView()` en el `<li>` del último mensaje de la lista. Para los `<li>` usa una ref callback que guarde cada nodo en un `Map` por id (y lo borre en la limpieza que React 19 permite devolver). Si no hay mensajes, `Ir al último` no hace nada. Simplificación: el sandbox no tiene layout ni foco real (linkedom), así que los tests sustituyen `focus` y `scrollIntoView` por espías y comprueban a qué nodo se llama; en un navegador real esas llamadas sí mueven el foco y el scroll.",
  starter: {
    "/chat.tsx": `type Mensaje = { id: number; texto: string };

export function Chat({ mensajes }: { mensajes: Mensaje[] }) {
  function enfocar() {
    // TODO
  }

  function irAlUltimo() {
    // TODO
  }

  return (
    <div>
      <input aria-label="Mensaje" />
      <button onClick={enfocar}>Enfocar</button>
      <button onClick={irAlUltimo}>Ir al último</button>
      <ul>
        {mensajes.map((m) => (
          <li key={m.id}>{m.texto}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  tests: {
    "/chat.test.tsx": `import { render } from "learnreact/dom";
import { Chat } from "./chat";

const mensajes = [
  { id: 1, texto: "hola" },
  { id: 2, texto: "qué tal" },
  { id: 3, texto: "adiós" },
];

type Espia = { enfocados: string[]; vistos: string[] };

// El mini DOM se instala al primer render: se renderiza algo y después se sustituyen los métodos.
async function prepararDom(): Promise<Espia> {
  await render(<span />);
  const espia: Espia = { enfocados: [], vistos: [] };
  const proto = (globalThis as any).Element.prototype;
  proto.focus = function () {
    espia.enfocados.push(this.getAttribute("aria-label") ?? this.tagName);
  };
  proto.scrollIntoView = function () {
    espia.vistos.push(this.textContent);
  };
  return espia;
}

const boton = (view: { queryAll(s: string): Element[] }, texto: string) =>
  view.queryAll("button").find((b) => b.textContent === texto)!;

test("Enfocar enfoca el input", async () => {
  const espia = await prepararDom();
  const view = await render(<Chat mensajes={mensajes} />);
  await view.click(boton(view, "Enfocar"));
  expect(espia.enfocados).toEqual(["Mensaje"]);
});

test("Ir al último hace scroll al último mensaje", async () => {
  const espia = await prepararDom();
  const view = await render(<Chat mensajes={mensajes} />);
  await view.click(boton(view, "Ir al último"));
  expect(espia.vistos).toEqual(["adiós"]);
});

test("sigue al último mensaje cuando la lista cambia", async () => {
  const espia = await prepararDom();
  const view = await render(<Chat mensajes={mensajes} />);
  await view.rerender(<Chat mensajes={[...mensajes, { id: 4, texto: "nos vemos" }]} />);
  await view.click(boton(view, "Ir al último"));
  expect(espia.vistos).toEqual(["nos vemos"]);
  await view.rerender(<Chat mensajes={mensajes.slice(0, 2)} />);
  await view.click(boton(view, "Ir al último"));
  expect(espia.vistos).toEqual(["nos vemos", "qué tal"]);
});

test("sin mensajes no hay nada que desplazar y no falla", async () => {
  const espia = await prepararDom();
  const view = await render(<Chat mensajes={[]} />);
  await view.click(boton(view, "Ir al último"));
  expect(espia.vistos).toEqual([]);
});

test("con dos chats en la página, cada botón actúa sobre SU chat (refs, no búsquedas globales)", async () => {
  const espia = await prepararDom();
  const a = await render(<Chat mensajes={[{ id: 1, texto: "chat A" }]} />);
  const b = await render(<Chat mensajes={[{ id: 1, texto: "chat B" }]} />);
  await b.click(boton(b, "Ir al último"));
  expect(espia.vistos).toEqual(["chat B"]);
  await a.click(boton(a, "Ir al último"));
  expect(espia.vistos).toEqual(["chat B", "chat A"]);

  const focos: Element[] = [];
  const inputA = a.query("input")!;
  const inputB = b.query("input")!;
  (inputA as any).focus = () => focos.push(inputA);
  (inputB as any).focus = () => focos.push(inputB);
  await b.click(boton(b, "Enfocar"));
  expect(focos).toEqual([inputB]);
});
`,
  },
  solution: {
    "/chat.tsx": `import { useRef } from "react";

type Mensaje = { id: number; texto: string };

export function Chat({ mensajes }: { mensajes: Mensaje[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(new Map<number, HTMLLIElement>());

  function enfocar() {
    inputRef.current?.focus();
  }

  function irAlUltimo() {
    const ultimo = mensajes[mensajes.length - 1];
    if (!ultimo) return;
    itemsRef.current.get(ultimo.id)?.scrollIntoView();
  }

  return (
    <div>
      <input ref={inputRef} aria-label="Mensaje" />
      <button onClick={enfocar}>Enfocar</button>
      <button onClick={irAlUltimo}>Ir al último</button>
      <ul>
        {mensajes.map((m) => (
          <li
            key={m.id}
            ref={(nodo) => {
              const mapa = itemsRef.current;
              if (nodo) mapa.set(m.id, nodo);
              return () => {
                mapa.delete(m.id);
              };
            }}
          >
            {m.texto}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  },
  hints: [
    "Una ref para el input (`useRef(null)` + `ref={inputRef}`) y otra que contenga un `Map` de id a nodo para los elementos de la lista; no puedes llamar a `useRef` dentro de `map`.",
    "En una ref callback recibes el nodo; guárdalo con `mapa.set(id, nodo)` y devuelve una función que haga `mapa.delete(id)`.",
    "Lee las refs dentro de los manejadores, nunca durante el render.",
  ],
};

const tooltip: ExerciseDef = {
  id: "ref-ej-tooltip-layout",
  title: "Tooltip que se mide antes de pintar",
  language: "tsx",
  concepts: ["react.uselayouteffect", "react.useref"],
  instructions:
    "El tooltip del ticket #2207 supone que mide 20 píxeles de alto, y se coloca mal cuando el texto es más largo. Haz que mida su propio elemento con `getBoundingClientRect().height` dentro de un `useLayoutEffect` (con una ref al `<div>`), guarde la altura en estado y se coloque en `data-lado`: `abajo` si la altura medida es mayor que `espacioArriba` y `arriba` en caso contrario (altura inicial 0, o sea `arriba`). Debe volver a medir cuando cambie `texto`, y llamar a `alMedir(altura)` (si existe) cada vez que mida. Pinta `<div role=\"tooltip\" data-lado=\"…\" data-alto=\"…\">{texto}</div>`. Simplificación declarada: el sandbox no tiene layout (linkedom no implementa `getBoundingClientRect`), así que los tests lo sustituyen por una medida simulada de 10 px por carácter; y tampoco hay pintado real, así que el test comprueba un indicio verificable: que la medición ocurre en la fase de layout del commit (antes que el `useLayoutEffect` de un padre y antes que cualquier efecto normal), que es lo que React documenta como previo al repintado.",
  starter: {
    "/tooltip.tsx": `type Props = {
  texto: string;
  espacioArriba: number;
  alMedir?: (alto: number) => void;
};

export function Tooltip({ texto, espacioArriba }: Props) {
  const alto = 20; // suposición: no se mide nada
  const lado = alto > espacioArriba ? "abajo" : "arriba";

  return (
    <div role="tooltip" data-lado={lado} data-alto={alto}>
      {texto}
    </div>
  );
}
`,
  },
  tests: {
    "/tooltip.test.tsx": `import { useEffect, useLayoutEffect } from "react";
import { render } from "learnreact/dom";
import { Tooltip } from "./tooltip";

// El mini DOM no tiene layout: se simula 10 px por carácter (declarado en el enunciado).
async function prepararDom() {
  await render(<span />);
  (globalThis as any).Element.prototype.getBoundingClientRect = function () {
    const height = (this.textContent ?? "").length * 10;
    return { height, width: 100, top: 0, left: 0, right: 100, bottom: height };
  };
}

const tip = (view: { query(s: string): Element | null }) => view.query("[role=tooltip]")!;

test("mide el elemento: 3 caracteres = 30 px, cabe arriba con 35 px libres", async () => {
  await prepararDom();
  const view = await render(<Tooltip texto="abc" espacioArriba={35} />);
  expect(tip(view).getAttribute("data-alto")).toBe("30");
  expect(tip(view).getAttribute("data-lado")).toBe("arriba");
});

test("si no cabe arriba, se coloca abajo", async () => {
  await prepararDom();
  const view = await render(<Tooltip texto="abcd" espacioArriba={35} />);
  expect(tip(view).getAttribute("data-alto")).toBe("40");
  expect(tip(view).getAttribute("data-lado")).toBe("abajo");
});

test("vuelve a medir cuando cambia el texto", async () => {
  await prepararDom();
  const view = await render(<Tooltip texto="abc" espacioArriba={35} />);
  await view.rerender(<Tooltip texto="abcdef" espacioArriba={35} />);
  expect(tip(view).getAttribute("data-alto")).toBe("60");
  expect(tip(view).getAttribute("data-lado")).toBe("abajo");
  await view.rerender(<Tooltip texto="ab" espacioArriba={35} />);
  expect(tip(view).getAttribute("data-alto")).toBe("20");
  expect(tip(view).getAttribute("data-lado")).toBe("arriba");
});

test("alMedir recibe la altura medida, no la inicial", async () => {
  await prepararDom();
  const medidas: number[] = [];
  await render(<Tooltip texto="abcde" espacioArriba={10} alMedir={(a) => medidas.push(a)} />);
  expect(medidas.length).toBeGreaterThan(0);
  expect(medidas.every((m) => m === 50)).toBe(true);
});

test("sin medir al renderizar: el render inicial usa altura 0 (el HTML de servidor no tiene medidas)", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  expect(renderToStaticMarkup(<Tooltip texto="abc" espacioArriba={35} />)).toBe(
    '<div role="tooltip" data-lado="arriba" data-alto="0">abc</div>',
  );
});

test("la medición ocurre en la fase de layout: antes que el layout del padre y que los efectos normales", async () => {
  await prepararDom();
  const log: string[] = [];
  function Sonda() {
    useLayoutEffect(() => {
      log.push("layout del padre");
    });
    useEffect(() => {
      log.push("efecto normal del padre");
    });
    return (
      <div>
        <Tooltip texto="abc" espacioArriba={35} alMedir={(a) => log.push("medido " + a)} />
      </div>
    );
  }
  await render(<Sonda />);
  expect(log[0]).toBe("medido 30");
  expect(log.indexOf("layout del padre")).toBeLessThan(log.indexOf("efecto normal del padre"));
  expect(log.indexOf("medido 30")).toBeLessThan(log.indexOf("layout del padre"));
});
`,
  },
  solution: {
    "/tooltip.tsx": `import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";

type Props = {
  texto: string;
  espacioArriba: number;
  alMedir?: (alto: number) => void;
};

export function Tooltip({ texto, espacioArriba, alMedir }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(0);
  // Avisar no debe volver a medir: es la parte no reactiva del efecto
  const avisar = useEffectEvent((medido: number) => alMedir?.(medido));

  useLayoutEffect(() => {
    const medido = ref.current!.getBoundingClientRect().height;
    setAlto(medido);
    avisar(medido);
  }, [texto]);

  const lado = alto > espacioArriba ? "abajo" : "arriba";

  return (
    <div ref={ref} role="tooltip" data-lado={lado} data-alto={alto}>
      {texto}
    </div>
  );
}
`,
  },
  hints: [
    "Estado `alto` (inicial 0) y una ref al `div`; en el efecto, `ref.current.getBoundingClientRect().height` y `setAlto`.",
    "Cámbialo a `useLayoutEffect`: el test de orden comprueba que la medición va antes que los efectos del padre. Si llamas a `alMedir` desde el efecto sin ponerlo en las dependencias, usa un Effect Event (lección anterior) en vez de `eslint-disable`.",
    "Dependencias `[texto]`: así solo vuelve a medir cuando el contenido cambia.",
  ],
};

const ordenEfectos: ExerciseDef = {
  id: "ref-ej-orden-de-efectos",
  title: "El orden de efectos y limpiezas de un commit",
  language: "ts",
  concepts: ["react.uselayouteffect"],
  instructions:
    "Modelo del orden en que React ejecuta los efectos de UN componente (sin árbol, sin pintado, sin StrictMode). Implementa en `/orden.ts` `simular(renders, { desmontar = true } = {})`. Cada render es una lista de efectos `{ id, tipo: \"layout\" | \"pasivo\", deps? }` (los mismos efectos, en el mismo orden, en cada render; todos devuelven limpieza). Devuelve el registro de eventos como cadenas: `L+id` (setup de un efecto de layout), `L-id` (su limpieza), `E+id` y `E-id` para los pasivos. Reglas: en el primer render se ejecutan todos los setups, primero los de layout y después los pasivos, en orden de declaración. En los renders siguientes solo se ejecutan los efectos cuyas dependencias cambiaron (comparadas una a una con `Object.is`) o que no tienen `deps` (siempre); para ellos el orden es: limpiezas de layout, setups de layout, limpiezas pasivas, setups pasivos. Si `desmontar` es verdadero, al final se ejecutan las limpiezas de todos los efectos del último render: primero las de layout y luego las pasivas. Es una simplificación de lo que hace React; el orden está contrastado con React real.",
  starter: {
    "/orden.ts": `export type Efecto = { id: string; tipo: "layout" | "pasivo"; deps?: readonly unknown[] };

export function simular(renders: readonly (readonly Efecto[])[], { desmontar = true } = {}): string[] {
  void desmontar;
  // Por ahora: solo los setups del primer render, en orden de declaración
  const log: string[] = [];
  for (const efecto of renders[0] ?? []) log.push((efecto.tipo === "layout" ? "L+" : "E+") + efecto.id);
  return log;
}
`,
  },
  tests: {
    "/orden.test.ts": `import { simular, type Efecto } from "./orden";

const L = (id: string, deps?: unknown[]): Efecto => ({ id, tipo: "layout", deps });
const E = (id: string, deps?: unknown[]): Efecto => ({ id, tipo: "pasivo", deps });

test("montaje: primero todos los de layout y luego los pasivos, cada grupo en orden de declaración", () => {
  expect(simular([[E("a", []), L("b", []), E("c", []), L("d", [])]], { desmontar: false })).toEqual([
    "L+b",
    "L+d",
    "E+a",
    "E+c",
  ]);
});

test("desmontar: limpiezas de layout y después las pasivas", () => {
  expect(simular([[E("a", []), L("b", [])]])).toEqual(["L+b", "E+a", "L-b", "E-a"]);
});

test("una dependencia que cambia: limpieza de layout, setup de layout, limpieza pasiva, setup pasivo", () => {
  const log = simular([[L("x", [1]), E("y", [1])], [L("x", [2]), E("y", [2])]], { desmontar: false });
  expect(log).toEqual(["L+x", "E+y", "L-x", "L+x", "E-y", "E+y"]);
});

test("con varios efectos que cambian, todas las limpiezas de un tipo van antes que todos sus setups", () => {
  const log = simular(
    [
      [L("a", [1]), L("b", [1]), E("c", [1]), E("d", [1])],
      [L("a", [2]), L("b", [2]), E("c", [2]), E("d", [2])],
    ],
    { desmontar: false },
  );
  expect(log.slice(4)).toEqual(["L-a", "L-b", "L+a", "L+b", "E-c", "E-d", "E+c", "E+d"]);
});

test("solo se repiten los efectos cuyas dependencias cambian (comparación con Object.is)", () => {
  const log = simular(
    [
      [L("a", [1]), E("b", [1]), E("c", [NaN])],
      [L("a", [1]), E("b", [2]), E("c", [NaN])],
    ],
    { desmontar: false },
  );
  expect(log.slice(3)).toEqual(["E-b", "E+b"]);
});

test("con deps vacías no se repite; sin deps se repite en cada render", () => {
  const log = simular(
    [
      [L("a", []), E("b")],
      [L("a", []), E("b")],
      [L("a", []), E("b")],
    ],
    { desmontar: false },
  );
  expect(log).toEqual(["L+a", "E+b", "E-b", "E+b", "E-b", "E+b"]);
});

test("un efecto de layout que cambia no obliga a repetir los pasivos", () => {
  const log = simular([[L("a", [1]), E("b", [1])], [L("a", [2]), E("b", [1])]]);
  expect(log).toEqual(["L+a", "E+b", "L-a", "L+a", "L-a", "E-b"]);
});

test("las dependencias se comparan elemento a elemento", () => {
  const log = simular([[E("a", [1, 2])], [E("a", [1, 3])], [E("a", [1, 3])]], { desmontar: false });
  expect(log).toEqual(["E+a", "E-a", "E+a"]);
});

test("sin renders no hay nada que registrar", () => {
  expect(simular([])).toEqual([]);
});

test("no hay tipos de efecto mezclados en los identificadores: se registra el id tal cual", () => {
  expect(simular([[E("conectar", [])]], { desmontar: false })).toEqual(["E+conectar"]);
});
`,
  },
  solution: {
    "/orden.ts": `export type Efecto = { id: string; tipo: "layout" | "pasivo"; deps?: readonly unknown[] };

function cambio(antes: Efecto | undefined, ahora: Efecto): boolean {
  if (antes === undefined || antes.deps === undefined || ahora.deps === undefined) return true;
  return ahora.deps.some((d, i) => !Object.is(d, antes.deps![i]));
}

export function simular(renders: readonly (readonly Efecto[])[], { desmontar = true } = {}): string[] {
  const log: string[] = [];
  renders.forEach((efectos, n) => {
    const previos = renders[n - 1];
    const cambiados = efectos.filter((efecto, i) => n === 0 || cambio(previos?.[i], efecto));
    for (const [tipo, prefijo] of [["layout", "L"], ["pasivo", "E"]] as const) {
      const propios = cambiados.filter((e) => e.tipo === tipo);
      if (n > 0) for (const e of propios) log.push(prefijo + "-" + e.id);
      for (const e of propios) log.push(prefijo + "+" + e.id);
    }
  });
  if (desmontar && renders.length > 0) {
    const ultimo = renders[renders.length - 1];
    for (const [tipo, prefijo] of [["layout", "L"], ["pasivo", "E"]] as const) {
      for (const e of ultimo.filter((x) => x.tipo === tipo)) log.push(prefijo + "-" + e.id);
    }
  }
  return log;
}
`,
  },
  hints: [
    "Para cada render calcula los efectos que cambian y trátalos por tipo: primero layout y luego pasivos.",
    "El primer render no tiene limpiezas, solo setups; la comparación con `Object.is` hace que `NaN` no cuente como cambio.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [temporizador, refsDom, tooltip, ordenEfectos];
