/** Reglas comunes de Jade VI: generación legal, terminación, transiciones y validación. */
import {
  DIRECCIONES_ALFIL,
  DIRECCIONES_CABALLO,
  DIRECCIONES_REY,
  DIRECCIONES_TORRE,
  type Direccion,
  dentro,
  estaCasillaAtacada,
  indice,
} from "./ataques.ts";
import {
  esVarianteId,
  VARIANTE_PREDETERMINADA,
  type Variante,
  type VarianteId,
  varianteDe,
} from "./catalogo.ts";
import {
  clavePosicion,
  esBandoValor,
  esObjetoPlano,
  esTableroForma,
  indiceRey,
  parsearPosicion,
  posicionCoherente,
  serializarTablero,
} from "./posicion.ts";
import type {
  Bando,
  Celda,
  EstadoPartida,
  MotivoTerminacion,
  Movimiento,
  PiezaPromocion,
  ResultadoPartida,
  Tablero,
  Terminacion,
  TipoPieza,
} from "./tipos.ts";

const ORDEN_PROMOCION: readonly (PiezaPromocion | null)[] = [null, "Q", "R", "B", "N"];

const MOTIVOS: readonly MotivoTerminacion[] = [
  "jaque_mate",
  "ahogado",
  "triple_repeticion",
  "cien_medios_movimientos",
  "posicion_muerta",
  "abandono",
];

const RESULTADOS: readonly ResultadoPartida[] = ["blancas", "negras", "tablas"];

type ResultadoTransicion =
  | { readonly ok: true; readonly estado: EstadoPartida }
  | {
      readonly ok: false;
      readonly motivo: "entrada_invalida" | "partida_terminada" | "jugada_ilegal" | "promocion_invalida";
    };

interface ObjetivoPseudo {
  readonly hasta: number;
  readonly esPromocion: boolean;
  readonly captura: boolean;
}

interface PiezaConIndice {
  readonly tipo: TipoPieza;
  readonly indice: number;
}

/**
 * Alcance conservador de posición muerta: solo combinaciones materiales sin
 * peones demostradas sin jaque mate en docs/dead-position-study.md. El conjunto
 * es cerrado bajo capturas posteriores. Quedan fuera las posiciones con peones,
 * las que admiten mate en abstracto y las muertas posicionales no probadas.
 */
export const ALCANCE_POSICION_MUERTA = Object.freeze({
  descripcion:
    "Detección conservadora de posición muerta: solo declara tablas en combinaciones materiales sin peones demostradas sin jaque mate en docs/dead-position-study.md; no prueba alcanzabilidad ni detecta posiciones muertas posicionales.",
  combinaciones: Object.freeze([
    "K vs K",
    "K+B vs K",
    "K+N vs K",
    "K+B vs K+B con alfiles en casillas del mismo color",
    "K+B+B vs K con alfiles en casillas del mismo color",
  ]),
});

function contrario(bando: Bando): Bando {
  return bando === "blancas" ? "negras" : "blancas";
}

function esUltimaFila(bando: Bando, fila: number): boolean {
  return bando === "blancas" ? fila === 5 : fila === 0;
}

function clonarTablero(tablero: Tablero): Tablero {
  const celdas: Celda[] = new Array<Celda>(36).fill(null);
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    celdas[casilla] = pieza === null ? null : { tipo: pieza.tipo, bando: pieza.bando };
  }
  return celdas;
}

function tiposPermitidos(variante: Variante): ReadonlySet<TipoPieza> {
  const permitidos = new Set<TipoPieza>();
  for (const simbolo of variante.filaPrincipal) permitidos.add(simbolo as TipoPieza);
  permitidos.add("P");
  for (const promocion of variante.promociones) permitidos.add(promocion);
  return permitidos;
}

function compatibleConVariante(tablero: Tablero, variante: Variante): boolean {
  const permitidos = tiposPermitidos(variante);
  for (const celda of tablero) {
    if (celda !== null && !permitidos.has(celda.tipo)) return false;
  }
  return true;
}

