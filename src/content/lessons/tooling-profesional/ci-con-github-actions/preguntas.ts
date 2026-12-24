import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ci-needs-fallo",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "base",
    prompt: "En este workflow, el job `lint` falla. ¿Qué ocurre con los demás jobs?",
    code: code("ts", `
// jobs (en YAML, representados aquí como lista):
// lint:   {}
// test:   {}
// build:  { needs: [lint, test] }
// deploy: { needs: [build] }
`),
    options: opts(
      "Todos se ejecutan igualmente: `needs` solo ordena, no condiciona",
      "`test` se cancela porque falló un job del mismo workflow",
      "`test` se ejecuta (no depende de `lint`); `build` y `deploy` se saltan",
      "`build` se ejecuta porque `test` pasó; solo `deploy` se salta",
    ),
    correct: "c",
    explanation:
      "Los jobs corren en paralelo por defecto, así que `lint` y `test` no se afectan entre sí. La documentación de GitHub Actions dice que, si un job del que depende otro falla o se salta, el dependiente se salta, salvo que tenga una condición que le permita continuar (por ejemplo `always()`), y que ese salto se propaga por toda la cadena: por eso `build` y, después, `deploy` no se ejecutan.",
  },
  {
    id: "ci-fail-fast",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt:
      "Una matriz prueba la librería en Node 20, 22 y 24 sin configurar `fail-fast`. El job de Node 20 falla a los 30 segundos, mientras los otros dos siguen en marcha. ¿Qué pasa con ellos?",
    options: opts(
      "Se cancelan: `fail-fast` vale `true` por defecto y un fallo en la matriz cancela los jobs en curso y en cola",
      "Terminan normalmente: cada combinación es independiente por defecto",
      "Se reinician con la versión de Node que falló",
      "Siguen, pero su resultado se descarta",
    ),
    correct: "a",
    explanation:
      "La documentación de `jobs.<job_id>.strategy.fail-fast` indica que la propiedad vale `true` por defecto y que, mientras esté activada, el fallo de un job de la matriz cancela los que están en curso o en cola. Si quieres ver el resultado de todas las versiones (para saber en cuáles falla), pon `fail-fast: false`.",
  },
  {
    id: "ci-matriz-conteo",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt: "¿Cuántos jobs genera esta matriz?",
    code: code("ts", `
// strategy.matrix:
// os: [ubuntu-latest, windows-latest, macos-latest]
// node: [20, 22]
// exclude:
//   - { os: windows-latest, node: 20 }
// include:
//   - { os: ubuntu-latest, node: 24 }
`),
    options: opts("5", "7", "8", "6"),
    correct: "d",
    explanation:
      "El producto cartesiano da 3 x 2 = 6 combinaciones y `exclude` quita una: quedan 5. Después se procesa `include`: la entrada nombra `node: 24`, un valor que no existe en el eje `node`, así que no se puede añadir a ninguna combinación original sin sobrescribir su valor y GitHub crea una combinación nueva: 6 jobs. Un `include` no es un filtro: añade o amplía. (La documentación aclara además que todos los `include` se procesan después de `exclude`.)",
  },
  {
    id: "ci-secretos-en-forks",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "base",
    prompt:
      "Una persona sin permisos de escritura abre una PR desde su fork. El workflow se dispara con `pull_request` y un paso usa `${{ secrets.NPM_TOKEN }}` y otro intenta comentar en la PR. ¿Qué recibe el workflow?",
    options: opts(
      "Todos los secretos del repositorio, como en cualquier otra PR",
      "Ningún secreto salvo `GITHUB_TOKEN`, y este con permisos de solo lectura: el secreto llega vacío y el comentario falla",
      "Los secretos, pero enmascarados con asteriscos",
      "El workflow ni siquiera se dispara para un fork",
    ),
    correct: "b",
    explanation:
      "La documentación de eventos lo dice así: el `GITHUB_TOKEN` tiene permisos de solo lectura en las PR desde forks y, salvo `GITHUB_TOKEN`, los secretos no se pasan al runner cuando el workflow lo dispara un repositorio bifurcado. Es una protección: quien abre la PR controla el código que se ejecuta. Por eso un CI debe poder ejecutar lint, tipos y tests sin ningún secreto.",
  },
  {
    id: "ci-pull-request-target",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt:
      "Para comentar en PR de forks alguien cambia el trigger a `pull_request_target` y añade `actions/checkout` con `ref: ${{ github.event.pull_request.head.sha }}` seguido de `pnpm install` y `pnpm test`. ¿Cuál es el problema?",
    options: opts(
      "Ejecuta código controlado por el autor del fork (sus scripts y tests) con el contexto del repositorio base, incluido un token con permisos de escritura y secretos al alcance",
      "Ninguno: `pull_request_target` es la versión segura de `pull_request`",
      "Que no funciona: `pull_request_target` no admite pasos de `checkout`",
      "Solo que tarda más porque descarga el repositorio dos veces",
    ),
    correct: "a",
    explanation:
      "`pull_request_target` se ejecuta en el contexto de la rama por defecto del repositorio base, y la documentación avisa de que ejecutar código no confiable con ese trigger puede crear vulnerabilidades y de que se evite cuando necesites compilar o ejecutar código de la PR. Según la referencia de `permissions`, con este evento el `GITHUB_TOKEN` tiene permisos de lectura y escritura aunque la PR venga de un fork público. Hacer `checkout` del código del fork y ejecutarlo (`pnpm install` puede lanzar scripts) entrega esos privilegios a quien escribió el código.",
  },
  {
    id: "ci-accion-sha",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "base",
    prompt:
      "¿Por qué la guía de seguridad de GitHub Actions recomienda `uses: org/accion@<SHA de 40 caracteres>` en lugar de `uses: org/accion@v4`?",
    options: opts(
      "Porque `@v4` no funciona en repositorios privados",
      "Porque el SHA hace que la acción se ejecute más rápido",
      "Porque GitHub desactiva las etiquetas tras un año",
      "Porque una etiqueta se puede mover a otro commit (si alguien compromete el repositorio de la acción, tu CI ejecuta código nuevo), mientras que un SHA identifica un commit concreto",
    ),
    correct: "d",
    explanation:
      "Un tag es un puntero editable; un SHA completo identifica un único commit. La guía de seguridad recomienda fijar las referencias a un SHA de commit, lo que ayuda a mitigar el riesgo de que alguien añada una puerta trasera en el repositorio de la acción, y añade que un tag solo es aceptable si confías en quien lo mantiene. El coste es la legibilidad (por eso se deja el número de versión como comentario) y mantenerlo al día, algo que herramientas como Dependabot pueden hacer.",
  },
  {
    id: "ci-permissions-minimos",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt:
      "Un workflow declara solo `permissions: { contents: read }` a nivel superior. Uno de sus pasos intenta crear un comentario en la PR con el `GITHUB_TOKEN`, algo que requiere permiso sobre `pull-requests`. ¿Qué ocurre?",
    options: opts(
      "Funciona: `contents: read` incluye el resto de permisos de lectura y escritura",
      "Funciona: los permisos no declarados conservan el valor por defecto del repositorio",
      "Falla: al especificar cualquier permiso, todos los demás pasan a `none`, así que hay que añadir `pull-requests: write` (mejor en el job que lo necesita)",
      "Falla solo en forks; en el repositorio original funciona",
    ),
    correct: "c",
    explanation:
      "La documentación de `permissions` es explícita: si especificas el acceso de cualquiera de los permisos, todos los que no especifiques quedan en `none`. Por eso conviene declarar lo mínimo a nivel de workflow (`contents: read`) y subir un permiso concreto solo en el job que lo necesita. Sin `permissions`, el token parte del valor por defecto del repositorio u organización, que puede ser más amplio de lo que el CI necesita.",
  },
  {
    id: "ci-concurrency",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "base",
    prompt:
      "El workflow de CI tiene `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }`. Haces dos pushes seguidos a la rama de tu PR. ¿Qué pasa?",
    options: opts(
      "Se ejecutan las dos ejecuciones a la vez",
      "La ejecución del primer push se cancela y solo continúa la del segundo (el mismo grupo no admite dos ejecuciones a la vez y `cancel-in-progress` cancela la que está en curso)",
      "La segunda ejecución se cancela, porque la primera ya empezó",
      "Se cancelan las dos para evitar conflictos",
    ),
    correct: "b",
    explanation:
      "La documentación de `concurrency` indica que solo una ejecución con el mismo grupo se ejecuta a la vez y que `cancel-in-progress: true` cancela además la que ya está en curso. Como el grupo incluye la referencia de la rama, cada rama tiene el suyo: se ahorra cómputo y se evita ver resultados de un commit obsoleto. Cuidado con aplicarlo a despliegues o a `main`: cancelar a medias puede dejar un estado intermedio.",
  },
  {
    id: "ci-check-saltado-requerido",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt:
      "La rama `main` exige que pase el check `e2e`. El job `e2e` tiene `if: github.event_name == 'push'`, así que en las PR queda saltado. ¿Qué ocurre al intentar fusionar una PR?",
    options: opts(
      "No se puede fusionar: un check saltado cuenta como fallido",
      "No se puede fusionar hasta que alguien lo ejecute a mano",
      "GitHub ejecuta el job igualmente al intentar fusionar",
      "Se puede fusionar: para los checks requeridos basta con el estado correcto, saltado o neutral, así que la PR llega a `main` sin haber pasado e2e",
    ),
    correct: "d",
    explanation:
      "La documentación de ramas protegidas indica que los checks requeridos deben tener estado correcto (`successful`), saltado (`skipped`) o neutral (`neutral`) antes de poder fusionar. Un job saltado por su `if` cumple el requisito sin haberse ejecutado. Si un check debe protegerte, que se ejecute siempre en las PR (o que lo que se salte sea solo un paso dentro del job).",
  },
  {
    id: "ci-continue-on-error-videos",
    kind: "opcion",
    concepts: ["tools.ci"],
    difficulty: "base",
    prompt:
      "El `ci.yml` de este proyecto tiene dos jobs paralelos: `check` y `videos`, este último con `continue-on-error: true` porque depende de YouTube. Si YouTube está caído y `videos` falla, ¿qué ocurre?",
    options: opts(
      "La ejecución del workflow puede terminar correctamente: `continue-on-error` permite que pase aunque ese job falle, y por tanto no bloquea",
      "Se cancela también `check`, porque ambos son del mismo workflow",
      "La PR queda bloqueada hasta que `videos` pase",
      "GitHub reintenta `videos` hasta que YouTube responda",
    ),
    correct: "a",
    explanation:
      "La documentación define `jobs.<job_id>.continue-on-error` como \"permitir que una ejecución del workflow pase cuando este job falla\". `check` y `videos` no dependen uno de otro (no hay `needs`), así que `check` no se ve afectado. Es la herramienta para comprobaciones con dependencias externas, pero no se debe usar para tapar fallos reales de un job que protege el código.",
  },
  {
    id: "ci-inyeccion-run",
    kind: "predecir",
    concepts: ["tools.ci"],
    difficulty: "trampa",
    prompt:
      "Un workflow usa `run: echo \"${{ github.event.pull_request.title }}\"`. Este código modela cómo queda el texto del script cuando el título de la PR es `\"; echo FILTRADO; echo \"`. ¿Qué imprime?",
    code: code("js", `
const titulo = '"; echo FILTRADO; echo "';
const guion = 'echo "' + titulo + '"';
console.log(guion);
`),
    options: opts(
      'echo ""; echo FILTRADO',
      'echo ""; echo FILTRADO; echo ""',
      'echo "\\"; echo FILTRADO; echo \\""',
      'echo "; echo FILTRADO; echo "',
    ),
    correct: "b",
    explanation:
      "El título controla parte del texto del script y cierra la cadena para añadir otro comando: el shell ve tres comandos, el segundo escrito por quien abrió la PR. La guía de seguridad de GitHub lo evita recomendando guardar el valor de la expresión en una variable de entorno intermedia (`env:`) y leerla con `\"$TITULO\"`, de modo que el valor queda en memoria como una variable y no interactúa con la generación del script. Es la misma idea que las consultas SQL parametrizadas.",
  },
];
