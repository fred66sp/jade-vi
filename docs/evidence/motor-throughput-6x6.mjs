// Evidencia reproducible de rendimiento del motor puro 6×6 de Jade VI.
// Importa src/motor/index.ts directamente; Node 26 ejecuta .ts sin compilar.
// Uso: node docs/evidence/motor-throughput-6x6.mjs
//
// Mide con calentamiento previo y mediana de rondas:
// - perft de las tres variantes (profundidad 3);
// - coste de movimientosLegales y aplicarMovimiento en apertura, medio juego y
//   final de las tres variantes.
// Posiciones: apertura = posición inicial; medio juego = partida legal
// determinista con semilla 1 tras 20 plies; final = FEN fijo indicado al final.

import {
  aplicarMovimiento,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  movimientosLegales,
  serializarTablero,
} from "../../src/motor/index.ts";

const VARIANTES = ["imperial", "caballeria", "los-alamos"];
const PROFUNDIDAD_PERFT = 3;
const RONDAS = 5;
const CALENTAMIENTO = 200;
const ITERACIONES = 1000;
const SEMILLA_MEDIO_JUEGO = 1;
const PLIES_MEDIO_JUEGO = 20;
const FEN_FINAL = "3rk1/6/2p3/6/3N2/4K1 w";

function perft(estado, profundidad) {
  if (profundidad === 0) return 1;
  const legales = movimientosLegales(estado);
  if (profundidad === 1) return legales.length;
  let total = 0;
  for (const jugada of legales) {
    const resultado = aplicarMovimiento(estado, jugada);
    if (!resultado.ok) throw new Error(`Movimiento legal rechazado: ${resultado.motivo}`);
    total += perft(resultado.estado, profundidad - 1);
  }
  return total;
}

function prng(semilla) {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function medioJuego(variante, semilla, plies) {
  const rng = prng(semilla);
  let estado = crearEstadoInicial(variante);
  for (let ply = 0; ply < plies; ply += 1) {
    if (estado.terminacion !== null) throw new Error(`Partida terminal antes de ${plies} plies: ${variante}`);
    const legales = movimientosLegales(estado);
    const elegido = legales[Math.floor(rng() * legales.length)];
    if (elegido === undefined) throw new Error(`Sin jugada legal en ${variante}`);
    const resultado = aplicarMovimiento(estado, elegido);
    if (!resultado.ok) throw new Error(`Jugada legal rechazada: ${resultado.motivo}`);
    estado = resultado.estado;
  }
  return estado;
}

function estadoDesde(variante, posicion) {
  const estado = crearEstadoDesdePosicion(variante, posicion);
  if (estado === null) throw new Error(`Posición inválida (${variante}): ${posicion}`);
  return estado;
}

function elegirJugada(estado) {
  const legales = movimientosLegales(estado);
  const jugada = legales[0];
  if (jugada === undefined) throw new Error("Posición de medición sin jugadas legales");
  return jugada;
}

function mediana(valores) {
  const ordenados = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(ordenados.length / 2);
  return ordenados[mitad] ?? 0;
}

function medirPorOp(iteraciones, operacion) {
  let acumulador = 0;
  const inicio = process.hrtime.bigint();
  for (let i = 0; i < iteraciones; i += 1) acumulador += operacion();
  const fin = process.hrtime.bigint();
  if (!Number.isFinite(acumulador)) throw new Error("Medición no finita");
  return Number(fin - inicio) / iteraciones;
}

function formatearMicrosegundos(nsPorOp) {
  return `${(nsPorOp / 1000).toFixed(2)} µs/op`;
}

const resultados = [];

console.log(`Motor Jade VI 6×6 — rendimiento (Node ${process.version})`);
console.log(`perft hasta profundidad ${PROFUNDIDAD_PERFT} (mediana de ${RONDAS} rondas):`);
for (const variante of VARIANTES) {
  const inicial = crearEstadoInicial(variante);
  perft(inicial, PROFUNDIDAD_PERFT);
  let conteos = [];
  const tiempos = [];
  for (let ronda = 0; ronda < RONDAS; ronda += 1) {
    const inicio = process.hrtime.bigint();
    const actuales = [];
    for (let profundidad = 1; profundidad <= PROFUNDIDAD_PERFT; profundidad += 1) {
      actuales.push(perft(inicial, profundidad));
    }
    const fin = process.hrtime.bigint();
    conteos = actuales;
    tiempos.push(Number(fin - inicio) / 1e6);
  }
  console.log(
    `  ${variante}: ${conteos.map((cantidad, i) => `d${i + 1}=${cantidad}`).join(" ")} — ${mediana(tiempos).toFixed(1)} ms`,
  );
}

for (const variante of VARIANTES) {
  const apertura = crearEstadoInicial(variante);
  const medio = medioJuego(variante, SEMILLA_MEDIO_JUEGO, PLIES_MEDIO_JUEGO);
  const final = estadoDesde(variante, FEN_FINAL);
  const fases = [
    ["apertura", apertura, 0],
    ["medio juego", medio, PLIES_MEDIO_JUEGO],
    ["final", final, null],
  ];
  for (const [fase, estado, plies] of fases) {
    const jugada = elegirJugada(estado);
    for (let i = 0; i < CALENTAMIENTO; i += 1) {
      movimientosLegales(estado).length;
      aplicarMovimiento(estado, jugada);
    }
    const nsMovimientosLegales = [];
    const nsAplicarMovimiento = [];
    for (let ronda = 0; ronda < RONDAS; ronda += 1) {
      nsMovimientosLegales.push(medirPorOp(ITERACIONES, () => movimientosLegales(estado).length));
      nsAplicarMovimiento.push(
        medirPorOp(ITERACIONES, () => {
          const resultado = aplicarMovimiento(estado, jugada);
          if (!resultado.ok) throw new Error(`Aplicación rechazada: ${resultado.motivo}`);
          return resultado.estado.mediosMovimientos;
        }),
      );
    }
    resultados.push({
      variante,
      fase,
      plies,
      movimientosLegales: movimientosLegales(estado).length,
      nsMovimientosLegales: mediana(nsMovimientosLegales),
      nsAplicarMovimiento: mediana(nsAplicarMovimiento),
    });
  }
}

console.log(
  `\nCoste por operación (mediana de ${RONDAS} rondas × ${ITERACIONES} ops; jugada = primera legal):`,
);
for (const resultado of resultados) {
  const detalle = resultado.plies === null ? resultado.fase : `${resultado.fase} (${resultado.plies} plies)`;
  console.log(
    `  ${resultado.variante} / ${detalle}: legales=${resultado.movimientosLegales} ` +
      `movimientosLegales=${formatearMicrosegundos(resultado.nsMovimientosLegales)} ` +
      `aplicarMovimiento=${formatearMicrosegundos(resultado.nsAplicarMovimiento)}`,
  );
}

console.log("\nPosiciones medidas:");
console.log(`  apertura: posición inicial de cada variante`);
console.log(`  medio juego: semilla ${SEMILLA_MEDIO_JUEGO}, ${PLIES_MEDIO_JUEGO} plies`);
console.log(`  final: ${FEN_FINAL}`);
for (const variante of VARIANTES) {
  const estado = estadoDesde(variante, FEN_FINAL);
  console.log(`  final ${variante}: ${serializarTablero(estado.tablero)}`);
}
