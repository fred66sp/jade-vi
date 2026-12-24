/**
 * Búsqueda de la IA rival de Jade VI (docs/ia.md): negamax con poda alfa-beta,
 * profundización iterativa en los niveles configurados, ordenación táctica,
 * presupuestos de nodos y tiempo, cancelación cooperativa y desempate
 * determinista. Consume exclusivamente el motor de `src/motor/` y no muta el
 * estado recibido.
 *
 * Decisiones justificadas:
 * - Negamax en lugar de Minimax: misma evaluación con signo desde el bando que
 *   mueve y menos ramas de código simétricas.
 * - Sin tabla de transposición en esta fase: exigiría clave con repetición y
 *   contador de medios movimientos y no hay evidencia de que su coste compense.
 * - Sin búsqueda de quietud de serie: el experimento táctico de jv-7 sobre 4
 *   posiciones mostró utilidad solo a profundidad 1 (evita Rxa5 envenenado) y
 *   un coste de 1,6×–2,2× nodos sin cambiar jugadas a profundidad 2–3; se omite
 *   en esta fase para mantener presupuestos y código simples.
 *
 * Reproducibilidad: con azar inyectado (p. ej. `azarConSemilla`) y presupuesto
 * de nodos, sin que el reloj limite (`ahora` constante o `presupuestoMs`
 * infinito), dos búsquedas idénticas devuelven el mismo movimiento, nodos,
 * profundidad y valor. Con límite temporal real los nodos y la profundidad
 * completada pueden variar según la máquina y la carga.
 */
import {
  aplicarMovimiento,
  type Bando,
  type EstadoPartida,
  type Movimiento,
  movimientosLegales,
  type Pieza,
  type Terminacion,
} from "../motor/index.ts";
import { evaluar, VALOR_PIEZA } from "./evaluacion.ts";
import { type NivelIa, type PerfilNivel, perfilDe } from "./niveles.ts";

/** Señal cooperativa de cancelación; la activa quien posee la búsqueda. */
export interface SenalCancelacion {
  readonly cancelado: boolean;
}

export interface OpcionesBusqueda {
  readonly senal?: SenalCancelacion;
  /** Fuente de azar inyectable (pruebas); por defecto `Math.random`. */
  readonly azar?: () => number;
  /** Reloj inyectable (pruebas); por defecto `Date.now`. */
  readonly ahora?: () => number;
  /** Sobrescribe el presupuesto de nodos del perfil. */
  readonly presupuestoNodos?: number;
  /** Sobrescribe el presupuesto temporal (ms) del perfil. */
  readonly presupuestoMs?: number;
}

export type MotivoFinBusqueda =
  | "completada"
  | "presupuesto_nodos"
  | "presupuesto_tiempo"
  | "cancelada"
  | "terminal"
  | "sin_jugadas"
  | "error_deliberado";

export interface ResultadoBusqueda {
  readonly movimiento: Movimiento | null;
  readonly nodos: number;
  readonly profundidad: number;
  readonly tiempoMs: number;
  readonly motivoFin: MotivoFinBusqueda;
  readonly valor: number | null;
}

/** Puntuación de jaque mate; se resta la distancia en plies para preferir mates rápidos. */
export const PUNTUACION_MATE = 1_000_000;

const INFINITO = Number.POSITIVE_INFINITY;
const CHECK_RELOJ = 512;
const UMBRAL_MATE = PUNTUACION_MATE - 1_000;
const PRIORIDAD_PREFERIDA = 1_000_000_000;

type MotivoAborto = "cancelada" | "presupuesto_nodos" | "presupuesto_tiempo";

interface Contexto {
  nodos: number;
  abortado: boolean;
  motivoAborto: MotivoAborto | null;
  readonly presupuestoNodos: number;
  readonly presupuestoMs: number;
  readonly inicio: number;
  readonly ahora: () => number;
  readonly senal: SenalCancelacion | undefined;
}

interface ResultadoIteracion {
  readonly movimiento: Movimiento | null;
  readonly valor: number;
  readonly completa: boolean;
}

