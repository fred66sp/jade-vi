/** Rutas únicas del arte servido de Jade VI consumido por la interfaz (prefijadas con la base de Vite). */

/** Convierte una ruta absoluta desde raíz en la ruta pública bajo BASE_URL ("/" o "/jade-vi/"). */
export function rutaPublica(ruta: string): string {
  return `${import.meta.env.BASE_URL}${ruta.replace(/^\/+/, "")}`;
}

import type { PersonajeHumano } from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import type { Bando, TipoPieza } from "../motor/index.ts";
import type { Logro } from "../progresion/index.ts";

export const RETRATO_PERSONAJE: Readonly<Record<PersonajeHumano, string>> = {
  estratega: rutaPublica("/art/jade-vi/retratos/estratega.webp"),
  ingeniera: rutaPublica("/art/jade-vi/retratos/ingeniera.webp"),
  profesor: rutaPublica("/art/jade-vi/retratos/profesor.webp"),
  aristocrata: rutaPublica("/art/jade-vi/retratos/aristocrata.webp"),
  capitan: rutaPublica("/art/jade-vi/retratos/capitan.webp"),
};

export const RETRATO_RIVAL: Readonly<Record<NivelIa, string>> = {
  principiante: rutaPublica("/art/jade-vi/retratos/aprendiz.webp"),
  facil: rutaPublica("/art/jade-vi/retratos/erudito.webp"),
  normal: rutaPublica("/art/jade-vi/retratos/general.webp"),
  dificil: rutaPublica("/art/jade-vi/retratos/emperador.webp"),
  experto: rutaPublica("/art/jade-vi/retratos/emperatriz.webp"),
};

export const RETRATO_MEDALLON_PERSONAJE: Readonly<Record<PersonajeHumano, string>> = {
  estratega: rutaPublica("/art/jade-vi/retratos/medallones/estratega.webp"),
  ingeniera: rutaPublica("/art/jade-vi/retratos/medallones/ingeniera.webp"),
  profesor: rutaPublica("/art/jade-vi/retratos/medallones/profesor.webp"),
  aristocrata: rutaPublica("/art/jade-vi/retratos/medallones/aristocrata.webp"),
  capitan: rutaPublica("/art/jade-vi/retratos/medallones/capitan.webp"),
};

export const RETRATO_MEDALLON_RIVAL: Readonly<Record<NivelIa, string>> = {
  principiante: rutaPublica("/art/jade-vi/retratos/medallones/aprendiz.webp"),
  facil: rutaPublica("/art/jade-vi/retratos/medallones/erudito.webp"),
  normal: rutaPublica("/art/jade-vi/retratos/medallones/general.webp"),
  dificil: rutaPublica("/art/jade-vi/retratos/medallones/emperador.webp"),
  experto: rutaPublica("/art/jade-vi/retratos/medallones/emperatriz.webp"),
};

export const ILUSTRACION_FICHA_PERSONAJE: Readonly<Record<PersonajeHumano, string>> = {
  estratega: rutaPublica("/art/jade-vi/fichas-personajes/estratega.webp"),
  ingeniera: rutaPublica("/art/jade-vi/fichas-personajes/ingeniera.webp"),
  profesor: rutaPublica("/art/jade-vi/fichas-personajes/profesor.webp"),
  aristocrata: rutaPublica("/art/jade-vi/fichas-personajes/aristocrata.webp"),
  capitan: rutaPublica("/art/jade-vi/fichas-personajes/capitan.webp"),
};

export const ILUSTRACION_FICHA_RIVAL: Readonly<Record<NivelIa, string>> = {
  principiante: rutaPublica("/art/jade-vi/fichas-personajes/aprendiz.webp"),
  facil: rutaPublica("/art/jade-vi/fichas-personajes/erudito.webp"),
  normal: rutaPublica("/art/jade-vi/fichas-personajes/general.webp"),
  dificil: rutaPublica("/art/jade-vi/fichas-personajes/emperador.webp"),
  experto: rutaPublica("/art/jade-vi/fichas-personajes/emperatriz.webp"),
};

export const MEDALLON_CABECERA = {
  configuracion: rutaPublica("/art/jade-vi/portada/botones/configurar.webp"),
  academia: rutaPublica("/art/jade-vi/portada/botones/academia.webp"),
  progreso: rutaPublica("/art/jade-vi/portada/honors-medallion.webp"),
} as const;

export const ICONOS_MENU = {
  inicio: rutaPublica("/art/jade-vi/menu/inicio.webp"),
  jugar: rutaPublica("/art/jade-vi/portada/botones/jugar.webp"),
  academia: MEDALLON_CABECERA.academia,
  progreso: MEDALLON_CABECERA.progreso,
  configuracion: MEDALLON_CABECERA.configuracion,
  sonidoActivo: rutaPublica("/art/jade-vi/menu/sonido-activo.webp"),
  sonidoSilenciado: rutaPublica("/art/jade-vi/menu/sonido-silenciado.webp"),
  temaClaro: rutaPublica("/art/jade-vi/menu/tema-claro.webp"),
  temaOscuro: rutaPublica("/art/jade-vi/menu/tema-oscuro.webp"),
  temaAutomatico: rutaPublica("/art/jade-vi/menu/tema-automatico.webp"),
} as const;

const NOMBRE_PIEZA: Readonly<Record<TipoPieza, string>> = {
  K: "rey",
  Q: "dama",
  R: "torre",
  B: "alfil",
  N: "caballo",
  P: "peon",
};

export function imagenPieza(bando: Bando, tipo: TipoPieza): string {
  return rutaPublica(`/art/jade-vi/piezas/${bando}-${NOMBRE_PIEZA[tipo]}.webp`);
}

export function imagenCondecoracion(logro: Logro, desbloqueado: boolean): string {
  return rutaPublica(`/art/jade-vi/condecoraciones/${logro}${desbloqueado ? "" : "-bloqueada"}.webp`);
}