function objetivosPseudo(tablero: Tablero, bando: Bando, desde: number): ObjetivoPseudo[] {
  const pieza = tablero[desde] ?? null;
  if (pieza === null || pieza.bando !== bando) return [];
  const fila = Math.floor(desde / 6);
  const columna = desde % 6;
  const objetivos: ObjetivoPseudo[] = [];

  const anadirSalto = (nuevaFila: number, nuevaColumna: number): void => {
    if (!dentro(nuevaFila, nuevaColumna)) return;
    const destino = indice(nuevaFila, nuevaColumna);
    const ocupada = tablero[destino] ?? null;
    if (ocupada !== null) {
      if (ocupada.bando === bando || ocupada.tipo === "K") return;
    }
    objetivos.push({ hasta: destino, esPromocion: false, captura: ocupada !== null });
  };

  if (pieza.tipo === "P") {
    const avance = bando === "blancas" ? 1 : -1;
    const nuevaFila = fila + avance;
    if (!dentro(nuevaFila, columna)) return objetivos;
    const adelante = indice(nuevaFila, columna);
    if ((tablero[adelante] ?? null) === null) {
      objetivos.push({
        hasta: adelante,
        esPromocion: esUltimaFila(bando, nuevaFila),
        captura: false,
      });
    }
    for (const deltaColumna of [-1, 1]) {
      const nuevaColumna = columna + deltaColumna;
      if (!dentro(nuevaFila, nuevaColumna)) continue;
      const destino = indice(nuevaFila, nuevaColumna);
      const ocupada = tablero[destino] ?? null;
      if (ocupada !== null && ocupada.bando !== bando && ocupada.tipo !== "K") {
        objetivos.push({
          hasta: destino,
          esPromocion: esUltimaFila(bando, nuevaFila),
          captura: true,
        });
      }
    }
    return objetivos;
  }

  if (pieza.tipo === "N") {
    for (const [df, dc] of DIRECCIONES_CABALLO) anadirSalto(fila + df, columna + dc);
    return objetivos;
  }

  if (pieza.tipo === "K") {
    for (const [df, dc] of DIRECCIONES_REY) anadirSalto(fila + df, columna + dc);
    return objetivos;
  }

  const direcciones: Direccion[] = [];
  if (pieza.tipo === "B" || pieza.tipo === "Q") direcciones.push(...DIRECCIONES_ALFIL);
  if (pieza.tipo === "R" || pieza.tipo === "Q") direcciones.push(...DIRECCIONES_TORRE);

  for (const [df, dc] of direcciones) {
    let nuevaFila = fila + df;
    let nuevaColumna = columna + dc;
    while (dentro(nuevaFila, nuevaColumna)) {
      const destino = indice(nuevaFila, nuevaColumna);
      const ocupada = tablero[destino] ?? null;
      if (ocupada === null) {
        objetivos.push({ hasta: destino, esPromocion: false, captura: false });
      } else {
        if (ocupada.bando !== bando && ocupada.tipo !== "K") {
          objetivos.push({ hasta: destino, esPromocion: false, captura: true });
        }
        break;
      }
      nuevaFila += df;
      nuevaColumna += dc;
    }
  }
  return objetivos;
}

function simularMovimiento(
  tablero: Tablero,
  desde: number,
  hasta: number,
  bando: Bando,
  tipoFinal: TipoPieza,
): Tablero {
  const celdas: Celda[] = tablero.slice();
  celdas[desde] = null;
  celdas[hasta] = { tipo: tipoFinal, bando };
  return celdas;
}

function reySeguro(tablero: Tablero, bando: Bando): boolean {
  const rey = indiceRey(tablero, bando);
  if (rey === null) return false;
  return !estaCasillaAtacada(tablero, rey, contrario(bando));
}