function abortar(ctx: Contexto, motivo: MotivoAborto): void {
  if (ctx.abortado) return;
  ctx.abortado = true;
  ctx.motivoAborto = motivo;
}

/** Comprueba cancelación y presupuesto de nodos en cada nodo y reloj cada `CHECK_RELOJ`. */
function entrarNodo(ctx: Contexto): boolean {
  if (ctx.abortado) return false;
  if (ctx.senal?.cancelado === true) {
    abortar(ctx, "cancelada");
    return false;
  }
  if (ctx.nodos >= ctx.presupuestoNodos) {
    abortar(ctx, "presupuesto_nodos");
    return false;
  }
  ctx.nodos += 1;
  if (ctx.nodos === 1 || ctx.nodos % CHECK_RELOJ === 0) {
    if (ctx.ahora() - ctx.inicio >= ctx.presupuestoMs) {
      abortar(ctx, "presupuesto_tiempo");
      return false;
    }
  }
  return true;
}

function mismoMovimiento(a: Movimiento, b: Movimiento): boolean {
  return a.desde === b.desde && a.hasta === b.hasta && a.promocion === b.promocion;
}

function prioridadMovimiento(estado: EstadoPartida, movimiento: Movimiento): number {
  const pieza: Pieza | null = estado.tablero[movimiento.desde] ?? null;
  const objetivo: Pieza | null = estado.tablero[movimiento.hasta] ?? null;
  let prioridad = 0;
  if (objetivo !== null) {
    prioridad += (VALOR_PIEZA[objetivo.tipo] ?? 0) * 10 - (pieza ? (VALOR_PIEZA[pieza.tipo] ?? 0) : 0);
  }
  if (movimiento.promocion !== null) {
    prioridad += (VALOR_PIEZA[movimiento.promocion] ?? 0) * 10;
  }
  return prioridad;
}

/** Capturas y promociones primero; la jugada preferida del paso anterior, delante; empate por índice legal. */
function ordenarMovimientos(
  estado: EstadoPartida,
  legales: readonly Movimiento[],
  preferida: Movimiento | null,
): Movimiento[] {
  return legales
    .map((movimiento, indice) => ({
      movimiento,
      indice,
      prioridad:
        (preferida !== null && mismoMovimiento(movimiento, preferida) ? PRIORIDAD_PREFERIDA : 0) +
        prioridadMovimiento(estado, movimiento),
    }))
    .sort((a, b) => b.prioridad - a.prioridad || a.indice - b.indice)
    .map((entrada) => entrada.movimiento);
}

function valorTerminacion(terminacion: Terminacion, turno: Bando, ply: number): number {
  if (terminacion.resultado === "tablas") return 0;
  const valor = PUNTUACION_MATE - ply;
  return terminacion.resultado === turno ? valor : -valor;
}

function negamax(
  estado: EstadoPartida,
  profundidad: number,
  alfa: number,
  beta: number,
  ctx: Contexto,
  ply: number,
): number {
  if (!entrarNodo(ctx)) return 0;
  if (estado.terminacion !== null) return valorTerminacion(estado.terminacion, estado.turno, ply);
  if (profundidad <= 0) return evaluar(estado.tablero, estado.turno);

  const legales = movimientosLegales(estado);
  if (legales.length === 0) return 0;
  const ordenados = ordenarMovimientos(estado, legales, null);

  let mejor = -INFINITO;
  for (const movimiento of ordenados) {
    if (ctx.abortado) break;
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) continue;
    const valor = -negamax(resultado.estado, profundidad - 1, -beta, -alfa, ctx, ply + 1);
    if (ctx.abortado) break;
    if (valor > mejor) mejor = valor;
    if (mejor > alfa) alfa = mejor;
    if (alfa >= beta) break;
  }
  return mejor === -INFINITO ? 0 : mejor;
}

