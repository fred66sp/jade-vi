// Evidencia exploratoria reproducible de enfrentamientos IA vs IA 6×6 de Jade VI.
// Importa src/ia/index.ts y src/motor/index.ts; Node 26 ejecuta .ts sin compilar.
//
// Uso: node docs/evidence/ai-pilot-6x6.mjs
//
// Diseño (fase exploratoria, muestra mínima; no confirma equilibrio ni superioridad):
// - Tres variantes × tres emparejamientos × dos orientaciones de color = 18 partidas.
// - Emparejamientos: facil_vs_normal, normal_vs_dificil y facil_vs_dificil.
// - Para cada variante y emparejamiento se juega dos veces con la MISMA semilla y
//   la misma posición inicial, intercambiando qué nivel lleva blancas y negras.
//   Semilla determinista: 2026 + 10 * índiceVariante + índiceEmparejamiento.
// - Presupuesto comparable de pilotaje: todos los niveles usan el mismo override
//   presupuestoNodos=800 por jugada, presupuestoMs=Infinity y reloj inyectado
//   constante (`ahora: () => 0`) con azarConSemilla(semilla). Así el pilotaje es
//   ligero y determinista; los perfiles conservan su profundidad, ordenación y
//   probabilidades de error, pero no su presupuesto de nodos/tiempo de producción.
// - Límite experimental: 120 plies por partida. Si se alcanza sin terminación del
//   motor, la partida se marca interrumpida y NO cuenta como tablas reglamentarias.
// - Cada jugada propuesta se valida con movimientosLegales y aplicarMovimiento.
// - Heurísticas de anomalía (solo diagnóstico, no reglamentarias):
//   partida_corta (< 6 plies), partida_larga (>= 100 plies) y bucle_repeticion
//   (posición repetida en partida interrumpida o triple repetición alcanzada).
// - Tiempo de jugada p95 con percentil de rango más cercano; mediana convencional.
// - Si hay ilegalidades, excepciones o jugadas nulas, se reportan y el script sale
//   con código 1.

import os from "node:os";
import { azarConSemilla, buscarMovimiento, NIVELES_IA, perfilDe } from "../../src/ia/index.ts";
import {
  aplicarMovimiento,
  casillaDeIndice,
  clavePosicion,
  crearEstadoInicial,
  movimientosLegales,
} from "../../src/motor/index.ts";

const VARIANTES = ["imperial", "caballeria", "los-alamos"];
const EMPAREJAMIENTOS = [
  { id: "facil_vs_normal", a: "facil", b: "normal" },
  { id: "normal_vs_dificil", a: "normal", b: "dificil" },
  { id: "facil_vs_dificil", a: "facil", b: "dificil" },
];
const SEMILLA_BASE = 2026;
const PRESUPUESTO_NODOS_PILOTO = 800;
const LIMITE_PLIES = 120;
const UMBRAL_PARTIDA_CORTA = 6;
const UMBRAL_PARTIDA_LARGA = 100;

function semillaDe(indiceVariante, indiceEmparejamiento) {
  return SEMILLA_BASE + indiceVariante * 10 + indiceEmparejamiento;
}

function mismoMovimiento(a, b) {
  return a.desde === b.desde && a.hasta === b.hasta && a.promocion === b.promocion;
}

function formatearMovimiento(movimiento) {
  if (movimiento === null) return "—";
  const desde = casillaDeIndice(movimiento.desde) ?? `?${movimiento.desde}`;
  const hasta = casillaDeIndice(movimiento.hasta) ?? `?${movimiento.hasta}`;
  const sufijo = movimiento.promocion === null ? "" : `=${movimiento.promocion}`;
  return `${desde}-${hasta}${sufijo}`;
}

function mediana(valores) {
  if (valores.length === 0) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(ordenados.length / 2);
  if (ordenados.length % 2 === 0) {
    return ((ordenados[mitad - 1] ?? 0) + (ordenados[mitad] ?? 0)) / 2;
  }
  return ordenados[mitad] ?? 0;
}

function percentil(valores, p) {
  if (valores.length === 0) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const indice = Math.max(0, Math.min(ordenados.length - 1, Math.ceil(p * ordenados.length) - 1));
  return ordenados[indice] ?? 0;
}

