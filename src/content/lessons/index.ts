import type { ExerciseDef, LessonDef, Question } from "../types";
import { tiposYCoercion } from "./js-fundamentos/tipos-y-coercion/leccion";
import { cortocircuitoYControl } from "./js-fundamentos/cortocircuito-y-control/leccion";
import { variablesYFunciones } from "./js-fundamentos/variables-y-funciones/leccion";
import { stringsNumerosFechas } from "./js-fundamentos/strings-numeros-fechas/leccion";
import { objetosArraysJson } from "./js-fundamentos/objetos-arrays-json/leccion";
import { metodosDeArray } from "./js-fundamentos/metodos-de-array/leccion";
import { destructuringYSpread } from "./js-fundamentos/destructuring-y-spread/leccion";
import { closures } from "./js-profundo/closures/leccion";
import { eventLoop } from "./asincronia/event-loop/leccion";
import { promesas } from "./asincronia/promesas/leccion";
import { asyncAwait } from "./asincronia/async-await/leccion";
import { fetchYCancelacion } from "./asincronia/fetch-y-cancelacion/leccion";
import { raceConditionsYDebounce } from "./asincronia/race-conditions-y-debounce/leccion";
import { scopeYHoisting } from "./js-profundo/scope-y-hoisting/leccion";
import { valoresYReferencias } from "./js-profundo/valores-y-referencias/leccion";
import { thisLesson } from "./js-profundo/this/leccion";
import { prototiposYClases } from "./js-profundo/prototipos-y-clases/leccion";
import { objetosYColecciones } from "./js-profundo/objetos-y-colecciones/leccion";
import { modulosYErrores } from "./js-profundo/modulos-y-errores/leccion";
import { elDom } from "./dom-y-eventos/el-dom/leccion";
import { eventosYPropagacion } from "./dom-y-eventos/eventos-y-propagacion/leccion";
import { observers } from "./dom-y-eventos/observers/leccion";
import { formulariosYAlmacenamiento } from "./dom-y-eventos/formularios-y-almacenamiento/leccion";
import { delegacionDeEventos } from "./dom-y-eventos/delegacion-de-eventos/leccion";
import { uiDesdeElEstado } from "./dom-y-eventos/ui-desde-el-estado/leccion";
import { funcionesPurasYOrdenSuperior } from "./funcional-y-patrones/funciones-puras-y-orden-superior/leccion";
import { composicionYCurrying } from "./funcional-y-patrones/composicion-y-currying/leccion";
import { memoizacionYComplejidad } from "./funcional-y-patrones/memoizacion-y-complejidad/leccion";
import { observerYFactory } from "./funcional-y-patrones/observer-y-factory/leccion";
import { httpYElNavegador } from "./web-y-herramientas/http-y-el-navegador/leccion";
import { devtoolsYTerminal } from "./web-y-herramientas/devtools-y-terminal/leccion";
import { gitYGithub } from "./web-y-herramientas/git-y-github/leccion";
import { nodeYNpm } from "./web-y-herramientas/node-y-npm/leccion";
import { htmlSemantico } from "./html-css-accesibilidad/html-semantico/leccion";
import { formulariosYAccesibilidad } from "./html-css-accesibilidad/formularios-y-accesibilidad/leccion";
import { cascadaYBoxModel } from "./html-css-accesibilidad/cascada-y-box-model/leccion";
import { flexboxYGrid } from "./html-css-accesibilidad/flexbox-y-grid/leccion";
import { responsiveYVariables } from "./html-css-accesibilidad/responsive-y-variables/leccion";

/**
 * Registro de lecciones. Cada lección vive en
 * src/content/lessons/<slug-del-módulo>/<slug>/ con leccion.mdx + leccion.ts.
 */import { queEsTsYTiposBasicos } from "./typescript-fundamentos/que-es-ts-y-tipos-basicos/leccion";
