import type { ProjectGuide } from "../types";

export const guidesM05: readonly ProjectGuide[] = [
  {
    projectId: "p05-buscador",
    brief:
      "Vas a construir un buscador que consulta una API pública mientras el usuario escribe. Es el caso de libro de los problemas de asincronía: hay que esperar un poco antes de pedir (debounce), cancelar la petición anterior cuando llega una nueva, no pintar respuestas viejas que llegan tarde y contar con que las cosas fallan. Hazlo en JavaScript puro, sin frameworks, para ver cada pieza.",
    requirements: [
      "Un campo de búsqueda que consulta una API pública sin clave (por ejemplo la búsqueda de usuarios de GitHub o PokéAPI) mientras se escribe.",
      "Debounce de unos 300 ms: no se lanza una petición por cada pulsación.",
      "Cada nueva búsqueda cancela la anterior con AbortController.",
      "Una respuesta antigua nunca sobrescribe a una más reciente (aunque llegue después).",
      "Estados visibles: vacío, cargando, resultados, sin resultados y error, cada uno con su mensaje.",
      "Una respuesta HTTP con error (404, 403, 500) se trata como error, y hay un botón para reintentar.",
      "Con el campo vacío no se hace ninguna petición y se limpian los resultados.",
    ],
    constraints: [
      "JavaScript puro con async/await. Sin librerías de peticiones ni de debounce.",
      "Un AbortError no se muestra como error al usuario.",
      "Los datos de la API se insertan como texto (textContent), nunca con innerHTML.",
      "La función debounce y la función de búsqueda deben poder probarse sin el navegador.",
    ],
    steps: [
      "Escribe debounce(fn, ms) y pruébala con temporizadores simulados.",
      "Escribe buscar(consulta, { signal }) que haga fetch, compruebe res.ok y devuelva los datos.",
      "Conecta ambas con el campo: cada búsqueda crea un AbortController nuevo y aborta el anterior.",
      "Añade los estados de la interfaz con una única variable de estado y una función que los dibuja.",
      "Simula fallos (desconecta la red, usa una URL inexistente) y respuestas lentas para comprobar las carreras.",
      "Escribe el README explicando qué problema evita cada pieza.",
    ],
    deliverable:
      "Enlace a un repositorio público y a la versión desplegada, o la ruta del código si se trabaja en esta sesión, con los tests de debounce y de la lógica de búsqueda.",
    passScore: 70,
    rubric: [
      {
        id: "debounce",
        title: "Debounce correcto",
        points: 15,
        concepts: ["async.debounce-throttle", "async.callbacks"],
        evidence: "La implementación de debounce y su test con temporizadores simulados.",
        levels: {
          full: "Reinicia el temporizador en cada llamada, conserva los argumentos de la última y está probado.",
          partial: "Retrasa, pero no cancela el temporizador anterior o pierde los argumentos, o no tiene test.",
          none: "No hay debounce: se pide en cada pulsación.",
        },
      },
      {
        id: "cancelacion",
        title: "Cancelación con AbortController",
        points: 20,
        concepts: ["async.abort"],
        evidence: "Cómo se crea y se aborta el controlador, y si el signal llega al fetch. Mirar la pestaña Red al escribir deprisa.",
        levels: {
          full: "Cada búsqueda aborta la anterior, el signal llega al fetch y el AbortError se ignora sin mostrar error.",
          partial: "Aborta, pero el AbortError aparece como error en pantalla o el controlador se reutiliza mal.",
          none: "No hay cancelación.",
        },
      },
      {
        id: "carreras",
        title: "Sin condiciones de carrera",
        points: 15,
        concepts: ["async.race-conditions"],
        evidence: "Qué impide que una respuesta lenta sobrescriba una más reciente. Probar con un retardo artificial en la primera petición.",
        levels: {
          full: "El resultado mostrado siempre corresponde a la última búsqueda, también si la cancelación no llegó a tiempo.",
          partial: "Funciona en condiciones normales, pero un caso de red lenta puede mostrar datos viejos.",
          none: "Se pintan las respuestas en el orden en que llegan.",
        },
      },
      {
        id: "errores-http",
        title: "Errores de red y de HTTP",
        points: 15,
        concepts: ["async.fetch", "js.errores"],
        evidence: "El uso de res.ok o res.status y el try/catch alrededor del fetch.",
        levels: {
          full: "Una respuesta no OK se convierte en error, los fallos de red también, el mensaje es comprensible y existe el botón de reintentar.",
          partial: "Captura los fallos de red, pero un 404 o un 500 se trata como si fuera un resultado.",
          none: "No hay gestión de errores.",
        },
      },
      {
        id: "estados-ui",
        title: "Estados de la interfaz",
        points: 10,
        concepts: ["dom.render-desde-estado"],
        evidence: "Los cinco estados: vacío, cargando, resultados, sin resultados, error.",
        levels: {
          full: "Los cinco estados existen, se dibujan desde una única variable de estado y no se pisan entre sí.",
          partial: "Faltan uno o dos estados, o los estados se controlan con banderas sueltas que se contradicen.",
          none: "Solo se ve la lista de resultados.",
        },
      },
      {
        id: "async-limpio",
        title: "Código asíncrono claro",
        points: 10,
        concepts: ["async.async-await", "async.promesas"],
        evidence: "El flujo de la función de búsqueda.",
        levels: {
          full: "async/await con try/catch/finally, sin mezclar then anidados, y el estado de carga se apaga siempre en finally.",
          partial: "Funciona, pero con then y async mezclados o el indicador de carga se queda a veces encendido.",
          none: "Callbacks anidados o promesas sin manejar.",
        },
      },
      {
        id: "tests-readme",
        title: "Tests y README",
        points: 15,
        concepts: [],
        evidence: "Tests de debounce y de buscar (con fetch simulado) y el README.",
        levels: {
          full: "Tests con fetch simulado de éxito, error HTTP y cancelación, y un README que explica qué problema evita cada pieza.",
          partial: "Hay tests de una parte o README sin explicación.",
          none: "Sin tests ni README.",
        },
      },
    ],
  },
];
