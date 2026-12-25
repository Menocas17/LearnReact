import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rtp-props-planas-compilan",
    kind: "opcion",
    concepts: ["reactts.props-discriminadas"],
    difficulty: "base",
    prompt:
      "Un `Toast` declara sus props así. ¿Qué dice el compilador del uso de la última línea y qué verá el usuario?",
    code: code("tsx", `
type ToastProps = {
  tone: "info" | "error";
  message: string;
  onRetry?: () => void;
};

function Toast(props: ToastProps) { /* … */ }

<Toast tone="error" message="No se pudo guardar" />
`),
    options: opts(
      "Error TS2322: falta `onRetry`, que es obligatorio en los toasts de error.",
      "Compila sin errores: nada relaciona `tone` con `onRetry`, así que el toast de error puede mostrarse sin forma de reintentar.",
      "Compila, pero React lanza una excepción al renderizar porque falta `onRetry`.",
      "Error TS2741: `onRetry` debe ser `undefined` cuando `tone` no es `\"info\"`.",
    ),
    correct: "b",
    explanation:
      "Con propiedades opcionales sueltas, TypeScript no sabe que `onRetry` solo tiene sentido con `tone: \"error\"`: cada propiedad se valida por separado y todas las combinaciones compilan, incluidas las imposibles. Una unión discriminada por `tone` es la forma de decirle al compilador qué propiedades acompañan a cada valor. React no comprueba tipos: en ejecución simplemente no habría botón.",
  },
  {
    id: "rtp-desestructurar-union",
    kind: "opcion",
    concepts: ["reactts.props-discriminadas"],
    difficulty: "trampa",
    prompt:
      "Las props ya son una unión discriminada, pero el componente desestructura `onRetry` en la firma. ¿Qué ocurre con el compilador de TypeScript 5.9?",
    code: code("tsx", `
type ToastProps =
  | { tone: "info"; message: string }
  | { tone: "error"; message: string; onRetry: () => void };

function Toast({ tone, message, onRetry }: ToastProps) {
  return tone === "error" ? (
    <button onClick={onRetry}>Reintentar</button>
  ) : (
    <p>{message}</p>
  );
}
`),
    options: opts(
      "Compila: tras comprobar `tone === \"error\"` todas las variables desestructuradas quedan estrechadas.",
      "Error en `onClick={onRetry}`: `onRetry` puede ser `undefined`, y `onClick` no admite `undefined`.",
      "Error TS2339 en la desestructuración: la variante `info` no declara `onRetry`. Se arregla añadiendo `onRetry?: never` a esa variante.",
      "Error TS2322: no se puede desestructurar una unión; hay que usar siempre `props.tone` y `props.onRetry`.",
    ),
    correct: "c",
    explanation:
      "Desestructurar es leer propiedades de la unión completa, y `onRetry` no existe en todas sus variantes, de modo que `TS2339: Property 'onRetry' does not exist on type 'ToastProps'`. Desestructurar sí se puede (y desde TypeScript 4.6 estrecha las variables hermanas), pero para que la propiedad exista hay que declararla en la otra variante como `onRetry?: never`: así su tipo es `undefined` ahí y `(() => void) | undefined` en la unión. Usar `props.onRetry` dentro de un `if (props.tone === \"error\")` también compila.",
  },
  {
    id: "rtp-omit-colapsa-union",
    kind: "opcion",
    concepts: ["reactts.props-discriminadas"],
    difficulty: "trampa",
    prompt: "¿Qué dice el compilador de la última línea?",
    code: code("ts", `
type ButtonProps =
  | { kind: "link"; href: string; className: string }
  | { kind: "action"; onPress: () => void; className: string };

type SinClase = Omit<ButtonProps, "className">;

const b: SinClase = { kind: "link", href: "/" };
`),
    options: opts(
      "Compila: `Omit` quita `className` de cada miembro y conserva la unión.",
      "Error TS2353: `Omit` no distribuye sobre la unión; usa `keyof` de la unión entera, que solo contiene las claves comunes (`kind` y `className`), así que `href` se pierde.",
      "Error de tipos porque `Omit` no admite uniones como primer argumento.",
      "Error TS2322: falta `onPress`, que también es obligatorio en `SinClase`.",
    ),
    correct: "b",
    explanation:
      "`Omit<T, K>` se define con `Pick<T, Exclude<keyof T, K>>`, y `keyof (A | B)` es solo lo que A y B tienen en común. El resultado es `{ kind: \"link\" | \"action\" }`: se pierden `href` y `onPress` y con ellos la discriminación. Para envolver componentes con props discriminadas hace falta un `Omit` distributivo: `T extends unknown ? Omit<T, K> : never`.",
  },
  {
    id: "rtp-variable-no-fresca",
    kind: "opcion",
    concepts: ["reactts.props-discriminadas"],
    difficulty: "trampa",
    prompt:
      "La unión no declara `onRetry` en la variante `info`. ¿Qué pasa con la última línea, donde el objeto llega por una variable?",
    code: code("ts", `
type ToastProps =
  | { tone: "info"; message: string }
  | { tone: "error"; message: string; onRetry: () => void };

const datos = { tone: "info" as const, message: "Hecho", onRetry: () => {} };
const props: ToastProps = datos;
`),
    options: opts(
      "Compila: la comprobación de propiedades sobrantes solo se aplica a literales de objeto frescos, y `datos` ya cumple lo que pide la variante `info`. Declarar `onRetry?: never` en esa variante lo rechazaría.",
      "Error TS2353: `onRetry` es una propiedad sobrante en la variante `info`.",
      "Error TS2322: `tone: \"info\"` no puede ir con `onRetry`, porque TypeScript lo deduce de la unión.",
      "Error TS2322: un objeto declarado con `as const` no puede asignarse a una unión.",
    ),
    correct: "a",
    explanation:
      "Las propiedades sobrantes solo se comprueban al asignar un literal de objeto directamente. Una variable intermedia es asignable a `{ tone: \"info\"; message: string }` por tener todo lo requerido y se ignora el resto. Con `onRetry?: never` en la variante `info`, la propiedad sobrante ya no es inocua: su tipo `() => void` no es asignable a `undefined` y el compilador la rechaza, también si llega por una variable (TS2322).",
  },
  {
    id: "rtp-tipos-no-existen",
    kind: "predecir",
    concepts: ["reactts.props-discriminadas"],
    difficulty: "trampa",
    prompt:
      "Los tipos desaparecen al compilar. Este código JavaScript hace lo que haría un `Toast` tipado con unión discriminada, pero recibe los datos de una API. ¿Qué imprime?",
    code: code("js", `
function accionesDelToast(props) {
  if (props.tone === "error") return [props.onRetry()];
  return [];
}

const respuesta = JSON.parse('{"tone":"error","message":"Sin red"}');
try {
  console.log(accionesDelToast(respuesta).length);
} catch (e) {
  console.log(e.constructor.name);
}
`),
    options: opts("0", "1", "undefined", "TypeError"),
    correct: "d",
    explanation:
      "`JSON.parse` devuelve algo que no pasó por el compilador: el objeto tiene `tone: \"error\"` pero no `onRetry`, y llamar a `undefined()` lanza `TypeError`. Las uniones discriminadas protegen el código que escribes, no los datos externos: para eso hace falta validar en ejecución (en el módulo de TypeScript viste Zod).",
  },
  {
    id: "rtp-value-undefined-pasa-a-controlado",
    kind: "opcion",
    concepts: ["patrones.controlado-no-controlado"],
    difficulty: "trampa",
    prompt:
      "El nombre llega de una API, así que empieza siendo `undefined`. ¿Qué ocurre cuando llega el dato (React 19)?",
    code: code("tsx", `
function Perfil({ id }: { id: string }) {
  const [nombre, setNombre] = useState<string | undefined>();

  useEffect(() => {
    cargarNombre(id).then(setNombre);
  }, [id]);

  return <input value={nombre} onChange={(e) => setNombre(e.target.value)} />;
}
`),
    options: opts(
      "Todo va bien: React trata `undefined` como cadena vacía hasta que llega el dato y no avisa de nada.",
      "El input nace no controlado y pasa a controlado: React avisa en consola de ese cambio, aunque muestre el nombre. Se evita con `useState(\"\")` o `value={nombre ?? \"\"}`.",
      "React lanza un error y desmonta el componente.",
      "El input se queda no controlado para siempre y no muestra el nombre que llega.",
    ),
    correct: "b",
    explanation:
      "Con `value={undefined}` React considera el input no controlado; cuando `value` pasa a ser una cadena, lo trata como controlado y emite el aviso «A component is changing an uncontrolled input to be controlled». El valor sí se muestra, pero el cambio de modo es un error de diseño: un input no puede cambiar de modo durante su vida. La documentación pide que `value` sea siempre una cadena (nunca `null` ni `undefined`), por ejemplo con `?? \"\"`.",
  },
  {
    id: "rtp-simulacion-controlado",
    kind: "predecir",
    concepts: ["patrones.controlado-no-controlado"],
    difficulty: "trampa",
    prompt:
      "Simulación en JavaScript puro de la lógica de un componente que acepta `value` o `defaultValue` (sin React). ¿Qué imprime?",
    code: code("js", `
function crearCampo({ value, defaultValue, onChange }) {
  let interno = defaultValue;
  const controlado = value !== undefined;
  const actual = () => (controlado ? value : interno);
  return {
    leer: actual,
    escribir(siguiente) {
      if (Object.is(siguiente, actual())) return;
      if (!controlado) interno = siguiente;
      onChange?.(siguiente);
    },
  };
}

const avisos = [];
const libre = crearCampo({ defaultValue: "a", onChange: (v) => avisos.push(v) });
const fijo = crearCampo({ value: "a", onChange: (v) => avisos.push(v) });

libre.escribir("b");
fijo.escribir("b");
fijo.escribir("a");
console.log(libre.leer(), fijo.leer(), avisos.join(","));
`),
    options: opts("b a b,b", "b b b,b", "b a b", "b a b,b,a"),
    correct: "a",
    explanation:
      "El campo libre guarda su propio estado: pasa a \"b\" y avisa. El controlado no cambia por sí mismo: `fijo.leer()` sigue siendo \"a\" hasta que el padre cambie `value`, pero sí avisa del cambio pedido (\"b\"). La última escritura (\"a\") es igual al valor actual del campo fijo, así que no avisa. Avisos: \"b\" y \"b\".",
  },
  {
    id: "rtp-value-sin-onchange",
    kind: "opcion",
    concepts: ["patrones.controlado-no-controlado"],
    difficulty: "base",
    prompt: "El usuario intenta escribir en este campo. ¿Qué ocurre?",
    code: code("tsx", `
function Apellido() {
  return <input value="Pérez" />;
}
`),
    options: opts(
      "Puede escribir: React guarda el texto en un estado interno y `value` es solo el valor inicial.",
      "El campo acepta el texto, pero al perder el foco vuelve a \"Pérez\".",
      "No puede cambiarlo: sigue mostrando \"Pérez\" y React avisa en consola de que es un campo de solo lectura sin `onChange` (hay que usar `defaultValue`, `onChange` o `readOnly`).",
      "React lanza un error al renderizar porque `value` exige `onChange`.",
    ),
    correct: "c",
    explanation:
      "Pasar `value` hace el input controlado: React fuerza que siempre muestre ese valor. Sin `onChange` nadie puede actualizarlo, así que el campo es de solo lectura, y React avisa con un `console.error` (no una excepción). `defaultValue` es el valor inicial editable; `readOnly` declara la intención de que no se edite.",
  },
  {
    id: "rtp-default-value-solo-al-montar",
    kind: "opcion",
    concepts: ["patrones.controlado-no-controlado"],
    difficulty: "trampa",
    prompt:
      "El padre renderiza primero `<EditarNombre usuario={{ id: 1, nombre: \"Ana\" }} />` y, después de elegir otro usuario en una lista, `<EditarNombre usuario={{ id: 2, nombre: \"Luis\" }} />` en el mismo sitio. ¿Qué muestra el input tras el cambio y cómo se corrige?",
    code: code("tsx", `
function EditarNombre({ usuario }) {
  return <input defaultValue={usuario.nombre} />;
}
`),
    options: opts(
      "\"Luis\": `defaultValue` se vuelve a leer en cada render.",
      "Un campo vacío: React desmonta el input cuando cambia `defaultValue`.",
      "\"Ana\", y la única salida es convertir el input en controlado con `value` y `onChange`.",
      "\"Ana\": `defaultValue` solo se lee al montar el input. Con `key={usuario.id}` React crea un input nuevo que parte del `defaultValue` actual.",
    ),
    correct: "d",
    explanation:
      "Un input no controlado solo usa `defaultValue` al crearse; los cambios posteriores de esa prop no se reflejan, y como el input sigue en la misma posición del árbol, React lo reutiliza (y conserva lo que el usuario hubiera escrito). Cambiar la `key` hace que React lo trate como otro elemento y lo recree. Convertirlo en controlado también funciona, pero no es la única opción.",
  },
  {
    id: "rtp-copiar-prop-en-estado",
    kind: "opcion",
    concepts: ["patrones.controlado-no-controlado"],
    difficulty: "trampa",
    prompt:
      "El padre guarda `valor` en su estado y tiene un botón «Vaciar» que hace `setValor(\"\")`. El usuario escribió «hola» en el campo y pulsa «Vaciar». ¿Qué muestra el input?",
    code: code("tsx", `
function Campo({ value, onChange }) {
  const [texto, setTexto] = useState(value);
  return (
    <input
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        onChange(e.target.value);
      }}
    />
  );
}

// Padre: <Campo value={valor} onChange={setValor} />
`),
    options: opts(
      "Vacío: `value` cambió y el componente se actualiza con él.",
      "Un error de React por tener dos fuentes de verdad.",
      "\"hola\": `useState(value)` solo usa `value` como valor inicial; el componente guarda una copia y el padre ya no lo gobierna, aunque el padre crea que es controlado.",
      "\"hola\" solo hasta el siguiente render del padre, que lo sincroniza.",
    ),
    correct: "c",
    explanation:
      "El argumento de `useState` solo se usa en el primer render; React ignora los cambios posteriores. El componente tiene su estado propio (`texto`) y por tanto no es controlado: dos fuentes de verdad que divergen. El camino correcto es leer `value` directamente en el input (como hace `useControllableState`), o recrear el componente con `key` si quieres reiniciarlo.",
  },
  {
    id: "rtp-control-never-rechazada",
    kind: "opcion",
    concepts: ["reactts.props-discriminadas", "patrones.controlado-no-controlado"],
    difficulty: "base",
    prompt:
      "Un campo declara sus props como unión: controlado (`value` y `onChange` obligatorios, sin `defaultValue`) o no controlado (`defaultValue` opcional, `onChange` opcional, sin `value`). ¿Cuál de estos usos NO compila?",
    code: code("ts", `
type Controlado = { value: string; onChange: (v: string) => void; defaultValue?: never };
type NoControlado = { value?: never; defaultValue?: string; onChange?: (v: string) => void };
type CampoProps = Controlado | NoControlado;
`),
    options: opts(
      "`<Campo value=\"a\" />`: controlado sin `onChange`",
      "`<Campo defaultValue=\"a\" onChange={guardar} />`",
      "`<Campo value=\"a\" onChange={guardar} />`",
      "`<Campo />`",
    ),
    correct: "a",
    explanation:
      "Un `value` sin `onChange` solo encaja en la variante controlada, que exige `onChange`: es el error que React solo avisaría en ejecución (campo de solo lectura) y que aquí se detecta al compilar. Los otros tres encajan en alguna variante. Ojo: un `value` de tipo `string | undefined` sí compila, porque TypeScript lo descompone en las dos variantes; la protección no cubre el `undefined` que llega de datos.",
  },
];
