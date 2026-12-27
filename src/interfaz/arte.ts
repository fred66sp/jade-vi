/** Rutas únicas del arte servido de Jade VI consumido por la interfaz. */
import type { PersonajeHumano } from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import type { Bando, TipoPieza } from "../motor/index.ts";
import type { Logro } from "../progresion/index.ts";

export const RETRATO_PERSONAJE: Readonly<Record<PersonajeHumano, string>> = {
  estratega: "/art/jade-vi/retratos/estratega.webp",
  ingeniera: "/art/jade-vi/retratos/ingeniera.webp",
  profesor: "/art/jade-vi/retratos/profesor.webp",
  aristocrata: "/art/jade-vi/retratos/aristocrata.webp",
  capitan: "/art/jade-vi/retratos/capitan.webp",
};

export const RETRATO_RIVAL: Readonly<Record<NivelIa, string>> = {
  principiante: "/art/jade-vi/retratos/aprendiz.webp",
  facil: "/art/jade-vi/retratos/erudito.webp",
  normal: "/art/jade-vi/retratos/general.webp",
  dificil: "/art/jade-vi/retratos/emperador.webp",
  experto: "/art/jade-vi/retratos/emperatriz.webp",
};

export const RETRATO_MEDALLON_PERSONAJE: Readonly<Record<PersonajeHumano, string>> = {
  estratega: "/art/jade-vi/retratos/medallones/estratega.webp",
  ingeniera: "/art/jade-vi/retratos/medallones/ingeniera.webp",
  profesor: "/art/jade-vi/retratos/medallones/profesor.webp",
  aristocrata: "/art/jade-vi/retratos/medallones/aristocrata.webp",
  capitan: "/art/jade-vi/retratos/medallones/capitan.webp",
};

export const RETRATO_MEDALLON_RIVAL: Readonly<Record<NivelIa, string>> = {
  principiante: "/art/jade-vi/retratos/medallones/aprendiz.webp",
  facil: "/art/jade-vi/retratos/medallones/erudito.webp",
  normal: "/art/jade-vi/retratos/medallones/general.webp",
  dificil: "/art/jade-vi/retratos/medallones/emperador.webp",
  experto: "/art/jade-vi/retratos/medallones/emperatriz.webp",
};

export const MEDALLON_CABECERA = {
  configuracion: "/art/jade-vi/portada/botones/configurar.webp",
  academia: "/art/jade-vi/portada/botones/academia.webp",
  progreso: "/art/jade-vi/portada/honors-medallion.webp",
} as const;

export const ICONOS_MENU = {
  inicio: "/art/jade-vi/menu/inicio.webp",
  jugar: "/art/jade-vi/portada/botones/jugar.webp",
  academia: MEDALLON_CABECERA.academia,
  progreso: MEDALLON_CABECERA.progreso,
  configuracion: MEDALLON_CABECERA.configuracion,
  sonidoActivo: "/art/jade-vi/menu/sonido-activo.webp",
  sonidoSilenciado: "/art/jade-vi/menu/sonido-silenciado.webp",
  temaClaro: "/art/jade-vi/menu/tema-claro.webp",
  temaOscuro: "/art/jade-vi/menu/tema-oscuro.webp",
  temaAutomatico: "/art/jade-vi/menu/tema-automatico.webp",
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
  return `/art/jade-vi/piezas/${bando}-${NOMBRE_PIEZA[tipo]}.webp`;
}

export function imagenCondecoracion(logro: Logro, desbloqueado: boolean): string {
  return `/art/jade-vi/condecoraciones/${logro}${desbloqueado ? "" : "-bloqueada"}.webp`;
}