function buscarRaiz(
  estado: EstadoPartida,
  legales: readonly Movimiento[],
  profundidad: number,
  ctx: Contexto,
  preferida: Movimiento | null,
): ResultadoIteracion {
  let mejorMovimiento: Movimiento | null = null;
  let mejorValor = -INFINITO;
  let alfa = -INFINITO;
  for (const movimiento of ordenarMovimientos(estado, legales, preferida)) {
    if (ctx.abortado) break;
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) continue;
    const valor = -negamax(resultado.estado, profundidad - 1, -INFINITO, -alfa, ctx, 1);
    if (ctx.abortado) break;
    if (valor > mejorValor) {
      mejorValor = valor;
      mejorMovimiento = movimiento;
    }
    if (valor > alfa) alfa = valor;
  }
  return {
    movimiento: mejorMovimiento,
    valor: mejorValor === -INFINITO ? 0 : mejorValor,
    completa: !ctx.abortado && mejorMovimiento !== null,
  };
}

function resultadoCancelado(ctx: Contexto, profundidad: number, tiempoMs: number): ResultadoBusqueda {
  return {
    movimiento: null,
    nodos: ctx.nodos,
    profundidad,
    tiempoMs,
    motivoFin: "cancelada",
    valor: null,
  };
}

function resultadoRespaldo(
  movimiento: Movimiento,
  ctx: Contexto,
  motivoFin: MotivoFinBusqueda,
  tiempoMs: number,
): ResultadoBusqueda {
  return {
    movimiento,
    nodos: ctx.nodos,
    profundidad: 0,
    tiempoMs,
    motivoFin,
    valor: null,
  };
}

function motivoDeAborto(ctx: Contexto): MotivoFinBusqueda {
  const motivo = ctx.motivoAborto ?? "presupuesto_nodos";
  return motivo;
}

function jugadaAleatoria(legales: readonly Movimiento[], azar: () => number): Movimiento | null {
  if (legales.length === 0) return null;
  const indice = Math.min(legales.length - 1, Math.max(0, Math.floor(azar() * legales.length)));
  return legales[indice] ?? legales[0] ?? null;
}

function buscarMatesInmediatos(
  estado: EstadoPartida,
  legales: readonly Movimiento[],
  ctx: Contexto,
): Movimiento[] | null {
  const mates: Movimiento[] = [];
  for (const movimiento of legales) {
    if (!entrarNodo(ctx)) return null;
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) continue;
    const terminacion = resultado.estado.terminacion;
    if (
      terminacion !== null &&
      terminacion.motivo === "jaque_mate" &&
      terminacion.resultado === estado.turno
    ) {
      mates.push(movimiento);
    }
  }
  return mates;
}

/**
 * Busca una jugada para el bando a mover en `estado` según `nivel`.
 * Devuelve `movimiento: null` solo en partida terminal, sin jugadas legales
 * (motivo `terminal`/`sin_jugadas`), cancelación (`cancelada`) o si no hay
 * jugada legal; con presupuesto agotado antes de completar la primera
 * iteración devuelve una jugada legal de respaldo y el motivo de presupuesto.
 */
