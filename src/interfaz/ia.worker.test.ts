/**
 * Pruebas de integración del worker real de la IA 6×6 con node:worker_threads:
 * un adaptador mínimo expone `self` con postMessage/onmessage y carga el
 * ia.worker.ts real (Node ejecuta TypeScript directamente). Demuestra una
 * búsqueda normal, una búsqueda intensiva cancelada por terminación y un estado
 * inválido respondido como error.
 */
import { describe, expect, it } from "vitest";
import type { ResultadoBusqueda } from "../ia/index.ts";
import {
  aplicarMovimiento,
  crearEstadoInicial,
  type EstadoPartida,
  type Movimiento,
  movimientosLegales,
} from "../motor/index.ts";
import { crearGestorIa, type FuenteIa, type RespuestaIa } from "./ia-gestor.ts";

interface HiloWorker {
  on(evento: "message", escucha: (mensaje: unknown) => void): HiloWorker;
  on(evento: "error", escucha: (error: Error) => void): HiloWorker;
  postMessage(mensaje: unknown): void;
  terminate(): Promise<number>;
}

interface ModuloWorkerThreads {
  Worker: new (codigo: string, opciones: { eval: boolean; workerData: { modulo: string } }) => HiloWorker;
}

// Node no incluye @types/node en este proyecto; se accede al módulo integrado tipado.
function cargarWorkerThreads(): ModuloWorkerThreads {
  const proceso = (
    globalThis as unknown as {
      process: { getBuiltinModule(id: string): unknown };
    }
  ).process;
  return proceso.getBuiltinModule("node:worker_threads") as ModuloWorkerThreads;
}

// Adaptador mínimo de Web Worker sobre worker_threads: define `self`, encola
// mensajes hasta que el módulo instala onmessage, avisa de la carga y reenvía
// las respuestas del worker real.
const CODIGO_ADAPTADOR = `
(async () => {
  const { parentPort, workerData } = await import("node:worker_threads");
  const pendientes = [];
  const alcance = {
    onmessage: null,
    postMessage(mensaje) {
      parentPort.postMessage(mensaje);
    },
  };
  globalThis.self = alcance;
  parentPort.on("message", (data) => {
    if (alcance.onmessage) alcance.onmessage({ data });
    else pendientes.push(data);
  });
  try {
    await import(workerData.modulo);
  } catch (error) {
    parentPort.postMessage({
      tipo: "error_carga",
      mensaje: error && error.message ? error.message : String(error),
    });
    return;
  }
  parentPort.postMessage({ tipo: "listo" });
  while (pendientes.length > 0) {
    const data = pendientes.shift();
    if (alcance.onmessage) alcance.onmessage({ data });
  }
})();
`;

interface FuenteWorkerReal {
  readonly fuente: FuenteIa;
  readonly mensajes: RespuestaIa[];
  readonly listo: Promise<void>;
  terminada(): boolean;
  esperarFin(): Promise<number>;
}

function crearFuenteWorkerReal(): FuenteWorkerReal {
  const { Worker } = cargarWorkerThreads();
  const modulo = new URL("./ia.worker.ts", import.meta.url).href;
  const hilo = new Worker(CODIGO_ADAPTADOR, { eval: true, workerData: { modulo } });
  const mensajes: RespuestaIa[] = [];
  let terminada = false;
  let fin: Promise<number> | null = null;
  let resolverListo: (() => void) | null = null;
  let rechazarListo: ((error: Error) => void) | null = null;
  const listo = new Promise<void>((resolver, rechazar) => {
    resolverListo = resolver;
    rechazarListo = rechazar;
  });
  const fuente: FuenteIa = {
    onmessage: null,
    onerror: null,
    postMessage(peticion) {
      hilo.postMessage(peticion);
    },
    terminate() {
      if (terminada) return;
      terminada = true;
      fin = hilo.terminate();
    },
  };
  hilo.on("message", (dato) => {
    if (typeof dato === "object" && dato !== null && "tipo" in dato) {
      if (dato.tipo === "listo") {
        resolverListo?.();
        return;
      }
      if (dato.tipo === "error_carga") {
        const detalle = "mensaje" in dato ? String(dato.mensaje) : "error de carga";
        rechazarListo?.(new Error(detalle));
        return;
      }
    }
    const respuesta = dato as RespuestaIa;
    mensajes.push(respuesta);
    fuente.onmessage?.({ data: respuesta });
  });
  hilo.on("error", (error) => {
    rechazarListo?.(error);
    fuente.onerror?.(error);
  });
  return {
    fuente,
    mensajes,
    listo,
    terminada: () => terminada,
    esperarFin: () => fin ?? hilo.terminate(),
  };
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, ms);
  });
}

