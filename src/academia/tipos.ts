/**
 * Contrato del contenido didáctico de la Academia de Estrategia de Jade VI.
 * Datos puros: solo tipos del motor de ajedrez 6×6; ni Vue ni DOM.
 */
import type { PiezaPromocion, VarianteId } from "../motor/index.ts";

/** Una jugada con casillas en notación algebraica (a1–f6) y promoción opcional. */
export interface Jugada {
  readonly desde: string;
  readonly hasta: string;
  readonly promocion: PiezaPromocion | null;
}

/** Un paso de la demostración: la jugada legal y lo que enseña. */
export interface PasoDemostracion {
  readonly jugada: Jugada;
  readonly texto: string;
}

export interface Demostracion {
  readonly variante: VarianteId;
  /** Posición inicial en notación de filas con sufijo ` w` o ` b`. */
  readonly posicion: string;
  readonly pasos: readonly PasoDemostracion[];
  readonly cierre: string;
}

/** Criterio pedagógico de una respuesta: jugada concreta, alternativa, mate o promoción. */
export type CriterioSolucion =
  | { readonly tipo: "jugada"; readonly jugada: Jugada }
  | { readonly tipo: "una_de"; readonly jugadas: readonly Jugada[] }
  | { readonly tipo: "jaque_mate" }
  | { readonly tipo: "promocion"; readonly piezas?: readonly PiezaPromocion[] };

/** Un paso interactivo del ejercicio: qué se pide y qué respuestas valen. */
export interface PasoEjercicio {
  readonly enunciado: string;
  readonly pista: string;
  readonly criterio: CriterioSolucion;
  readonly textoAcierto: string;
}

export interface Ejercicio {
  readonly variante: VarianteId;
  readonly posicion: string;
  readonly paso: PasoEjercicio;
  readonly conclusion: string;
}

export interface Leccion {
  readonly id: string;
  readonly numero: string;
  readonly titulo: string;
  readonly resumen: string;
  readonly conceptos: readonly string[];
  readonly explicacion: readonly string[];
  readonly principio: string;
  readonly demostracion: Demostracion;
  readonly ejercicio: Ejercicio;
  readonly conclusion: string;
}