export function buscarMovimiento(
  estado: EstadoPartida,
  nivel: NivelIa,
  opciones: OpcionesBusqueda = {},
): ResultadoBusqueda {
  const perfil: PerfilNivel = perfilDe(nivel);
  if (estado.terminacion !== null) {
    return {
      movimiento: null,
      nodos: 0,
      profundidad: 0,
      tiempoMs: 0,
      motivoFin: "terminal",
      valor: null,
    };
  }
  const legales = movimientosLegales(estado);
  if (legales.length === 0) {
    return {
      movimiento: null,
      nodos: 0,
      profundidad: 0,
      tiempoMs: 0,
      motivoFin: "sin_jugadas",
      valor: null,
    };
  }
  if (opciones.senal?.cancelado === true) {
    return {
      movimiento: null,
      nodos: 0,
      profundidad: 0,
      tiempoMs: 0,
      motivoFin: "cancelada",
      valor: null,
    };
  }

  const azar = opciones.azar ?? Math.random;
  const ahora = opciones.ahora ?? Date.now;
  const inicio = ahora();
  const ctx: Contexto = {
    nodos: 0,
    abortado: false,
    motivoAborto: null,
    presupuestoNodos: Math.max(0, Math.floor(opciones.presupuestoNodos ?? perfil.presupuestoNodos)),
    presupuestoMs: Math.max(0, opciones.presupuestoMs ?? perfil.presupuestoMs),
    inicio,
    ahora,
    senal: opciones.senal,
  };
  const tiempo = (): number => Math.max(0, ahora() - inicio);
  const respaldo = ordenarMovimientos(estado, legales, null)[0] ?? legales[0];
  if (respaldo === undefined) {
    return {
      movimiento: null,
      nodos: 0,
      profundidad: 0,
      tiempoMs: 0,
      motivoFin: "sin_jugadas",
      valor: null,
    };
  }

  if (ctx.presupuestoNodos <= 0) {
    return resultadoRespaldo(respaldo, ctx, "presupuesto_nodos", tiempo());
  }
  if (ctx.presupuestoMs <= 0) {
    return resultadoRespaldo(respaldo, ctx, "presupuesto_tiempo", tiempo());
  }

  // Decisión táctica previa: jaque mate inmediato (salvo error configurado).
  const mates = buscarMatesInmediatos(estado, legales, ctx);
  if (mates === null) {
    const motivo = motivoDeAborto(ctx);
    if (motivo === "cancelada") return resultadoCancelado(ctx, 0, tiempo());
    return resultadoRespaldo(respaldo, ctx, motivo, tiempo());
  }
  if (mates.length > 0) {
    const omite = perfil.omiteVictoria > 0 && azar() < perfil.omiteVictoria;
    if (!omite) {
      const movimiento = mates[0] ?? respaldo;
      return {
        movimiento,
        nodos: ctx.nodos,
        profundidad: 1,
        tiempoMs: tiempo(),
        motivoFin: "completada",
        valor: PUNTUACION_MATE - 1,
      };
    }
    const noMates = legales.filter((legal) => !mates.some((mate) => mismoMovimiento(legal, mate)));
    const candidatos = noMates.length > 0 ? noMates : legales;
    return {
      movimiento: jugadaAleatoria(candidatos, azar) ?? respaldo,
      nodos: ctx.nodos,
      profundidad: 0,
      tiempoMs: tiempo(),
      motivoFin: "error_deliberado",
      valor: null,
    };
  }

  // Errores controlados de niveles bajos, siempre con el azar inyectado.
  if (perfil.azar > 0 && azar() < perfil.azar) {
    return {
      movimiento: jugadaAleatoria(legales, azar) ?? respaldo,
      nodos: ctx.nodos,
      profundidad: 0,
      tiempoMs: tiempo(),
      motivoFin: "error_deliberado",
      valor: null,
    };
  }

  let mejorMovimiento = respaldo;
  let mejorValor: number | null = null;
  let profundidadCompletada = 0;
  let motivoFin: MotivoFinBusqueda = "completada";
  for (let profundidad = 1; profundidad <= perfil.profundidad; profundidad += 1) {
    const iteracion = buscarRaiz(estado, legales, profundidad, ctx, mejorMovimiento);
    if (ctx.abortado || !iteracion.completa) {
      motivoFin = motivoDeAborto(ctx);
      if (motivoFin === "cancelada") {
        return resultadoCancelado(ctx, profundidadCompletada, tiempo());
      }
      break;
    }
    if (iteracion.movimiento !== null) {
      mejorMovimiento = iteracion.movimiento;
      mejorValor = iteracion.valor;
      profundidadCompletada = profundidad;
    }
    if (iteracion.valor > UMBRAL_MATE) break;
  }

  return {
    movimiento: mejorMovimiento,
    nodos: ctx.nodos,
    profundidad: profundidadCompletada,
    tiempoMs: tiempo(),
    motivoFin,
    valor: mejorValor,
  };
}

/** Atajo: devuelve solo la jugada elegida (o `null` si no procede). */
export function elegirMovimiento(
  estado: EstadoPartida,
  nivel: NivelIa,
  opciones: OpcionesBusqueda = {},
): Movimiento | null {
  return buscarMovimiento(estado, nivel, opciones).movimiento;
}
