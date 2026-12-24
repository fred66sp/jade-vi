/** Coordenadas, notación de posición, clave de repetición y validación de forma. */
import { estaCasillaAtacada } from "./ataques.ts";
import type { Bando, Celda, Pieza, Tablero, TipoPieza } from "./tipos.ts";

const TIPOS_PIEZA: readonly TipoPieza[] = ["R", "N", "B", "Q", "K", "P"];

export function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export function esBandoValor(valor: unknown): valor is Bando {
  return valor === "blancas" || valor === "negras";
}

export function esPiezaValida(valor: unknown): valor is Pieza {
  if (!esObjetoPlano(valor)) return false;
  if (typeof valor.tipo !== "string" || !(TIPOS_PIEZA as readonly string[]).includes(valor.tipo))
    return false;
  return esBandoValor(valor.bando);
}

export function esTableroForma(valor: unknown): valor is Tablero {
  if (!Array.isArray(valor) || valor.length !== 36) return false;
  for (let casilla = 0; casilla < 36; casilla += 1) {
    if (!Object.hasOwn(valor, casilla)) return false;
    const celda: unknown = valor[casilla];
    if (celda !== null && !esPiezaValida(celda)) return false;
  }
  return true;
}

export function indiceDeCasilla(casilla: string): number | null {
  if (typeof casilla !== "string" || casilla.length !== 2) return null;
  const archivo = casilla.charCodeAt(0) - "a".charCodeAt(0);
  const rango = casilla.charCodeAt(1) - "1".charCodeAt(0);
  if (archivo < 0 || archivo > 5 || rango < 0 || rango > 5) return null;
  return rango * 6 + archivo;
}

export function casillaDeIndice(indice: number): string | null {
  if (!Number.isInteger(indice) || indice < 0 || indice >= 36) return null;
  const fila = Math.floor(indice / 6);
  const columna = indice % 6;
  return `${String.fromCharCode("a".charCodeAt(0) + columna)}${fila + 1}`;
}

export function serializarTablero(tablero: Tablero): string {
  const filas: string[] = [];
  for (let fila = 5; fila >= 0; fila -= 1) {
    let texto = "";
    let vacias = 0;
    for (let columna = 0; columna < 6; columna += 1) {
      const pieza = tablero[fila * 6 + columna] ?? null;
      if (pieza === null) {
        vacias += 1;
        continue;
      }
      if (vacias > 0) {
        texto += String(vacias);
        vacias = 0;
      }
      texto += pieza.bando === "blancas" ? pieza.tipo : pieza.tipo.toLowerCase();
    }
    if (vacias > 0) texto += String(vacias);
    filas.push(texto);
  }
  return filas.join("/");
}

export function clavePosicion(tablero: Tablero, turno: Bando): string {
  return `${serializarTablero(tablero)} ${turno === "blancas" ? "w" : "b"}`;
}

export function serializarPosicion(tablero: Tablero, turno: Bando): string {
  return clavePosicion(tablero, turno);
}

function piezaDesdeSimbolo(simbolo: string): Pieza | null {
  const mayuscula = simbolo.toUpperCase();
  if (!(TIPOS_PIEZA as readonly string[]).includes(mayuscula)) return null;
  if (simbolo !== mayuscula && simbolo !== mayuscula.toLowerCase()) return null;
  return {
    tipo: mayuscula as TipoPieza,
    bando: simbolo === mayuscula ? "blancas" : "negras",
  };
}

export function indiceRey(tablero: Tablero, bando: Bando): number | null {
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza !== null && pieza.tipo === "K" && pieza.bando === bando) return casilla;
  }
  return null;
}

/** Invariantes de una posición legal: reyes únicos, sin peones en última fila y bando que movió sin jaque. */
export function posicionCoherente(tablero: Tablero, turno: Bando): boolean {
  let reyBlancas: number | null = null;
  let reyNegras: number | null = null;
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza === null) continue;
    const fila = Math.floor(casilla / 6);
    if (pieza.tipo === "P" && (fila === 0 || fila === 5)) return false;
    if (pieza.tipo === "K") {
      if (pieza.bando === "blancas") {
        if (reyBlancas !== null) return false;
        reyBlancas = casilla;
      } else {
        if (reyNegras !== null) return false;
        reyNegras = casilla;
      }
    }
  }
  if (reyBlancas === null || reyNegras === null) return false;
  const reyQueMovio = turno === "blancas" ? reyNegras : reyBlancas;
  return !estaCasillaAtacada(tablero, reyQueMovio, turno);
}

export function parsearPosicion(texto: string): { tablero: Tablero; turno: Bando } | null {
  if (typeof texto !== "string") return null;
  let resto = texto.trim();
  if (resto.length === 0) return null;

  let turno: Bando = "blancas";
  if (resto.endsWith(" w")) {
    resto = resto.slice(0, -2);
  } else if (resto.endsWith(" b")) {
    resto = resto.slice(0, -2);
    turno = "negras";
  } else if (resto.includes(" ")) {
    return null;
  }

  const filas = resto.split("/");
  if (filas.length !== 6) return null;
  const celdas: Celda[] = new Array<Celda>(36).fill(null);

  for (let indiceFila = 0; indiceFila < 6; indiceFila += 1) {
    const filaTexto = filas[indiceFila] ?? "";
    const rango = 6 - indiceFila;
    const fila = rango - 1;
    let columna = 0;
    for (const simbolo of filaTexto) {
      if (simbolo >= "1" && simbolo <= "6") {
        columna += Number(simbolo);
        if (columna > 6) return null;
        continue;
      }
      const pieza = piezaDesdeSimbolo(simbolo);
      if (pieza === null || columna >= 6) return null;
      celdas[fila * 6 + columna] = pieza;
      columna += 1;
    }
    if (columna !== 6) return null;
  }

  if (!posicionCoherente(celdas, turno)) return null;
  return { tablero: celdas, turno };
}
