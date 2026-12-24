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
export type { EstadoLogro, Logro } from "./logros.ts";
export {
  cargarLogros,
  cumpleLogro,
  esLogros,
  estadoLogros,
  guardarLogros,
  IDS_LOGROS,
  LOGROS,
  logrosCumplidos,
  nuevosLogros,
  valorLogro,
} from "./logros.ts";
