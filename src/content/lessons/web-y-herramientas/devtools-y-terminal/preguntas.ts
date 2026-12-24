import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "terminal-rutas-posix",
    kind: "predecir",
    concepts: ["tools.terminal"],
    difficulty: "trampa",
    prompt:
      "El módulo path de Node resuelve rutas con las mismas reglas que una terminal tipo Unix (usamos path.posix para que el resultado no dependa de tu sistema). Fíjate en qué hace resolve cuando uno de los segmentos es absoluto. ¿Qué imprime?",
    code: code("js", `
import path from "node:path";
const p = path.posix;

console.log(p.join("/app", "src", "../lib", "./util.js"));
console.log(p.resolve("/app/src", "../data", "/tmp", "salida.txt"));
console.log(p.resolve("/app/src", "../data", "x.txt"));
console.log(p.basename("/app/lib/util.test.js", ".test.js") + " " + p.extname("/app/lib/util.test.js") + " " + p.dirname("/app/lib/util.test.js"));
`),
    options: opts(
      `/app/lib/util.js
/tmp/salida.txt
/app/data/x.txt
util .js /app/lib`,
      `/app/src/lib/util.js
/app/data/tmp/salida.txt
/app/data/x.txt
util.test .js /app/lib`,
      `/app/lib/util.js
/app/data/tmp/salida.txt
/app/src/data/x.txt
util .test.js /app/lib`,
      `/app/lib/util.js
/tmp/salida.txt
/app/data/x.txt
util .js /app/lib/util.test.js`,
    ),
    correct: "a",
    explanation:
      "join une y normaliza: src/../lib se queda en lib. resolve procesa los segmentos de derecha a izquierda hasta construir una ruta absoluta, así que /tmp ignora todo lo anterior. En la tercera llamada el último segmento es relativo: se parte de /app/src, se sube a /app y se entra en data. basename con sufijo quita .test.js, extname devuelve desde el último punto (.js) y dirname devuelve la carpeta.",
  },
  {
    id: "terminal-env-cadenas",
    kind: "predecir",
    concepts: ["tools.terminal"],
    difficulty: "trampa",
    prompt:
      "Las variables de entorno son siempre texto. Este código las usa como si no lo fueran. ¿Qué imprime?",
    code: code("js", `
process.env.PUERTO = String(3000);
process.env.DEBUG = "false";

console.log(typeof process.env.PUERTO + " " + (Number(process.env.PUERTO) + 1));
console.log(Boolean(process.env.DEBUG) + " " + (process.env.DEBUG === "false"));
delete process.env.PUERTO;
console.log(process.env.PUERTO);
console.log("PUERTO" in process.env);
`),
    options: opts(
      `string 3001
true true
undefined
false`,
      `number 3001
false true
undefined
false`,
      `string 30001
true true
undefined
false`,
      `string 3001
true true
undefined
true`,
    ),
    correct: "a",
    explanation:
      "process.env guarda cadenas: typeof da \"string\" y hay que convertir con Number antes de sumar. La cadena \"false\" no está vacía, así que Boolean la convierte en true: una de las trampas clásicas de las banderas por variable de entorno. delete elimina la variable por completo: el valor es undefined y la clave ya no está.",
  },
  {
    id: "terminal-path-busqueda",
    kind: "predecir",
    concepts: ["tools.terminal"],
    difficulty: "base",
    prompt:
      "Cuando escribes un comando sin ruta, el sistema busca el ejecutable en las carpetas de PATH, en orden. Este código lo simula con un sistema de archivos de mentira. ¿Qué imprime?",
    code: code("js", `
const sistema = new Set([
  "/usr/local/bin/node",
  "/usr/bin/node",
  "/usr/bin/git",
  "/home/ana/.local/bin/pnpm",
]);

const buscar = (cmd, PATH) => {
  for (const dir of PATH.split(":")) {
    if (dir && sistema.has(dir + "/" + cmd)) return dir + "/" + cmd;
  }
  return cmd + " no encontrado";
};

console.log(buscar("node", "/usr/bin:/usr/local/bin"));
console.log(buscar("node", "/usr/local/bin:/usr/bin"));
console.log(buscar("pnpm", "/usr/bin:/usr/local/bin"));
console.log(buscar("git", "/usr/local/bin:/usr/bin"));
`),
    options: opts(
      `/usr/bin/node
/usr/local/bin/node
pnpm no encontrado
/usr/bin/git`,
      `/usr/local/bin/node
/usr/local/bin/node
pnpm no encontrado
/usr/bin/git`,
      `/usr/bin/node
/usr/local/bin/node
/home/ana/.local/bin/pnpm
/usr/bin/git`,
      `/usr/bin/node
/usr/bin/node
pnpm no encontrado
git no encontrado`,
    ),
    correct: "a",
    explanation:
      "Gana la primera carpeta de PATH que contiene el ejecutable: por eso el orden decide qué versión de node se ejecuta cuando hay dos instaladas. pnpm existe en el sistema, pero su carpeta no está en ese PATH, y desde el punto de vista del shell es como si no existiera. git solo está en /usr/bin, que sí aparece en el segundo PATH.",
  },
  {
    id: "devtools-debugger-sin-depurador",
    kind: "predecir",
    concepts: ["web.devtools"],
    difficulty: "base",
    prompt:
      "La sentencia debugger pausa la ejecución cuando hay un depurador conectado. Este código se ejecuta con Node sin ningún depurador (como un visitante con DevTools cerradas). ¿Qué imprime?",
    code: code("js", `
function sumar(a, b) {
  debugger;
  return a + b;
}

console.log("antes");
console.log(sumar(2, 3));
console.log("después");
`),
    options: opts(
      `antes
5
después`,
      `antes
Uncaught SyntaxError
después`,
      `antes`,
      `antes
undefined
después`,
    ),
    correct: "a",
    explanation:
      "Según MDN, si no hay ninguna funcionalidad de depuración disponible, la sentencia debugger no tiene ningún efecto: el código sigue con normalidad. Por eso un debugger olvidado no rompe nada para quien no tenga las DevTools abiertas, pero sí congela la ejecución para quien las tenga (otro motivo para no subirlo a producción).",
  },
  {
    id: "devtools-panel-peticion",
    kind: "opcion",
    concepts: ["web.devtools"],
    difficulty: "base",
    prompt:
      "El botón \"Pagar\" no hace nada. Quieres saber si el navegador llegó a enviar la petición, con qué código de estado respondió el servidor y cuánto tardó. ¿Qué panel de Chrome DevTools es el adecuado?",
    options: opts(
      "Network",
      "Elements",
      "Sources",
      "Application",
    ),
    correct: "a",
    explanation:
      "Network es el panel para ver y depurar la actividad de red: cada petición con su estado, sus cabeceras, su cuerpo y su desglose de tiempos. Elements muestra y edita el DOM y el CSS, Sources sirve para depurar JavaScript con breakpoints y Application inspecciona lo que la página tiene almacenado (cookies, localStorage…).",
  },
  {
    id: "devtools-timing-ttfb",
    kind: "opcion",
    concepts: ["web.devtools", "web.navegador"],
    difficulty: "trampa",
    prompt:
      "En la pestaña Timing de una petición lenta ves esto: Queueing 1 ms, DNS lookup 0 ms, Initial connection 0 ms (la conexión ya existía), \"Waiting for server response\" 3,4 s y Content Download 6 ms. ¿Qué te dice?",
    options: opts(
      "El navegador estuvo esperando el primer byte de la respuesta: el tiempo se perdió antes de que llegara nada, no al descargar el cuerpo",
      "La descarga del cuerpo fue lo lento, así que conviene comprimir o reducir la respuesta",
      "La resolución DNS tardó, hay que revisar el dominio",
      "La petición estuvo bloqueada por tener demasiadas conexiones abiertas con el origen",
    ),
    correct: "a",
    explanation:
      "\"Waiting for server response\" es el tiempo hasta el primer byte (TTFB): el navegador espera a que empiece a llegar la respuesta. Con la descarga (6 ms), el DNS (0) y la cola (1 ms) descartados, la espera está en lo que ocurre antes de que el servidor empiece a responder, por ejemplo generar la página. Es justo el tipo de pista que separa un problema de servidor de uno de red o de tamaño.",
  },
  {
    id: "devtools-breakpoint-condicional",
    kind: "opcion",
    concepts: ["web.devtools"],
    difficulty: "base",
    prompt:
      "Un bucle procesa 5.000 pedidos y solo falla con el pedido cuyo id es 42. Quieres que la ejecución se pause únicamente en esa iteración, sin editar el código fuente. ¿Qué tipo de breakpoint de DevTools usas?",
    options: opts(
      "Un breakpoint de línea condicional (con la condición id === 42)",
      "Un logpoint, que pausa cuando se cumple una expresión",
      "Un breakpoint de cambio en el DOM",
      "Un breakpoint de escucha de evento (event listener)",
    ),
    correct: "a",
    explanation:
      "El breakpoint de línea condicional solo pausa cuando se cumple la condición que defines. Un logpoint imprime un mensaje en la consola sin pausar la ejecución (no es lo que se pide), el de DOM pausa cuando cambia un nodo y el de event listener pausa cuando se dispara un evento como un clic.",
  },
  {
    id: "terminal-command-not-found",
    kind: "opcion",
    concepts: ["tools.terminal"],
    difficulty: "base",
    prompt:
      "En el portátil nuevo de un compañero, la terminal responde que el comando pnpm no se encuentra, aunque acaba de instalarlo. ¿Qué es lo más probable que esté pasando?",
    options: opts(
      "La carpeta donde se instaló pnpm no está en la variable PATH de esa sesión, así que la terminal no lo encuentra",
      "El archivo de pnpm no tiene permiso de lectura para el grupo",
      "La variable HOME no está definida",
      "pnpm solo se puede ejecutar si antes se hace cd a su carpeta",
    ),
    correct: "a",
    explanation:
      "Al ejecutar un comando sin ruta, el sistema busca un ejecutable con ese nombre en las carpetas listadas en PATH. Si la carpeta del instalador no está ahí (o la sesión se abrió antes del cambio y no lo ha recargado), el resultado es que no lo encuentra. No hace falta estar en su carpeta: PATH existe precisamente para eso.",
  },
  {
    id: "terminal-env-ambito",
    kind: "opcion",
    concepts: ["tools.terminal"],
    difficulty: "trampa",
    prompt:
      "En una terminal bash ejecutas export API_URL=https://api.dev.test y la app lee la variable sin problema. Abres una segunda terminal, arrancas la misma app y process.env.API_URL es undefined. ¿Por qué?",
    options: opts(
      "La variable se definió en el entorno de la primera sesión de shell (y de los procesos que lance); la segunda terminal es otro proceso con su propio entorno",
      "export solo funciona una vez por ordenador",
      "Node ignora process.env cuando hay más de una terminal abierta",
      "Las variables de entorno se borran al ejecutar la app por primera vez",
    ),
    correct: "a",
    explanation:
      "Una variable exportada se marca para pasarla al entorno de los comandos que se ejecuten después desde esa sesión; no se comparte con otras terminales ya abiertas. PowerShell funciona igual: cambiar una variable de entorno afecta solo a la sesión actual, y para que persista hay que usar un archivo de inicio del shell (como ~/.bashrc o ~/.zshrc) o los mecanismos del sistema.",
  },
  {
    id: "terminal-permiso-ejecucion",
    kind: "opcion",
    concepts: ["tools.terminal"],
    difficulty: "trampa",
    prompt:
      "Al listar con ls -l, el archivo despliegue.sh muestra los permisos -rw-r--r--. Al intentar ejecutarlo como ./despliegue.sh, el shell se niega. ¿Cuál es la causa y la solución en un sistema tipo Unix?",
    options: opts(
      "Ninguna de las tres clases (propietario, grupo, otros) tiene el permiso de ejecución (x); se añade, por ejemplo, con chmod 755 despliegue.sh",
      "El propietario no tiene permiso de escritura; se arregla con chmod 444 despliegue.sh",
      "Falta el permiso de lectura para el propietario; se arregla con chmod 044 despliegue.sh",
      "Los permisos están bien: hay que ejecutarlo siempre como administrador",
    ),
    correct: "a",
    explanation:
      "Los nueve caracteres después del tipo son tres grupos (propietario, grupo, otros) de lectura r, escritura w y ejecución x. Aquí solo hay r y w para el propietario y r para el resto: ni un x. En modo numérico r vale 4, w vale 2 y x vale 1, de modo que 755 es rwxr-xr-x: el propietario lo puede todo y los demás pueden leer y ejecutar.",
  },
  {
    id: "terminal-pipe-redireccion",
    kind: "opcion",
    concepts: ["tools.terminal"],
    difficulty: "base",
    prompt:
      "En una terminal tipo Unix, ¿qué afirmación sobre los operadores | y > es correcta?",
    options: opts(
      "| conecta la salida estándar de un comando con la entrada estándar del siguiente; > escribe la salida en un archivo, creándolo o vaciándolo si ya existe",
      "| escribe la salida en un archivo; > conecta la salida de un comando con la entrada del siguiente",
      "| y > hacen lo mismo, la diferencia es solo de estilo",
      "> añade siempre al final del archivo sin borrar lo que había",
    ),
    correct: "a",
    explanation:
      "La tubería (|) encadena comandos: lo que uno imprime es lo que el siguiente lee, como en ls | wc -l, que cuenta las líneas que imprime ls. La redirección > envía la salida a un archivo y, si existe, lo trunca a tamaño cero; para añadir al final se usa >>.",
  },
];
