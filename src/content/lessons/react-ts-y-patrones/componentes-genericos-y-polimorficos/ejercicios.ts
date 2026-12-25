import type { ExerciseDef } from "@/content/types";

export const selectGenerico: ExerciseDef = {
  id: "tsx-select-generico",
  title: "Un Select<T> que devuelve el valor original",
  language: "tsx",
  concepts: ["reactts.componentes-genericos"],
  instructions: `El \`Select\` del ticket convierte todo en texto: el DOM solo entiende valores de \`<option>\` en forma de cadena, así que al elegir el país \`2\` el \`onChange\` recibe \`"2"\`, y \`pais === 2\` deja de cumplirse. Arréglalo en \`/select.tsx\`:

1. \`Select<T>\` es genérico: \`options\` es una lista de \`{ value: T; label: string }\`, \`value\` es un \`T\` y \`onChange\` recibe un \`T\`.
2. El \`onChange\` debe recibir **exactamente el valor original** de la opción elegida (el mismo número, la misma cadena o el mismo objeto, con \`Object.is\`), aunque haya valores de tipos distintos que se escriben igual (\`1\` y \`"1"\`) o que sean objetos.
3. La opción seleccionada es la que cumple \`Object.is(option.value, value)\`; si ninguna cumple, no hay selección.

Idea: el \`value\` que ve el DOM no tiene por qué ser el valor del dato: puede ser el **índice** de la opción en la lista. Simplificación: el runner no comprueba tipos de archivos \`.tsx\` (no hay \`@types/react\` en el sandbox), así que los tests ejecutan el componente; los tipos genéricos los trabajas en el ejercicio siguiente.`,
  starter: {
    "/select.tsx": `type Option<T> = { value: T; label: string };

type SelectProps<T> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function Select<T>({ options, value, onChange }: SelectProps<T>) {
  return (
    <select value={String(value)} onChange={(e) => onChange(e.target.value as unknown as T)}>
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
`,
  },
  tests: {
    "/select.test.tsx": `import { useState } from "react";
import { render } from "learnreact/dom";
import { Select } from "./select";

const etiquetaSeleccionada = (view: any) => {
  const opcion = view.queryAll("option").find((o: any) => o.selected);
  return opcion ? opcion.textContent : null;
};
const elegir = async (view: any, etiqueta: string) => {
  const opcion = view.queryAll("option").find((o: any) => o.textContent === etiqueta);
  await view.change("select", opcion.getAttribute("value"));
};

test("marca como seleccionada la opción cuyo valor coincide", async () => {
  const view = await render(
    <Select
      options={[{ value: 1, label: "España" }, { value: 2, label: "Chile" }]}
      value={2}
      onChange={() => {}}
    />,
  );
  expect(etiquetaSeleccionada(view)).toBe("Chile");
});

test("onChange recibe el número, no una cadena", async () => {
  const recibidos: unknown[] = [];
  const view = await render(
    <Select
      options={[{ value: 1, label: "España" }, { value: 2, label: "Chile" }]}
      value={1}
      onChange={(v) => recibidos.push(v)}
    />,
  );
  await elegir(view, "Chile");
  expect(recibidos).toEqual([2]);
  expect(typeof recibidos[0]).toBe("number");
});

test("distingue 1 de \\"1\\" aunque se escriban igual", async () => {
  const recibidos: unknown[] = [];
  const view = await render(
    <Select
      options={[{ value: 1, label: "uno numérico" }, { value: "1", label: "uno texto" }]}
      value={1}
      onChange={(v) => recibidos.push(v)}
    />,
  );
  expect(etiquetaSeleccionada(view)).toBe("uno numérico");
  await elegir(view, "uno texto");
  expect(recibidos).toEqual(["1"]);
  const otra = await render(
    <Select
      options={[{ value: 1, label: "uno numérico" }, { value: "1", label: "uno texto" }]}
      value={"1"}
      onChange={() => {}}
    />,
  );
  expect(etiquetaSeleccionada(otra)).toBe("uno texto");
});

test("con objetos devuelve la misma referencia", async () => {
  const ana = { id: 1, nombre: "Ana" };
  const luis = { id: 2, nombre: "Luis" };
  let recibido: unknown;
  const view = await render(
    <Select
      options={[{ value: ana, label: "Ana" }, { value: luis, label: "Luis" }]}
      value={ana}
      onChange={(v) => (recibido = v)}
    />,
  );
  expect(etiquetaSeleccionada(view)).toBe("Ana");
  await elegir(view, "Luis");
  expect(recibido).toBe(luis);
});

test("controlado desde un padre: la selección sigue al estado", async () => {
  function Padre() {
    const [pais, setPais] = useState(1);
    return (
      <div>
        <Select
          options={[{ value: 1, label: "España" }, { value: 2, label: "Chile" }]}
          value={pais}
          onChange={setPais}
        />
        <p>{pais === 2 ? "es dos" : "no es dos"}</p>
      </div>
    );
  }
  const view = await render(<Padre />);
  expect(view.text()).toContain("no es dos");
  await elegir(view, "Chile");
  expect(view.text()).toContain("es dos");
  expect(etiquetaSeleccionada(view)).toBe("Chile");
});
`,
  },
  solution: {
    "/select.tsx": `type Option<T> = { value: T; label: string };

type SelectProps<T> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function Select<T>({ options, value, onChange }: SelectProps<T>) {
  const selected = options.findIndex((o) => Object.is(o.value, value));
  return (
    <select
      value={selected === -1 ? "" : String(selected)}
      onChange={(e) => {
        const option = options[Number(e.target.value)];
        if (option) onChange(option.value);
      }}
    >
      {options.map((o, index) => (
        <option key={index} value={String(index)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
`,
  },
  hints: [
    "El texto de un `<option value>` solo puede ser una cadena; usa el índice de la opción como valor del DOM.",
    "`options.findIndex((o) => Object.is(o.value, value))` te da la opción seleccionada.",
    "En `onChange`: `options[Number(e.target.value)].value` es el dato original.",
  ],
};

