/** Fuente de azar reproducible para la IA y las pruebas. */

/**
 * Generador determinista (mulberry32): misma semilla, misma secuencia de
 * números en `[0, 1)`. La IA nunca usa azar global cuando se inyecta esta fuente.
 */
export function azarConSemilla(semilla: number): () => number {
  let estado = semilla >>> 0;
  return (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
