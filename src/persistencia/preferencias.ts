/**
 * Preferencias persistidas: apariencia, sonido y configuración habitual de
 * partida. Módulo puro con el almacén inyectado; la vista aplica los valores
 * al abrir y guarda cada cambio.
 */
import {
  type ColorElegido,
  esColorElegido,
  esModoJuego,
  esPersonajeHumano,
  type ModoJuego,
  PERSONAJE_PREDETERMINADO,
  type PersonajeHumano,
} from "../dominio/index.ts";
import { esNivelIa, type NivelIa } from "../ia/index.ts";
import { esVarianteId, type VarianteId } from "../motor/index.ts";
import type { Almacen } from "./almacen.ts";
import type { ResultadoRegistro } from "./registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "./registro.ts";
import { esObjeto } from "./validacion.ts";

export type Apariencia = "light" | "dark" | "";

export interface Preferencias {
  readonly apariencia: Apariencia;
  readonly sonido: boolean;
  readonly nivel: NivelIa;
  readonly modo: ModoJuego;
  readonly variante: VarianteId;
  readonly color: ColorElegido;
  readonly ayudas: boolean;
  readonly personaje: PersonajeHumano;
}

export const PREFERENCIAS_POR_DEFECTO: Preferencias = {
  apariencia: "",
  sonido: true,
  nivel: "normal",
  modo: "clasica",
  variante: "imperial",
  color: "blancas",
  ayudas: true,
  personaje: PERSONAJE_PREDETERMINADO,
};

function esApariencia(valor: unknown): valor is Apariencia {
  return valor === "light" || valor === "dark" || valor === "";
}

export function esPreferencias(valor: unknown): valor is Preferencias {
  return (
    esObjeto(valor) &&
    esApariencia(valor.apariencia) &&
    typeof valor.sonido === "boolean" &&
    esNivelIa(valor.nivel) &&
    esModoJuego(valor.modo) &&
    esVarianteId(valor.variante) &&
    esColorElegido(valor.color) &&
    typeof valor.ayudas === "boolean" &&
    esPersonajeHumano(valor.personaje)
  );
}

export function cargarPreferencias(almacen: Almacen): ResultadoRegistro<Preferencias> {
  return cargarRegistro(almacen, CLAVES.preferencias, esPreferencias);
}

export function guardarPreferencias(almacen: Almacen, preferencias: Preferencias): boolean {
  if (!esPreferencias(preferencias)) return false;
  return guardarRegistro(almacen, CLAVES.preferencias, preferencias);
}
