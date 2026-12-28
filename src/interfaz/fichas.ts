/** Fichas narrativas de las cinco personalidades y los cinco adversarios reales. */
import type { PersonajeHumano } from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import { ILUSTRACION_FICHA_PERSONAJE, ILUSTRACION_FICHA_RIVAL } from "./arte.ts";
import { type ClaveTexto, t } from "./textos.ts";

export type FichaReferencia =
  | { readonly tipo: "personaje"; readonly id: PersonajeHumano }
  | { readonly tipo: "rival"; readonly id: NivelIa };

export interface FichaContenido {
  readonly id: PersonajeHumano | NivelIa;
  readonly tipo: FichaReferencia["tipo"];
  readonly nombre: string;
  readonly subtitulo: string;
  readonly historia: string;
  readonly cita: string;
  readonly imagen: string;
  readonly dificultad: string | null;
}

export function contenidoFicha(ficha: FichaReferencia): FichaContenido {
  if (ficha.tipo === "personaje") {
    return {
      id: ficha.id,
      tipo: "personaje",
      nombre: t(`personaje.${ficha.id}` as ClaveTexto),
      subtitulo: t(`ficha.personaje.${ficha.id}.subtitulo` as ClaveTexto),
      historia: t(`ficha.personaje.${ficha.id}.historia` as ClaveTexto),
      cita: t(`ficha.personaje.${ficha.id}.cita` as ClaveTexto),
      imagen: ILUSTRACION_FICHA_PERSONAJE[ficha.id],
      dificultad: null,
    };
  }
  return {
    id: ficha.id,
    tipo: "rival",
    nombre: t(`rival.${ficha.id}` as ClaveTexto),
    subtitulo: t(`ficha.rival.${ficha.id}.subtitulo` as ClaveTexto),
    historia: t(`ficha.rival.${ficha.id}.historia` as ClaveTexto),
    cita: t(`ficha.rival.${ficha.id}.cita` as ClaveTexto),
    imagen: ILUSTRACION_FICHA_RIVAL[ficha.id],
    dificultad: t(`nivel.${ficha.id}` as ClaveTexto),
  };
}
