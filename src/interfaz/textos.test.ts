/**
 * Textos de la interfaz: un único diccionario castellano de Jade VI, ninguna
 * entrada vacía, identidad propia y la interpolación solo sustituye los campos
 * conocidos.
 */
import { describe, expect, it } from "vitest";
import { LOGROS } from "../progresion/logros.ts";
import { interpolar, TEXTOS, t } from "./textos.ts";

const claves = Object.keys(TEXTOS).sort();

describe("diccionario", () => {
  it("declara las claves del castellano sin duplicados", () => {
    expect(claves.length).toBeGreaterThan(140);
    expect(new Set(claves).size).toBe(claves.length);
  });

  it("ningún texto está vacío", () => {
    for (const [clave, valor] of Object.entries(TEXTOS)) {
      expect(valor.length, clave).toBeGreaterThan(0);
    }
  });

  it("cada logro tiene nombre y descripción", () => {
    const diccionario = TEXTOS as Record<string, string>;
    for (const { id } of LOGROS) {
      expect(diccionario[`logro.${id}`]).toBeTruthy();
      expect(diccionario[`logro.${id}.desc`]).toBeTruthy();
    }
  });

  it("conserva el castellano y la identidad Jade VI sin conceptos de Connect 4", () => {
    expect(TEXTOS["marca.nombre"]).toBe("JADE VI");
    expect(TEXTOS["marca.lema"]).toBe("Ajedrez 6×6");
    expect(TEXTOS["inicio.capitulo"]).toBe("El Palacio de Jade");
    expect(TEXTOS["inicio.indicadores"]).toBe("El palacio en cifras");
    expect(TEXTOS["inicio.titulo"]).toBe("El arte del ajedrez en su forma esencial.");
    expect(TEXTOS["inicio.indicador.variantes"]).toBe("Variantes");
    expect(TEXTOS["inicio.indicador.personalidades"]).toBe("Personalidades");
    expect(TEXTOS["inicio.indicador.adversarios"]).toBe("Adversarios");
    expect(TEXTOS["inicio.indicador.modos"]).toBe("Modos");
    expect(TEXTOS["inicio.indicador.tratados"]).toBe("Tratados");
    expect(TEXTOS["inicio.indicador.condecoraciones"]).toBe("Condecoraciones");
    expect(TEXTOS["pie.lema"]).toBe("El Palacio de la Estrategia");
    expect(TEXTOS["pie.info"]).toContain("este navegador");
    expect(TEXTOS["nivel.experto"]).toBe("Experto");
    expect(t("inicio.vitrinaContador", { personaje: "El Estratega", n: 0, total: 8 })).toBe(
      "El Estratega: 0 de 8 condecoraciones conseguidas.",
    );
    expect(t("inicio.vitrinaSubtituloPersonaje", { personaje: "La Ingeniera" })).toContain("La Ingeniera");
    expect(t("progreso.logrosDescPersonaje", { personaje: "La Ingeniera", n: 1, total: 8 })).toBe(
      "La Ingeniera: 1 de 8 desbloqueadas.",
    );
    expect(t("desbloqueo.personaje", { personaje: "El Capitán" })).toBe("Condecoración de El Capitán");
    expect(t("retrato.rival", { rival: "Experto" })).toBe("Retrato de Experto");
    expect(t("retrato.personaje", { personaje: "El Capitán" })).toBe("Retrato de El Capitán");
    const todo = Object.values(TEXTOS).join("\n");
    expect(todo).not.toMatch(/connect\s*iv|conecta\s*4|connect4|gabinete victoriano|pergamino/i);
    expect(todo).not.toMatch(/\bcolumna\b/i);
  });

  it("declara las diez fichas narrativas con subtítulo, historia y cita", () => {
    const diccionario = TEXTOS as Record<string, string>;
    for (const personaje of ["estratega", "ingeniera", "profesor", "aristocrata", "capitan"]) {
      for (const campo of ["subtitulo", "historia", "cita"]) {
        expect(diccionario[`ficha.personaje.${personaje}.${campo}`], `${personaje}.${campo}`).toBeTruthy();
      }
    }
    for (const nivel of ["principiante", "facil", "normal", "dificil", "experto"]) {
      for (const campo of ["subtitulo", "historia", "cita"]) {
        expect(diccionario[`ficha.rival.${nivel}.${campo}`], `${nivel}.${campo}`).toBeTruthy();
      }
    }
  });

  it("nombra los controles laterales de personajes y adversarios", () => {
    expect(TEXTOS["ficha.anteriorPersonaje"]).toBe("Personaje anterior");
    expect(TEXTOS["ficha.siguientePersonaje"]).toBe("Personaje siguiente");
    expect(TEXTOS["ficha.anteriorAdversario"]).toBe("Adversario anterior");
    expect(TEXTOS["ficha.siguienteAdversario"]).toBe("Adversario siguiente");
  });

  it("declara las tres variantes, los cinco personajes y los cinco niveles", () => {
    const diccionario = TEXTOS as Record<string, string>;
    for (const clave of [
      "config.variante.desc.imperial",
      "config.variante.desc.caballeria",
      "config.variante.desc.los-alamos",
      "config.color.blancas",
      "config.color.negras",
      "config.color.aleatorio",
      "juego.promocionElige",
      "academia.practicarLoAprendido",
      "progreso.porVariante",
      "tablero.casillaPieza",
      "motivo.jaque_mate",
    ] as const) {
      expect(diccionario[clave], clave).toBeTruthy();
    }
    for (const personaje of ["estratega", "ingeniera", "profesor", "aristocrata", "capitan"]) {
      expect(diccionario[`personaje.${personaje}`]).toBeTruthy();
      expect(diccionario[`personaje.${personaje}.desc`]).toBeTruthy();
      expect(diccionario[`personaje.${personaje}.previa`]).toBeTruthy();
    }
    expect(diccionario["personaje.estratega.previa"]).toContain("calcula la respuesta del rival");
    expect(diccionario["config.duelo"]).toBe("Tu duelo");
    expect(diccionario["config.nivel"]).toBe("Adversario");
    for (const nivel of ["principiante", "facil", "normal", "dificil", "experto"]) {
      expect(diccionario[`nivel.${nivel}`]).toBeTruthy();
      expect(diccionario[`nivel.${nivel}.desc`]).toBeTruthy();
      expect(diccionario[`rival.${nivel}`]).toBeTruthy();
    }
    expect(diccionario["config.personaje"]).toBe("Tu personaje");
    expect(diccionario["config.empezar"]).toBe("Comenzar el duelo");
    expect(diccionario["config.descripcion"]).toContain("adversario");
    expect(diccionario["config.resumen.variante"]).toBe("Variante");
    expect(diccionario["config.resumen.modalidad"]).toBe("Modalidad");
    expect(diccionario["config.resumen.dificultad"]).toBe("Dificultad");
    expect(diccionario["config.resumen.color"]).toBe("Color");
    for (const clave of [
      "config.capitulo",
      "academia.capitulo",
      "progreso.capitulo",
      "config.previa",
      "config.personajeElegido",
      "config.rivalElegido",
      "config.comienza",
      "config.comienza.humano",
      "config.comienza.maquina",
      "config.comienza.aleatorio",
      "config.activado",
      "config.desactivado",
      "config.resumen",
      "config.rondaSerie",
      "config.variante.fila",
    ] as const) {
      expect(diccionario[clave], clave).toBeUndefined();
    }
  });
});

describe("interpolación", () => {
  it("sustituye los campos indicados", () => {
    expect(interpolar("Casilla {casilla}: {pieza}", { casilla: "d4", pieza: "Peón" })).toBe(
      "Casilla d4: Peón",
    );
  });

  it("deja visible un campo desconocido en vez de romper", () => {
    expect(interpolar("Hola {nombre}", { otro: 1 })).toBe("Hola {nombre}");
  });

  it("sin valores devuelve el texto tal cual", () => {
    expect(interpolar("Texto plano")).toBe("Texto plano");
  });

  it("t devuelve el texto y permite interpolar", () => {
    expect(t("juego.turnoTu")).toBe("Tu turno");
    expect(t("juego.serieRonda", { n: 2 })).toBe("Ronda 2 de 3");
    expect(t("tablero.casillaPieza", { casilla: "d4", pieza: "Dama", bando: "blancas" })).toBe(
      "d4, Dama blancas",
    );
  });
});
