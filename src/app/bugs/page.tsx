import { Suspense } from "react";
import { bugs, levelLabel } from "@/content/bugs";
import { getModuleById } from "@/content/curriculum";
import { lessons } from "@/content/lessons";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getPassedExercises } from "@/lib/data/progress";
import type { BugLevel } from "@/content/types";
import { BugList } from "./bug-list";

export const metadata = { title: "Bugs · LearnReact" };

const moduleIds = [...new Set(bugs.map((b) => b.moduleId))];

export default function BugsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Bugs</h1>
        <p className="max-w-2xl text-muted">
          Tickets reales, de principiante a avanzado. Lees el ticket, arreglas el código y los tests te dicen si
          quedó resuelto. Si te atascas, cada bug enlaza a la lección que explica la causa.
        </p>
      </header>
      <Suspense fallback={<div className="min-h-96 animate-pulse rounded-lg bg-subtle" aria-busy />}>
      <BugList
        levels={(Object.keys(levelLabel) as BugLevel[]).map((id) => ({ id, label: levelLabel[id] }))}
        modules={moduleIds.map((id) => {
          const m = getModuleById(id);
          return {
            id,
            label: `Módulo ${m?.number} · ${m?.title}`,
            short: `M${m?.number} · ${m?.title.replace("JavaScript", "JS")}`,
          };
        })}
        rows={bugs.map((bug) => ({
          id: bug.id,
          title: bug.title,
          level: bug.level,
          levelLabel: levelLabel[bug.level],
          moduleId: bug.moduleId,
          lessonTitle: lessons.find((l) => l.id === bug.lessonId)?.title,
          solved: (
            <Suspense fallback={null}>
              <Solved id={bug.id} />
            </Suspense>
          ),
        }))}
      />
      </Suspense>
    </div>
  );
}

async function Solved({ id }: { id: string }) {
  const user = await getCurrentUser();
  const passed = await getPassedExercises(user.id);
  return passed.has(id) ? <span className="shrink-0 rounded-full bg-dominado/10 px-2.5 py-0.5 text-sm font-medium text-dominado">✓ resuelto</span> : null;
}
