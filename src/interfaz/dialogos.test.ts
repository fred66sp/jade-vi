/** Pruebas de las transiciones de los diálogos de App.vue. */
import { describe, expect, it } from "vitest";
import {
  abrirFicha,
  cerrarFicha,
  type EstadoDialogos,
  fichaModalAbierta,
  iniciarSalidaFicha,
  limpiarModales,
  modalAbierto,
  prepararModal,
  terminarSalidaFicha,
} from "./dialogos.ts";
import type { FichaReferencia } from "./fichas.ts";

function estado(): EstadoDialogos {
  return {
    confirmacion: null,
    resultadoAbierto: false,
    logroActual: null,
    logrosPendientes: [],
    fichaAbierta: null,
    fichaEnCierre: false,
  };
}

const FICHA: FichaReferencia = { tipo: "personaje", id: "estratega" };

describe("diálogos", () => {
  it("deriva el modal del juego con precedencia logro, resultado y confirmación", () => {
    const actual = estado();
    expect(modalAbierto("inicio", actual)).toBeNull();
    actual.confirmacion = "nueva";
    expect(modalAbierto("juego", actual)).toBe("confirmacion");
    actual.resultadoAbierto = true;
    expect(modalAbierto("juego", actual)).toBe("resultado");
    actual.logroActual = "primera_victoria";
    expect(modalAbierto("juego", actual)).toBe("logro");
  });

  it("abre, cierra y completa la salida de la ficha", () => {
    const actual = estado();
    abrirFicha(actual, FICHA);
    expect(actual.fichaAbierta).toEqual(FICHA);
    expect(fichaModalAbierta(actual)).toBe(true);

    cerrarFicha(actual);
    iniciarSalidaFicha(actual, null);
    expect(actual.fichaEnCierre).toBe(true);
    terminarSalidaFicha(actual);
    expect(fichaModalAbierta(actual)).toBe(false);
  });

  it("un modal que sustituye a una ficha la cierra y limpia todas las capas", () => {
    const actual = estado();
    abrirFicha(actual, FICHA);
    expect(prepararModal(actual, "confirmacion")).toBe(true);
    expect(actual.fichaAbierta).toBeNull();
    expect(actual.fichaEnCierre).toBe(false);

    abrirFicha(actual, FICHA);
    actual.confirmacion = "abandono";
    actual.resultadoAbierto = true;
    actual.logroActual = "racha_tres";
    actual.logrosPendientes = ["racha_tres"];
    limpiarModales(actual);
    expect(actual).toEqual(estado());
  });
});
