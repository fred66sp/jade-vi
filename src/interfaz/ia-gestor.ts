/**
 * Gestor de peticiones de la IA rival de Jade VI (docs/ia.md §5): ejecuta el
 * cálculo en una fuente aislada (Web Worker), asigna un identificador
 * creciente e inequívoco a cada petición, descarta respuestas obsoletas y
 * cancela terminando la fuente en lugar de esperar a que un worker ocupado
 * lea un mensaje cooperativo.
 */
import type { MotivoFinBusqueda, NivelIa, ResultadoBusqueda } from "../ia/index.ts";
import type { EstadoPartida, Movimiento } from "../motor/index.ts";

export interface OpcionesPeticionIa {
  /** Semilla del azar inyectado; por defecto se usa el id de la petición. */
  readonly semilla?: number;
  readonly presupuestoNodos?: number;
  readonly presupuestoMs?: number;
}

export interface PeticionIa {
  readonly tipo: "buscar";
  readonly id: number;
  readonly estado: EstadoPartida;
  readonly nivel: NivelIa;
  readonly semilla: number;
  readonly presupuestoNodos?: number;
  readonly presupuestoMs?: number;
}

export type RespuestaIa =
  | { readonly tipo: "resultado"; readonly id: number; readonly resultado: ResultadoBusqueda }
  | { readonly tipo: "error"; readonly id: number; readonly mensaje: string };

/** Fuente mínima de cálculo: un Web Worker real o un doble de prueba. */
export interface FuenteIa {
  postMessage(peticion: PeticionIa): void;
  onmessage: ((evento: { readonly data: RespuestaIa }) => void) | null;
  /** Notificación de fallo de la fuente (carga o crash del worker); opcional en dobles. */
  onerror?: ((error: unknown) => void) | null;
  terminate(): void;
}

export interface GestorIa {
  pedir(
    estado: EstadoPartida,
    nivel: NivelIa,
    opciones?: OpcionesPeticionIa,
  ): Promise<ResultadoBusqueda | null>;
  cancelar(): void;
  terminar(): void;
}

interface Pendiente {
  readonly id: number;
  readonly resolver: (resultado: ResultadoBusqueda | null) => void;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

function esNumero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor);
}

function esMovimientoIa(valor: unknown): valor is Movimiento | null {
  if (valor === null) return true;
  if (!esObjeto(valor)) return false;
  if (!esNumero(valor.desde) || !esNumero(valor.hasta)) return false;
  const promocion: unknown = valor.promocion;
  return (
    promocion === null || promocion === "Q" || promocion === "R" || promocion === "B" || promocion === "N"
  );
}

const MOTIVOS_FIN = [
  "completada",
  "presupuesto_nodos",
  "presupuesto_tiempo",
  "cancelada",
  "terminal",
  "sin_jugadas",
  "error_deliberado",
] as const satisfies readonly MotivoFinBusqueda[];

function esResultadoBusqueda(valor: unknown): valor is ResultadoBusqueda {
  if (!esObjeto(valor)) return false;
  if (!esMovimientoIa(valor.movimiento)) return false;
  if (!esNumero(valor.nodos) || !esNumero(valor.profundidad) || !esNumero(valor.tiempoMs)) {
    return false;
  }
  if (typeof valor.motivoFin !== "string" || !MOTIVOS_FIN.some((motivo) => motivo === valor.motivoFin)) {
    return false;
  }
  return valor.valor === null || esNumero(valor.valor);
}

/** Copia plana explícita: el estado puede ser un proxy reactivo de Vue y no
 *  debe compartirse con el worker ni pasarse directamente a structuredClone. */
function clonarEstadoPlano(estado: EstadoPartida): EstadoPartida {
  const tablero = estado.tablero.map((celda) =>
    celda === null ? null : { tipo: celda.tipo, bando: celda.bando },
  );
  const historial = estado.historial.map((movimiento) => ({
    desde: movimiento.desde,
    hasta: movimiento.hasta,
    promocion: movimiento.promocion,
  }));
  return {
    variante: estado.variante,
    tablero,
    turno: estado.turno,
    mediosMovimientos: estado.mediosMovimientos,
    apariciones: { ...estado.apariciones },
    historial,
    terminacion:
      estado.terminacion === null
        ? null
        : { resultado: estado.terminacion.resultado, motivo: estado.terminacion.motivo },
  };
}

export function crearGestorIa(crearFuente: () => FuenteIa | null): GestorIa {
  let fuente: FuenteIa | null = null;
  let siguienteId = 1;
  let pendiente: Pendiente | null = null;
  let cerrado = false;

  function liberarFuente(): void {
    const actual = fuente;
    fuente = null;
    if (!actual) return;
    actual.onmessage = null;
    actual.onerror = null;
    actual.terminate();
  }

  function resolverPendiente(resultado: ResultadoBusqueda | null): void {
    const actual = pendiente;
    pendiente = null;
    actual?.resolver(resultado);
  }

  function cancelar(): void {
    resolverPendiente(null);
    liberarFuente();
  }

  function procesarRespuesta(datos: unknown): void {
    const actual = pendiente;
    if (!actual || !esObjeto(datos) || datos.id !== actual.id) return;
    if (datos.tipo === "error") {
      if (typeof datos.mensaje !== "string") return;
      pendiente = null;
      liberarFuente();
      actual.resolver(null);
      return;
    }
    if (datos.tipo !== "resultado" || !esResultadoBusqueda(datos.resultado)) return;
    pendiente = null;
    actual.resolver(datos.resultado);
  }

  function crearPeticion(
    id: number,
    estado: EstadoPartida,
    nivel: NivelIa,
    opciones: OpcionesPeticionIa,
  ): PeticionIa {
    return {
      tipo: "buscar",
      id,
      estado: clonarEstadoPlano(estado),
      nivel,
      // Determinista y reproducible entre ejecuciones sin semilla explícita.
      semilla: opciones.semilla ?? id,
      ...(opciones.presupuestoNodos !== undefined ? { presupuestoNodos: opciones.presupuestoNodos } : {}),
      ...(opciones.presupuestoMs !== undefined ? { presupuestoMs: opciones.presupuestoMs } : {}),
    };
  }

  function crearFuenteLimpia(): FuenteIa | null {
    try {
      return crearFuente();
    } catch {
      return null;
    }
  }

  function pedir(
    estado: EstadoPartida,
    nivel: NivelIa,
    opciones: OpcionesPeticionIa = {},
  ): Promise<ResultadoBusqueda | null> {
    if (cerrado) return Promise.resolve(null);
    cancelar();
    const id = siguienteId;
    siguienteId += 1;
    const nueva = crearFuenteLimpia();
    if (!nueva) return Promise.resolve(null);
    let peticion: PeticionIa;
    try {
      peticion = crearPeticion(id, estado, nivel, opciones);
    } catch {
      nueva.terminate();
      return Promise.resolve(null);
    }
    fuente = nueva;
    nueva.onmessage = (evento) => {
      // Ignora respuestas de una fuente anterior aunque su callback siga vivo.
      if (fuente !== nueva) return;
      procesarRespuesta(evento.data);
    };
    nueva.onerror = () => {
      if (fuente !== nueva) return;
      resolverPendiente(null);
      liberarFuente();
    };
    return new Promise((resolver) => {
      pendiente = { id, resolver };
      try {
        nueva.postMessage(peticion);
      } catch {
        if (pendiente?.id === id) {
          resolverPendiente(null);
          if (fuente === nueva) liberarFuente();
        }
      }
    });
  }

  function terminar(): void {
    cerrado = true;
    cancelar();
  }

  return { pedir, cancelar, terminar };
}
