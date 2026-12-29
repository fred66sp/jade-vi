/** Superficie pública de progresión: historial, estadísticas y logros. */

export type {
  DiaActividad,
  Estadisticas,
  FiltroHistorial,
  GrupoModo,
  GrupoNivel,
  GrupoVariante,
  Media,
  PaginaHistorial,
} from "./estadisticas.ts";
export {
  actividad,
  calcularEstadisticas,
  duracionMedia,
  paginarHistorial,
  porcentaje,
  porModo,
  porNivel,
  porVariante,
  rachas,
} from "./estadisticas.ts";
export type { DatosRegistro, RegistroPartida } from "./historial.ts";
export {
  agregarRegistro,
  cargarHistorial,
  crearRegistro,
  esHistorial,
  esRegistroPartida,
  guardarHistorial,
  unirHistorial,
} from "./historial.ts";
export type { EstadoLogro, Logro, LogrosPorPersonaje } from "./logros.ts";
export {
  cargarLogros,
  cumpleLogro,
  esLogros,
  esLogrosPorPersonaje,
  estadoLogros,
  guardarLogros,
  historialDePersonaje,
  IDS_LOGROS,
  LOGROS,
  LOGROS_POR_PERSONAJE_VACIO,
  logrosCumplidos,
  nuevosLogros,
  valorLogro,
} from "./logros.ts";
