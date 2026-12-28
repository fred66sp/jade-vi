/**
 * Controlador de foco de los diálogos de App.vue: recuerda el elemento que
 * tenía el foco, lo restaura al cerrar y enfoca el diálogo que se abre.
 */
import { markRaw } from "vue";
import type { Modal } from "./dialogos.ts";
import { atraparFoco } from "./foco.ts";

function restaurar(elemento: HTMLElement | null): void {
  if (elemento instanceof HTMLElement && elemento.isConnected) elemento.focus();
}

export class ControlFoco {
  private focoPrevio: HTMLElement | null = null;
  private focoFichaPrevio: HTMLElement | null = null;

  recordarActivo(): void {
    const activo = document.activeElement;
    this.focoPrevio = activo instanceof HTMLElement ? markRaw(activo) : null;
  }

  recordarFicha(): void {
    const activo = document.activeElement;
    this.focoFichaPrevio = activo instanceof HTMLElement ? markRaw(activo) : null;
  }

  alAbrirModalSobreFicha(): void {
    this.focoPrevio = this.focoFichaPrevio;
    this.focoFichaPrevio = null;
  }

  alCerrarModal(): void {
    const previo = this.focoPrevio;
    this.focoPrevio = null;
    restaurar(previo);
  }

  alCerrarFicha(): void {
    const previo = this.focoFichaPrevio;
    this.focoFichaPrevio = null;
    restaurar(previo);
  }
}

export function enfocarDialogo(tipo: Modal, refs: Readonly<Record<string, unknown>>): void {
  if (tipo === "confirmacion") {
    const destino = refs.cancelarConfirmacion;
    if (destino instanceof HTMLElement) destino.focus();
    return;
  }
  const nombre =
    tipo === "resultado" ? "dialogoResultado" : tipo === "logro" ? "dialogoLogro" : "dialogoConfirmacion";
  const destino = refs[nombre];
  if (destino instanceof HTMLElement) destino.focus();
}

export function atraparFocoEnEvento(evento: KeyboardEvent): void {
  const dialogo = evento.currentTarget instanceof HTMLElement ? evento.currentTarget : null;
  if (dialogo) atraparFoco(dialogo, evento);
}
