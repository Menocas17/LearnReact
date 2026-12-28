import "server-only";
import { headers } from "next/headers";
import { createRateLimiter, type RateLimiter } from "./rate-limit";

/** Peticiones por minuto y usuario para cada tipo de Server Action. */
const LIMITS = {
  answer: 60,
  exercise: 30,
  reveal: 30,
  complete: 20,
  bookmark: 60,
  diagnostic: 60,
  account: 5,
} as const;

export type RateBucket = keyof typeof LIMITS;

/** Tope por IP para todas las acciones juntas (varios usuarios tras una misma IP). */
const IP_LIMIT_PER_MINUTE = 300;

const g = globalThis as unknown as {
  __learnreactLimiters?: Map<RateBucket, RateLimiter>;
  __learnreactIpLimiter?: RateLimiter;
};

function userLimiter(bucket: RateBucket): RateLimiter {
  g.__learnreactLimiters ??= new Map();
  let limiter = g.__learnreactLimiters.get(bucket);
  if (!limiter) {
    limiter = createRateLimiter({ limit: LIMITS[bucket], windowMs: 60_000 });
    g.__learnreactLimiters.set(bucket, limiter);
  }
  return limiter;
}

async function clientIp(): Promise<string | null> {
  const h = await headers();
  // Detrás del proxy de Vercel, x-forwarded-for lo fija la plataforma. Fuera de ella el cliente
  // puede falsearlo, así que la IP es un freno adicional y nunca sustituye al límite por usuario.
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/** Lanza un error si el usuario (o su IP) supera el ritmo permitido para esa acción. */
export async function enforceRateLimit(bucket: RateBucket, userId: string): Promise<void> {
  if (!userLimiter(bucket).hit(userId)) {
    throw new Error("Demasiadas peticiones seguidas. Espera un minuto e inténtalo de nuevo.");
  }
  const ip = await clientIp();
  if (ip) {
    g.__learnreactIpLimiter ??= createRateLimiter({ limit: IP_LIMIT_PER_MINUTE, windowMs: 60_000 });
    if (!g.__learnreactIpLimiter.hit(ip)) {
      throw new Error("Demasiadas peticiones desde tu red. Espera un minuto e inténtalo de nuevo.");
    }
  }
}