import { inferenciaYFunciones } from "./typescript-fundamentos/inferencia-y-funciones/leccion";
import { objetosEInterfaces } from "./typescript-fundamentos/objetos-e-interfaces/leccion";
import { unionesYNarrowing } from "./typescript-fundamentos/uniones-y-narrowing/leccion";
import { asConstSatisfiesYEnums } from "./typescript-fundamentos/as-const-satisfies-y-enums/leccion";
import { tsconfigYStrict } from "./typescript-fundamentos/tsconfig-y-strict/leccion";
import { genericosYUtilityTypes } from "./typescript-avanzado/genericos-y-utility-types/leccion";
import { keyofTypeofYMappedTypes } from "./typescript-avanzado/keyof-typeof-y-mapped-types/leccion";
import { condicionalesYTemplateLiteralTypes } from "./typescript-avanzado/condicionales-y-template-literal-types/leccion";
import { unionesDiscriminadasYTypeGuards } from "./typescript-avanzado/uniones-discriminadas-y-type-guards/leccion";
import { zodYDatosExternos } from "./typescript-avanzado/zod-y-datos-externos/leccion";
import { archivosDeDeclaracion } from "./typescript-avanzado/archivos-de-declaracion/leccion";
import { viteEslintYPrettier } from "./tooling-profesional/vite-eslint-y-prettier/leccion";
import { vitestYDepuracion } from "./tooling-profesional/vitest-y-depuracion/leccion";
import { dependenciasYVariablesDeEntorno } from "./tooling-profesional/dependencias-y-variables-de-entorno/leccion";
import { ciConGithubActions } from "./tooling-profesional/ci-con-github-actions/leccion";
import { modeloMentalYJsx } from "./react-fundamentos/modelo-mental-y-jsx/leccion";
import { componentesYProps } from "./react-fundamentos/componentes-y-props/leccion";
import { renderizadoCondicionalYListas } from "./react-fundamentos/renderizado-condicional-y-listas/leccion";
import { eventosYUsestate } from "./react-fundamentos/eventos-y-usestate/leccion";
import { estadoInmutableYPureza } from "./react-fundamentos/estado-inmutable-y-pureza/leccion";
import { formulariosControlados } from "./react-fundamentos/formularios-controlados/leccion";
import { levantarYEstructurarElEstado } from "./react-fundamentos/levantar-y-estructurar-el-estado/leccion";
import { renderYCommit } from "./react-a-fondo/render-y-commit/leccion";
import { reconciliacionYStrictmode } from "./react-a-fondo/reconciliacion-y-strictmode/leccion";
import { useeffectYClosuresObsoletas } from "./react-a-fondo/useeffect-y-closures-obsoletas/leccion";
import { noNecesitasUnEfectoYFetch } from "./react-a-fondo/no-necesitas-un-efecto-y-fetch/leccion";
import { refsYLayoutEffect } from "./react-a-fondo/refs-y-layout-effect/leccion";
import { reducersYContext } from "./react-a-fondo/reducers-y-context/leccion";
import { customHooksYReglasDeHooks } from "./react-a-fondo/custom-hooks-y-reglas-de-hooks/leccion";
import { errorBoundariesYPortals } from "./react-a-fondo/error-boundaries-y-portals/leccion";
import { storesExternosYMemoizacion } from "./react-a-fondo/stores-externos-y-memoizacion/leccion";
import { suspenseYUse } from "./react-moderno/suspense-y-use/leccion";
import { transicionesYActions } from "./react-moderno/transiciones-y-actions/leccion";
import { useactionstateYUseoptimistic } from "./react-moderno/useactionstate-y-useoptimistic/leccion";
import { reactCompilerYRefComoProp } from "./react-moderno/react-compiler-y-ref-como-prop/leccion";
import { serverComponents } from "./react-moderno/server-components/leccion";
import { tiparPropsYEventos } from "./react-ts-y-patrones/tipar-props-y-eventos/leccion";
import { estadoYReducersTipados } from "./react-ts-y-patrones/estado-y-reducers-tipados/leccion";
import { componentesGenericosYPolimorficos } from "./react-ts-y-patrones/componentes-genericos-y-polimorficos/leccion";
import { propsDiscriminadasYControlado } from "./react-ts-y-patrones/props-discriminadas-y-controlado/leccion";
import { compoundYHeadless } from "./react-ts-y-patrones/compound-y-headless/leccion";
import { renderPropsHocYDesignSystem } from "./react-ts-y-patrones/render-props-hoc-y-design-system/leccion";
import { tailwindYCssModules } from "./estilos-y-ui/tailwind-y-css-modules/leccion";
import { radixShadcnYVariantes } from "./estilos-y-ui/radix-shadcn-y-variantes/leccion";
import { animacionesYDarkMode } from "./estilos-y-ui/animaciones-y-dark-mode/leccion";
import { accesibilidadAvanzada } from "./estilos-y-ui/accesibilidad-avanzada/leccion";
import { routingSpaYReactRouter } from "./routing/routing-spa-y-react-router/leccion";
import { loadersActionsYRutasProtegidas } from "./routing/loaders-actions-y-rutas-protegidas/leccion";
import { searchParamsYTanstackRouter } from "./routing/search-params-y-tanstack-router/leccion";
import { codeSplittingPorRuta } from "./routing/code-splitting-por-ruta/leccion";
import { estadoDelServidorYQueries } from "./estado-del-servidor/estado-del-servidor-y-queries/leccion";
import { cacheYMutaciones } from "./estado-del-servidor/cache-y-mutaciones/leccion";
import { updatesOptimistasYPaginacion } from "./estado-del-servidor/updates-optimistas-y-paginacion/leccion";
import { prefetchSuspenseYSsr } from "./estado-del-servidor/prefetch-suspense-y-ssr/leccion";
import { restGraphqlYTrpc } from "./estado-del-servidor/rest-graphql-y-trpc/leccion";
import { cuandoUsarUnaLibreriaYZustand } from "./estado-del-cliente/cuando-usar-una-libreria-y-zustand/leccion";
import { reduxToolkitYRtkQuery } from "./estado-del-cliente/redux-toolkit-y-rtk-query/leccion";
import { jotaiYEstadoEnLaUrl } from "./estado-del-cliente/jotai-y-estado-en-la-url/leccion";
import { maquinasDeEstado } from "./estado-del-cliente/maquinas-de-estado/leccion";
import { reactHookFormYZod } from "./formularios/react-hook-form-y-zod/leccion";
import { camposDinamicosYTanstackForm } from "./formularios/campos-dinamicos-y-tanstack-form/leccion";
import { formulariosConActionsYUploads } from "./formularios/formularios-con-actions-y-uploads/leccion";
import { uxYAccesibilidadDeFormularios } from "./formularios/ux-y-accesibilidad-de-formularios/leccion";
import { estrategiaYTestsUnitarios } from "./testing/estrategia-y-tests-unitarios/leccion";
import { testingLibraryYTestsAsincronos } from "./testing/testing-library-y-tests-asincronos/leccion";
import { mswYE2eConPlaywright } from "./testing/msw-y-e2e-con-playwright/leccion";
import { testsDeAccesibilidadYTdd } from "./testing/tests-de-accesibilidad-y-tdd/leccion";
import { medirYEvitarRenders } from "./performance/medir-y-evitar-renders/leccion";
import { coreWebVitalsYRecursos } from "./performance/core-web-vitals-y-recursos/leccion";
import { bundleYVirtualizacion } from "./performance/bundle-y-virtualizacion/leccion";
import { tablasComplejasYResponsividad } from "./performance/tablas-complejas-y-responsividad/leccion";
import { appRouterYServerClient } from "./nextjs/app-router-y-server-client/leccion";
import { serializacionYDatosEnElServidor } from "./nextjs/serializacion-y-datos-en-el-servidor/leccion";
import { streamingYServerActions } from "./nextjs/streaming-y-server-actions/leccion";
import { cacheYPrerender } from "./nextjs/cache-y-prerender/leccion";
import { routeHandlersYProxy } from "./nextjs/route-handlers-y-proxy/leccion";
import { metadataSeoYOptimizaciones } from "./nextjs/metadata-seo-y-optimizaciones/leccion";
import { erroresYDeploy } from "./nextjs/errores-y-deploy/leccion";
import { apisYBasesDeDatosRelacionales } from "./backend-esencial/apis-y-bases-de-datos-relacionales/leccion";
import { ormsYAutenticacion } from "./backend-esencial/orms-y-autenticacion/leccion";
import { autorizacionYSeguridadWeb } from "./backend-esencial/autorizacion-y-seguridad-web/leccion";
import { baasYServidoresLigerosConHono } from "./backend-esencial/baas-y-servidores-ligeros-con-hono/leccion";
import { reactRouterFrameworkYTanstackStart } from "./otros-frameworks/react-router-framework-y-tanstack-start/leccion";
import { spaConViteYElegirFramework } from "./otros-frameworks/spa-con-vite-y-elegir-framework/leccion";
import { reactNativeConExpo } from "./otros-frameworks/react-native-con-expo/leccion";
import { arquitecturaYMonorepos } from "./ingenieria-profesional/arquitectura-y-monorepos/leccion";
import { cicdYObservabilidad } from "./ingenieria-profesional/cicd-y-observabilidad/leccion";
import { i18nYFeatureFlags } from "./ingenieria-profesional/i18n-y-feature-flags/leccion";
import { codeReviewYEntrevistasTecnicas } from "./ingenieria-profesional/code-review-y-entrevistas-tecnicas/leccion";
import { llmsYLlamarlosDesdeElServidor } from "./ia-y-agentes/llms-y-llamarlos-desde-el-servidor/leccion";
import { streamingEnLaUiYStructuredOutputs } from "./ia-y-agentes/streaming-en-la-ui-y-structured-outputs/leccion";
import { toolUseYGenerativeUi } from "./ia-y-agentes/tool-use-y-generative-ui/leccion";
import { agentesYAprobacionesHumanas } from "./ia-y-agentes/agentes-y-aprobaciones-humanas/leccion";
import { ragYMcp } from "./ia-y-agentes/rag-y-mcp/leccion";
import { seguridadConLlmsYEvals } from "./ia-y-agentes/seguridad-con-llms-y-evals/leccion";
import { claudeAgentSdkYProgramarConAgentes } from "./ia-y-agentes/claude-agent-sdk-y-programar-con-agentes/leccion";
import { productoProduccionYDefensa } from "./capstone/producto-produccion-y-defensa/leccion";