function jugarPartida(variante, emparejamiento, nivelBlancas, nivelNegras, semilla) {
  let estado = crearEstadoInicial(variante);
  const rng = azarConSemilla(semilla);
  const tiemposJugada = [];
  const anomalias = [];
  const apariciones = new Map();
  apariciones.set(clavePosicion(estado.tablero, estado.turno), 1);
  let nodos = 0;
  let plies = 0;
  let jugadaInicial = null;
  let erroresDeliberados = 0;
  let ilegal = false;
  let excepcion = false;
  let sinJugada = false;

  const inicio = process.hrtime.bigint();
  try {
    while (estado.terminacion === null && plies < LIMITE_PLIES) {
      const nivel = estado.turno === "blancas" ? nivelBlancas : nivelNegras;
      const t0 = process.hrtime.bigint();
      const resultado = buscarMovimiento(estado, nivel, {
        azar: rng,
        ahora: () => 0,
        presupuestoNodos: PRESUPUESTO_NODOS_PILOTO,
        presupuestoMs: Number.POSITIVE_INFINITY,
      });
      const t1 = process.hrtime.bigint();
      tiemposJugada.push(Number(t1 - t0) / 1e6);
      nodos += resultado.nodos;
      if (resultado.motivoFin === "error_deliberado") erroresDeliberados += 1;

      const movimiento = resultado.movimiento;
      if (movimiento === null) {
        anomalias.push(`sin_jugada:${resultado.motivoFin}`);
        sinJugada = true;
        break;
      }
      const legales = movimientosLegales(estado);
      if (!legales.some((legal) => mismoMovimiento(legal, movimiento))) {
        anomalias.push("ilegalidad:fuera_de_legales");
        ilegal = true;
        break;
      }
      const aplicado = aplicarMovimiento(estado, movimiento);
      if (!aplicado.ok) {
        anomalias.push(`ilegalidad:${aplicado.motivo}`);
        ilegal = true;
        break;
      }
      if (plies === 0) jugadaInicial = formatearMovimiento(movimiento);
      estado = aplicado.estado;
      plies += 1;
      const clave = clavePosicion(estado.tablero, estado.turno);
      apariciones.set(clave, (apariciones.get(clave) ?? 0) + 1);
    }
  } catch (error) {
    anomalias.push(`excepcion:${error instanceof Error ? error.message : String(error)}`);
    excepcion = true;
  }
  const fin = process.hrtime.bigint();
  const duracionMs = Number(fin - inicio) / 1e6;

  const reglamentaria = estado.terminacion !== null && !ilegal && !excepcion && !sinJugada;
  const resultado = reglamentaria ? estado.terminacion.resultado : "interrumpida";
  let motivo;
  if (reglamentaria) {
    motivo = estado.terminacion.motivo;
  } else if (ilegal || excepcion || sinJugada) {
    motivo = "abortada_por_anomalia";
  } else {
    motivo = "limite_experimental_plies";
  }

  let maxApariciones = 1;
  for (const cantidad of apariciones.values()) {
    if (cantidad > maxApariciones) maxApariciones = cantidad;
  }
  if (plies >= UMBRAL_PARTIDA_LARGA) anomalias.push("partida_larga");
  if (plies > 0 && plies < UMBRAL_PARTIDA_CORTA) anomalias.push("partida_corta");
  if (maxApariciones >= 3 || (!reglamentaria && maxApariciones >= 2)) {
    anomalias.push("bucle_repeticion");
  }

  const nodosPorSegundo = duracionMs > 0 ? nodos / (duracionMs / 1000) : 0;
  return {
    variante,
    emparejamiento: emparejamiento.id,
    semilla,
    nivel_blancas: nivelBlancas,
    nivel_negras: nivelNegras,
    resultado,
    motivo,
    reglamentaria,
    plies,
    duracionMs,
    nodos,
    nodosPorSegundo,
    tiempoJugadaMedianaMs: mediana(tiemposJugada),
    tiempoJugadaP95Ms: percentil(tiemposJugada, 0.95),
    tiempoJugadaMaxMs: Math.max(0, ...tiemposJugada),
    jugadaInicial: jugadaInicial ?? "—",
    erroresDeliberados,
    anomalias: [...new Set(anomalias)],
    tiemposJugada,
    ilegal,
    excepcion,
    sinJugada,
  };
}

function contarMotivos(registros) {
  const conteos = new Map();
  for (const registro of registros) {
    conteos.set(registro.motivo, (conteos.get(registro.motivo) ?? 0) + 1);
  }
  return [...conteos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([motivo, cantidad]) => `${motivo}=${cantidad}`)
    .join(", ");
}

function contarAnomalias(registros) {
  const conteos = new Map();
  for (const registro of registros) {
    for (const anomalia of registro.anomalias) {
      const clave = anomalia.split(":")[0] ?? anomalia;
      conteos.set(clave, (conteos.get(clave) ?? 0) + 1);
    }
  }
  if (conteos.size === 0) return "ninguna";
  return [...conteos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([anomalia, cantidad]) => `${anomalia}=${cantidad}`)
    .join(", ");
}