export const propsGenericas: ExerciseDef = {
  id: "ts-lista-y-select-genericos",
  title: "Props genéricas: List<T> y un select que no amplía T",
  language: "ts",
  concepts: ["reactts.componentes-genericos"],
  instructions: `Los componentes del ticket usan \`any\` para sus datos. Tipa en \`/lista.ts\` las props para que el tipo se **infiera** de los datos que recibe el componente. Simplificación: el runner no comprueba tipos de \`.tsx\`, así que en vez de componentes usamos funciones que reciben el mismo objeto de props: la inferencia de \`T\` desde ese objeto es la misma que hace JSX con un componente de función.

1. \`ListProps<T>\`: \`items\` es una lista de solo lectura de \`T\`; \`renderItem(item, index)\` recibe un \`T\` y devuelve un string; \`getKey(item)\` recibe un \`T\` y devuelve \`string | number\`; \`empty\` es un string opcional. \`List\` debe ser genérica en \`T\` (se infiere desde \`items\`).
2. \`SelectProps<T extends string | number>\`: \`options\` es una lista de solo lectura de \`T\`, \`onChange(value)\` recibe un \`T\` y \`value\` es de tipo \`T\` pero **no debe participar en la inferencia**, de modo que \`value: "azul"\` con opciones \`"claro"\` y \`"oscuro"\` sea un error (en vez de ampliar \`T\` a \`"claro" | "oscuro" | "azul"\`).
3. Sin \`any\`.

La lógica ya está escrita; falta el tipado. El runner usa el compilador real de TypeScript (strict).`,
  starter: {
    "/lista.ts": `export type ListProps<T> = {
  items: readonly unknown[];
  renderItem: (item: unknown, index: number) => string;
  getKey: (item: unknown) => string | number;
  empty?: string;
};

export function List<T>(props: ListProps<T>): string {
  if (props.items.length === 0) return props.empty ?? "";
  return (
    "<ul>" +
    props.items
      .map((item, i) => '<li key="' + props.getKey(item) + '">' + props.renderItem(item, i) + "</li>")
      .join("") +
    "</ul>"
  );
}

export type SelectProps<T extends string | number> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

/** Etiqueta de la opción seleccionada (o "" si no hay). */
export function seleccionada<T extends string | number>(props: SelectProps<T>): string {
  const found = props.options.find((o) => o === props.value);
  return found === undefined ? "" : String(found);
}
`,
  },
  tests: {
    "/lista.test.ts": `import { List, seleccionada } from "./lista";

const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import { List, seleccionada } from "./lista";\\n' + cuerpo + "\\n",
});
const erroresEnUso = async (cuerpo: string) =>
  (await diagnostics(uso(cuerpo))).filter((d) => d.file === "/uso.ts");
const USERS = 'type User = { id: number; name: string }; const users: User[] = [];\\n';

describe("comportamiento", () => {
  test("List pinta los elementos o el texto vacío", () => {
    expect(List({ items: ["a", "b"], renderItem: (s) => s.toUpperCase(), getKey: (s) => s })).toBe(
      '<ul><li key="a">A</li><li key="b">B</li></ul>',
    );
    expect(List({ items: [] as string[], renderItem: String, getKey: String, empty: "Nada" })).toBe("Nada");
  });
  test("seleccionada devuelve la opción elegida", () => {
    expect(seleccionada({ options: ["claro", "oscuro"], value: "oscuro", onChange: () => {} })).toBe("oscuro");
  });
});

describe("tipos", () => {
  test("el archivo compila en strict y no usa any", async () => {
    await expectNoTypeErrors(studentFiles());
    expect(studentFiles()["/lista.ts"]).not.toMatch(/\\bany\\b/);
  });
  test("T se infiere desde items y el callback recibe el tipo del elemento", async () => {
    expect(
      await erroresEnUso(
        USERS + "List({ items: users, renderItem: (u) => u.name, getKey: (u) => u.id });",
      ),
    ).toEqual([]);
  });
  test("una propiedad que no existe en el elemento es un error", async () => {
    expect(
      (await erroresEnUso(USERS + "List({ items: users, renderItem: (u) => u.nombre, getKey: (u) => u.id });")).length,
    ).toBeGreaterThan(0);
  });
  test("getKey debe devolver string o number", async () => {
    expect(
      (await erroresEnUso(USERS + "List({ items: users, renderItem: (u) => u.name, getKey: (u) => u });")).length,
    ).toBeGreaterThan(0);
  });
  test("acepta arrays de solo lectura y primitivos", async () => {
    expect(
      await erroresEnUso(
        "const xs = [1, 2, 3] as const; List({ items: xs, renderItem: (n) => n.toFixed(1), getKey: (n) => n });",
      ),
    ).toEqual([]);
  });
  test("value válido: se acepta y onChange recibe el tipo de las opciones", async () => {
    expect(
      await erroresEnUso(
        'seleccionada({ options: ["claro", "oscuro"], value: "claro", onChange: (v) => { const t: "claro" | "oscuro" = v; return t; } });',
      ),
    ).toEqual([]);
    expect(
      await erroresEnUso(
        "seleccionada({ options: [1, 2], value: 2, onChange: (v) => v.toFixed() });",
      ),
    ).toEqual([]);
  });
  test("value que no está entre las opciones es un error (NoInfer)", async () => {
    expect(
      (await erroresEnUso('seleccionada({ options: ["claro", "oscuro"], value: "azul", onChange: () => {} });')).length,
    ).toBeGreaterThan(0);
  });
});
`,
  },
  solution: {
    "/lista.ts": `export type ListProps<T> = {
  items: readonly T[];
  renderItem: (item: T, index: number) => string;
  getKey: (item: T) => string | number;
  empty?: string;
};

export function List<T>(props: ListProps<T>): string {
  if (props.items.length === 0) return props.empty ?? "";
  return (
    "<ul>" +
    props.items
      .map((item, i) => '<li key="' + props.getKey(item) + '">' + props.renderItem(item, i) + "</li>")
      .join("") +
    "</ul>"
  );
}

export type SelectProps<T extends string | number> = {
  options: readonly T[];
  value: NoInfer<T>;
  onChange: (value: T) => void;
};

/** Etiqueta de la opción seleccionada (o "" si no hay). */
export function seleccionada<T extends string | number>(props: SelectProps<T>): string {
  const found = props.options.find((o) => o === props.value);
  return found === undefined ? "" : String(found);
}
`,
  },
  hints: [
    "Sustituye `unknown` por `T` en `items`, `renderItem` y `getKey`.",
    "Para que `value` no amplíe `T`, escribe su tipo como `NoInfer<T>` (TypeScript 5.4).",
    "`onChange: (value: T) => void` sigue recibiendo `T`: lo que se infiere es el tipo de las opciones.",
  ],
};