function mismoMovimiento(a: Movimiento, b: Movimiento): boolean {
  return a.desde === b.desde && a.hasta === b.hasta && a.promocion === b.promocion;
}

// Secuencia legal desde la posición inicial que alcanza una posición compleja
// (19 jugadas legales, búsqueda experta de cientos de milisegundos).
const HISTORIAL_INTENSIVO: readonly Movimiento[] = [
  { desde: 1, hasta: 12, promocion: null },
  { desde: 31, hasta: 20, promocion: null },
  { desde: 0, hasta: 1, promocion: null },
  { desde: 29, hasta: 23, promocion: null },
  { desde: 7, hasta: 13, promocion: null },
  { desde: 24, hasta: 18, promocion: null },
  { desde: 13, hasta: 19, promocion: null },
  { desde: 27, hasta: 21, promocion: null },
  { desde: 1, hasta: 7, promocion: null },
  { desde: 32, hasta: 17, promocion: null },
  { desde: 8, hasta: 14, promocion: null },
  { desde: 21, hasta: 15, promocion: null },
  { desde: 3, hasta: 13, promocion: null },
  { desde: 26, hasta: 19, promocion: null },
  { desde: 10, hasta: 16, promocion: null },
  { desde: 28, hasta: 22, promocion: null },
  { desde: 13, hasta: 8, promocion: null },
  { desde: 19, hasta: 14, promocion: null },
  { desde: 12, hasta: 1, promocion: null },
];

function estadoIntensivo(): EstadoPartida {
  let estado = crearEstadoInicial();
  for (const movimiento of HISTORIAL_INTENSIVO) {
    const aplicado = aplicarMovimiento(estado, movimiento);
    if (!aplicado.ok) throw new Error(`jugada de preparación ilegal: ${aplicado.motivo}`);
    estado = aplicado.estado;
  }
  return estado;
}

async function cerrarGestor(
  gestor: ReturnType<typeof crearGestorIa>,
  fuentes: readonly FuenteWorkerReal[],
): Promise<void> {
  gestor.terminar();
  await Promise.all(fuentes.map((fuente) => fuente.esperarFin()));
}

