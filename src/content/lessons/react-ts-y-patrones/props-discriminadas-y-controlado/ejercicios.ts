import type { ExerciseDef } from "@/content/types";

const toastProps: ExerciseDef = {
  id: "rtp-toast-props-discriminadas",
  title: "Un toast que solo puede reintentar si es de error",
  language: "ts",
  concepts: ["reactts.props-discriminadas"],
  instructions:
    "El ticket #1187 también destapó otro componente con el mismo defecto: `Toast` acepta `onRetry` en cualquier tono, y un toast de éxito con \"Reintentar\" llegó a producción. En `/toast.ts` el tipo `ToastProps` es hoy un objeto plano con propiedades opcionales. Conviértelo en una **unión discriminada por `tone`** con exactamente estas tres variantes:\n\n- `tone: \"info\"`: solo `message`. Ni `onRetry` ni `onUndo`.\n- `tone: \"success\"`: `message` y, opcional, `onUndo`. Sin `onRetry`.\n- `tone: \"error\"`: `message` y `onRetry` **obligatorio**. Sin `onUndo`.\n\nDespués implementa `toastActions(props: ToastProps): string[]`, que devuelve `[\"Reintentar\"]` para un toast de error, `[\"Deshacer\"]` para uno de éxito que tenga `onUndo` y `[]` en cualquier otro caso. Sin `any` ni aserciones `as`.\n\nSimplificación: en el sandbox no hay `@types/react`, así que aquí un \"componente\" es una función de props y no se importa nada de React; el mecanismo de tipos (uniones discriminadas, `?: never`, estrechamiento) es exactamente el que usarías con props reales. Los tests usan el compilador real: las combinaciones válidas deben compilar y las inválidas (incluidas las que llegan a través de una variable, donde TypeScript no aplica la comprobación de propiedades sobrantes de un literal) deben dar error.",
  starter: {
    "/toast.ts": `// Hoy el tipo permite combinaciones imposibles (éxito con onRetry, error sin onRetry...).
export type ToastProps = {
  tone: "info" | "success" | "error";
  message: string;
  onRetry?: () => void;
  onUndo?: () => void;
};

export function toastActions(props: ToastProps): string[] {
  void props;
  return [];
}
`,
  },
  tests: {
    "/toast.test.ts": `import { toastActions } from "./toast";

const PRE = 'import type { ToastProps } from "./toast";\\n';

async function compila(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": PRE + cuerpo });
}

async function rechaza(cuerpo: string) {
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": PRE + cuerpo });
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
}

test("toastActions devuelve las acciones de cada tono", () => {
  const f = () => {};
  expect(toastActions({ tone: "error", message: "x", onRetry: f })).toEqual(["Reintentar"]);
  expect(toastActions({ tone: "success", message: "x", onUndo: f })).toEqual(["Deshacer"]);
  expect(toastActions({ tone: "success", message: "x" })).toEqual([]);
  expect(toastActions({ tone: "info", message: "x" })).toEqual([]);
});

test("el archivo compila, sin any ni aserciones", async () => {
  const src = studentFiles()["/toast.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\sas\\s/);
  await expectNoTypeErrors(studentFiles());
});

test("las combinaciones válidas compilan", async () => {
  await compila(\`
const a: ToastProps = { tone: "info", message: "hola" };
const b: ToastProps = { tone: "success", message: "ok" };
const c: ToastProps = { tone: "success", message: "ok", onUndo: () => {} };
const d: ToastProps = { tone: "error", message: "mal", onRetry: () => {} };
\`);
});

test("un error sin onRetry es un error de tipos", async () => {
  await rechaza('const x: ToastProps = { tone: "error", message: "mal" };');
});

test("onRetry solo existe en el tono error", async () => {
  await rechaza('const x: ToastProps = { tone: "info", message: "m", onRetry: () => {} };');
  await rechaza('const x: ToastProps = { tone: "success", message: "m", onRetry: () => {} };');
});

test("onUndo no existe en el tono error ni en info", async () => {
  await rechaza('const x: ToastProps = { tone: "error", message: "m", onRetry: () => {}, onUndo: () => {} };');
  await rechaza('const x: ToastProps = { tone: "info", message: "m", onUndo: () => {} };');
});

test("tonos desconocidos y falta de message son errores", async () => {
  await rechaza('const x: ToastProps = { tone: "warning", message: "m" };');
  await rechaza('const x: ToastProps = { tone: "info" };');
});

test("también se rechaza lo que llega por una variable (no es un literal fresco)", async () => {
  await rechaza(\`
const p = { tone: "info" as const, message: "m", onRetry: () => {} };
const x: ToastProps = p;
\`);
});

test("tampoco entra onUndo por una variable en info o error", async () => {
  await rechaza(\`
const p = { tone: "info" as const, message: "m", onUndo: () => {} };
const x: ToastProps = p;
\`);
  await rechaza(\`
const p = { tone: "error" as const, message: "m", onRetry: () => {}, onUndo: () => {} };
const x: ToastProps = p;
\`);
});

test("el estrechamiento funciona al desestructurar y con p.tone", async () => {
  await compila(\`
export function a({ tone, onRetry }: ToastProps) { if (tone === "error") onRetry(); }
export function b(p: ToastProps) { if (p.tone === "error") p.onRetry(); }
\`);
});
`,
  },
  solution: {
    "/toast.ts": `export type ToastProps =
  | { tone: "info"; message: string; onRetry?: never; onUndo?: never }
  | { tone: "success"; message: string; onUndo?: () => void; onRetry?: never }
  | { tone: "error"; message: string; onRetry: () => void; onUndo?: never };

export function toastActions(props: ToastProps): string[] {
  if (props.tone === "error") return ["Reintentar"];
  if (props.tone === "success" && props.onUndo) return ["Deshacer"];
  return [];
}
`,
  },
  hints: [
    "Cada variante lleva su `tone` como tipo literal. Para prohibir una propiedad en una variante, declárala opcional con tipo `never` (`onRetry?: never`).",
    "Si no escribes `onRetry?: never` en las otras variantes, un objeto que llega por una variable con `onRetry` sí se acepta, y desestructurar `onRetry` da TS2339.",
    "En `toastActions` basta con `props.tone === \"error\"` y `props.tone === \"success\"`: dentro de cada rama el compilador ya conoce las propiedades.",
  ],
};

