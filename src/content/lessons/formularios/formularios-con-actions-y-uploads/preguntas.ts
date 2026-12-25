import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "forms-act-formdata-repetidos",
    kind: "predecir",
    concepts: ["forms.actions-servidor", "forms.uploads"],
    difficulty: "trampa",
    prompt:
      "Una Action recibe un `FormData` con un campo repetido (varios checkboxes con el mismo `name`). ¿Qué imprime?",
    code: code("js", `
const fd = new FormData();
fd.append("etiqueta", "a");
fd.append("etiqueta", "b");
fd.set("nombre", "Ana");

console.log(fd.get("etiqueta"));
console.log(fd.getAll("etiqueta").join("+"));
console.log(JSON.stringify(Object.fromEntries(fd)));
console.log(fd.get("edad"));
`),
    options: opts(
      "a\na+b\n{\"etiqueta\":\"a\",\"nombre\":\"Ana\"}\nnull",
      "b\na+b\n{\"etiqueta\":\"b\",\"nombre\":\"Ana\"}\nundefined",
      "a\na+b\n{\"etiqueta\":\"b\",\"nombre\":\"Ana\"}\nnull",
      "a\na+b\n{\"etiqueta\":[\"a\",\"b\"],\"nombre\":\"Ana\"}\nnull",
    ),
    correct: "c",
    explanation:
      "`get` devuelve el PRIMER valor del nombre (\"a\") y `getAll` todos. `Object.fromEntries` recorre las entradas en orden y la última sobrescribe: se queda con \"b\" y pierde \"a\", sin agrupar en un array. Un campo que no existe da `null` (no `undefined`). Por eso, para campos con varios valores hay que usar `getAll`, y por eso conviene validar con un esquema en lugar de fiarse de `Object.fromEntries`.",
  },
  {
    id: "forms-act-file-en-formdata",
    kind: "predecir",
    concepts: ["forms.uploads"],
    difficulty: "base",
    prompt:
      "Lo que recibe el servidor al procesar un formulario con un número y dos campos de archivo (uno vacío). ¿Qué imprime?",
    code: code("js", `
const fd = new FormData();
fd.set("n", 42);
fd.set("logo", new File([], ""));
fd.set("doc", new File(["hola"], "nota.txt"));

console.log(typeof fd.get("n"));
console.log(fd.get("logo") instanceof File, fd.get("logo").size);
console.log(fd.get("doc").name + ":" + fd.get("doc").size);
console.log(fd.get("doc") instanceof Blob);
`),
    options: opts(
      "string\ntrue 0\nnota.txt:4\ntrue",
      "number\ntrue 0\nnota.txt:4\ntrue",
      "string\nfalse 0\nnota.txt:4\ntrue",
      "string\ntrue 0\nnota.txt:4\nfalse",
    ),
    correct: "a",
    explanation:
      "Un `FormData` solo guarda cadenas y `File`: el número 42 se convierte en el texto \"42\" (`typeof` es \"string\"). Un archivo vacío sigue siendo un `File` (con tamaño 0): es exactamente lo que llega cuando el usuario no elige nada en un `<input type=\"file\">` (se comprobó en Chromium: `new FormData(form).get(\"doc\")` es un `File` con `name` vacío y `size` 0). Y `File` hereda de `Blob`, así que `instanceof Blob` es `true`. Por eso «¿hay archivo?» no es `if (file)`, sino `file.size > 0`.",
  },
  {
    id: "forms-act-coercion-vacio",
    kind: "predecir",
    concepts: ["forms.actions-servidor"],
    difficulty: "trampa",
    prompt:
      "Los esquemas con «coerce» convierten el texto de un campo a número. ¿Qué número sale de cada valor que puede llegar de un formulario?",
    code: code("js", `
console.log(Number(""));
console.log(Number("   "));
console.log(Number("12abc"));
console.log(Number(null));
console.log(Number(undefined));
console.log(Number("1e3"));
`),
    options: opts(
      "0\n0\nNaN\nNaN\nNaN\n1000",
      "NaN\n0\nNaN\n0\nNaN\n1000",
      "0\nNaN\nNaN\n0\n0\n1000",
      "0\n0\nNaN\n0\nNaN\n1000",
    ),
    correct: "d",
    explanation:
      "`Number(\"\")` y `Number(\"   \")` dan 0, no NaN: un campo de edad dejado en blanco se «convierte» en un 0 válido. `Number(null)` también es 0 (un campo ausente de `formData.get` es `null`), mientras que `Number(undefined)` es NaN y `Number(\"12abc\")` también. `\"1e3\"` es notación científica: 1000. Por eso, antes de convertir hay que comprobar que el texto no está vacío.",
  },
  {
    id: "forms-act-firma-de-archivo",
    kind: "predecir",
    concepts: ["forms.uploads"],
    difficulty: "trampa",
    prompt:
      "El servidor recibe «contrato.pdf». Su nombre y su tipo dicen PDF; los bytes son los de un ejecutable de Windows. ¿Qué imprime?",
    code: code("js", `
const bytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);
const f = new File([bytes], "contrato.pdf", { type: "application/pdf" });

const cab = new Uint8Array(await f.slice(0, 5).arrayBuffer());
const esPdf = [0x25, 0x50, 0x44, 0x46, 0x2d].every((b, i) => cab[i] === b);

console.log(f.name.endsWith(".pdf"), f.type);
console.log(cab.length, esPdf);
`),
    options: opts(
      "true application/pdf\n5 true",
      "true application/pdf\n4 false",
      "false application/pdf\n4 false",
      "true application/pdf\n5 false",
    ),
    correct: "b",
    explanation:
      "El nombre y el `type` son lo que el cliente declara: aquí mienten (`true application/pdf`). `slice(0, 5)` pide cinco bytes pero el archivo solo tiene cuatro, así que `cab.length` es 4. Los primeros bytes (`4D 5A`, «MZ») no son los de un PDF (`%PDF-`, `25 50 44 46 2D`), de modo que `esPdf` es `false`. MDN aconseja no usar `type` como única validación: se deduce de la extensión, no del contenido. Comprobar la firma es una defensa mejor, aunque tampoco sustituye a escanear o procesar el archivo de forma segura.",
  },
  {
    id: "forms-act-reset-tras-error",
    kind: "opcion",
    concepts: ["forms.actions-servidor"],
    difficulty: "trampa",
    prompt:
      "Un `<form action={guardar}>` con inputs no controlados (sin `defaultValue`) usa una Action que, si el CIF no es válido, devuelve `{ errors }` en lugar de lanzar. El usuario había rellenado cinco campos. ¿Qué ve tras enviar?",
    options: opts(
      "Los cinco campos intactos: como la Action devolvió un error, React no resetea el formulario",
      "Los campos vacíos: React resetea los campos no controlados tras la Action también cuando devuelve un error (no lanza); hay que devolver los valores y usarlos como `defaultValue`",
      "Los campos vacíos solo si la validación pasó; con errores se conservan",
      "Un error de React: una Action debe lanzar una excepción para mostrar errores de validación",
    ),
    correct: "b",
    explanation:
      "La documentación de `<form>` en react.dev dice que React resetea los campos no controlados cuando la función de `action` termina sin lanzar, y añade (paráfrasis) que devolver un error de validación en lugar de lanzarlo también dispara ese reset. Para conservar lo escrito, la Action devuelve los valores en su estado y el input los usa como `defaultValue` (React aplica los nuevos valores por defecto antes del reset). Lanzar es para lo inesperado: va al Error Boundary más cercano. Esta mecánica del navegador no se ejecutó en el entorno de verificación (no hay un navegador real con envío de formularios React); se cita de la documentación.",
  },
  {
    id: "forms-act-prevstate",
    kind: "opcion",
    concepts: ["forms.actions-servidor"],
    difficulty: "base",
    prompt:
      "Con `const [state, formAction, pending] = useActionState(accion, estadoInicial)`, `accion(prev, formData)` devuelve `{ intentos: prev.intentos + 1 }`. El usuario envía el formulario dos veces seguidas (la segunda tras terminar la primera). ¿Qué valor recibe `prev` en el segundo envío?",
    options: opts(
      "`estadoInicial` otra vez: React siempre pasa el estado inicial",
      "`undefined`: `prev` solo existe en el primer envío",
      "El objeto que devolvió el primer envío, `{ intentos: 1 }`",
      "El `FormData` del primer envío",
    ),
    correct: "c",
    explanation:
      "Según react.dev, `initialState` solo se usa hasta el primer envío; después la Action recibe como primer argumento el último estado devuelto, y el `FormData` va de segundo. Se comprobó ejecutando React 19.3: la primera llamada vio `prev.intentos` 0, la segunda 1; `pending` fue `true` mientras la Action estaba en curso y `false` al terminar. Las llamadas en cola se ejecutan en orden, cada una con el resultado de la anterior.",
  },
  {
    id: "forms-act-entrada-no-confiable",
    kind: "opcion",
    concepts: ["forms.actions-servidor"],
    difficulty: "trampa",
    prompt:
      "Tu formulario tiene `required`, `type=\"email\"` y validación con Zod en el cliente, y solo se muestra a usuarios con sesión. Un compañero propone quitar la validación y la comprobación de usuario de la Server Action «porque ya está todo hecho en la interfaz». ¿Qué respondes?",
    options: opts(
      "Que no: la Action es un endpoint al que se puede hacer un POST sin pasar por tu interfaz, así que valida los datos y comprueba el usuario dentro de la propia Action",
      "Que sí: el atributo `required` y el esquema del cliente se ejecutan siempre antes de la Action",
      "Que sí, porque una Server Action solo puede invocarse desde el formulario que la declara",
      "Que basta con validar el tipo de los campos; la sesión ya la comprueba la página",
    ),
    correct: "a",
    explanation:
      "La guía de Server Actions de Next.js 16 lo dice sin rodeos: la acción corre como una petición POST y (paráfrasis) la ruta es alcanzable por cualquiera que pueda enviar el mismo POST, así que cada acción es un punto de entrada no confiable; mostrar el formulario solo a usuarios autenticados no es una frontera de seguridad. Dentro de cada acción: autenticar y autorizar, validar las entradas (`FormData` incluido) y devolver solo lo que la interfaz necesita. React añade que los argumentos de una Server Function están totalmente controlados por el cliente.",
  },
  {
    id: "forms-act-accept-no-valida",
    kind: "opcion",
    concepts: ["forms.uploads"],
    difficulty: "base",
    prompt:
      "Un `<input type=\"file\" accept=\".pdf\">` y un `onChange` que comprueba `file.type === \"application/pdf\"` en el navegador. ¿Qué garantizan sobre lo que acaba guardando el servidor?",
    options: opts(
      "Que solo se guardan PDF: `accept` impide elegir otros tipos y `type` lee el contenido",
      "Que solo se guardan PDF, siempre que el navegador sea moderno",
      "Que solo se guardan PDF si el formulario usa `multipart/form-data`",
      "Nada: `accept` es una ayuda para el selector y `type` se deduce de la extensión; el servidor tiene que comprobar el archivo",
    ),
    correct: "d",
    explanation:
      "MDN: `accept` es una sugerencia, no una validación (el usuario suele poder cambiar el filtro del selector y elegir cualquier archivo), y recomienda validar siempre el tipo en el servidor. Además `blob.type` se asume por la extensión («un PNG renombrado a .txt daría text/plain»), nunca se lee el contenido, y MDN aconseja no usarlo como única validación. Y una petición POST escrita a mano ni siquiera pasa por el selector. El `enctype` solo decide cómo se codifica el envío, no qué contiene.",
  },
  {
    id: "forms-act-progreso-xhr",
    kind: "opcion",
    concepts: ["forms.uploads"],
    difficulty: "base",
    prompt:
      "Quieres una barra de progreso de la SUBIDA de un archivo grande. ¿Qué API documentada por MDN te da eventos con los bytes enviados?",
    options: opts(
      "Leer `response.body.getReader()` de la respuesta de `fetch`",
      "Los eventos `progress` de `xhr.upload` en una petición con `XMLHttpRequest`, donde `loaded` y `total` (si `lengthComputable`) dan el avance",
      "El evento `progress` del `FormData`",
      "El atributo `accept` del input de archivo",
    ),
    correct: "b",
    explanation:
      "MDN documenta `XMLHttpRequestUpload` (`xhr.upload`): dispara `loadstart`, `progress`, `load`, `error`, `abort`, `timeout` y `loadend` mientras se envía el cuerpo, y el evento `progress` trae `loaded` y `total` (con `lengthComputable` para saber si el total se conoce). Se comprobó en Chromium con un archivo de 8 MB enviado en un `FormData`: hubo evento de progreso con `lengthComputable` verdadero y después `load`. Leer `response.body` mide la DESCARGA de la respuesta, no la subida.",
  },
  {
    id: "forms-act-content-type-manual",
    kind: "opcion",
    concepts: ["forms.uploads"],
    difficulty: "trampa",
    prompt:
      "Subes un archivo con `fetch(url, { method: \"POST\", body: formData, headers: { \"Content-Type\": \"multipart/form-data\" } })`. El servidor no consigue leer los campos. ¿Qué pasa?",
    options: opts(
      "El servidor no admite archivos de ese tamaño; hay que dividir el cuerpo en partes",
      "`FormData` solo funciona con `XMLHttpRequest`, no con `fetch`",
      "La cabecera escrita a mano no incluye el `boundary`: sin ella, el servidor no sabe dónde empieza cada parte; hay que omitir `Content-Type` y dejar que el navegador la genere",
      "Falta `enctype=\"multipart/form-data\"`, que solo se puede poner en el `<form>`",
    ),
    correct: "c",
    explanation:
      "MDN indica que, si no pones `Content-Type`, el navegador usa `multipart/form-data` con una cadena `boundary` que separa las partes. Si lo escribes tú, el `boundary` falta. Se comprobó con la clase `Request` de Node 22 (el mismo estándar): sin cabecera manual, la petición lleva `multipart/form-data; boundary=…` y se lee con `formData()`; con la cabecera manual, `multipart/form-data` a secas, leer el cuerpo lanza un `TypeError`. Y en Chromium, tanto `fetch` como `XMLHttpRequest` enviaron `multipart/form-data` por sí solos.",
  },
  {
    id: "forms-act-zod-coerce-vacio",
    kind: "opcion",
    concepts: ["forms.actions-servidor"],
    difficulty: "trampa",
    prompt:
      "Con Zod 4, `edad: z.coerce.number<number>().int().min(18, \"Mayor de edad\")` y `Object.fromEntries(formData)`. Un envío trae `edad=\"\"` (campo vacío) y otro no trae el campo `edad`. ¿Qué mensaje da cada uno?",
    options: opts(
      "Campo vacío: «Mayor de edad» (el \"\" se convirtió en 0); campo ausente: «Invalid input: expected number, received NaN»",
      "Campo vacío: «Invalid input: expected number, received NaN»; campo ausente: «Mayor de edad»",
      "Los dos dan «Invalid input: expected number, received NaN»",
      "Los dos dan «Mayor de edad»",
    ),
    correct: "a",
    explanation:
      "`z.coerce.number()` aplica `Number()` al valor: `Number(\"\")` es 0, que es un número válido y falla en `min(18)` (se ve «Mayor de edad», que engaña: el usuario no escribió 0). Un campo ausente llega como `undefined` a `Object.fromEntries` y `Number(undefined)` es NaN, que Zod rechaza como número. Se comprobó con Zod 4.6.7. La solución es comprobar primero que el texto no está vacío (por ejemplo, un `z.string().min(1, \"Indica la edad\")` antes de convertir) y dar un mensaje propio.",
  },
];
