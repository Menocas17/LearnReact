import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "i18n-numero-segun-locale",
    kind: "predecir",
    concepts: ["eng.i18n"],
    difficulty: "base",
    prompt:
      "El mismo número formateado con tres locales (con los datos de Node 22). ¿Qué imprime? Fíjate en el tercero: es español, pero no el de España.",
    code: code("js", `
const n = 1234567.891;
const f = (locale) => new Intl.NumberFormat(locale).format(n);
console.log([f("de-DE"), f("en-US"), f("es-MX")].join(" | "));
`),
    options: opts(
      "1.234.567,891 | 1,234,567.891 | 1.234.567,891",
      "1.234.567,891 | 1,234,567.891 | 1,234,567.891",
      "1,234,567.891 | 1,234,567.891 | 1,234,567.891",
      "1.234.567,891 | 1,234,567.891 | 1 234 567,891",
    ),
    correct: "b",
    explanation:
      "Cada locale trae su propio separador de miles y de decimales: alemán `1.234.567,891`, inglés de EE. UU. `1,234,567.891`. `es-MX` (español de México) usa la coma para los miles y el punto decimal, como el inglés, no como `es-ES`. Por eso «español» no es un formato: la región forma parte del locale. Y por eso no se escriben separadores a mano.",
  },
  {
    id: "i18n-plural-categorias-ru",
    kind: "predecir",
    concepts: ["eng.i18n"],
    difficulty: "trampa",
    prompt: "`Intl.PluralRules` devuelve la categoría de plural que usa cada idioma. ¿Qué imprime?",
    code: code("js", `
const ru = new Intl.PluralRules("ru");
const en = new Intl.PluralRules("en");
console.log([1, 2, 5, 21].map((n) => ru.select(n)).join(","), en.select(2));
`),
    options: opts(
      "one,other,other,one other",
      "one,two,many,one other",
      "one,few,many,many other",
      "one,few,many,one other",
    ),
    correct: "d",
    explanation:
      "El ruso distingue `one` (1, 21, 31…), `few` (2–4, 22–24…) y `many` (5–20, 25–30…), por lo que 21 vuelve a ser `one`. El inglés solo tiene `one` y `other`: el 2 es `other`. Una traducción con solo «singular» y «plural» no sirve para todos los idiomas: cada uno necesita las categorías que define su regla.",
  },
  {
    id: "i18n-concatenar-frases",
    kind: "opcion",
    concepts: ["eng.i18n"],
    difficulty: "trampa",
    prompt:
      "Este código funciona en español. El equipo quiere traducir la aplicación al inglés y al ruso. ¿Qué es lo que hay que cambiar de fondo?",
    code: code("js", `
const mensaje = (n) => "Tienes " + n + " mensaje" + (n !== 1 ? "s" : "");
`),
    options: opts(
      "Nada: basta con repetir el ternario en cada idioma, con su propio sufijo",
      "Solo el rendimiento: concatenar cadenas es lento y hay que usar plantillas",
      "La frase está partida en trozos: debe ser una sola entrada del diccionario con marcadores y una forma por cada categoría de plural del idioma (`Intl.PluralRules`)",
      "Solo la condición: `n !== 1` debería ser `n > 1`",
    ),
    correct: "c",
    explanation:
      "Un traductor necesita la frase entera, con un marcador para el número, porque el orden de las palabras y las formas del plural cambian entre idiomas (el ruso tiene `one`, `few`, `many` y `other`, y un ternario de dos casos no lo representa). El cambio de `!== 1` a `> 1` incluso empeora el español, porque el cero pasaría a «0 mensaje», y el rendimiento es irrelevante aquí.",
  },
  {
    id: "i18n-lang-no-soportado-404",
    kind: "opcion",
    concepts: ["eng.i18n"],
    difficulty: "base",
    prompt:
      "En una app con `app/[lang]/page.tsx` y solo los diccionarios `en` y `es`, alguien visita `/fr/productos`. Siguiendo la guía de internacionalización de Next.js que viene con la versión instalada, ¿cómo se consigue un 404 para un idioma no soportado?",
    code: code("tsx", `
export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  // ...
}
`),
    options: opts(
      "Comprobar `lang` con un type guard (`hasLocale(lang)`) y llamar a `notFound()` si no es un idioma soportado",
      "No hace falta nada: `[lang]` solo casa con los valores para los que existe un diccionario",
      "Llamar a `getDictionary(lang)` sin comprobar nada: lanza el 404 al no encontrar el módulo",
      "Redirigir siempre a `/en`: un 404 no es posible con rutas dinámicas",
    ),
    correct: "a",
    explanation:
      "Un segmento dinámico `[lang]` casa con cualquier valor, así que la validación es tuya. La guía hace exactamente esto: `if (!hasLocale(lang)) notFound()` antes de pedir el diccionario, y el type guard además estrecha el tipo de `lang` a los idiomas soportados. Sin la comprobación, el diccionario de `fr` no existe y el fallo sería un error de servidor, no un 404.",
  },
  {
    id: "i18n-in-hereda-prototipo",
    kind: "predecir",
    concepts: ["eng.i18n"],
    difficulty: "trampa",
    prompt:
      "La guía de Next define `hasLocale` como `locale in dictionaries`. Si el valor llega de la URL, ¿qué imprime esto?",
    code: code("js", `
const diccionarios = { en: { hola: "Hello" }, es: { hola: "Hola" } };
const esLocale = (x) => x in diccionarios;
console.log(esLocale("es"), esLocale("fr"), esLocale("constructor"), Object.hasOwn(diccionarios, "constructor"));
`),
    options: opts(
      "true false false false",
      "true false true true",
      "true false true false",
      "true true true false",
    ),
    correct: "c",
    explanation:
      "El operador `in` también mira la cadena de prototipos: `\"constructor\"` es una propiedad heredada de `Object.prototype`, así que `in` dice `true` para un «idioma» que no existe y la ruta `/constructor` pasaría la validación. `Object.hasOwn` solo mira las propiedades propias. Para un conjunto cerrado de idiomas, es la forma segura (o buscar en un array de locales).",
  },
  {
    id: "i18n-fecha-servidor-cliente",
    kind: "opcion",
    concepts: ["eng.i18n"],
    difficulty: "trampa",
    prompt:
      "Un Client Component de una app Next renderiza `<p>{new Date(fecha).toLocaleDateString()}</p>`. Se renderiza en el servidor (HTML inicial) y luego se hidrata en el navegador. ¿Qué puede salir mal?",
    options: opts(
      "Nada: `toLocaleDateString()` produce siempre el mismo texto, porque usa el idioma de `<html lang>`",
      "Solo falla en navegadores antiguos; los modernos pasan siempre el locale de la página",
      "`toLocaleDateString()` solo funciona en el servidor; en el navegador devuelve la fecha en inglés",
      "Sin argumentos usa el locale y la zona horaria del entorno donde se ejecuta: servidor y navegador pueden dar textos distintos y React avisa de un desajuste de hidratación",
    ),
    correct: "d",
    explanation:
      "MDN lo dice así: sin argumentos, el resultado depende de la implementación, el locale por defecto y la zona horaria por defecto. La guía de Next «Preventing flash before hydration» describe justo este caso: el servidor formatea con su configuración, el navegador con la del usuario y se produce un error de hidratación. Pasar un locale explícito (el `lang` de la ruta) elimina la diferencia de idioma; la zona horaria sigue siendo del entorno salvo que se fije.",
  },
  {
    id: "flags-porcentaje-es-monotono",
    kind: "predecir",
    concepts: ["eng.feature-flags"],
    difficulty: "base",
    prompt:
      "Un reparto por porcentaje determinista, con un `bucket` simplificado (el resto de dividir el id entre 100). ¿Qué usuarios entran con el 10 % y con el 30 %?",
    code: code("js", `
const bucket = (id) => id % 100;
const dentro = (porcentaje) => [7, 25, 99, 130, 250].filter((id) => bucket(id) < porcentaje);
console.log(dentro(10).join(","), "|", dentro(30).join(","));
`),
    options: opts(
      "7 | 7,25",
      "7 | 7,25,130",
      "7,25 | 7,25,130",
      "7 | 7,130,25",
    ),
    correct: "a",
    explanation:
      "Los buckets son 7, 25, 99, 30 y 50. Con el 10 % entra solo el 7 (bucket < 10). Con el 30 % entran 7 y 25; el 130 tiene bucket 30, que no es menor que 30. Lo importante: el conjunto del 10 % está contenido en el del 30 %. Al subir el porcentaje nadie que ya tenía la funcionalidad la pierde, que es lo que hace segura una subida gradual.",
  },
  {
    id: "flags-math-random-por-peticion",
    kind: "opcion",
    concepts: ["eng.feature-flags"],
    difficulty: "trampa",
    prompt:
      "Para lanzar el nuevo checkout al 10 %, alguien escribe `const activo = Math.random() < 0.1` en cada petición. ¿Cuál es el problema principal?",
    options: opts(
      "Que `Math.random()` no es suficientemente aleatorio para repartir el 10 %",
      "El mismo usuario verá la funcionalidad aparecer y desaparecer entre peticiones, y no se podrá reproducir ni medir qué vio cada uno; hay que derivar el reparto de un hash estable de la clave del flag y el usuario",
      "Que el porcentaje debería ser 0.1 y no 10",
      "Que en producción `Math.random()` siempre devuelve 0",
    ),
    correct: "b",
    explanation:
      "Con `Math.random()` cada petición lanza un dado nuevo: a un usuario le salen ambas versiones, un bug es irreproducible y las métricas por cohorte no valen. El reparto debe ser una función determinista del usuario (y de la clave del flag, para que flags distintos escojan usuarios distintos). La calidad del azar no es el problema: es la falta de memoria.",
  },
  {
    id: "flags-kill-switch",
    kind: "opcion",
    concepts: ["eng.feature-flags"],
    difficulty: "base",
    prompt:
      "El nuevo checkout está al 50 % y empieza a fallar. ¿Qué propiedad hace que un flag sirva como kill switch?",
    options: opts(
      "Que se evalúe solo en el navegador para que el usuario pueda apagarlo",
      "Que su valor se lea en tiempo de ejecución, sin estar fijado en el build, y pueda apagar la ruta nueva para todos sin desplegar código",
      "Que se borre del código en cuanto se activa",
      "Que dependa de un porcentaje para apagarse poco a poco",
    ),
    correct: "b",
    explanation:
      "Un kill switch es un flag operativo: pensado para que quien opera el sistema pueda desactivar una funcionalidad en producción de inmediato (Martin Fowler los incluye entre los *ops toggles* y los describe como una forma de que quien opera producción degrade con elegancia funciones no vitales). Eso exige que su valor se consulte en tiempo de ejecución y no esté horneado en el build. Que lo decida el navegador, que se borre al activarse o que se apague gradualmente son lo contrario de lo que se necesita en una incidencia.",
  },
  {
    id: "flags-limpieza",
    kind: "opcion",
    concepts: ["eng.feature-flags"],
    difficulty: "base",
    prompt:
      "Un flag de lanzamiento lleva tres meses al 100 % sin incidencias y nadie lo ha tocado. ¿Qué es lo correcto?",
    options: opts(
      "Dejarlo: un flag que no se toca no cuesta nada",
      "Ponerlo a 0 % para ver si alguien protesta",
      "Convertirlo en kill switch permanente: todos los flags deberían serlo",
      "Quitar el flag y el camino antiguo del código; idealmente con una tarea de limpieza creada el día que se introdujo el flag",
    ),
    correct: "d",
    explanation:
      "Los flags de lanzamiento son transitorios: Martin Fowler propone ver cada flag como inventario con coste de mantenimiento y cita prácticas de equipos: crear la tarea de retirada cuando se introduce el flag de lanzamiento, ponerle fecha de caducidad y limitar cuántos flags puede haber a la vez. Los flags operativos de larga vida (kill switches) son otra categoría y deben tener un dueño, pero no todos los flags lo son.",
  },
  {
    id: "flags-precedencia-reglas",
    kind: "predecir",
    concepts: ["eng.feature-flags"],
    difficulty: "trampa",
    prompt:
      "La prioridad de las reglas importa. En este modelo propio, ¿qué imprime? (Fíjate en qué regla se comprueba primero.)",
    code: code("js", `
function evaluar(flag, usuario) {
  if (flag.apagado) return false;
  if (flag.permitidos.includes(usuario)) return true;
  return flag.porcentaje === 100;
}
const flag = { apagado: false, permitidos: ["ana"], porcentaje: 0 };
console.log(
  evaluar(flag, "ana"),
  evaluar({ ...flag, apagado: true }, "ana"),
  evaluar({ ...flag, porcentaje: 100 }, "luis"),
);
`),
    options: opts(
      "true true true",
      "true false false",
      "true false true",
      "false false true",
    ),
    correct: "c",
    explanation:
      "Primero se comprueba `apagado`: con el kill switch activo, ni siquiera la persona permitida entra, así que el segundo resultado es `false`. Sin kill switch, `ana` está en la lista y entra (`true`), y `luis` entra porque el porcentaje es 100. Si la lista de permitidos se evaluara antes que el interruptor de emergencia, apagar el flag no apagaría nada para el equipo que lo está probando.",
  },
];
