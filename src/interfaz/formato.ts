/**
 * Formato de jugadas, piezas, tiempos y fechas de la interfaz de Jade VI.
 * No conoce Vue ni el DOM; las casillas salen del motor.
 */
import { casillaDeIndice, type Movimiento, type PiezaPromocion, type TipoPieza } from "../motor/index.ts";
import { type ClaveTexto, t } from "./textos.ts";

export function nombrePieza(tipo: TipoPieza | PiezaPromocion): string {
  return t(`pieza.${tipo}` as ClaveTexto);
}

export function nombreCasilla(indice: number): string {
  return casillaDeIndice(indice) ?? "?";
}

export function notacionMovimiento(movimiento: Movimiento): string {
  const origen = nombreCasilla(movimiento.desde);
  const destino = nombreCasilla(movimiento.hasta);
  const promocion = movimiento.promocion === null ? "" : `=${nombrePieza(movimiento.promocion)}`;
  return `${origen}-${destino}${promocion}`;
}

export function formatearDuracion(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${minutos}:${String(segundos).padStart(2, "0")}`;
}

/** Fecha actual en formato `AAAA-MM-DD` (UTC, como `toISOString`). */
export function fechaHoyIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  const dia = String(fecha.getDate()).padStart(2, "0");
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const hora = String(fecha.getHours()).padStart(2, "0");
  const minuto = String(fecha.getMinutes()).padStart(2, "0");
  return `${dia}/${mes} ${hora}:${minuto}`;
}
