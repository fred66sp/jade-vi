/** Guardas de tipo compartidas por las fronteras de la IA en la interfaz. */

export function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

export function esNumero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor);
}
