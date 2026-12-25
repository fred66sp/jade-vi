/**
 * Pruebas del reproductor de sonido: contexto perezoso, respeto de la
 * activación y tonos breves sin recursos externos.
 */
import { describe, expect, it, vi } from "vitest";
import {
  type ContextoAudio,
  crearReproductorSonido,
  type EventoSonido,
  MAXIMA_DURACION_TONO_SEGUNDOS,
} from "./sonido.ts";

interface Registro {
  readonly osciladores: { tipo: string; frecuencia: number; inicio: number; fin: number }[];
  ganancias: number;
}

function contextoFalso(registro: Registro): ContextoAudio {
  let ahora = 10;
  return {
    get currentTime() {
      return ahora;
    },
    destination: {},
    createOscillator: () => {
      const oscilador = {
        type: "sine",
        frequency: {
          value: 0,
          setValueAtTime: () => undefined,
          exponentialRampToValueAtTime: () => undefined,
        },
        connect: () => ({}),
        start: (cuando = 0) => {
          registro.osciladores.push({
            tipo: oscilador.type,
            frecuencia: oscilador.frequency.value,
            inicio: cuando,
            fin: 0,
          });
        },
        stop: (cuando = 0) => {
          const ultimo = registro.osciladores.at(-1);
          if (ultimo) ultimo.fin = cuando;
          ahora = Math.max(ahora, cuando);
        },
      };
      return oscilador;
    },
    createGain: () => {
      registro.ganancias += 1;
      return {
        gain: {
          value: 1,
          setValueAtTime: () => undefined,
          exponentialRampToValueAtTime: () => undefined,
        },
        connect: () => ({}),
      };
    },
  };
}

const EVENTOS: readonly EventoSonido[] = [
  "jugada",
  "maquina",
  "captura",
  "jaque",
  "victoria",
  "derrota",
  "tablas",
  "deshacer",
  "recompensa",
];

describe("reproductor de sonido", () => {
  it("desactivado no construye contexto ni reproduce", () => {
    const crear = vi.fn(() => null);
    const reproductor = crearReproductorSonido({ activo: () => false, crearContexto: crear });
    for (const evento of EVENTOS) reproductor.reproducir(evento);
    expect(crear).not.toHaveBeenCalled();
  });

  it("crea el contexto una sola vez y emite tonos breves para cada evento", () => {
    const registro: Registro = { osciladores: [], ganancias: 0 };
    const crear = vi.fn(() => contextoFalso(registro));
    const reproductor = crearReproductorSonido({ activo: () => true, crearContexto: crear });
    for (const evento of EVENTOS) reproductor.reproducir(evento);
    expect(crear).toHaveBeenCalledTimes(1);
    expect(registro.osciladores.length).toBeGreaterThan(EVENTOS.length);
    for (const oscilador of registro.osciladores) {
      expect(oscilador.fin - oscilador.inicio).toBeLessThanOrEqual(MAXIMA_DURACION_TONO_SEGUNDOS);
      expect(oscilador.frecuencia).toBeGreaterThan(0);
    }
  });

  it("reanuda el contexto al reproducir para salir de la suspensión por autoplay", () => {
    let reanudaciones = 0;
    const contexto: ContextoAudio = {
      ...contextoFalso({ osciladores: [], ganancias: 0 }),
      resume: () => {
        reanudaciones += 1;
      },
    };
    const reproductor = crearReproductorSonido({ activo: () => true, crearContexto: () => contexto });
    reproductor.reproducir("maquina");
    reproductor.reproducir("jugada");
    expect(reanudaciones).toBe(2);
  });

  it("si el navegador no ofrece Web Audio, no falla", () => {
    const reproductor = crearReproductorSonido({ activo: () => true, crearContexto: () => null });
    expect(() => reproductor.reproducir("victoria")).not.toThrow();
  });
});
