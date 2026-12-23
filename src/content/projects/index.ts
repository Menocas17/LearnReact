import type { ProjectGuide } from "../types";
import { guidesM02 } from "./m02";
import { guidesM03 } from "./m03";
import { guidesM04 } from "./m04";
import { guidesM05 } from "./m05";

/** Guías de proyecto con su rúbrica. El protocolo de evaluación está en docs/proyectos.md. */
export const projectGuides: readonly ProjectGuide[] = [...guidesM02, ...guidesM03, ...guidesM04, ...guidesM05];

export function getProjectGuide(projectId: string): ProjectGuide | undefined {
  return projectGuides.find((g) => g.projectId === projectId);
}
