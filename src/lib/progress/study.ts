import type { ConceptStatus, LessonDef, ModuleDef } from "@/content/types";
import { recommendedModule } from "./summary";

export type LessonState = "completada" | "en-curso" | "pendiente";

type Input = {
  modules: readonly ModuleDef[];
  lessonsForModule: (moduleId: string) => readonly LessonDef[];
  statuses: Map<string, ConceptStatus>;
  completed: ReadonlySet<string>;
  started: ReadonlySet<string>;
  bookmarkLessonId?: string;
};

export function lessonState(
  id: string,
  completed: ReadonlySet<string>,
  started: ReadonlySet<string>,
  bookmarkLessonId?: string,
): LessonState {
  if (completed.has(id)) return "completada";
  return started.has(id) || bookmarkLessonId === id ? "en-curso" : "pendiente";
}

/**
 * Lección a la que volver: la del marcador o una empezada sin completar; si no,
 * la primera pendiente del módulo recomendado (o del primero con lecciones).
 */
export function pickNextLesson(input: Input): { lesson: LessonDef; module: ModuleDef; resuming: boolean } | undefined {
  const { modules, lessonsForModule, statuses, completed, started, bookmarkLessonId } = input;
  const all = modules.flatMap((m) => lessonsForModule(m.id).map((lesson) => ({ lesson, module: m })));
  const open = all.filter((x) => !completed.has(x.lesson.id));
  const inProgress =
    open.find((x) => x.lesson.id === bookmarkLessonId) ?? open.find((x) => started.has(x.lesson.id));
  if (inProgress) return { ...inProgress, resuming: true };
  const rec = recommendedModule(modules, statuses);
  const next = open.find((x) => x.module.id === rec?.id) ?? open[0];
  return next && { ...next, resuming: false };
}