export const lessons: readonly LessonDef[] = [
  tiposYCoercion,
  cortocircuitoYControl,
  variablesYFunciones,
  stringsNumerosFechas,
  objetosArraysJson,
  metodosDeArray,
  destructuringYSpread,
  closures,
  scopeYHoisting,
  valoresYReferencias,
  thisLesson,
  prototiposYClases,
  objetosYColecciones,
  modulosYErrores,
  elDom,
  eventosYPropagacion,
  observers,
  formulariosYAlmacenamiento,
  delegacionDeEventos,
  uiDesdeElEstado,
  funcionesPurasYOrdenSuperior,
  composicionYCurrying,
  memoizacionYComplejidad,
  observerYFactory,
  httpYElNavegador,
  devtoolsYTerminal,
  gitYGithub,
  nodeYNpm,
  htmlSemantico,
  formulariosYAccesibilidad,
  cascadaYBoxModel,
  flexboxYGrid,
  responsiveYVariables,
  eventLoop,
  promesas,
  asyncAwait,
  fetchYCancelacion,
  raceConditionsYDebounce,
  queEsTsYTiposBasicos,
  inferenciaYFunciones,
  objetosEInterfaces,
  unionesYNarrowing,
  asConstSatisfiesYEnums,
  tsconfigYStrict,
  genericosYUtilityTypes,
  keyofTypeofYMappedTypes,
  condicionalesYTemplateLiteralTypes,
  unionesDiscriminadasYTypeGuards,
  zodYDatosExternos,
  archivosDeDeclaracion,
  viteEslintYPrettier,
  vitestYDepuracion,
  dependenciasYVariablesDeEntorno,
  ciConGithubActions,
  modeloMentalYJsx,
  componentesYProps,
  renderizadoCondicionalYListas,
  eventosYUsestate,
  estadoInmutableYPureza,
  formulariosControlados,
  levantarYEstructurarElEstado,
  renderYCommit,
  reconciliacionYStrictmode,
  useeffectYClosuresObsoletas,
  noNecesitasUnEfectoYFetch,
  refsYLayoutEffect,
  reducersYContext,
  customHooksYReglasDeHooks,
  errorBoundariesYPortals,
  storesExternosYMemoizacion,
  suspenseYUse,
  transicionesYActions,
  useactionstateYUseoptimistic,
  reactCompilerYRefComoProp,
  serverComponents,
  tiparPropsYEventos,
  estadoYReducersTipados,
  componentesGenericosYPolimorficos,
  propsDiscriminadasYControlado,
  compoundYHeadless,
  renderPropsHocYDesignSystem,
  tailwindYCssModules,
  radixShadcnYVariantes,
  animacionesYDarkMode,
  accesibilidadAvanzada,
  routingSpaYReactRouter,
  loadersActionsYRutasProtegidas,
  searchParamsYTanstackRouter,
  codeSplittingPorRuta,
  estadoDelServidorYQueries,
  cacheYMutaciones,
  updatesOptimistasYPaginacion,
  prefetchSuspenseYSsr,
  restGraphqlYTrpc,
  cuandoUsarUnaLibreriaYZustand,
  reduxToolkitYRtkQuery,
  jotaiYEstadoEnLaUrl,
  maquinasDeEstado,
  reactHookFormYZod,
  camposDinamicosYTanstackForm,
  formulariosConActionsYUploads,
  uxYAccesibilidadDeFormularios,
  estrategiaYTestsUnitarios,
  testingLibraryYTestsAsincronos,
  mswYE2eConPlaywright,
  testsDeAccesibilidadYTdd,
  medirYEvitarRenders,
  coreWebVitalsYRecursos,
  bundleYVirtualizacion,
  tablasComplejasYResponsividad,
  appRouterYServerClient,
  serializacionYDatosEnElServidor,
  streamingYServerActions,
  cacheYPrerender,
  routeHandlersYProxy,
  metadataSeoYOptimizaciones,
  erroresYDeploy,
  apisYBasesDeDatosRelacionales,
  ormsYAutenticacion,
  autorizacionYSeguridadWeb,
  baasYServidoresLigerosConHono,
  reactRouterFrameworkYTanstackStart,
  spaConViteYElegirFramework,
  reactNativeConExpo,
  arquitecturaYMonorepos,
  cicdYObservabilidad,
  i18nYFeatureFlags,
  codeReviewYEntrevistasTecnicas,
  llmsYLlamarlosDesdeElServidor,
  streamingEnLaUiYStructuredOutputs,
  toolUseYGenerativeUi,
  agentesYAprobacionesHumanas,
  ragYMcp,
  seguridadConLlmsYEvals,
  claudeAgentSdkYProgramarConAgentes,
  productoProduccionYDefensa,
];

