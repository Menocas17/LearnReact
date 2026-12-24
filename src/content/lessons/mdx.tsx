import type { ReactNode } from "react";
import TiposYCoercion from "./js-fundamentos/tipos-y-coercion/leccion.mdx";
import CortocircuitoYControl from "./js-fundamentos/cortocircuito-y-control/leccion.mdx";
import VariablesYFunciones from "./js-fundamentos/variables-y-funciones/leccion.mdx";
import StringsNumerosFechas from "./js-fundamentos/strings-numeros-fechas/leccion.mdx";
import ObjetosArraysJson from "./js-fundamentos/objetos-arrays-json/leccion.mdx";
import MetodosDeArray from "./js-fundamentos/metodos-de-array/leccion.mdx";
import DestructuringYSpread from "./js-fundamentos/destructuring-y-spread/leccion.mdx";
import Closures from "./js-profundo/closures/leccion.mdx";
import EventLoop from "./asincronia/event-loop/leccion.mdx";
import Promesas from "./asincronia/promesas/leccion.mdx";
import AsyncAwait from "./asincronia/async-await/leccion.mdx";
import FetchYCancelacion from "./asincronia/fetch-y-cancelacion/leccion.mdx";
import RaceConditionsYDebounce from "./asincronia/race-conditions-y-debounce/leccion.mdx";
import ScopeYHoisting from "./js-profundo/scope-y-hoisting/leccion.mdx";
import ValoresYReferencias from "./js-profundo/valores-y-referencias/leccion.mdx";
import This from "./js-profundo/this/leccion.mdx";
import PrototiposYClases from "./js-profundo/prototipos-y-clases/leccion.mdx";
import ObjetosYColecciones from "./js-profundo/objetos-y-colecciones/leccion.mdx";
import ModulosYErrores from "./js-profundo/modulos-y-errores/leccion.mdx";
import ElDom from "./dom-y-eventos/el-dom/leccion.mdx";
import EventosYPropagacion from "./dom-y-eventos/eventos-y-propagacion/leccion.mdx";
import Observers from "./dom-y-eventos/observers/leccion.mdx";
import FormulariosYAlmacenamiento from "./dom-y-eventos/formularios-y-almacenamiento/leccion.mdx";
import DelegacionDeEventos from "./dom-y-eventos/delegacion-de-eventos/leccion.mdx";
import UiDesdeElEstado from "./dom-y-eventos/ui-desde-el-estado/leccion.mdx";
import FuncionesPurasYOrdenSuperior from "./funcional-y-patrones/funciones-puras-y-orden-superior/leccion.mdx";
import ComposicionYCurrying from "./funcional-y-patrones/composicion-y-currying/leccion.mdx";
import MemoizacionYComplejidad from "./funcional-y-patrones/memoizacion-y-complejidad/leccion.mdx";
import ObserverYFactory from "./funcional-y-patrones/observer-y-factory/leccion.mdx";
import QueEsTsYTiposBasicos from "./typescript-fundamentos/que-es-ts-y-tipos-basicos/leccion.mdx";
import InferenciaYFunciones from "./typescript-fundamentos/inferencia-y-funciones/leccion.mdx";
import ObjetosEInterfaces from "./typescript-fundamentos/objetos-e-interfaces/leccion.mdx";
import UnionesYNarrowing from "./typescript-fundamentos/uniones-y-narrowing/leccion.mdx";
import AsConstSatisfiesYEnums from "./typescript-fundamentos/as-const-satisfies-y-enums/leccion.mdx";
import TsconfigYStrict from "./typescript-fundamentos/tsconfig-y-strict/leccion.mdx";
import GenericosYUtilityTypes from "./typescript-avanzado/genericos-y-utility-types/leccion.mdx";
import KeyofTypeofYMappedTypes from "./typescript-avanzado/keyof-typeof-y-mapped-types/leccion.mdx";
import CondicionalesYTemplateLiteralTypes from "./typescript-avanzado/condicionales-y-template-literal-types/leccion.mdx";
import UnionesDiscriminadasYTypeGuards from "./typescript-avanzado/uniones-discriminadas-y-type-guards/leccion.mdx";
import ZodYDatosExternos from "./typescript-avanzado/zod-y-datos-externos/leccion.mdx";
import ArchivosDeDeclaracion from "./typescript-avanzado/archivos-de-declaracion/leccion.mdx";
import ViteEslintYPrettier from "./tooling-profesional/vite-eslint-y-prettier/leccion.mdx";
import VitestYDepuracion from "./tooling-profesional/vitest-y-depuracion/leccion.mdx";
import DependenciasYVariablesDeEntorno from "./tooling-profesional/dependencias-y-variables-de-entorno/leccion.mdx";
import CiConGithubActions from "./tooling-profesional/ci-con-github-actions/leccion.mdx";
import HttpYElNavegador from "./web-y-herramientas/http-y-el-navegador/leccion.mdx";
import DevtoolsYTerminal from "./web-y-herramientas/devtools-y-terminal/leccion.mdx";
import GitYGithub from "./web-y-herramientas/git-y-github/leccion.mdx";
import NodeYNpm from "./web-y-herramientas/node-y-npm/leccion.mdx";
import HtmlSemantico from "./html-css-accesibilidad/html-semantico/leccion.mdx";
import FormulariosYAccesibilidad from "./html-css-accesibilidad/formularios-y-accesibilidad/leccion.mdx";
import CascadaYBoxModel from "./html-css-accesibilidad/cascada-y-box-model/leccion.mdx";
import FlexboxYGrid from "./html-css-accesibilidad/flexbox-y-grid/leccion.mdx";
import ResponsiveYVariables from "./html-css-accesibilidad/responsive-y-variables/leccion.mdx";

