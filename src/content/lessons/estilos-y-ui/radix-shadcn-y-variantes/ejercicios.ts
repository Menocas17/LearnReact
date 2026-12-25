import type { ExerciseDef } from "@/content/types";

/**
 * Los ejercicios modelan con código propio el comportamiento de Radix (Slot/asChild y el foco de un
 * diálogo), de class-variance-authority, clsx y tailwind-merge, porque esas librerías no están en el
 * sandbox del runner. Los resultados esperados de los tests están comprobados ejecutando las
 * librerías reales (clsx 2.1.1, class-variance-authority 0.7.1, tailwind-merge 3.7.x,
 * @radix-ui/react-slot 1.5.4 y @radix-ui/react-dialog 1.3.6).
 */

const slot: ExerciseDef = {
  id: "ui-radix-slot-aschild",
  title: "Slot y asChild: fusionar props con el hijo",
  language: "tsx",
  concepts: ["ui.radix-shadcn"],
  instructions:
    "Modelas el mecanismo de `asChild` de Radix (simplificado: sin refs ni `Slottable`). Implementa en /slot.tsx: (1) `mergeProps(slotProps, childProps)`: las claves de ambos se combinan y, en los conflictos, gana el hijo, salvo que: `className` se concatena (primero la del slot, separadas por un espacio, sin dejar espacios si falta una), `style` se mezcla (el hijo gana en cada propiedad) y los manejadores `on*` (nombre que empieza por `on` y mayúscula) se encadenan: si están en los dos, se llama primero al del hijo y luego al del slot y se devuelve el resultado del hijo; si solo está en el slot, se conserva. (2) `Slot({ children, ...slotProps })`: exige exactamente un elemento React como hijo (si no, lanza un error) y lo devuelve clonado con las props fusionadas. `Boton` ya está escrito: con `asChild` usa `Slot` en lugar de `<button>`.",
  starter: {
    "/slot.tsx": `import { Children, cloneElement } from "react";

export function mergeProps(slotProps, childProps) {
  // TODO: className se concatena, style se mezcla y los manejadores on* se encadenan
  return { ...slotProps, ...childProps };
}

export function Slot({ children, ...slotProps }) {
  // TODO: exigir un único elemento hijo y devolverlo clonado con las props fusionadas
  return children;
}

export function Boton({ asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className="btn" {...props} />;
}
`,
  },
  tests: {
    "/slot.test.tsx": `import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { mergeProps, Slot, Boton } from "./slot";

describe("mergeProps", () => {
  test("className se concatena, primero la del slot", () => {
    expect(mergeProps({ className: "boton" }, { className: "enlace" }).className).toBe("boton enlace");
    expect(mergeProps({ className: "boton" }, { className: "" }).className).toBe("boton");
    expect(mergeProps({ className: "boton" }, {}).className).toBe("boton");
    expect(mergeProps({}, { className: "enlace" }).className).toBe("enlace");
  });

  test("style se mezcla y el hijo gana en los conflictos", () => {
    const style = mergeProps({ style: { color: "red", margin: "4px" } }, { style: { color: "blue" } }).style;
    expect(style).toEqual({ color: "blue", margin: "4px" });
    expect(mergeProps({ style: { color: "red" } }, {}).style).toEqual({ color: "red" });
  });

  test("el resto de props: gana el hijo y se conservan las del slot", () => {
    const props = mergeProps({ title: "slot", id: "x", "aria-expanded": "false" }, { title: "hijo", href: "/a" });
    expect(props).toEqual({ title: "hijo", id: "x", "aria-expanded": "false", href: "/a" });
  });

  test("los manejadores se encadenan: primero el hijo, luego el slot", () => {
    const log: string[] = [];
    const props = mergeProps(
      { onClick: () => { log.push("slot"); return "del slot"; } },
      { onClick: () => { log.push("hijo"); return "del hijo"; } },
    );
    expect(props.onClick()).toBe("del hijo");
    expect(log).toEqual(["hijo", "slot"]);
  });

  test("si solo uno tiene el manejador, se conserva", () => {
    const log: string[] = [];
    const soloSlot = mergeProps({ onClick: () => log.push("slot") }, { title: "t" });
    soloSlot.onClick();
    const soloHijo = mergeProps({}, { onClick: () => log.push("hijo") });
    soloHijo.onClick();
    expect(log).toEqual(["slot", "hijo"]);
  });

  test("no modifica los objetos de entrada", () => {
    const slotProps = { className: "a", style: { color: "red" } };
    const childProps = { className: "b", style: { margin: "1px" } };
    mergeProps(slotProps, childProps);
    expect(slotProps).toEqual({ className: "a", style: { color: "red" } });
    expect(childProps).toEqual({ className: "b", style: { margin: "1px" } });
  });
});

describe("Slot", () => {
  test("renderiza el hijo con las props fusionadas", () => {
    const html = renderToStaticMarkup(
      <Slot className="a" id="x" title="slot">
        <a href="/y" className="b" title="hijo">hola</a>
      </Slot>,
    );
    expect(html.startsWith("<a ")).toBe(true);
    expect(html).toContain('href="/y"');
    expect(html).toContain('class="a b"');
    expect(html).toContain('id="x"');
    expect(html).toContain('title="hijo"');
    expect(html.endsWith(">hola</a>")).toBe(true);
  });

  test("exige un único elemento hijo", () => {
    expect(() => renderToStaticMarkup(<Slot><a>1</a><b>2</b></Slot>)).toThrow();
    expect(() => renderToStaticMarkup(<Slot>solo texto</Slot>)).toThrow();
  });
});

describe("Boton con asChild", () => {
  test("sin asChild renderiza un button", () => {
    expect(renderToStaticMarkup(<Boton>Hola</Boton>)).toBe('<button class="btn">Hola</button>');
  });

  test("con asChild el hijo pasa a ser el elemento y recibe las props", () => {
    const html = renderToStaticMarkup(
      <Boton asChild title="ayuda"><a href="/ir">Ir</a></Boton>,
    );
    expect(html).not.toContain("<button");
    expect(html.startsWith("<a ")).toBe(true);
    expect(html).toContain('href="/ir"');
    expect(html).toContain('class="btn"');
    expect(html).toContain('title="ayuda"');
  });

  test("los clics llegan primero al manejador del hijo y luego al del boton", async () => {
    const log: string[] = [];
    const view = await render(
      <Boton asChild onClick={() => log.push("boton")}>
        <a onClick={() => log.push("hijo")}>Ir</a>
      </Boton>,
    );
    await view.click("a");
    expect(log).toEqual(["hijo", "boton"]);
  });
});
`,
  },
  solution: {
    "/slot.tsx": `import { Children, cloneElement } from "react";

export function mergeProps(slotProps, childProps) {
  const merged = { ...childProps };
  for (const name of Object.keys(childProps)) {
    const delSlot = slotProps[name];
    const delHijo = childProps[name];
    if (/^on[A-Z]/.test(name)) {
      if (delSlot && delHijo) {
        merged[name] = (...args) => {
          const resultado = delHijo(...args);
          delSlot(...args);
          return resultado;
        };
      } else if (delSlot) {
        merged[name] = delSlot;
      }
    } else if (name === "style") {
      merged[name] = { ...delSlot, ...delHijo };
    } else if (name === "className") {
      merged[name] = [delSlot, delHijo].filter(Boolean).join(" ");
    }
  }
  return { ...slotProps, ...merged };
}

export function Slot({ children, ...slotProps }) {
  const hijo = Children.only(children);
  return cloneElement(hijo, mergeProps(slotProps, hijo.props));
}

export function Boton({ asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className="btn" {...props} />;
}
`,
  },
  hints: [
    "Recorre las claves de childProps: solo ahí hay conflicto. Las claves que solo tiene el slot se conservan al hacer { ...slotProps, ...merged }.",
    "Para className: [delSlot, delHijo].filter(Boolean).join(' ') evita espacios sobrantes.",
    "React.Children.only lanza un error si no recibe un único elemento React; cloneElement(hijo, props) crea el hijo con las props fusionadas.",
  ],
};