const distributiveOmit: ExerciseDef = {
  id: "rtp-distributive-omit",
  title: "Omit sin romper la unión",
  language: "ts",
  concepts: ["reactts.props-discriminadas"],
  instructions:
    "Un componente \`FancyButton\` envuelve a \`Button\` y fija el \`className\`, así que sus props son las de \`Button\` sin \`className\`. El equipo escribió \`Omit<ButtonProps, \"className\">\` y de repente \`<FancyButton kind=\"link\" href=\"/\" />\` dejó de compilar. En \`/props.ts\` implementa \`DistributiveOmit<T, K>\`, un \`Omit\` que se aplica **a cada miembro de la unión por separado** y por tanto conserva la discriminación. \`ButtonPropsSinClase\` ya lo usa.\n\nQué se prueba: por qué \`Omit\` colapsa las uniones (solo conserva las claves comunes a todos los miembros) y cómo un tipo condicional distributivo lo arregla. Sin \`any\`. Los tests usan el compilador real: las combinaciones válidas deben compilar y las inválidas dar error, y además \`DistributiveOmit\` debe funcionar con otras uniones y otras claves.\n\nSimplificación: sin \`@types/react\` en el sandbox, \`ButtonProps\` es un tipo de objeto normal en lugar de las props de un componente.",
  starter: {
    "/props.ts": `type Base = { label: string; className: string };

export type ButtonLink = Base & { kind: "link"; href: string };
export type ButtonAction = Base & { kind: "action"; onPress: () => void };
export type ButtonProps = ButtonLink | ButtonAction;

// Omit colapsa la unión: aquí hay que repartirlo entre los miembros.
export type DistributiveOmit<T, K extends PropertyKey> = Omit<T, K>;

export type ButtonPropsSinClase = DistributiveOmit<ButtonProps, "className">;
`,
  },
  tests: {
    "/props.test.ts": `const PRE = 'import type { ButtonPropsSinClase, DistributiveOmit } from "./props";\\n';

async function compila(cuerpo: string) {
  await expectNoTypeErrors({ ...studentFiles(), "/uso.ts": PRE + cuerpo });
}

async function rechaza(cuerpo: string) {
  const d = await diagnostics({ ...studentFiles(), "/uso.ts": PRE + cuerpo });
  expect(d.some((x) => x.file === "/uso.ts")).toBe(true);
}

test("el archivo compila y no usa any", async () => {
  expect(studentFiles()["/props.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
});

test("los dos miembros válidos de ButtonPropsSinClase compilan", async () => {
  await compila(\`
const a: ButtonPropsSinClase = { kind: "link", label: "Ir", href: "/" };
const b: ButtonPropsSinClase = { kind: "action", label: "Ok", onPress: () => {} };
\`);
});

test("la discriminación se conserva: mezclar miembros es un error", async () => {
  await rechaza('const x: ButtonPropsSinClase = { kind: "link", label: "Ir", onPress: () => {} };');
  await rechaza('const x: ButtonPropsSinClase = { kind: "action", label: "Ok", href: "/" };');
  await rechaza('const x: ButtonPropsSinClase = { kind: "action", label: "Ok" };');
});

test("className ya no es una prop válida", async () => {
  await rechaza('const x: ButtonPropsSinClase = { kind: "link", label: "Ir", href: "/", className: "a" };');
});

test("funciona con cualquier unión y con varias claves", async () => {
  await compila(\`
type U = { k: "a"; x: number; z: string; w: boolean } | { k: "b"; y: string; z: string; w: boolean };
const a: DistributiveOmit<U, "z" | "w"> = { k: "a", x: 1 };
const b: DistributiveOmit<U, "z" | "w"> = { k: "b", y: "s" };
\`);
  await rechaza(\`
type U = { k: "a"; x: number; z: string } | { k: "b"; y: string; z: string };
const a: DistributiveOmit<U, "z"> = { k: "b", x: 1 };
\`);
});

test("con un tipo que no es unión se comporta como Omit", async () => {
  await compila(\`
const a: DistributiveOmit<{ a: number; b: string }, "b"> = { a: 1 };
\`);
  await rechaza(\`
const a: DistributiveOmit<{ a: number; b: string }, "b"> = { a: 1, b: "x" };
\`);
});
`,
  },
  solution: {
    "/props.ts": `type Base = { label: string; className: string };

export type ButtonLink = Base & { kind: "link"; href: string };
export type ButtonAction = Base & { kind: "action"; onPress: () => void };
export type ButtonProps = ButtonLink | ButtonAction;

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type ButtonPropsSinClase = DistributiveOmit<ButtonProps, "className">;
`,
  },
  hints: [
    "Un tipo condicional `T extends unknown ? X<T> : never` con `T` desnudo se distribuye sobre cada miembro de una unión.",
    "Dentro de la rama verdadera usa `Omit<T, K>`: ahora `T` es un solo miembro, no la unión entera.",
  ],
};

