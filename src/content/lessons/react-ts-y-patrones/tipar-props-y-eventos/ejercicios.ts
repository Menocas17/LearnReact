import type { ExerciseDef } from "@/content/types";

const NOTA_TIPOS =
  "Aviso: el sandbox de ejercicios no incluye `@types/react`, así que este ejercicio declara sus propios tipos mínimos (en un archivo que ya viene escrito y no debes editar) con la misma forma que los de React. Lo que se prueba es la técnica de tipado; con los tipos reales de `@types/react` el resultado es el mismo (se verificó con el compilador).";

const NOTA_TSX =
  "Aviso: los archivos `.tsx` no se comprueban con tipos en este sandbox (no hay `@types/react`), así que escribe los tipos igualmente, pero lo que verifican los tests es el comportamiento en ejecución y, en algunos casos, el texto del código.";

const propsBoton: ExerciseDef = {
  id: "tp-ej-props-boton",
  title: "Props del botón: que el error salga al compilar",
  language: "ts",
  concepts: ["reactts.props"],
  instructions: `Ticket #3190: \`<Boton variante="primray">\` llegó a producción porque \`variante\` es un \`string\`. En \`/boton.ts\` define \`BotonProps\` y completa \`Boton\`:

- \`variante?: "primario" | "secundario" | "peligro"\`
- \`tamano?: "sm" | "md" | "lg"\`
- \`desactivado?: boolean\`
- \`children: ReactNode\` (**obligatorio**: un botón sin contenido es un error)

\`Boton(props)\` devuelve el HTML como cadena: \`<button class="btn btn-{variante} btn-{tamano}">{texto}</button>\`, con valores por defecto \`"primario"\` y \`"md"\` (usa parámetros por defecto al desestructurar). Si \`desactivado\` es \`true\`, el atributo \`disabled\` va tras el \`class\` (\`<button class="…" disabled>\`). El texto es \`String(children)\` si \`children\` es una cadena o un número, y vacío en otro caso.

Sin \`any\`, sin aserciones \`as\` y sin \`@ts-ignore\`.

${NOTA_TIPOS}

Qué se prueba: uniones de literales (un typo es TS2322), propiedades opcionales frente a obligatorias, y valores por defecto con la desestructuración. Los tests compilan llamadas de ejemplo con el compilador real y ejecutan la función.`,
  starter: {
    "/react-min.ts": `/** Tipos mínimos con la forma de los de React (no edites este archivo). */
export interface ElementoLike {
  tipo: string;
  props: Record<string, unknown>;
}
export type ReactNode = string | number | boolean | null | undefined | ElementoLike | readonly ReactNode[];
`,
    "/boton.ts": `import type { ReactNode } from "./react-min";

export interface BotonProps {
  variante?: string;
  tamano?: string;
  desactivado?: boolean;
  children?: ReactNode;
}

export function Boton(props: BotonProps): string {
  // TODO: devuelve el HTML del botón.
  return "";
}
`,
  },
  tests: {
    "/boton.test.ts": `import { Boton } from "./boton";

const uso = (linea: string) => ({
  ...studentFiles(),
  "/uso.ts": 'import { Boton, type BotonProps } from "./boton";\\n' + linea + "\\n",
});

test("llamadas válidas compilan", async () => {
  await expectNoTypeErrors(uso('Boton({ children: "Pagar" });'));
  await expectNoTypeErrors(uso('Boton({ variante: "peligro", tamano: "lg", desactivado: true, children: 5 });'));
  await expectNoTypeErrors(uso("Boton({ children: null });"));
});

test("un typo en variante o tamano es TS2322", async () => {
  await expectTypeError(uso('Boton({ variante: "primray", children: "x" });'), 2322);
  await expectTypeError(uso('Boton({ tamano: "xl", children: "x" });'), 2322);
  await expectTypeError(uso('const v: BotonProps["variante"] = "otro"; void v;'), 2322);
});

test("children es obligatorio", async () => {
  await expectTypeError(uso('Boton({ variante: "secundario" });'), 2345);
});

test("desactivado solo admite booleanos", async () => {
  await expectTypeError(uso('Boton({ desactivado: "si", children: "x" });'), 2322);
});

test("sin any, aserciones ni ts-ignore", () => {
  const src = studentFiles()["/boton.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\bas\\s+[A-Za-z{(]/);
  expect(src).not.toMatch(/@ts-(ignore|expect-error|nocheck)/);
});

test("HTML con valores por defecto", () => {
  expect(Boton({ children: "Pagar" })).toBe('<button class="btn btn-primario btn-md">Pagar</button>');
  expect(Boton({ variante: undefined, children: 3 })).toBe('<button class="btn btn-primario btn-md">3</button>');
});

test("variante, tamano y desactivado", () => {
  expect(Boton({ variante: "peligro", tamano: "lg", children: "Borrar" })).toBe('<button class="btn btn-peligro btn-lg">Borrar</button>');
  expect(Boton({ children: "Ok", desactivado: true })).toBe('<button class="btn btn-primario btn-md" disabled>Ok</button>');
  expect(Boton({ children: "Ok", desactivado: false })).toBe('<button class="btn btn-primario btn-md">Ok</button>');
});

test("children que no es texto da un botón vacío", () => {
  expect(Boton({ children: null })).toBe('<button class="btn btn-primario btn-md"></button>');
});
`,
  },
  solution: {
    "/react-min.ts": `/** Tipos mínimos con la forma de los de React (no edites este archivo). */
export interface ElementoLike {
  tipo: string;
  props: Record<string, unknown>;
}
export type ReactNode = string | number | boolean | null | undefined | ElementoLike | readonly ReactNode[];
`,
    "/boton.ts": `import type { ReactNode } from "./react-min";

export interface BotonProps {
  variante?: "primario" | "secundario" | "peligro";
  tamano?: "sm" | "md" | "lg";
  desactivado?: boolean;
  children: ReactNode;
}

export function Boton({ variante = "primario", tamano = "md", desactivado = false, children }: BotonProps): string {
  const texto = typeof children === "string" || typeof children === "number" ? String(children) : "";
  const atributos = 'class="btn btn-' + variante + " btn-" + tamano + '"' + (desactivado ? " disabled" : "");
  return "<button " + atributos + ">" + texto + "</button>";
}
`,
  },
  hints: [
    "Una unión de literales: `\"a\" | \"b\"`. Si pones `string | \"a\"` se reduce a `string`.",
    "El `?` hace opcional una propiedad; sin él es obligatoria. Los valores por defecto van en la desestructuración del parámetro.",
  ],
};

