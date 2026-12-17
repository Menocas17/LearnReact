"use client";

import Link from "next/link";
import { Button, buttonClasses } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-12 text-center">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="text-muted">Tu progreso guardado no se ha perdido. Inténtalo de nuevo o vuelve al inicio.</p>
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        <Button onClick={reset}>Reintentar</Button>
        <Link href="/" className={buttonClasses("secondary")}>
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
