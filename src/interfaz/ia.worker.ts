/**
 * Web Worker de la IA rival de Jade VI: valida la petición en la frontera,
 * ejecuta la búsqueda 6×6 con azar con semilla y responde resultado o error
 * sin tumbar el worker.
 */
import {
  azarConSemilla,
  buscarMovimiento,
  esNivelIa,
  type NivelIa,
  type OpcionesBusqueda,
  type ResultadoBusqueda,
} from "../ia/index.ts";
import { type EstadoPartida, validarEstadoExterno } from "../motor/index.ts";
import type { RespuestaIa } from "./ia-gestor.ts";

interface AlcanceWorker {
  onmessage: ((evento: { readonly data: unknown }) => void) | null;
  postMessage(mensaje: RespuestaIa): void;
}

const alcance = self as unknown as AlcanceWorker;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

function esNumero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor);
}

function leerPresupuesto(valor: unknown, nombre: string): number | undefined {
  if (valor === undefined) return undefined;
  if (!esNumero(valor)) throw new Error(`${nombre} inválido`);
  return valor;
}

function ejecutarBusqueda(
  estado: EstadoPartida,
  nivel: NivelIa,
  semilla: number,
  presupuestoNodos: number | undefined,
  presupuestoMs: number | undefined,
): ResultadoBusqueda {
  const opciones: OpcionesBusqueda = {
    azar: azarConSemilla(semilla),
    ahora: Date.now,
    ...(presupuestoNodos !== undefined ? { presupuestoNodos } : {}),
    ...(presupuestoMs !== undefined ? { presupuestoMs } : {}),
  };
  return buscarMovimiento(estado, nivel, opciones);
}

function atenderMensaje(datos: unknown): void {
  if (!esObjeto(datos) || datos.tipo !== "buscar") return;
  const id = datos.id;
  if (typeof id !== "number" || !Number.isInteger(id)) return;
  try {
    const nivel = datos.nivel;
    if (!esNivelIa(nivel)) throw new Error("Nivel inválido");
    const estado = validarEstadoExterno(datos.estado);
    if (estado === null) throw new Error("Estado inválido");
    const semilla = datos.semilla;
    if (!esNumero(semilla)) throw new Error("Semilla inválida");
    const presupuestoNodos = leerPresupuesto(datos.presupuestoNodos, "Presupuesto de nodos");
    const presupuestoMs = leerPresupuesto(datos.presupuestoMs, "Presupuesto de tiempo");
    const resultado = ejecutarBusqueda(estado, nivel, semilla, presupuestoNodos, presupuestoMs);
    alcance.postMessage({ tipo: "resultado", id, resultado });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    alcance.postMessage({ tipo: "error", id, mensaje });
  }
}

alcance.onmessage = (evento) => {
  atenderMensaje(evento.data);
};