function resumirGrupo(registros) {
  const reglamentarias = registros.filter((registro) => registro.reglamentaria);
  const interrumpidas = registros.length - reglamentarias.length;
  const blancas = reglamentarias.filter((registro) => registro.resultado === "blancas").length;
  const negras = reglamentarias.filter((registro) => registro.resultado === "negras").length;
  const tablas = reglamentarias.filter((registro) => registro.resultado === "tablas").length;
  const tiempos = registros.flatMap((registro) => registro.tiemposJugada);
  const plies = registros.map((registro) => registro.plies);
  const duraciones = registros.map((registro) => registro.duracionMs);
  const nodosPorSegundo = registros.map((registro) => registro.nodosPorSegundo).filter((valor) => valor > 0);
  const primeras = new Set(registros.map((registro) => registro.jugadaInicial));
  const errores = registros.reduce((total, registro) => total + registro.erroresDeliberados, 0);
  const totalPlies = registros.reduce((total, registro) => total + registro.plies, 0);
  return {
    partidas: registros.length,
    reglamentarias: reglamentarias.length,
    interrumpidas,
    blancas,
    negras,
    tablas,
    motivos: contarMotivos(reglamentarias),
    motivosInterrupcion: contarMotivos(registros.filter((registro) => !registro.reglamentaria)),
    pliesMediana: mediana(plies),
    duracionMedianaMs: mediana(duraciones),
    jugadasInicialesDistintas: primeras.size,
    nodosPorSegundoMediana: mediana(nodosPorSegundo),
    tiempoJugadaP95Ms: percentil(tiempos, 0.95),
    erroresDeliberados: errores,
    tasaError: totalPlies > 0 ? errores / totalPlies : 0,
    anomalias: contarAnomalias(registros),
  };
}

function formatearPerfiles() {
  return NIVELES_IA.map((nivel) => {
    const perfil = perfilDe(nivel);
    return `${nivel}: prof=${perfil.profundidad} azar=${perfil.azar} omiteVictoria=${perfil.omiteVictoria}`;
  }).join(" | ");
}

function imprimirCabecera() {
  const cpu = os.cpus()[0]?.model ?? "desconocido";
  console.log("Jade VI 6×6 — pilotaje exploratorio IA vs IA");
  console.log(
    `Entorno: Node ${process.version}, ${process.platform}/${process.arch}, ` +
      `${os.cpus().length} CPU, CPU ${cpu}, fecha ${new Date().toISOString()}`,
  );
  console.log(
    `Diseño: ${VARIANTES.length} variantes × ${EMPAREJAMIENTOS.length} emparejamientos × ` +
      `2 orientaciones de color = ${VARIANTES.length * EMPAREJAMIENTOS.length * 2} partidas; ` +
      `semilla = ${SEMILLA_BASE} + 10·índiceVariante + índiceEmparejamiento (misma semilla y ` +
      "posición inicial en cada par de colores).",
  );
  console.log(
    `Override comparable de pilotaje: presupuestoNodos=${PRESUPUESTO_NODOS_PILOTO}, ` +
      "presupuestoMs=Infinity, reloj inyectado=0, azar inyectado por semilla; " +
      `límite experimental=${LIMITE_PLIES} plies.`,
  );
  console.log(`Perfiles usados (sin override de profundidad/error): ${formatearPerfiles()}`);
}

function imprimirPartidas(partidas) {
  console.log("\nPartidas:");
  const cabecera = [
    "#",
    "variante",
    "emparejamiento",
    "semilla",
    "blancas",
    "negras",
    "resultado",
    "motivo",
    "plies",
    "dur_ms",
    "nodos",
    "nodos/s",
    "t_med_ms",
    "p95_ms",
    "jugada_inicial",
    "err_delib",
    "anomalias",
  ].join(" | ");
  console.log(cabecera);
  partidas.forEach((partida, indice) => {
    console.log(
      [
        String(indice + 1),
        partida.variante,
        partida.emparejamiento,
        String(partida.semilla),
        partida.nivel_blancas,
        partida.nivel_negras,
        partida.resultado,
        partida.motivo,
        String(partida.plies),
        partida.duracionMs.toFixed(2),
        String(partida.nodos),
        partida.nodosPorSegundo.toFixed(0),
        partida.tiempoJugadaMedianaMs.toFixed(3),
        partida.tiempoJugadaP95Ms.toFixed(3),
        partida.jugadaInicial,
        String(partida.erroresDeliberados),
        partida.anomalias.length === 0 ? "ninguna" : partida.anomalias.join(","),
      ].join(" | "),
    );
  });
}

