/**
 * Textos de la región en vivo de Jade VI: jugadas, turno, sugerencia, aviso y
 * resultado. Construye el anuncio a partir del estado real de la partida.
 */
import {
  esTurnoMaquina,
  motivoTerminacion,
  type Partida,
  partidaTerminada,
  type Resultado,
  resultadoPartida,
} from "../dominio/index.ts";
import { estaEnJaque, type Movimiento } from "../motor/index.ts";
import { nombreCasilla, notacionMovimiento } from "./formato.ts";
import { type ClaveTexto, t } from "./textos.ts";

const CLAVES_ANUNCIO_RESULTADO: Readonly<Record<Resultado, ClaveTexto>> = {
  victoria: "anuncio.victoria",
  derrota: "anuncio.derrota",
  tablas: "anuncio.tablas",
};

function textoResultado(partida: Partida): string {
  const resultado = resultadoPartida(partida);
  if (resultado === "tablas") {
    const motivo = motivoTerminacion(partida);
    return t("anuncio.tablas", { motivo: motivo ? t(`motivo.${motivo}` as ClaveTexto) : "" });
  }
  return t(CLAVES_ANUNCIO_RESULTADO[resultado ?? "tablas"]);
}

export function anuncioTurno(partida: Partida | null): string {
  if (!partida) return "";
  if (partidaTerminada(partida)) return textoResultado(partida);
  if (esTurnoMaquina(partida)) return t("anuncio.turnoMaquina");
  return t("anuncio.turnoTu", {
    bando: t(partida.colorHumano === "blancas" ? "pieza.bando.blancas" : "pieza.bando.negras"),
  });
}

export function anuncioJugadaHumana(partida: Partida, movimiento: Movimiento, capturada: boolean): string {
  let anuncio = t("anuncio.jugada", { jugada: notacionMovimiento(movimiento) });
  if (capturada) {
    anuncio += ` ${t("anuncio.captura", { casilla: nombreCasilla(movimiento.hasta) })}`;
  }
  if (estaEnJaque(partida.estado)) {
    anuncio += ` ${t(
      partida.estado.turno === partida.colorHumano ? "anuncio.jaque" : "anuncio.jaqueMaquina",
    )}`;
  }
  return anuncio;
}

export function anuncioJugadaMaquina(movimiento: Movimiento): string {
  return t("anuncio.jugadaMaquina", { jugada: notacionMovimiento(movimiento) });
}

export function anuncioResultado(partida: Partida): string {
  return textoResultado(partida);
}

export function anuncioSugerencia(movimiento: Movimiento | null): string {
  return movimiento
    ? t("anuncio.sugerencia", { jugada: notacionMovimiento(movimiento) })
    : t("anuncio.sinSugerencia");
}

export function anuncioAviso(mensaje: string): string {
  return t("anuncio.aviso", { texto: mensaje });
}

export function anuncioErrorIa(): string {
  return t("anuncio.errorIa");
}
