import type { ProjectGuide } from "../types";

export const guidesM02: readonly ProjectGuide[] = [
  {
    projectId: "p02-katas",
    brief:
      "Vas a escribir una pequeña biblioteca de funciones utilitarias, como las que acaba teniendo cualquier proyecto (un utils.js). Cada función es una kata: un problema acotado, con casos límite que rompen las soluciones ingenuas. Lo importante no es que funcionen con el caso feliz, sino que se comporten bien con entradas raras: null, strings vacíos, arrays vacíos, números como texto.",
    requirements: [
      "agruparPor(lista, clave): agrupa los elementos por el resultado de clave (función o nombre de propiedad) y devuelve un objeto de arrays.",
      "contarPalabras(texto): devuelve un objeto con las veces que aparece cada palabra, sin distinguir mayúsculas y ignorando signos de puntuación.",
      "parsearNumero(valor): convierte un valor a número solo si es realmente numérico (\"12\", \" 7,5 \" con coma decimal); devuelve null para \"12px\", \"\", null, undefined, true y NaN.",
      "normalizarUsuario(entrada): recibe un objeto de usuario parcial y devuelve uno completo con valores por defecto (nombre, rol, activo) usando destructuring, sin mutar la entrada.",
      "formatearPrecio(numero, moneda, locale): formatea con Intl.NumberFormat y no lanza con un número inválido (devuelve \"—\").",
      "resumirCarrito(items): devuelve { total, unidades, masCaro } a partir de [{ nombre, precio, cantidad }] usando métodos de array (sin bucles for manuales).",
    ],
    constraints: [
      "JavaScript puro, sin librerías (nada de lodash). Solo dependencias de desarrollo para los tests.",
      "Ninguna función muta sus argumentos.",
      "Cada función en su propio módulo ES, con export con nombre.",
    ],
    steps: [
      "Crea el repo con un package.json, \"type\": \"module\" y un ejecutor de tests (Vitest o node:test).",
      "Antes de cada función, escribe sus tests: primero el caso feliz y después los casos límite.",
      "Implementa hasta que pasen. Refactoriza si hay bucles manuales que un método de array expresa mejor.",
      "Escribe un README corto con la lista de funciones y un ejemplo de cada una.",
    ],
    deliverable:
      "Enlace a un repositorio público (o la ruta del código si lo trabajas en esta sesión) con las seis funciones, sus tests y un README. Los tests deben poder ejecutarse con un solo comando.",
    passScore: 70,
    rubric: [
      {
        id: "correccion",
        title: "Las funciones hacen lo que dicen",
        points: 25,
        concepts: ["js.metodos-array", "js.objetos"],
        evidence: "Ejecutar la batería de tests propia y mis casos de comprobación sobre las seis funciones.",
        levels: {
          full: "Las seis funciones devuelven el resultado correcto en el caso normal y en los límites que pide el enunciado.",
          partial: "Cuatro o cinco funciones correctas, o todas correctas solo en el caso feliz.",
          none: "Tres o menos funciones correctas.",
        },
      },
      {
        id: "coercion",
        title: "Coerción y casos límite",
        points: 20,
        concepts: ["js.coercion"],
        evidence: "parsearNumero y formatearPrecio con \"12px\", \"\", \" \", null, undefined, true, NaN, [] y \"7,5\".",
        levels: {
          full: "Ningún valor raro se cuela como número válido ni lanza una excepción inesperada; la lógica no depende de truthy/falsy donde el 0 es un valor legítimo.",
          partial: "Rechaza lo evidente, pero acepta alguno de los casos traicioneros (por ejemplo \"\" convertido en 0) o confunde 0 con \"ausente\".",
          none: "Usa Number() o parseFloat() directamente sin validar, o trata el 0 como falso.",
        },
      },
      {
        id: "metodos-array",
        title: "Métodos de array en lugar de bucles manuales",
        points: 15,
        concepts: ["js.metodos-array"],
        evidence: "agruparPor, contarPalabras y resumirCarrito: ¿usan reduce/map/filter/Object.entries donde procede?",
        levels: {
          full: "Usa el método adecuado en cada caso y el código se lee de arriba abajo sin variables auxiliares innecesarias.",
          partial: "Los usa, pero con alguno mal elegido (por ejemplo map solo por sus efectos) o mezclado con bucles for sin necesidad.",
          none: "Todo con bucles for manuales y variables mutables.",
        },
      },
      {
        id: "destructuring-spread",
        title: "Destructuring, valores por defecto y no mutación",
        points: 15,
        concepts: ["js.destructuring", "js.inmutabilidad"],
        evidence: "normalizarUsuario y el resto de funciones: ¿mutan lo que reciben? ¿Usan defaults en la firma o en el destructuring?",
        levels: {
          full: "Valores por defecto con destructuring, spread para copiar y ninguna mutación de los argumentos (hay un test que lo comprueba).",
          partial: "No muta, pero los defaults se hacen con || y fallan con 0, \"\" o false, o no hay test de no mutación.",
          none: "Muta los argumentos o no usa valores por defecto.",
        },
      },
      {
        id: "tests",
        title: "Tests propios",
        points: 15,
        concepts: [],
        evidence: "La carpeta de tests: ¿cubre casos límite, no solo el feliz? ¿Se ejecutan con un único comando?",
        levels: {
          full: "Al menos tres casos por función incluyendo límites; los tests fallan si rompo la función a propósito.",
          partial: "Hay tests, pero solo del caso feliz o de algunas funciones.",
          none: "Sin tests o los tests no se pueden ejecutar.",
        },
      },
      {
        id: "claridad",
        title: "Claridad del código y README",
        points: 10,
        concepts: [],
        evidence: "Nombres, tamaño de las funciones y el README.",
        levels: {
          full: "Nombres descriptivos, funciones cortas y un README con el ejemplo de cada función.",
          partial: "Código legible pero sin README, o README sin ejemplos.",
          none: "Nombres crípticos y sin documentación.",
        },
      },
    ],
  },
];
