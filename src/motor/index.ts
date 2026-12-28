/** Superficie pública del motor puro de ajedrez 6×6 de Jade VI. */

export { casillasAtacadas } from "./ataques.ts";
export {
  esVarianteId,
  VARIANTE_PREDETERMINADA,
  VARIANTES,
  type Variante,
  type VarianteId,
  varianteDe,
} from "./catalogo.ts";
export {
  casillaDeIndice,
  clavePosicion,
  indiceDeCasilla,
  parsearPosicion,
  serializarPosicion,
  serializarTablero,
} from "./posicion.ts";
export {
  ALCANCE_POSICION_MUERTA,
  abandonar,
  aplicarMovimiento,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  esAhogado,
  esJaqueMate,
  esPosicionMuerta,
  estaEnJaque,
  evaluarTerminacion,
  mismoMovimiento,
  movimientosLegales,
  validarEstadoExterno,
} from "./reglas.ts";
export type {
  Bando,
  Celda,
  EstadoPartida,
  MotivoTerminacion,
  Movimiento,
  Pieza,
  PiezaPromocion,
  ResultadoPartida,
  Tablero,
  Terminacion,
  TipoPieza,
} from "./tipos.ts";
