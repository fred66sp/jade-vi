// Evidencia reproducible de rendimiento de la IA 6×6 de Jade VI.
// Importa src/ia/index.ts y src/motor/index.ts directamente; Node 26 ejecuta .ts sin compilar.
//
// Uso:
//   node docs/evidence/ai-benchmark-6x6.mjs              (modo determinista y temporal)
//   node docs/evidence/ai-benchmark-6x6.mjs determinista (solo presupuesto de nodos)
//   node docs/evidence/ai-benchmark-6x6.mjs temporal     (solo presupuesto de tiempo del perfil)
//
// Metodología:
// - Matriz completa: 3 variantes × 3 fases × 5 niveles.
// - Semilla de azar inyectada: 2026 (azarConSemilla); el azar solo interviene en
//   niveles con errores deliberados.
// - Modo determinista: se usa el presupuesto de nodos del perfil, presupuestoMs
//   infinito y un reloj inyectado constante (`ahora: () => 0`); movimiento,
//   nodos, profundidad y motivo son reproducibles.
// - Modo temporal: se usan presupuestoNodos y presupuestoMs del perfil con el
//   reloj real del proceso; nodos, profundidad y motivo pueden variar con la
//   máquina y la carga.
// - El tiempo empleado y los nodos/s se miden siempre con el reloj de pared
//   (process.hrtime.bigint); en modo determinista la IA no consulta ese reloj.
// - Posiciones:
//   * apertura: posición inicial de cada variante (catálogo);
//   * medio juego: 20 plies legales deterministas con semilla 1 (azarConSemilla)
//     desde la posición inicial de la variante;
//   * final: FEN fijo "3rk1/6/2p3/6/3N2/4K1 w" (válido en las tres variantes).
// - No se fijan objetivos absolutos de rendimiento: se informa lo medido. Los
//   resultados describen la ejecución actual, no un compromiso de rendimiento.

import os from "node:os";
import { azarConSemilla, buscarMovimiento, NIVELES_IA, perfilDe } from "../../src/ia/index.ts";
import {
  aplicarMovimiento,
  casillaDeIndice,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  movimientosLegales,
  serializarPosicion,
} from "../../src/motor/index.ts";

const VARIANTES = ["imperial", "caballeria", "los-alamos"];
const FASES = ["apertura", "medio juego", "final"];
const SEMILLA = 2026;
const SEMILLA_MEDIO_JUEGO = 1;
const PLIES_MEDIO_JUEGO = 20;
const FEN_FINAL = "3rk1/6/2p3/6/3N2/4K1 w";

function serializarEstado(estado) {
  return serializarPosicion(estado.tablero, estado.turno);
}

function medioJuego(variante, semilla, plies) {
  const rng = azarConSemilla(semilla);
  let estado = crearEstadoInicial(variante);
  for (let ply = 0; ply < plies; ply += 1) {
    if (estado.terminacion !== null) {
      throw new Error(`Partida terminal antes de ${plies} plies (${variante})`);
    }
    const legales = movimientosLegales(estado);
    const indice = Math.min(legales.length - 1, Math.floor(rng() * legales.length));
    const elegido = legales[indice] ?? legales[0];
    if (elegido === undefined) throw new Error(`Sin jugada legal en ${variante}`);
    const aplicado = aplicarMovimiento(estado, elegido);
    if (!aplicado.ok) throw new Error(`Jugada legal rechazada: ${aplicado.motivo}`);
    estado = aplicado.estado;
  }
  return estado;
}

function estadoFinal(variante) {
  const estado = crearEstadoDesdePosicion(variante, FEN_FINAL);
  if (estado === null) throw new Error(`FEN final inválido en ${variante}: ${FEN_FINAL}`);
  return estado;
}

function formatearMovimiento(movimiento) {
  if (movimiento === null) return "—";
  const desde = casillaDeIndice(movimiento.desde) ?? `?${movimiento.desde}`;
  const hasta = casillaDeIndice(movimiento.hasta) ?? `?${movimiento.hasta}`;
  const sufijo = movimiento.promocion === null ? "" : `=${movimiento.promocion}`;
  return `${desde}-${hasta}${sufijo}`;
}

