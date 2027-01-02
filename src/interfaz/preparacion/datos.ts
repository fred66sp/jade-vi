/**
 * Catálogos y constructores de vista compartidos por los componentes de la
 * preparación de partida.
 */
import {
  COLORES,
  type ColorElegido,
  MODOS_JUEGO,
  type ModoJuego,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
} from "../../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../../ia/index.ts";
import { type TipoPieza, VARIANTES, type VarianteId } from "../../motor/index.ts";
import type { Apariencia } from "../../persistencia/index.ts";
import { imagenPieza, RETRATO_PERSONAJE, RETRATO_RIVAL } from "../arte.ts";
import type { NombreIcono } from "../comun/Icono.vue";
import { type ClaveTexto, t } from "../textos.ts";

export interface VarianteVista {
  readonly id: VarianteId;
  readonly nombre: string;
  readonly descripcion: string;
  readonly promociones: string;
  readonly piezas: readonly string[];
}

export interface ColorVista {
  readonly id: ColorElegido;
  readonly nombre: string;
  readonly piezas: readonly string[];
}

export interface ModoVista {
  readonly id: ModoJuego;
  readonly nombre: string;
  readonly descripcion: string;
  readonly icono: NombreIcono;
}

export interface RetratoVista<T extends string> {
  readonly id: T;
  readonly nombre: string;
  readonly descripcion: string;
  readonly retrato: string;
}

export interface PersonajeVista {
  readonly id: PersonajeHumano;
  readonly nombre: string;
  readonly previa: string;
  readonly retrato: string;
}

export interface AparienciaVista {
  readonly id: Apariencia;
  readonly nombre: string;
}

export interface DatoResumen {
  readonly etiqueta: string;
  readonly valor: string;
}

const PIEZAS_POR_COLOR: Readonly<Record<ColorElegido, readonly string[]>> = {
  blancas: [imagenPieza("blancas", "K")],
  negras: [imagenPieza("negras", "K")],
  aleatorio: [imagenPieza("blancas", "K"), imagenPieza("negras", "K")],
};

const OPCIONES_APARIENCIA: readonly { readonly id: Apariencia; readonly clave: ClaveTexto }[] = [
  { id: "", clave: "config.apariencia.auto" },
  { id: "light", clave: "config.apariencia.claro" },
  { id: "dark", clave: "config.apariencia.oscuro" },
];

export function elegirPorId<T extends { readonly id: string }>(lista: readonly T[], id: string): T {
  const elegido = lista.find((item) => item.id === id) ?? lista[0];
  if (elegido === undefined) throw new Error("Catálogo vacío");
  return elegido;
}

export function variantesVista(): readonly VarianteVista[] {
  return Object.values(VARIANTES).map((variante) => ({
    id: variante.id,
    nombre: variante.nombre,
    descripcion: t(`config.variante.desc.${variante.id}` as ClaveTexto),
    promociones: t("config.variante.promociones", {
      piezas: variante.promociones.map((pieza) => t(`pieza.${pieza}` as ClaveTexto)).join(", "),
    }),
    piezas: [...variante.filaPrincipal].map((tipo) => imagenPieza("blancas", tipo as TipoPieza)),
  }));
}

export function coloresVista(): readonly ColorVista[] {
  return COLORES.map((color) => ({
    id: color,
    nombre: t(`config.color.${color}` as ClaveTexto),
    piezas: PIEZAS_POR_COLOR[color],
  }));
}

export function modosVista(): readonly ModoVista[] {
  return MODOS_JUEGO.map((modo) => ({
    id: modo,
    nombre: t(`modo.${modo}` as ClaveTexto),
    descripcion: t(`modo.${modo}.desc` as ClaveTexto),
    icono: modo,
  }));
}

export function personajesVista(): readonly PersonajeVista[] {
  return PERSONAJES_HUMANOS.map((personaje) => ({
    id: personaje,
    nombre: t(`personaje.${personaje}` as ClaveTexto),
    previa: t(`personaje.${personaje}.previa` as ClaveTexto),
    retrato: RETRATO_PERSONAJE[personaje],
  }));
}

export function nivelesVista(): readonly RetratoVista<NivelIa>[] {
  return NIVELES_IA.map((nivel) => ({
    id: nivel,
    nombre: t(`rival.${nivel}`),
    descripcion: t(`nivel.${nivel}.desc` as ClaveTexto),
    retrato: RETRATO_RIVAL[nivel],
  }));
}

export function aparienciasVista(): readonly AparienciaVista[] {
  return OPCIONES_APARIENCIA.map((opcion) => ({ id: opcion.id, nombre: t(opcion.clave) }));
}