const useControllableState: ExerciseDef = {
  id: "rtp-use-controllable-state",
  title: "useControllableState: un hook para los dos modos",
  language: "ts",
  concepts: ["patrones.controlado-no-controlado"],
  instructions:
    "Cada componente de la librería de UI repite la misma lógica: si el padre pasa `value`, manda el padre (controlado); si no, el componente guarda su propio estado partiendo de `defaultValue` (no controlado). En `/use-controllable-state.ts` implementa `useControllableState({ value, defaultValue, onChange })`, que devuelve `[valorActual, setValor]`:\n\n- Es **controlado** cuando `value !== undefined`. Entonces `valorActual` es siempre `value` y `setValor(next)` no cambia nada por sí mismo: solo avisa con `onChange(next)`.\n- Si no, es **no controlado**: el hook guarda el estado interno (inicial `defaultValue`), `setValor(next)` lo actualiza y también avisa con `onChange(next)`.\n- En modo controlado el estado interno no se toca: si el padre dejara de pasar `value`, el hook volvería a mostrar `defaultValue`.\n- En ambos modos `onChange` solo se llama si `next` es distinto del valor actual según `Object.is`, y `onChange` es opcional.\n\nSimplificación: el hook no avisa si cambia de modo a mitad de vida ni acepta funciones actualizadoras; las librerías reales (por ejemplo Radix, con su `useControllableState` interno) añaden esos casos.",
  starter: {
    "/use-controllable-state.ts": `import { useState } from "react";

type Options<T> = {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
};

export function useControllableState<T>({ defaultValue }: Options<T>): readonly [T, (next: T) => void] {
  const [inner] = useState(defaultValue);
  return [inner, () => {}] as const;
}
`,
  },
  tests: {
    "/use-controllable-state.test.ts": `import { renderHook } from "learnreact/dom";
import { useControllableState } from "./use-controllable-state";

test("no controlado: parte de defaultValue, set lo cambia y avisa", async () => {
  const calls: number[] = [];
  const { result, act } = await renderHook(() =>
    useControllableState({ defaultValue: 1, onChange: (n: number) => { calls.push(n); } }),
  );
  expect(result.current[0]).toBe(1);
  await act(() => result.current[1](5));
  expect(result.current[0]).toBe(5);
  expect(calls).toEqual([5]);
});

test("no controlado: no avisa si el valor no cambia y onChange es opcional", async () => {
  const calls: number[] = [];
  const a = await renderHook(() =>
    useControllableState({ defaultValue: 3, onChange: (n: number) => { calls.push(n); } }),
  );
  await a.act(() => a.result.current[1](3));
  expect(calls).toEqual([]);
  const b = await renderHook(() => useControllableState({ defaultValue: "a" }));
  await b.act(() => b.result.current[1]("b"));
  expect(b.result.current[0]).toBe("b");
});

test("controlado: devuelve value, ignora defaultValue y set solo avisa", async () => {
  const calls: number[] = [];
  let value = 10;
  const { result, act, rerender } = await renderHook(() =>
    useControllableState({ value, defaultValue: 0, onChange: (n: number) => { calls.push(n); } }),
  );
  expect(result.current[0]).toBe(10);
  await act(() => result.current[1](11));
  expect(result.current[0]).toBe(10);
  expect(calls).toEqual([11]);
  value = 11;
  await rerender();
  expect(result.current[0]).toBe(11);
});

test("controlado: el estado interno no se toca", async () => {
  let value: number | undefined = 10;
  const { result, act, rerender } = await renderHook(() => useControllableState({ value, defaultValue: 0 }));
  await act(() => result.current[1](11));
  value = undefined;
  await rerender();
  expect(result.current[0]).toBe(0);
});

test("controlado: no avisa si next es igual al value", async () => {
  const calls: string[] = [];
  const { result, act } = await renderHook(() =>
    useControllableState({ value: "x", defaultValue: "", onChange: (s: string) => { calls.push(s); } }),
  );
  await act(() => result.current[1]("x"));
  expect(calls).toEqual([]);
});

test("controlado con un valor falsy (0, cadena vacía) sigue siendo controlado", async () => {
  const { result, act } = await renderHook(() => useControllableState({ value: 0, defaultValue: 9 }));
  expect(result.current[0]).toBe(0);
  await act(() => result.current[1](4));
  expect(result.current[0]).toBe(0);
});
`,
  },
  solution: {
    "/use-controllable-state.ts": `import { useState } from "react";

type Options<T> = {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
};

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: Options<T>): readonly [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  function set(next: T) {
    if (Object.is(next, current)) return;
    if (!isControlled) setInner(next);
    onChange?.(next);
  }

  return [current, set] as const;
}
`,
  },
  hints: [
    "El modo se decide con \`value !== undefined\`, no con \`value\` truthy: \`0\` y \`\"\"\` son valores controlados válidos.",
    "Llama siempre a \`useState\`, aunque el componente sea controlado: los hooks no pueden ser condicionales.",
  ],
};

