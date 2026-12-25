import type { ExerciseDef } from "@/content/types";

const listaProductos: ExerciseDef = {
  id: "eus-lista-productos-handlers",
  title: "Botones que se pulsan solos",
  language: "tsx",
  concepts: ["react.eventos"],
  instructions:
    "En `ListaProductos`, cada fila (`<li>`) llama a `onSeleccionar(id)` al hacer clic en ella, y su botón «Añadir» debe llamar a `onAnadir(id)` sin que la fila se seleccione. Ahora mismo se llama a los callbacks al renderizar en vez de al hacer clic, y pulsar «Añadir» también selecciona la fila. Arréglalo: pasa funciones (no las llames) y usa el evento para detener la propagación. Los callbacks reciben solo el id.",
  starter: {
    "/lista.tsx": `type Producto = { id: number; nombre: string };

export function ListaProductos({
  productos,
  onAnadir,
  onSeleccionar,
}: {
  productos: Producto[];
  onAnadir: (id: number) => void;
  onSeleccionar: (id: number) => void;
}) {
  return (
    <ul>
      {productos.map((p) => (
        <li key={p.id} onClick={onSeleccionar(p.id)}>
          {p.nombre}
          <button onClick={onAnadir(p.id)}>Añadir</button>
        </li>
      ))}
    </ul>
  );
}
`,
  },
  tests: {
    "/lista.test.tsx": `import { render } from "learnreact/dom";
import { ListaProductos } from "./lista";

const productos = [
  { id: 1, nombre: "Libro" },
  { id: 2, nombre: "Taza" },
];

function montar() {
  const anadidos: number[] = [];
  const seleccionados: number[] = [];
  const ui = (
    <ListaProductos
      productos={productos}
      onAnadir={(id) => anadidos.push(id)}
      onSeleccionar={(id) => seleccionados.push(id)}
    />
  );
  return { ui, anadidos, seleccionados };
}

test("no se llama a ningún callback al renderizar", async () => {
  const { ui, anadidos, seleccionados } = montar();
  await render(ui);
  expect(anadidos).toEqual([]);
  expect(seleccionados).toEqual([]);
});

test("pulsar una fila la selecciona", async () => {
  const { ui, anadidos, seleccionados } = montar();
  const view = await render(ui);
  await view.click(view.queryAll("li")[0]);
  expect(seleccionados).toEqual([1]);
  expect(anadidos).toEqual([]);
});

test("pulsar Añadir añade ese producto y no selecciona la fila", async () => {
  const { ui, anadidos, seleccionados } = montar();
  const view = await render(ui);
  await view.click(view.queryAll("li")[1].querySelector("button")!);
  expect(anadidos).toEqual([2]);
  expect(seleccionados).toEqual([]);
});

test("cada clic llama una sola vez", async () => {
  const { ui, anadidos } = montar();
  const view = await render(ui);
  const botones = view.queryAll("button");
  await view.click(botones[0]);
  await view.click(botones[0]);
  expect(anadidos).toEqual([1, 1]);
});
`,
  },
  solution: {
    "/lista.tsx": `type Producto = { id: number; nombre: string };

export function ListaProductos({
  productos,
  onAnadir,
  onSeleccionar,
}: {
  productos: Producto[];
  onAnadir: (id: number) => void;
  onSeleccionar: (id: number) => void;
}) {
  return (
    <ul>
      {productos.map((p) => (
        <li key={p.id} onClick={() => onSeleccionar(p.id)}>
          {p.nombre}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAnadir(p.id);
            }}
          >
            Añadir
          </button>
        </li>
      ))}
    </ul>
  );
}
`,
  },
  hints: [
    "Entre llaves va una función: `() => onSeleccionar(p.id)`, no la llamada `onSeleccionar(p.id)`.",
    "El evento que recibe el handler tiene `stopPropagation()`.",
  ],
};

