/**
 * Dominio de una partida de ajedrez 6×6 de Jade VI: configuración, turnos,
 * terminales, modos, deshacer de entrenamiento, ayudas y coordinación con la
 * IA. Puro: no conoce Vue, DOM, SVG, reloj ni persistencia.
 */
import {
  buscarMovimiento,
  esNivelIa,
  type NivelIa,
  type OpcionesBusqueda,
  type ResultadoBusqueda,
} from "../ia/index.ts";
import {
  abandonar as abandonarMotor,
  aplicarMovimiento as aplicarMovimientoMotor,
  type Bando,
  crearEstadoInicial,
  type EstadoPartida,
  estaEnJaque,
  esVarianteId,
  type MotivoTerminacion,
  type Movimiento,
  movimientosLegales,
  type Terminacion,
  VARIANTE_PREDETERMINADA,
  type VarianteId,
} from "../motor/index.ts";

export const MODOS_JUEGO = ["clasica", "rapida", "mejor_de_tres", "entrenamiento"] as const;
export type ModoJuego = (typeof MODOS_JUEGO)[number];

export const COLORES = ["blancas", "negras", "aleatorio"] as const;
export type ColorElegido = (typeof COLORES)[number];

export type ColorHumano = Bando;

export const PERSONAJES_HUMANOS = ["estratega", "ingeniera", "profesor", "aristocrata", "capitan"] as const;
export type PersonajeHumano = (typeof PERSONAJES_HUMANOS)[number];

export const RESULTADOS = ["victoria", "derrota", "tablas"] as const;
export type Resultado = (typeof RESULTADOS)[number];

export interface AyudasPartida {
  readonly sugerencias: number;
  readonly avisos: number;
  readonly deshaceres: number;
}

export interface Partida {
  /** Identidad única de la partida: descarta respuestas obsoletas y deduplica el historial. */
  readonly id: string;
  readonly estado: EstadoPartida;
  readonly modo: ModoJuego;
  readonly nivel: NivelIa;
  readonly colorHumano: Bando;
  readonly personaje: PersonajeHumano;
  readonly ayudas: AyudasPartida;
}

export interface OpcionesPartida {
  readonly id: string;
  readonly modo: ModoJuego;
  readonly nivel: NivelIa;
  readonly variante?: VarianteId;
  readonly color: ColorElegido;
  readonly personaje: PersonajeHumano;
  readonly azar?: () => number;
}

export function esModoJuego(valor: unknown): valor is ModoJuego {
  return typeof valor === "string" && (MODOS_JUEGO as readonly string[]).includes(valor);
}

export function esColorElegido(valor: unknown): valor is ColorElegido {
  return typeof valor === "string" && (COLORES as readonly string[]).includes(valor);
}

export function esColorHumano(valor: unknown): valor is Bando {
  return valor === "blancas" || valor === "negras";
}

export function esPersonajeHumano(valor: unknown): valor is PersonajeHumano {
  return typeof valor === "string" && (PERSONAJES_HUMANOS as readonly string[]).includes(valor);
}

export function esResultado(valor: unknown): valor is Resultado {
  return typeof valor === "string" && (RESULTADOS as readonly string[]).includes(valor);
}

function validarOpciones(opciones: OpcionesPartida): void {
  if (typeof opciones !== "object" || opciones === null) throw new Error("Opciones de partida inválidas");
  if (typeof opciones.id !== "string" || opciones.id.length === 0)
    throw new Error("Identidad de partida inválida");
  if (!esModoJuego(opciones.modo)) throw new Error("Modo de juego inválido");
  if (!esNivelIa(opciones.nivel)) throw new Error("Nivel de IA inválido");
  if (opciones.variante !== undefined && !esVarianteId(opciones.variante)) {
    throw new Error("Variante desconocida");
  }
  if (!esColorElegido(opciones.color)) throw new Error("Color inválido");
  if (!esPersonajeHumano(opciones.personaje)) throw new Error("Personaje inválido");
  if (opciones.azar !== undefined && typeof opciones.azar !== "function") throw new Error("Azar inválido");
}

function resolverColorHumano(color: ColorElegido, azar: () => number): Bando {
  if (color !== "aleatorio") return color;
  return azar() < 0.5 ? "blancas" : "negras";
}

export function crearPartida(opciones: OpcionesPartida): Partida {
  validarOpciones(opciones);
  const variante = opciones.variante ?? VARIANTE_PREDETERMINADA;
  if (!esVarianteId(variante)) throw new Error("Variante desconocida");
  const azar = opciones.azar ?? Math.random;
  return {
    id: opciones.id,
    estado: crearEstadoInicial(variante),
    modo: opciones.modo,
    nivel: opciones.nivel,
    colorHumano: resolverColorHumano(opciones.color, azar),
    personaje: opciones.personaje,
    ayudas: { sugerencias: 0, avisos: 0, deshaceres: 0 },
  };
}

export function partidaTerminada(partida: Partida): boolean {
  return partida.estado.terminacion !== null;
}

export function esTurnoHumano(partida: Partida): boolean {
  return !partidaTerminada(partida) && partida.estado.turno === partida.colorHumano;
}

export function esTurnoMaquina(partida: Partida): boolean {
  return !partidaTerminada(partida) && partida.estado.turno !== partida.colorHumano;
}

export function puedeJugarHumano(partida: Partida): boolean {
  return esTurnoHumano(partida);
}

export function resultadoPartida(partida: Partida): Resultado | null {
  const terminacion = partida.estado.terminacion;
  if (terminacion === null) return null;
  if (terminacion.resultado === "tablas") return "tablas";
  return terminacion.resultado === partida.colorHumano ? "victoria" : "derrota";
}

