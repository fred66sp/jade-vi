/**
 * Validación y ejecución compartidas de una petición de búsqueda de la IA:
 * las usa el worker real en su frontera y el respaldo asíncrono de la interfaz.
 */
import {
  azarConSemilla,
  buscarMovimiento,
  esNivelIa,
  type OpcionesBusqueda,
  type ResultadoBusqueda,
} from "../ia/index.ts";
import { validarEstadoExterno } from "../motor/index.ts";
import type { PeticionIa } from "./ia-gestor.ts";
import { esNumero, esObjeto } from "./ia-guardas.ts";

function leerPresupuesto(valor: unknown, nombre: string): number | undefined {
  if (valor === undefined) return undefined;
  if (!esNumero(valor)) throw new Error(`${nombre} inválido`);
  return valor;
}

/** Valida los campos de una petición de búsqueda y reconstruye su estado; lanza si no es válida. */
export function leerPeticionIa(datos: unknown, id: number): PeticionIa {
  if (!esObjeto(datos)) throw new Error("Petición inválida");
  const nivel = datos.nivel;
  if (!esNivelIa(nivel)) throw new Error("Nivel inválido");
  const estado = validarEstadoExterno(datos.estado);
  if (estado === null) throw new Error("Estado inválido");
  const semilla = datos.semilla;
  if (!esNumero(semilla)) throw new Error("Semilla inválida");
  const presupuestoNodos = leerPresupuesto(datos.presupuestoNodos, "Presupuesto de nodos");
  const presupuestoMs = leerPresupuesto(datos.presupuestoMs, "Presupuesto de tiempo");
  return {
    tipo: "buscar",
    id,
    estado,
    nivel,
    semilla,
    ...(presupuestoNodos !== undefined ? { presupuestoNodos } : {}),
    ...(presupuestoMs !== undefined ? { presupuestoMs } : {}),
  };
}

export function ejecutarBusquedaIa(peticion: PeticionIa): ResultadoBusqueda {
  const opciones: OpcionesBusqueda = {
    azar: azarConSemilla(peticion.semilla),
    ahora: Date.now,
    ...(peticion.presupuestoNodos !== undefined ? { presupuestoNodos: peticion.presupuestoNodos } : {}),
    ...(peticion.presupuestoMs !== undefined ? { presupuestoMs: peticion.presupuestoMs } : {}),
  };
  return buscarMovimiento(peticion.estado, peticion.nivel, opciones);
}
