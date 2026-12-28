/**
 * Transiciones de los diálogos de App.vue: modal activo, confirmación,
 * resultado, logro y ficha narrativa. Opera sobre el estado reactivo de App.
 */
import type { Logro } from "../progresion/index.ts";
import type { FichaReferencia } from "./fichas.ts";

export type Confirmacion = "nueva" | "abandono" | null;
export type Modal = "logro" | "resultado" | "confirmacion" | null;

export interface EstadoDialogos {
  confirmacion: Confirmacion;
  resultadoAbierto: boolean;
  logroActual: Logro | null;
  logrosPendientes: Logro[];
  fichaAbierta: FichaReferencia | null;
  fichaEnCierre: boolean;
}

export function modalAbierto(
  vista: string,
  estado: Pick<EstadoDialogos, "logroActual" | "resultadoAbierto" | "confirmacion">,
): Modal {
  if (vista !== "juego") return null;
  if (estado.logroActual) return "logro";
  if (estado.resultadoAbierto) return "resultado";
  return estado.confirmacion ? "confirmacion" : null;
}

export function fichaModalAbierta(estado: Pick<EstadoDialogos, "fichaAbierta" | "fichaEnCierre">): boolean {
  return estado.fichaAbierta !== null || estado.fichaEnCierre;
}

export function abrirFicha(
  estado: Pick<EstadoDialogos, "fichaAbierta" | "fichaEnCierre">,
  ficha: FichaReferencia,
): void {
  estado.fichaEnCierre = false;
  estado.fichaAbierta = ficha;
}

export function cerrarFicha(estado: Pick<EstadoDialogos, "fichaAbierta">): void {
  estado.fichaAbierta = null;
}

export function iniciarSalidaFicha(estado: EstadoDialogos, modal: Modal): void {
  if (estado.fichaAbierta === null && modal === null) estado.fichaEnCierre = true;
}

export function terminarSalidaFicha(estado: Pick<EstadoDialogos, "fichaEnCierre">): void {
  estado.fichaEnCierre = false;
}

/** Prepara el estado al abrir un modal y devuelve si sustituye a una ficha abierta. */
export function prepararModal(estado: EstadoDialogos, tipo: Modal): boolean {
  const sobreFicha = tipo !== null && fichaModalAbierta(estado);
  if (sobreFicha) {
    estado.fichaAbierta = null;
    estado.fichaEnCierre = false;
  }
  return sobreFicha;
}

export function limpiarModales(estado: EstadoDialogos): void {
  estado.fichaAbierta = null;
  estado.fichaEnCierre = false;
  estado.confirmacion = null;
  estado.resultadoAbierto = false;
  estado.logroActual = null;
  estado.logrosPendientes = [];
}
