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
  "asincronia/event-loop": () => <EventLoop />,
  "asincronia/promesas": () => <Promesas />,
  "asincronia/async-await": () => <AsyncAwait />,
  "asincronia/fetch-y-cancelacion": () => <FetchYCancelacion />,
  "asincronia/race-conditions-y-debounce": () => <RaceConditionsYDebounce />,
};