const defaultsYChildren: ExerciseDef = {
  id: "tp-ej-defaults-children",
  title: "Valores por defecto y children en React 19",
  language: "tsx",
  concepts: ["reactts.props"],
  instructions: `Dos componentes de la librería de UI en \`/tarjeta.tsx\` se escribieron al estilo viejo (\`defaultProps\`) y en React 19 el título sale como \`<hundefined>\`. Arréglalos:

- \`Tarjeta({ titulo, nivel, pie, children })\` renderiza \`<section class="tarjeta"><hN>titulo</hN>…children…</section>\`, con el encabezado de nivel \`nivel\` (1 a 6, **por defecto 2**) y, si se pasa \`pie\`, un \`<footer>pie</footer>\` al final. \`pie\` se muestra cuando no es \`undefined\`, \`null\` ni \`false\` (así \`pie={0}\` muestra \`<footer>0</footer>\`). \`children\` es opcional y puede ser texto, elementos o arrays.
- \`Etiqueta({ texto, color })\` renderiza \`<span class="etiqueta etiqueta-{color}">texto</span>\` con \`color\` por defecto \`"gris"\`.

Los valores por defecto se escriben con **parámetros por defecto al desestructurar**: los tests comprueban que ya no queda \`defaultProps\`.

${NOTA_TSX}

Qué se prueba: que \`defaultProps\` no funciona en componentes de función de React 19, que el valor por defecto de la desestructuración se aplica con \`undefined\` explícito, y los casos de \`children\` y de \`0\` como valor renderizable.`,
  starter: {
    "/tarjeta.tsx": `import type { ReactNode } from "react";

interface TarjetaProps {
  titulo: string;
  nivel?: 1 | 2 | 3 | 4 | 5 | 6;
  pie?: ReactNode;
  children?: ReactNode;
}

export function Tarjeta({ titulo, nivel, pie, children }: TarjetaProps) {
  const Encabezado = ("h" + nivel) as "h2";
  return (
    <section className="tarjeta">
      <Encabezado>{titulo}</Encabezado>
      {children}
      {pie && <footer>{pie}</footer>}
    </section>
  );
}
Tarjeta.defaultProps = { nivel: 2 };

export function Etiqueta({ texto, color }: { texto: string; color?: string }) {
  return <span className={"etiqueta etiqueta-" + color}>{texto}</span>;
}
Etiqueta.defaultProps = { color: "gris" };
`,
  },
  tests: {
    "/tarjeta.test.tsx": `import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Tarjeta, Etiqueta } from "./tarjeta";

const html = (el: ReactElement) => renderToStaticMarkup(el);

test("nivel por defecto 2", () => {
  expect(html(<Tarjeta titulo="Hola" />)).toBe('<section class="tarjeta"><h2>Hola</h2></section>');
});

test("nivel explícito y undefined explícito", () => {
  expect(html(<Tarjeta titulo="Hola" nivel={3} />)).toBe('<section class="tarjeta"><h3>Hola</h3></section>');
  expect(html(<Tarjeta titulo="Hola" nivel={undefined} />)).toBe('<section class="tarjeta"><h2>Hola</h2></section>');
});

test("children: texto, elementos y arrays", () => {
  expect(html(<Tarjeta titulo="T">texto</Tarjeta>)).toBe('<section class="tarjeta"><h2>T</h2>texto</section>');
  expect(html(<Tarjeta titulo="T"><p>uno</p><p>dos</p></Tarjeta>)).toBe('<section class="tarjeta"><h2>T</h2><p>uno</p><p>dos</p></section>');
  expect(html(<Tarjeta titulo="T">{[<i key="a">a</i>, <i key="b">b</i>]}</Tarjeta>)).toBe('<section class="tarjeta"><h2>T</h2><i>a</i><i>b</i></section>');
});

test("pie: se muestra salvo undefined, null y false; el 0 se muestra", () => {
  expect(html(<Tarjeta titulo="T" pie="fin" />)).toBe('<section class="tarjeta"><h2>T</h2><footer>fin</footer></section>');
  expect(html(<Tarjeta titulo="T" pie={0} />)).toBe('<section class="tarjeta"><h2>T</h2><footer>0</footer></section>');
  expect(html(<Tarjeta titulo="T" pie={null} />)).toBe('<section class="tarjeta"><h2>T</h2></section>');
  expect(html(<Tarjeta titulo="T" pie={false} />)).toBe('<section class="tarjeta"><h2>T</h2></section>');
});

test("Etiqueta con color por defecto y explícito", () => {
  expect(html(<Etiqueta texto="ok" />)).toBe('<span class="etiqueta etiqueta-gris">ok</span>');
  expect(html(<Etiqueta texto="ok" color={undefined} />)).toBe('<span class="etiqueta etiqueta-gris">ok</span>');
  expect(html(<Etiqueta texto="ok" color="rojo" />)).toBe('<span class="etiqueta etiqueta-rojo">ok</span>');
});

test("sin defaultProps (React 19 los ignora en componentes de función)", () => {
  expect((Tarjeta as unknown as Record<string, unknown>).defaultProps).toBeUndefined();
  expect((Etiqueta as unknown as Record<string, unknown>).defaultProps).toBeUndefined();
});
`,
  },
  solution: {
    "/tarjeta.tsx": `import type { ReactNode } from "react";

interface TarjetaProps {
  titulo: string;
  nivel?: 1 | 2 | 3 | 4 | 5 | 6;
  pie?: ReactNode;
  children?: ReactNode;
}

export function Tarjeta({ titulo, nivel = 2, pie, children }: TarjetaProps) {
  const Encabezado = ("h" + nivel) as "h2";
  const hayPie = pie !== undefined && pie !== null && pie !== false;
  return (
    <section className="tarjeta">
      <Encabezado>{titulo}</Encabezado>
      {children}
      {hayPie && <footer>{pie}</footer>}
    </section>
  );
}

export function Etiqueta({ texto, color = "gris" }: { texto: string; color?: string }) {
  return <span className={"etiqueta etiqueta-" + color}>{texto}</span>;
}
`,
  },
  hints: [
    "`function Tarjeta({ nivel = 2 }: Props)`: el valor por defecto va en la desestructuración, y borra las asignaciones a `defaultProps`.",
    "`pie && <footer>…</footer>` con `pie = 0` evalúa a `0`, que React sí pinta. Compara con `undefined`, `null` y `false` explícitamente.",
  ],
};

