import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { Card } from "@/components/ui/card";
import { DeleteAccountForm } from "./delete-form";

export const metadata = { title: "Mi cuenta · LearnReact" };

export default function CuentaPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mi cuenta</h1>
      <Suspense fallback={<Card>Cargando…</Card>}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const user = await getCurrentUser();
  return (
    <Card className="max-w-2xl space-y-4">
      <p className="text-sm text-muted">
        Sesión iniciada como <strong className="text-foreground">{user.name}</strong>.
      </p>
      <h2 className="font-semibold">Borrar mi cuenta y mis datos</h2>
      <p className="text-sm text-muted">
        Elimina de forma permanente tu usuario, tus sesiones, tu progreso (diagnósticos,
        respuestas, lecciones, ejercicios y marcador). No se puede deshacer. Qué datos guardamos:{" "}
        <Link href="/privacidad" className="underline underline-offset-4">
          política de privacidad
        </Link>
        .
      </p>
      <DeleteAccountForm />
    </Card>
  );
}
