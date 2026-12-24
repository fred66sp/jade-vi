/** Tipos públicos del motor de ajedrez 6×6 de Jade VI. */
import type { VarianteId } from "./catalogo.ts";

export type Bando = "blancas" | "negras";

export type TipoPieza = "R" | "N" | "B" | "Q" | "K" | "P";

export interface Pieza {
  readonly tipo: TipoPieza;
  readonly bando: Bando;
}

export type Celda = Pieza | null;

/** Tablero plano de 36 celdas: índice `(rango - 1) * 6 + archivo`. */
export type Tablero = readonly Celda[];

export type PiezaPromocion = "Q" | "R" | "B" | "N";

export interface Movimiento {
  readonly desde: number;
  readonly hasta: number;
  readonly promocion: PiezaPromocion | null;
}

export type MotivoTerminacion =
  "jaque_mate" | "ahogado" | "triple_repeticion" | "cien_medios_movimientos" | "posicion_muerta" | "abandono";

export type ResultadoPartida = "blancas" | "negras" | "tablas";

export interface Terminacion {
  readonly resultado: ResultadoPartida;
  readonly motivo: MotivoTerminacion;
}

export interface EstadoPartida {
  readonly variante: VarianteId;
  readonly tablero: Tablero;
  readonly turno: Bando;
  readonly mediosMovimientos: number;
  readonly apariciones: Readonly<Record<string, number>>;
  readonly historial: readonly Movimiento[];
  readonly terminacion: Terminacion | null;
}
