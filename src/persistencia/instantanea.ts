/**
 * Instantánea de la partida en curso y de la serie (recuperación segura).
 *
 * Guarda una forma compacta: variante, configuración, historial y terminación.
 * El tablero, el turno, los medios movimientos y las apariciones se reconstruyen
 * de forma determinista desde el historial con el motor al cargar. Esquema
 * versionado por el envoltorio de `registro.ts`.
 */
import {
  type AyudasPartida,
  esColorHumano,
  esModoJuego,
  esPersonajeHumano,
  type ModoJuego,
  type Partida,
  type PersonajeHumano,
  RONDAS_MAXIMAS,
  type Serie,
  VICTORIAS_PARA_GANAR,
} from "../dominio/index.ts";
import { esNivelIa, type NivelIa } from "../ia/index.ts";
import {
  abandonar,
  aplicarMovimiento,
  type Bando,
  crearEstadoInicial,
  esVarianteId,
  type Movimiento,
  type Terminacion,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import type { Almacen } from "./almacen.ts";
import type { ResultadoRegistro } from "./registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "./registro.ts";
import { esEnteroNoNegativo, esFechaValida, esObjeto } from "./validacion.ts";

export interface Instantanea {
  readonly partida: Partida;
  readonly serie: Serie | null;
  /** Fecha ISO del guardado; la aporta la vista. */
  readonly guardadaEn: string;
  /** Tiempo jugado acumulado de la partida, para no perderlo al recuperar. */
  readonly transcurridoMs: number;
}

interface PartidaGuardada {
  readonly id: string;
  readonly variante: VarianteId;
  readonly modo: ModoJuego;
  readonly nivel: NivelIa;
  readonly colorHumano: Bando;
  readonly personaje: PersonajeHumano;
  readonly ayudas: AyudasPartida;
  readonly historial: readonly Movimiento[];
  readonly terminacion: Terminacion | null;
}

interface InstantaneaGuardada {
  readonly partida: PartidaGuardada;
  readonly serie: Serie | null;
  readonly guardadaEn: string;
  readonly transcurridoMs: number;
}

const PROMOCIONES: readonly string[] = [
  ...new Set(Object.values(VARIANTES).flatMap((variante) => variante.promociones)),
];

function esMovimiento(valor: unknown): valor is Movimiento {
  if (!esObjeto(valor)) return false;
  const desde = valor.desde;
  const hasta = valor.hasta;
  const promocion = valor.promocion;
  if (!esEnteroNoNegativo(desde) || desde >= 36) return false;
  if (!esEnteroNoNegativo(hasta) || hasta >= 36) return false;
  return promocion === null || (typeof promocion === "string" && PROMOCIONES.includes(promocion));
}

function esTerminacion(valor: unknown): valor is Terminacion {
  if (!esObjeto(valor)) return false;
  const resultado = valor.resultado;
  const motivo = valor.motivo;
  return typeof resultado === "string" && typeof motivo === "string" && motivo.length > 0;
}

function esAyudas(valor: unknown): valor is AyudasPartida {
  return (
    esObjeto(valor) &&
    esEnteroNoNegativo(valor.sugerencias) &&
    esEnteroNoNegativo(valor.avisos) &&
    esEnteroNoNegativo(valor.deshaceres)
  );
}

function esPartidaGuardada(valor: unknown): valor is PartidaGuardada {
  if (!esObjeto(valor)) return false;
  if (typeof valor.id !== "string" || valor.id.length === 0) return false;
  if (!esVarianteId(valor.variante)) return false;
  if (!esModoJuego(valor.modo)) return false;
  if (!esNivelIa(valor.nivel)) return false;
  if (!esColorHumano(valor.colorHumano)) return false;
  if (!esPersonajeHumano(valor.personaje)) return false;
  if (!esAyudas(valor.ayudas)) return false;
  if (!Array.isArray(valor.historial) || !valor.historial.every(esMovimiento)) return false;
  return valor.terminacion === null || esTerminacion(valor.terminacion);
}

function esSerie(valor: unknown): valor is Serie {
  if (!esObjeto(valor)) return false;
  if (!esVarianteId(valor.variante) || !esNivelIa(valor.nivel)) return false;
  if (
    !esEnteroNoNegativo(valor.victorias) ||
    !esEnteroNoNegativo(valor.derrotas) ||
    !esEnteroNoNegativo(valor.tablas) ||
    !esEnteroNoNegativo(valor.ronda)
  ) {
    return false;
  }
  return (
    valor.victorias <= VICTORIAS_PARA_GANAR &&
    valor.derrotas <= VICTORIAS_PARA_GANAR &&
    valor.ronda <= RONDAS_MAXIMAS &&
    valor.victorias + valor.derrotas + valor.tablas === valor.ronda
  );
}

function esInstantaneaGuardada(valor: unknown): valor is InstantaneaGuardada {
  if (!esObjeto(valor)) return false;
  if (!esPartidaGuardada(valor.partida)) return false;
  if (!esFechaValida(valor.guardadaEn)) return false;
  if (!esEnteroNoNegativo(valor.transcurridoMs)) return false;
  const partida = valor.partida;
  if (partida.modo === "mejor_de_tres") {
    return (
      esSerie(valor.serie) && valor.serie.variante === partida.variante && valor.serie.nivel === partida.nivel
    );
  }
  return valor.serie === null;
}

function reconstruirInstantanea(datos: InstantaneaGuardada): Instantanea | null {
  const guardada = datos.partida;
  let estado = crearEstadoInicial(guardada.variante);
  for (const movimiento of guardada.historial) {
    if (estado.terminacion !== null) return null;
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) return null;
    estado = resultado.estado;
  }

  const terminacionGuardada = guardada.terminacion;
  if (estado.terminacion !== null) {
    if (terminacionGuardada === null) return null;
    if (
      terminacionGuardada.resultado !== estado.terminacion.resultado ||
      terminacionGuardada.motivo !== estado.terminacion.motivo
    ) {
      return null;
    }
  } else if (terminacionGuardada !== null) {
    if (terminacionGuardada.motivo !== "abandono" || terminacionGuardada.resultado === "tablas") {
      return null;
    }
    const perdedor: Bando = terminacionGuardada.resultado === "blancas" ? "negras" : "blancas";
    const abandono = abandonar(estado, perdedor);
    if (!abandono.ok) return null;
    const terminacion = abandono.estado.terminacion;
    if (
      terminacion === null ||
      terminacion.motivo !== "abandono" ||
      terminacion.resultado !== terminacionGuardada.resultado
    ) {
      return null;
    }
    estado = abandono.estado;
  }

  const serie = datos.serie;
  return {
    partida: {
      id: guardada.id,
      estado,
      modo: guardada.modo,
      nivel: guardada.nivel,
      colorHumano: guardada.colorHumano,
      personaje: guardada.personaje,
      ayudas: {
        sugerencias: guardada.ayudas.sugerencias,
        avisos: guardada.ayudas.avisos,
        deshaceres: guardada.ayudas.deshaceres,
      },
    },
    serie:
      serie === null
        ? null
        : {
            variante: serie.variante,
            nivel: serie.nivel,
            victorias: serie.victorias,
            derrotas: serie.derrotas,
            tablas: serie.tablas,
            ronda: serie.ronda,
          },
    guardadaEn: datos.guardadaEn,
    transcurridoMs: datos.transcurridoMs,
  };
}