function generarMovimientosLegales(varianteId: VarianteId, tablero: Tablero, turno: Bando): Movimiento[] {
  const variante = varianteDe(varianteId);
  const movimientos: Movimiento[] = [];

  for (let desde = 0; desde < 36; desde += 1) {
    const pieza = tablero[desde] ?? null;
    if (pieza === null || pieza.bando !== turno) continue;
    for (const objetivo of objetivosPseudo(tablero, turno, desde)) {
      if (objetivo.esPromocion) {
        for (const promocion of variante.promociones) {
          const movimiento: Movimiento = { desde, hasta: objetivo.hasta, promocion };
          const nuevo = simularMovimiento(tablero, desde, objetivo.hasta, turno, promocion);
          if (reySeguro(nuevo, turno)) movimientos.push(movimiento);
        }
      } else {
        const movimiento: Movimiento = { desde, hasta: objetivo.hasta, promocion: null };
        const nuevo = simularMovimiento(tablero, desde, objetivo.hasta, turno, pieza.tipo);
        if (reySeguro(nuevo, turno)) movimientos.push(movimiento);
      }
    }
  }

  movimientos.sort((a, b) => {
    if (a.desde !== b.desde) return a.desde - b.desde;
    if (a.hasta !== b.hasta) return a.hasta - b.hasta;
    return ORDEN_PROMOCION.indexOf(a.promocion) - ORDEN_PROMOCION.indexOf(b.promocion);
  });
  return movimientos;
}

function existeMovimientoLegal(varianteId: VarianteId, tablero: Tablero, turno: Bando): boolean {
  const variante = varianteDe(varianteId);
  for (let desde = 0; desde < 36; desde += 1) {
    const pieza = tablero[desde] ?? null;
    if (pieza === null || pieza.bando !== turno) continue;
    for (const objetivo of objetivosPseudo(tablero, turno, desde)) {
      if (objetivo.esPromocion) {
        for (const promocion of variante.promociones) {
          const nuevo = simularMovimiento(tablero, desde, objetivo.hasta, turno, promocion);
          if (reySeguro(nuevo, turno)) return true;
        }
      } else {
        const nuevo = simularMovimiento(tablero, desde, objetivo.hasta, turno, pieza.tipo);
        if (reySeguro(nuevo, turno)) return true;
      }
    }
  }
  return false;
}

interface AnalisisPosicion {
  readonly enJaque: boolean;
  readonly hayMovimientosLegales: boolean;
}

function analizarPosicion(variante: VarianteId, tablero: Tablero, turno: Bando): AnalisisPosicion {
  const rey = indiceRey(tablero, turno);
  const enJaque = rey !== null && estaCasillaAtacada(tablero, rey, contrario(turno));
  const hayMovimientosLegales = existeMovimientoLegal(variante, tablero, turno);
  return { enJaque, hayMovimientosLegales };
}

export function crearEstadoInicial(variante: VarianteId = VARIANTE_PREDETERMINADA): EstadoPartida {
  if (!esVarianteId(variante)) throw new Error("Variante desconocida");
  const datos = varianteDe(variante);
  const celdas: Celda[] = new Array<Celda>(36).fill(null);
  for (let columna = 0; columna < 6; columna += 1) {
    const tipo = datos.filaPrincipal[columna] as TipoPieza;
    celdas[columna] = { tipo, bando: "blancas" };
    celdas[6 + columna] = { tipo: "P", bando: "blancas" };
    celdas[24 + columna] = { tipo: "P", bando: "negras" };
    celdas[30 + columna] = { tipo, bando: "negras" };
  }
  const turno: Bando = "blancas";
  const tablero: Tablero = celdas;
  const clave = clavePosicion(tablero, turno);
  const base: EstadoPartida = {
    variante,
    tablero,
    turno,
    mediosMovimientos: 0,
    apariciones: { [clave]: 1 },
    historial: [],
    terminacion: null,
  };
  return { ...base, terminacion: evaluarTerminacion(base) };
}

