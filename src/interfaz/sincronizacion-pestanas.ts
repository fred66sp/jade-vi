/**
 * Sincronización con otras pestañas mediante eventos `storage`: clasifica las
 * claves propias, compara preferencias sin escribir y permite leer el almacén
 * sin borrar registros ajenos corruptos.
 */
import { type Almacen, CLAVES, type Preferencias } from "../persistencia/index.ts";

export type CambioPestana = "historial" | "logros" | "instantanea" | "preferencias" | "ignorar";

export function cambioDePestana(clave: string | null): CambioPestana {
  if (clave === null) return "ignorar";
  if (clave === CLAVES.historial) return "historial";
  if (clave === CLAVES.logros) return "logros";
  if (clave === CLAVES.instantanea) return "instantanea";
  if (clave === CLAVES.preferencias) return "preferencias";
  return "ignorar";
}

export interface AccionesPestana {
  readonly recargarHistorial: () => void;
  readonly recargarLogros: () => void;
  readonly bloquearInstantanea: () => void;
  readonly recargarPreferencias: () => void;
}

export function aplicarCambioPestana(clave: string | null, acciones: AccionesPestana): void {
  switch (cambioDePestana(clave)) {
    case "historial":
      acciones.recargarHistorial();
      return;
    case "logros":
      acciones.recargarLogros();
      return;
    case "instantanea":
      acciones.bloquearInstantanea();
      return;
    case "preferencias":
      acciones.recargarPreferencias();
      return;
    case "ignorar":
      return;
  }
}

export function mismasPreferencias(a: Preferencias, b: Preferencias): boolean {
  return (
    a.apariencia === b.apariencia &&
    a.sonido === b.sonido &&
    a.nivel === b.nivel &&
    a.modo === b.modo &&
    a.variante === b.variante &&
    a.color === b.color &&
    a.ayudas === b.ayudas &&
    a.personaje === b.personaje
  );
}

/** Vista de solo lectura: `quitar` no borra para no mutar lo recibido de otra pestaña. */
export function almacenSoloLectura(almacen: Almacen): Almacen {
  return {
    obtener: (clave) => almacen.obtener(clave),
    poner: () => false,
    quitar: () => undefined,
    claves: () => almacen.claves(),
  };
}

export function suscribirSincronizacionPestanas(acciones: AccionesPestana): () => void {
  if (typeof window === "undefined") return () => undefined;
  const oyente = (evento: StorageEvent): void => {
    aplicarCambioPestana(evento.key, acciones);
  };
  window.addEventListener("storage", oyente);
  return () => {
    window.removeEventListener("storage", oyente);
  };
}
