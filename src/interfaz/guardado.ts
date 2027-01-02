/**
 * Decisiones puras de guardado: preferencias, partida, bloqueo por
 * instantánea remota y almacén de cierre. Sin DOM, almacén real ni reloj.
 */
import { type Partida, partidaTerminada, type Serie, serieTerminada } from "../dominio/index.ts";
import {
  type Almacen,
  CLAVES,
  type Instantanea,
  type Preferencias,
  type ResultadoRegistro,
} from "../persistencia/index.ts";
import { mismasPreferencias } from "./sincronizacion-pestanas.ts";

export type BloqueoGuardado = "ninguno" | "incompatible" | "otra-pestana";

export function decidirGuardadoPreferencias(
  guardadas: ResultadoRegistro<Preferencias>,
  actuales: Preferencias,
): "omitir" | "guardar" {
  if (guardadas.ok && mismasPreferencias(guardadas.valor, actuales)) return "omitir";
  return "guardar";
}

export interface EntradaGuardadoPartida {
  readonly partida: Partida | null;
  readonly serie: Serie | null;
  readonly bloqueo: BloqueoGuardado;
  readonly ahoraMs: number;
  readonly inicioMs: number;
  readonly duracionFinalMs: number;
}

export type DecisionGuardadoPartida =
  | { readonly accion: "omitir" }
  | { readonly accion: "borrar" }
  | { readonly accion: "guardar"; readonly transcurridoMs: number };

export function decidirGuardadoPartida(entrada: EntradaGuardadoPartida): DecisionGuardadoPartida {
  const { partida, serie, bloqueo, ahoraMs, inicioMs, duracionFinalMs } = entrada;
  if (!partida || bloqueo !== "ninguno") return { accion: "omitir" };
  const terminada = partidaTerminada(partida);
  const serieActiva = serie !== null && !serieTerminada(serie);
  if (terminada && !serieActiva) return { accion: "borrar" };
  return {
    accion: "guardar",
    transcurridoMs: terminada ? duracionFinalMs : Math.max(0, ahoraMs - inicioMs),
  };
}

export interface EntradaBloqueoInstantaneaRemota {
  readonly bloqueoActual: BloqueoGuardado;
  readonly guardada: ResultadoRegistro<Instantanea>;
  readonly partidaLocal: Partida | null;
  readonly serieLocal: Serie | null;
}

export function decidirBloqueoInstantaneaRemota(entrada: EntradaBloqueoInstantaneaRemota): BloqueoGuardado {
  const { bloqueoActual, guardada, partidaLocal, serieLocal } = entrada;
  if (bloqueoActual === "incompatible") return "incompatible";
  if (!guardada.ok && guardada.motivo === "incompatible") return "incompatible";
  const localConJugadas = (partidaLocal?.estado.historial.length ?? 0) > 0;
  const localConSerie = serieLocal !== null && !serieTerminada(serieLocal);
  const guardadaConActividad =
    guardada.ok &&
    (guardada.valor.partida.estado.historial.length > 0 ||
      (guardada.valor.serie !== null && !serieTerminada(guardada.valor.serie)));
  if (!localConJugadas && !localConSerie && !guardadaConActividad) return bloqueoActual;
  return "otra-pestana";
}

export function almacenDeCierre(almacen: Almacen, bloqueo: BloqueoGuardado): Almacen {
  if (bloqueo === "ninguno") return almacen;
  return {
    obtener: (clave) => almacen.obtener(clave),
    poner: (clave, valor) => (clave === CLAVES.instantanea ? true : almacen.poner(clave, valor)),
    quitar: (clave) => {
      if (clave !== CLAVES.instantanea) almacen.quitar(clave);
    },
    claves: () => almacen.claves(),
  };
}
