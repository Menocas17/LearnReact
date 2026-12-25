import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rhf-register-forma",
    kind: "opcion",
    concepts: ["forms.rhf"],
    difficulty: "base",
    prompt:
      "En React Hook Form 7, `<input {...register(\"email\")} />` esparce en el input lo que devuelve `register`. ¿Qué devuelve y cómo obtiene la librería el valor del campo?",
    options: opts(
      "`{ value, onChange }`: guarda cada valor en un estado interno y lo pasa como prop `value`",
      "`{ defaultValue }`: lee el valor una sola vez, al montar el campo",
      "`{ name, onChange, onBlur, ref }`: el input es no controlado y la librería lee el valor del propio elemento del DOM a través de la `ref`",
      "Un objeto con el valor y un setter, como `useState`",
    ),
    correct: "c",
    explanation:
      "Comprobado con react-hook-form 7.94: `register(\"x\")` devuelve exactamente las claves `name`, `onChange`, `onBlur` y `ref`. Su documentación explica que `register` lee el valor a través de la `ref` del `<input>` real; la librería abraza los componentes no controlados y los inputs nativos. El valor vive en el DOM y se consulta cuando hace falta (al validar o al enviar), no se copia a un estado de React en cada pulsación.",
  },
  {
    id: "rhf-renders-register-vs-estado",
    kind: "opcion",
    concepts: ["forms.rhf", "react.formularios-controlados"],
    difficulty: "trampa",
    prompt:
      "Dos formularios con un único campo de texto. Uno es controlado con `useState` (`value` + `onChange`) y el otro usa `register` de React Hook Form (con los valores por defecto y sin validación). Escribes «abc», una letra cada vez. ¿Cuántos renders EXTRA, después del inicial, hace el componente que contiene el formulario en cada caso? (Medido con React 19.3 y RHF 7.94.)",
    options: opts(
      "`useState`: 3 renders extra. `register`: 0 renders extra",
      "`useState`: 1 render extra. `register`: 3 renders extra",
      "Los dos: 3 renders extra, porque React siempre vuelve a renderizar al escribir",
      "Los dos: 0 renders extra, porque React agrupa las pulsaciones",
    ),
    correct: "a",
    explanation:
      "Con `useState`, cada pulsación llama a `setState` con un valor nuevo y el componente se renderiza de nuevo: 3 letras, 3 renders. Con `register` el input es no controlado: el valor vive en el DOM y escribir no pasa por el estado de React, así que el componente no se vuelve a renderizar (medimos 0 extra). No cuentes el render inicial de `useForm`: usa la diferencia. Es la razón de que React Hook Form describa su enfoque como aislar re-renders.",
  },
  {
    id: "rhf-watch-vs-usewatch",
    kind: "opcion",
    concepts: ["forms.rhf"],
    difficulty: "trampa",
    prompt:
      "Quieres mostrar en un `<p>` lo que se escribe en el campo `nombre`. Opción A: `const nombre = watch(\"nombre\")` en el componente que llama a `useForm`. Opción B: un componente hijo que hace `useWatch({ control, name: \"nombre\" })` y pinta el `<p>`. Escribes tres letras. ¿Qué componentes se vuelven a renderizar? (Medido con RHF 7.94.)",
    options: opts(
      "A: solo el hijo. B: todo el formulario",
      "En las dos opciones: solo el `<p>`, porque React Hook Form nunca renderiza el formulario",
      "En las dos opciones: el formulario completo, porque `watch` y `useWatch` son equivalentes",
      "A: el componente del formulario (3 renders extra). B: solo el hijo que llama a `useWatch`; el componente del formulario no se renderiza de nuevo",
    ),
    correct: "d",
    explanation:
      "La documentación de `useWatch` dice que la única diferencia con `watch` está en el nivel raíz: `useWatch` solo vuelve a renderizar el componente que lo llama, y recomienda ponerlo en un hijo para que no se renderice el que posee el formulario. Lo medimos: con `watch` en la raíz el formulario hizo 3 renders extra; con `useWatch` en un hijo, el padre 0 y el hijo 3. Suscribirte a un valor tiene un precio: decide en qué componente pagarlo.",
  },
  {
    id: "rhf-mode-defecto",
    kind: "opcion",
    concepts: ["forms.rhf"],
    difficulty: "trampa",
    prompt:
      "Un campo `email` con `required` y un `pattern`. El formulario usa la configuración por defecto de `useForm` (`mode: \"onSubmit\"`, `reValidateMode: \"onChange\"`). El usuario escribe «x», pulsa Enviar y aparece el error «Sin arroba». Después, sin volver a enviar, escribe «x@y». ¿Qué ve? (Comprobado con RHF 7.94.)",
    options: opts(
      "El error se queda hasta pulsar Enviar otra vez",
      "El error desaparece al escribir, porque tras un envío fallido los campos se revalidan en cada cambio (`reValidateMode: \"onChange\"`)",
      "El error desaparece solo al salir del campo",
      "No ve ningún error en ningún momento, porque `mode: \"onSubmit\"` desactiva la validación",
    ),
    correct: "b",
    explanation:
      "Con `mode: \"onSubmit\"` la primera validación ocurre al enviar (escribir «x» antes no mostró nada). Una vez enviado, `reValidateMode` (por defecto `\"onChange\"`) decide cuándo se revalidan los campos con error: en cada cambio. Por eso el error desaparece al escribir «x@y» y el siguiente envío pasa. Si `reValidateMode` fuera `\"onSubmit\"`, el error seguiría hasta el siguiente envío (también lo comprobamos).",
  },
  {
    id: "rhf-mode-onblur",
    kind: "opcion",
    concepts: ["forms.rhf"],
    difficulty: "trampa",
    prompt:
      "Con `useForm({ mode: \"onBlur\" })` y un campo con `minLength: 3`, SIN haber enviado nunca el formulario: el usuario escribe «x», sale del campo y aparece «corto». Vuelve al campo y escribe «xyz», sin salir de él. ¿Qué muestra la pantalla? (Comprobado con RHF 7.94.)",
    options: opts(
      "El error desaparece en cuanto la letra válida lo corrige",
      "Aparece otro error distinto",
      "Sigue mostrando «corto» hasta que el usuario vuelva a salir del campo (blur)",
      "El formulario se envía solo al tener un valor válido",
    ),
    correct: "c",
    explanation:
      "Antes del primer envío, `mode: \"onBlur\"` valida solo en blur: escribir no revalida, así que el error se queda hasta el siguiente blur. Lo comprobamos ejecutando RHF: tras escribir «xyz» el mensaje seguía siendo «corto». `reValidateMode` solo entra en juego después de un envío. Si quieres feedback al instante, `onChange`; si prefieres validar al salir y luego limpiar en cada tecla, `onTouched`.",
  },
  {
    id: "rhf-resolver-ignora-reglas",
    kind: "opcion",
    concepts: ["forms.rhf", "forms.zod"],
    difficulty: "trampa",
    prompt:
      "Un formulario usa `useForm({ resolver: zodResolver(esquema) })`, donde `esquema` exige `a` con al menos 1 carácter, y además registra el campo con `register(\"a\", { required: \"Obligatorio\", minLength: { value: 5, message: \"Mínimo 5\" } })`. El usuario escribe «abc» y envía. ¿Qué ocurre?",
    options: opts(
      "Se envía sin errores: con un `resolver`, las reglas de `register` (`required`, `minLength`…) no se usan; manda el esquema",
      "Aparece «Mínimo 5»: las reglas de `register` se aplican siempre, el esquema solo añade las suyas",
      "Aparecen los dos mensajes a la vez",
      "Lanza una excepción por mezclar las dos formas",
    ),
    correct: "a",
    explanation:
      "La documentación de `useForm` es explícita: un resolver no se puede usar junto con los validadores integrados (`required`, `min`…); solo corre el resolver. Lo comprobamos: «abc» cumple el esquema, se envió `{ a: \"abc\" }` y no apareció ningún error de `minLength: 5`. Elige un lado: reglas en `register` o un esquema en el `resolver`, no ambos.",
  },
  {
    id: "zod-mensaje-por-defecto",
    kind: "opcion",
    concepts: ["forms.zod"],
    difficulty: "base",
    prompt:
      "Con Zod 4 (4.6.7), ¿qué mensaje de error ve el usuario si no personalizas nada y `nombre` tiene menos de 3 caracteres?",
    code: code("ts", `
const esquema = z.object({
  nombre: z.string().min(3),
});
`),
    options: opts(
      "\"Required\"",
      "\"Too small: expected string to have >=3 characters\", en inglés: para el usuario hay que personalizarlo",
      "\"String must contain at least 3 character(s)\"",
      "Una cadena vacía: Zod solo da el código del error",
    ),
    correct: "b",
    explanation:
      "Ejecutado con Zod 4.6.7, el mensaje es «Too small: expected string to have >=3 characters» (el de «String must contain at least 3 character(s)» era el de Zod 3). Los mensajes por defecto están en inglés y no están pensados para un usuario final. Se personalizan en el propio check, `z.string().min(3, \"Mínimo 3 caracteres\")` (o `{ error: \"…\" }`), y en bloque con `z.config()` y un locale. La precedencia, de mayor a menor, es: check, esquema, parse, global y locale.",
  },
  {
    id: "zod-input-number-string",
    kind: "opcion",
    concepts: ["forms.zod", "forms.rhf"],
    difficulty: "trampa",
    prompt:
      "Un campo `<input type=\"number\" {...register(\"edad\")} />` con el esquema `z.object({ edad: z.number(\"Indica un número\") })` y `zodResolver`. El usuario escribe 20 y envía. ¿Qué pasa? (Comprobado con RHF 7.94 y Zod 4.6.7.)",
    options: opts(
      "`onValid` recibe `{ edad: 20 }`: RHF convierte según `type=\"number\"`",
      "Falla la validación con «Indica un número»: el valor llega como el string \"20\"; hace falta `valueAsNumber: true` en `register` o `z.coerce.number()` en el esquema",
      "Lanza una excepción por comparar un string con un número",
      "`onValid` recibe `{ edad: \"20\" }`: Zod acepta strings numéricos",
    ),
    correct: "b",
    explanation:
      "Un input del DOM entrega siempre un string, aunque sea `type=\"number\"`, y `z.number()` no convierte. El envío falló con el mensaje del esquema. Con `register(\"edad\", { valueAsNumber: true })` el valor llegó como 20 (number) y `onValid` recibió `{ edad: 20 }`; con `z.coerce.number()` el esquema convierte, y también funcionó. Ojo: con `valueAsNumber`, un campo vacío da `NaN`, que `z.number()` rechaza.",
  },
  {
    id: "zod-input-vs-output-useform",
    kind: "opcion",
    concepts: ["forms.zod", "forms.rhf"],
    difficulty: "trampa",
    prompt:
      "Un esquema con `alias: z.string().default(\"anon\")` y `edad: z.coerce.number()` se usa así. ¿Qué dice el compilador de TypeScript 5.9 (strict) con `@hookform/resolvers` 7 y Zod 4.6?",
    code: code("tsx", `
const esquema = z.object({
  email: z.email(),
  alias: z.string().default("anon"),
  edad: z.coerce.number(),
});

const form = useForm<z.infer<typeof esquema>>({
  resolver: zodResolver(esquema),
});
`),
    options: opts(
      "Compila: `z.infer` es siempre el tipo correcto para `useForm`",
      "Error por falta de `defaultValues`",
      "Error TS2322 en `resolver`: el genérico único fija entrada y salida al mismo tipo, pero con `.default()` y `z.coerce` difieren. Hay que omitir el genérico o escribir `useForm<z.input<typeof esquema>, unknown, z.output<typeof esquema>>`",
      "Compila, pero falla al ejecutar porque `z.coerce` no funciona con RHF",
    ),
    correct: "c",
    explanation:
      "Comprobado con el compilador: da TS2322 en `resolver`. Un esquema tiene un tipo de entrada (`z.input`: `alias?: string`, `edad: unknown` con `z.coerce.number()`) y otro de salida (`z.output`, igual a `z.infer`: `alias: string`, `edad: number`). Pasar un solo genérico a `useForm` los fuerza a ser el mismo tipo y choca con `zodResolver`. Las dos formas que compilan (también lo comprobamos) son dejar que se infiera o dar los tres genéricos, como pide el README de `@hookform/resolvers`.",
  },
  {
    id: "zod-refine-path",
    kind: "opcion",
    concepts: ["forms.zod"],
    difficulty: "trampa",
    prompt:
      "Con `zodResolver`, el esquema comprueba que `pass` y `pass2` coinciden con un `.refine` sobre el objeto, SIN indicar `path`. Al enviar con contraseñas distintas, ¿en qué campo muestra RHF el mensaje `errors.pass2?.message`? (Comprobado con RHF 7.94 y Zod 4.6.7.)",
    code: code("ts", `
const esquema = z
  .object({ pass: z.string(), pass2: z.string() })
  .refine((d) => d.pass === d.pass2, { error: "Las contraseñas no coinciden" });
`),
    options: opts(
      "En `pass2`, porque es el último campo del objeto",
      "En `pass`, el primer campo que se compara",
      "En ambos campos a la vez",
      "En ninguno: el error no queda asociado a un campo (`errors.pass2` es `undefined`). Hay que indicar `path: [\"pass2\"]`",
    ),
    correct: "d",
    explanation:
      "Un `.refine` sobre el objeto produce un issue con `path` vacío, que no corresponde a ningún campo. Lo comprobamos: `errors.pass2` quedó `undefined` y el mensaje apareció bajo la clave vacía `\"\"`, que ningún `<p>` de campo lee. Con `{ path: [\"pass2\"], error: \"…\" }` el error llegó a `errors.pass2`. Es el bug típico de «el esquema falla pero el formulario no dice nada».",
  },
  {
    id: "zod-flatten-servidor",
    kind: "opcion",
    concepts: ["forms.zod"],
    difficulty: "base",
    prompt:
      "El mismo `esquema` de Zod se importa en el cliente y en una Server Action. La acción valida el `FormData` y devuelve los errores por campo. Con `email: \"x\"` y `pass: \"123\"` (mensajes «Email no válido» y «Mínimo 8»), ¿qué forma tiene `errores`? (Comprobado con Zod 4.6.7.)",
    code: code("ts", `
const r = esquema.safeParse(Object.fromEntries(formData));
if (!r.success) {
  return { errores: z.flattenError(r.error).fieldErrors };
}
`),
    options: opts(
      "`{ email: [\"Email no válido\"], pass: [\"Mínimo 8\"] }`: un array de mensajes por campo",
      "`{ email: { message: \"Email no válido\" }, pass: { message: \"Mínimo 8\" } }`, como en RHF",
      "`[{ path: [\"email\"], message: \"…\" }, …]`: la lista de issues",
      "`{ formErrors: [], fieldErrors: { … } }`: el objeto completo",
    ),
    correct: "a",
    explanation:
      "`z.flattenError(error)` devuelve `{ formErrors, fieldErrors }`; al quedarte con `.fieldErrors` obtienes un array de mensajes por campo. Es la forma de un objeto serializable que puedes devolver desde la acción y volver a mostrar en el formulario. `z.treeifyError` da un árbol anidado y la lista cruda está en `error.issues`. La doc de Zod marca `z.formatError()` como obsoleta en favor de `treeifyError`.",
  },
];