function clonarAparicionesValidas(valor: unknown): Record<string, number> | null {
  if (!esObjetoPlano(valor)) return null;
  const claves = Object.keys(valor);
  if (claves.length === 0) return null;
  const resultado: Record<string, number> = {};
  for (const clave of claves) {
    const cuenta = valor[clave];
    if (typeof cuenta !== "number" || !Number.isInteger(cuenta) || cuenta < 1) return null;
    if (parsearPosicion(clave) === null) return null;
    resultado[clave] = cuenta;
  }
  return resultado;
}

function posicionDesdeEntrada(
  posicion: string | { readonly tablero: Tablero; readonly turno: Bando },
): { tablero: Tablero; turno: Bando } | null {
  if (typeof posicion === "string") return parsearPosicion(posicion);
  if (!esObjetoPlano(posicion)) return null;
  const tablero = posicion.tablero;
  const turno = posicion.turno;
  if (!esTableroForma(tablero) || !esBandoValor(turno)) return null;
  if (!posicionCoherente(tablero, turno)) return null;
  return { tablero, turno };
}

/**
 * Construye un estado de posición arbitraria para pruebas, fixtures y puzzles.
 * El historial queda vacío y el estado no es una instantánea persistible:
 * `validarEstadoExterno` solo acepta estados reconstruibles desde la posición
 * inicial, así que rechazará el resultado de esta función.
 */
export function crearEstadoDesdePosicion(
  variante: VarianteId,
  posicion: string | { readonly tablero: Tablero; readonly turno: Bando },
  opciones?: {
    readonly mediosMovimientos?: number | undefined;
    readonly apariciones?: Readonly<Record<string, number>> | undefined;
  },
): EstadoPartida | null {
  if (!esVarianteId(variante)) return null;
  const datosPosicion = posicionDesdeEntrada(posicion);
  if (datosPosicion === null) return null;
  const datosVariante = varianteDe(variante);
  if (!compatibleConVariante(datosPosicion.tablero, datosVariante)) return null;
  if (opciones !== undefined && !esObjetoPlano(opciones)) return null;
  const op = opciones ?? {};

  let mediosMovimientos = 0;
  if (op.mediosMovimientos !== undefined) {
    if (
      typeof op.mediosMovimientos !== "number" ||
      !Number.isInteger(op.mediosMovimientos) ||
      op.mediosMovimientos < 0
    ) {
      return null;
    }
    mediosMovimientos = op.mediosMovimientos;
  }

  const tablero = clonarTablero(datosPosicion.tablero);
  const turno = datosPosicion.turno;
  const clave = clavePosicion(tablero, turno);
  let apariciones: Record<string, number>;
  if (op.apariciones === undefined) {
    apariciones = { [clave]: 1 };
  } else {
    const validadas = clonarAparicionesValidas(op.apariciones);
    if (validadas === null) return null;
    if ((validadas[clave] ?? 0) < 1) return null;
    apariciones = validadas;
  }

  const base: EstadoPartida = {
    variante,
    tablero,
    turno,
    mediosMovimientos,
    apariciones,
    historial: [],
    terminacion: null,
  };
  return { ...base, terminacion: evaluarTerminacion(base) };
}

export function movimientosLegales(estado: EstadoPartida): readonly Movimiento[] {
  if (estado.terminacion !== null) return [];
  return generarMovimientosLegales(estado.variante, estado.tablero, estado.turno);
}

export function estaEnJaque(estado: EstadoPartida): boolean {
  const rey = indiceRey(estado.tablero, estado.turno);
  if (rey === null) return false;
  return estaCasillaAtacada(estado.tablero, rey, contrario(estado.turno));
}

export function esJaqueMate(estado: EstadoPartida): boolean {
  const analisis = analizarPosicion(estado.variante, estado.tablero, estado.turno);
  return analisis.enJaque && !analisis.hayMovimientosLegales;
}

