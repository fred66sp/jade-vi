/**
 * Pruebas del gestor de la IA 6×6: emparejamiento por id, cancelación por
 * terminación de fuente, descarte de respuestas obsoletas o malformadas,
 * recuperación tras error, clonado plano del estado reactivo y reenvío de
 * semilla y presupuestos.
 */
import { describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import type { ResultadoBusqueda } from "../ia/index.ts";
import {
  aplicarMovimiento,
  crearEstadoInicial,
  type EstadoPartida,
  movimientosLegales,
} from "../motor/index.ts";
import { crearGestorIa, type FuenteIa, type PeticionIa, type RespuestaIa } from "./ia-gestor.ts";

function resultado(desde = 0, hasta = 1): ResultadoBusqueda {
  return {
    movimiento: { desde, hasta, promocion: null },
    nodos: 3,
    profundidad: 1,
    tiempoMs: 1,
    motivoFin: "completada",
    valor: 0,
  };
}

interface FuenteFalsa extends FuenteIa {
  readonly peticiones: PeticionIa[];
  terminada: boolean;
  onerror: ((error: unknown) => void) | null;
  responder(respuesta: unknown): void;
  capturarEscucha(): ((evento: { readonly data: RespuestaIa }) => void) | null;
}

function crearFuenteFalsa(): FuenteFalsa {
  const fuente: FuenteFalsa = {
    peticiones: [],
    terminada: false,
    onmessage: null,
    onerror: null,
    postMessage(peticion) {
      fuente.peticiones.push(peticion);
    },
    terminate() {
      fuente.terminada = true;
    },
    responder(respuesta) {
      // El doble simula formas corruptas en la frontera del worker.
      fuente.onmessage?.({ data: respuesta as RespuestaIa });
    },
    capturarEscucha() {
      return fuente.onmessage;
    },
  };
  return fuente;
}

function estadoConJugada(): EstadoPartida {
  const inicial = crearEstadoInicial();
  const primera = movimientosLegales(inicial)[0];
  if (primera === undefined) throw new Error("sin jugadas legales iniciales");
  const aplicado = aplicarMovimiento(inicial, primera);
  if (!aplicado.ok) throw new Error("jugada inicial ilegal");
  return aplicado.estado;
}

describe("gestor de la IA 6×6", () => {
  it("empareja la respuesta por id e ignora las de otro id", async () => {
    const fuente = crearFuenteFalsa();
    const gestor = crearGestorIa(() => fuente);
    const pendiente = gestor.pedir(crearEstadoInicial(), "normal");
    expect(fuente.peticiones[0]).toMatchObject({ tipo: "buscar", id: 1 });
    fuente.responder({ tipo: "resultado", id: 99, resultado: resultado(2, 3) });
    fuente.responder({ tipo: "resultado", id: 1, resultado: resultado(4, 5) });
    await expect(pendiente).resolves.toEqual(resultado(4, 5));
  });

  it("una petición nueva termina la fuente vieja, resuelve null la anterior e ignora su respuesta tardía", async () => {
    const fuentes: FuenteFalsa[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteFalsa();
      fuentes.push(fuente);
      return fuente;
    });
    const primera = gestor.pedir(crearEstadoInicial(), "normal");
    const vieja = fuentes[0];
    const escuchaVieja = vieja?.capturarEscucha() ?? null;
    const segunda = gestor.pedir(crearEstadoInicial(), "experto");
    expect(vieja?.terminada).toBe(true);
    expect(vieja?.onmessage).toBeNull();
    await expect(primera).resolves.toBeNull();
    const nueva = fuentes[1];
    expect(nueva?.peticiones[0]?.id).toBe(2);
    let resuelta = false;
    void segunda.then(() => {
      resuelta = true;
    });
    // Respuesta tardía de la escucha vieja con el id nuevo: se descarta.
    escuchaVieja?.({ data: { tipo: "resultado", id: 2, resultado: resultado() } });
    await Promise.resolve();
    expect(resuelta).toBe(false);
    nueva?.responder({ tipo: "resultado", id: 2, resultado: resultado(6, 7) });
    await expect(segunda).resolves.toEqual(resultado(6, 7));
  });

  it("cancelar termina la fuente, desconecta onmessage y resuelve null", async () => {
    const fuente = crearFuenteFalsa();
    const gestor = crearGestorIa(() => fuente);
    const pendiente = gestor.pedir(crearEstadoInicial(), "experto");
    gestor.cancelar();
    await expect(pendiente).resolves.toBeNull();
    expect(fuente.terminada).toBe(true);
    expect(fuente.onmessage).toBeNull();
    // Cancelar de nuevo sin petición pendiente no rompe.
    expect(() => gestor.cancelar()).not.toThrow();
  });

  it("terminar libera la fuente y bloquea nuevas peticiones", async () => {
    const fuentes: FuenteFalsa[] = [];
    const crear = vi.fn(() => {
      const fuente = crearFuenteFalsa();
      fuentes.push(fuente);
      return fuente;
    });
    const gestor = crearGestorIa(crear);
    const pendiente = gestor.pedir(crearEstadoInicial(), "normal");
    gestor.terminar();
    await expect(pendiente).resolves.toBeNull();
    expect(fuentes[0]?.terminada).toBe(true);
    expect(fuentes[0]?.onmessage).toBeNull();
    await expect(gestor.pedir(crearEstadoInicial(), "normal")).resolves.toBeNull();
    expect(crear).toHaveBeenCalledTimes(1);
  });

  it("un error de la fuente (onerror) resuelve null y libera la fuente", async () => {
    const fuentes: FuenteFalsa[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteFalsa();
      fuentes.push(fuente);
      return fuente;
    });
    const pendiente = gestor.pedir(crearEstadoInicial(), "normal");
    const fuente = fuentes[0];
    expect(fuente?.onerror).not.toBeNull();
    fuente?.onerror?.(new Error("worker caído"));
    await expect(pendiente).resolves.toBeNull();
    expect(fuente?.terminada).toBe(true);
    expect(fuente?.onmessage).toBeNull();
    expect(fuente?.onerror).toBeNull();
  });

  it("un error del worker resuelve null, libera la fuente defectuosa y permite recuperarse", async () => {
    const fuentes: FuenteFalsa[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteFalsa();
      fuentes.push(fuente);
      return fuente;
    });
    const primera = gestor.pedir(crearEstadoInicial(), "normal");
    const defectuosa = fuentes[0];
    defectuosa?.responder({ tipo: "error", id: 1, mensaje: "fallo de cálculo" });
    await expect(primera).resolves.toBeNull();
    expect(defectuosa?.terminada).toBe(true);
    expect(defectuosa?.onmessage).toBeNull();
    const segunda = gestor.pedir(crearEstadoInicial(), "normal");
    expect(fuentes).toHaveLength(2);
    const nueva = fuentes[1];
    expect(nueva?.peticiones[0]?.id).toBe(2);
    nueva?.responder({ tipo: "resultado", id: 2, resultado: resultado(8, 9) });
    await expect(segunda).resolves.toEqual(resultado(8, 9));
  });

  it("ignora formas inesperadas y sigue pendiente hasta una respuesta válida", async () => {
    const fuente = crearFuenteFalsa();
    const gestor = crearGestorIa(() => fuente);
    const pendiente = gestor.pedir(crearEstadoInicial(), "facil");
    let resuelta = false;
    void pendiente.then(() => {
      resuelta = true;
    });
    fuente.responder(null);
    fuente.responder({ tipo: "desconocido", id: 1 });
    fuente.responder({ tipo: "error", id: 1, mensaje: 12 });
    fuente.responder({ tipo: "resultado", id: 1, resultado: { movimiento: "no" } });
    fuente.responder({ tipo: "resultado", id: 2, resultado: resultado() });
    await Promise.resolve();
    expect(resuelta).toBe(false);
    fuente.responder({ tipo: "resultado", id: 1, resultado: resultado(1, 2) });
    await expect(pendiente).resolves.toEqual(resultado(1, 2));
  });

  it("sin fuente disponible devuelve null sin romper", async () => {
    const crear = vi.fn(() => null);
    const gestor = crearGestorIa(crear);
    await expect(gestor.pedir(crearEstadoInicial(), "normal")).resolves.toBeNull();
    expect(crear).toHaveBeenCalledTimes(1);
    const gestorRoto = crearGestorIa(() => {
      throw new Error("worker no disponible");
    });
    await expect(gestorRoto.pedir(crearEstadoInicial(), "normal")).resolves.toBeNull();
  });

  it("clona el estado reactivo de Vue a una copia plana sin mutar el original", () => {
    const fuente = crearFuenteFalsa();
    const gestor = crearGestorIa(() => fuente);
    const estado = reactive(estadoConJugada());
    const antes = JSON.stringify(estado);
    void gestor.pedir(estado, "normal");
    const peticion = fuente.peticiones[0];
    expect(peticion).toBeDefined();
    if (peticion === undefined) return;
    expect(() => structuredClone(peticion)).not.toThrow();
    expect(peticion.estado).not.toBe(estado);
    expect(peticion.estado.tablero).not.toBe(estado.tablero);
    expect(peticion.estado.apariciones).not.toBe(estado.apariciones);
    expect(peticion.estado.historial).not.toBe(estado.historial);
    expect(peticion.estado.historial).toHaveLength(1);
    expect(JSON.stringify(peticion.estado)).toBe(antes);
    expect(JSON.stringify(estado)).toBe(antes);
  });

  it("reenvía semilla y presupuestos, y por defecto deriva la semilla del id", async () => {
    const fuentes: FuenteFalsa[] = [];
    const gestor = crearGestorIa(() => {
      const fuente = crearFuenteFalsa();
      fuentes.push(fuente);
      return fuente;
    });
    const primera = gestor.pedir(crearEstadoInicial(), "experto", {
      semilla: 1234,
      presupuestoNodos: 4321,
      presupuestoMs: 987,
    });
    expect(fuentes[0]?.peticiones[0]).toMatchObject({
      tipo: "buscar",
      id: 1,
      nivel: "experto",
      semilla: 1234,
      presupuestoNodos: 4321,
      presupuestoMs: 987,
    });
    const segunda = gestor.pedir(crearEstadoInicial(), "normal");
    expect(fuentes[1]?.peticiones[0]).toMatchObject({ id: 2, semilla: 2 });
    expect(fuentes[1]?.peticiones[0]).not.toHaveProperty("presupuestoNodos");
    expect(fuentes[1]?.peticiones[0]).not.toHaveProperty("presupuestoMs");
    gestor.cancelar();
    await expect(primera).resolves.toBeNull();
    await expect(segunda).resolves.toBeNull();
  });
});
