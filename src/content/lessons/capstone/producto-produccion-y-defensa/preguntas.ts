import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "capstone-recorte-por-valor-dia",
    kind: "predecir",
    concepts: ["capstone.alcance"],
    difficulty: "trampa",
    prompt:
      "Un backlog de cuatro funcionalidades y un apetito fijo de 8 días. Se ordena por valor por día y se mete cada una si cabe en lo que queda. ¿Qué imprime?",
    code: code("js", `
const backlog = [
  { id: "a", valor: 5, dias: 4 },
  { id: "b", valor: 3, dias: 1 },
  { id: "c", valor: 4, dias: 5 },
  { id: "d", valor: 2, dias: 2 },
];
const apetito = 8;

let restan = apetito;
const dentro = [];
const porRatio = [...backlog].sort((x, y) => y.valor / y.dias - x.valor / x.dias);
for (const f of porRatio) {
  if (f.dias <= restan) {
    dentro.push(f.id);
    restan -= f.dias;
  }
}

console.log(dentro.join(","));
console.log("restan " + restan);
console.log("fuera " + backlog.filter((f) => !dentro.includes(f.id)).map((f) => f.id).join(","));
`),
    options: opts(
      "a,b,d\nrestan 1\nfuera c",
      "b,a,d,c\nrestan -4\nfuera ",
      "b,a,d\nrestan 1\nfuera c",
      "b,a\nrestan 3\nfuera c,d",
    ),
    correct: "c",
    explanation:
      "Valor por día: b = 3, a = 1,25, d = 1, c = 0,8. En ese orden: b cabe (restan 7), a cabe (restan 3), d cabe (restan 1) y c necesita 5 días y no cabe. La opción a tiene los mismos elementos pero en el orden de «más valor total primero», que es otro criterio; la b ignora la comprobación de que quepa; la d se detiene antes de tiempo. Es la idea mecánica de «tiempo fijo, alcance variable»: el tiempo no se mueve y lo que no cabe se queda fuera. Un valor por día de una hoja de cálculo es solo una ayuda para pensar: no sustituye hablar con quien va a usar el producto. Comprobado ejecutando el código con Node 22.",
  },
  {
    id: "capstone-tiempo-fijo-alcance-variable",
    kind: "opcion",
    concepts: ["capstone.alcance"],
    difficulty: "trampa",
    prompt:
      "Te das tres semanas para el capstone. En la mitad ves que no llegarás a todo: faltan el login con tres proveedores, las notificaciones y la feature de IA. Siguiendo el principio de «tiempo fijo, alcance variable» de Shape Up, ¿qué haces?",
    options: opts(
      "Pides una semana más: una buena estimación se corrige cuando se descubre más trabajo.",
      "Fijas la fecha y recortas el alcance: decides qué es núcleo y qué periferia (por ejemplo, un solo proveedor de login y sin notificaciones) y entregas el flujo completo más pequeño que siga resolviendo el problema, con los requisitos de calidad del proyecto intactos.",
      "Trabajas de noche y fines de semana para mantener todo el alcance.",
      "Mantienes todas las funcionalidades y recortas los tests y la accesibilidad, que no se ven.",
    ),
    correct: "b",
    explanation:
      "Shape Up distingue el apetito de la estimación: «las estimaciones empiezan con un diseño y terminan en un número; los apetitos empiezan con un número y terminan en un diseño». El principio «tiempo fijo, alcance variable» dice que lo que cede es el alcance, y su glosario define el «scope hammering» como cuestionar con fuerza un diseño, una implementación o un caso de uso para recortar alcance y terminar dentro de la caja de tiempo. La opción a mueve la fecha (lo contrario); la c es solo esfuerzo; la d no recorta alcance sino calidad invisible, y en esta plataforma los tests, la accesibilidad y la seguridad forman parte de lo que significa «terminado» en el capstone (es criterio de la rúbrica del proyecto, no una regla de Shape Up). Shape Up describe equipos y ciclos de seis semanas: aplicarlo a un proyecto personal es una adaptación.",
  },
  {
    id: "capstone-que-entra-en-el-mvp",
    kind: "opcion",
    concepts: ["capstone.alcance"],
    difficulty: "base",
    prompt:
      "Vas a definir el MVP de DevBoard Pro para tu capstone. El proyecto final pide una app full-stack desplegada, con tests, CI, accesibilidad, un presupuesto de performance y una feature de IA. ¿Qué criterio de alcance es el más sólido?",
    options: opts(
      "Incluir todas las funciones que tengan los productos parecidos, para no quedar por debajo.",
      "Incluir primero lo más fácil de programar, para llevar muchas funciones terminadas.",
      "Diseñar la interfaz completa antes de decidir qué funciones existen.",
      "Escribir el problema y a quién se lo resuelves, elegir el flujo completo más pequeño que lo resuelve de punta a punta (con la feature de IA y los requisitos del proyecto dentro) y anotar por escrito qué queda explícitamente fuera.",
    ),
    correct: "d",
    explanation:
      "Shape Up describe el trabajo bien definido como «acotado»: dice qué no hacer y dónde parar, fija un apetito y limita el alcance para que quepa. Un MVP que se puede defender empieza por un problema y una persona concreta, y por un flujo entero de punta a punta (no veinte pantallas a medias). Además tiene que contener lo que el proyecto exige (esto último sale de la guía del proyecto de la plataforma) y una lista de lo que se deja fuera a propósito, para poder explicarlo en la defensa. Copiar a la competencia (a), elegir por facilidad (b) o empezar por el diseño completo (c) no parten del problema. Es criterio de ingeniería de producto; la parte citable es la de Shape Up.",
  },
  {
    id: "capstone-laboratorio-y-campo",
    kind: "opcion",
    concepts: ["capstone.produccion"],
    difficulty: "trampa",
    prompt:
      "Tu capstone saca 98 en Lighthouse en tu portátil. Tras desplegar, quien lo prueba en el móvil dice que \"los clics tardan\". ¿Qué conclusión es la correcta según web.dev?",
    options: opts(
      "Lighthouse es una prueba simulada y no sustituye los datos de campo; además no mide INP (no hay entrada de usuario), así que usa el Total Blocking Time como aproximación. Hay que mirar INP en el percentil 75 de usuarios reales.",
      "Lighthouse siempre sobreestima el rendimiento por culpa del alojamiento; el 98 no vale nada.",
      "INP solo importa en ordenadores de sobremesa, así que el móvil no cuenta.",
      "Con un 98 no puede haber un problema de rendimiento: quien lo prueba tendrá mala conexión.",
    ),
    correct: "a",
    explanation:
      "Según el artículo de web.dev sobre los Core Web Vitals, las herramientas de laboratorio son útiles en desarrollo, pero según el artículo solo la medición de campo captura el panorama completo; Lighthouse no puede medir INP porque no tiene interacción del usuario y usa Total Blocking Time como sustituto. Los umbrales buenos, medidos en el percentil 75 de las cargas (separando móvil y escritorio), son LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1. La documentación de producción de Next.js dice lo mismo desde otro ángulo: Lighthouse es una prueba simulada que debe combinarse con datos de campo. Las opciones b, c y d afirman cosas que ninguna de las fuentes sostiene. Este entorno no puede medir rendimiento real de navegador: la afirmación es sobre cómo interpretar la medida, no una medida.",
  },
  {
    id: "capstone-p75-no-es-la-mediana",
    kind: "predecir",
    concepts: ["capstone.produccion"],
    difficulty: "trampa",
    prompt:
      "Ocho cargas de página dejan estos LCP (ms). El umbral bueno es 2500 ms en el percentil 75, calculado por rango más cercano. ¿Qué imprime?",
    code: code("js", `
const lcp = [1900, 2300, 2100, 3100, 2700, 2000, 2600, 1800];

const orden = [...lcp].sort((a, b) => a - b);
const pos = (p) => Math.ceil((p / 100) * orden.length) - 1;

console.log("mediana=" + orden[pos(50)]);
console.log("p75=" + orden[pos(75)]);
console.log(orden[pos(75)] <= 2500 ? "pasa" : "no pasa");
`),
    options: opts(
      "mediana=2100\np75=2600\npasa",
      "mediana=2100\np75=2600\nno pasa",
      "mediana=2200\np75=2700\nno pasa",
      "mediana=2100\np75=2300\npasa",
    ),
    correct: "b",
    explanation:
      "Ordenados: 1800, 1900, 2000, 2100, 2300, 2600, 2700, 3100. Con n = 8, la posición del 50 % es ceil(4) = 4 (el cuarto valor: 2100) y la del 75 % es ceil(6) = 6 (el sexto: 2600). 2600 supera 2500, así que no pasa, aunque la mediana esté cómodamente por debajo. Por eso el umbral se evalúa en el percentil 75: una de cada cuatro cargas es peor que ese valor. (Con otro método de percentil, como la interpolación, saldrían números distintos: hay que decir cuál usas.) Comprobado ejecutando el código con Node 22.",
  },
  {
    id: "capstone-controles-rapidos-de-accesibilidad",
    kind: "opcion",
    concepts: ["capstone.produccion"],
    difficulty: "trampa",
    prompt:
      "Pasas los controles preliminares de accesibilidad del W3C (título de página, texto alternativo, encabezados, contraste, redimensionar el texto, teclado y foco visible, formularios con etiquetas) y alguien en el equipo escribe en el README «accesible». ¿Qué puedes afirmar con rigor?",
    options: opts(
      "Que cumple WCAG 2.2 nivel AA, porque esos controles son los de ese nivel.",
      "Que es accesible, porque las herramientas automáticas no han encontrado errores.",
      "Que funciona bien con lectores de pantalla, porque el foco es visible y hay etiquetas.",
      "Solo que ha superado unas comprobaciones rápidas: el propio W3C dice que cubren pocos problemas y no son definitivas, y que una página puede pasarlas y aun así tener barreras significativas. Hay que escribir qué se comprobó y cómo, y no más.",
    ),
    correct: "d",
    explanation:
      "La página de comprobaciones preliminares del W3C WAI dice que cubren «solo unos pocos problemas de accesibilidad y están diseñadas para ser rápidas y fáciles, no definitivas», y avisa de que una página podría parecer pasarlas y aun así tener barreras significativas. Por eso ni a (esos controles no son una auditoría de WCAG AA) ni b ni c se pueden afirmar. Lo que sí es concreto y comprobable: por ejemplo, WCAG 2.2 pide en el nivel AA una relación de contraste mínima de 4,5:1 para texto normal y 3:1 para texto grande (18 pt, o 14 pt en negrita). Redactar «comprobé X con Y» es más defendible que «es accesible».",
  },
  {
    id: "capstone-alerta-que-merece-una-pagina",
    kind: "opcion",
    concepts: ["capstone.produccion"],
    difficulty: "base",
    prompt:
      "Quieres que te avisen solo cuando haya algo que arreglar de verdad. Según el capítulo de monitorización del libro de SRE de Google (los cuatro «golden signals»: latencia, tráfico, errores y saturación), ¿cuál de estas alertas es un síntoma directo de lo que sufre quien usa la app y es accionable?",
    options: opts(
      "La CPU del servidor supera el 50 % durante un instante.",
      "Salta cada excepción individual que aparece en el registro.",
      "La tasa de peticiones fallidas o la latencia superan lo acordado durante varios minutos seguidos.",
      "Queda menos de un 30 % de memoria libre en una máquina.",
    ),
    correct: "c",
    explanation:
      "El libro de SRE distingue el «qué» (el síntoma) del «porqué» (la causa) y dice que es una de las distinciones más importantes al diseñar monitorización. También que cada aviso que llega a una persona debe ser accionable y exigir pensar, no una reacción mecánica. Errores y latencia son dos de los cuatro «golden signals» y son lo que nota el usuario. La CPU o la memoria sueltas (a, d) son recursos útiles para un panel o para diagnosticar la causa, pero no son por sí mismas lo que sufre la persona; y una alerta por cada excepción (b) es ruido que acaba ignorándose. Qué umbrales y duraciones son razonables depende de tu servicio.",
  },
  {
    id: "capstone-secreto-con-prefijo-publico",
    kind: "opcion",
    concepts: ["capstone.produccion"],
    difficulty: "trampa",
    prompt:
      "Haces la revisión previa a producción del capstone y anotas cuatro hallazgos. ¿Cuál es un bloqueante (no se despliega hasta arreglarlo)?",
    options: opts(
      "No hay `sitemap.xml` ni `robots.txt`.",
      "La clave del proveedor de IA está en una variable llamada `NEXT_PUBLIC_LLM_API_KEY`.",
      "Falta una imagen Open Graph para compartir en redes.",
      "Hay un aviso de estilo de ESLint que no afecta al comportamiento.",
    ),
    correct: "b",
    explanation:
      "La documentación de variables de entorno de Next.js explica que las variables con prefijo `NEXT_PUBLIC_` se sustituyen en tiempo de compilación por su valor dentro del JavaScript que se envía al navegador; las que no lo llevan solo están disponibles en Node. La lista de producción de Next.js pide que solo las variables públicas lleven ese prefijo y que los `.env.*` estén en `.gitignore`. Una clave de pago por uso en el bundle es legible por cualquiera (y OWASP incluye el consumo sin límites entre los riesgos de las apps con LLM). Los otros tres hallazgos son mejoras de SEO, de compartición y de estilo que no ponen en riesgo a nadie. La prueba que propone The Twelve-Factor App para la configuración también lo marca: ¿podría publicarse el código mañana sin comprometer credenciales?",
  },
  {
    id: "capstone-justificar-una-decision",
    kind: "opcion",
    concepts: ["capstone.defensa"],
    difficulty: "base",
    prompt:
      "En la defensa te preguntan: «¿Por qué Next.js y no Vite con React Router?». ¿Qué respuesta es la mejor defendida?",
    options: opts(
      "«Necesitaba rutas, servidor y despliegue en pocas semanas (contexto). Valoré Vite con un servidor aparte y Remix, y los descarté por tiempo de montaje y por falta de experiencia previa (alternativas). Acepté depender de un framework grande y con cambios frecuentes entre versiones (consecuencia), y lo reconsideraría si el proyecto no necesitara servidor».",
      "«Porque es el más popular, así que será lo mejor».",
      "«Porque lo recomienda todo el mundo en internet».",
      "«Porque era lo que enseñaba el curso, no me planteé otra cosa».",
    ),
    correct: "a",
    explanation:
      "El formato de registro de decisiones de Michael Nygard separa el contexto (las fuerzas en juego), la decisión (la respuesta a esas fuerzas) y las consecuencias (el contexto resultante tras aplicarla). Una buena respuesta de defensa recorre lo mismo en voz alta y añade las alternativas que se descartaron y qué te haría cambiar de idea. Las otras tres opciones apelan a la popularidad o a la inercia, y no se pueden contrastar con nada. Lo de añadir «alternativas» y «qué me haría cambiar» es criterio de esta plataforma (los ADR suelen incluirlas, pero no es parte del texto de Nygard que se ha leído).",
  },
  {
    id: "capstone-lo-que-no-mediste",
    kind: "opcion",
    concepts: ["capstone.defensa"],
    difficulty: "trampa",
    prompt:
      "Te preguntan: «¿Has probado el rendimiento en móviles reales?». Solo tienes Lighthouse en tu portátil. ¿Cuál es la respuesta más sólida?",
    options: opts(
      "«Sí, va perfecta en móvil».",
      "«Eso no es importante para un proyecto de este tamaño».",
      "«Cambiemos de tema: eso no estaba en los requisitos».",
      "«No lo he medido en dispositivos reales. Tengo Lighthouse en laboratorio, que es una simulación y no sustituye datos de campo; el siguiente paso sería registrar los Core Web Vitals de usuarios reales y revisar el percentil 75 de INP y LCP».",
    ),
    correct: "d",
    explanation:
      "Decir lo que no se midió y cuál es el siguiente paso es lo único defendible. El protocolo de evaluación de proyectos de la plataforma lo aplica igual: un criterio que no se pudo comprobar se marca «no verificado» y no suma puntos, en lugar de suponerlo; y sin evidencia no hay nivel completo. La respuesta d conecta además con lo que dicen web.dev y la documentación de producción de Next.js: el laboratorio no sustituye al campo. La opción a es una afirmación sin evidencia (y una mentira, en este caso), la b la descarta y la c esquiva; las tres cierran la conversación en vez de abrirla.",
  },
  {
    id: "capstone-auditar-afirmaciones",
    kind: "predecir",
    concepts: ["capstone.defensa"],
    difficulty: "trampa",
    prompt:
      "Antes de la entrevista, un script revisa cada afirmación de tu README contra la evidencia que existe. ¿Qué imprime?",
    code: code("js", `
const disponibles = new Set(["test:cart", "metric:lcp"]);
const afirmaciones = [
  { id: 1, texto: "Hay tests del carrito", evidencia: ["test:cart"] },
  { id: 2, texto: "LCP p75 en 2,3 s", evidencia: ["test:cart"] },
  { id: 3, texto: "Accesible por teclado", evidencia: ["test:teclado"] },
  { id: 4, texto: "Despliegue automático", evidencia: [] },
];

for (const a of afirmaciones) {
  let estado = "ok";
  if (a.evidencia.length === 0) estado = "sin evidencia";
  else if (a.evidencia.some((e) => !disponibles.has(e))) estado = "evidencia rota";
  else if (/\\d/.test(a.texto) && !a.evidencia.some((e) => e.startsWith("metric:"))) estado = "falta métrica";
  console.log(a.id + ": " + estado);
}
`),
    options: opts(
      "1: ok\n2: ok\n3: evidencia rota\n4: sin evidencia",
      "1: ok\n2: falta métrica\n3: sin evidencia\n4: sin evidencia",
      "1: ok\n2: falta métrica\n3: evidencia rota\n4: sin evidencia",
      "1: ok\n2: falta métrica\n3: evidencia rota\n4: ok",
    ),
    correct: "c",
    explanation:
      "La 1 tiene evidencia que existe y su texto no tiene cifras: ok. La 2 tiene evidencia que existe (el test del carrito), pero su texto es cuantitativo (contiene dígitos) y no cita ninguna métrica: falta métrica. La 3 cita `test:teclado`, que no existe: evidencia rota (es peor que no tener ninguna, porque parece respaldada). La 4 no tiene evidencia: sin evidencia. El orden de las comprobaciones importa: una lista vacía se detecta antes que una referencia rota. Es una regla de la plataforma, no un estándar: la idea es que cada cosa que dices en la defensa tenga algo que enseñar. Comprobado ejecutando el código con Node 22.",
  },
];
