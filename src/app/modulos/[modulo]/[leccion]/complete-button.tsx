"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { completeLesson } from "../../actions";

export function CompleteLessonButton({ lessonId }: { lessonId: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">¿Terminaste la lección, las preguntas y los ejercicios?</p>
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await completeLesson(lessonId);
              setMessage(result.ok ? null : result.message);
            })
          }
        >
          {pending ? "Guardando…" : "Marcar como completada"}
        </Button>
      </div>
      {message && (
        <p role="alert" className="text-sm text-fragil">
          {message}
        </p>
      )}
    </div>
  );
}