const eventosTipados: ExerciseDef = {
  id: "tp-ej-eventos-tipados",
  title: "Manejadores de eventos con el tipo exacto",
  language: "ts",
  concepts: ["reactts.eventos-refs"],
  instructions: `Los manejadores de \`/handlers.ts\` se extrajeron del JSX y se quedaron sin tipos (o con el tipo equivocado), y con \`strict\` no compilan. Tipa cada parámetro \`e\` con el tipo de evento **y el elemento** correctos de \`/eventos.ts\`, **sin \`any\`, sin aserciones \`as\` y sin \`@ts-ignore\`**:

1. \`alCambiarNombre\`: evento \`change\` de un \`<input>\`; devuelve \`e.target.value.trim()\`.
2. \`alEnviar\`: evento \`submit\` de un \`<form>\`; llama a \`e.preventDefault()\` y devuelve \`e.currentTarget.method.toUpperCase()\`.
3. \`alTeclear\`: evento de teclado de un \`<input>\`; devuelve \`{ enviar: e.key === "Enter", texto: e.currentTarget.value }\`.
4. \`alPulsar\`: clic de un \`<button>\`; devuelve \`"off"\` si \`e.currentTarget.disabled\` y \`"on"\` si no.

Usa \`ChangeEvent\`, \`FormEvent\`, \`KeyboardEvent\` y \`MouseEvent\` con su genérico (\`HTMLInputElement\`, \`HTMLFormElement\`, \`HTMLButtonElement\`).

${NOTA_TIPOS}

Qué se prueba: el tipo del evento y del elemento (\`currentTarget\` frente a \`target\`), por qué un manejador extraído necesita tipo, y que cada uno solo es asignable a su propio elemento. Los tests usan el compilador real (con \`dom: true\`) y ejecutan los manejadores con eventos falsos.`,
  starter: {
    "/eventos.ts": `/** Tipos mínimos con la forma de los de React (no edites este archivo). */
export interface SyntheticEvent<T = Element> {
  currentTarget: EventTarget & T;
  target: EventTarget;
  preventDefault(): void;
}
export interface ChangeEvent<T = Element> extends SyntheticEvent<T> {
  target: EventTarget & T;
}
export type FormEvent<T = Element> = SyntheticEvent<T>;
export interface MouseEvent<T = Element> extends SyntheticEvent<T> {
  clientX: number;
}
export interface KeyboardEvent<T = Element> extends SyntheticEvent<T> {
  key: string;
}
export type EventHandler<E extends SyntheticEvent> = (e: E) => void;
`,
    "/handlers.ts": `import type { SyntheticEvent, MouseEvent } from "./eventos";

export function alCambiarNombre(e) {
  return e.target.value.trim();
}

export function alEnviar(e: SyntheticEvent) {
  e.preventDefault();
  return e.currentTarget.method.toUpperCase();
}

export function alTeclear(e) {
  return { enviar: e.key === "Enter", texto: e.currentTarget.value };
}

export function alPulsar(e: MouseEvent) {
  return e.currentTarget.disabled ? "off" : "on";
}
`,
  },
  tests: {
    "/handlers.test.ts": `import { alCambiarNombre, alEnviar, alTeclear, alPulsar } from "./handlers";

const opciones = { dom: true } as const;

test("compila con strict (sin any implícitos)", async () => {
  await expectNoTypeErrors(studentFiles(), opciones);
});

test("cada manejador se puede usar como EventHandler de su evento y elemento", async () => {
  await expectNoTypeErrors(
    {
      ...studentFiles(),
      "/uso.ts": [
        'import type { EventHandler, ChangeEvent, FormEvent, KeyboardEvent, MouseEvent } from "./eventos";',
        'import { alCambiarNombre, alEnviar, alTeclear, alPulsar } from "./handlers";',
        "export const a: EventHandler<ChangeEvent<HTMLInputElement>> = alCambiarNombre;",
        "export const b: EventHandler<FormEvent<HTMLFormElement>> = alEnviar;",
        "export const c: EventHandler<KeyboardEvent<HTMLInputElement>> = alTeclear;",
        "export const d: EventHandler<MouseEvent<HTMLButtonElement>> = alPulsar;",
      ].join("\\n"),
    },
    opciones,
  );
});

test("no se pueden usar con el elemento equivocado (TS2322)", async () => {
  const uso = (linea: string) => ({
    ...studentFiles(),
    "/uso.ts":
      'import type { EventHandler, ChangeEvent, MouseEvent } from "./eventos";\\nimport { alCambiarNombre, alPulsar } from "./handlers";\\n' + linea,
  });
  await expectTypeError(uso("export const x: EventHandler<ChangeEvent<HTMLTextAreaElement>> = alCambiarNombre;"), 2322, opciones);
  await expectTypeError(uso("export const y: EventHandler<MouseEvent<HTMLAnchorElement>> = alPulsar;"), 2322, opciones);
});

test("sin any, aserciones ni ts-ignore", () => {
  const src = studentFiles()["/handlers.ts"];
  expect(src).not.toMatch(/\\bany\\b/);
  expect(src).not.toMatch(/\\bas\\s+[A-Za-z{(]/);
  expect(src).not.toMatch(/@ts-(ignore|expect-error|nocheck)/);
});

test("alCambiarNombre", () => {
  const e = { target: { value: "  Ana " } } as never;
  expect(alCambiarNombre(e)).toBe("Ana");
});

test("alEnviar impide el envío y devuelve el método", () => {
  let llamado = 0;
  const e = { preventDefault: () => llamado++, currentTarget: { method: "post" } } as never;
  expect(alEnviar(e)).toBe("POST");
  expect(llamado).toBe(1);
});

test("alTeclear", () => {
  expect(alTeclear({ key: "Enter", currentTarget: { value: "hola" } } as never)).toEqual({ enviar: true, texto: "hola" });
  expect(alTeclear({ key: "a", currentTarget: { value: "x" } } as never)).toEqual({ enviar: false, texto: "x" });
});

test("alPulsar", () => {
  expect(alPulsar({ currentTarget: { disabled: true } } as never)).toBe("off");
  expect(alPulsar({ currentTarget: { disabled: false } } as never)).toBe("on");
});
`,
  },
  solution: {
    "/eventos.ts": `/** Tipos mínimos con la forma de los de React (no edites este archivo). */
export interface SyntheticEvent<T = Element> {
  currentTarget: EventTarget & T;
  target: EventTarget;
  preventDefault(): void;
}
export interface ChangeEvent<T = Element> extends SyntheticEvent<T> {
  target: EventTarget & T;
}
export type FormEvent<T = Element> = SyntheticEvent<T>;
export interface MouseEvent<T = Element> extends SyntheticEvent<T> {
  clientX: number;
}
export interface KeyboardEvent<T = Element> extends SyntheticEvent<T> {
  key: string;
}
export type EventHandler<E extends SyntheticEvent> = (e: E) => void;
`,
    "/handlers.ts": `import type { ChangeEvent, FormEvent, KeyboardEvent, MouseEvent } from "./eventos";

export function alCambiarNombre(e: ChangeEvent<HTMLInputElement>): string {
  return e.target.value.trim();
}

export function alEnviar(e: FormEvent<HTMLFormElement>): string {
  e.preventDefault();
  return e.currentTarget.method.toUpperCase();
}

export function alTeclear(e: KeyboardEvent<HTMLInputElement>): { enviar: boolean; texto: string } {
  return { enviar: e.key === "Enter", texto: e.currentTarget.value };
}

export function alPulsar(e: MouseEvent<HTMLButtonElement>): string {
  return e.currentTarget.disabled ? "off" : "on";
}
`,
  },
  hints: [
    "El tipo del evento lleva como genérico el elemento donde está el manejador: `ChangeEvent<HTMLInputElement>`.",
    "`currentTarget` ya viene tipado con ese elemento; `target`, en un clic o en un submit, es solo `EventTarget`.",
  ],
};