export function esAhogado(estado: EstadoPartida): boolean {
  const analisis = analizarPosicion(estado.variante, estado.tablero, estado.turno);
  return !analisis.enJaque && !analisis.hayMovimientosLegales;
}

function colorCasilla(casilla: number): number {
  const fila = Math.floor(casilla / 6);
  const columna = casilla % 6;
  return (fila + columna) % 2;
}

export function esPosicionMuerta(tablero: Tablero): boolean {
  if (!esTableroForma(tablero)) return false;
  const lados: Record<Bando, PiezaConIndice[]> = { blancas: [], negras: [] };
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza === null) continue;
    if (pieza.tipo === "P" || pieza.tipo === "R" || pieza.tipo === "Q") return false;
    lados[pieza.bando].push({ tipo: pieza.tipo, indice: casilla });
  }
  const reyesBlancas = lados.blancas.filter((p) => p.tipo === "K").length;
  const reyesNegras = lados.negras.filter((p) => p.tipo === "K").length;
  if (reyesBlancas !== 1 || reyesNegras !== 1) return false;

  const extrasBlancas = lados.blancas.filter((p) => p.tipo !== "K");
  const extrasNegras = lados.negras.filter((p) => p.tipo !== "K");
  const esUnAlfil = (extras: readonly PiezaConIndice[]): boolean =>
    extras.length === 1 && extras[0]?.tipo === "B";
  const esUnCaballo = (extras: readonly PiezaConIndice[]): boolean =>
    extras.length === 1 && extras[0]?.tipo === "N";
  const esDosAlfilesMismoColor = (extras: readonly PiezaConIndice[]): boolean => {
    if (extras.length !== 2) return false;
    const [primero, segundo] = extras;
    if (primero === undefined || segundo === undefined) return false;
    if (primero.tipo !== "B" || segundo.tipo !== "B") return false;
    return colorCasilla(primero.indice) === colorCasilla(segundo.indice);
  };

  if (extrasBlancas.length === 0 && extrasNegras.length === 0) return true;
  if (extrasBlancas.length === 0 && (esUnAlfil(extrasNegras) || esUnCaballo(extrasNegras))) return true;
  if (extrasNegras.length === 0 && (esUnAlfil(extrasBlancas) || esUnCaballo(extrasBlancas))) return true;
  if (esUnAlfil(extrasBlancas) && esUnAlfil(extrasNegras)) {
    const alfilBlanco = extrasBlancas[0];
    const alfilNegro = extrasNegras[0];
    if (alfilBlanco !== undefined && alfilNegro !== undefined) {
      return colorCasilla(alfilBlanco.indice) === colorCasilla(alfilNegro.indice);
    }
  }
  if (extrasBlancas.length === 0 && esDosAlfilesMismoColor(extrasNegras)) return true;
  if (extrasNegras.length === 0 && esDosAlfilesMismoColor(extrasBlancas)) return true;
  return false;
}

export function evaluarTerminacion(estado: EstadoPartida): Terminacion | null {
  const analisis = analizarPosicion(estado.variante, estado.tablero, estado.turno);
  if (!analisis.hayMovimientosLegales) {
    if (analisis.enJaque) return { resultado: contrario(estado.turno), motivo: "jaque_mate" };
    return { resultado: "tablas", motivo: "ahogado" };
  }
  if (esPosicionMuerta(estado.tablero)) {
    return { resultado: "tablas", motivo: "posicion_muerta" };
  }
  const clave = clavePosicion(estado.tablero, estado.turno);
  if ((estado.apariciones[clave] ?? 0) >= 3) {
    return { resultado: "tablas", motivo: "triple_repeticion" };
  }
  if (estado.mediosMovimientos >= 100) {
    return { resultado: "tablas", motivo: "cien_medios_movimientos" };
  }
  return null;
}

export function mismoMovimiento(a: Movimiento, b: Movimiento): boolean {
  return a.desde === b.desde && a.hasta === b.hasta && a.promocion === b.promocion;
}

