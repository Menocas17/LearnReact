export type AuthMode = "local" | "github";

/**
 * "local" permite usar la app sin login (un único usuario) en tu máquina.
 * - En desarrollo es el modo por defecto.
 * - En producción solo se acepta si lo pides con AUTH_MODE=local y no hay
 *   DATABASE_URL (es decir, con PGlite en tu disco). Un despliegue real
 *   necesita DATABASE_URL, así que siempre exige GitHub.
 * - En Vercel (VERCEL definido) siempre es "github".
 */
export function getAuthMode(): AuthMode {
  // En Vercel el sistema de archivos es efímero: nunca se sirve en modo local.
  if (process.env.VERCEL) return "github";
  const requested = process.env.AUTH_MODE;
  if (process.env.NODE_ENV === "production") {
    return requested === "local" && !process.env.DATABASE_URL ? "local" : "github";
  }
  return requested === "github" ? "github" : "local";
}

function emailList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function allowedEmails(): string[] {
  return emailList(process.env.ALLOWED_EMAILS);
}

/** Dueños de la plataforma: acceso siempre y funciones reservadas (informe de progreso). */
export function ownerEmails(): string[] {
  return emailList(process.env.OWNER_EMAILS);
}

/**
 * Registro abierto: con PUBLIC_SIGNUP=true entra cualquier cuenta de GitHub con email verificado.
 * Por defecto está desactivado. Antes de activarlo revisa "Antes de abrir el registro" en
 * docs/seguridad.md.
 */
export function isPublicSignup(): boolean {
  return process.env.PUBLIC_SIGNUP === "true";
}

export function isOwnerEmail(email: string): boolean {
  return ownerEmails().includes(email.toLowerCase());
}

export function isEmailAllowed(email: string): boolean {
  const e = email.toLowerCase();
  return isPublicSignup() || isOwnerEmail(e) || allowedEmails().includes(e);
}
