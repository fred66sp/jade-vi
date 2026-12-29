/**
 * Cierre idempotente de una partida terminada sobre el almacén local.
 *
 * Secuencia: avance de serie (una sola vez por ronda reconocible en el id),
 * registro del historial (idempotente por partidaId), logros (solo nuevos) y
 * conservación o borrado de la instantánea. Los fallos de escritura se
 * informan por booleano y la instantánea terminal se conserva para reintentar
 * el cierre al recargar.
 */
import {
  type Partida,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
  type Resultado,
  type ResultadoSerie,
  registrarResultado,
  resultadoPartida,
  resultadoSerie,
  type Serie,
  serieTerminada,
} from "../dominio/index.ts";
import {
  type Almacen,
  borrarInstantanea,
  guardarInstantanea,
  type Instantanea,
} from "../persistencia/index.ts";
import {
  agregarRegistro,
  cargarHistorial,
  cargarLogros,
  crearRegistro,
  guardarHistorial,
  guardarLogros,
  historialDePersonaje,
  LOGROS_POR_PERSONAJE_VACIO,
  type Logro,
  type LogrosPorPersonaje,
  nuevosLogros,
  type RegistroPartida,
  unirHistorial,
} from "../progresion/index.ts";

export interface EntradaCierre {
  readonly partida: Partida;
  readonly serie: Serie | null;
  readonly fecha: string;
  readonly duracionMs: number;
  /** Copia en memoria por si el almacén no conserva entradas previas. */
  readonly historialActual?: readonly RegistroPartida[];
  readonly logrosActuales?: LogrosPorPersonaje;
}

export interface ResultadoCierre {
  readonly terminada: boolean;
  readonly registro: RegistroPartida | null;
  readonly historial: readonly RegistroPartida[];
  readonly logros: LogrosPorPersonaje;
  readonly desbloqueados: readonly Logro[];
  readonly serie: Serie | null;
  readonly serieFinal: ResultadoSerie | null;
  readonly historialGuardado: boolean;
  readonly logrosGuardados: boolean;
  readonly instantaneaGuardada: boolean;
  /** La instantánea queda en el almacén (serie abierta o cierre incompleto). */
  readonly instantaneaConservada: boolean;
}

/** Ronda 1-based codificada al final del id de una partida de serie. */
export function rondaDePartidaId(id: string): number | null {
  const coincidencia = /-r(\d+)$/.exec(id);
  if (!coincidencia) return null;
  const ronda = Number(coincidencia[1]);
  return Number.isInteger(ronda) && ronda >= 1 ? ronda : null;
}

export function idPartidaConRonda(base: string, ronda: number | null): string {
  return ronda !== null && ronda >= 1 ? `${base}-r${ronda}` : base;
}

function logrosUnicos(base: readonly Logro[], actuales: readonly Logro[]): readonly Logro[] {
  const vistos = new Set<Logro>();
  const union: Logro[] = [];
  for (const logro of [...base, ...actuales]) {
    if (vistos.has(logro)) continue;
    vistos.add(logro);
    union.push(logro);
  }
  return union;
}

function unirLogrosPorPersonaje(base: LogrosPorPersonaje, actuales: LogrosPorPersonaje): LogrosPorPersonaje {
  const resultado: Record<PersonajeHumano, readonly Logro[]> = { ...base };
  for (const personaje of PERSONAJES_HUMANOS) {
    resultado[personaje] = logrosUnicos(base[personaje], actuales[personaje]);
  }
  return resultado;
}

function logrosConPersonaje(
  logros: LogrosPorPersonaje,
  personaje: PersonajeHumano,
  nuevos: readonly Logro[],
): LogrosPorPersonaje {
  const resultado: Record<PersonajeHumano, readonly Logro[]> = { ...logros };
  resultado[personaje] = logrosUnicos(logros[personaje], nuevos);
  return resultado;
}