describe("worker real de la IA 6×6", () => {
  it("una búsqueda normal devuelve una jugada legal dentro del presupuesto reenviado", async () => {
    const fuentes: FuenteWorkerReal[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteWorkerReal();
      fuentes.push(fuente);
      return fuente.fuente;
    });
    try {
      const estado = crearEstadoInicial();
      const presupuestoNodos = 250;
      const pendiente = gestor.pedir(estado, "normal", {
        semilla: 42,
        presupuestoNodos,
        presupuestoMs: 5_000,
      });
      await fuentes[0]?.listo;
      const resultado = await pendiente;
      expect(resultado).not.toBeNull();
      if (resultado === null) return;
      expect(resultado.nodos).toBeGreaterThan(0);
      expect(resultado.nodos).toBeLessThanOrEqual(presupuestoNodos);
      expect(resultado.movimiento).not.toBeNull();
      const movimiento = resultado.movimiento;
      if (movimiento === null) return;
      const legales = movimientosLegales(estado);
      expect(legales.some((legal) => mismoMovimiento(legal, movimiento))).toBe(true);
      const aplicado = aplicarMovimiento(estado, movimiento);
      expect(aplicado.ok).toBe(true);
    } finally {
      await cerrarGestor(gestor, fuentes);
    }
  }, 15_000);

  it("cancelar termina el worker durante una búsqueda intensiva y no aplica respuestas tardías", async () => {
    const fuentes: FuenteWorkerReal[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteWorkerReal();
      fuentes.push(fuente);
      return fuente.fuente;
    });
    try {
      const estado = estadoIntensivo();
      let asentada = false;
      const pendiente = gestor.pedir(estado, "experto", {
        semilla: 123,
        presupuestoNodos: 10_000_000,
        presupuestoMs: 15_000,
      });
      void pendiente.then(() => {
        asentada = true;
      });
      const fuente = fuentes[0];
      expect(fuente).toBeDefined();
      if (fuente === undefined) return;
      await fuente.listo;
      await esperar(50);
      // Evidencia de búsqueda en curso: sin respuesta y worker aún vivo.
      expect(asentada).toBe(false);
      expect(fuente.mensajes).toHaveLength(0);
      expect(fuente.terminada()).toBe(false);
      const inicio = performance.now();
      gestor.cancelar();
      const resultado = await pendiente;
      const cancelacionMs = performance.now() - inicio;
      expect(resultado).toBeNull();
      expect(fuente.terminada()).toBe(true);
      expect(cancelacionMs).toBeLessThan(500);
      await fuente.esperarFin();
      await esperar(100);
      expect(fuente.mensajes).toHaveLength(0);
      expect(asentada).toBe(true);
    } finally {
      await cerrarGestor(gestor, fuentes);
    }
  }, 15_000);

  it("un estado inválido produce respuesta de error que el gestor resuelve null y se recupera", async () => {
    const fuentes: FuenteWorkerReal[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteWorkerReal();
      fuentes.push(fuente);
      return fuente.fuente;
    });
    try {
      const invalido: EstadoPartida = { ...crearEstadoInicial(), mediosMovimientos: 99 };
      const resultadoInvalido = await gestor.pedir(invalido, "normal");
      expect(resultadoInvalido).toBeNull();
      const fuenteError = fuentes[0];
      expect(fuenteError?.mensajes).toHaveLength(1);
      const respuesta = fuenteError?.mensajes[0];
      expect(respuesta?.tipo).toBe("error");
      expect(respuesta?.id).toBe(1);
      if (respuesta?.tipo === "error") {
        expect(typeof respuesta.mensaje).toBe("string");
        expect(respuesta.mensaje.length).toBeGreaterThan(0);
      }
      expect(fuenteError?.terminada()).toBe(true);
      const recuperado: ResultadoBusqueda | null = await gestor.pedir(crearEstadoInicial(), "principiante", {
        semilla: 7,
        presupuestoNodos: 100,
        presupuestoMs: 1_000,
      });
      expect(recuperado).not.toBeNull();
      expect(recuperado?.movimiento).not.toBeNull();
    } finally {
      await cerrarGestor(gestor, fuentes);
    }
  }, 15_000);

  it("valida nivel y semilla inválidos en la frontera del worker y se recupera", async () => {
    const fuentes: FuenteWorkerReal[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteWorkerReal();
      fuentes.push(fuente);
      return fuente.fuente;
    });
    try {
      const nivelInvalido = await gestor.pedir(crearEstadoInicial(), "desconocido" as never);
      expect(nivelInvalido).toBeNull();
      const fuenteNivel = fuentes[0];
      expect(fuenteNivel?.mensajes[0]?.tipo).toBe("error");
      expect(fuenteNivel?.terminada()).toBe(true);

      const semillaInvalida = await gestor.pedir(crearEstadoInicial(), "normal", {
        semilla: "x" as never,
      });
      expect(semillaInvalida).toBeNull();
      const fuenteSemilla = fuentes[1];
      expect(fuenteSemilla?.mensajes[0]?.tipo).toBe("error");
      expect(fuenteSemilla?.terminada()).toBe(true);

      const valido = await gestor.pedir(crearEstadoInicial(), "principiante", {
        semilla: 9,
        presupuestoNodos: 100,
        presupuestoMs: 1_000,
      });
      expect(valido?.movimiento).not.toBeNull();
    } finally {
      await cerrarGestor(gestor, fuentes);
    }
  }, 15_000);
});