/**
 * Módulos publicados: el validador exige que cada concepto de un módulo
 * publicado esté cubierto por al menos una lección, una pregunta y un ejercicio.
 * Se añade un módulo aquí cuando está completo.
 */
export const publishedModules: readonly string[] = ["m00", "m01", "m02", "m03", "m04", "m05", "m06", "m07", "m08", "m09", "m10", "m11", "m12", "m13", "m14", "m15", "m16", "m17", "m18", "m19", "m20", "m21", "m22", "m23", "m24", "m25", "m26"];

export function lessonsForModule(moduleId: string): LessonDef[] {
  return lessons.filter((l) => l.moduleId === moduleId);
}

export function getLesson(moduleId: string, slug: string): LessonDef | undefined {
  return lessons.find((l) => l.moduleId === moduleId && l.slug === slug);
}

const questionIndex = new Map<string, { question: Question; lesson: LessonDef }>();
const exerciseIndex = new Map<string, { exercise: ExerciseDef; lesson: LessonDef }>();
for (const lesson of lessons) {
  for (const question of lesson.questions) questionIndex.set(question.id, { question, lesson });
  for (const exercise of lesson.exercises) exerciseIndex.set(exercise.id, { exercise, lesson });
}

export function findLessonQuestion(id: string) {
  return questionIndex.get(id);
}

export function findLessonExercise(id: string) {
  return exerciseIndex.get(id);
}
