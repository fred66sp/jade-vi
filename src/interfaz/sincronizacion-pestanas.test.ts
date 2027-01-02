import { describe, expect, it } from "vitest";
import { CLAVES, crearAlmacenMemoria, PREFERENCIAS_POR_DEFECTO } from "../persistencia/index.ts";
import {
  almacenSoloLectura,
  aplicarCambioPestana,
  cambioDePestana,
  mismasPreferencias,
  suscribirSincronizacionPestanas,
} from "./sincronizacion-pestanas.ts";

describe("sincronización entre pestañas", () => {
  it("clasifica solo las claves propias e ignora extrañas y clear", () => {
    expect(cambioDePestana(CLAVES.historial)).toBe("historial");
    expect(cambioDePestana(CLAVES.logros)).toBe("logros");
    expect(cambioDePestana(CLAVES.instantanea)).toBe("instantanea");
    expect(cambioDePestana(CLAVES.preferencias)).toBe("preferencias");
    expect(cambioDePestana("otra.clave")).toBe("ignorar");
    expect(cambioDePestana(null)).toBe("ignorar");
  });

  it("ejecuta solo la acción de la clave cambiada", () => {
    const llamadas: string[] = [];
    const acciones = {
      recargarHistorial: () => {
        llamadas.push("historial");
      },
      recargarLogros: () => {
        llamadas.push("logros");
      },
      bloquearInstantanea: () => {
        llamadas.push("instantanea");
      },
      recargarPreferencias: () => {
        llamadas.push("preferencias");
      },
    };
    aplicarCambioPestana(CLAVES.historial, acciones);
    aplicarCambioPestana(CLAVES.logros, acciones);
    aplicarCambioPestana(CLAVES.instantanea, acciones);
    aplicarCambioPestana(CLAVES.preferencias, acciones);
    aplicarCambioPestana("ajena", acciones);
    aplicarCambioPestana(null, acciones);
    expect(llamadas).toEqual(["historial", "logros", "instantanea", "preferencias"]);
  });

  it("compara todos los campos de las preferencias", () => {
    const base = PREFERENCIAS_POR_DEFECTO;
    expect(mismasPreferencias(base, { ...base })).toBe(true);
    const distintos = [
      { ...base, apariencia: "dark" as const },
      { ...base, sonido: !base.sonido },
      { ...base, nivel: "dificil" as const },
      { ...base, modo: "entrenamiento" as const },
      { ...base, variante: "caballeria" as const },
      { ...base, color: "negras" as const },
      { ...base, ayudas: !base.ayudas },
      { ...base, personaje: "capitan" as const },
    ];
    for (const preferencias of distintos) {
      expect(mismasPreferencias(base, preferencias)).toBe(false);
    }
  });

  it("la vista de solo lectura no escribe ni borra en el almacén", () => {
    const memoria = crearAlmacenMemoria();
    memoria.poner("jade-vi.logros", "{roto");
    const lectura = almacenSoloLectura(memoria);
    expect(lectura.poner("jade-vi.logros", "{}")).toBe(false);
    lectura.quitar("jade-vi.logros");
    expect(memoria.obtener("jade-vi.logros")).toBe("{roto");
    expect(lectura.obtener("jade-vi.logros")).toBe("{roto");
  });

  it("escucha storage, ignora claves ajenas y clear, y deja de escuchar al detener", () => {
    const anterior = Object.getOwnPropertyDescriptor(globalThis, "window");
    type Oyente = (evento: { readonly key: string | null }) => void;
    const oyentes: Oyente[] = [];
    const tipos: string[] = [];
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: {
        addEventListener: (tipo: string, oyente: Oyente) => {
          tipos.push(tipo);
          oyentes.push(oyente);
        },
        removeEventListener: (tipo: string, oyente: Oyente) => {
          tipos.push(tipo);
          const indice = oyentes.indexOf(oyente);
          if (indice >= 0) oyentes.splice(indice, 1);
        },
      },
    });
    try {
      const llamadas: string[] = [];
      const detener = suscribirSincronizacionPestanas({
        recargarHistorial: () => {
          llamadas.push("historial");
        },
        recargarLogros: () => {
          llamadas.push("logros");
        },
        bloquearInstantanea: () => {
          llamadas.push("instantanea");
        },
        recargarPreferencias: () => {
          llamadas.push("preferencias");
        },
      });
      expect(tipos).toEqual(["storage"]);
      const oyente = oyentes[0];
      if (!oyente) throw new Error("Falta oyente storage");
      oyente({ key: null });
      oyente({ key: "ajena" });
      oyente({ key: CLAVES.preferencias });
      oyente({ key: CLAVES.historial });
      oyente({ key: CLAVES.logros });
      oyente({ key: CLAVES.instantanea });
      expect(llamadas).toEqual(["preferencias", "historial", "logros", "instantanea"]);
      detener();
      expect(tipos).toEqual(["storage", "storage"]);
      expect(oyentes).toHaveLength(0);
    } finally {
      if (anterior !== undefined) Object.defineProperty(globalThis, "window", anterior);
      else delete (globalThis as { window?: unknown }).window;
    }
  });
});