const dialogo: ExerciseDef = {
  id: "ui-radix-dialogo-foco",
  title: "El foco de un diálogo modal",
  language: "ts",
  concepts: ["ui.radix-shadcn"],
  instructions:
    "Modelas (simplificado, sin DOM) lo que una primitiva como Radix Dialog hace por ti. Implementa `crearDialogo(focusables, disparador = \"disparador\")`, donde `focusables` son los ids de los elementos enfocables del contenido, en orden de tabulación, y `disparador` el id del botón que lo abre. Devuelve un objeto con: `abierto` (booleano, solo lectura) y `foco` (id del elemento con el foco, o `null`; al empezar vale el id del disparador); `abrir()` (si ya estaba abierto no hace nada): lo abre y mueve el foco al primer elemento enfocable (`null` si no hay ninguno; es una decisión de este modelo); `cerrar()`: lo cierra y devuelve el foco al disparador; `pulsar(tecla)` con `\"Tab\"`, `\"Shift+Tab\"` o `\"Escape\"`: con el diálogo cerrado no hace nada; abierto, Tab y Shift+Tab mueven el foco al siguiente o al anterior dando la vuelta al llegar al final o al principio (el foco queda atrapado dentro), y Escape cierra y devuelve el foco al disparador; y `propsDisparador(idContenido)`, que devuelve las props de accesibilidad del disparador: `aria-haspopup` siempre `\"dialog\"`, `aria-expanded` como cadena (`\"true\"` o `\"false\"`), `data-state` (`\"open\"` o `\"closed\"`) y, solo si está abierto, `aria-controls` con el id del contenido (cerrado, la propiedad no debe existir).",
  starter: {
    "/dialogo.ts": `export type Tecla = "Tab" | "Shift+Tab" | "Escape";

export function crearDialogo(focusables: readonly string[], disparador = "disparador") {
  return {
    abierto: false,
    foco: disparador as string | null,
    abrir() {},
    cerrar() {},
    pulsar(tecla: Tecla) {},
    propsDisparador(idContenido: string): Record<string, string> {
      return {};
    },
  };
}
`,
  },
  tests: {
    "/dialogo.test.ts": `import { crearDialogo } from "./dialogo";

const crear = () => crearDialogo(["titulo", "campo", "guardar"], "boton-abrir");

describe("abrir y cerrar", () => {
  test("empieza cerrado con el foco en el disparador", () => {
    const d = crear();
    expect(d.abierto).toBe(false);
    expect(d.foco).toBe("boton-abrir");
  });

  test("al abrir, el foco va al primer elemento enfocable", () => {
    const d = crear();
    d.abrir();
    expect(d.abierto).toBe(true);
    expect(d.foco).toBe("titulo");
  });

  test("abrir un diálogo ya abierto no mueve el foco", () => {
    const d = crear();
    d.abrir();
    d.pulsar("Tab");
    d.abrir();
    expect(d.foco).toBe("campo");
  });

  test("cerrar devuelve el foco al disparador", () => {
    const d = crear();
    d.abrir();
    d.pulsar("Tab");
    d.cerrar();
    expect(d.abierto).toBe(false);
    expect(d.foco).toBe("boton-abrir");
  });

  test("sin elementos enfocables el foco queda en null", () => {
    const d = crearDialogo([]);
    d.abrir();
    expect(d.foco).toBeNull();
    d.pulsar("Tab");
    d.pulsar("Shift+Tab");
    expect(d.foco).toBeNull();
    d.cerrar();
    expect(d.foco).toBe("disparador");
  });
});

describe("teclado", () => {
  test("Tab recorre los elementos y da la vuelta (el foco no sale)", () => {
    const d = crear();
    d.abrir();
    const recorrido = [d.foco];
    for (let i = 0; i < 4; i++) {
      d.pulsar("Tab");
      recorrido.push(d.foco);
    }
    expect(recorrido).toEqual(["titulo", "campo", "guardar", "titulo", "campo"]);
  });

  test("Shift+Tab va hacia atrás y da la vuelta", () => {
    const d = crear();
    d.abrir();
    d.pulsar("Shift+Tab");
    expect(d.foco).toBe("guardar");
    d.pulsar("Shift+Tab");
    expect(d.foco).toBe("campo");
  });

  test("Escape cierra y devuelve el foco al disparador", () => {
    const d = crear();
    d.abrir();
    d.pulsar("Tab");
    d.pulsar("Escape");
    expect(d.abierto).toBe(false);
    expect(d.foco).toBe("boton-abrir");
  });

  test("con el diálogo cerrado las teclas no hacen nada", () => {
    const d = crear();
    d.pulsar("Tab");
    d.pulsar("Escape");
    expect(d.abierto).toBe(false);
    expect(d.foco).toBe("boton-abrir");
  });
});

describe("propsDisparador", () => {
  test("cerrado: sin aria-controls", () => {
    const props = crear().propsDisparador("contenido-1");
    expect(props).toEqual({ "aria-haspopup": "dialog", "aria-expanded": "false", "data-state": "closed" });
    expect(props).not.toHaveProperty("aria-controls");
  });

  test("abierto: aria-expanded true y aria-controls apunta al contenido", () => {
    const d = crear();
    d.abrir();
    expect(d.propsDisparador("contenido-1")).toEqual({
      "aria-haspopup": "dialog",
      "aria-expanded": "true",
      "aria-controls": "contenido-1",
      "data-state": "open",
    });
  });

  test("tras cerrar vuelve a no tener aria-controls", () => {
    const d = crear();
    d.abrir();
    d.cerrar();
    expect(d.propsDisparador("x")).not.toHaveProperty("aria-controls");
  });
});
`,
  },
  solution: {
    "/dialogo.ts": `export type Tecla = "Tab" | "Shift+Tab" | "Escape";

export function crearDialogo(focusables: readonly string[], disparador = "disparador") {
  let abierto = false;
  let foco: string | null = disparador;

  function abrir() {
    if (abierto) return;
    abierto = true;
    foco = focusables[0] ?? null;
  }

  function cerrar() {
    abierto = false;
    foco = disparador;
  }

  function mover(paso: 1 | -1) {
    const n = focusables.length;
    if (n === 0) return;
    const i = foco === null ? -1 : focusables.indexOf(foco);
    const siguiente = i === -1 ? (paso === 1 ? 0 : n - 1) : (i + paso + n) % n;
    foco = focusables[siguiente];
  }

  function pulsar(tecla: Tecla) {
    if (!abierto) return;
    if (tecla === "Escape") cerrar();
    else mover(tecla === "Tab" ? 1 : -1);
  }

  function propsDisparador(idContenido: string): Record<string, string> {
    const props: Record<string, string> = {
      "aria-haspopup": "dialog",
      "aria-expanded": String(abierto),
      "data-state": abierto ? "open" : "closed",
    };
    if (abierto) props["aria-controls"] = idContenido;
    return props;
  }

  return {
    get abierto() {
      return abierto;
    },
    get foco() {
      return foco;
    },
    abrir,
    cerrar,
    pulsar,
    propsDisparador,
  };
}
`,
  },
  hints: [
    "Guarda el estado en variables del cierre y expón abierto y foco con getters, para que siempre devuelvan el valor actual.",
    "Para dar la vuelta usa el resto: (i + paso + n) % n, que también cubre ir hacia atrás desde 0.",
    "Con focusables vacío no hay a dónde mover el foco: comprueba la longitud antes de hacer el módulo (dividir por 0 daría NaN).",
  ],
};