function imprimirResumen(partidas) {
  console.log("\nResumen por variante y emparejamiento (reglamentarias / interrumpidas separadas):");
  console.log(
    [
      "variante",
      "emparejamiento",
      "partidas",
      "reglamentarias",
      "interrumpidas",
      "blancas",
      "negras",
      "tablas",
      "motivos_reglamentarios",
      "motivos_interrupcion",
      "plies_med",
      "dur_ms_med",
      "jugadas_iniciales_distintas",
      "nodos/s_med",
      "p95_ms",
      "err_delib",
      "anomalias",
    ].join(" | "),
  );
  for (const variante of VARIANTES) {
    for (const emparejamiento of EMPAREJAMIENTOS) {
      const grupo = partidas.filter(
        (partida) => partida.variante === variante && partida.emparejamiento === emparejamiento.id,
      );
      const resumen = resumirGrupo(grupo);
      console.log(
        [
          variante,
          emparejamiento.id,
          String(resumen.partidas),
          String(resumen.reglamentarias),
          String(resumen.interrumpidas),
          String(resumen.blancas),
          String(resumen.negras),
          String(resumen.tablas),
          resumen.motivos || "—",
          resumen.motivosInterrupcion || "—",
          resumen.pliesMediana.toFixed(1),
          resumen.duracionMedianaMs.toFixed(1),
          String(resumen.jugadasInicialesDistintas),
          resumen.nodosPorSegundoMediana.toFixed(0),
          resumen.tiempoJugadaP95Ms.toFixed(3),
          `${resumen.erroresDeliberados} (${(resumen.tasaError * 100).toFixed(1)}%)`,
          resumen.anomalias,
        ].join(" | "),
      );
    }
  }

  const global = resumirGrupo(partidas);
  console.log("\nGlobal:");
  console.log(
    `  partidas=${global.partidas}, reglamentarias=${global.reglamentarias}, ` +
      `interrumpidas=${global.interrumpidas}, blancas=${global.blancas}, negras=${global.negras}, ` +
      `tablas=${global.tablas}`,
  );
  console.log(
    `  motivos_reglamentarios: ${global.motivos || "—"} | ` +
      `motivos_interrupcion: ${global.motivosInterrupcion || "—"}`,
  );
  console.log(
    `  duracion_mediana_ms=${global.duracionMedianaMs.toFixed(1)}, ` +
      `plies_mediana=${global.pliesMediana.toFixed(1)}, ` +
      `nodos/s_mediana=${global.nodosPorSegundoMediana.toFixed(0)}, ` +
      `p95_jugada_ms=${global.tiempoJugadaP95Ms.toFixed(3)}`,
  );
  console.log(
    `  errores_deliberados=${global.erroresDeliberados} ` +
      `(${(global.tasaError * 100).toFixed(1)}% de plies), anomalias: ${global.anomalias}`,
  );
  const ilegalidades = partidas.filter((partida) => partida.ilegal || partida.sinJugada).length;
  const excepciones = partidas.filter((partida) => partida.excepcion).length;
  console.log(`  ilegalidades o jugadas nulas: ${ilegalidades}; excepciones: ${excepciones}`);
}

function main() {
  imprimirCabecera();
  const partidas = [];
  for (let iVariante = 0; iVariante < VARIANTES.length; iVariante += 1) {
    const variante = VARIANTES[iVariante];
    for (let iEmp = 0; iEmp < EMPAREJAMIENTOS.length; iEmp += 1) {
      const emparejamiento = EMPAREJAMIENTOS[iEmp];
      const semilla = semillaDe(iVariante, iEmp);
      partidas.push(jugarPartida(variante, emparejamiento, emparejamiento.a, emparejamiento.b, semilla));
      partidas.push(jugarPartida(variante, emparejamiento, emparejamiento.b, emparejamiento.a, semilla));
    }
  }
  imprimirPartidas(partidas);
  imprimirResumen(partidas);
  console.log(
    "\nFase exploratoria: 18 partidas emparejadas y estadísticamente dependientes no permiten " +
      "afirmar equilibrio de variantes ni superioridad de niveles. Las partidas interrumpidas por " +
      "límite experimental no son tablas reglamentarias.",
  );
  const fallos = partidas.filter((partida) => partida.ilegal || partida.excepcion || partida.sinJugada);
  if (fallos.length > 0) process.exitCode = 1;
}

main();
