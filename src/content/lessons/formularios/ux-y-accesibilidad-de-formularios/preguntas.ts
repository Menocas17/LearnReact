import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "uxform-orden-del-dom",
    kind: "predecir",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Una validación rellena el objeto de errores en el orden en que termina cada comprobación, y el formulario muestra los campos en otro orden. Se quiere llevar el foco al primer campo con error tal y como lo ve quien navega con el teclado. ¿Qué imprime este código?",
    code: code("js", `
const orden = ["nombre", "correo", "clave"]; // orden de los campos en el documento
const errores = {};
errores.clave = "Muy corta";
errores.nombre = "Falta el nombre";

const porClaves = Object.keys(errores)[0];
const porDocumento = orden.find((campo) => errores[campo]);
console.log(porClaves + "|" + porDocumento);
`),
    options: opts("nombre|nombre", "clave|clave", "clave|nombre", "nombre|clave"),
    correct: "c",
    explanation:
      "Las claves de un objeto se recorren en el orden de inserción (aquí, clave y después nombre), así que Object.keys(errores)[0] es \"clave\". Quien navega con el teclado recorre los campos en el orden del documento, y el primero con error es \"nombre\". Para decidir adónde va el foco hay que recorrer la lista de campos en orden del DOM y quedarse con el primero que tenga error, no mirar el objeto de errores.",
  },
  {
    id: "uxform-region-viva-modelo",
    kind: "predecir",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "MDN explica que una región viva (por ejemplo, role=\"alert\") se anuncia cuando su contenido cambia, y que repetir el mismo mensaje no se percibe como un cambio salvo que antes se vacíe. Este modelo muy simplificado solo apunta «lo que se leería» (no es un lector de pantalla real). ¿Qué imprime?",
    code: code("js", `
function crearRegion() {
  let contenido = "";
  const leidos = [];
  return {
    poner(texto) {
      if (texto !== "" && texto !== contenido) leidos.push(texto);
      contenido = texto;
    },
    leidos: () => leidos.join(" / "),
  };
}

const region = crearRegion();
region.poner("Falta el correo");
region.poner("Falta el correo");
region.poner("");
region.poner("Falta el correo");
region.poner("Falta la clave");
console.log(region.leidos());
`),
    options: opts(
      "Falta el correo / Falta el correo / Falta la clave",
      "Falta el correo / Falta la clave",
      "Falta el correo / Falta el correo / Falta el correo / Falta la clave",
      "Falta el correo / Falta la clave / Falta el correo",
    ),
    correct: "a",
    explanation:
      "La primera vez el contenido cambia de \"\" a \"Falta el correo\": se lee. La segunda vez no cambia nada: no se lee. Con poner(\"\") la región se vacía (nada que leer) y la cuarta llamada vuelve a ser un cambio: se lee otra vez. Por último \"Falta la clave\" es un cambio. Es el truco que recomienda MDN para repetir un mensaje: vaciar el contenedor y escribir después el mensaje. El modelo no sustituye a un lector de pantalla real, cuyo comportamiento varía.",
  },
  {
    id: "uxform-doble-envio-modelo",
    kind: "predecir",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Este modelo imita un envío con dos guardas: una lee el «estado» (que solo se actualiza después, como el estado de React entre renders) y otra lee una referencia que se cambia al instante. El manejador se llama dos veces seguidas, antes de que se actualice el estado, y una tercera vez después. ¿Qué imprime?",
    code: code("js", `
async function probar(guarda) {
  let estado = "inactivo";
  const ref = { enviando: false };
  let envios = 0;
  const setEstado = (valor) => queueMicrotask(() => { estado = valor; });

  function alEnviar() {
    if (guarda === "estado" ? estado === "enviando" : ref.enviando) return;
    ref.enviando = true;
    setEstado("enviando");
    envios++;
  }

  alEnviar();
  alEnviar();
  await Promise.resolve();
  alEnviar();
  return guarda + "=" + envios;
}

console.log([await probar("estado"), await probar("ref")].join(" "));
`),
    options: opts("estado=1 ref=1", "estado=2 ref=1", "estado=3 ref=1", "estado=2 ref=2"),
    correct: "b",
    explanation:
      "Con la guarda por estado, las dos primeras llamadas ven todavía \"inactivo\" (la actualización se aplica en una microtarea posterior) y ambas envían: envios = 2; la tercera ya ve \"enviando\" y no envía. Con la referencia, el valor cambia al instante y solo envía la primera. Es un modelo de la idea; en Chromium 158 con React 19.3 se midió lo mismo: llamar dos veces a boton.click() en la misma tarea hizo 2 envíos con guarda por estado y 1 con guarda por ref, mientras que dos clics reales (tareas distintas) hicieron 1 con las dos guardas.",
  },
  {
    id: "uxform-foco-en-oculto",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Para llevar el foco a un resumen de errores, este manejador llama a focus() justo después de guardar los errores. El resumen se renderiza con hidden mientras no hay errores. La persona pulsa «Crear cuenta» con el formulario vacío. ¿Dónde está el foco inmediatamente después (medido en Chromium 158 con React 19.3)?",
    code: code("tsx", `
const resumen = useRef<HTMLDivElement>(null);

function alEnviar(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const nuevos = validar(new FormData(e.currentTarget));
  setErrores(nuevos);
  if (Object.keys(nuevos).length > 0) resumen.current?.focus();
}

// ...
<div ref={resumen} tabIndex={-1} hidden={!hayErrores}>
  <h2>Hay {total} problemas</h2>
  {/* enlaces a cada campo */}
</div>
`),
    options: opts(
      "En el resumen: tiene tabIndex={-1}, así que focus() funciona siempre.",
      "En <body>: al llamar a focus() el botón pierde el foco.",
      "En el primer campo con error, porque el navegador lo elige solo.",
      "Se queda en el botón: cuando se ejecuta focus() el resumen sigue oculto, porque el DOM aún no se ha actualizado.",
    ),
    correct: "d",
    explanation:
      "setErrores solo encola la actualización: en la línea siguiente el resumen sigue con hidden, y focus() sobre un elemento oculto no hace nada (el foco se quedó en el botón en nuestra medición). tabIndex={-1} permite enfocar por código un elemento, pero no uno que no se muestra. La solución es mover el foco después de que React confirme el cambio: un efecto que dependa de un contador de intentos (así también se dispara al repetir los mismos errores) o flushSync antes de llamar a focus(). Con un campo que ya existe en el DOM, focus() sí funciona al instante.",
  },
  {
    id: "uxform-validacion-nativa",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "base",
    prompt:
      "Un formulario tiene dos campos required, vacíos, y un manejador de submit que muestra errores propios. NO lleva el atributo noValidate. La persona pulsa el botón de envío. ¿Qué ocurre en Chromium 158?",
    options: opts(
      "No se dispara submit: el navegador dispara invalid en cada campo inválido, enfoca el primero (en orden del documento) y muestra su aviso nativo; tu manejador no se entera.",
      "Se dispara submit, el manejador muestra tus errores y después el navegador añade los suyos.",
      "Se dispara submit y el foco se queda en el botón hasta que tu código lo mueva.",
      "El navegador enfoca el último campo inválido, porque es el que revisó en último lugar.",
    ),
    correct: "a",
    explanation:
      "Con validación interactiva del navegador, si el formulario no es válido no se envía ni se dispara submit: se dispara invalid en cada control inválido y el navegador enfoca el primero (medimos invalid en ambos campos, ningún submit y el foco en el primero). Por eso, cuando quieres tus propios mensajes, pones noValidate en el <form>: así submit sí llega a tu manejador (medido: el foco se queda en el botón y es tu código el que debe moverlo).",
  },
  {
    id: "uxform-disabled-foco",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Una persona activa «Crear cuenta» con la tecla Enter, con el foco en el botón. Mientras se envía, el código pone disabled en ese botón. ¿Qué se midió en Chromium 158 con el botón enfocado?",
    options: opts(
      "document.activeElement sigue siendo el botón; un botón disabled puede conservar el foco indefinidamente.",
      "El foco pasa solo al siguiente elemento enfocable de la página.",
      "El botón pierde el foco: tras actualizar el estilo, document.activeElement pasa a ser <body>; con aria-disabled el botón conserva el foco.",
      "El foco vuelve al <form>, que lo recupera por ser el elemento padre.",
    ),
    correct: "c",
    explanation:
      "Al poner disabled en el botón enfocado, document.activeElement siguió apuntando al botón un instante y pasó a <body> poco después (en Chromium 158; no medimos otros navegadores). Quien navega con teclado queda sin posición. Con aria-disabled=\"true\" el botón sigue siendo enfocable y se comunica como deshabilitado (el árbol de accesibilidad lo muestra [disabled]), pero el navegador sigue entregando los clics, así que el manejador debe ignorarlos mientras dure el envío.",
  },
  {
    id: "uxform-reset-action",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Un formulario usa <form action={accion}> con useActionState. La acción devuelve { error: \"Falta la arroba.\" } sin lanzar nada cuando el correo es inválido. El campo es no controlado y no tiene defaultValue. La persona escribe «ana.com» y envía. ¿Qué valor tiene el campo cuando aparece el error (React 19.3, medido en Chromium 158)?",
    options: opts(
      "\"ana.com\": el campo conserva lo escrito porque la acción no lanzó ningún error.",
      "\"\": React restablece los campos no controlados tras la acción, también cuando devuelve un error de validación.",
      "\"Falta la arroba.\": React escribe el error en el campo.",
      "Depende de si el campo lleva aria-invalid.",
    ),
    correct: "b",
    explanation:
      "La documentación de react.dev dice que, cuando una función pasada a action termina sin lanzar, React restablece los campos no controlados a su valor por defecto, y que devolver un error de validación también lo provoca. Lo medimos: el campo quedó vacío con el mensaje visible. Si guardas el valor enviado en el estado que devuelve la acción y lo pasas a defaultValue, el campo conserva «ana.com» (también medido). Perder lo escrito es un problema de UX y de accesibilidad: obliga a repetir datos.",
  },
  {
    id: "uxform-alerta-persistente",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "base",
    prompt:
      "Según la documentación de MDN sobre el rol alert, ¿cuál de estas formas de comunicar un error de servidor tras enviar el formulario es la que sigue la recomendación para que se anuncie?",
    options: opts(
      "Renderizar {error && <p role=\"alert\">{error}</p>}: el elemento nuevo ya llega con su mensaje.",
      "Poner role=\"alert\" en el botón de envío, que es lo que desencadena el aviso.",
      "Dejar un <div role=\"alert\" aria-hidden=\"true\"> y cambiar su texto cuando haya error.",
      "Tener un <div role=\"alert\"> que existe desde el principio, vacío, y escribir el mensaje dentro cuando haya error.",
    ),
    correct: "d",
    explanation:
      "MDN indica que el rol va en el contenedor del mensaje (no en lo que lo desencadena), que el elemento debe estar ya en la página antes de que cambie su contenido y que añadir un elemento role=\"alert\" que ya contiene el mensaje «generalmente no» produce un anuncio. Un contenedor con aria-hidden=\"true\" queda fuera del árbol de accesibilidad. Solo se prueba en la práctica con lectores de pantalla reales; aquí se sigue la guía documentada.",
  },
  {
    id: "uxform-mensaje-criterio",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "base",
    prompt:
      "El campo «Correo» recibe «ana.com». Quieres cumplir WCAG 2.2: 3.3.1 (identificar el error en texto, nivel A) y 3.3.3 (sugerir la corrección cuando se conoce, nivel AA). ¿Qué mensaje junto al campo cumple las dos cosas?",
    options: opts(
      "Escribe un correo con formato nombre@dominio.es.",
      "Correo inválido.",
      "Error.",
      "El borde del campo se pone en rojo, sin texto.",
    ),
    correct: "a",
    explanation:
      "«Correo inválido» identifica el error en texto (3.3.1) pero no sugiere cómo corregirlo, que es lo que pide 3.3.3 cuando la sugerencia es conocida; «Error» ni siquiera dice cuál; y el color solo no es texto (3.3.1 exige describir el error en texto). Solo el primer mensaje dice qué está mal y cómo arreglarlo. La propia norma admite una excepción: cuando dar la sugerencia comprometería la seguridad o el propósito del contenido.",
  },
  {
    id: "uxform-axe-limites",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "trampa",
    prompt:
      "Ejecutas axe-core 4.14.1 en Chromium sobre cuatro formularios, cada uno con un solo defecto. ¿Cuál de los defectos aparece como violación?",
    options: opts(
      "Tras un envío fallido el foco no se mueve a ningún error.",
      "El enlace del resumen apunta a href=\"#nada\", un id que no existe.",
      "Un input lleva aria-invalid=\"yes\", un valor que no es válido.",
      "Un doble clic en «Enviar» crea la cuenta dos veces.",
    ),
    correct: "c",
    explanation:
      "axe lee atributos y estructura: aria-invalid=\"yes\" no es un valor permitido y salta la regla aria-valid-attr-value (medido). No ve adónde va el foco, no comprueba que el destino de un enlace del resumen exista (0 violaciones, 0 incompletos en nuestra medición) y no ejecuta tu manejador para contar envíos. Por eso la prueba de foco y de doble envío se escribe aparte, con un navegador real o con Testing Library.",
  },
  {
    id: "uxform-aria-invalid-react",
    kind: "opcion",
    concepts: ["forms.a11y-ux"],
    difficulty: "base",
    prompt:
      "Un campo sin error se renderiza con <input aria-invalid={error ? true : false} /> y error es undefined. ¿Qué HTML genera React 19.3 con renderToStaticMarkup, y qué cambia si escribes aria-invalid={error ? true : undefined}?",
    options: opts(
      "<input/> en los dos casos: React omite aria-invalid cuando vale false.",
      "<input aria-invalid/> con false y <input/> con undefined.",
      "Un error de React: aria-invalid solo admite el texto \"true\" o \"false\".",
      "<input aria-invalid=\"false\"/> con false y <input/> con undefined: con undefined el atributo no se escribe.",
    ),
    correct: "d",
    explanation:
      "Comprobado con react-dom/server: aria-invalid={false} escribe aria-invalid=\"false\" (los atributos aria-* se escriben como texto), mientras que undefined y null lo omiten. El valor \"false\" es el valor por defecto del atributo, así que no cambia lo que se comunica, pero un patrón que solo escribe aria-invalid cuando hay error es más claro, y evita marcar un campo como válido o inválido antes de que la persona haya intentado enviar.",
  },
];