/**
 * Contenido MDX de cada lección, por id. Los imports son estáticos a propósito:
 * así Next conoce en el build todos los Client Components que usa cada lección.
 * El validador comprueba que cada lección del registro tenga su entrada aquí.
 */
export const lessonContent: Readonly<Record<string, () => ReactNode>> = {
  "js-fundamentos/tipos-y-coercion": () => <TiposYCoercion />,
  "js-fundamentos/cortocircuito-y-control": () => <CortocircuitoYControl />,
  "js-fundamentos/variables-y-funciones": () => <VariablesYFunciones />,
  "js-fundamentos/strings-numeros-fechas": () => <StringsNumerosFechas />,
  "js-fundamentos/objetos-arrays-json": () => <ObjetosArraysJson />,
  "js-fundamentos/metodos-de-array": () => <MetodosDeArray />,
  "js-fundamentos/destructuring-y-spread": () => <DestructuringYSpread />,
  "js-profundo/closures": () => <Closures />,
  "js-profundo/scope-y-hoisting": () => <ScopeYHoisting />,
  "js-profundo/valores-y-referencias": () => <ValoresYReferencias />,
  "js-profundo/this": () => <This />,
  "js-profundo/prototipos-y-clases": () => <PrototiposYClases />,
  "js-profundo/objetos-y-colecciones": () => <ObjetosYColecciones />,
  "js-profundo/modulos-y-errores": () => <ModulosYErrores />,
  "dom-y-eventos/el-dom": () => <ElDom />,
  "dom-y-eventos/eventos-y-propagacion": () => <EventosYPropagacion />,
  "dom-y-eventos/observers": () => <Observers />,
  "dom-y-eventos/formularios-y-almacenamiento": () => <FormulariosYAlmacenamiento />,
  "dom-y-eventos/delegacion-de-eventos": () => <DelegacionDeEventos />,
  "dom-y-eventos/ui-desde-el-estado": () => <UiDesdeElEstado />,
  "funcional-y-patrones/funciones-puras-y-orden-superior": () => <FuncionesPurasYOrdenSuperior />,
  "funcional-y-patrones/composicion-y-currying": () => <ComposicionYCurrying />,
  "funcional-y-patrones/memoizacion-y-complejidad": () => <MemoizacionYComplejidad />,
  "funcional-y-patrones/observer-y-factory": () => <ObserverYFactory />,
  "typescript-fundamentos/que-es-ts-y-tipos-basicos": () => <QueEsTsYTiposBasicos />,
  "typescript-fundamentos/inferencia-y-funciones": () => <InferenciaYFunciones />,
  "typescript-fundamentos/objetos-e-interfaces": () => <ObjetosEInterfaces />,
  "typescript-fundamentos/uniones-y-narrowing": () => <UnionesYNarrowing />,
  "typescript-fundamentos/as-const-satisfies-y-enums": () => <AsConstSatisfiesYEnums />,
  "typescript-fundamentos/tsconfig-y-strict": () => <TsconfigYStrict />,
  "typescript-avanzado/genericos-y-utility-types": () => <GenericosYUtilityTypes />,
  "typescript-avanzado/keyof-typeof-y-mapped-types": () => <KeyofTypeofYMappedTypes />,
  "typescript-avanzado/condicionales-y-template-literal-types": () => <CondicionalesYTemplateLiteralTypes />,
  "typescript-avanzado/uniones-discriminadas-y-type-guards": () => <UnionesDiscriminadasYTypeGuards />,
  "typescript-avanzado/zod-y-datos-externos": () => <ZodYDatosExternos />,
  "typescript-avanzado/archivos-de-declaracion": () => <ArchivosDeDeclaracion />,
  "tooling-profesional/vite-eslint-y-prettier": () => <ViteEslintYPrettier />,
  "tooling-profesional/vitest-y-depuracion": () => <VitestYDepuracion />,
  "tooling-profesional/dependencias-y-variables-de-entorno": () => <DependenciasYVariablesDeEntorno />,
  "tooling-profesional/ci-con-github-actions": () => <CiConGithubActions />,
  "web-y-herramientas/http-y-el-navegador": () => <HttpYElNavegador />,
  "web-y-herramientas/devtools-y-terminal": () => <DevtoolsYTerminal />,
  "web-y-herramientas/git-y-github": () => <GitYGithub />,
  "web-y-herramientas/node-y-npm": () => <NodeYNpm />,
  "html-css-accesibilidad/html-semantico": () => <HtmlSemantico />,
  "html-css-accesibilidad/formularios-y-accesibilidad": () => <FormulariosYAccesibilidad />,
  "html-css-accesibilidad/cascada-y-box-model": () => <CascadaYBoxModel />,
  "html-css-accesibilidad/flexbox-y-grid": () => <FlexboxYGrid />,
  "html-css-accesibilidad/responsive-y-variables": () => <ResponsiveYVariables />,
  "asincronia/event-loop": () => <EventLoop />,
  "asincronia/promesas": () => <Promesas />,
  "asincronia/async-await": () => <AsyncAwait />,
  "asincronia/fetch-y-cancelacion": () => <FetchYCancelacion />,
  "asincronia/race-conditions-y-debounce": () => <RaceConditionsYDebounce />,
};