export function motivoTerminacion(partida: Partida): MotivoTerminacion | null {
  return partida.estado.terminacion?.motivo ?? null;
}

export function ayudasUsadas(partida: Partida): number {
  return partida.ayudas.sugerencias + partida.ayudas.avisos + partida.ayudas.deshaceres;
}

export function usoAyudas(partida: Partida): boolean {
  return ayudasUsadas(partida) > 0;
}

export function aplicarMovimiento(partida: Partida, movimiento: Movimiento): Partida | null {
  if (partidaTerminada(partida)) return null;
  const resultado = aplicarMovimientoMotor(partida.estado, movimiento);
  if (!resultado.ok) return null;
  return { ...partida, estado: resultado.estado };
}

export function aplicarMovimientoHumano(partida: Partida, movimiento: Movimiento): Partida | null {
  if (!esTurnoHumano(partida)) return null;
  return aplicarMovimiento(partida, movimiento);
}

export function aplicarMovimientoMaquina(partida: Partida, movimiento: Movimiento): Partida | null {
  if (!esTurnoMaquina(partida)) return null;
  return aplicarMovimiento(partida, movimiento);
}

export function buscarJugadaMaquina(partida: Partida, opciones?: OpcionesBusqueda): ResultadoBusqueda | null {
  if (!esTurnoMaquina(partida)) return null;
  return opciones === undefined
    ? buscarMovimiento(partida.estado, partida.nivel)
    : buscarMovimiento(partida.estado, partida.nivel, opciones);
}

export function aplicarRespuestaMaquina(
  partida: Partida,
  idPartida: string,
  resultado: ResultadoBusqueda | null,
): Partida {
  if (idPartida !== partida.id) return partida;
  if (!esTurnoMaquina(partida)) return partida;
  if (resultado === null || typeof resultado !== "object") return partida;
  if (resultado.motivoFin === "cancelada" || resultado.movimiento === null) return partida;
  const aplicada = aplicarMovimiento(partida, resultado.movimiento);
  return aplicada ?? partida;
}

export function abandonarPartida(partida: Partida, bando: Bando): Partida | null {
  const resultado = abandonarMotor(partida.estado, bando);
  if (!resultado.ok) return null;
  return { ...partida, estado: resultado.estado };
}

function bandoEnIndice(indice: number): Bando {
  return indice % 2 === 0 ? "blancas" : "negras";
}

export function deshacerPermitido(partida: Partida): boolean {
  if (partida.modo !== "entrenamiento") return false;
  return partida.estado.historial.some((_, indice) => bandoEnIndice(indice) === partida.colorHumano);
}

export function deshacerRonda(partida: Partida): Partida | null {
  if (!deshacerPermitido(partida)) return null;
  const historial = partida.estado.historial;
  let indiceUltimaHumana = -1;
  for (let indice = historial.length - 1; indice >= 0; indice -= 1) {
    if (bandoEnIndice(indice) === partida.colorHumano) {
      indiceUltimaHumana = indice;
      break;
    }
  }
  if (indiceUltimaHumana < 0) return null;

  let estado = crearEstadoInicial(partida.estado.variante);
  for (const movimiento of historial.slice(0, indiceUltimaHumana)) {
    const resultado = aplicarMovimientoMotor(estado, movimiento);
    if (!resultado.ok) return null;
    estado = resultado.estado;
  }
  estado = { ...estado, terminacion: null };
  return {
    ...partida,
    estado,
    ayudas: { ...partida.ayudas, deshaceres: partida.ayudas.deshaceres + 1 },
  };
}

export function registrarSugerencia(partida: Partida): Partida {
  return { ...partida, ayudas: { ...partida.ayudas, sugerencias: partida.ayudas.sugerencias + 1 } };
}

export function registrarAviso(partida: Partida): Partida {
  return { ...partida, ayudas: { ...partida.ayudas, avisos: partida.ayudas.avisos + 1 } };
}

export function sugerirMovimiento(partida: Partida): Movimiento | null {
  if (!puedeJugarHumano(partida)) return null;
  return buscarMovimiento(partida.estado, partida.nivel, {
    azar: () => 1,
    ahora: () => 0,
    presupuestoMs: Number.POSITIVE_INFINITY,
  }).movimiento;
}

export interface AvisoPartida {
  readonly enJaque: boolean;
  readonly capturaInmediata: Movimiento | null;
  readonly mateInmediato: Movimiento | null;
}

export function avisoPartida(partida: Partida): AvisoPartida {
  if (partidaTerminada(partida)) {
    return { enJaque: false, capturaInmediata: null, mateInmediato: null };
  }
  let capturaInmediata: Movimiento | null = null;
  let mateInmediato: Movimiento | null = null;
  for (const movimiento of movimientosLegales(partida.estado)) {
    if (capturaInmediata === null && (partida.estado.tablero[movimiento.hasta] ?? null) !== null) {
      capturaInmediata = movimiento;
    }
    if (mateInmediato === null) {
      const resultado = aplicarMovimientoMotor(partida.estado, movimiento);
      const terminacion: Terminacion | null = resultado.ok ? resultado.estado.terminacion : null;
      if (
        terminacion !== null &&
        terminacion.motivo === "jaque_mate" &&
        terminacion.resultado === partida.estado.turno
      ) {
        mateInmediato = movimiento;
      }
    }
    if (capturaInmediata !== null && mateInmediato !== null) break;
  }
  return { enJaque: estaEnJaque(partida.estado), capturaInmediata, mateInmediato };
}
