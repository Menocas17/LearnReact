import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "formularios-ratio-de-contraste",
    kind: "predecir",
    concepts: ["a11y.fundamentos"],
    difficulty: "trampa",
    prompt:
      "Este código aplica la fórmula de WCAG (luminancia relativa y ratio) a tres grises sobre fondo blanco y marca si alcanzan 4,5:1. ¿Qué imprime?",
    code: code("js", `
const canal = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminancia = ([r, g, b]) => 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
const ratio = (a, b) => {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (claro + 0.05) / (oscuro + 0.05);
};

const blanco = [255, 255, 255];
const grises = [[0, 0, 0], [118, 118, 118], [119, 119, 119]];
console.log(grises.map((g) => ratio(g, blanco).toFixed(2) + (ratio(g, blanco) >= 4.5 ? " ok" : " no")).join(","));
`),
    options: opts(
      "21.00 ok,4.54 ok,4.48 no",
      "21.00 ok,4.54 ok,4.48 ok",
      "21.00 ok,4.48 no,4.54 ok",
      "21.00 ok,4.54 no,4.48 no",
    ),
    correct: "a",
    explanation:
      "El gris 118 (#767676) sobre blanco da 4,54:1 y es el gris más claro que pasa AA con texto normal; el 119 (#777777) da 4,48:1 y se queda a una décima, y no pasa: WCAG no permite redondear (4,499 no cumple 4,5). Negro sobre blanco es 21:1, el máximo posible. El orden de los argumentos no importa: la fórmula usa siempre la luminancia mayor arriba.",
  },
  {
    id: "formularios-validez-campo",
    kind: "predecir",
    concepts: ["html.formularios"],
    difficulty: "trampa",
    prompt:
      "Este código simula las banderas de validez de un campo con required, minlength=4 y pattern=\"[0-9]+\" para cuatro valores escritos por el usuario. ¿Qué imprime?",
    code: code("js", `
function validez({ required, minLength, pattern }, valor) {
  return {
    valueMissing: Boolean(required) && valor === "",
    tooShort: valor !== "" && minLength !== undefined && valor.length < minLength,
    patternMismatch:
      valor !== "" && pattern !== undefined && !new RegExp("^(?:" + pattern + ")$").test(valor),
  };
}

const campo = { required: true, minLength: 4, pattern: "[0-9]+" };
const resultado = ["", "12", "12a45", "12345"].map(
  (v) =>
    Object.entries(validez(campo, v))
      .filter(([, activa]) => activa)
      .map(([nombre]) => nombre)
      .join("+") || "valido",
);
console.log(resultado.join(","));
`),
    options: opts(
      "valueMissing+tooShort,tooShort,patternMismatch,valido",
      "valueMissing,tooShort,valido,valido",
      "valueMissing,tooShort,patternMismatch,valido",
      "valueMissing,tooShort+patternMismatch,patternMismatch,valido",
    ),
    correct: "c",
    explanation:
      "El valor vacío solo activa valueMissing: minlength y pattern no se evalúan sobre cadenas vacías (MDN: la longitud mínima se exige 'si no está vacío'). \"12\" cumple el patrón pero es corto. \"12a45\" tiene longitud suficiente pero contiene una letra: el patrón se envuelve como ^(?:patrón)$, así que debe coincidir con TODO el valor, no con una parte. Con un patrón sin anclar, \"12a45\" pasaría por contener dígitos.",
  },
  {
    id: "formularios-orden-de-tabulacion",
    kind: "predecir",
    concepts: ["a11y.fundamentos"],
    difficulty: "trampa",
    prompt:
      "Seis elementos con distintos valores de tabindex, en el orden del documento. Este código reproduce el orden de la tecla Tab: primero los tabindex positivos de menor a mayor (con empate, por orden del documento), luego los de 0 en orden del documento; el -1 queda fuera. ¿Qué imprime?",
    code: code("js", `
const elementos = [
  { id: "a", tabindex: 0 },
  { id: "b", tabindex: 2 },
  { id: "c", tabindex: -1 },
  { id: "d", tabindex: 1 },
  { id: "e", tabindex: 0 },
  { id: "f", tabindex: 2 },
];
const positivos = elementos.filter((e) => e.tabindex > 0).sort((x, y) => x.tabindex - y.tabindex);
const ceros = elementos.filter((e) => e.tabindex === 0);
console.log([...positivos, ...ceros].map((e) => e.id).join(">"));
`),
    options: opts(
      "a>b>c>d>e>f",
      "d>b>f>a>c>e",
      "a>e>d>b>f",
      "d>b>f>a>e",
    ),
    correct: "d",
    explanation:
      "Los tabindex positivos van primero y por orden de valor (d con 1, luego b y f con 2, que empatan y siguen el orden del documento); después los de 0 en orden del documento (a, e). El -1 no entra en la tabulación secuencial: solo se le puede dar el foco por código. Por eso MDN recomienda usar únicamente 0 y -1 y escribir el documento en un orden lógico: un tabindex positivo hace que el orden de Tab ya no coincida con el del documento.",
  },
  {
    id: "formularios-label-y-nombre",
    kind: "opcion",
    concepts: ["html.formularios", "a11y.fundamentos"],
    difficulty: "base",
    prompt:
      "El formulario de registro de la tienda tiene un campo de correo. ¿Cuál de estas opciones le da un nombre accesible de forma fiable?",
    options: opts(
      "`<input type=\"email\" placeholder=\"Correo\">`: el placeholder hace de etiqueta.",
      "`<p>Correo</p><input type=\"email\" name=\"correo\">`: el texto está justo encima.",
      "`<label for=\"correo\">Correo</label><input id=\"correo\" type=\"email\">`",
      "`<input type=\"email\" name=\"correo\">`: el atributo `name` sirve de nombre.",
    ),
    correct: "c",
    explanation:
      "La asociación label-for/id (o un label que envuelve al control) conecta el texto con el campo, y además amplía el área clicable. MDN es tajante con el placeholder: no es una etiqueta ni debe usarse como sustituto, porque desaparece al escribir, los lectores de pantalla no lo anuncian por defecto y se muestra con poco contraste. Un párrafo cercano es solo cercanía visual, y `name` es el nombre con el que se envían los datos, no una etiqueta. Es lo que exige WCAG 3.3.2 (etiquetas o instrucciones, nivel A).",
  },
  {
    id: "formularios-type-email",
    kind: "opcion",
    concepts: ["html.formularios"],
    difficulty: "base",
    prompt:
      "Un usuario escribe `ana@` en un `<input type=\"email\" required>` (sin atributo pattern). ¿Qué banderas de `validity` quedan activas?",
    options: opts(
      "`typeMismatch` (el valor no tiene la sintaxis de un correo); `valueMissing` y `patternMismatch` quedan en `false`.",
      "`valueMissing`: el correo está incompleto, así que cuenta como vacío.",
      "`patternMismatch`: type=email aplica un patrón interno.",
      "Ninguna: `required` solo comprueba que no esté vacío y `ana@` no lo está, así que `valid` es `true`.",
    ),
    correct: "a",
    explanation:
      "Con type=email o type=url, un valor con sintaxis incorrecta activa typeMismatch (MDN, ValidityState). valueMissing es solo para required sin valor, y patternMismatch es la bandera del atributo pattern, que aquí no existe. Como `valid` es `false`, el navegador no envía el formulario.",
  },
  {
    id: "formularios-minlength-programatico",
    kind: "opcion",
    concepts: ["html.formularios"],
    difficulty: "trampa",
    prompt:
      "Un campo tiene `minlength=\"8\"`. Un script ejecuta `campo.value = \"abc\"; campo.checkValidity()`. ¿Qué devuelve?",
    options: opts(
      "`false`, con `validity.tooShort` en `true`.",
      "Lanza un error: no se puede asignar un valor más corto que `minlength`.",
      "`false`, pero con `validity.valid` en `true`.",
      "`true`: `minlength` y `maxlength` solo se comprueban con texto escrito por el usuario, no con valores asignados por script, ni siquiera llamando a `checkValidity()`.",
    ),
    correct: "d",
    explanation:
      "MDN lo documenta expresamente: minlength y maxlength solo se comprueban sobre la entrada del usuario; no se comprueban si el valor se asigna por código, aunque llames explícitamente a checkValidity() o reportValidity(). Es una trampa común al escribir tests o prerrellenar formularios. La conclusión práctica de la guía: valida siempre también en el servidor.",
  },
  {
    id: "formularios-error-accesible",
    kind: "opcion",
    concepts: ["html.formularios", "a11y.fundamentos"],
    difficulty: "base",
    prompt:
      "El correo del registro es inválido. ¿Cuál es la forma de comunicarlo que tiene en cuenta a quien no ve el color rojo ni el borde?",
    options: opts(
      "Poner el borde del campo en rojo.",
      "Cambiar el `placeholder` a \"Error\".",
      "Un mensaje de texto en un elemento con `id`, y en el campo `aria-invalid=\"true\"` y `aria-describedby` apuntando a ese `id`.",
      "Mostrar un `alert()` genérico: \"Hay errores en el formulario\".",
    ),
    correct: "c",
    explanation:
      "El criterio 3.3.1 (nivel A) pide que el campo con error se identifique y que el error se describa en texto; el color, un icono u otras señales son un complemento válido, pero no pueden ser lo único. aria-invalid indica que el valor no cumple el formato esperado y aria-describedby enlaza el campo con el texto que lo describe (MDN). Un mensaje genérico no dice qué campo falla ni cómo arreglarlo, y el placeholder desaparece al escribir.",
  },
  {
    id: "formularios-contraste-umbral",
    kind: "opcion",
    concepts: ["a11y.fundamentos"],
    difficulty: "trampa",
    prompt:
      "Un texto de 20px en peso normal tiene un ratio de contraste de 3,8:1 con su fondo (no es un logotipo ni está en un control inactivo). ¿Cumple el criterio 1.4.3 de WCAG 2.2 (AA)?",
    options: opts(
      "Sí: 3,8 redondea a 4, y a partir de 4 es suficiente.",
      "Sí: cualquier texto por encima de 16px solo necesita 3:1.",
      "Sí, el criterio 1.4.3 solo se aplica a imágenes e iconos.",
      "No: el texto grande (3:1) empieza en 18pt (unos 24px) o 14pt en negrita (unos 18,5px); 20px normal es texto normal y necesita 4,5:1.",
    ),
    correct: "d",
    explanation:
      "Según WCAG, el texto grande es el de al menos 18pt, o 14pt en negrita; la página de Understanding aclara que equivalen a unos 24px y 18,5px. 20px en peso normal no llega, así que se exige 4,5:1. Además el criterio dice expresamente que los valores no se redondean (4,499:1 no cumple 4,5:1), de modo que 3,8 no es 4 ni nada parecido.",
  },
  {
    id: "formularios-aria-primera-regla",
    kind: "opcion",
    concepts: ["a11y.fundamentos"],
    difficulty: "trampa",
    prompt:
      "Para \"arreglar la accesibilidad\" añades `role=\"button\"` a un `<div class=\"btn\">`, sin tocar nada más. ¿Qué has conseguido?",
    options: opts(
      "Un botón completo: ARIA añade el foco y la activación con teclado.",
      "Solo que se anuncie como botón. El rol no añade comportamiento: el foco y la activación con Enter y Espacio los tienes que programar tú, y lo más sencillo es usar un `<button>`.",
      "Nada: los lectores de pantalla ignoran el atributo `role`.",
      "Que el div reciba foco con Tab, aunque no se pueda activar con el teclado.",
    ),
    correct: "b",
    explanation:
      "ARIA cambia lo que se comunica a la tecnología de asistencia, no lo que hace el navegador. La primera regla de ARIA dice que si existe un elemento nativo con la semántica y el comportamiento que necesitas, lo uses; la tercera, que un control ARIA debe poder usarse con teclado: con role=button, el elemento debe recibir foco y activarse con Enter y Espacio. Un role incorrecto es peor que ninguno: el APG lo resume como 'No ARIA is better than Bad ARIA', porque un rol es una promesa que el elemento debe cumplir.",
  },
  {
    id: "formularios-autocomplete-criterio",
    kind: "opcion",
    concepts: ["html.formularios", "a11y.fundamentos"],
    difficulty: "base",
    prompt:
      "Marcas los campos del registro con `autocomplete=\"given-name\"`, `autocomplete=\"family-name\"` y `autocomplete=\"email\"`. ¿Qué criterio de nivel AA de WCAG 2.2 respalda esta práctica?",
    options: opts(
      "2.5.8, Tamaño del objetivo (mínimo).",
      "1.4.3, Contraste (mínimo).",
      "2.4.7, Foco visible.",
      "1.3.5, Identificar el propósito de la entrada: el propósito de cada campo que recoge datos del usuario debe poder determinarse programáticamente.",
    ),
    correct: "d",
    explanation:
      "El criterio 1.3.5 (AA) pide que el propósito de los campos que recogen información sobre el usuario pueda determinarse programáticamente, y en HTML eso se hace con los valores estándar del atributo autocomplete. Como beneficio extra, los navegadores y gestores de contraseñas pueden rellenar los campos.",
  },
  {
    id: "formularios-prefers-reduced-motion",
    kind: "opcion",
    concepts: ["a11y.fundamentos"],
    difficulty: "base",
    prompt: "¿Cuándo se aplica el contenido de `@media (prefers-reduced-motion: reduce) { … }`?",
    options: opts(
      "Cuando el dispositivo es lento o tiene poca batería.",
      "Cuando el usuario ha activado en su sistema el ajuste para minimizar el movimiento no esencial; es una preferencia suya que el navegador te comunica.",
      "Siempre que la pantalla sea menor de 600px.",
      "Cuando el navegador no soporta animaciones CSS.",
    ),
    correct: "b",
    explanation:
      "prefers-reduced-motion detecta si el usuario ha activado en su dispositivo el ajuste para reducir el movimiento no esencial; `reduce` es true cuando lo ha hecho (MDN). Está pensado para quienes sufren molestias vestibulares con animaciones de escalado o desplazamiento grandes. El criterio WCAG 2.3.3, sobre animaciones disparadas por interacción que se puedan desactivar, es de nivel AAA, no AA.",
  },
];
