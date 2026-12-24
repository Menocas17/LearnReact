import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "react-form-value-sin-onchange",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "base",
    prompt:
      "En el editor de DevBoard, el campo «Estimación» está escrito así y el usuario dice que no puede teclear nada. ¿Qué ocurre exactamente?",
    code: code("tsx", `
const [horas, setHoras] = useState("2");

return <input type="number" value={horas} />;
`),
    options: opts(
      "Se puede escribir con normalidad: el valor \"2\" es solo el valor inicial",
      "React lo trata como campo controlado pero sin quien actualice el estado: el campo queda de solo lectura (el valor mostrado sigue siendo el del estado) y avisa en la consola de que falta `onChange` (o `readOnly`, o usar `defaultValue`)",
      "Se puede escribir, pero `horas` no se entera: el input y el estado quedan desincronizados",
      "TypeScript lo rechaza al compilar, así que el código nunca llega al navegador",
    ),
    correct: "b",
    explanation:
      "Con `value` el input está controlado: React fuerza que muestre lo que dice el estado. Sin `onChange` nada cambia el estado, así que lo que teclea el usuario se revierte. Ejecutado con React 19.3, el input siguió valiendo \"fijo\" tras intentar escribir y la consola dijo: «You provided a `value` prop to a form field without an `onChange` handler. This will render a read-only field. If the field should be mutable use `defaultValue`. Otherwise, set either `onChange` or `readOnly`». Es un aviso de React en ejecución, no un error de tipos.",
  },
  {
    id: "react-form-defaultvalue-solo-inicial",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "`EditorTarea` está así y el padre la muestra siempre en el mismo lugar del árbol, cambiando solo la prop `tarea` (de la tarea 1, «uno», a la tarea 2, «dos»). El usuario no escribió nada. ¿Qué muestra el input tras el cambio?",
    code: code("tsx", `
function EditorTarea({ tarea }: { tarea: Tarea }) {
  return <input defaultValue={tarea.titulo} />;
}
`),
    options: opts(
      "«dos»: `defaultValue` se vuelve a leer en cada render",
      "Vacío: React descarta el valor del input al cambiar la prop",
      "«uno»: `defaultValue` solo se usa al crear el input; después el valor lo guarda el DOM, y React no lo sustituye mientras el componente siga montado",
      "Un error en la consola: `defaultValue` no puede cambiar entre renders",
    ),
    correct: "c",
    explanation:
      "En un input no controlado, el JSX solo especifica el valor inicial (react.dev: «It does not control what the value should be right now»). Ejecutado con React 19.3, tras cambiar la prop el input siguió mostrando «uno»; y con una `key` distinta por tarea (`<EditorTarea key={tarea.id} …/>`) mostró «dos». Es exactamente el síntoma del ticket #1203.",
  },
  {
    id: "react-form-no-controlado-a-controlado",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "Este input arranca sin errores, pero al teclear la primera letra aparece un aviso en la consola de React. ¿Cuál es la causa?",
    code: code("tsx", `
const [fecha, setFecha] = useState();

return <input value={fecha} onChange={(e) => setFecha(e.target.value)} />;
`),
    options: opts(
      "`fecha` empieza siendo `undefined` (input no controlado) y pasa a ser un string (controlado): React avisa de que un input no puede cambiar de uno a otro; se arregla inicializando con `useState(\"\")`",
      "`value` no puede ser un string: debe ser un número o un objeto Date",
      "`onChange` se ejecuta antes que `setFecha` y React lo detecta como una condición de carrera",
      "El aviso no existe: React trata `undefined` igual que una cadena vacía",
    ),
    correct: "a",
    explanation:
      "react.dev: un input no puede cambiar entre controlado y no controlado durante su vida; el valor de un campo controlado debe ser siempre un string, nunca `undefined` ni `null`. Ejecutado con React 19.3, con `useState(undefined)` y un `value` que pasaba a string se registró «A component is changing an uncontrolled input to be controlled…». Con `null` el aviso fue distinto («`value` prop on `input` should not be null…»). La solución es `useState(\"\")`, o `value={fecha ?? \"\"}`.",
  },
  {
    id: "react-form-valor-es-string",
    kind: "predecir",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "`e.target.value` de un input, incluso de `type=\"number\"`, es siempre un string (DOM). Este código simula lo que ocurre al sumar y comparar valores de campo. ¿Qué imprime?",
    code: code("js", `
const estimacion = "2";
console.log(estimacion + 1);
console.log(Number(estimacion) + 1);
console.log("10" < "9");
console.log(Number("10") < Number("9"));
console.log(Number(""));
`),
    options: opts(
      "3\n3\nfalse\nfalse\n0",
      "21\n3\ntrue\ntrue\n0",
      "21\n3\nfalse\nfalse\nNaN",
      "21\n3\ntrue\nfalse\n0",
    ),
    correct: "d",
    explanation:
      "Con strings, `+` concatena (`\"2\" + 1` es `\"21\"`) y `<` compara por orden alfabético (`\"10\" < \"9\"` es true porque `\"1\"` va antes que `\"9\"`). Al convertir con `Number`, la suma y la comparación son numéricas, y un campo vacío (`\"\"`) se convierte en 0, no en NaN: si «vacío» tiene un significado propio en tu formulario, compruébalo antes de convertir.",
  },
  {
    id: "react-form-onchange-sin-set",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "Un campo «Cantidad» controlado solo debe aceptar dígitos. El estado vale \"12\" y el usuario teclea una «a». ¿Qué ve?",
    code: code("tsx", `
function manejar(e: ChangeEvent<HTMLInputElement>) {
  if (/^\\d*$/.test(e.target.value)) setCantidad(e.target.value);
}

return <input value={cantidad} onChange={manejar} />;
`),
    options: opts(
      "«12a»: el navegador ya cambió el valor y React no lo toca",
      "«12»: como no se llama a `setCantidad`, el estado sigue siendo «12» y React vuelve a dejar en el input el valor del estado, así que la letra no aparece",
      "«12», pero con un aviso de React por no actualizar el estado en `onChange`",
      "El campo se vacía, porque el valor rechazado invalida el estado",
    ),
    correct: "b",
    explanation:
      "En un input controlado, lo que se ve es siempre el valor que dices con `value`. Si `onChange` no actualiza el estado, el input vuelve al valor anterior: la tecla se «rechaza». Ejecutado con React 19.3, al teclear «12a» el input siguió valiendo «12» sin ningún aviso, y al teclear «125» pasó a «125». Es un uso legítimo: el handler decide qué valores acepta.",
  },
  {
    id: "react-form-checkbox-checked",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "base",
    prompt: "¿Cuál de estos checkboxes está controlado por el booleano `activo` y se puede marcar y desmarcar?",
    options: opts(
      "`<input type=\"checkbox\" value={activo} onChange={(e) => setActivo(e.target.value)} />`",
      "`<input type=\"checkbox\" checked={activo} />`",
      "`<input type=\"checkbox\" defaultChecked={activo} onChange={(e) => setActivo(e.target.checked)} />`",
      "`<input type=\"checkbox\" checked={activo} onChange={(e) => setActivo(e.target.checked)} />`",
    ),
    correct: "d",
    explanation:
      "Un checkbox se controla con `checked` (no con `value`) y se lee `e.target.checked` en `onChange` (react.dev). La a usa `value`, que en un checkbox es el dato que se envía, no si está marcado. La b es un campo controlado sin `onChange`: queda de solo lectura. La c usa `defaultChecked`, que solo da el estado inicial: el input es no controlado aunque además avises al estado. Ejecutado con React 19.3, la variante d alternó de false a true al marcarla.",
  },
  {
    id: "react-form-select-value",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "base",
    prompt:
      "Quieres un `<select>` de orden controlado por el estado `orden` (\"fecha\" o \"titulo\"), que muestre elegida la opción que diga el estado. ¿Cuál es la forma correcta en React?",
    options: opts(
      "`<select value={orden} onChange={(e) => setOrden(e.target.value)}>` con una `<option value=\"fecha\">` y otra `<option value=\"titulo\">`",
      "Poner `selected` en la `<option>` que coincida con `orden`",
      "`<select selected={orden} onChange={(e) => setOrden(e.target.value)}>`",
      "`<select defaultValue={orden} onChange={(e) => setOrden(e.target.value)}>`",
    ),
    correct: "a",
    explanation:
      "En React, la opción elegida de un `<select>` controlado se indica con `value` en el propio `<select>`; react.dev dice que `selected` en una `<option>` no está soportado. La d usa `defaultValue`, que da solo el valor inicial: el select sería no controlado. Lo mismo pasa con `<textarea>`: se controla con `value`, y no admite hijos (`<textarea>texto</textarea>` no está permitido).",
  },
  {
    id: "react-form-key-reset",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "base",
    prompt:
      "`EditorTarea` usa inputs no controlados (`defaultValue`) y debe empezar desde cero cada vez que se elige otra tarea, descartando lo escrito. ¿Qué le indica a React que recree el componente y sus inputs?",
    options: opts(
      "Renombrar la prop `tarea` a `tareaActual`",
      "Llamar dos veces seguidas a `setTareaElegida` en el padre",
      "Darle una `key` distinta por tarea: `<EditorTarea key={tarea.id} tarea={tarea} />`",
      "Añadir un atributo `name` único a cada input",
    ),
    correct: "c",
    explanation:
      "react.dev (Preserving and Resetting State): React conserva el estado de un componente mientras siga en la misma posición del árbol; una `key` diferente hace que lo recree desde cero, incluidos los elementos del DOM. Ejecutado con React 19.3: tras escribir «borrador» y cambiar la `key`, el input quedó con el `defaultValue` de la nueva tarea.",
  },
  {
    id: "react-form-input-file",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt: "Quieres subir un adjunto a una tarea con `<input type=\"file\">`. ¿Cuál de estas afirmaciones es correcta?",
    options: opts(
      "Se controla con `value={archivo}` y `onChange`, como cualquier otro input",
      "`e.target.value` devuelve la ruta real del archivo en el disco, para que el servidor la lea",
      "No dispara `onChange`: los archivos solo se pueden leer con un efecto",
      "Siempre es no controlado: el usuario elige el archivo y tú lo lees en `e.target.files` (una lista de `File`); desde código no puedes asignarle un valor",
    ),
    correct: "d",
    explanation:
      "La documentación archivada de React lo dice así: un `<input type=\"file\" />` es siempre no controlado porque su valor solo lo puede fijar el usuario. MDN añade que `files` es un `FileList` con objetos `File`, que `value` incluye siempre `C:\\fakepath\\` delante del nombre (no es la ruta real) y que asignarlo desde script no tiene efecto. Ejecutado con React 19.3, un `<input type=\"file\" onChange>` recibió el evento `change`. (react.dev ya no documenta este caso en la página de `<input>`, de ahí la referencia a la documentación archivada.)",
  },
  {
    id: "react-form-submit-prevent-default",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "base",
    prompt:
      "El formulario del editor tiene `<form onSubmit={guardar}>` y un botón de envío, y `guardar` no llama a `e.preventDefault()`. ¿Qué pasa al pulsar «Guardar»?",
    options: opts(
      "Por defecto, el navegador envía los datos del formulario a la URL actual y recarga la página: se pierde el estado de React",
      "React llama a `preventDefault` por ti en todos los `onSubmit`",
      "No pasa nada especial: `onSubmit` solo se dispara si el formulario es válido y la página nunca se recarga",
      "Se lanza un error porque falta el atributo `action`",
    ),
    correct: "a",
    explanation:
      "react.dev: por defecto el navegador envía los datos a la URL actual y refresca la página; llamar a `e.preventDefault()` en el handler anula ese comportamiento. Ejecutado con React 19.3, un handler de `onSubmit` vio `defaultPrevented` en `false` y en `true` justo después de llamar a `preventDefault()`. (La recarga misma no se puede medir fuera de un navegador; es el comportamiento documentado.) Un `<button>` dentro de un `<form>` sin `type` también envía el formulario.",
  },
  {
    id: "react-form-cuando-no-controlado",
    kind: "opcion",
    concepts: ["react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "¿En cuál de estos casos basta con un input no controlado, sin estado por pulsación (`defaultValue` más una ref o `FormData`)?",
    options: opts(
      "Un buscador que filtra la lista de tareas a cada pulsación",
      "Un botón «Guardar» que se desactiva mientras el título está vacío",
      "Un campo de comentario cuyo texto solo se lee una vez, al enviar el formulario",
      "Un campo que convierte a mayúsculas lo que se escribe mientras se escribe",
    ),
    correct: "c",
    explanation:
      "Los tres primeros necesitan el valor en cada pulsación para que la interfaz cambie: eso es lo que da el estado en un campo controlado (react.dev: «`onChange` … fires on every keystroke»). Si el valor solo importa al enviar, un input no controlado es más sencillo: no hay estado ni renders por tecla. Ejecutado con React 19.3, un `defaultValue` más una ref bastó para leer lo escrito sin ningún `onChange`.",
  },
];
