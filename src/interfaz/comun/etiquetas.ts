/** Etiquetas y retratos compartidos de personajes y rivales de Jade VI. */
import type { PersonajeHumano } from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
import { RETRATO_PERSONAJE, RETRATO_RIVAL } from "../arte.ts";
import { type ClaveTexto, t } from "../textos.ts";

export function nombrePersonaje(personaje: PersonajeHumano): string {
  return t(`personaje.${personaje}` as ClaveTexto);
}

export function descripcionPersonaje(personaje: PersonajeHumano): string {
  return t(`personaje.${personaje}.desc` as ClaveTexto);
}

export function retratoPersonaje(personaje: PersonajeHumano): string {
  return RETRATO_PERSONAJE[personaje];
}

export function nombreNivel(nivel: NivelIa): string {
  return t(`nivel.${nivel}` as ClaveTexto);
}

export function nombreRival(nivel: NivelIa): string {
  return t(`rival.${nivel}` as ClaveTexto);
}

export function retratoRival(nivel: NivelIa): string {
  return RETRATO_RIVAL[nivel];
}
