import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ui-radix-que-aporta",
    kind: "opcion",
    concepts: ["ui.radix-shadcn"],
    difficulty: "base",
    prompt:
      "Tu equipo quiere un diálogo modal accesible y está comparando Radix Primitives con escribir un `<div>` con `onClick`. ¿Qué es lo que Radix aporta?",
    options: opts(
      "Un tema visual completo (colores, tipografía y sombras) listo para usar, que luego se personaliza con CSS",
      "Solo una lista de clases de Tailwind que hay que pegar en cada componente",
      "Comportamiento y accesibilidad sin estilos: sigue los patrones WAI-ARIA y se encarga del foco, el teclado y los atributos `aria-*` y `role`; el aspecto lo pones tú",
      "Un sistema de animaciones que sustituye a las transiciones de CSS",
    ),
    correct: "c",
    explanation:
      "La documentación de Radix Primitives lo describe como una biblioteca de bajo nivel centrada en la accesibilidad: los componentes llegan sin estilos (\"complete control over the look and feel\") y siguen los patrones de diseño WAI-ARIA donde es posible, con gestión del foco, navegación por teclado y atributos `aria` y `role`. La parte visual es tuya. Un tema listo para usar (opción a) es justo lo que Radix NO trae.",
  },
  {
    id: "ui-shadcn-copiar-codigo",
    kind: "opcion",
    concepts: ["ui.radix-shadcn"],
    difficulty: "base",
    prompt:
      "Ejecutas `pnpm dlx shadcn@latest add dialog` en tu proyecto. Según la documentación de shadcn/ui, ¿qué ha cambiado y qué significa \"componentes que copias a tu repo\"?",
    options: opts(
      "Se ha añadido el código del componente a tu proyecto (lo importas desde `@/components/ui/dialog`) y a partir de ahí es tuyo: lo editas ahí; si repites `add` sobre un archivo existente, no lo sobrescribe salvo que pases `--overwrite`",
      "Se ha instalado un paquete `shadcn-ui` en `node_modules`, y `pnpm update` te traerá siempre la última versión del componente",
      "Solo se ha añadido una hoja de estilos; el comportamiento del diálogo sigue viniendo de un servicio externo",
      "Se ha creado un enlace simbólico a un repositorio compartido; editar el componente edita el original para todos los proyectos",
    ),
    correct: "a",
    explanation:
      "shadcn/ui se define a sí mismo como \"not a component library\": \"it is how you build your component library\". Te entrega el código del componente (la CLI lo escribe en tu proyecto; la doc del Dialog lo importa de `@/components/ui/dialog`) y su capa superior está abierta a modificación. La CLI documenta `add` como \"add components and dependencies to your project\" y `--overwrite` (por defecto `false`) para sobrescribir archivos existentes. La consecuencia práctica: no hay una versión del componente que se actualice sola con `pnpm update`; los cambios los revisas tú (por ejemplo con `--diff`).",
  },
  {
    id: "ui-radix-aschild-render",
    kind: "opcion",
    concepts: ["ui.radix-shadcn"],
    difficulty: "trampa",
    prompt:
      "Con `@radix-ui/react-dialog` 1.3.6 y React 19, renderizas esto en el servidor (`renderToStaticMarkup`). ¿Qué HTML obtienes?",
    code: code("tsx", `
<Dialog.Root>
  <Dialog.Trigger asChild>
    <a href="/ayuda">Abrir</a>
  </Dialog.Trigger>
</Dialog.Root>
`),
    options: opts(
      "`<button type=\"button\"><a href=\"/ayuda\">Abrir</a></button>`: Radix siempre renderiza su propio `<button>`",
      "`<a href=\"/ayuda\">Abrir</a>` sin cambios: `asChild` solo afecta a los eventos, no a los atributos",
      "Un error: `asChild` solo admite componentes propios, no elementos del DOM como `<a>`",
      "Un único `<a href=\"/ayuda\" type=\"button\" aria-haspopup=\"dialog\" aria-expanded=\"false\" data-state=\"closed\">Abrir</a>`: no hay `<button>`, el hijo recibe las props del trigger",
    ),
    correct: "d",
    explanation:
      "Con `asChild`, Radix no renderiza su elemento por defecto: clona al hijo y le pasa las props y el comportamiento (así lo describe su guía de composición). El resultado real es un único `<a>` que conserva su `href` y recibe `aria-haspopup=\"dialog\"`, `aria-expanded=\"false\"` y `data-state=\"closed\"`; también recibe `type=\"button\"`, pensado para el `<button>` por defecto. Por eso la guía advierte que cambiar el elemento te hace responsable de la accesibilidad: un enlace que abre un diálogo sigue siendo un enlace para un lector de pantalla.",
  },
  {
    id: "ui-radix-slot-fusion",
    kind: "predecir",
    concepts: ["ui.radix-shadcn"],
    difficulty: "trampa",
    prompt:
      "Esta función es una versión simplificada de la lógica con la que `Slot` (el mecanismo de `asChild`) fusiona las props del primitivo con las del hijo (la real también concatena `aria-describedby` y devuelve el resultado del manejador del hijo). ¿Qué imprime?",
    code: code("js", `
function mergeProps(slotProps, childProps) {
  const merged = { ...childProps };
  for (const name in childProps) {
    const s = slotProps[name];
    const c = childProps[name];
    if (/^on[A-Z]/.test(name)) {
      if (s && c) merged[name] = (...args) => { c(...args); s(...args); };
      else if (s) merged[name] = s;
    } else if (name === "style") {
      merged[name] = { ...s, ...c };
    } else if (name === "className") {
      merged[name] = [s, c].filter(Boolean).join(" ");
    }
  }
  return { ...slotProps, ...merged };
}

const log = [];
const props = mergeProps(
  { className: "boton", title: "del Slot", onClick: () => log.push("slot"), style: { color: "red", margin: "4px" } },
  { className: "enlace", title: "del hijo", onClick: () => log.push("hijo"), style: { color: "blue" } },
);
props.onClick();
console.log(props.className);
console.log(props.title);
console.log(JSON.stringify(props.style));
console.log(log.join(","));
`),
    options: opts(
      "enlace\ndel hijo\n{\"color\":\"blue\"}\nhijo,slot",
      "boton enlace\ndel hijo\n{\"color\":\"blue\",\"margin\":\"4px\"}\nhijo,slot",
      "boton enlace\ndel Slot\n{\"color\":\"red\",\"margin\":\"4px\"}\nslot,hijo",
      "boton\ndel Slot\n{\"color\":\"red\",\"margin\":\"4px\"}\nslot",
    ),
    correct: "b",
    explanation:
      "Sigue la lógica del `mergeProps` de `@radix-ui/react-slot` (1.5.4), con las simplificaciones indicadas: las clases se concatenan (primero las del Slot), los estilos se mezclan con el hijo ganando en los conflictos (`color` queda en azul y `margin` se conserva), los manejadores `on*` se encadenan (primero el del hijo y luego el del Slot) y cualquier otra prop, como `title`, la gana el hijo. Por eso un `className` pasado a un primitivo con `asChild` no pisa el del hijo: se suma.",
  },
  {
    id: "ui-radix-trigger-cerrado",
    kind: "opcion",
    concepts: ["ui.radix-shadcn", "a11y.fundamentos"],
    difficulty: "trampa",
    prompt:
      "Renderizas en el servidor un `Dialog.Root` cerrado con `Dialog.Trigger` (con `@radix-ui/react-dialog` 1.3.6). ¿Qué atributos de accesibilidad tiene el botón del trigger?",
    options: opts(
      "Ninguno hasta que el diálogo se abre: Radix los añade al abrir",
      "`aria-expanded=\"false\"` y `aria-controls` apuntando al `id` del contenido, que todavía no existe en el DOM",
      "`aria-haspopup=\"dialog\"` y `aria-expanded=\"false\"` (además de `data-state=\"closed\"`), y todavía sin `aria-controls`; este llega con el contenido abierto",
      "`role=\"dialog\"` y `aria-expanded=\"false\"`",
    ),
    correct: "c",
    explanation:
      "Ejecutado con la versión indicada: el trigger cerrado sale como `<button type=\"button\" aria-haspopup=\"dialog\" aria-expanded=\"false\" data-state=\"closed\">`. Con el diálogo abierto, `aria-expanded` pasa a `\"true\"` y aparece `aria-controls` con el `id` del contenido, que es el elemento con `role=\"dialog\"` (el trigger nunca lleva ese rol). Es el tipo de detalle que se pierde en un `<div onClick>` casero, y la razón de usar una primitiva.",
  },
  {
    id: "ui-clsx-valores",
    kind: "opcion",
    concepts: ["ui.variantes"],
    difficulty: "trampa",
    prompt: "Con `clsx` 2.1.1, ¿qué devuelve esta llamada?",
    code: code("js", `
import { clsx } from "clsx";

clsx("a", 0, NaN, true, 1, { b: "x", c: 0, d: [] }, ["e", null, ["f"]], "");
`),
    options: opts(
      "`\"a 1 b d e f\"`",
      "`\"a 0 1 b e f\"`",
      "`\"a 0 NaN true 1 b d e f\"`",
      "`\"a 1 b c d e f\"`",
    ),
    correct: "a",
    explanation:
      "`clsx` descarta los valores falsos (`0`, `NaN`, `null`, `\"\"`) y los booleanos sueltos, pero conserva los números verdaderos (`1`). En un objeto incluye las claves cuyo valor es verdadero: `c: 0` queda fuera, pero `d: []` es verdadero (un array vacío lo es en JavaScript), así que `d` entra. Los arrays se aplanan. Comprobado ejecutando la librería.",
  },
  {
    id: "ui-twmerge-asimetria",
    kind: "opcion",
    concepts: ["ui.variantes"],
    difficulty: "trampa",
    prompt:
      "Con `tailwind-merge` 3.x, ¿qué devuelven `twMerge(\"p-4 px-2\")` y `twMerge(\"px-2 p-4\")`?",
    options: opts(
      "`\"px-2\"` en las dos: la clase más específica siempre gana",
      "`\"p-4\"` en las dos: `px-2` es redundante porque `p-4` ya cubre todos los lados",
      "`\"p-4 px-2\"` en las dos: dos clases distintas nunca se fusionan",
      "`\"p-4 px-2\"` y `\"p-4\"`: una clase posterior que cubre a una anterior la elimina, pero una posterior más específica no elimina a la general",
    ),
    correct: "d",
    explanation:
      "`tailwind-merge` resuelve conflictos con la regla \"la última gana\": `p-4` posterior sustituye a `px-2` (por eso `\"px-2 p-4\"` da `\"p-4\"`), pero `px-2` posterior solo afina el padding horizontal y no conflictúa con el `p-4` anterior en los ejes verticales, así que se conservan ambas (`\"p-4 px-2\"`). Comprobado ejecutando la librería. Fíjate en que sin la fusión, una clase como `px-2 py-1 p-3` NO daría padding de 12px por todos lados.",
  },
  {
    id: "ui-orden-css-no-cadena",
    kind: "opcion",
    concepts: ["ui.variantes", "ui.tailwind"],
    difficulty: "trampa",
    prompt:
      "Un componente concatena clases con `clsx`, sin `tailwind-merge`: `clsx(\"px-3\", \"px-2\")` produce `\"px-3 px-2\"`. Con Tailwind v4 (4.3.3), ¿qué relleno horizontal tiene el elemento y por qué?",
    options: opts(
      "`px-2` (8px): la última clase de la cadena `class` gana",
      "`px-3` (12px): en el CSS generado `.px-2` va antes que `.px-3`, así que gana `.px-3` con independencia del orden en la cadena",
      "Ninguno de los dos: el navegador descarta ambas clases por conflicto",
      "Indefinido: depende del navegador y a veces gana una y a veces la otra",
    ),
    correct: "b",
    explanation:
      "El orden de las clases dentro del atributo `class` no cuenta en CSS; cuenta el orden de las reglas en la hoja de estilos (con la misma especificidad, la regla posterior gana). Compilando Tailwind 4.3.3, `.px-2` se emite antes que `.px-3`, así que `px-3` gana aunque `px-2` esté al final de la cadena. Es justo lo que documenta `tailwind-merge`: \"The order of the classes in the `className` string doesn't matter at all\", por eso hay que eliminar la clase en conflicto en vez de confiar en el orden.",
  },
  {
    id: "ui-cva-null-undefined",
    kind: "predecir",
    concepts: ["ui.variantes"],
    difficulty: "trampa",
    prompt:
      "Este modelo reproduce cómo `cva` trata los valores por defecto. ¿Qué imprime?",
    code: code("js", `
function elegir(variantes, porDefecto, props) {
  const clases = [];
  for (const nombre in variantes) {
    const dado = props[nombre];
    if (dado === null) continue;
    const clave = String(dado ?? porDefecto[nombre]);
    clases.push(variantes[nombre][clave] ?? "");
  }
  return clases.filter(Boolean).join(" ");
}

const variantes = {
  tono: { azul: "azul", rojo: "rojo" },
  tam: { sm: "sm", md: "md" },
};
const porDefecto = { tono: "azul", tam: "md" };

console.log(elegir(variantes, porDefecto, {}));
console.log(elegir(variantes, porDefecto, { tono: undefined }));
console.log(elegir(variantes, porDefecto, { tono: null }));
console.log(elegir(variantes, porDefecto, { tam: "xl" }));
`),
    options: opts(
      "azul md\nazul md\nmd\nazul",
      "azul md\nmd\nmd\nazul md",
      "azul md\nazul md\nazul md\nazul",
      "azul md\nazul md\nazul\nazul md",
    ),
    correct: "a",
    explanation:
      "`undefined` (o no pasar la prop) deja que mande el valor por defecto; `null` lo desactiva explícitamente (no se aplica ni el valor por defecto); y un valor que no existe en las variantes (`\"xl\"`) no aplica ninguna clase y tampoco cae al valor por defecto. Es el mismo comportamiento que he comprobado ejecutando `class-variance-authority` 0.7.1: `btn({ variant: null })` no incluye clases de `variant`, y con un tamaño inexistente solo quedan las demás clases. Esta función es un modelo propio, no el código de la librería.",
  },
  {
    id: "ui-cva-compuestas",
    kind: "opcion",
    concepts: ["ui.variantes"],
    difficulty: "base",
    prompt:
      "Con este `cva` (class-variance-authority 0.7.1), ¿qué devuelve `boton({ variant: \"ghost\", size: \"lg\" })`?",
    code: code("ts", `
const boton = cva("btn", {
  variants: {
    variant: { default: "bg-blue-600 text-white", ghost: "bg-transparent" },
    size: { sm: "h-8 px-3", lg: "h-11 px-8" },
  },
  compoundVariants: [{ variant: "ghost", size: "lg", class: "font-bold" }],
  defaultVariants: { variant: "default", size: "sm" },
});
`),
    options: opts(
      "`\"btn bg-transparent h-11 px-8\"`: las variantes compuestas no se aplican si se pasa la prop explícitamente",
      "`\"btn font-bold\"`: la variante compuesta sustituye a las simples",
      "`\"btn bg-transparent h-11 px-8 font-bold\"`: base, variantes en el orden de la configuración y, al final, la compuesta porque se cumplen sus dos condiciones",
      "`\"btn bg-blue-600 text-white h-8 px-3 bg-transparent h-11 px-8 font-bold\"`: se suman los valores por defecto y los pasados",
    ),
    correct: "c",
    explanation:
      "El orden de salida es la clase base, las clases de cada variante en el orden en que se declaran en `variants` y, después, las `compoundVariants` cuyas condiciones se cumplen todas. Los valores explícitos reemplazan a los `defaultVariants` (no se suman). Comprobado ejecutando la librería: `\"btn bg-transparent h-11 px-8 font-bold\"`. Si cambias `size` a `\"sm\"`, la compuesta deja de aplicarse.",
  },
  {
    id: "ui-cva-variantprops-tipos",
    kind: "opcion",
    concepts: ["ui.variantes", "reactts.props-discriminadas"],
    difficulty: "trampa",
    prompt:
      "Con TypeScript 5.9 y `class-variance-authority` 0.7.1, ¿qué pasa con esta asignación?",
    code: code("ts", `
import { cva, type VariantProps } from "class-variance-authority";

const boton = cva("btn", {
  variants: {
    intent: { primary: "bg-blue-600", secondary: "bg-white" },
    disabled: { true: "opacity-50", false: null },
  },
  defaultVariants: { intent: "primary" },
});

type Props = VariantProps<typeof boton>;
const p: Props = { disabled: "true" };
`),
    options: opts(
      "Compila: `cva` convierte `disabled` a cadena en tiempo de ejecución, así que los tipos aceptan `\"true\"`",
      "Error TS2322 porque falta la prop `intent`, que es obligatoria",
      "Compila: `Props` es `Record<string, string>`",
      "Error TS2322: las claves `true` y `false` se tipan como `boolean | null | undefined`, así que `\"true\"` no es asignable, aunque en tiempo de ejecución la librería lo aceptaría",
    ),
    correct: "d",
    explanation:
      "Comprobado con el compilador: `VariantProps<typeof boton>` es `{ intent?: \"primary\" | \"secondary\" | null | undefined; disabled?: boolean | null | undefined }`. Las claves `true`/`false` de una variante se convierten en `boolean`; todas las props son opcionales (con `defaultVariants` o sin ellos) y admiten `null` y `undefined`. En ejecución, `boton({ disabled: \"true\" })` sí aplica `opacity-50` (la librería usa la cadena como clave), pero el tipo lo rechaza con TS2322: es el tipo el que protege tu API.",
  },
];
