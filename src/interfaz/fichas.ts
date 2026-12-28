/** Fichas narrativas de las cinco personalidades y los cinco adversarios reales. */
import { PERSONAJES_HUMANOS, type PersonajeHumano } from "../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../ia/index.ts";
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

export interface FichasVecinas {
  readonly anterior: FichaReferencia;
  readonly siguiente: FichaReferencia;
}

/** Recorre el grupo de la ficha en el orden del catálogo, sin mezclar grupos. */
export function fichasVecinas(ficha: FichaReferencia): FichasVecinas {
  if (ficha.tipo === "personaje") {
    const indice = PERSONAJES_HUMANOS.indexOf(ficha.id);
    const total = PERSONAJES_HUMANOS.length;
    return {
      anterior: {
        tipo: "personaje",
        id: PERSONAJES_HUMANOS[(indice - 1 + total) % total] ?? ficha.id,
      },
      siguiente: {
        tipo: "personaje",
        id: PERSONAJES_HUMANOS[(indice + 1) % total] ?? ficha.id,
      },
    };
  }
  const indice = NIVELES_IA.indexOf(ficha.id);
  const total = NIVELES_IA.length;
  return {
    anterior: { tipo: "rival", id: NIVELES_IA[(indice - 1 + total) % total] ?? ficha.id },
    siguiente: { tipo: "rival", id: NIVELES_IA[(indice + 1) % total] ?? ficha.id },
  };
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
