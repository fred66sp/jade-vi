/**
 * Historial de partidas terminadas. Una entrada por partida con fecha, variante,
 * modo, nivel, resultado, duración, movimientos, ayudas usadas y, si cerró una
 * serie, su resultado final. Todo lo que muestra la pantalla de progreso se
 * deriva de aquí: no se inventa ninguna partida.
 */
import {
  ayudasUsadas,
  esModoJuego,
  esPersonajeHumano,
  esResultado,
  esResultadoSerie,
  type ModoJuego,
  type Partida,
  PERSONAJE_PREDETERMINADO,
  type PersonajeHumano,
  type Resultado,
  type ResultadoSerie,
  resultadoPartida,
} from "../dominio/index.ts";
import { esNivelIa, type NivelIa } from "../ia/index.ts";
import { esVarianteId, type VarianteId } from "../motor/index.ts";
import type { Almacen, ResultadoRegistro } from "../persistencia/index.ts";
import {
  CLAVES,
  cargarRegistro,
  esEnteroNoNegativo,
  esFechaValida,
  esObjeto,
  guardarRegistro,
} from "../persistencia/index.ts";

export interface RegistroPartida {
  /** Fecha ISO 8601 en UTC del cierre. */
  readonly fecha: string;
  /** Identidad única de la partida: deduplica el historial. */
  readonly partidaId: string;
  readonly variante: VarianteId;
  readonly modo: ModoJuego;
  readonly nivel: NivelIa;
  readonly personaje: PersonajeHumano;
  readonly resultado: Resultado;
  readonly duracionMs: number;
  readonly movimientos: number;
  /** Sugerencias pedidas más avisos y deshaceres usados. */
  readonly ayudas: number;
  readonly serie: ResultadoSerie | null;
}

export interface DatosRegistro {
  readonly partida: Partida;
  readonly fecha: string;
  readonly duracionMs: number;
  readonly serie: ResultadoSerie | null;
}

type RegistroPartidaLegado = Omit<RegistroPartida, "personaje">;

function esCamposRegistro(valor: Record<string, unknown>): boolean {
  return (
    esFechaValida(valor.fecha) &&
    typeof valor.partidaId === "string" &&
    valor.partidaId.length > 0 &&
    esVarianteId(valor.variante) &&
    esModoJuego(valor.modo) &&
    esNivelIa(valor.nivel) &&
    esResultado(valor.resultado) &&
    esEnteroNoNegativo(valor.duracionMs) &&
    esEnteroNoNegativo(valor.movimientos) &&
    esEnteroNoNegativo(valor.ayudas) &&
    (valor.serie === null || esResultadoSerie(valor.serie))
  );
}

export function esRegistroPartida(valor: unknown): valor is RegistroPartida {
  return esObjeto(valor) && esCamposRegistro(valor) && esPersonajeHumano(valor.personaje);
}

function esRegistroSinPersonaje(valor: unknown): valor is RegistroPartidaLegado {
  return esObjeto(valor) && esCamposRegistro(valor) && valor.personaje === undefined;
}

export function esHistorial(valor: unknown): valor is readonly RegistroPartida[] {
  return Array.isArray(valor) && valor.every(esRegistroPartida);
}

function esHistorialCargable(valor: unknown): valor is readonly (RegistroPartida | RegistroPartidaLegado)[] {
  return (
    Array.isArray(valor) &&
    valor.every((elemento) => esRegistroPartida(elemento) || esRegistroSinPersonaje(elemento))
  );
}

/** Deriva la entrada del historial de una partida terminada; `null` si sigue en juego. */
export function crearRegistro(datos: DatosRegistro): RegistroPartida | null {
  const resultado = resultadoPartida(datos.partida);
  if (resultado === null) return null;
  const duracion = Number.isFinite(datos.duracionMs) ? Math.max(0, Math.round(datos.duracionMs)) : 0;
  return {
    fecha: datos.fecha,
    partidaId: datos.partida.id,
    variante: datos.partida.estado.variante,
    modo: datos.partida.modo,
    nivel: datos.partida.nivel,
    personaje: datos.partida.personaje,
    resultado,
    duracionMs: duracion,
    movimientos: datos.partida.estado.historial.length,
    ayudas: ayudasUsadas(datos.partida),
    serie: datos.serie,
  };
}

export function cargarHistorial(almacen: Almacen): ResultadoRegistro<readonly RegistroPartida[]> {
  const leido = cargarRegistro(almacen, CLAVES.historial, esHistorialCargable);
  if (!leido.ok) return leido;
  return {
    ok: true,
    valor: leido.valor.map((registro) =>
      esRegistroPartida(registro) ? registro : { ...registro, personaje: PERSONAJE_PREDETERMINADO },
    ),
  };
}

/**
 * Une dos historiales conservando el orden guardado → actual y sin duplicar
 * entradas con el mismo `partidaId` (gana la primera aparición). Sirve para no
 * perder lo que otra pestaña guardó mientras esta jugaba.
 */
export function unirHistorial(
  guardado: readonly RegistroPartida[],
  actual: readonly RegistroPartida[],
): readonly RegistroPartida[] {
  const vistos = new Set<string>();
  const resultado: RegistroPartida[] = [];
  for (const registro of [...guardado, ...actual]) {
    if (vistos.has(registro.partidaId)) continue;
    vistos.add(registro.partidaId);
    resultado.push(registro);
  }
  return resultado;
}

export function agregarRegistro(
  historial: readonly RegistroPartida[],
  registro: RegistroPartida,
): readonly RegistroPartida[] {
  return unirHistorial(historial, [registro]);
}

export function guardarHistorial(almacen: Almacen, historial: readonly RegistroPartida[]): boolean {
  if (!esHistorial(historial)) return false;
  return guardarRegistro(almacen, CLAVES.historial, historial);
}