export const propsPolimorficas: ExerciseDef = {
  id: "ts-props-polimorficas",
  title: "Tipar la prop as: PolyProps<E, Own>",
  language: "ts",
  concepts: ["reactts.polimorficos"],
  instructions: `Un \`Box\` polimórfico acepta una prop \`as\` y, según el elemento elegido, las props de **ese** elemento. Con \`@types/react\` se escribe con \`ComponentPropsWithoutRef<E>\`; en el sandbox no hay \`@types/react\`, así que este ejercicio usa una versión de juguete: \`Elementos\` es un mapa de elemento a sus props (en la realidad, \`ComponentPropsWithoutRef<"a">\`, etc.). El mecanismo de tipos es el mismo.

Escribe en \`/poly.ts\` el tipo \`PolyProps<E, Own>\`:

- admite la prop \`as?: E\` (con \`E\` una clave de \`Elementos\`);
- admite las props propias \`Own\`;
- admite las props del elemento \`E\`, **excepto** las que \`Own\` ya define (las propias mandan: \`Own\` sustituye a las del elemento) y \`as\`;
- si no se pasa \`as\`, \`Box\` es un \`"button"\` (el valor por defecto de \`E\` ya está declarado).

Debe cumplirse que \`Box({ as: "a", href: "/x" })\` compile, que \`Box({ as: "a", disabled: true })\` y \`Box({ href: "/x" })\` den error (un enlace no tiene \`disabled\`; sin \`as\` es un botón y no tiene \`href\`), y que la prop propia \`variant\` solo admita sus valores. Sin \`any\`. El runner usa el compilador real de TypeScript (strict).`,
  starter: {
    "/poly.ts": `export interface Elementos {
  button: { type?: "button" | "submit" | "reset"; disabled?: boolean };
  a: { href?: string; target?: "_self" | "_blank" };
  input: { value?: string | number; size?: number; disabled?: boolean };
}
export type Elemento = keyof Elementos;

// TODO: ahora solo admite as y las props propias; faltan las del elemento.
export type PolyProps<E extends Elemento, Own = {}> = Own & { as?: E };

export type BoxOwn = { variant?: "primary" | "ghost"; children?: string };

/** Firma del componente (solo tipos: no hay implementación en este ejercicio). */
export declare function Box<E extends Elemento = "button">(props: PolyProps<E, BoxOwn>): string;
`,
  },
  tests: {
    "/poly.test.ts": `const uso = (cuerpo: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import { Box, type PolyProps, type Elemento } from "./poly";\\n' + cuerpo + "\\n",
});
const erroresEnUso = async (cuerpo: string) =>
  (await diagnostics(uso(cuerpo))).filter((d) => d.file === "/uso.ts");
const falla = async (cuerpo: string) => expect((await erroresEnUso(cuerpo)).length).toBeGreaterThan(0);

test("el archivo compila y no usa any", async () => {
  await expectNoTypeErrors(studentFiles());
  expect(studentFiles()["/poly.ts"]).not.toMatch(/\\bany\\b/);
});

test("sin as, Box es un button", async () => {
  expect(await erroresEnUso('Box({ type: "submit", disabled: true, children: "ok" });')).toEqual([]);
  await falla('Box({ href: "/x" });');
  await falla('Box({ type: "enviar" });');
});

test("con as, admite las props de ese elemento", async () => {
  expect(await erroresEnUso('Box({ as: "a", href: "/x", target: "_blank" });')).toEqual([]);
  expect(await erroresEnUso('Box({ as: "input", value: 3, size: 10 });')).toEqual([]);
});

test("rechaza props de otro elemento", async () => {
  await falla('Box({ as: "a", disabled: true });');
  await falla('Box({ as: "button", href: "/x" });');
  await falla('Box({ as: "input", href: "/x" });');
});

test("las props propias se mantienen con cualquier as", async () => {
  expect(await erroresEnUso('Box({ as: "a", href: "/x", variant: "ghost" }); Box({ variant: "primary" });')).toEqual([]);
  await falla('Box({ as: "a", variant: "rojo" });');
  await falla('Box({ variant: "rojo" });');
});

test("las props propias sustituyen a las del elemento (sin intersección con never)", async () => {
  const definicion =
    'declare function Campo<E extends Elemento = "input">(props: PolyProps<E, { size?: "sm" | "lg" }>): string;\\n';
  expect(await erroresEnUso(definicion + 'Campo({ size: "sm" }); Campo({ as: "input", size: "lg", value: "x" });')).toEqual([]);
  await falla(definicion + "Campo({ size: 3 });");
});

test("as no es una prop del elemento", async () => {
  await falla('Box({ as: "div" });');
});
`,
  },
  solution: {
    "/poly.ts": `export interface Elementos {
  button: { type?: "button" | "submit" | "reset"; disabled?: boolean };
  a: { href?: string; target?: "_self" | "_blank" };
  input: { value?: string | number; size?: number; disabled?: boolean };
}
export type Elemento = keyof Elementos;

export type PolyProps<E extends Elemento, Own = {}> = Own & { as?: E } & Omit<Elementos[E], keyof Own | "as">;

export type BoxOwn = { variant?: "primary" | "ghost"; children?: string };

/** Firma del componente (solo tipos: no hay implementación en este ejercicio). */
export declare function Box<E extends Elemento = "button">(props: PolyProps<E, BoxOwn>): string;
`,
  },
  hints: [
    "Intersecta tres piezas: las propias (`Own`), la prop `as?: E` y las del elemento (`Elementos[E]`).",
    "Para que las propias manden, quita de las del elemento sus claves: `Omit<Elementos[E], keyof Own | \"as\">`.",
    "Sin el `Omit`, una prop propia que se llame igual que una nativa (`size`) se intersecta con ella: `\"sm\" & number` es `never`.",
  ],
};