const refsYFormulario: ExerciseDef = {
  id: "tp-ej-refs-formulario",
  title: "Un buscador con ref al input",
  language: "tsx",
  concepts: ["reactts.eventos-refs"],
  instructions: `Construye en \`/busqueda.tsx\` el componente \`Busqueda({ onBuscar })\`, un formulario con un \`<input name="q">\`, un botón \`Buscar\` (submit) y un botón \`Limpiar\` (\`type="button"\`):

- Al enviar el formulario: \`e.preventDefault()\`, lee el valor del input con una **ref** (\`const inputRef = useRef<HTMLInputElement>(null)\`), quítale los espacios sobrantes (\`trim\`) y, si no queda vacío, llama a \`onBuscar(texto)\`. Si queda vacío, **no** llames a \`onBuscar\` y enfoca el input (\`focus()\`).
- \`Limpiar\` vacía el input y lo enfoca.
- La ref puede ser \`null\` (antes de montar o tras desmontar): protégela con \`?.\` o con un \`if\`, **sin** el operador \`!\`.
- El manejador de envío se extrae del JSX y se tipa como \`(e: FormEvent<HTMLFormElement>)\`. No uses \`document.querySelector\` ni estado para el valor.

${NOTA_TSX} Aquí los tests comprueban además que el texto del código contiene \`useRef<HTMLInputElement>(null)\` y \`FormEvent<HTMLFormElement>\`, y que no hay \`current!\`. \`FormData\` no se simula en este sandbox, por eso se lee la ref.

Qué se prueba: refs al DOM (nulas hasta el montaje), el tipo del evento de formulario y la lectura de un campo sin estado.`,
  starter: {
    "/busqueda.tsx": `export function Busqueda({ onBuscar }: { onBuscar: (q: string) => void }) {
  // TODO: ref al input, manejador de envío tipado y botón Limpiar.
  return (
    <form>
      <input name="q" />
      <button type="submit">Buscar</button>
      <button type="button">Limpiar</button>
    </form>
  );
}
`,
  },
  tests: {
    "/busqueda.test.tsx": `import { render } from "learnreact/dom";
import { Busqueda } from "./busqueda";

function espiarFocus(view: { query: (s: string) => unknown }) {
  const input = view.query("input") as { focus: () => void };
  const contador = { n: 0 };
  input.focus = () => {
    contador.n++;
  };
  return contador;
}

test("envía el texto sin espacios sobrantes y evita el envío del navegador", async () => {
  const buscados: string[] = [];
  const view = await render(<Busqueda onBuscar={(q) => buscados.push(q)} />);
  await view.type("input", "  gatos  ");
  const prevenido = await view.submit("form");
  expect(buscados).toEqual(["gatos"]);
  expect(prevenido).toBe(true);
});

test("el botón Buscar envía el formulario", async () => {
  const buscados: string[] = [];
  const view = await render(<Busqueda onBuscar={(q) => buscados.push(q)} />);
  await view.type("input", "perros");
  await view.click("button[type=submit]");
  expect(buscados).toEqual(["perros"]);
});

test("vacío: no busca y enfoca el input", async () => {
  const buscados: string[] = [];
  const view = await render(<Busqueda onBuscar={(q) => buscados.push(q)} />);
  const enfoques = espiarFocus(view);
  await view.type("input", "   ");
  await view.submit("form");
  expect(buscados).toEqual([]);
  expect(enfoques.n).toBe(1);
});

test("Limpiar vacía el input y lo enfoca", async () => {
  const view = await render(<Busqueda onBuscar={() => {}} />);
  const enfoques = espiarFocus(view);
  await view.type("input", "algo");
  expect(view.value("input")).toBe("algo");
  await view.click("button[type=button]");
  expect(view.value("input")).toBe("");
  expect(enfoques.n).toBe(1);
});

test("el código usa una ref tipada, el evento tipado y no usa !", () => {
  const src = studentFiles()["/busqueda.tsx"];
  expect(src).toMatch(/useRef<HTMLInputElement>\\(null\\)/);
  expect(src).toMatch(/FormEvent<HTMLFormElement>/);
  expect(src).not.toMatch(/current!/);
  expect(src).not.toMatch(/querySelector|getElementById/);
  expect(src).not.toMatch(/useState/);
});
`,
  },
  solution: {
    "/busqueda.tsx": `import { useRef, type FormEvent } from "react";

export function Busqueda({ onBuscar }: { onBuscar: (q: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const texto = inputRef.current?.value.trim() ?? "";
    if (texto === "") {
      inputRef.current?.focus();
      return;
    }
    onBuscar(texto);
  }

  function limpiar() {
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.focus();
    }
  }

  return (
    <form onSubmit={alEnviar}>
      <input name="q" ref={inputRef} />
      <button type="submit">Buscar</button>
      <button type="button" onClick={limpiar}>
        Limpiar
      </button>
    </form>
  );
}
`,
  },
  hints: [
    "`const inputRef = useRef<HTMLInputElement>(null)` y `<input ref={inputRef} />`; `inputRef.current` puede ser `null`.",
    "En un input no controlado, escribir `inputRef.current.value = \"\"` lo vacía.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [propsBoton, defaultsYChildren, eventosTipados, refsYFormulario];
