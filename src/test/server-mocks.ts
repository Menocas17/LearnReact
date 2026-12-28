import type { Database } from "@/db";

/** Estado que los tests de Server Actions controlan: usuario de sesión y base de datos. */
export const ctx: { userId: string; db: Database } = {
  userId: "",
  db: undefined as unknown as Database,
};
