/**
 * Web Worker de la IA rival de Jade VI: valida la petición en la frontera,
 * ejecuta la búsqueda 6×6 con azar con semilla y responde resultado o error
 * sin tumbar el worker.
 */

import { ejecutarBusquedaIa, leerPeticionIa } from "./ia-ejecucion.ts";
import type { RespuestaIa } from "./ia-gestor.ts";
import { esObjeto } from "./ia-guardas.ts";

interface AlcanceWorker {
  onmessage: ((evento: { readonly data: unknown }) => void) | null;
  postMessage(mensaje: RespuestaIa): void;
}

const alcance = self as unknown as AlcanceWorker;

function atenderMensaje(datos: unknown): void {
  if (!esObjeto(datos) || datos.tipo !== "buscar") return;
  const id = datos.id;
  if (typeof id !== "number" || !Number.isInteger(id)) return;
  try {
    const peticion = leerPeticionIa(datos, id);
    const resultado = ejecutarBusquedaIa(peticion);
    alcance.postMessage({ tipo: "resultado", id, resultado });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    alcance.postMessage({ tipo: "error", id, mensaje });
  }
}

alcance.onmessage = (evento) => {
  atenderMensaje(evento.data);
};
