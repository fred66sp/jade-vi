// @vitest-environment jsdom
/** Pruebas de la trampa de foco compartida por los diálogos modales. */
import { describe, expect, it } from "vitest";
import { atraparFoco } from "./foco.ts";

function montarDialogo(): {
  dialogo: HTMLElement;
  primero: HTMLButtonElement;
  ultimo: HTMLButtonElement;
} {
  const dialogo = document.createElement("section");
  dialogo.tabIndex = -1;
  const primero = document.createElement("button");
  const ultimo = document.createElement("button");
  dialogo.append(primero, ultimo);
  document.body.append(dialogo);
  return { dialogo, primero, ultimo };
}

function pulsar(dialogo: HTMLElement, tecla: Partial<KeyboardEvent> = {}): KeyboardEvent {
  const evento = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true, ...tecla });
  atraparFoco(dialogo, evento);
  return evento;
}

describe("foco", () => {
  it("mantiene el foco dentro del diálogo al pulsar Tab y Shift+Tab", () => {
    const { dialogo, primero, ultimo } = montarDialogo();
    ultimo.focus();
    const avance = pulsar(dialogo);
    expect(avance.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(primero);

    primero.focus();
    const retroceso = pulsar(dialogo, { shiftKey: true });
    expect(retroceso.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(ultimo);
    dialogo.remove();
  });

  it("recoloca el foco si está fuera o en el propio diálogo y lo fija sin enfocables", () => {
    const { dialogo, primero, ultimo } = montarDialogo();
    const fuera = document.createElement("button");
    document.body.append(fuera);
    fuera.focus();
    pulsar(dialogo);
    expect(document.activeElement).toBe(primero);

    dialogo.focus();
    pulsar(dialogo, { shiftKey: true });
    expect(document.activeElement).toBe(ultimo);

    const vacio = document.createElement("section");
    vacio.tabIndex = -1;
    document.body.append(vacio);
    vacio.focus();
    const sinEnfocables = pulsar(vacio);
    expect(sinEnfocables.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(vacio);
    fuera.remove();
    vacio.remove();
    dialogo.remove();
  });

  it("ignora teclas distintas de Tab", () => {
    const { dialogo } = montarDialogo();
    const evento = pulsar(dialogo, { key: "Enter" });
    expect(evento.defaultPrevented).toBe(false);
    dialogo.remove();
  });
});