function serieTrasCierre(
  partida: Partida,
  serie: Serie | null,
  resultado: Resultado,
): {
  serie: Serie | null;
  serieFinal: ResultadoSerie | null;
} {
  if (partida.modo !== "mejor_de_tres" || serie === null) {
    return { serie: null, serieFinal: null };
  }
  const ronda = rondaDePartidaId(partida.id);
  const yaContada = ronda !== null && serie.ronda >= ronda;
  const nueva = yaContada ? serie : registrarResultado(serie, resultado);
  return {
    serie: nueva,
    serieFinal: serieTerminada(nueva) ? resultadoSerie(nueva) : null,
  };
}

/**
 * Cierra una partida terminal de forma idempotente. Repetir la llamada sobre la
 * misma partida no duplica historial, logros ni avance de serie.
 */
export function cerrarPartidaEnAlmacen(almacen: Almacen, entrada: EntradaCierre): ResultadoCierre {
  const resultado = resultadoPartida(entrada.partida);
  if (resultado === null) {
    const leido = cargarHistorial(almacen);
    const logros = cargarLogros(almacen);
    return {
      terminada: false,
      registro: null,
      historial: leido.ok ? leido.valor : (entrada.historialActual ?? []),
      logros: logros.ok ? logros.valor : (entrada.logrosActuales ?? LOGROS_POR_PERSONAJE_VACIO),
      desbloqueados: [],
      serie: entrada.serie,
      serieFinal: null,
      historialGuardado: true,
      logrosGuardados: true,
      instantaneaGuardada: false,
      instantaneaConservada: false,
    };
  }

  const { serie, serieFinal } = serieTrasCierre(entrada.partida, entrada.serie, resultado);

  const leidoHistorial = cargarHistorial(almacen);
  const historialPrevio = unirHistorial(
    leidoHistorial.ok ? leidoHistorial.valor : [],
    entrada.historialActual ?? [],
  );
  const registro = crearRegistro({
    partida: entrada.partida,
    fecha: entrada.fecha,
    duracionMs: entrada.duracionMs,
    serie: serieFinal,
  });
  if (registro === null) {
    const leidoLogrosVacio = cargarLogros(almacen);
    return {
      terminada: false,
      registro: null,
      historial: historialPrevio,
      logros: leidoLogrosVacio.ok
        ? leidoLogrosVacio.valor
        : (entrada.logrosActuales ?? LOGROS_POR_PERSONAJE_VACIO),
      desbloqueados: [],
      serie,
      serieFinal,
      historialGuardado: true,
      logrosGuardados: true,
      instantaneaGuardada: false,
      instantaneaConservada: false,
    };
  }
  const historial = agregarRegistro(historialPrevio, registro);
  const historialGuardado = guardarHistorial(almacen, historial);

  const leidoLogros = cargarLogros(almacen);
  const logrosBase = unirLogrosPorPersonaje(
    leidoLogros.ok ? leidoLogros.valor : LOGROS_POR_PERSONAJE_VACIO,
    entrada.logrosActuales ?? LOGROS_POR_PERSONAJE_VACIO,
  );
  const personaje = entrada.partida.personaje;
  const desbloqueados = nuevosLogros(historialDePersonaje(historial, personaje), logrosBase[personaje]);
  const logros =
    desbloqueados.length === 0 ? logrosBase : logrosConPersonaje(logrosBase, personaje, desbloqueados);
  const logrosGuardados = desbloqueados.length === 0 ? true : guardarLogros(almacen, logros);

  const serieSigue = serie !== null && !serieTerminada(serie);
  const conservar = serieSigue || !historialGuardado || !logrosGuardados;
  let instantaneaGuardada = true;
  if (conservar) {
    const instantanea: Instantanea = {
      partida: entrada.partida,
      serie,
      guardadaEn: entrada.fecha,
      transcurridoMs: Math.max(0, Math.round(entrada.duracionMs)),
    };
    instantaneaGuardada = guardarInstantanea(almacen, instantanea);
  } else {
    borrarInstantanea(almacen);
  }

  return {
    terminada: true,
    registro,
    historial,
    logros,
    desbloqueados,
    serie,
    serieFinal,
    historialGuardado,
    logrosGuardados,
    instantaneaGuardada,
    instantaneaConservada: conservar,
  };
}
