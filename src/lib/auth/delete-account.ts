import { eq } from "drizzle-orm";
import type { Database } from "@/db";
import { user, verification } from "@/db/schema";

/**
 * Borra al usuario y todos sus datos. Sesiones, cuentas vinculadas, diagnósticos, respuestas,
 * conceptos, lecciones, ejercicios y marcador caen en cascada (`onDelete: "cascade"`).
 * Devuelve false si el usuario no existía.
 */
export async function deleteUserData(db: Database, userId: string): Promise<boolean> {
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId));
  if (!row) return false;
  await db.transaction(async (tx) => {
    // Tokens de verificación que Better Auth guarda por identificador (el email).
    await tx.delete(verification).where(eq(verification.identifier, row.email));
    await tx.delete(user).where(eq(user.id, userId));
  });
  return true;
}
