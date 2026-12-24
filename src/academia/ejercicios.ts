/**
 * Lógica pura de la Academia: construye posiciones con el motor de ajedrez 6×6
 * y decide si una jugada cumple el criterio de un paso. Nunca duplica reglas de
 * movimiento: toda legalidad y promoción la decide el motor.
 */
import {
  aplicarMovimiento,
  crearEstadoDesdePosicion,
  type EstadoPartida,
  indiceDeCasilla,
  type Movimiento,
  movimientosLegales,
  type VarianteId,
} from "../motor/index.ts";
import type { CriterioSolucion, Demostracion, Ejercicio, Jugada } from "./tipos.ts";

/** Convierte una jugada en notación de casillas a la del motor; `null` si la casilla no existe. */
export function aMovimiento(jugada: Jugada): Movimiento | null {
  const desde = indiceDeCasilla(jugada.desde);
  const hasta = indiceDeCasilla(jugada.hasta);
  if (desde === null || hasta === null) return null;
  return { desde, hasta, promocion: jugada.promocion };
}

export function estadoDePosicion(variante: VarianteId, posicion: string): EstadoPartida | null {
  return crearEstadoDesdePosicion(variante, posicion);
}

export function estadoDemostracion(demostracion: Demostracion): EstadoPartida | null {
  return estadoDePosicion(demostracion.variante, demostracion.posicion);
}

export function estadoEjercicio(ejercicio: Ejercicio): EstadoPartida | null {
  return estadoDePosicion(ejercicio.variante, ejercicio.posicion);
}

function mismoMovimiento(a: Movimiento, b: Movimiento): boolean {
  return a.desde === b.desde && a.hasta === b.hasta && a.promocion === b.promocion;
}

function cumpleCriterio(estado: EstadoPartida, criterio: CriterioSolucion, movimiento: Movimiento): boolean {
  switch (criterio.tipo) {
    case "jugada": {
      const esperada = aMovimiento(criterio.jugada);
      return esperada !== null && mismoMovimiento(movimiento, esperada);
    }
    case "una_de":
      return criterio.jugadas.some((jugada) => {
        const valida = aMovimiento(jugada);
        return valida !== null && mismoMovimiento(movimiento, valida);
      });
    case "jaque_mate": {
      const resultado = aplicarMovimiento(estado, movimiento);
      return resultado.ok && resultado.estado.terminacion?.motivo === "jaque_mate";
    }
    case "promocion":
      return (
        movimiento.promocion !== null &&
        (criterio.piezas === undefined || criterio.piezas.includes(movimiento.promocion))
      );
    default: {
      const inalcanzable: never = criterio;
      return inalcanzable;
    }
  }
}

/** Movimientos legales del estado que satisfacen el criterio del paso. */
export function solucionesValidas(estado: EstadoPartida, criterio: CriterioSolucion): readonly Movimiento[] {
  return movimientosLegales(estado).filter((movimiento) => cumpleCriterio(estado, criterio, movimiento));
}

export function esSolucionValida(
  estado: EstadoPartida,
  criterio: CriterioSolucion,
  movimiento: Movimiento,
): boolean {
  const legal = movimientosLegales(estado).some((candidato) => mismoMovimiento(candidato, movimiento));
  return legal && cumpleCriterio(estado, criterio, movimiento);
}

export function esJugadaCorrecta(ejercicio: Ejercicio, movimiento: Movimiento): boolean {
  const estado = estadoEjercicio(ejercicio);
  if (estado === null) return false;
  return esSolucionValida(estado, ejercicio.paso.criterio, movimiento);
}