export const boxPolimorfico: ExerciseDef = {
  id: "tsx-box-polimorfico",
  title: "Un Box polimórfico que no filtra sus props propias",
  language: "tsx",
  concepts: ["reactts.polimorficos"],
  instructions: `En \`/box.tsx\` el \`Box\` del sistema de diseño es siempre un \`<div>\`: el equipo copia sus estilos en un \`<a>\` y en un \`<button>\`. Hazlo polimórfico:

1. \`as\` elige el elemento o componente (por defecto \`"div"\`). Puede ser una etiqueta (\`"a"\`, \`"button"\`…) o un componente propio, como \`Link\`.
2. El resto de las props (\`href\`, \`onClick\`, \`ref\`, \`type\`…) pasan al elemento elegido.
3. La prop propia \`variant\` (por defecto \`"plain"\`) **no** llega al DOM: solo genera la clase \`box--<variant>\`. La clase final es \`box box--<variant>\` seguida de la \`className\` que reciba el componente, si la hay.
4. Tipa las props con \`PolyProps<E>\`: \`Own & { as?: E } & Omit<ComponentPropsWithoutRef<E>, keyof Own | "as">\`, con \`E extends ElementType\` (valor por defecto \`"div"\`).

En React 19, \`ref\` es una prop más: viaja en \`...rest\`. Simplificación: el runner no comprueba tipos de archivos \`.tsx\`; los tests comprueban el comportamiento y que el código use \`ElementType\` y \`ComponentPropsWithoutRef\`.`,
  starter: {
    "/box.tsx": `import type { ComponentPropsWithoutRef, ElementType } from "react";

type BoxOwn = { variant?: "plain" | "primary" | "ghost" };

type BoxProps<E extends ElementType> = BoxOwn & { as?: E } & Omit<ComponentPropsWithoutRef<E>, keyof BoxOwn | "as">;

// TODO: usa la prop as, no filtres variant y respeta className.
export function Box<E extends ElementType = "div">(props: BoxProps<E>) {
  const { variant, ...rest } = props;
  return <div className="box" {...(rest as object)} data-variant={variant} />;
}
`,
  },
  tests: {
    "/box.test.tsx": `import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "learnreact/dom";
import { Box } from "./box";

const html = (ui: unknown) => renderToStaticMarkup(ui as never);

test("por defecto es un div con la clase base", () => {
  expect(html(<Box>hola</Box>)).toBe('<div class="box box--plain">hola</div>');
});

test("as elige la etiqueta y las props del elemento pasan", () => {
  const out = html(
    <Box as="a" href="/x">
      ir
    </Box>,
  );
  expect(out.startsWith("<a ")).toBe(true);
  expect(out).toContain('href="/x"');
  expect(out).toContain('class="box box--plain"');
  expect(out.endsWith("</a>")).toBe(true);
});

test("variant genera la clase y no llega al DOM", () => {
  const out = html(
    <Box as="button" variant="ghost" type="submit">
      x
    </Box>,
  );
  expect(out).toContain('class="box box--ghost"');
  expect(out).toContain('type="submit"');
  expect(out).not.toContain("variant");
  expect(out).not.toContain("data-variant");
});

test("className se añade al final", () => {
  expect(html(<Box variant="primary" className="extra">x</Box>)).toContain('class="box box--primary extra"');
});

test("as acepta un componente propio", () => {
  function Link({ to, className, children }: { to: string; className?: string; children?: unknown }) {
    return <a href={to} className={className}>{children as string}</a>;
  }
  const out = html(
    <Box as={Link} to="/y" variant="ghost">
      enlace
    </Box>,
  );
  expect(out).toBe('<a href="/y" class="box box--ghost">enlace</a>');
});

test("los eventos funcionan con el elemento elegido", async () => {
  let clics = 0;
  const view = await render(
    <Box as="button" onClick={() => clics++}>
      pulsa
    </Box>,
  );
  await view.click("button");
  expect(clics).toBe(1);
});

test("ref viaja como prop hasta el elemento", async () => {
  const ref = createRef<HTMLInputElement>();
  await render(<Box as="input" ref={ref} />);
  expect(ref.current?.tagName).toBe("INPUT");
});

test("el código tipa con ElementType y ComponentPropsWithoutRef", () => {
  const src = studentFiles()["/box.tsx"];
  expect(src).toMatch(/ElementType/);
  expect(src).toMatch(/ComponentPropsWithoutRef/);
  expect(src).not.toMatch(/as any/);
});
`,
  },
  solution: {
    "/box.tsx": `import type { ComponentPropsWithoutRef, ElementType } from "react";

type BoxOwn = { variant?: "plain" | "primary" | "ghost" };

type BoxProps<E extends ElementType> = BoxOwn & { as?: E } & Omit<ComponentPropsWithoutRef<E>, keyof BoxOwn | "as">;

export function Box<E extends ElementType = "div">({ as, variant = "plain", className, ...rest }: BoxProps<E>) {
  const Tag: ElementType = as ?? "div";
  const classes = ["box", "box--" + variant, className].filter(Boolean).join(" ");
  return <Tag className={classes} {...rest} />;
}
`,
  },
  hints: [
    "Desestructura `as`, `variant` y `className` y deja el resto en `...rest`.",
    "`const Tag: ElementType = as ?? \"div\";` y devuelve `<Tag className={...} {...rest} />`.",
    "La clase: `[\"box\", \"box--\" + variant, className].filter(Boolean).join(\" \")`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [selectGenerico, propsGenericas, propsPolimorficas, boxPolimorfico];