const cva: ExerciseDef = {
  id: "ui-cva-clsx-modelo",
  title: "Modela clsx y cva",
  language: "ts",
  concepts: ["ui.variantes"],
  instructions:
    "Modelas (simplificado) dos librerías: (1) `cx(...entradas)`, como clsx: devuelve las clases unidas con un espacio. Una cadena no vacía se incluye tal cual; un número solo si es verdadero (`1` entra, `0` y `NaN` no); un array se aplana recursivamente; un objeto aporta las claves con valor verdadero (un array vacío cuenta como verdadero); `false`, `true`, `null`, `undefined` y `\"\"` se descartan. (2) `cva(base, config?)`, como class-variance-authority: devuelve una función `(props?) => string` con `config = { variants, defaultVariants, compoundVariants }`. El resultado es `cx(base, clases de cada variante en el orden de config.variants, clases de las compuestas que se cumplen, props.class, props.className)`. Para cada variante: si la prop es `null`, no aporta clases (ni siquiera la de por defecto); si no, la clave es la prop o, si es `undefined`, el valor por defecto; los booleanos se convierten en las claves \"true\"/\"false\" (y `0` en \"0\"); una clave que no existe no aporta nada. Una compuesta (`{ ...condiciones, class | className }`) se aplica si cada condición coincide con el valor efectivo de esa variante (la prop, o el valor por defecto si es `undefined`; `null` cuenta como `null`); una condición puede ser un array de valores admitidos.",
  starter: {
    "/cva.ts": `export function cx(...entradas: unknown[]): string {
  return entradas.filter(Boolean).join(" ");
}

export function cva(base: unknown, config: any = {}) {
  return (props: Record<string, any> = {}): string => cx(base);
}
`,
  },
  tests: {
    "/cva.test.ts": `import { cx, cva } from "./cva";

describe("cx (clsx)", () => {
  test("cadenas y valores falsos", () => {
    expect(cx("a", false && "b", null, undefined, 0, "", "c")).toBe("a c");
    expect(cx()).toBe("");
    expect(cx(true, false, null)).toBe("");
  });

  test("objetos: claves con valor verdadero", () => {
    expect(cx({ a: true, b: false, c: 1, d: 0, e: "x" })).toBe("a c e");
    expect(cx({ x: [] })).toBe("x");
  });

  test("arrays anidados", () => {
    expect(cx(["a", ["b", { c: true }]], "d")).toBe("a b c d");
  });

  test("números: solo los verdaderos", () => {
    expect(cx(0, NaN, true, 1, "x")).toBe("1 x");
  });

  test("no resuelve conflictos: concatena", () => {
    expect(cx("p-2", "p-4")).toBe("p-2 p-4");
  });
});

describe("cva", () => {
  const boton = cva("base", {
    variants: {
      intent: { primary: "bg-blue-500 text-white", secondary: "bg-white" },
      size: { sm: "text-sm px-2", md: "text-base px-4" },
      disabled: { true: "opacity-50", false: null },
    },
    compoundVariants: [
      { intent: "primary", size: "md", class: "uppercase" },
      { intent: ["primary", "secondary"], disabled: true, class: "cursor-not-allowed" },
    ],
    defaultVariants: { intent: "primary", size: "md" },
  });

  test("sin props usa los valores por defecto y las compuestas que se cumplen", () => {
    expect(boton()).toBe("base bg-blue-500 text-white text-base px-4 uppercase");
  });

  test("una prop explícita sustituye al valor por defecto", () => {
    expect(boton({ intent: "secondary" })).toBe("base bg-white text-base px-4");
    expect(boton({ size: "sm" })).toBe("base bg-blue-500 text-white text-sm px-2");
  });

  test("las variantes booleanas y las compuestas con array", () => {
    expect(boton({ disabled: true })).toBe(
      "base bg-blue-500 text-white text-base px-4 opacity-50 uppercase cursor-not-allowed",
    );
    expect(boton({ intent: "secondary", disabled: true })).toBe(
      "base bg-white text-base px-4 opacity-50 cursor-not-allowed",
    );
    expect(boton({ disabled: false })).toBe("base bg-blue-500 text-white text-base px-4 uppercase");
  });

  test("undefined usa el valor por defecto; null lo desactiva", () => {
    expect(boton({ intent: undefined })).toBe("base bg-blue-500 text-white text-base px-4 uppercase");
    expect(boton({ intent: null })).toBe("base text-base px-4");
  });

  test("un valor inexistente no aporta clases ni cae al valor por defecto", () => {
    expect(boton({ size: "xl" })).toBe("base bg-blue-500 text-white");
  });

  test("class y className se añaden al final y no se fusionan", () => {
    expect(boton({ class: "extra" })).toBe("base bg-blue-500 text-white text-base px-4 uppercase extra");
    expect(boton({ className: "extra2" })).toBe("base bg-blue-500 text-white text-base px-4 uppercase extra2");
    expect(boton({ size: "sm", class: "px-8" })).toBe("base bg-blue-500 text-white text-sm px-2 px-8");
  });

  test("sin configuración devuelve la base", () => {
    expect(cva("solo-base")()).toBe("solo-base");
    expect(cva(["a", "b"])()).toBe("a b");
  });

  test("sin valores por defecto, una variante no indicada no aporta clases", () => {
    const v = cva("b", { variants: { v: { a: "A", b: "B" } } });
    expect(v()).toBe("b");
    expect(v({ v: "a" })).toBe("b A");
    expect(v({ v: null })).toBe("b");
  });

  test("la configuración no se muta entre llamadas", () => {
    boton({ intent: null, size: "sm" });
    expect(boton()).toBe("base bg-blue-500 text-white text-base px-4 uppercase");
  });
});
`,
  },
  solution: {
    "/cva.ts": `export function cx(...entradas: unknown[]): string {
  const clases: string[] = [];
  const recorrer = (entrada: unknown) => {
    if (!entrada) return;
    if (typeof entrada === "string") clases.push(entrada);
    else if (typeof entrada === "number") clases.push(String(entrada));
    else if (Array.isArray(entrada)) entrada.forEach(recorrer);
    else if (typeof entrada === "object") {
      for (const [clave, valor] of Object.entries(entrada)) if (valor) clases.push(clave);
    }
  };
  entradas.forEach(recorrer);
  return clases.join(" ");
}

const aClave = (valor: unknown) => (typeof valor === "boolean" ? String(valor) : valor === 0 ? "0" : valor);

export function cva(base: unknown, config: any = {}) {
  const { variants = {}, defaultVariants = {}, compoundVariants = [] } = config;
  return (props: Record<string, any> = {}): string => {
    const delasVariantes = Object.keys(variants).map((nombre) => {
      const dado = props[nombre];
      if (dado === null) return null;
      const clave = aClave(dado) || aClave(defaultVariants[nombre]);
      return variants[nombre][clave as string];
    });
    const efectivos: Record<string, unknown> = { ...defaultVariants };
    for (const [nombre, valor] of Object.entries(props)) if (valor !== undefined) efectivos[nombre] = valor;
    const compuestas = compoundVariants.map((compuesta: any) => {
      const { class: clase, className, ...condiciones } = compuesta;
      const cumple = Object.entries(condiciones).every(([nombre, esperado]) =>
        Array.isArray(esperado) ? esperado.includes(efectivos[nombre]) : efectivos[nombre] === esperado,
      );
      return cumple ? [clase, className] : null;
    });
    return cx(base, delasVariantes, compuestas, props.class, props.className);
  };
}
`,
  },
  hints: [
    "En cx, un array vacío es verdadero: comprueba la 'verdad' del valor, no su contenido.",
    "El valor efectivo de una variante para las compuestas es { ...defaultVariants, ...props sin los undefined }: así null sobrescribe al valor por defecto y undefined no.",
    "Si la prop es null devuelve null para esa variante antes de mirar el valor por defecto.",
  ],
};