function medir(variante, fase, posicion, estado, nivel, modo) {
  const perfil = perfilDe(nivel);
  const opciones =
    modo === "determinista"
      ? {
          azar: azarConSemilla(SEMILLA),
          ahora: () => 0,
          presupuestoNodos: perfil.presupuestoNodos,
          presupuestoMs: Number.POSITIVE_INFINITY,
        }
      : {
          azar: azarConSemilla(SEMILLA),
          presupuestoNodos: perfil.presupuestoNodos,
          presupuestoMs: perfil.presupuestoMs,
        };
  const inicio = process.hrtime.bigint();
  const resultado = buscarMovimiento(estado, nivel, opciones);
  const fin = process.hrtime.bigint();
  const tiempoMs = Number(fin - inicio) / 1e6;
  const nodosPorSegundo = tiempoMs > 0 ? resultado.nodos / (tiempoMs / 1000) : 0;
  return {
    variante,
    fase,
    posicion,
    nivel,
    nodos: resultado.nodos,
    nodosPorSegundo,
    profundidad: resultado.profundidad,
    tiempoMs,
    motivoFin: resultado.motivoFin,
    jugada: formatearMovimiento(resultado.movimiento),
  };
}

function imprimirEntorno() {
  const cpu = os.cpus()[0]?.model ?? "desconocido";
  console.log("IA 6×6 de Jade VI — benchmark reproducible");
  console.log(
    `Entorno: Node ${process.version}, ${process.platform}/${process.arch}, ` +
      `${os.cpus().length} CPU, CPU ${cpu}, fecha ${new Date().toISOString()}`,
  );
  console.log(
    `Metodología: semilla ${SEMILLA}; medio juego ${PLIES_MEDIO_JUEGO} plies con semilla ` +
      `${SEMILLA_MEDIO_JUEGO}; final ${FEN_FINAL}; tiempo real con process.hrtime.bigint().`,
  );
  console.log("Posiciones por variante/fase:");
  for (const variante of VARIANTES) {
    const apertura = serializarEstado(crearEstadoInicial(variante));
    const medio = serializarEstado(medioJuego(variante, SEMILLA_MEDIO_JUEGO, PLIES_MEDIO_JUEGO));
    const final = serializarEstado(estadoFinal(variante));
    console.log(`  ${variante}: apertura=${apertura} | medio juego=${medio} | final=${final}`);
  }
}

function mostrarTitulo(modo) {
  if (modo === "determinista") {
    console.log(
      "\n== Modo determinista (presupuesto de nodos del perfil; presupuestoMs=Infinity; " +
        "reloj inyectado constante 0; movimiento/nodos/profundidad reproducibles) ==",
    );
  } else {
    console.log(
      "\n== Modo condicionado por límite temporal (presupuestoMs del perfil con reloj real; " +
        "nodos/profundidad pueden variar según máquina y carga) ==",
    );
  }
  console.log(
    [
      "variante",
      "fase",
      "nivel",
      "nodos",
      "nodos/s",
      "prof",
      "tiempo_ms",
      "motivo",
      "jugada",
      "posicion",
    ].join(" | "),
  );
}

function ejecutarModo(modo) {
  mostrarTitulo(modo);
  for (const variante of VARIANTES) {
    const estados = new Map([
      ["apertura", crearEstadoInicial(variante)],
      ["medio juego", medioJuego(variante, SEMILLA_MEDIO_JUEGO, PLIES_MEDIO_JUEGO)],
      ["final", estadoFinal(variante)],
    ]);
    for (const fase of FASES) {
      const estado = estados.get(fase);
      if (estado === undefined) throw new Error(`Fase desconocida: ${fase}`);
      const posicion = serializarEstado(estado);
      for (const nivel of NIVELES_IA) {
        const medicion = medir(variante, fase, posicion, estado, nivel, modo);
        console.log(
          [
            medicion.variante,
            medicion.fase,
            medicion.nivel,
            String(medicion.nodos),
            medicion.nodosPorSegundo.toFixed(0),
            String(medicion.profundidad),
            medicion.tiempoMs.toFixed(2),
            medicion.motivoFin,
            medicion.jugada,
            medicion.posicion,
          ].join(" | "),
        );
      }
    }
  }
}

const arg = process.argv[2] ?? "ambos";
if (!["ambos", "determinista", "temporal"].includes(arg)) {
  console.error("Uso: node docs/evidence/ai-benchmark-6x6.mjs [ambos|determinista|temporal]");
  process.exit(1);
}
imprimirEntorno();
if (arg === "ambos" || arg === "determinista") ejecutarModo("determinista");
if (arg === "ambos" || arg === "temporal") ejecutarModo("temporal");
