"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { getAuthMode } from "@/lib/auth/mode";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getAuth } from "@/lib/auth/server";
import { deleteUserData } from "@/lib/auth/delete-account";
import { enforceRateLimit } from "@/lib/rate-limit-server";

/** Texto que hay que escribir para confirmar el borrado. */
const DELETE_CONFIRMATION = "BORRAR";

const input = z.object({ confirmation: z.string().max(50) });

export type DeleteAccountResult = { ok: false; message: string };

/**
 * Derecho de borrado: elimina al usuario de la sesión y todos sus datos (progreso, respuestas,
 * marcador, sesiones y cuentas vinculadas). Es irreversible. Nunca recibe un id del cliente.
 */
export async function deleteAccount(raw: z.input<typeof input>): Promise<DeleteAccountResult> {
  const data = input.parse(raw);
  const user = await getCurrentUser();
  await enforceRateLimit("account", user.id);
  if (data.confirmation.trim() !== DELETE_CONFIRMATION) {
    return { ok: false, message: `Escribe ${DELETE_CONFIRMATION} para confirmar.` };
  }
  if (getAuthMode() === "github") {
    // Cierra la sesión (borra la cookie) antes de eliminar las filas.
    try {
      await getAuth().api.signOut({ headers: await headers() });
    } catch {
      // Si falla, la sesión desaparece igualmente con el borrado en cascada.
    }
  }
  await deleteUserData(await getDb(), user.id);
  redirect("/login");
}
