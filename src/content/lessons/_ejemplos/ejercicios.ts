import type { ExerciseDef } from "@/content/types";

/**
 * Ejercicios de ejemplo de las tres modalidades del runner (ver «Ejercicios TypeScript y React»
 * en docs/contenido.md). NO están en ninguna lección: solo los importan el test del runner y el
 * validador, para demostrar y proteger cada capacidad.
 */

/** A) TypeScript con tipos borrados: se transpila y se ejecuta. */
export const groupBy: ExerciseDef = {
  id: "ejemplo-ts-group-by",
  title: "groupBy genérico",
  language: "ts",
  concepts: ["ejemplo"],
  instructions: "Implementa groupBy<T, K extends PropertyKey>(items, key) que agrupe por el resultado de key.",
  starter: {
    "/group-by.ts": `export function groupBy<T, K extends PropertyKey>(items: readonly T[], key: (item: T) => K): Record<K, T[]> {
  return {} as Record<K, T[]>;
}
`,
  },
  tests: {
    "/group-by.test.ts": `import { groupBy } from "./group-by";

test("agrupa por la clave calculada", () => {
  const out = groupBy([1, 2, 3, 4, 5], (n) => (n % 2 === 0 ? "par" : "impar"));
  expect(out).toEqual({ impar: [1, 3, 5], par: [2, 4] });
});

test("conserva el orden y admite claves numéricas", () => {
  const out = groupBy(["a", "bb", "cc", "d"], (s) => s.length);
  expect(out).toEqual({ 1: ["a", "d"], 2: ["bb", "cc"] });
});

test("lista vacía", () => {
  expect(groupBy([], () => "x")).toEqual({});
});
`,
  },
  solution: {
    "/group-by.ts": `export function groupBy<T, K extends PropertyKey>(items: readonly T[], key: (item: T) => K): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  for (const item of items) (out[key(item)] ??= []).push(item);
  return out;
}
`,
  },
  hints: ["Usa ??= para crear el array la primera vez."],
};

/** B1) TypeScript con comprobación de tipos: el código debe compilar. */
export const fixTheType: ExerciseDef = {
  id: "ejemplo-ts-compila",
  title: "Arregla el tipo para que compile",
  language: "ts",
  concepts: ["ejemplo"],
  instructions: "Corrige el código para que compile sin errores de tipos.",
  starter: {
    "/usuario.ts": `export interface Usuario {
  id: number;
  nombre: string;
}

export const ana: Usuario = { id: "1", nombre: "Ana" };
`,
  },
  tests: {
    "/usuario.test.ts": `test("compila sin errores de tipos", async () => {
  await expectNoTypeErrors(studentFiles());
});

test("sigue exportando ana con id numérico", async () => {
  const { ana } = await import("./usuario");
  expect(ana.id).toBe(1);
});
`,
  },
  solution: {
    "/usuario.ts": `export interface Usuario {
  id: number;
  nombre: string;
}

export const ana: Usuario = { id: 1, nombre: "Ana" };
`,
  },
  hints: ["El id es un number."],
};

/** B2) TypeScript con comprobación de tipos: el código DEBE dar un error concreto. */
export const mustFail: ExerciseDef = {
  id: "ejemplo-ts-error-esperado",
  title: "Provoca un TS2322",
  language: "ts",
  concepts: ["ejemplo"],
  instructions: "Haz que la asignación sea inválida: debe dar el error TS2322 (tipo no asignable).",
  starter: { "/error.ts": `export const edad: number = 30;\n` },
  tests: {
    "/error.test.ts": `test("el código da TS2322", async () => {
  await expectTypeError(studentFiles(), 2322);
});

test("sigue declarando edad como number", () => {
  expect(studentFiles()["/error.ts"]).toMatch(/edad: number/);
});
`,
  },
  solution: { "/error.ts": `export const edad: number = "treinta";\n` },
  hints: ["Asigna un string a una variable number."],
};

/** C) React: componente con useState (render estático e interactivo) y hook personalizado. */
export const counter: ExerciseDef = {
  id: "ejemplo-tsx-counter",
  title: "Counter y useToggle",
  language: "tsx",
  concepts: ["ejemplo"],
  instructions: "Haz que Counter cuente desde `initial` y que useToggle alterne un booleano.",
  starter: {
    "/counter.tsx": `export function Counter({ initial = 0 }: { initial?: number }) {
  return <button>Contador: 0</button>;
}
`,
    "/use-toggle.ts": `export function useToggle(initial = false) {
  return [initial, () => {}] as const;
}
`,
  },
  tests: {
    "/counter.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render, renderHook } from "learnreact/dom";
import { Counter } from "./counter";
import { useToggle } from "./use-toggle";

test("render inicial (renderToStaticMarkup)", () => {
  expect(renderToStaticMarkup(<Counter initial={5} />)).toBe("<button>Contador: 5</button>");
});

test("incrementa al hacer clic", async () => {
  const view = await render(<Counter />);
  await view.click("button");
  await view.click("button");
  expect(view.text()).toBe("Contador: 2");
});

test("useToggle alterna", async () => {
  const { result, act } = await renderHook(() => useToggle());
  expect(result.current[0]).toBe(false);
  await act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
});
`,
  },
  solution: {
    "/counter.tsx": `import { useState } from "react";

export function Counter({ initial = 0 }: { initial?: number }) {
  const [count, setCount] = useState(initial);
  return <button onClick={() => setCount((c) => c + 1)}>Contador: {count}</button>;
}
`,
    "/use-toggle.ts": `import { useState } from "react";

export function useToggle(initial = false) {
  const [on, setOn] = useState(initial);
  return [on, () => setOn((v) => !v)] as const;
}
`,
  },
  hints: ["useState(initial) y setCount con la forma funcional."],
};

export const exampleExercises: readonly ExerciseDef[] = [groupBy, fixTheType, mustFail, counter];