const quantityField: ExerciseDef = {
  id: "rtp-quantity-field",
  title: "QuantityField: el campo de cantidad del ticket, arreglado",
  language: "tsx",
  concepts: ["patrones.controlado-no-controlado"],
  instructions:
    "Vuelves al ticket #1187. En `/quantity-field.tsx` tienes `QuantityField`, que hoy ignora `value`: por eso el carrito no podía gobernarlo. Haz que funcione en los dos modos usando el hook `useControllableState` que ya tienes (`/use-controllable-state.ts`, no lo cambies).\n\nProps: `value?: number`, `defaultValue?: number` (por defecto 1), `onChange?: (n: number) => void`, `min` (1) y `max` (99). Renderiza un `div` con un botón `aria-label=\"Menos\"`, un `input` con `aria-label=\"Cantidad\"` y un botón `aria-label=\"Más\"`. Los botones suman o restan 1 sin salirse de `[min, max]` y se deshabilitan en los límites. En el `input`, un texto que sea un entero se acota a `[min, max]` y se aplica; cualquier otro texto (vacío, `abc`, `2.5`) se ignora. El valor mostrado es siempre el del hook.\n\nEn TypeScript real las props serían una unión discriminada (`value` + `onChange` obligatorio, o `defaultValue`); aquí los `.tsx` no se tipan en el sandbox, y los tests comprueban el comportamiento.",
  starter: {
    "/use-controllable-state.ts": `import { useState } from "react";

type Options<T> = {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
};

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: Options<T>): readonly [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  function set(next: T) {
    if (Object.is(next, current)) return;
    if (!isControlled) setInner(next);
    onChange?.(next);
  }

  return [current, set] as const;
}
`,
    "/quantity-field.tsx": `import { useState } from "react";

type Props = {
  value?: number;
  defaultValue?: number;
  onChange?: (n: number) => void;
  min?: number;
  max?: number;
};

// Hoy ignora \`value\` y \`onChange\`: el carrito no puede gobernarlo.
export function QuantityField({ defaultValue = 1, min = 1, max = 99 }: Props) {
  const [n, setN] = useState(defaultValue);
  const clamp = (x: number) => Math.min(max, Math.max(min, x));
  return (
    <div>
      <button type="button" aria-label="Menos" disabled={n <= min} onClick={() => setN(clamp(n - 1))}>−</button>
      <input aria-label="Cantidad" inputMode="numeric" value={String(n)} onChange={() => {}} />
      <button type="button" aria-label="Más" disabled={n >= max} onClick={() => setN(clamp(n + 1))}>+</button>
    </div>
  );
}
`,
  },
  tests: {
    "/quantity-field.test.tsx": `import { useState } from "react";
import { render } from "learnreact/dom";
import { QuantityField } from "./quantity-field";

const MENOS = 'button[aria-label="Menos"]';
const MAS = 'button[aria-label="Más"]';
const INPUT = "input";

test("no controlado: parte de defaultValue, avisa y se actualiza", async () => {
  const calls: number[] = [];
  const view = await render(<QuantityField defaultValue={3} onChange={(n: number) => { calls.push(n); }} />);
  expect(view.value(INPUT)).toBe("3");
  await view.click(MAS);
  expect(view.value(INPUT)).toBe("4");
  await view.click(MENOS);
  await view.click(MENOS);
  expect(view.value(INPUT)).toBe("2");
  expect(calls).toEqual([4, 3, 2]);
});

test("por defecto vale 1 y funciona sin onChange", async () => {
  const view = await render(<QuantityField />);
  expect(view.value(INPUT)).toBe("1");
  await view.click(MAS);
  expect(view.value(INPUT)).toBe("2");
});

test("controlado: muestra value y, si el padre no lo cambia, no cambia", async () => {
  const calls: number[] = [];
  const view = await render(<QuantityField value={5} onChange={(n: number) => { calls.push(n); }} />);
  expect(view.value(INPUT)).toBe("5");
  await view.click(MAS);
  expect(view.value(INPUT)).toBe("5");
  expect(calls).toEqual([6]);
});

test("controlado: sigue al padre cuando este guarda el valor", async () => {
  function Padre() {
    const [n, setN] = useState(2);
    return (
      <>
        <QuantityField value={n} onChange={setN} />
        <p>En el carrito: {n}</p>
      </>
    );
  }
  const view = await render(<Padre />);
  await view.click(MAS);
  await view.click(MAS);
  expect(view.value(INPUT)).toBe("4");
  expect(view.text()).toContain("En el carrito: 4");
});

test("controlado: una nueva prop value cambia lo mostrado", async () => {
  const view = await render(<QuantityField value={5} onChange={() => {}} />);
  await view.rerender(<QuantityField value={9} onChange={() => {}} />);
  expect(view.value(INPUT)).toBe("9");
});

test("los límites min y max deshabilitan los botones", async () => {
  const view = await render(<QuantityField defaultValue={3} min={2} max={3} />);
  expect(view.query(MAS)?.hasAttribute("disabled")).toBe(true);
  await view.click(MENOS);
  expect(view.value(INPUT)).toBe("2");
  expect(view.query(MENOS)?.hasAttribute("disabled")).toBe(true);
});

test("escribir: un entero se aplica acotado y el resto se ignora", async () => {
  const calls: number[] = [];
  const view = await render(<QuantityField defaultValue={2} max={10} onChange={(n: number) => { calls.push(n); }} />);
  await view.type(INPUT, "7");
  expect(view.value(INPUT)).toBe("7");
  await view.type(INPUT, "abc");
  expect(view.value(INPUT)).toBe("7");
  await view.type(INPUT, "");
  expect(view.value(INPUT)).toBe("7");
  await view.type(INPUT, "2.5");
  expect(view.value(INPUT)).toBe("7");
  await view.type(INPUT, "50");
  expect(view.value(INPUT)).toBe("10");
  expect(calls).toEqual([7, 10]);
});
`,
  },
  solution: {
    "/use-controllable-state.ts": `import { useState } from "react";

type Options<T> = {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
};

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: Options<T>): readonly [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  function set(next: T) {
    if (Object.is(next, current)) return;
    if (!isControlled) setInner(next);
    onChange?.(next);
  }

  return [current, set] as const;
}
`,
    "/quantity-field.tsx": `import { useControllableState } from "./use-controllable-state";

type Props = {
  value?: number;
  defaultValue?: number;
  onChange?: (n: number) => void;
  min?: number;
  max?: number;
};

export function QuantityField({ value, defaultValue = 1, onChange, min = 1, max = 99 }: Props) {
  const [n, setN] = useControllableState({ value, defaultValue, onChange });
  const clamp = (x: number) => Math.min(max, Math.max(min, x));
  return (
    <div>
      <button type="button" aria-label="Menos" disabled={n <= min} onClick={() => setN(clamp(n - 1))}>−</button>
      <input
        aria-label="Cantidad"
        inputMode="numeric"
        value={String(n)}
        onChange={(e) => {
          const text = e.target.value.trim();
          const parsed = Number(text);
          if (text !== "" && Number.isInteger(parsed)) setN(clamp(parsed));
        }}
      />
      <button type="button" aria-label="Más" disabled={n >= max} onClick={() => setN(clamp(n + 1))}>+</button>
    </div>
  );
}
`,
  },
  hints: [
    "Delega todo en el hook: \`const [n, setN] = useControllableState({ value, defaultValue, onChange })\`.",
    "En el \`input\`, el \`onChange\` solo llama a \`setN\` si el texto es un entero; si lo ignoras, React restaura el valor del hook en el DOM.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [toastProps, distributiveOmit, useControllableState, quantityField];