export function cargarInstantanea(almacen: Almacen): ResultadoRegistro<Instantanea> {
  const resultado = cargarRegistro(almacen, CLAVES.instantanea, esInstantaneaGuardada);
  if (!resultado.ok) return resultado;
  const instantanea = reconstruirInstantanea(resultado.valor);
  if (instantanea === null) {
    almacen.quitar(CLAVES.instantanea);
    return { ok: false, motivo: "corrupto" };
  }
  return { ok: true, valor: instantanea };
}

export function guardarInstantanea(almacen: Almacen, instantanea: Instantanea): boolean {
  const partida = instantanea.partida;
  const estado = partida.estado;
  const datos: InstantaneaGuardada = {
    partida: {
      id: partida.id,
      variante: estado.variante,
      modo: partida.modo,
      nivel: partida.nivel,
      colorHumano: partida.colorHumano,
      personaje: partida.personaje,
      ayudas: {
        sugerencias: partida.ayudas.sugerencias,
        avisos: partida.ayudas.avisos,
        deshaceres: partida.ayudas.deshaceres,
      },
      historial: estado.historial.map((movimiento) => ({
        desde: movimiento.desde,
        hasta: movimiento.hasta,
        promocion: movimiento.promocion,
      })),
      terminacion:
        estado.terminacion === null
          ? null
          : { resultado: estado.terminacion.resultado, motivo: estado.terminacion.motivo },
    },
    serie:
      instantanea.serie === null
        ? null
        : {
            variante: instantanea.serie.variante,
            nivel: instantanea.serie.nivel,
            victorias: instantanea.serie.victorias,
            derrotas: instantanea.serie.derrotas,
            tablas: instantanea.serie.tablas,
            ronda: instantanea.serie.ronda,
          },
    guardadaEn: instantanea.guardadaEn,
    transcurridoMs: instantanea.transcurridoMs,
  };
  if (!esInstantaneaGuardada(datos)) return false;
  return guardarRegistro(almacen, CLAVES.instantanea, datos);
}

export function borrarInstantanea(almacen: Almacen): void {
  almacen.quitar(CLAVES.instantanea);
}
