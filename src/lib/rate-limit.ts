/**
 * Limitador de ritmo en memoria (ventana fija). Es por instancia del servidor: en producción con
 * varias instancias (Vercel) cada una cuenta aparte y se reinicia en cada arranque en frío, así que
 * solo frena abusos simples. Para un límite real hace falta uno compartido (Upstash Redis o Vercel
 * WAF). Ver docs/seguridad.md.
 */
export type RateLimiter = {
  /** true si la petición cabe en la ventana actual; false si hay que rechazarla. */
  hit(key: string, now?: number): boolean;
  /** Número de claves vigentes (para tests y diagnóstico). */
  size(): number;
};

type Options = { limit: number; windowMs: number; maxKeys?: number };

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: Options): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();

  function prune(now: number) {
    for (const [key, w] of windows) if (now - w.start >= windowMs) windows.delete(key);
  }

  return {
    hit(key, now = Date.now()) {
      const w = windows.get(key);
      if (!w || now - w.start >= windowMs) {
        // Acota la memoria: si hay demasiadas claves, descarta las ventanas caducadas.
        if (windows.size >= maxKeys) prune(now);
        windows.set(key, { start: now, count: 1 });
        return true;
      }
      w.count += 1;
      return w.count <= limit;
    },
    size: () => windows.size,
  };
}