function esMovimientoForma(valor: unknown): valor is Movimiento {
  if (!esObjetoPlano(valor)) return false;
  const desde = valor.desde;
  const hasta = valor.hasta;
  const promocion = valor.promocion;
  if (typeof desde !== "number" || !Number.isInteger(desde) || desde < 0 || desde > 35) return false;
  if (typeof hasta !== "number" || !Number.isInteger(hasta) || hasta < 0 || hasta > 35) return false;
  return promocion === null || typeof promocion === "string";
}

function esEstadoBasico(valor: unknown): valor is EstadoPartida {
  if (!esObjetoPlano(valor)) return false;
  if (!esVarianteId(valor.variante)) return false;
  if (!esTableroForma(valor.tablero)) return false;
  if (!esBandoValor(valor.turno)) return false;
  const medios = valor.mediosMovimientos;
  if (typeof medios !== "number" || !Number.isInteger(medios) || medios < 0) return false;
  if (!esObjetoPlano(valor.apariciones)) return false;
  if (!Array.isArray(valor.historial)) return false;
  return valor.terminacion === null || esObjetoPlano(valor.terminacion);
}

export function aplicarMovimiento(estado: EstadoPartida, movimiento: Movimiento): ResultadoTransicion {
  if (!esEstadoBasico(estado) || !esMovimientoForma(movimiento)) {
    return { ok: false, motivo: "entrada_invalida" };
  }
  if (estado.terminacion !== null) return { ok: false, motivo: "partida_terminada" };

  const variante = varianteDe(estado.variante);
  const pieza = estado.tablero[movimiento.desde] ?? null;
  if (pieza === null || pieza.bando !== estado.turno) return { ok: false, motivo: "jugada_ilegal" };
  const objetivo = objetivosPseudo(estado.tablero, estado.turno, movimiento.desde).find(
    (candidato) => candidato.hasta === movimiento.hasta,
  );
  if (objetivo === undefined) return { ok: false, motivo: "jugada_ilegal" };

  let promocion: PiezaPromocion | null = null;
  if (objetivo.esPromocion) {
    if (movimiento.promocion === null) return { ok: false, motivo: "promocion_invalida" };
    if (!variante.promociones.includes(movimiento.promocion as PiezaPromocion)) {
      return { ok: false, motivo: "promocion_invalida" };
    }
    promocion = movimiento.promocion as PiezaPromocion;
  } else if (movimiento.promocion !== null) {
    return { ok: false, motivo: "promocion_invalida" };
  }

  const tipoFinal: TipoPieza = promocion ?? pieza.tipo;
  const tableroNuevo = simularMovimiento(
    estado.tablero,
    movimiento.desde,
    movimiento.hasta,
    estado.turno,
    tipoFinal,
  );
  if (!reySeguro(tableroNuevo, estado.turno)) return { ok: false, motivo: "jugada_ilegal" };

  const turnoNuevo = contrario(estado.turno);
  const mediosMovimientos = pieza.tipo === "P" || objetivo.captura ? 0 : estado.mediosMovimientos + 1;
  const nuevoHistorial: Movimiento[] = [
    ...estado.historial,
    { desde: movimiento.desde, hasta: movimiento.hasta, promocion },
  ];
  const nuevasApariciones: Record<string, number> = { ...estado.apariciones };
  const clave = clavePosicion(tableroNuevo, turnoNuevo);
  nuevasApariciones[clave] = (nuevasApariciones[clave] ?? 0) + 1;

  const base: EstadoPartida = {
    variante: estado.variante,
    tablero: tableroNuevo,
    turno: turnoNuevo,
    mediosMovimientos,
    apariciones: nuevasApariciones,
    historial: nuevoHistorial,
    terminacion: null,
  };
  return { ok: true, estado: { ...base, terminacion: evaluarTerminacion(base) } };
}