const merge: ExerciseDef = {
  id: "ui-tailwind-merge-modelo",
  title: "Modela tailwind-merge",
  language: "ts",
  concepts: ["ui.variantes"],
  instructions:
    "Modelas (muy simplificado) `twMerge`. Implementa `twMergeLite(...entradas)`: cada entrada es una cadena de clases o un valor falso (se ignoran los falsos). Separa las clases por espacios en blanco y recorre la lista DE DERECHA A IZQUIERDA. De cada clase, el prefijo de modificadores es todo lo que hay hasta el último `:` (p. ej. `hover:`, `dark:`, vacío si no hay) y el resto es la utilidad. Solo se reconocen estos grupos: `p`, `px`, `py`, `pt`, `pr`, `pb`, `pl` (utilidad `p-algo`, etc.), `bg` (`bg-white`, `bg-black`, `bg-transparent`, `bg-<nombre>-<número de 2 o 3 cifras>` o un valor arbitrario `bg-[...]`), `text-size` (`text-` con xs, sm, base, lg, xl, 2xl o 3xl), `text-color` (`text-` con los mismos valores que `bg`) y `display` (`flex`, `block`, `inline`, `inline-block`, `grid`, `hidden`). Cualquier otra clase no pertenece a un grupo y se conserva siempre. Una clase con grupo se descarta si ya se ha visto (a su derecha) una clase con el mismo prefijo de modificadores y el mismo grupo, o cuyo grupo la cubre: `p` cubre a `px`, `py`, `pt`, `pr`, `pb` y `pl`; `px` cubre a `pl` y `pr`; `py` cubre a `pt` y `pb` (la cobertura NO es simétrica). Devuelve las clases que quedan, en su orden original, separadas por un espacio.",
  starter: {
    "/merge.ts": `export function twMergeLite(...entradas: (string | false | null | undefined)[]): string {
  return entradas.filter(Boolean).join(" ");
}
`,
  },
  tests: {
    "/merge.test.ts": `import { twMergeLite } from "./merge";

describe("conflictos del mismo grupo", () => {
  test("gana la última", () => {
    expect(twMergeLite("p-2 p-4")).toBe("p-4");
    expect(twMergeLite("text-red-500 text-blue-500")).toBe("text-blue-500");
    expect(twMergeLite("bg-red-500 bg-[#fff]")).toBe("bg-[#fff]");
    expect(twMergeLite("flex block")).toBe("block");
  });

  test("grupos distintos no se tocan (tamaño y color de texto)", () => {
    expect(twMergeLite("text-lg text-blue-500")).toBe("text-lg text-blue-500");
    expect(twMergeLite("text-sm text-red-500 text-lg")).toBe("text-red-500 text-lg");
  });
});

describe("padding: la cobertura no es simétrica", () => {
  test("p posterior elimina px y py anteriores", () => {
    expect(twMergeLite("px-2 py-1 p-3")).toBe("p-3");
  });

  test("px posterior no elimina un p anterior", () => {
    expect(twMergeLite("p-3 px-2")).toBe("p-3 px-2");
    expect(twMergeLite("p-4 px-2")).toBe("p-4 px-2");
  });

  test("px cubre pl y pr; py cubre pt y pb", () => {
    expect(twMergeLite("pl-1 pr-1 px-4")).toBe("px-4");
    expect(twMergeLite("pt-1 pb-1 py-4")).toBe("py-4");
    expect(twMergeLite("pl-1 py-4")).toBe("pl-1 py-4");
  });
});

describe("modificadores", () => {
  test("con distinto prefijo no hay conflicto", () => {
    expect(twMergeLite("hover:bg-red-500 bg-blue-500")).toBe("hover:bg-red-500 bg-blue-500");
    expect(twMergeLite("dark:bg-black bg-white")).toBe("dark:bg-black bg-white");
  });

  test("con el mismo prefijo sí", () => {
    expect(twMergeLite("hover:bg-red-500 hover:bg-blue-500")).toBe("hover:bg-blue-500");
    expect(twMergeLite("md:p-2 md:px-4 md:p-6")).toBe("md:p-6");
  });
});

describe("entradas", () => {
  test("las clases desconocidas se conservan siempre y en orden", () => {
    expect(twMergeLite("foo p-2 bar p-4")).toBe("foo bar p-4");
    expect(twMergeLite("btn", "btn")).toBe("btn btn");
  });

  test("ignora valores falsos y espacios de más", () => {
    expect(twMergeLite("btn p-2", false, "p-4")).toBe("btn p-4");
    expect(twMergeLite("  a   b ", null, undefined, "")).toBe("a b");
    expect(twMergeLite()).toBe("");
  });

  test("el caso del ticket: la clase del llamante gana a la base", () => {
    expect(twMergeLite("rounded px-3 py-1 bg-blue-600 text-white", "px-2")).toBe(
      "rounded py-1 bg-blue-600 text-white px-2",
    );
  });
});
`,
  },
  solution: {
    "/merge.ts": `const COLOR = /^(white|black|transparent|[a-z]+-\\d{2,3}|\\[.+\\])$/;
const TAMANOS = new Set(["xs", "sm", "base", "lg", "xl", "2xl", "3xl"]);
const DISPLAY = new Set(["flex", "block", "inline", "inline-block", "grid", "hidden"]);
const CUBRE: Record<string, string[]> = {
  p: ["px", "py", "pt", "pr", "pb", "pl"],
  px: ["pl", "pr"],
  py: ["pt", "pb"],
};

function grupoDe(utilidad: string): string | null {
  if (DISPLAY.has(utilidad)) return "display";
  const relleno = /^(p|px|py|pt|pr|pb|pl)-.+$/.exec(utilidad);
  if (relleno) return relleno[1];
  if (/^bg-/.test(utilidad) && COLOR.test(utilidad.slice(3))) return "bg";
  if (/^text-/.test(utilidad)) {
    const valor = utilidad.slice(5);
    if (TAMANOS.has(valor)) return "text-size";
    if (COLOR.test(valor)) return "text-color";
  }
  return null;
}

export function twMergeLite(...entradas: (string | false | null | undefined)[]): string {
  const clases = entradas
    .filter((e): e is string => typeof e === "string")
    .flatMap((e) => e.split(/\\s+/))
    .filter(Boolean);
  const vistos = new Set<string>();
  const conservar: boolean[] = new Array(clases.length).fill(true);
  for (let i = clases.length - 1; i >= 0; i--) {
    const corte = clases[i].lastIndexOf(":");
    const prefijo = clases[i].slice(0, corte + 1);
    const grupo = grupoDe(clases[i].slice(corte + 1));
    if (grupo === null) continue;
    if (vistos.has(prefijo + "|" + grupo)) {
      conservar[i] = false;
      continue;
    }
    vistos.add(prefijo + "|" + grupo);
    for (const cubierto of CUBRE[grupo] ?? []) vistos.add(prefijo + "|" + cubierto);
  }
  return clases.filter((_, i) => conservar[i]).join(" ");
}
`,
  },
  hints: [
    "Procesa de derecha a izquierda y apunta en un Set las claves prefijo + '|' + grupo que ya has visto.",
    "Al conservar una clase, añade también al Set los grupos que cubre (p cubre a px, py…): así las anteriores caerán, pero no las posteriores.",
    "Calcula el prefijo con lastIndexOf(':'): si no hay, devuelve -1 y slice(0, 0) es la cadena vacía.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [slot, dialogo, cva, merge];
