/** Superficie pública de persistencia: puerto, registros, preferencias e instantánea. */

export type { Almacen } from "./almacen.ts";
export { crearAlmacenMemoria } from "./almacen.ts";
export type { Instantanea } from "./instantanea.ts";
export { borrarInstantanea, cargarInstantanea, guardarInstantanea } from "./instantanea.ts";
export type { Apariencia, Preferencias } from "./preferencias.ts";
export {
  cargarPreferencias,
  esPreferencias,
  guardarPreferencias,
  PREFERENCIAS_POR_DEFECTO,
} from "./preferencias.ts";
export type { MotivoDescarte, ResultadoRegistro } from "./registro.ts";
export {
  CLAVES,
  cargarRegistro,
  guardarRegistro,
  VERSION_ESQUEMA,
} from "./registro.ts";
export {
  esCadenaDeLista,
  esEnteroNoNegativo,
  esFechaValida,
  esObjeto,
} from "./validacion.ts";
