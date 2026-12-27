import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "fw-rn-componentes-core",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "Vas a portar a React Native un componente web que usa `<div>`, `<p>`, `<img>` y `<input type=\"text\">`. ¿Qué correspondencia de componentes principales de React Native recoge la documentación?",
    options: opts(
      "`<div>` → `<View>`, `<p>` → `<View>`, `<img>` → `<Image>`, `<input>` → `<Text>`",
      "`<div>` → `<View>`, `<p>` → `<Text>`, `<img>` → `<Image>`, `<input type=\"text\">` → `<TextInput>`",
      "`<div>` → `<Text>`, `<p>` → `<Text>`, `<img>` → `<View>`, `<input>` → `<TextInput>`",
      "No hay equivalentes: React Native renderiza las mismas etiquetas HTML dentro de una vista web.",
    ),
    correct: "b",
    explanation:
      "La tabla de componentes principales de reactnative.dev pone `<View>` junto a un `<div>` sin desplazamiento, `<Text>` junto a `<p>`, `<Image>` junto a `<img>`, `<ScrollView>` junto a un `<div>` con scroll y `<TextInput>` junto a `<input type=\"text\">`. La columna se llama «análogo web»: es una guía, no una equivalencia exacta. La idea de fondo, según la misma página, es que en tiempo de ejecución React Native crea las vistas de Android y de iOS que corresponden a esos componentes: no hay HTML ni WebView (d es falsa).",
  },
  {
    id: "fw-rn-texto-en-text",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "trampa",
    prompt:
      "Portas esta ficha de producto a React Native casi sin tocarla. ¿Qué ocurre?",
    code: code("tsx", `
<View style={styles.ficha}>
  <Text style={styles.titulo}>{producto.nombre}</Text>
  Precio: {producto.precio} €
</View>
`),
    options: opts(
      "TypeScript lo rechaza: los tipos de `View` no admiten texto como hijo.",
      "Se pinta igual que en la web: el texto suelto aparece a continuación del título.",
      "TypeScript lo acepta (es un `ReactNode` válido), pero en ejecución es un error: la documentación exige que todo texto esté dentro de un `<Text>`.",
      "Compila y se ejecuta, pero el texto suelto queda invisible sin ningún aviso.",
    ),
    correct: "c",
    explanation:
      "Con react-native 0.88.2 y TypeScript 5.9.3 comprobamos que `<View>hola</View>` compila sin errores: los tipos no vigilan esta regla. La documentación de `Text` es explícita: «debes envolver todos los nodos de texto dentro de un componente `<Text>`», y muestra que un texto directamente bajo un `<View>` lanza una excepción. En el código del renderizador de desarrollo que trae 0.88.2 (`ReactFabric-dev.js`) el aviso es `Text strings must be rendered within a <Text> component.` No hemos ejecutado esto en un dispositivo ni en un emulador: lo afirmamos por la documentación y el código fuente, y por eso conviene probar en una pantalla real.",
  },
  {
    id: "fw-rn-aplanar-estilos",
    kind: "predecir",
    concepts: ["fw.react-native"],
    difficulty: "trampa",
    prompt:
      "`style={[base, activo && { color: \"blue\" }, [extra, { margin: 2 }]]}` se aplana con `StyleSheet.flatten`. Esta función es una transcripción (sin tipos) del algoritmo de `flattenStyle` de react-native 0.88.2. ¿Qué imprime?",
    code: code("js", `
function aplanarEn(resultado, estilos) {
  for (const estilo of estilos) {
    if (estilo === null || typeof estilo !== "object") continue;
    if (Array.isArray(estilo)) {
      aplanarEn(resultado, estilo);
      continue;
    }
    for (const clave in estilo) resultado[clave] = estilo[clave];
  }
}
function aplanar(estilo) {
  if (estilo === null || typeof estilo !== "object") return undefined;
  if (!Array.isArray(estilo)) return estilo;
  const resultado = {};
  aplanarEn(resultado, estilo);
  return resultado;
}

const base = { padding: 8, color: "red" };
const extra = { padding: undefined };
const activo = false;
const r = aplanar([base, activo && { color: "blue" }, [extra, { margin: 2 }]]);
console.log(("padding" in r) + "|" + r.padding + "|" + r.color + "|" + r.margin);
`),
    options: opts(
      "true|undefined|red|2",
      "true|8|red|2",
      "false|8|red|2",
      "true|undefined|blue|2",
    ),
    correct: "a",
    explanation:
      "El `false` de `activo && …` se ignora (no es un objeto), el array interior se aplana, y la clave `padding: undefined` del tercer elemento **sí** pisa a `padding: 8`: el algoritmo copia todas las claves, también las que valen `undefined`. Por eso `\"padding\" in r` es `true` y `r.padding` es `undefined`. Es una trampa real al escribir `style={[estilo, { padding: valorOpcional }]}`: un valor `undefined` no significa «no tocar». Ejecutamos además el `flattenStyle` real de react-native 0.88.2 (transformado con Babel) y dio el mismo resultado.",
  },
  {
    id: "fw-rn-flexdirection-defecto",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "En una pantalla de React Native, un `<View style={{ flex: 1 }}>` contiene tres hijos `<View style={{ width: 50, height: 50 }}>` sin más estilos. ¿Cómo se colocan?",
    options: opts(
      "En una fila, de izquierda a derecha, como un `display: flex` en CSS.",
      "Centrados en el contenedor, porque `alignItems` vale `center` por defecto.",
      "Superpuestos en la esquina superior izquierda, porque `position` vale `absolute` por defecto.",
      "Apilados de arriba abajo y pegados al borde izquierdo: `flexDirection` vale `column` por defecto.",
    ),
    correct: "d",
    explanation:
      "La página de flexbox de reactnative.dev avisa de que los valores por defecto cambian respecto a la web: `flexDirection` es `column` (no `row`), `alignItems` es `stretch` y `position` es `relative`. Con anchos fijos, `stretch` no los modifica y los hijos quedan en la izquierda. Con el motor Yoga ejecutado en Node (paquete `yoga-layout` 3.2.1), tres hijos de 50 por 50 quedaron en `y = 0, 50 y 100` y `x = 0`. No lo hemos visto en un dispositivo.",
  },
  {
    id: "fw-rn-flex-reparto",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "Un contenedor de 700 de alto (flexDirection por defecto) tiene tres hijos: uno con `height: 100`, otro con `flex: 1` y otro con `flex: 2`. ¿Cuánto mide cada uno?",
    options: opts(
      "100, 200 y 400",
      "100, 233,3 y 466,7: los `flex` se reparten los 700 enteros",
      "100, 300 y 300: los flexibles se reparten por igual lo que queda",
      "233,3 cada uno: `flex` ignora el `height` fijo",
    ),
    correct: "a",
    explanation:
      "Según la documentación de layout, `flex: <número positivo>` equivale a `flexGrow: <número>, flexShrink: 1, flexBasis: 0`: los hijos flexibles se reparten el espacio que **queda** tras los de tamaño fijo, en proporción a su `flex`. Quedan 600, que se dividen en 1/3 y 2/3: 200 y 400. Lo ejecutamos con Yoga (el motor de layout de React Native, en su paquete de npm 3.2.1) y devolvió `[100, 200, 400]`. Yoga redondea al píxel; aquí los números son exactos.",
  },
  {
    id: "fw-rn-padre-sin-tamano",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "trampa",
    prompt:
      "Una pantalla tiene un contenedor raíz `<View style={{ flex: 1 }}>` con un hijo `<View>` (sin estilos), que a su vez contiene `<View style={{ flex: 1, backgroundColor: \"red\" }} />`. ¿Qué se ve?",
    options: opts(
      "Un rectángulo rojo que ocupa toda la pantalla, porque `flex: 1` significa «llena todo el espacio».",
      "Un rectángulo rojo de un píxel de alto: es el mínimo que dibuja la plataforma.",
      "Nada: el `<View>` intermedio no tiene alto fijo ni `flex`, así que mide 0 y el hijo con `flex: 1` no tiene espacio que ocupar.",
      "Un error de ejecución: `flex` solo puede usarse en el contenedor raíz.",
    ),
    correct: "c",
    explanation:
      "La documentación de «Height and Width» lo dice así: un componente solo puede expandirse para llenar el espacio disponible si su padre tiene dimensiones mayores que 0; si el padre no tiene ni `width` y `height` fijos ni `flex`, tendrá dimensión 0 y los hijos con `flex` no serán visibles. Con Yoga, un nodo sin alto con un hijo `flex: 1` dio un alto de 0 para el hijo. El arreglo es darle `flex: 1` al `<View>` intermedio, para que reciba su parte del espacio del raíz. No lo hemos visto en un dispositivo.",
  },
  {
    id: "fw-rn-stylesheet-create",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "trampa",
    prompt:
      "¿Qué hace en ejecución `StyleSheet.create({ a: { padding: 1 } })` en react-native 0.88.2, y para qué sirve entonces?",
    options: opts(
      "Convierte cada estilo en un número identificador y la parte nativa resuelve ese número: sirve para enviar menos datos al puente.",
      "Devuelve el mismo objeto que recibe (y en desarrollo congela cada estilo): su beneficio documentado es la comprobación estática de tipos de las propiedades nativas.",
      "Valida en ejecución las propiedades y lanza un error si hay alguna que no existe.",
      "Genera una hoja de estilos global parecida a un archivo CSS y asigna clases a los componentes.",
    ),
    correct: "b",
    explanation:
      "La documentación lo describe como «una función identidad» cuyo beneficio práctico es la comprobación estática de tipos. En el código fuente de 0.88.2 (`StyleSheetExports.js`), `create` hace `return obj`, y si `__DEV__` es verdadero aplica `Object.freeze` a cada estilo. No valida propiedades en ejecución (c), no genera CSS (d) y ya no devuelve identificadores numéricos (a). Esa es la diferencia con definir el objeto en línea: ninguna en ejecución, y mucha con TypeScript (ver la pregunta de tipos).",
  },
  {
    id: "fw-rn-tipos-estilos",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "Con los tipos de react-native 0.88.2 y TypeScript 5.9.3 en modo `strict`, ¿cuál de estas líneas compila sin errores?",
    code: code("tsx", `
// (1) StyleSheet.create({ a: { flexDirection: "columns" } });
// (2) StyleSheet.create({ a: { fontSize: "16px" } });
// (3) <Text style={{ display: "grid" }}>hola</Text>
// (4) StyleSheet.create({ a: { flexDirection: "row", padding: 8 } });
`),
    options: opts("La (1)", "La (2)", "La (3)", "La (4)"),
    correct: "d",
    explanation:
      "Comprobado con el compilador: la (1) da TS2820 (`\"columns\"` no es asignable; sugiere `\"column\"`), la (2) da TS2322 (`string` no se asigna a `number`), la (3) da un error porque `display` en un estilo de texto solo admite `\"flex\"`, `\"none\"` y `\"contents\"`, y la (4) compila. Esta es la parte de los estilos donde TypeScript sí ayuda: nombres de propiedades, valores permitidos y tipos. Lo que no vigila es la semántica (que un `View` sin tamaño no muestre nada, o el texto suelto bajo un `View`).",
  },
  {
    id: "fw-rn-pressable-orden",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "Un `<Pressable onPressIn={a} onPressOut={b} onPress={c}>` recibe un toque normal: el dedo baja, se queda un instante y se levanta sobre el mismo componente. ¿En qué orden se llaman los manejadores?",
    options: opts(
      "`c`, `a`, `b`",
      "`a`, `c`, `b`",
      "`a`, `b`, `c`",
      "Solo `c`: `a` y `b` son para gestos largos.",
    ),
    correct: "c",
    explanation:
      "La documentación de `Pressable` dice que `onPressIn` se llama cuando se activa la pulsación, `onPressOut` cuando se desactiva el gesto, y `onPress` «se llama después de `onPressOut`»: cuando la persona levanta el dedo, se dispara `onPressOut` y luego `onPress`. Además, si el dedo se mantiene más de 500 ms, se dispara `onLongPress`. Es una diferencia con `onClick` de la web, que es un solo evento. No lo hemos ejecutado en un dispositivo.",
  },
  {
    id: "fw-rn-flatlist-estado",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "trampa",
    prompt:
      "Cada fila de una `FlatList` con 500 elementos tiene su propio `useState` (`expandida`). El usuario expande la fila 3, baja hasta la 400 y vuelve a subir. ¿Qué dice la documentación de `FlatList` sobre la fila 3?",
    options: opts(
      "Su estado interno puede haberse perdido: no se conserva cuando el contenido sale de la ventana de render, así que ese dato debe vivir en los datos o en un almacén externo.",
      "Sigue expandida siempre, porque React mantiene montadas todas las filas de una lista.",
      "Sigue expandida porque `keyExtractor` garantiza que React conserva el estado de cada fila.",
      "Se pierde siempre, y por eso `FlatList` no admite componentes con estado.",
    ),
    correct: "a",
    explanation:
      "`FlatList` envuelve `VirtualizedList`, y su documentación advierte: «el estado interno no se conserva cuando el contenido sale de la ventana de renderizado; asegúrate de que todos tus datos estén en los datos del elemento o en almacenes externos». Por eso la lista solo monta lo cercano a la pantalla (y por eso se puede scrollear más rápido de lo que se rellena y ver un instante contenido en blanco, según la misma página). El `keyExtractor` sirve para el seguimiento de la reordenación, no para conservar estado fuera de la ventana. Por defecto usa `item.key`, luego `item.id` y, si no hay ninguno, el índice.",
  },
  {
    id: "fw-rn-expo-go-dev-build",
    kind: "opcion",
    concepts: ["fw.react-native"],
    difficulty: "base",
    prompt:
      "Tu app Expo necesita una librería con código nativo propio que no viene incluida en Expo Go. ¿Qué te dice la documentación de Expo que uses?",
    options: opts(
      "Seguir con Expo Go: contiene todas las librerías nativas posibles.",
      "Un development build (tu propia app compilada con las herramientas de desarrollo de Expo), porque Expo Go es un sandbox de aprendizaje y los development builds admiten módulos nativos propios.",
      "Nada especial: `npx expo start` hace que Metro compile el código nativo al vuelo.",
      "Una versión web con `npm run web`, que es equivalente.",
    ),
    correct: "b",
    explanation:
      "La documentación de «Set up your environment» presenta Expo Go como una herramienta «para estudiantes y personas que aprenden» a probar Expo rápido, y el development build como la opción pensada para proyectos de producción, que sí admite módulos nativos propios. El glosario de Expo define el development build como una compilación de depuración de tu app que incluye el paquete `expo-dev-client`. Metro es el bundler de JavaScript y de recursos (c es falsa) y la web no es un sustituto de una app nativa (d).",
  },
];