const contador: ExerciseDef = {
  id: "eus-contador-instantanea",
  title: "El contador que sumaba uno",
  language: "tsx",
  concepts: ["react.usestate"],
  instructions:
    "`Contador({ inicial = 0, paso = 1 })` tiene tres botones: «Sumar» (suma `paso`), «Sumar tres veces» (debe sumar `3 * paso` de golpe) y «Reiniciar» (vuelve a `inicial`). Hoy «Sumar tres veces» solo suma `paso` y «Reiniciar» siempre vuelve a 0. Arréglalo: recuerda que `valor` es una constante de cada render, y que el valor de `inicial` es el que se pasó al montar.",
  starter: {
    "/contador.tsx": `import { useState } from "react";

export function Contador({ inicial = 0, paso = 1 }: { inicial?: number; paso?: number }) {
  const [valor, setValor] = useState(inicial);
  return (
    <div>
      <span className="valor">{valor}</span>
      <button className="sumar" onClick={() => setValor(valor + paso)}>
        Sumar
      </button>
      <button
        className="sumar-tres"
        onClick={() => {
          setValor(valor + paso);
          setValor(valor + paso);
          setValor(valor + paso);
        }}
      >
        Sumar tres veces
      </button>
      <button className="reiniciar" onClick={() => setValor(0)}>
        Reiniciar
      </button>
    </div>
  );
}
`,
  },
  tests: {
    "/contador.test.tsx": `import { render } from "learnreact/dom";
import { Contador } from "./contador";

const valor = (view: { query(s: string): Element | null }) => view.query(".valor")!.textContent;

test("empieza en el valor inicial", async () => {
  const view = await render(<Contador inicial={10} />);
  expect(valor(view)).toBe("10");
});

test("Sumar suma el paso", async () => {
  const view = await render(<Contador inicial={10} paso={2} />);
  await view.click(".sumar");
  await view.click(".sumar");
  expect(valor(view)).toBe("14");
});

test("Sumar tres veces suma tres pasos de una vez", async () => {
  const view = await render(<Contador paso={5} />);
  await view.click(".sumar-tres");
  expect(valor(view)).toBe("15");
  await view.click(".sumar-tres");
  expect(valor(view)).toBe("30");
});

test("Reiniciar vuelve al valor inicial, no a 0", async () => {
  const view = await render(<Contador inicial={7} />);
  await view.click(".sumar");
  await view.click(".sumar");
  await view.click(".reiniciar");
  expect(valor(view)).toBe("7");
});

test("cada contador tiene su propio estado", async () => {
  const view = await render(
    <div>
      <Contador />
      <Contador />
    </div>,
  );
  const [primero, segundo] = view.queryAll(".sumar");
  await view.click(primero);
  await view.click(primero);
  await view.click(segundo);
  expect(view.queryAll(".valor").map((v) => v.textContent)).toEqual(["2", "1"]);
});

test("un inicial nuevo no cambia el estado ya creado", async () => {
  const view = await render(<Contador inicial={5} />);
  await view.click(".sumar");
  await view.rerender(<Contador inicial={99} />);
  expect(valor(view)).toBe("6");
});
`,
  },
  solution: {
    "/contador.tsx": `import { useState } from "react";

export function Contador({ inicial = 0, paso = 1 }: { inicial?: number; paso?: number }) {
  const [valor, setValor] = useState(inicial);
  return (
    <div>
      <span className="valor">{valor}</span>
      <button className="sumar" onClick={() => setValor(valor + paso)}>
        Sumar
      </button>
      <button className="sumar-tres" onClick={() => setValor(valor + 3 * paso)}>
        Sumar tres veces
      </button>
      <button className="reiniciar" onClick={() => setValor(inicial)}>
        Reiniciar
      </button>
    </div>
  );
}
`,
  },
  hints: [
    "Tres setValor(valor + paso) seguidos piden el mismo valor tres veces.",
    "Calcula el valor final de una vez: valor + 3 * paso.",
  ],
};

const pantalla: ExerciseDef = {
  id: "eus-pantalla-fotos",
  title: "Modela las fotos de cada render",
  language: "ts",
  concepts: ["react.usestate"],
  instructions:
    "Simplificación: este ejercicio no usa React, modela solo la idea de «foto». Implementa `crearPantalla(inicial)`, que guarda un número y devuelve `{ renderizar, guardado }`. `renderizar()` devuelve una foto `{ valor, sumar(n) }` donde `valor` es el número guardado en ese instante y no cambia nunca. `sumar(n)` pide guardar `valor + n` (el `valor` de ESA foto, no el guardado actual). `guardado()` devuelve el número guardado en este momento. Así, llamar tres veces a `foto.sumar(1)` solo suma 1 en total, como `setCount(count + 1)` tres veces.",
  starter: {
    "/pantalla.ts": `export type Foto = { readonly valor: number; sumar(n: number): void };

export function crearPantalla(inicial: number) {
  let guardado = inicial;
  return {
    renderizar(): Foto {
      const valor = guardado;
      return {
        valor,
        sumar(n: number) {
          guardado = guardado + n;
        },
      };
    },
    guardado: () => guardado,
  };
}
`,
  },
  tests: {
    "/pantalla.test.ts": `import { crearPantalla } from "./pantalla";

test("la primera foto muestra el valor inicial", () => {
  const p = crearPantalla(4);
  expect(p.renderizar().valor).toBe(4);
  expect(p.guardado()).toBe(4);
});

test("tres sumar(1) de la misma foto suman 1 en total", () => {
  const p = crearPantalla(0);
  const foto = p.renderizar();
  foto.sumar(1);
  foto.sumar(1);
  foto.sumar(1);
  expect(p.guardado()).toBe(1);
});

test("el valor de una foto no cambia; la siguiente foto sí lo ve", () => {
  const p = crearPantalla(0);
  const foto1 = p.renderizar();
  foto1.sumar(5);
  expect(foto1.valor).toBe(0);
  expect(p.renderizar().valor).toBe(5);
});

test("un handler de una foto antigua usa su valor, no el actual", () => {
  const p = crearPantalla(0);
  const foto1 = p.renderizar();
  foto1.sumar(5);
  const foto2 = p.renderizar();
  foto2.sumar(1);
  expect(p.guardado()).toBe(6);
  foto1.sumar(1);
  expect(p.guardado()).toBe(1);
});

test("encadenar fotos acumula", () => {
  const p = crearPantalla(10);
  p.renderizar().sumar(1);
  p.renderizar().sumar(1);
  p.renderizar().sumar(1);
  expect(p.guardado()).toBe(13);
});
`,
  },
  solution: {
    "/pantalla.ts": `export type Foto = { readonly valor: number; sumar(n: number): void };

export function crearPantalla(inicial: number) {
  let guardado = inicial;
  return {
    renderizar(): Foto {
      const valor = guardado;
      return {
        valor,
        sumar(n: number) {
          guardado = valor + n;
        },
      };
    },
    guardado: () => guardado,
  };
}
`,
  },
  hints: ["Dentro de sumar, la variable que debes usar es la constante valor de la foto, no guardado."],
};

export const ejercicios: readonly ExerciseDef[] = [listaProductos, contador, pantalla];
