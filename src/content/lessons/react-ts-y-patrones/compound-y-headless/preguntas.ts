import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rtp-clonar-hijos-envueltos",
    kind: "opcion",
    concepts: ["patrones.compound"],
    difficulty: "trampa",
    prompt:
      "Esta versión de `Tabs` inyecta `active` en sus hijos con `Children.map` y `cloneElement`. El consumidor envuelve una pestaña en su propio componente `ConIcono`. ¿Qué HTML produce el uso de abajo (con `active=\"b\"`)?",
    code: code("tsx", `
function Tabs({ children, active }) {
  return (
    <div>
      {Children.map(children, (child) =>
        cloneElement(child, { active: child.props.value === active }),
      )}
    </div>
  );
}

function Tab({ value, active, children }) {
  return <button aria-selected={active}>{children}</button>;
}

function ConIcono({ value, children }) {
  return <Tab value={value}>★ {children}</Tab>;
}

<Tabs active="b">
  <Tab value="a">Uno</Tab>
  <ConIcono value="b">Dos</ConIcono>
</Tabs>
`),
    options: opts(
      "`Dos` sale con `aria-selected=\"true\"`: `cloneElement` llega hasta el `Tab` que renderiza `ConIcono`.",
      "`Dos` no recibe `aria-selected`: `cloneElement` solo añade `active` al hijo directo (`ConIcono`), que no lo reenvía a `Tab`. Con contexto, `Tab` leería cuál es la activa sin importar cuántos componentes lo envuelvan.",
      "React lanza un error porque `cloneElement` solo admite elementos del DOM.",
      "Las dos pestañas salen con `aria-selected=\"true\"`.",
    ),
    correct: "b",
    explanation:
      "`Children.map` solo ve los elementos que `Tabs` recibe en `children`, no lo que esos componentes renderizan por dentro (la documentación avisa de que `children` no incluye el resultado de renderizar los componentes). `cloneElement` añade `active` a `ConIcono`, pero este no lo pasa a `Tab`; el HTML es `<button aria-selected=\"false\">Uno</button><button>★ Dos</button>`. Los compound components con contexto resuelven esto: `Tab` lee el contexto del `Tabs` más cercano por encima, sin depender de quién lo rodea.",
  },
  {
    id: "rtp-contexto-sin-proveedor",
    kind: "opcion",
    concepts: ["patrones.compound"],
    difficulty: "base",
    prompt:
      "Alguien usa `<Tab value=\"a\" />` fuera de cualquier `<Tabs>`. El contexto se creó con `null` por defecto y `Tab` lo lee con un `!`. ¿Qué ocurre al renderizar?",
    code: code("tsx", `
const TabsContext = createContext<{ selected: string } | null>(null);

function Tab({ value }: { value: string }) {
  const { selected } = useContext(TabsContext)!;
  return <button aria-selected={selected === value}>{value}</button>;
}
`),
    options: opts(
      "Se renderiza con `aria-selected=\"false\"`: sin proveedor React usa un contexto vacío.",
      "React avisa en consola y no renderiza nada.",
      "`selected` es `undefined`, así que el botón sale sin `aria-selected`.",
      "Lanza un `TypeError` al renderizar (no se puede desestructurar `null`): el `!` solo silencia a TypeScript. Lo habitual es un hook `useTabsContext` que lance un error explícito.",
    ),
    correct: "d",
    explanation:
      "Sin proveedor, `useContext` devuelve el valor por defecto que se pasó a `createContext`, aquí `null`. Desestructurarlo da `TypeError: Cannot destructure property 'selected' of ... as it is null`. El operador `!` de TypeScript no existe en ejecución. Un hook propio que compruebe `null` y lance un error del estilo «`<Tab>` debe usarse dentro de `<Tabs>`» convierte un fallo críptico en un mensaje útil, y estrecha el tipo para quien lo usa.",
  },
  {
    id: "rtp-proveedor-mas-cercano",
    kind: "predecir",
    concepts: ["patrones.compound"],
    difficulty: "trampa",
    prompt:
      "Simulación en JavaScript puro de cómo se resuelve un contexto con proveedores anidados (el valor lo da el proveedor más cercano por encima; sin ninguno, el valor por defecto). ¿Qué imprime?",
    code: code("js", `
const pila = [];

function crearContexto(porDefecto) {
  return {
    proveer(valor, render) {
      pila.push(valor);
      try {
        render();
      } finally {
        pila.pop();
      }
    },
    leer: () => (pila.length > 0 ? pila[pila.length - 1] : porDefecto),
  };
}

const Tabs = crearContexto("sin Tabs");
const lecturas = [];

lecturas.push(Tabs.leer());
Tabs.proveer("externo", () => {
  lecturas.push(Tabs.leer());
  Tabs.proveer("interno", () => {
    lecturas.push(Tabs.leer());
  });
  lecturas.push(Tabs.leer());
});
lecturas.push(Tabs.leer());

console.log(lecturas.join(" | "));
`),
    options: opts(
      "sin Tabs | externo | interno | externo | sin Tabs",
      "sin Tabs | externo | externo | externo | sin Tabs",
      "sin Tabs | externo | interno | interno | sin Tabs",
      "externo | externo | interno | externo | externo",
    ),
    correct: "a",
    explanation:
      "Es la regla de `useContext`: el valor es el del proveedor más cercano por encima del componente. Dentro del interno se lee `interno`; al salir, vuelve a ser `externo`; fuera de todos, el valor por defecto. Por eso dos `Tabs` anidados o en hermanos son independientes: cada `Tab` habla con el suyo.",
  },
  {
    id: "rtp-ids-duplicados",
    kind: "opcion",
    concepts: ["patrones.compound"],
    difficulty: "trampa",
    prompt:
      "Una librería construye los ids con el valor de la pestaña: `id={\"tab-\" + value}` y `aria-controls={\"panel-\" + value}`. En la misma página hay dos `Tabs`, ambos con una pestaña `value=\"general\"`. ¿Cuál es el problema?",
    options: opts(
      "Ninguno: React añade un prefijo distinto a cada componente.",
      "React lanza un error en cuanto detecta dos ids iguales.",
      "Los ids se repiten en el documento (React no avisa), y `aria-controls`/`aria-labelledby` dejan de apuntar sin ambigüedad. Hay que generar el prefijo por instancia con `useId`.",
      "`useId` no sirve aquí: solo vale para ids de `<label>` y `<input>`.",
    ),
    correct: "c",
    explanation:
      "React no reescribe los `id` que escribes: el HTML resultante tiene dos `id=\"tab-general\"`. Un `id` debe ser único en el documento, y los atributos ARIA que lo referencian resuelven al primero que encuentren. `useId` está pensado justo para esto: genera un id único por llamada y por componente, y sirve para atributos de accesibilidad como `aria-describedby`; el patrón es `useId()` en `Tabs` y `${baseId}-tab-${value}` en cada pieza.",
  },
  {
    id: "rtp-proveedor-con-undefined",
    kind: "opcion",
    concepts: ["patrones.compound"],
    difficulty: "trampa",
    prompt:
      "El contexto tiene \"light\" como valor por defecto. Un `Boton` lo lee con `useContext`. ¿Qué lee dentro de `<ThemeContext value={undefined}>`?",
    code: code("tsx", `
const ThemeContext = createContext("light");

function Boton() {
  return <button>{String(useContext(ThemeContext))}</button>;
}

<ThemeContext value={undefined}>
  <Boton />
</ThemeContext>
`),
    options: opts(
      "`undefined`: el valor por defecto solo se usa cuando no hay ningún proveedor encima; un proveedor con `value={undefined}` proporciona `undefined`.",
      "\"light\": `undefined` se interpreta como ausencia de valor.",
      "React lanza un error porque `value` no puede ser `undefined`.",
      "\"light\", pero React avisa en consola.",
    ),
    correct: "a",
    explanation:
      "El valor por defecto de `createContext` es un último recurso para cuando **no hay** proveedor. Si hay uno, manda su `value`, aunque sea `undefined`. De ahí la costumbre de crear el contexto con `null` y comprobarlo en un hook: distingue «sin proveedor» de «proveedor con valor». En React 19 el contexto se renderiza directamente como proveedor (`<ThemeContext value=...>`); `.Provider` sigue funcionando.",
  },
  {
    id: "rtp-siguiente-simulacion",
    kind: "predecir",
    concepts: ["patrones.headless"],
    difficulty: "trampa",
    prompt:
      "La lógica de teclado de unas pestañas, extraída a una función pura. ¿Qué imprime?",
    code: code("js", `
function siguiente(values, actual, tecla, disabled = []) {
  const n = values.length;
  const paso = tecla === "ArrowRight" ? 1 : tecla === "ArrowLeft" ? -1 : 0;
  if (paso === 0) return null;
  let i = values.indexOf(actual);
  for (let k = 0; k < n; k++) {
    i = (i + paso + n) % n;
    if (!disabled.includes(values[i])) return values[i];
  }
  return null;
}

const v = ["a", "b", "c", "d"];
console.log(
  [
    siguiente(v, "d", "ArrowRight"),
    siguiente(v, "a", "ArrowLeft"),
    siguiente(v, "a", "ArrowRight", ["b", "c"]),
    siguiente(v, "b", "Tab"),
    siguiente(v, "a", "ArrowRight", ["b", "c", "d"]),
  ]
    .map(String)
    .join(","),
);
`),
    options: opts(
      "a,d,d,null,null",
      "a,d,b,null,a",
      "a,d,d,null,a",
      "a,c,d,null,a",
    ),
    correct: "c",
    explanation:
      "Desde `d`, la flecha derecha vuelve a `a`; desde `a`, la izquierda va a `d`. Con `b` y `c` deshabilitadas, desde `a` se salta a `d`. `Tab` no es una tecla de la función: `null`, y así el navegador sigue con su comportamiento normal. Con todas las demás deshabilitadas, la única candidata que queda tras dar la vuelta es la propia `a`. Una función así se prueba sin React ni DOM: esa es la ventaja de separar el comportamiento.",
  },
  {
    id: "rtp-hook-no-comparte-estado",
    kind: "opcion",
    concepts: ["patrones.headless"],
    difficulty: "trampa",
    prompt:
      "`Barra` y `Lateral` llaman cada una a `useTabs({ values })`. El usuario pulsa la pestaña «b» en `Barra`. ¿Qué pestaña está activa en `Lateral`?",
    code: code("tsx", `
function Barra() {
  const tabs = useTabs({ values: ["a", "b"] });
  /* … pestañas horizontales … */
}

function Lateral() {
  const tabs = useTabs({ values: ["a", "b"] });
  /* … lista vertical … */
}

// <Barra /> y <Lateral /> en la misma pantalla
`),
    options: opts(
      "La «b»: al ser el mismo hook, comparten el estado.",
      "La «b», pero solo después de un nuevo render del padre.",
      "Ninguna: el hook no guarda estado, solo lo calcula.",
      "La «a» (la inicial): cada llamada a un hook tiene su propio estado. Para sincronizarlas, el estado se sube a un padre común (por ejemplo, con un contexto).",
    ),
    correct: "d",
    explanation:
      "Los custom hooks comparten **lógica con estado**, no el estado en sí: cada llamada es completamente independiente de las demás (documentación de React). Para que dos componentes compartan la pestaña activa, hay que levantar el estado a un padre y pasarlo, o ponerlo en un contexto: es justo lo que hace un compound component construido sobre un hook headless.",
  },
  {
    id: "rtp-roving-tabindex",
    kind: "opcion",
    concepts: ["patrones.headless"],
    difficulty: "base",
    prompt:
      "Una lista de cuatro pestañas (`role=\"tab\"`) donde la segunda está activa. ¿Qué `tabIndex` deben llevar para que el teclado funcione como pide la guía WAI-ARIA (la tecla Tab entra a la lista una vez y las flechas mueven entre pestañas)?",
    options: opts(
      "`0` en las cuatro: así Tab pasa por todas.",
      "`0` en la activa y `-1` en las otras tres (*roving tabindex*): Tab entra en la lista por la pestaña activa y las flechas mueven el foco entre ellas.",
      "`0` en la primera y `-1` en las demás, siempre.",
      "`-1` en las cuatro y el foco solo se mueve con JavaScript.",
    ),
    correct: "b",
    explanation:
      "La técnica se llama *roving tabindex*: solo el elemento que debe estar en la secuencia de Tab lleva `tabindex=\"0\"` y el resto `-1`; al mover el foco con las flechas, se intercambian. En las pestañas, el foco entra por la pestaña activa y Tab saca el foco de la lista. Con `0` en todas, el usuario de teclado tendría que pulsar Tab cuatro veces; con `-1` en todas, la lista no sería alcanzable con Tab.",
  },
  {
    id: "rtp-aria-pestanas",
    kind: "opcion",
    concepts: ["patrones.headless"],
    difficulty: "base",
    prompt:
      "En el patrón de pestañas de WAI-ARIA, ¿cómo se relacionan la pestaña y su panel?",
    options: opts(
      "La pestaña lleva `aria-controls` con el id de su panel y `aria-selected=\"true\"` si está activa; el panel lleva `aria-labelledby` con el id de su pestaña.",
      "El panel lleva `aria-controls` con el id de su pestaña, y la pestaña activa usa `aria-current=\"page\"`.",
      "Las pestañas usan `aria-expanded` para indicar cuál está abierta, y los paneles `aria-hidden` sin más.",
      "No hace falta relacionarlos: los roles `tab` y `tabpanel` ya implican la asociación por posición en el DOM.",
    ),
    correct: "a",
    explanation:
      "Es lo que describe la guía de prácticas de autoría de WAI-ARIA: el contenedor tiene `role=\"tablist\"`, cada pestaña `role=\"tab\"` con `aria-selected` (`true` en la activa) y `aria-controls` hacia su `tabpanel`, y cada panel `role=\"tabpanel\"` con `aria-labelledby` hacia su pestaña. `aria-expanded` y `aria-current` corresponden a otros patrones.",
  },
  {
    id: "rtp-activacion-manual",
    kind: "opcion",
    concepts: ["patrones.headless"],
    difficulty: "trampa",
    prompt:
      "Cada panel de las pestañas carga sus datos de una API y tarda un segundo en mostrarse. El usuario recorre las pestañas con las flechas. ¿Qué recomienda la guía WAI-ARIA para el patrón de pestañas?",
    options: opts(
      "Activación automática siempre: la pestaña se activa en cuanto recibe el foco.",
      "Que las flechas no muevan el foco, solo el ratón.",
      "Activación manual: las flechas mueven el foco entre pestañas y Enter o Espacio activan la pestaña. La automática se recomienda solo cuando los paneles se muestran sin latencia apreciable.",
      "Cargar todos los paneles al montar y usar siempre activación automática.",
    ),
    correct: "c",
    explanation:
      "La guía recomienda que las pestañas se activen automáticamente al recibir el foco, pero solo si el panel se muestra sin latencia apreciable; si no, la activación manual (Enter o Espacio) evita lanzar una carga por cada pestaña que se cruza al pulsar flechas. El hook `useTabs` de la lección usa activación automática, que es la que encaja cuando el contenido ya está en memoria.",
  },
  {
    id: "rtp-dos-presentaciones",
    kind: "opcion",
    concepts: ["patrones.headless"],
    difficulty: "base",
    prompt:
      "El equipo necesita las mismas pestañas, accesibles por teclado, en la ficha de producto (barra horizontal) y en un panel lateral (lista vertical con otros estilos). ¿Qué diseño separa mejor el comportamiento de la presentación?",
    options: opts(
      "Copiar el componente y cambiar el CSS en la copia.",
      "Un único componente `Tabs` con una prop `variant=\"horizontal\" | \"lateral\"` y ramas dentro para cada marcado.",
      "Que `Tabs` use `Children.map` para inyectar el estilo adecuado en cada hijo.",
      "Un hook `useTabs` que lleva el estado, el teclado y los atributos ARIA, y dos componentes que solo ponen el marcado y los estilos.",
    ),
    correct: "d",
    explanation:
      "Un componente headless entrega el comportamiento (estado, teclado, ARIA) sin imponer elementos ni estilos, y cada presentación lo usa con su propio marcado: la lógica se escribe, y se prueba, una sola vez. Copiar duplica el teclado y la accesibilidad (y cada copia se arregla por separado); la prop `variant` acumula ramas de marcado dentro de un componente que nació para otra cosa; `Children.map` ya vimos que es frágil.",
  },
];
