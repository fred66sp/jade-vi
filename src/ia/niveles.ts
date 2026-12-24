/**
 * Niveles de dificultad de la IA rival (docs/ia.md). Cada nivel se diferencia
 * por comportamiento observable: profundidad máxima, presupuesto de nodos y
 * tiempo, y probabilidad de error deliberado con azar inyectable.
 */

export const NIVELES_IA = ["principiante", "facil", "normal", "dificil", "experto"] as const;

export type NivelIa = (typeof NIVELES_IA)[number];

export interface PerfilNivel {
  readonly nivel: NivelIa;
  /** Profundidad máxima de búsqueda en jugadas. */
  readonly profundidad: number;
  /** Presupuesto máximo de nodos visitados. */
  readonly presupuestoNodos: number;
  /** Presupuesto máximo de tiempo de búsqueda en milisegundos. */
  readonly presupuestoMs: number;
  /** Probabilidad (0..1) de jugar una jugada legal al azar. */
  readonly azar: number;
  /** Probabilidad (0..1) de dejar pasar un jaque mate inmediato. */
  readonly omiteVictoria: number;
}

/**
 * Parámetros de jv-7, medidos con docs/evidence/ai-benchmark-6x6.mjs y
 * docs/evidence/ai-pilot-6x6.mjs. Los presupuestos se fijaron con el rendimiento
 * del motor 6×6 (~5 µs por enumeración legal y aplicación de jugada; ~40-65 mil
 * nodos/s). Todos los niveles usan profundización iterativa desde profundidad 1.
 *
 * El error aleatorio de los niveles bajos se expresa solo por `azar`: un error
 * de bloqueo separado duplicaba `azar` sin comprobar la amenaza (medido en la
 * revisión de perfiles: 86,4 % de error deliberado en principiante y 47,6 % en
 * fácil sobre 500 semillas en la posición inicial).
 */
export const PERFILES: Readonly<Record<NivelIa, PerfilNivel>> = Object.freeze({
  principiante: {
    nivel: "principiante",
    profundidad: 1,
    presupuestoNodos: 500,
    presupuestoMs: 100,
    azar: 0.55,
    omiteVictoria: 0.5,
  },
  facil: {
    nivel: "facil",
    profundidad: 2,
    presupuestoNodos: 2_000,
    presupuestoMs: 300,
    azar: 0.2,
    omiteVictoria: 0,
  },
  normal: {
    nivel: "normal",
    profundidad: 3,
    presupuestoNodos: 10_000,
    presupuestoMs: 800,
    azar: 0,
    omiteVictoria: 0,
  },
  dificil: {
    nivel: "dificil",
    profundidad: 4,
    presupuestoNodos: 30_000,
    presupuestoMs: 1_500,
    azar: 0,
    omiteVictoria: 0,
  },
  experto: {
    nivel: "experto",
    profundidad: 5,
    presupuestoNodos: 80_000,
    presupuestoMs: 2_500,
    azar: 0,
    omiteVictoria: 0,
  },
});

export function esNivelIa(valor: unknown): valor is NivelIa {
  return typeof valor === "string" && NIVELES_IA.some((nivel) => nivel === valor);
}

export function perfilDe(nivel: NivelIa): PerfilNivel {
  return PERFILES[nivel];
}
