import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "http-url-partes",
    kind: "predecir",
    concepts: ["web.http"],
    difficulty: "base",
    prompt:
      "La clase URL descompone una dirección en partes. Fíjate en el puerto: el segundo URL usa el puerto por defecto de https. ¿Qué imprime?",
    code: code("js", `
const a = new URL("https://shop.example.com:8443/pedidos/42?estado=abierto#detalle");
const b = new URL("https://shop.example.com:443/");

console.log([a.origin, a.pathname, a.search, a.hash].join(" "));
console.log(JSON.stringify(b.port) + " " + b.host);
`),
    options: opts(
      `https://shop.example.com:8443 /pedidos/42 ?estado=abierto #detalle
"" shop.example.com`,
      `https://shop.example.com:8443 /pedidos/42 estado=abierto detalle
"443" shop.example.com:443`,
      `https://shop.example.com /pedidos/42?estado=abierto #detalle
"" shop.example.com`,
      `https://shop.example.com:8443 /pedidos/42 ?estado=abierto #detalle
"443" shop.example.com:443`,
    ),
    correct: "a",
    explanation:
      "origin incluye esquema, dominio y puerto (si no es el de por defecto); pathname es solo la ruta, sin la consulta; search conserva el signo ? y hash conserva la #. Con el puerto por defecto del esquema (443 en https) el URL lo omite: port es la cadena vacía y host queda sin puerto.",
  },
  {
    id: "http-url-relativa",
    kind: "predecir",
    concepts: ["web.http"],
    difficulty: "trampa",
    prompt:
      "new URL(relativo, base) resuelve una ruta relativa como lo hace un enlace en una página. La base termina en /pedidos, sin barra final. ¿Qué imprime?",
    code: code("js", `
const base = "https://example.com/tienda/pedidos";

console.log(new URL("detalle", base).pathname);
console.log(new URL("/detalle", base).pathname);
console.log(new URL("../detalle", base).pathname);
console.log(new URL("?pagina=2", base).href);
`),
    options: opts(
      `/tienda/detalle
/detalle
/detalle
https://example.com/tienda/pedidos?pagina=2`,
      `/tienda/pedidos/detalle
/detalle
/tienda/detalle
https://example.com/tienda/pedidos?pagina=2`,
      `/tienda/detalle
/tienda/detalle
/detalle
https://example.com/tienda/pedidos?pagina=2`,
      `/tienda/detalle
/detalle
/detalle
https://example.com/?pagina=2`,
    ),
    correct: "a",
    explanation:
      "Una ruta relativa sustituye el último segmento de la base (pedidos), no se añade detrás: de ahí /tienda/detalle. Con barra inicial se parte de la raíz del sitio. ../ sube un nivel desde /tienda/, así que cae en /detalle. Y una consulta sola (?pagina=2) conserva la ruta de la base y cambia solo la consulta.",
  },
  {
    id: "http-searchparams-set-append",
    kind: "predecir",
    concepts: ["web.http"],
    difficulty: "trampa",
    prompt:
      "URLSearchParams admite claves repetidas. ¿En qué se diferencian append y set, y get de getAll? Observa también cómo se codifica el espacio. ¿Qué imprime?",
    code: code("js", `
const p = new URLSearchParams("etiqueta=a&etiqueta=b&q=zapatos+rojos");
p.append("etiqueta", "c");
p.set("q", "gorra azul");

console.log(p.get("etiqueta") + "|" + p.getAll("etiqueta").length);
console.log(p.toString());
p.set("etiqueta", "z");
console.log(p.toString());
`),
    options: opts(
      `a|3
etiqueta=a&etiqueta=b&q=gorra+azul&etiqueta=c
etiqueta=z&q=gorra+azul`,
      `c|3
etiqueta=a&etiqueta=b&etiqueta=c&q=gorra%20azul
etiqueta=z&q=gorra%20azul`,
      `a|3
etiqueta=a&etiqueta=b&q=gorra+azul&etiqueta=c
etiqueta=z&etiqueta=b&etiqueta=c&q=gorra+azul`,
      `a|1
etiqueta=a&q=gorra+azul&etiqueta=c
etiqueta=z&q=gorra+azul`,
    ),
    correct: "a",
    explanation:
      "get devuelve solo el primer valor (a); getAll devuelve los tres. append añade al final sin tocar lo que había, y set sobre q sustituye ese valor en su sitio. toString codifica el espacio como +. Por último, set sobre una clave con varios valores deja uno solo: sustituye el primero y elimina los demás.",
  },
  {
    id: "http-fetch-no-rechaza",
    kind: "predecir",
    concepts: ["web.http"],
    difficulty: "trampa",
    prompt:
      "fetch devuelve una promesa de Response. Simulamos cuatro resultados: tres respuestas del servidor (con distintos estados) y un fallo de red. ¿Qué imprime?",
    code: code("js", `
const intentos = [
  Promise.resolve(new Response("ok", { status: 200 })),
  Promise.resolve(new Response("no existe", { status: 404 })),
  Promise.resolve(new Response("caído", { status: 503 })),
  Promise.reject(new Error("sin red")),
];

const resultados = [];
for (const intento of intentos) {
  try {
    const res = await intento;
    resultados.push(res.status + ":" + res.ok);
  } catch {
    resultados.push("rechazada");
  }
}
console.log(resultados.join(" "));
`),
    options: opts(
      "200:true 404:false 503:false rechazada",
      "200:true rechazada rechazada rechazada",
      "200:true 404:true 503:true rechazada",
      "200:true 404:false rechazada rechazada",
    ),
    correct: "a",
    explanation:
      "Una promesa de fetch solo se rechaza cuando la petición falla (red caída, URL mal formada…). Si el servidor responde, aunque sea con 404 o 503, la promesa se cumple con una Response cuyo ok es false. Por eso hay que comprobar res.ok o res.status y decidir qué hacer con los errores HTTP.",
  },
  {
    id: "http-cache-fresca",
    kind: "predecir",
    concepts: ["web.http"],
    difficulty: "base",
    prompt:
      "Una respuesta lleva Cache-Control: max-age=604800 (una semana en segundos) y la caché la guarda con una antigüedad (Age) de 86400 s. Este código calcula cuánta frescura le queda. ¿Qué imprime?",
    code: code("js", `
const respuesta = { cacheControl: "public, max-age=604800", age: 86400 };
const maxAge = Number(/max-age=(\\d+)/.exec(respuesta.cacheControl)[1]);

console.log((maxAge - respuesta.age) + " " + (respuesta.age < maxAge ? "fresca" : "obsoleta"));
const tarde = { ...respuesta, age: 700000 };
console.log((maxAge - tarde.age) + " " + (tarde.age < maxAge ? "fresca" : "obsoleta"));
`),
    options: opts(
      `518400 fresca
-95200 obsoleta`,
      `86400 fresca
700000 obsoleta`,
      `518400 fresca
0 obsoleta`,
      `604800 fresca
-95200 obsoleta`,
    ),
    correct: "a",
    explanation:
      "La frescura restante es max-age menos la antigüedad: 604800 − 86400 = 518400 segundos, y mientras la antigüedad sea menor que max-age la respuesta es fresca. Con 700000 s de antigüedad la cuenta da negativo (−95200): la respuesta es obsoleta y para reutilizarla hay que revalidarla con el servidor.",
  },
  {
    id: "http-401-vs-403",
    kind: "opcion",
    concepts: ["web.http"],
    difficulty: "base",
    prompt:
      "Una API responde a dos peticiones. (A) El token de sesión del usuario ha caducado. (B) Un usuario ya autenticado con rol \"lector\" intenta borrar un pedido, algo que solo puede hacer un administrador. Según la semántica estándar de HTTP, ¿qué estado corresponde a cada caso?",
    options: opts(
      "A: 401 Unauthorized; B: 403 Forbidden",
      "A: 403 Forbidden; B: 401 Unauthorized",
      "Ambos: 401 Unauthorized",
      "A: 400 Bad Request; B: 403 Forbidden",
    ),
    correct: "a",
    explanation:
      "401 significa en la práctica \"no autenticado\": el cliente debe identificarse (credenciales ausentes, inválidas o caducadas). 403 significa que el servidor sabe quién eres pero no tienes permiso. Esa distinción decide qué hace el cliente: ante un 401 se lleva al usuario a iniciar sesión; ante un 403, iniciar sesión otra vez no arregla nada.",
  },
  {
    id: "http-no-cache-no-store",
    kind: "opcion",
    concepts: ["web.http"],
    difficulty: "trampa",
    prompt:
      "Un equipo añade Cache-Control: no-cache a su HTML esperando que ningún navegador lo guarde jamás. ¿Qué hace realmente esa directiva?",
    options: opts(
      "La respuesta puede guardarse, pero no se puede reutilizar sin revalidarla antes con el servidor",
      "Impide guardar la respuesta en cualquier caché",
      "Permite reutilizarla hasta que caduque su max-age, pero no antes",
      "Solo afecta a las cachés compartidas (CDN, proxys), no a la del navegador",
    ),
    correct: "a",
    explanation:
      "no-cache no prohíbe guardar: prohíbe reutilizar sin revalidar (normalmente con If-None-Match y un 304 si no cambió). Lo que impide guardar la respuesta es no-store. Por eso no-cache es el valor habitual para el HTML: se guarda, pero se pregunta al servidor en cada uso y, si no ha cambiado, el 304 evita volver a descargarlo.",
  },
  {
    id: "http-estrategia-deploy",
    kind: "opcion",
    concepts: ["web.http", "web.navegador"],
    difficulty: "trampa",
    prompt:
      "Tu build genera index.html y bundles con el hash del contenido en el nombre (app.3f9a1c.js). Quieres que tras cada deploy los usuarios vean la versión nueva sin volver a descargar lo que no ha cambiado. ¿Qué política de caché encaja?",
    options: opts(
      "index.html con no-cache; app.3f9a1c.js con public, max-age=31536000, immutable",
      "index.html con max-age=31536000, immutable; app.3f9a1c.js con no-store",
      "Los dos con no-store",
      "index.html con max-age=31536000; app.3f9a1c.js con no-cache",
    ),
    correct: "a",
    explanation:
      "El HTML es el punto de entrada y su URL no cambia, así que debe revalidarse siempre (no-cache): es lo que permite descubrir el bundle nuevo. El bundle lleva el hash en el nombre, de modo que su contenido nunca cambia bajo esa URL y puede cachearse un año como inmutable; cuando cambia el código, cambia el nombre y se descarga el nuevo. Es la política que describe MDN y la que Next.js aplica a sus recursos con hash.",
  },
  {
    id: "http-script-bloqueante",
    kind: "opcion",
    concepts: ["web.navegador"],
    difficulty: "base",
    prompt:
      "Un <script src=\"app.js\"></script> clásico, sin async ni defer, está en el <head> antes del resto del HTML. ¿Qué ocurre mientras el navegador procesa la página?",
    options: opts(
      "El análisis del HTML se detiene hasta que el script se descarga y se ejecuta",
      "Se descarga en paralelo y se ejecuta cuando termina el análisis, justo antes de DOMContentLoaded",
      "Se descarga en paralelo y se ejecuta en cuanto llega, sin orden garantizado respecto a otros scripts",
      "Solo bloquea la descarga de imágenes; el HTML sigue analizándose",
    ),
    correct: "a",
    explanation:
      "Un script clásico sin atributos se descarga y ejecuta de inmediato, antes de que el navegador siga analizando la página. La opción B describe defer y la C describe async. Por eso los scripts se cargan con defer (o como módulos, que se difieren por defecto) y no a ciegas en el head.",
  },
  {
    id: "http-orden-recorrido",
    kind: "opcion",
    concepts: ["web.navegador", "web.http"],
    difficulty: "base",
    prompt:
      "Escribes https://example.com en la barra de direcciones y se hace una primera visita completa por HTTPS clásico (HTTP/1.1 o HTTP/2 sobre TCP). ¿Cuál es el orden correcto desde que pulsas Enter hasta que ves los primeros píxeles?",
    options: opts(
      "Resolver el dominio (DNS), abrir la conexión TCP, negociar TLS, enviar la petición, analizar el HTML en un DOM, calcular el layout y pintar",
      "Negociar TLS, resolver el dominio (DNS), abrir la conexión TCP, enviar la petición, calcular el layout, analizar el HTML y pintar",
      "Resolver el dominio (DNS), enviar la petición, abrir la conexión TCP, negociar TLS, analizar el HTML, calcular el layout y pintar",
      "Resolver el dominio (DNS), abrir la conexión TCP, negociar TLS, enviar la petición, analizar el HTML, pintar y calcular el layout",
    ),
    correct: "a",
    explanation:
      "Primero hay que saber a qué IP hablar (DNS), luego conectar (TCP), cifrar el canal (TLS) y solo entonces se envía la petición HTTP. Con la respuesta, el navegador analiza el HTML para construir el DOM (y el CSS para el CSSOM), calcula el tamaño y posición de cada caja (layout) y por último las convierte en píxeles (paint). HTTP/3 sustituye TCP por QUIC, pero el orden lógico es el mismo.",
  },
  {
    id: "http-cookie-httponly",
    kind: "opcion",
    concepts: ["web.http"],
    difficulty: "trampa",
    prompt:
      "El servidor responde con Set-Cookie: sesion=abc123; HttpOnly; Secure; SameSite=Lax; Path=/. ¿Qué afirmación es correcta?",
    options: opts(
      "Un script de la página no puede leerla con document.cookie, pero el navegador sigue enviándola con las peticiones que correspondan, también las iniciadas por JavaScript",
      "Un script puede leerla, pero el navegador no la enviará en peticiones iniciadas por JavaScript",
      "Secure hace que el navegador no la envíe nunca en conexiones https",
      "HttpOnly cifra el valor de la cookie para que nadie pueda leerlo",
    ),
    correct: "a",
    explanation:
      "HttpOnly prohíbe a JavaScript acceder a la cookie (por ejemplo vía document.cookie), pero no impide que el navegador la envíe, ni siquiera en peticiones lanzadas desde JavaScript. Secure significa lo contrario de la opción C: solo se envía con https. Y nada de esto cifra el valor: la cookie viaja en claro dentro del canal TLS.",
  },
];
