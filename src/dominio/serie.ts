/**
 * Serie al mejor de tres de Jade VI: hasta tres rondas; termina al alcanzar dos
 * victorias o dos derrotas o al agotar las tres rondas. Las tablas cuentan como
 * ronda jugada pero no suman victoria.
 */
import type { NivelIa } from "../ia/index.ts";
import type { VarianteId } from "../motor/index.ts";
import type { Resultado } from "./partida.ts";

export const RESULTADOS_SERIE = ["ganada", "perdida", "empate"] as const;
export type ResultadoSerie = (typeof RESULTADOS_SERIE)[number];

export interface Serie {
  readonly variante: VarianteId;
  readonly nivel: NivelIa;
  readonly victorias: number;
  readonly derrotas: number;
  readonly tablas: number;
  readonly ronda: number;
}

export const RONDAS_MAXIMAS = 3;
export const VICTORIAS_PARA_GANAR = 2;

export function esResultadoSerie(valor: unknown): valor is ResultadoSerie {
  return typeof valor === "string" && (RESULTADOS_SERIE as readonly string[]).includes(valor);
}

export function crearSerie(variante: VarianteId, nivel: NivelIa): Serie {
  return { variante, nivel, victorias: 0, derrotas: 0, tablas: 0, ronda: 0 };
}

export function registrarResultado(serie: Serie, resultado: Resultado): Serie {
  return {
    ...serie,
    victorias: serie.victorias + (resultado === "victoria" ? 1 : 0),
    derrotas: serie.derrotas + (resultado === "derrota" ? 1 : 0),
    tablas: serie.tablas + (resultado === "tablas" ? 1 : 0),
    ronda: serie.ronda + 1,
  };
}

export function serieTerminada(serie: Serie): boolean {
  return (
    serie.victorias >= VICTORIAS_PARA_GANAR ||
    serie.derrotas >= VICTORIAS_PARA_GANAR ||
    serie.ronda >= RONDAS_MAXIMAS
  );
}

/** Resultado final de la serie, o `null` si sigue abierta. */
export function resultadoSerie(serie: Serie): ResultadoSerie | null {
  if (!serieTerminada(serie)) return null;
  if (serie.victorias > serie.derrotas) return "ganada";
  if (serie.derrotas > serie.victorias) return "perdida";
  return "empate";
}
