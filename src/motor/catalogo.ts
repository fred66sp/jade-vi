/** Catálogo declarativo e inmutable de variantes de Jade VI. */
import type { PiezaPromocion } from "./tipos.ts";

export type VarianteId = "imperial" | "caballeria" | "los-alamos";

export interface Variante {
  readonly id: VarianteId;
  readonly nombre: string;
  readonly filaPrincipal: string;
  readonly promociones: readonly PiezaPromocion[];
}

export const VARIANTE_PREDETERMINADA = "imperial" as const;

export const VARIANTES: Readonly<Record<VarianteId, Variante>> = Object.freeze({
  imperial: Object.freeze({
    id: "imperial",
    nombre: "Imperial",
    filaPrincipal: "RNBQKR",
    promociones: Object.freeze(["Q", "R", "B", "N"] as const),
  }),
  caballeria: Object.freeze({
    id: "caballeria",
    nombre: "Caballería",
    filaPrincipal: "RNBQKN",
    promociones: Object.freeze(["Q", "R", "B", "N"] as const),
  }),
  "los-alamos": Object.freeze({
    id: "los-alamos",
    nombre: "Los Álamos",
    filaPrincipal: "RNQKNR",
    promociones: Object.freeze(["Q", "R", "N"] as const),
  }),
});

export function esVarianteId(valor: unknown): valor is VarianteId {
  return typeof valor === "string" && Object.hasOwn(VARIANTES, valor);
}

export function varianteDe(id: VarianteId): Variante {
  return VARIANTES[id];
}