export function abandonar(estado: EstadoPartida, bando: Bando): ResultadoTransicion {
  if (!esEstadoBasico(estado) || !esBandoValor(bando)) return { ok: false, motivo: "entrada_invalida" };
  if (estado.terminacion !== null) return { ok: false, motivo: "partida_terminada" };
  const resultado: ResultadoPartida = bando === "blancas" ? "negras" : "blancas";
  return { ok: true, estado: { ...estado, terminacion: { resultado, motivo: "abandono" } } };
}

function esTerminacionForma(valor: unknown): valor is Terminacion {
  if (!esObjetoPlano(valor)) return false;
  const resultado = valor.resultado;
  const motivo = valor.motivo;
  return (
    typeof resultado === "string" &&
    (RESULTADOS as readonly string[]).includes(resultado) &&
    typeof motivo === "string" &&
    (MOTIVOS as readonly string[]).includes(motivo)
  );
}

function mismasApariciones(
  izquierda: Readonly<Record<string, number>>,
  derecha: Readonly<Record<string, number>>,
): boolean {
  const clavesIzquierda = Object.keys(izquierda);
  const clavesDerecha = Object.keys(derecha);
  if (clavesIzquierda.length !== clavesDerecha.length) return false;
  return clavesIzquierda.every(
    (clave) => Object.hasOwn(derecha, clave) && izquierda[clave] === derecha[clave],
  );
}

function igualTerminacion(izquierda: Terminacion | null, derecha: Terminacion | null): boolean {
  if (izquierda === null || derecha === null) return izquierda === derecha;
  return izquierda.resultado === derecha.resultado && izquierda.motivo === derecha.motivo;
}

export function validarEstadoExterno(entrada: unknown): EstadoPartida | null {
  if (!esObjetoPlano(entrada)) return null;
  const variante = entrada.variante;
  if (!esVarianteId(variante)) return null;
  const tableroEntrada = entrada.tablero;
  if (!esTableroForma(tableroEntrada)) return null;
  const turnoEntrada = entrada.turno;
  if (!esBandoValor(turnoEntrada)) return null;
  const mediosEntrada = entrada.mediosMovimientos;
  if (typeof mediosEntrada !== "number" || !Number.isInteger(mediosEntrada) || mediosEntrada < 0) return null;
  const aparicionesEntrada = clonarAparicionesValidas(entrada.apariciones);
  if (aparicionesEntrada === null) return null;
  const historialValor = entrada.historial;
  if (!Array.isArray(historialValor)) return null;
  const historial: Movimiento[] = [];
  for (const item of historialValor) {
    if (!esMovimientoForma(item)) return null;
    historial.push(item);
  }
  const terminacionEntrada = entrada.terminacion;
  if (terminacionEntrada !== null && !esTerminacionForma(terminacionEntrada)) return null;

  let reconstruido = crearEstadoInicial(variante);
  for (const movimiento of historial) {
    if (reconstruido.terminacion !== null) return null;
    const resultado = aplicarMovimiento(reconstruido, movimiento);
    if (!resultado.ok) return null;
    reconstruido = resultado.estado;
  }

  if (serializarTablero(reconstruido.tablero) !== serializarTablero(tableroEntrada)) return null;
  if (turnoEntrada !== reconstruido.turno) return null;
  if (mediosEntrada !== reconstruido.mediosMovimientos) return null;
  if (!mismasApariciones(aparicionesEntrada, reconstruido.apariciones)) return null;

  if (reconstruido.terminacion !== null) {
    if (!igualTerminacion(terminacionEntrada, reconstruido.terminacion)) return null;
    return reconstruido;
  }
  if (terminacionEntrada === null) return reconstruido;
  if (terminacionEntrada.motivo !== "abandono") return null;
  if (terminacionEntrada.resultado === "tablas") return null;
  return {
    ...reconstruido,
    terminacion: { resultado: terminacionEntrada.resultado, motivo: "abandono" },
  };
}
