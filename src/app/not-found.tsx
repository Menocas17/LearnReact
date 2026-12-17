import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata = { title: "No encontrado · LearnReact" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-12 text-center">
      <p className="font-mono text-4xl text-muted">404</p>
      <h1 className="text-2xl font-semibold">No encontramos esa página</h1>
      <p className="text-muted">Puede que la lección todavía no exista o que el enlace esté mal escrito.</p>
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        <Link href="/" className={buttonClasses("primary")}>
          Ir al inicio
        </Link>
        <Link href="/mapa" className={buttonClasses("secondary")}>
          Ver el mapa
        </Link>
      </div>
    </div>
  );
}
