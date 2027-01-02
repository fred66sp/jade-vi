/** Datos y derivaciones de presentación de la portada de Jade VI. */
import { LECCIONES, type Leccion } from "../../academia/index.ts";
import { PERSONAJES_HUMANOS, type PersonajeHumano } from "../../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../../ia/index.ts";
import { VARIANTES, type VarianteId } from "../../motor/index.ts";
import { RETRATO_PERSONAJE, RETRATO_RIVAL, rutaPublica } from "../arte.ts";
import { type ClaveTexto, t } from "../textos.ts";

export const PERSONAJES_INICIO: readonly PersonajeHumano[] = PERSONAJES_HUMANOS;
export const NIVELES_INICIO: readonly NivelIa[] = NIVELES_IA;
export const LECCIONES_INICIO: readonly Leccion[] = LECCIONES;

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

export function portadaAcademia(id: string): string {
  return rutaPublica(`/art/jade-vi/academia-${id}.webp`);
}

export function variantesInicio(): {
  id: VarianteId;
  nombre: string;
  descripcion: string;
  fila: string;
  promociones: string;
}[] {
  return Object.values(VARIANTES).map((variante) => ({
    id: variante.id,
    nombre: variante.nombre,
    descripcion: t(`config.variante.desc.${variante.id}` as ClaveTexto),
    fila: variante.filaPrincipal,
    promociones: variante.promociones.map((pieza) => t(`pieza.${pieza}` as ClaveTexto)).join(", "),
  }));
}

export function indicadoresInicio(totalLogros: number): {
  valor: number;
  clave: ClaveTexto;
  descripcion: ClaveTexto;
  accion: ClaveTexto;
  medallon: string;
  vista: "configuracion" | "progreso";
}[] {
  return [
    {
      valor: Object.keys(VARIANTES).length,
      clave: "inicio.indicador.variantes",
      descripcion: "inicio.varianteDesc",
      accion: "inicio.varianteAccion",
      medallon: rutaPublica("/art/jade-vi/portada/variants-medallion.webp"),
      vista: "configuracion",
    },
    {
      valor: PERSONAJES_HUMANOS.length,
      clave: "inicio.indicador.personalidades",
      descripcion: "inicio.personalidadDesc",
      accion: "inicio.personalidadAccion",
      medallon: rutaPublica("/art/jade-vi/portada/personalities-medallion.webp"),
      vista: "configuracion",
    },
    {
      valor: NIVELES_IA.length,
      clave: "inicio.indicador.adversarios",
      descripcion: "inicio.adversariosDesc",
      accion: "inicio.adversariosAccion",
      medallon: rutaPublica("/art/jade-vi/portada/opponents-medallion.webp"),
      vista: "configuracion",
    },
    {
      valor: totalLogros,
      clave: "inicio.indicador.condecoraciones",
      descripcion: "inicio.vitrinaSubtitulo",
      accion: "inicio.vitrinaAccion",
      medallon: rutaPublica("/art/jade-vi/portada/honors-medallion.webp"),
      vista: "progreso",
    },
  ];
}
