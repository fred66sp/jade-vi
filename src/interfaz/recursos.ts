/**
 * Marca los recursos de imagen que no cargan para que el CSS oculte el glifo de
 * imagen rota del navegador y muestre el respaldo (color base o letra de pieza).
 */
export const CLASE_RECURSO_ROTO = "jv-recurso-roto";
export const CLASE_PIEZA_SIN_IMAGEN = "pieza-sin-imagen";

export function marcarRecursosRoturas(doc: Document = document): () => void {
  const alFallar = (evento: Event): void => {
    const objetivo = evento.target;
    if (!(objetivo instanceof Element)) return;
    const etiqueta = objetivo.tagName.toLowerCase();
    if (etiqueta !== "img" && etiqueta !== "image") return;
    objetivo.classList.add(CLASE_RECURSO_ROTO);
    if (etiqueta === "image") {
      objetivo.closest("g.pieza")?.classList.add(CLASE_PIEZA_SIN_IMAGEN);
    }
  };
  doc.addEventListener("error", alFallar, true);
  return () => doc.removeEventListener("error", alFallar, true);
}
