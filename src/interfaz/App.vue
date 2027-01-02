<script lang="ts">
/**
 * Jade VI — raíz de la interfaz. Orquesta vistas, partida, IA en segundo
 * plano, persistencia y progresión. Las reglas viven en el motor; el ciclo de
 * partida, en el dominio; aquí solo se conecta todo.
 */
import { defineComponent, markRaw } from "vue";
import { LECCIONES } from "../academia/index.ts";
import {
  abandonarPartida,
  aplicarMovimientoHumano,
  aplicarRespuestaMaquina,
  avisoPartida,
  type ColorElegido,
  crearPartida,
  crearSerie,
  deshacerPermitido,
  deshacerRonda,
  esTurnoHumano,
  esTurnoMaquina,
  type ModoJuego,
  motivoTerminacion,
  type Partida,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
  partidaTerminada,
  type Resultado,
  registrarAviso,
  registrarSugerencia,
  resultadoPartida,
  resultadoSerie,
  type Serie,
  serieTerminada,
} from "../dominio/index.ts";
import { NIVELES_IA, type NivelIa, type ResultadoBusqueda } from "../ia/index.ts";
import {
  aplicarMovimiento,
  type Bando,
  crearEstadoInicial,
  estaEnJaque,
  type Movimiento,
  type Pieza,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import {
  type Almacen,
  type Apariencia,
  borrarInstantanea,
  CLAVES,
  cargarInstantanea,
  cargarPreferencias,
  crearAlmacenMemoria,
  guardarInstantanea,
  guardarPreferencias,
  type Instantanea,
  PREFERENCIAS_POR_DEFECTO,
  type Preferencias,
} from "../persistencia/index.ts";
import {
  cargarHistorial,
  cargarLogros,
  estadoLogros,
  historialDePersonaje,
  LOGROS_POR_PERSONAJE_VACIO,
  type Logro,
  type LogrosPorPersonaje,
  type RegistroPartida,
} from "../progresion/index.ts";
import Academia from "./Academia.vue";
import { crearAlmacenLocal } from "./almacen-local.ts";
import {
  anuncioAviso,
  anuncioErrorIa,
  anuncioJugadaHumana,
  anuncioJugadaMaquina,
  anuncioResultado,
  anuncioSugerencia,
  anuncioTurno,
} from "./anuncios.ts";
import {
  ICONOS_MENU,
  imagenCondecoracion,
  imagenPieza,
  MEDALLON_CABECERA,
  RETRATO_MEDALLON_PERSONAJE,
  RETRATO_MEDALLON_RIVAL,
  RETRATO_PERSONAJE,
  RETRATO_RIVAL,
  rutaPublica,
} from "./arte.ts";
import BandejaCapturas from "./BandejaCapturas.vue";
import CabeceraSeccion from "./CabeceraSeccion.vue";
import { cerrarPartidaEnAlmacen, idPartidaConRonda, type ResultadoCierre } from "./cierre.ts";
import { atraparFocoEnEvento, ControlFoco, enfocarDialogo } from "./control-foco.ts";
import {
  abrirFicha as abrirFichaEnEstado,
  type Confirmacion,
  cerrarFicha as cerrarFichaEnEstado,
  fichaModalAbierta,
  iniciarSalidaFicha,
  limpiarModales as limpiarEstadoModales,
  type Modal,
  modalAbierto,
  prepararModal,
  terminarSalidaFicha,
} from "./dialogos.ts";
import {
  crearGestorEscenas,
  type GestorEscenas,
  observarTemaSistema,
  prefiereTemaClaro,
  temaEfectivo,
} from "./escena-tema.ts";
import FichaPersonaje from "./FichaPersonaje.vue";
import type { FichaReferencia } from "./fichas.ts";
import { fechaHoyIso, formatearDuracion, nombrePieza, notacionMovimiento } from "./formato.ts";
import Icono from "./Icono.vue";
import { crearGestorIa, type FuenteIa, type GestorIa } from "./ia-gestor.ts";
import PanelJugador from "./PanelJugador.vue";
import PreparacionPartida from "./PreparacionPartida.vue";
import { duracionTransicionVista, prefiereMovimientoReducido, vRevelar } from "./revelar.ts";
import SeparadorOrnamental from "./SeparadorOrnamental.vue";
import {
  almacenSoloLectura,
  mismasPreferencias,
  suscribirSincronizacionPestanas,
} from "./sincronizacion-pestanas.ts";
import { crearReproductorSonido, type EventoSonido, type ReproductorSonido } from "./sonido.ts";
import TableroAjedrez from "./TableroAjedrez.vue";
import TableroDemo from "./TableroDemo.vue";
import { type ClaveTexto, t } from "./textos.ts";
import VistaProgreso from "./VistaProgreso.vue";
import VitrinaLogros, { type LogroVitrina } from "./VitrinaLogros.vue";

export { RETRATO_PERSONAJE, RETRATO_RIVAL };

type Vista = "inicio" | "configuracion" | "juego" | "progreso" | "academia";

interface CapturaVista {
  readonly clave: string;
  readonly imagen: string;
  readonly etiqueta: string;
  readonly cantidad: number;
}

export const DURACION_CELEBRACION_MS = 1600;
export const DURACION_RESPLANDOR_MS = 1100;
export const CIELOS_CABECERA = [
  rutaPublica("/art/jade-vi/cabeceras/palacio.webp"),
  rutaPublica("/art/jade-vi/cabeceras/palacio-nocturno.webp"),
  rutaPublica("/art/jade-vi/cabeceras/jardin-amanecer.webp"),
  rutaPublica("/art/jade-vi/cabeceras/jardin-ocaso.webp"),
  rutaPublica("/art/jade-vi/cabeceras/montanas.webp"),
] as const;

const POSICION_CIELO: Readonly<Record<string, string>> = {
  [CIELOS_CABECERA[0]]: "center 42%",
  [CIELOS_CABECERA[1]]: "center 45%",
  [CIELOS_CABECERA[2]]: "center 56%",
  [CIELOS_CABECERA[3]]: "center 52%",
  [CIELOS_CABECERA[4]]: "center 48%",
};

const AVISO_OTRA_PESTANA =
  "Otra pestaña ha modificado la partida guardada; no se sobrescribirá ni se guardará esta.";
const AVISO_PARTIDA_INCOMPATIBLE =
  "La partida guardada usa una versión no admitida; no se sobrescribirá ni se guardará esta.";

const CLAVES_ESTADO_RESULTADO: Readonly<Record<Resultado, ClaveTexto>> = {
  victoria: "juego.victoria",
  derrota: "juego.derrota",
  tablas: "juego.tablas",
};

const CLAVES_RESULTADO_VISTA: Readonly<
  Record<Resultado, { readonly titulo: ClaveTexto; readonly texto: ClaveTexto }>
> = {
  victoria: { titulo: "resultado.victoria.titulo", texto: "resultado.victoria.texto" },
  derrota: { titulo: "resultado.derrota.titulo", texto: "resultado.derrota.texto" },
  tablas: { titulo: "resultado.tablas.titulo", texto: "resultado.tablas.texto" },
};

const VISTA_CONFIRMACION: Readonly<
  Record<
    Exclude<Confirmacion, null>,
    { readonly titulo: ClaveTexto; readonly no: ClaveTexto; readonly si: ClaveTexto; readonly clase: string }
  >
> = {
  nueva: {
    titulo: "juego.confirmarNueva",
    no: "juego.confirmarNo",
    si: "juego.confirmarSi",
    clase: "primario",
  },
  abandono: {
    titulo: "juego.confirmarAbandono",
    no: "juego.confirmarAbandonoNo",
    si: "juego.confirmarAbandonoSi",
    clase: "destructivo",
  },
};

/**
 * Fuente del cálculo: Web Worker real si el navegador lo permite; en entornos
 * sin Worker (pruebas jsdom) se ejecuta en un microtask con la misma IA, de
 * forma asíncrona y acotada por el presupuesto del nivel.
 */
function crearFuenteNavegador(): FuenteIa | null {
  if (typeof Worker !== "undefined") {
    try {
      return new Worker(new URL("./ia.worker.ts", import.meta.url), {
        type: "module",
      }) as unknown as FuenteIa;
    } catch {
      // Entorno sin soporte real de workers: se usa el cálculo asíncrono.
    }
  }
  const fuente: FuenteIa = {
    onmessage: null,
    onerror: null,
    postMessage: (peticion) => {
      queueMicrotask(async () => {
        try {
          const { ejecutarBusquedaIa, leerPeticionIa } = await import("./ia-ejecucion.ts");
          const resultado = ejecutarBusquedaIa(leerPeticionIa(peticion, peticion.id));
          fuente.onmessage?.({ data: { tipo: "resultado", id: peticion.id, resultado } });
        } catch (error) {
          fuente.onmessage?.({
            data: {
              tipo: "error",
              id: peticion.id,
              mensaje: error instanceof Error ? error.message : "Error desconocido",
            },
          });
        }
      });
    },
    terminate: () => undefined,
  };
  return fuente;
}

export default defineComponent({
  name: "AppJadeVi",
  components: {
    Academia,
    BandejaCapturas,
    CabeceraSeccion,
    FichaPersonaje,
    Icono,
    PanelJugador,
    PreparacionPartida,
    SeparadorOrnamental,
    TableroAjedrez,
    TableroDemo,
    VistaProgreso,
    VitrinaLogros,
  },
  directives: { revelar: vRevelar },
  data() {
    return {
      medallones: MEDALLON_CABECERA,
      vista: "inicio" as Vista,
      vistaPreviaMovimiento: null as Vista | null,
      leccionAcademia: null as string | null,
      academiaVersion: 0,
      cielo: (CIELOS_CABECERA[Math.floor(Math.random() * CIELOS_CABECERA.length)] ??
        CIELOS_CABECERA[0]) as string,
      apariencia: "" as Apariencia,
      sonidoActivo: true,
      nivel: "normal" as NivelIa,
      modo: "clasica" as ModoJuego,
      variante: "imperial" as VarianteId,
      color: "blancas" as ColorElegido,
      ayudasActivas: true,
      personaje: "estratega" as PersonajeHumano,
      partida: null as Partida | null,
      partidaCerradaId: null as string | null,
      serie: null as Serie | null,
      historial: [] as readonly RegistroPartida[],
      logros: LOGROS_POR_PERSONAJE_VACIO as LogrosPorPersonaje,
      instantaneaPendiente: null as Instantanea | null,
      almacenLleno: false,
      anuncio: "",
      mensajeAyuda: "",
      sugerencia: null as Movimiento | null,
      pensando: false,
      pensandoSugerencia: false,
      errorMaquina: false,
      celebracionVictoria: false,
      logroActual: null as Logro | null,
      logrosPendientes: [] as Logro[],
      resplandorPendiente: [] as Logro[],
      logrosResaltados: [] as Logro[],
      temporizadorCelebracion: null as number | null,
      temporizadorResplandor: null as number | null,
      resultadoAbierto: false,
      confirmacion: null as Confirmacion,
      fichaAbierta: null as FichaReferencia | null,
      fichaEnCierre: false,
      hoy: "",
      ahoraMs: 0,
      inicioMs: 0,
      duracionFinalMs: 0,
      secuenciaId: 0,
      reloj: null as number | null,
      almacen: null as Almacen | null,
      almacenLectura: null as Almacen | null,
      bloqueoGuardado: "ninguno" as "ninguno" | "incompatible" | "otra-pestana",
      avisoGuardado: "",
      detenerSincronizacionPestanas: null as (() => void) | null,
      gestor: null as GestorIa | null,
      reproductor: null as ReproductorSonido | null,
      cargandoEstado: true,
      solicitudMaquina: 0,
      solicitudSugerencia: 0,
      escenas: null as GestorEscenas | null,
      detenerTemaSistema: null as (() => void) | null,
      foco: markRaw(new ControlFoco()),
    };
  },
  computed: {
    duracionMovimientoVista(): { enter: number; leave: number } {
      return duracionTransicionVista(this.vista, this.vistaPreviaMovimiento, prefiereMovimientoReducido());
    },
    navegacion(): {
      vista: Vista;
      icono: string;
      clave: ClaveTexto;
    }[] {
      return [
        { vista: "inicio", icono: ICONOS_MENU.inicio, clave: "nav.inicio" },
        { vista: "juego", icono: ICONOS_MENU.jugar, clave: "nav.jugar" },
        { vista: "academia", icono: ICONOS_MENU.academia, clave: "nav.academia" },
        { vista: "progreso", icono: ICONOS_MENU.progreso, clave: "nav.progreso" },
        { vista: "configuracion", icono: ICONOS_MENU.configuracion, clave: "nav.configuracion" },
      ];
    },
    iconoSonido(): string {
      return this.sonidoActivo ? ICONOS_MENU.sonidoActivo : ICONOS_MENU.sonidoSilenciado;
    },
    iconoApariencia(): string {
      return this.apariencia === "light"
        ? ICONOS_MENU.temaClaro
        : this.apariencia === "dark"
          ? ICONOS_MENU.temaOscuro
          : ICONOS_MENU.temaAutomatico;
    },
    posicionCielo(): string {
      return POSICION_CIELO[this.cielo] ?? "center 46%";
    },
    preferencias(): Preferencias {
      return {
        apariencia: this.apariencia,
        sonido: this.sonidoActivo,
        nivel: this.nivel,
        modo: this.modo,
        variante: this.variante,
        color: this.color,
        ayudas: this.ayudasActivas,
        personaje: this.personaje,
      };
    },
    nivelesDisponibles(): readonly NivelIa[] {
      return NIVELES_IA;
    },
    personajesDisponibles(): readonly PersonajeHumano[] {
      return PERSONAJES_HUMANOS;
    },
    leccionesAcademia() {
      return LECCIONES;
    },
    indicadoresInicio(): {
      valor: number;
      clave: ClaveTexto;
      descripcion: ClaveTexto;
      accion: ClaveTexto;
      medallon: string;
      vista: Vista;
    }[] {
      return [
        {
          valor: Object.keys(VARIANTES).length,
          clave: "inicio.indicador.variantes",
          descripcion: "inicio.varianteDesc",
          accion: "inicio.varianteAccion",
          medallon: rutaPublica("/art/jade-vi/portada/variants-medallion.webp"),
          vista: "configuracion",
        },
        {
          valor: this.personajesDisponibles.length,
          clave: "inicio.indicador.personalidades",
          descripcion: "inicio.personalidadDesc",
          accion: "inicio.personalidadAccion",
          medallon: rutaPublica("/art/jade-vi/portada/personalities-medallion.webp"),
          vista: "configuracion",
        },
        {
          valor: this.nivelesDisponibles.length,
          clave: "inicio.indicador.adversarios",
          descripcion: "inicio.adversariosDesc",
          accion: "inicio.adversariosAccion",
          medallon: rutaPublica("/art/jade-vi/portada/opponents-medallion.webp"),
          vista: "configuracion",
        },
        {
          valor: this.logrosVista.length,
          clave: "inicio.indicador.condecoraciones",
          descripcion: "inicio.vitrinaSubtitulo",
          accion: "inicio.vitrinaAccion",
          medallon: rutaPublica("/art/jade-vi/portada/honors-medallion.webp"),
          vista: "progreso",
        },
      ];
    },
    variantesInicio(): {
      id: VarianteId;
      nombre: string;
      descripcion: string;
      fila: string;
      promociones: string;
    }[] {
      return Object.values(VARIANTES).map((variante) => ({
        id: variante.id,
        nombre: variante.nombre,
        descripcion: this.texto(`config.variante.desc.${variante.id}` as ClaveTexto),
        fila: variante.filaPrincipal,
        promociones: variante.promociones
          .map((pieza) => this.texto(`pieza.${pieza}` as ClaveTexto))
          .join(", "),
      }));
    },
    orientacion(): Bando {
      return this.partida?.colorHumano === "negras" ? "negras" : "blancas";
    },
    ultimoMovimiento(): Movimiento | null {
      return this.partida?.estado.historial.at(-1) ?? null;
    },
    turnoMaquina(): boolean {
      return this.partida !== null && esTurnoMaquina(this.partida);
    },
    puedeElegirFicha(): boolean {
      return this.vista === "inicio" || this.vista === "configuracion";
    },
    fichaModalAbierta(): boolean {
      return fichaModalAbierta(this);
    },
    puedeJugar(): boolean {
      return (
        this.partida !== null &&
        esTurnoHumano(this.partida) &&
        !this.pensando &&
        this.modal === null &&
        !this.fichaModalAbierta
      );
    },
    bloqueadoTablero(): boolean {
      return !this.puedeJugar || this.vista !== "juego";
    },
    deshacerDisponible(): boolean {
      return (
        this.partida !== null &&
        !partidaTerminada(this.partida) &&
        this.modal === null &&
        !this.fichaModalAbierta &&
        !this.pensando &&
        deshacerPermitido(this.partida)
      );
    },
    sugerirDisponible(): boolean {
      return (
        this.partida !== null &&
        esTurnoHumano(this.partida) &&
        this.modal === null &&
        !this.fichaModalAbierta &&
        !this.pensando &&
        !this.pensandoSugerencia &&
        this.ayudasActivas
      );
    },
    avisoDisponible(): boolean {
      return this.sugerirDisponible;
    },
    enJaque(): boolean {
      return this.partida !== null && !partidaTerminada(this.partida) && estaEnJaque(this.partida.estado);
    },
    estadoTexto(): string {
      const partida = this.partida;
      if (!partida) return "";
      if (partidaTerminada(partida)) {
        return this.texto(CLAVES_ESTADO_RESULTADO[resultadoPartida(partida) ?? "tablas"]);
      }
      if (this.pensando || esTurnoMaquina(partida)) return this.texto("juego.turnoMaquina");
      return this.texto("juego.turnoTu");
    },
    modal(): Modal {
      return modalAbierto(this.vista, this);
    },
    confirmacionVista(): (typeof VISTA_CONFIRMACION)[Exclude<Confirmacion, null>] {
      return VISTA_CONFIRMACION[this.confirmacion ?? "nueva"];
    },
    resultadoVista(): { titulo: string; texto: string; motivo: string } | null {
      const partida = this.partida;
      if (!partida || !partidaTerminada(partida)) return null;
      const claves = CLAVES_RESULTADO_VISTA[resultadoPartida(partida) ?? "tablas"];
      const motivo = motivoTerminacion(partida);
      return {
        titulo: this.texto(claves.titulo),
        texto: this.texto(claves.texto),
        motivo: motivo ? this.texto(`motivo.${motivo}` as ClaveTexto) : "",
      };
    },
    serieCompleta(): boolean {
      return this.serie !== null && serieTerminada(this.serie);
    },
    serieAbierta(): boolean {
      return this.serie !== null && !serieTerminada(this.serie);
    },
    serieTerminadaVista(): string {
      const serie = this.serie;
      if (!serie || !serieTerminada(serie)) return "";
      const resultado = resultadoSerie(serie);
      if (resultado === "ganada") return this.texto("juego.serieGanada");
      if (resultado === "perdida") return this.texto("juego.seriePerdida");
      return this.texto("juego.serieEmpate");
    },
    rondaSerieMostrada(): number {
      const serie = this.serie;
      if (!serie) return 0;
      return serieTerminada(serie) ? Math.min(3, serie.ronda) : Math.min(3, serie.ronda + 1);
    },
    bandoRival(): Bando {
      const colorHumano = this.partida?.colorHumano ?? "blancas";
      return colorHumano === "blancas" ? "negras" : "blancas";
    },
    resultadoTipo(): Resultado | null {
      const partida = this.partida;
      if (!partida || !partidaTerminada(partida)) return null;
      return resultadoPartida(partida);
    },
    turnoDesafiante(): boolean {
      return this.partida !== null && esTurnoHumano(this.partida) && !this.pensando;
    },
    turnoAdversario(): boolean {
      return this.partida !== null && esTurnoMaquina(this.partida);
    },
    etiquetaTurno(): ClaveTexto {
      if (this.partida && partidaTerminada(this.partida)) return "juego.partidaFinalizada";
      if (this.turnoAdversario) return "juego.turnoAdversario";
      return "juego.turnoDesafiante";
    },
    clasesEstadoTurno(): Record<string, boolean> {
      const partida = this.partida;
      return {
        [`turno-${partida?.estado.turno ?? "blancas"}`]: true,
        "turno-desafiante": this.turnoDesafiante,
        "turno-adversario": this.turnoAdversario,
        "turno-pensando": this.pensando || this.turnoAdversario,
        "turno-jaque": this.enJaque,
        "turno-final": this.resultadoTipo !== null,
        [`resultado-${this.resultadoTipo ?? "en-curso"}`]: this.resultadoTipo !== null,
      };
    },
    capturasVista(): { desafiante: CapturaVista[]; adversario: CapturaVista[] } {
      const partida = this.partida;
      if (!partida) return { desafiante: [], adversario: [] };
      let estado = crearEstadoInicial(partida.estado.variante);
      const desafiante: Pieza[] = [];
      const adversario: Pieza[] = [];
      for (const movimiento of partida.estado.historial) {
        const capturada: Pieza | null = estado.tablero[movimiento.hasta] ?? null;
        const movedora: Pieza | null = estado.tablero[movimiento.desde] ?? null;
        if (capturada && movedora) {
          if (movedora.bando === partida.colorHumano) desafiante.push(capturada);
          else adversario.push(capturada);
        }
        const resultado = aplicarMovimiento(estado, movimiento);
        if (!resultado.ok) break;
        estado = resultado.estado;
      }
      return {
        desafiante: this.agruparCapturas(desafiante),
        adversario: this.agruparCapturas(adversario),
      };
    },
    movimientosVista(): { indice: number; notacion: string; bando: Bando; esUltima: boolean }[] {
      const historial = this.partida?.estado.historial ?? [];
      return historial.map((movimiento, indice) => ({
        indice: indice + 1,
        notacion: notacionMovimiento(movimiento),
        bando: indice % 2 === 0 ? "blancas" : "negras",
        esUltima: indice === historial.length - 1,
      }));
    },
    personajeVitrina(): PersonajeHumano {
      return this.vista === "juego" && this.partida ? this.partida.personaje : this.personaje;
    },
    logrosVista(): LogroVitrina[] {
      const personaje = this.personajeVitrina;
      return estadoLogros(historialDePersonaje(this.historial, personaje), this.logros[personaje] ?? []).map(
        (estado) => ({
          id: estado.id,
          nombre: this.texto(`logro.${estado.id}` as ClaveTexto),
          descripcion: this.texto(`logro.${estado.id}.desc` as ClaveTexto),
          desbloqueado: estado.conseguido,
          progresoTexto: this.texto("progreso.progresoLogro", {
            valor: estado.valor,
            meta: estado.meta,
          }),
        }),
      );
    },
    logrosDesbloqueados(): number {
      return this.logrosVista.filter((logro) => logro.desbloqueado).length;
    },
    logroActualVista(): { nombre: string; descripcion: string; imagen: string; personaje: string } | null {
      const id = this.logroActual;
      if (!id) return null;
      return {
        nombre: this.texto(`logro.${id}` as ClaveTexto),
        descripcion: this.texto(`logro.${id}.desc` as ClaveTexto),
        imagen: imagenCondecoracion(id, true),
        personaje: this.nombrePersonaje(this.partida?.personaje ?? this.personaje),
      };
    },
    partidaReanudable(): Partida | null {
      if (this.instantaneaPendiente) return this.instantaneaPendiente.partida;
      const partida = this.partida;
      if (!partida) return null;
      if (!partidaTerminada(partida)) return partida;
      return this.serie !== null && !serieTerminada(this.serie) ? partida : null;
    },
    particulasVictoria(): Record<string, string>[] {
      return Array.from({ length: 12 }, (_, indice) => ({
        "--p-x": `${6 + ((indice * 37 + 11) % 88)}%`,
        "--p-y": `${18 + ((indice * 29 + 7) % 72)}%`,
        "--p-tam": `${2 + (indice % 4)}px`,
        "--p-dx": `${((indice * 17) % 17) - 8}px`,
        "--p-dy": `${-(46 + ((indice * 23) % 42))}px`,
        "--p-retardo": `${(indice * 71) % 360}ms`,
        "--p-dur": `${1000 + ((indice * 137) % 401)}ms`,
      }));
    },
    retratoHumano(): string {
      return RETRATO_MEDALLON_PERSONAJE[this.partida?.personaje ?? this.personaje];
    },
    retratoRivalActual(): string {
      return RETRATO_MEDALLON_RIVAL[(this.partida?.nivel ?? this.nivel) as NivelIa];
    },
    imagenReyHumano(): string {
      return imagenPieza(this.partida?.colorHumano ?? "blancas", "K");
    },
    imagenReyRival(): string {
      return imagenPieza(this.bandoRival, "K");
    },
    ayudasUsadasHumano(): number {
      const ayudas = this.partida?.ayudas;
      if (!ayudas) return 0;
      return ayudas.sugerencias + ayudas.avisos + ayudas.deshaceres;
    },
    nombreHumano(): string {
      return this.partida ? this.nombrePersonaje(this.partida.personaje) : "";
    },
    nombreRivalActual(): string {
      return this.nombreRival(this.partida?.nivel ?? this.nivel);
    },
  },
  watch: {
    modal: {
      flush: "post",
      handler(tipo: Modal, anterior: Modal) {
        const sobreFicha = prepararModal(this, tipo);
        if (tipo !== null && anterior === null) {
          if (sobreFicha) this.foco.alAbrirModalSobreFicha();
          else this.foco.recordarActivo();
        }
        if (tipo === null && anterior !== null) {
          this.dispararResplandor();
          this.foco.alCerrarModal();
          return;
        }
        enfocarDialogo(tipo, this.$refs);
      },
    },
    fichaAbierta(nueva: FichaReferencia | null) {
      if (nueva !== null) return;
      void this.$nextTick().then(() => {
        if (!this.fichaEnCierre) this.restaurarFocoFicha();
      });
    },
    vista(nueva: Vista, anterior: Vista) {
      this.vistaPreviaMovimiento = anterior;
      if (nueva === "juego" && this.modal === null) this.dispararResplandor();
      if (nueva === "juego") this.desplazarHistorial();
    },
    movimientosVista: {
      flush: "post",
      handler(): void {
        this.desplazarHistorial();
      },
    },
    logroActual: {
      flush: "post",
      handler(logro: Logro | null) {
        if (!logro) return;
        const destino = this.$refs.dialogoLogro;
        if (destino instanceof HTMLElement) destino.focus();
      },
    },
    apariencia() {
      if (this.cargandoEstado) return;
      this.aplicarApariencia();
      this.persistirPreferencias();
    },
    sonidoActivo() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    nivel() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    modo() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    variante() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    color() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    ayudasActivas() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
    personaje() {
      if (!this.cargandoEstado) this.persistirPreferencias();
    },
  },
  created() {
    this.almacen = crearAlmacenLocal() ?? crearAlmacenMemoria();
    this.almacenLectura = almacenSoloLectura(this.almacen);
    this.gestor = markRaw(crearGestorIa(crearFuenteNavegador));
    this.reproductor = markRaw(crearReproductorSonido({ activo: () => this.sonidoActivo }));
    this.ahoraMs = Date.now();
    this.inicioMs = this.ahoraMs;
    this.hoy = fechaHoyIso();
    this.cargarEstado();
    this.cargandoEstado = false;
    this.escenas = markRaw(
      crearGestorEscenas({ temaInicial: temaEfectivo(this.apariencia, prefiereTemaClaro()) }),
    );
  },
  mounted() {
    this.aplicarApariencia();
    this.detenerTemaSistema = observarTemaSistema(() => {
      if (this.apariencia === "") this.aplicarApariencia();
    });
    this.detenerSincronizacionPestanas = suscribirSincronizacionPestanas({
      recargarHistorial: () => this.recargarHistorialRemoto(),
      recargarLogros: () => this.recargarLogrosRemotos(),
      bloquearInstantanea: () => this.bloquearPorInstantaneaRemota(),
      recargarPreferencias: () => this.aplicarPreferenciasRemotas(),
    });
  },
  beforeUnmount() {
    this.detenerSincronizacionPestanas?.();
    this.detenerSincronizacionPestanas = null;
    this.detenerTemaSistema?.();
    this.detenerTemaSistema = null;
    this.escenas?.disponer();
    this.escenas = null;
    this.limpiarCelebracion();
    this.cancelarResplandor();
    this.detenerReloj();
    this.cancelarIa();
    this.gestor?.terminar();
    if (this.partida && !partidaTerminada(this.partida)) this.persistirPartida();
  },
  methods: {
    rutaPublica,
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    nombreNivel(nivel: NivelIa): string {
      return this.texto(`nivel.${nivel}` as ClaveTexto);
    },
    nombreRival(nivel: NivelIa): string {
      return this.texto(`rival.${nivel}` as ClaveTexto);
    },
    retratoRival(nivel: NivelIa): string {
      return RETRATO_RIVAL[nivel];
    },
    nombrePersonaje(personaje: PersonajeHumano): string {
      return this.texto(`personaje.${personaje}` as ClaveTexto);
    },
    descripcionPersonaje(personaje: PersonajeHumano): string {
      return this.texto(`personaje.${personaje}.desc` as ClaveTexto);
    },
    retratoPersonaje(personaje: PersonajeHumano): string {
      return RETRATO_PERSONAJE[personaje];
    },
    nombreModo(modo: ModoJuego): string {
      return this.texto(`modo.${modo}` as ClaveTexto);
    },
    nombreVariante(variante: VarianteId): string {
      return VARIANTES[variante].nombre;
    },
    nombreBando(bando: Bando): string {
      return this.texto(bando === "blancas" ? "juego.blancas" : "juego.negras");
    },
    desplazarHistorial(): void {
      void this.$nextTick().then(() => {
        const lista = this.$refs.historialLista as HTMLOListElement | null | undefined;
        if (lista) lista.scrollTop = lista.scrollHeight;
      });
    },
    agruparCapturas(piezas: readonly Pieza[]): CapturaVista[] {
      const orden: readonly Pieza["tipo"][] = ["Q", "R", "B", "N", "P", "K"];
      const cuenta = new Map<Pieza["tipo"], { bando: Bando; cantidad: number }>();
      for (const pieza of piezas) {
        const actual = cuenta.get(pieza.tipo);
        if (actual) actual.cantidad += 1;
        else cuenta.set(pieza.tipo, { bando: pieza.bando, cantidad: 1 });
      }
      const grupos: CapturaVista[] = [];
      for (const tipo of orden) {
        const grupo = cuenta.get(tipo);
        if (!grupo) continue;
        const bando = grupo.bando;
        grupos.push({
          clave: `${bando}-${tipo}`,
          imagen: imagenPieza(bando, tipo),
          etiqueta: this.texto("juego.capturaAccesible", {
            pieza: nombrePieza(tipo),
            bando: this.nombreBando(bando),
            cantidad: grupo.cantidad,
          }),
          cantidad: grupo.cantidad,
        });
      }
      return grupos;
    },
    cambiarVista(vista: Vista, leccionAcademia: string | null = null): void {
      this.fichaAbierta = null;
      this.fichaEnCierre = false;
      if (vista === "juego") {
        this.abrirJuego();
        return;
      }
      if (this.vista === "juego") {
        this.cancelarIa();
        this.confirmacion = null;
      }
      if (vista === "progreso") this.hoy = fechaHoyIso();
      if (vista === "academia") {
        this.leccionAcademia = leccionAcademia;
        this.academiaVersion += 1;
      }
      this.vista = vista;
    },
    rotarCielo(): void {
      const cielos: readonly string[] = CIELOS_CABECERA;
      const actual = cielos.indexOf(this.cielo);
      this.cielo = cielos[(actual + 1) % cielos.length] ?? cielos[0] ?? "";
    },
    irAInicio(): void {
      this.rotarCielo();
      this.cambiarVista("inicio");
    },
    irAPreparar(): void {
      this.cambiarVista("configuracion");
    },
    abrirVariante(variante: VarianteId): void {
      this.cambiarPreferencias({ variante });
      this.persistirPreferencias();
      this.cambiarVista("configuracion");
    },
    portadaAcademia(id: string): string {
      return rutaPublica(`/art/jade-vi/academia-${id}.webp`);
    },
    abrirLeccionAcademia(id: string): void {
      this.cambiarVista("academia", id);
    },
    seleccionarPersonaje(personaje: PersonajeHumano): void {
      const anteriores = this.preferencias;
      this.personaje = personaje;
      this.sincronizarPartidaSinEmpezar(anteriores, false);
    },
    seleccionarNivel(nivel: NivelIa): void {
      const anteriores = this.preferencias;
      this.nivel = nivel;
      this.sincronizarPartidaSinEmpezar(anteriores, false);
    },
    abrirFicha(ficha: FichaReferencia): void {
      if (!this.fichaModalAbierta) this.foco.recordarFicha();
      abrirFichaEnEstado(this, ficha);
    },
    abrirFichaPersonaje(personaje: PersonajeHumano): void {
      this.abrirFicha({ tipo: "personaje", id: personaje });
    },
    abrirFichaRival(nivel: NivelIa): void {
      this.abrirFicha({ tipo: "rival", id: nivel });
    },
    cerrarFicha(): void {
      if (this.fichaAbierta === null) return;
      cerrarFichaEnEstado(this);
    },
    alIniciarSalidaFicha(): void {
      iniciarSalidaFicha(this, this.modal);
    },
    alTerminarSalidaFicha(): void {
      terminarSalidaFicha(this);
      void this.$nextTick().then(() => this.restaurarFocoFicha());
    },
    restaurarFocoFicha(): void {
      if (this.modal !== null || this.fichaModalAbierta) return;
      this.foco.alCerrarFicha();
    },
    elegirFicha(): void {
      const ficha = this.fichaAbierta;
      if (!ficha) return;
      if (ficha.tipo === "personaje") this.seleccionarPersonaje(ficha.id);
      else this.seleccionarNivel(ficha.id);
      cerrarFichaEnEstado(this);
    },
    abrirJuego(): void {
      if (this.partida && !partidaTerminada(this.partida)) {
        this.vista = "juego";
        if (esTurnoMaquina(this.partida) && !this.pensando) void this.jugarMaquina();
        return;
      }
      if (this.partida && partidaTerminada(this.partida)) {
        this.vista = "juego";
        this.resultadoAbierto = true;
        return;
      }
      if (this.instantaneaPendiente) {
        this.continuarPartida();
        return;
      }
      this.empezarPartida();
    },
    nuevoIdPartida(ronda: number | null): string {
      this.secuenciaId += 1;
      const base = `jv-${Date.now().toString(36)}-${this.secuenciaId}`;
      return idPartidaConRonda(base, ronda);
    },
    limpiarModales(): void {
      limpiarEstadoModales(this);
    },
    activarTableroPartida(partida: Partida): void {
      this.partida = partida;
      this.partidaCerradaId = null;
      this.inicioMs = Date.now();
      this.ahoraMs = this.inicioMs;
      this.duracionFinalMs = 0;
      this.pensando = false;
      this.pensandoSugerencia = false;
      this.errorMaquina = false;
      this.almacenLleno = false;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.vista = "juego";
      this.iniciarReloj();
    },
    empezarPartida(): void {
      if (this.bloqueoGuardado === "otra-pestana") {
        if (this.vista !== "juego") this.vista = "juego";
        this.confirmacion = "nueva";
        return;
      }
      this.cancelarIa();
      this.limpiarCelebracion();
      this.cancelarResplandor();
      this.limpiarModales();
      this.instantaneaPendiente = null;
      this.serie = this.modo === "mejor_de_tres" ? crearSerie(this.variante, this.nivel) : null;
      const ronda = this.serie ? this.serie.ronda + 1 : null;
      const id = this.nuevoIdPartida(ronda);
      const partida = crearPartida({
        id,
        modo: this.modo,
        nivel: this.nivel,
        variante: this.variante,
        color: this.color,
        personaje: this.personaje,
      });
      this.activarTableroPartida(partida);
      this.persistirPreferencias();
      this.persistirPartida();
      this.anunciarTurno();
      if (esTurnoMaquina(partida)) void this.jugarMaquina();
    },
    cambiarPreferencias(cambios: Partial<Preferencias>, sincronizar = true): void {
      const anteriores = this.preferencias;
      if (cambios.apariencia !== undefined) this.apariencia = cambios.apariencia;
      if (cambios.sonido !== undefined) this.sonidoActivo = cambios.sonido;
      if (cambios.nivel !== undefined) this.nivel = cambios.nivel;
      if (cambios.modo !== undefined) this.modo = cambios.modo;
      if (cambios.variante !== undefined) this.variante = cambios.variante;
      if (cambios.color !== undefined) this.color = cambios.color;
      if (cambios.ayudas !== undefined) this.ayudasActivas = cambios.ayudas;
      if (cambios.personaje !== undefined) this.personaje = cambios.personaje;
      if (sincronizar) this.sincronizarPartidaSinEmpezar(anteriores, false);
    },
    moverHumano(movimiento: Movimiento): void {
      const partida = this.partida;
      if (!partida || !this.puedeJugar) return;
      if (this.pensandoSugerencia) this.cancelarIa();
      const capturada = partida.estado.tablero[movimiento.hasta] ?? null;
      const siguiente = aplicarMovimientoHumano(partida, movimiento);
      if (!siguiente) return;
      this.partida = siguiente;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.errorMaquina = false;
      this.reproducir(estaEnJaque(siguiente.estado) ? "jaque" : capturada ? "captura" : "jugada");
      this.anuncio = anuncioJugadaHumana(siguiente, movimiento, capturada !== null);
      this.persistirPartida();
      if (partidaTerminada(siguiente)) {
        this.finalizarPartida();
      } else if (esTurnoMaquina(siguiente)) {
        void this.jugarMaquina();
      } else {
        this.anunciarTurno();
      }
    },
    async jugarMaquina(): Promise<void> {
      const partida = this.partida;
      const gestor = this.gestor;
      if (!partida || !gestor || !esTurnoMaquina(partida)) return;
      this.pensando = true;
      this.errorMaquina = false;
      this.mensajeAyuda = "";
      this.anuncio = anuncioTurno(partida);
      this.solicitudMaquina += 1;
      const solicitud = this.solicitudMaquina;
      const identidad = partida.id;
      let resultado: ResultadoBusqueda | null = null;
      try {
        resultado = await gestor.pedir(partida.estado, partida.nivel);
      } catch {
        resultado = null;
      }
      if (solicitud !== this.solicitudMaquina) return;
      const actual = this.partida;
      if (!actual || actual.id !== identidad) {
        this.pensando = false;
        return;
      }
      if (this.vista !== "juego") {
        this.pensando = false;
        return;
      }
      if (resultado === null) {
        this.pensando = false;
        if (esTurnoMaquina(actual)) {
          this.errorMaquina = true;
          this.anuncio = anuncioErrorIa();
        }
        return;
      }
      const nueva = aplicarRespuestaMaquina(actual, identidad, resultado);
      this.pensando = false;
      if (nueva === actual) {
        if (esTurnoMaquina(actual)) {
          this.errorMaquina = true;
          this.anuncio = anuncioErrorIa();
        }
        return;
      }
      this.partida = nueva;
      this.errorMaquina = false;
      const ultimo = nueva.estado.historial.at(-1) ?? null;
      const capturada = ultimo ? (actual.estado.tablero[ultimo.hasta] ?? null) : null;
      this.reproducir(estaEnJaque(nueva.estado) ? "jaque" : capturada ? "captura" : "maquina");
      if (ultimo) {
        this.anuncio = anuncioJugadaMaquina(ultimo);
      }
      this.persistirPartida();
      if (partidaTerminada(nueva)) {
        this.finalizarPartida();
      } else {
        this.anunciarTurno();
      }
    },
    reintentarMaquina(): void {
      if (!this.partida || !esTurnoMaquina(this.partida) || this.pensando) return;
      this.errorMaquina = false;
      void this.jugarMaquina();
    },
    async pedirSugerencia(): Promise<void> {
      const partida = this.partida;
      const gestor = this.gestor;
      if (!partida || !gestor || !this.sugerirDisponible) return;
      this.solicitudSugerencia += 1;
      const solicitud = this.solicitudSugerencia;
      this.pensandoSugerencia = true;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      const identidad = partida.id;
      const movimientos = partida.estado.historial.length;
      let resultado: ResultadoBusqueda | null = null;
      try {
        resultado = await gestor.pedir(partida.estado, partida.nivel, { semilla: 1 });
      } catch {
        resultado = null;
      }
      if (solicitud !== this.solicitudSugerencia) return;
      this.pensandoSugerencia = false;
      const actual = this.partida;
      if (
        !actual ||
        actual.id !== identidad ||
        actual.estado.historial.length !== movimientos ||
        this.vista !== "juego"
      ) {
        return;
      }
      if (!esTurnoHumano(actual) || partidaTerminada(actual) || this.modal !== null) return;
      if (resultado?.movimiento) {
        const notacion = notacionMovimiento(resultado.movimiento);
        this.partida = registrarSugerencia(actual);
        this.sugerencia = resultado.movimiento;
        this.mensajeAyuda = this.texto("juego.ayudaSugerencia", { jugada: notacion });
        this.anuncio = anuncioSugerencia(resultado.movimiento);
        this.persistirPartida();
      } else {
        this.mensajeAyuda = this.texto("juego.ayudaSinSugerencia");
        this.anuncio = anuncioSugerencia(null);
      }
    },
    pedirAviso(): void {
      const partida = this.partida;
      if (!partida || !this.avisoDisponible) return;
      const aviso = avisoPartida(partida);
      this.partida = registrarAviso(partida);
      let mensaje: string;
      if (aviso.mateInmediato) {
        mensaje = this.texto("juego.ayudaMate", { jugada: notacionMovimiento(aviso.mateInmediato) });
      } else if (aviso.capturaInmediata) {
        mensaje = this.texto("juego.ayudaCaptura", {
          jugada: notacionMovimiento(aviso.capturaInmediata),
        });
      } else if (aviso.enJaque) {
        mensaje = this.texto("juego.ayudaJaque");
      } else {
        mensaje = this.texto("juego.ayudaSinAviso");
      }
      this.mensajeAyuda = mensaje;
      this.anuncio = anuncioAviso(mensaje);
      this.persistirPartida();
    },
    deshacer(): void {
      if (!this.partida || !this.deshacerDisponible) return;
      this.cancelarIa();
      const deshecha = deshacerRonda(this.partida);
      if (!deshecha) return;
      this.limpiarModales();
      this.partida = deshecha;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.reproducir("deshacer");
      this.anunciarTurno();
      this.persistirPartida();
    },
    solicitarNuevaPartida(): void {
      if ((this.partida && !partidaTerminada(this.partida)) || this.bloqueoGuardado === "otra-pestana") {
        this.confirmacion = "nueva";
        return;
      }
      this.empezarPartida();
    },
    solicitarAbandono(): void {
      if (!this.partida || partidaTerminada(this.partida)) {
        this.vista = "inicio";
        return;
      }
      this.confirmacion = "abandono";
    },
    confirmarNueva(): void {
      this.confirmacion = null;
      if (this.bloqueoGuardado === "otra-pestana") {
        this.bloqueoGuardado = "ninguno";
        this.avisoGuardado = "";
      }
      this.empezarPartida();
    },
    confirmarAbandono(): void {
      this.confirmacion = null;
      const partida = this.partida;
      if (!partida || partidaTerminada(partida)) {
        this.vista = "inicio";
        return;
      }
      this.cancelarIa();
      const abandonada = abandonarPartida(partida, partida.colorHumano);
      if (!abandonada) return;
      this.partida = abandonada;
      this.finalizarPartida();
    },
    cancelarConfirmacion(): void {
      this.confirmacion = null;
    },
    confirmarModal(): void {
      if (this.confirmacion === "abandono") this.confirmarAbandono();
      else if (this.confirmacion === "nueva") this.confirmarNueva();
    },
    cerrarPartidaActual(
      partida: Partida,
      serie: Serie | null,
      fecha: string,
      duracionMs: number,
    ): ResultadoCierre | null {
      const almacen = this.almacen;
      if (!almacen) return null;
      const almacenCierre: Almacen =
        this.bloqueoGuardado === "ninguno"
          ? almacen
          : {
              obtener: (clave) => almacen.obtener(clave),
              poner: (clave, valor) => (clave === CLAVES.instantanea ? true : almacen.poner(clave, valor)),
              quitar: (clave) => {
                if (clave !== CLAVES.instantanea) almacen.quitar(clave);
              },
              claves: () => almacen.claves(),
            };
      const cierre = cerrarPartidaEnAlmacen(almacenCierre, {
        partida,
        serie,
        fecha,
        duracionMs,
        historialActual: this.historial,
        logrosActuales: this.logros,
      });
      this.historial = cierre.historial;
      this.logros = cierre.logros;
      this.serie = cierre.serie;
      if (!cierre.historialGuardado || !cierre.logrosGuardados || !cierre.instantaneaGuardada) {
        this.almacenLleno = true;
      }
      return cierre;
    },
    finalizarPartida(): void {
      const partida = this.partida;
      if (!partida || !partidaTerminada(partida) || this.partidaCerradaId === partida.id) return;
      this.partidaCerradaId = partida.id;
      this.detenerReloj();
      this.pensando = false;
      this.pensandoSugerencia = false;
      this.errorMaquina = false;
      this.ahoraMs = Date.now();
      this.duracionFinalMs = Math.max(0, this.ahoraMs - this.inicioMs);
      const cierre = this.cerrarPartidaActual(
        partida,
        this.serie,
        new Date().toISOString(),
        this.duracionFinalMs,
      );
      const desbloqueados: readonly Logro[] = cierre?.desbloqueados ?? [];
      this.confirmacion = null;
      this.logroActual = null;
      this.logrosPendientes = [...desbloqueados];
      this.resplandorPendiente = [...desbloqueados];
      const resultado = resultadoPartida(partida);
      this.anuncio = anuncioResultado(partida);
      if (resultado === "victoria") {
        this.reproducir("victoria");
        this.celebracionVictoria = true;
        if (this.temporizadorCelebracion !== null) {
          window.clearTimeout(this.temporizadorCelebracion);
        }
        this.temporizadorCelebracion = window.setTimeout(() => {
          this.temporizadorCelebracion = null;
          this.celebracionVictoria = false;
        }, DURACION_CELEBRACION_MS);
      } else if (resultado === "derrota") {
        this.reproducir("derrota");
      } else {
        this.reproducir("tablas");
      }
      if (this.logrosPendientes.length > 0) {
        this.resultadoAbierto = false;
        this.mostrarSiguienteLogro();
      } else {
        this.resultadoAbierto = true;
      }
    },
    siguienteRonda(): void {
      this.cancelarIa();
      this.limpiarCelebracion();
      this.limpiarModales();
      if (!this.serie || serieTerminada(this.serie)) {
        this.empezarPartida();
        return;
      }
      const serie = this.serie;
      const ronda = serie.ronda + 1;
      const id = this.nuevoIdPartida(ronda);
      const partida = crearPartida({
        id,
        modo: "mejor_de_tres",
        nivel: serie.nivel,
        variante: serie.variante,
        color: this.color,
        personaje: this.personaje,
      });
      this.activarTableroPartida(partida);
      this.persistirPartida();
      this.anunciarTurno();
      if (esTurnoMaquina(partida)) void this.jugarMaquina();
    },
    mostrarSiguienteLogro(): void {
      const [siguiente, ...resto] = this.logrosPendientes;
      this.logrosPendientes = resto;
      this.logroActual = siguiente ?? null;
      if (!siguiente) {
        this.resultadoAbierto = true;
        return;
      }
      this.resultadoAbierto = false;
      this.reproducir("recompensa");
    },
    cerrarLogro(): void {
      if (this.logrosPendientes.length > 0) {
        this.mostrarSiguienteLogro();
        return;
      }
      this.logroActual = null;
      this.resultadoAbierto = true;
    },
    cerrarResultado(): void {
      this.resultadoAbierto = false;
    },
    limpiarCelebracion(): void {
      if (this.temporizadorCelebracion !== null) {
        window.clearTimeout(this.temporizadorCelebracion);
        this.temporizadorCelebracion = null;
      }
      this.celebracionVictoria = false;
      this.logroActual = null;
      this.logrosPendientes = [];
    },
    dispararResplandor(): void {
      if (this.vista !== "juego" || this.resplandorPendiente.length === 0) return;
      this.logrosResaltados = [...this.resplandorPendiente];
      this.resplandorPendiente = [];
      if (this.temporizadorResplandor !== null) window.clearTimeout(this.temporizadorResplandor);
      this.temporizadorResplandor = window.setTimeout(() => {
        this.temporizadorResplandor = null;
        this.logrosResaltados = [];
      }, DURACION_RESPLANDOR_MS);
    },
    cancelarResplandor(): void {
      if (this.temporizadorResplandor !== null) {
        window.clearTimeout(this.temporizadorResplandor);
        this.temporizadorResplandor = null;
      }
      this.logrosResaltados = [];
      this.resplandorPendiente = [];
    },
    alternarSonido(): void {
      this.sonidoActivo = !this.sonidoActivo;
      if (this.sonidoActivo) this.reproducir("jugada");
    },
    ciclarApariencia(): void {
      this.apariencia = this.apariencia === "" ? "dark" : this.apariencia === "dark" ? "light" : "";
    },
    aplicarApariencia(): void {
      if (typeof document === "undefined") return;
      const apariencia = this.apariencia;
      const aplicar = (): void => {
        if (apariencia === "") delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = apariencia;
      };
      const destino = temaEfectivo(apariencia, prefiereTemaClaro());
      if (this.escenas) this.escenas.cambiarTema(destino, aplicar);
      else aplicar();
    },
    reproducir(evento: EventoSonido): void {
      this.reproductor?.reproducir(evento);
    },
    anunciarTurno(): void {
      this.anuncio = anuncioTurno(this.partida);
    },
    iniciarReloj(): void {
      this.detenerReloj();
      this.reloj = window.setInterval(() => {
        this.ahoraMs = Date.now();
      }, 1000);
    },
    detenerReloj(): void {
      if (this.reloj !== null) {
        window.clearInterval(this.reloj);
        this.reloj = null;
      }
    },
    duracionTranscurrida(): number {
      if (this.partida && partidaTerminada(this.partida)) return this.duracionFinalMs;
      return Math.max(0, this.ahoraMs - this.inicioMs);
    },
    formatearDuracion(ms: number): string {
      return formatearDuracion(ms);
    },
    cancelarIa(): void {
      this.gestor?.cancelar();
      this.pensando = false;
      this.pensandoSugerencia = false;
      this.solicitudMaquina += 1;
      this.solicitudSugerencia += 1;
    },
    alPulsarDialogo(evento: KeyboardEvent): void {
      atraparFocoEnEvento(evento);
    },
    persistirPreferencias(): void {
      const almacen = this.almacen;
      if (!almacen) return;
      const guardadas = cargarPreferencias(this.almacenLectura ?? almacen);
      if (guardadas.ok && mismasPreferencias(guardadas.valor, this.preferencias)) return;
      if (!guardarPreferencias(almacen, this.preferencias)) this.almacenLleno = true;
    },
    persistirPartida(): void {
      const almacen = this.almacen;
      const partida = this.partida;
      if (!almacen || !partida || this.bloqueoGuardado !== "ninguno") return;
      const serieSigue = this.serie !== null && !serieTerminada(this.serie);
      if (partidaTerminada(partida) && !serieSigue) {
        borrarInstantanea(almacen);
        return;
      }
      const ok = guardarInstantanea(almacen, {
        partida,
        serie: this.serie,
        guardadaEn: new Date().toISOString(),
        transcurridoMs: partidaTerminada(partida)
          ? this.duracionFinalMs
          : Math.max(0, Date.now() - this.inicioMs),
      });
      if (!ok) this.almacenLleno = true;
    },
    recargarHistorialRemoto(): void {
      const almacen = this.almacenLectura;
      if (!almacen) return;
      const leido = cargarHistorial(almacen);
      if (leido.ok) this.historial = leido.valor;
      else if (leido.motivo === "ausente") this.historial = [];
    },
    recargarLogrosRemotos(): void {
      const almacen = this.almacenLectura;
      if (!almacen) return;
      const leido = cargarLogros(almacen);
      if (leido.ok) this.logros = leido.valor;
      else if (leido.motivo === "ausente") this.logros = LOGROS_POR_PERSONAJE_VACIO;
    },
    bloquearPorInstantaneaRemota(): void {
      if (this.bloqueoGuardado === "incompatible") return;
      const almacen = this.almacenLectura;
      if (!almacen) return;
      const guardada = cargarInstantanea(almacen);
      if (!guardada.ok && guardada.motivo === "incompatible") {
        this.bloqueoGuardado = "incompatible";
        this.avisoGuardado = AVISO_PARTIDA_INCOMPATIBLE;
        return;
      }
      const localConJugadas = (this.partida?.estado.historial.length ?? 0) > 0;
      const localConSerie = this.serie !== null && !serieTerminada(this.serie);
      const guardadaConActividad =
        guardada.ok &&
        (guardada.valor.partida.estado.historial.length > 0 ||
          (guardada.valor.serie !== null && !serieTerminada(guardada.valor.serie)));
      if (!localConJugadas && !localConSerie && !guardadaConActividad) return;
      this.bloqueoGuardado = "otra-pestana";
      this.avisoGuardado = AVISO_OTRA_PESTANA;
    },
    aplicarPreferenciasRemotas(): void {
      const almacen = this.almacenLectura;
      if (!almacen) return;
      const leido = cargarPreferencias(almacen);
      if (!leido.ok) return;
      const anteriores = this.preferencias;
      const remotas = leido.valor;
      this.cambiarPreferencias(remotas, false);
      this.aplicarApariencia();
      this.sincronizarPartidaSinEmpezar(anteriores, true);
    },
    sincronizarPartidaSinEmpezar(anteriores: Preferencias, remota: boolean): void {
      const nuevas = this.preferencias;
      const cambioJuego =
        anteriores.variante !== nuevas.variante ||
        anteriores.nivel !== nuevas.nivel ||
        anteriores.modo !== nuevas.modo ||
        anteriores.color !== nuevas.color ||
        anteriores.ayudas !== nuevas.ayudas ||
        anteriores.personaje !== nuevas.personaje;
      if (!cambioJuego) return;
      const partida = this.partida;
      if (!partida || partida.estado.historial.length > 0 || partidaTerminada(partida)) return;
      if (this.serie !== null && !serieTerminada(this.serie)) return;
      this.cancelarIa();
      this.serie = this.modo === "mejor_de_tres" ? crearSerie(this.variante, this.nivel) : null;
      const ronda = this.serie ? this.serie.ronda + 1 : null;
      const nueva = crearPartida({
        id: this.nuevoIdPartida(ronda),
        modo: this.modo,
        nivel: this.nivel,
        variante: this.variante,
        color: this.color,
        personaje: this.personaje,
      });
      this.partida = nueva;
      this.partidaCerradaId = null;
      this.inicioMs = Date.now();
      this.ahoraMs = this.inicioMs;
      this.duracionFinalMs = 0;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.errorMaquina = false;
      this.anunciarTurno();
      if (!remota) {
        this.persistirPreferencias();
        this.persistirPartida();
      }
      if (this.vista === "juego" && esTurnoMaquina(nueva)) void this.jugarMaquina();
    },
    reanudarPartida(): void {
      if (this.instantaneaPendiente) {
        this.continuarPartida();
        return;
      }
      this.abrirJuego();
    },
    continuarPartida(): void {
      const instantanea = this.instantaneaPendiente;
      if (!instantanea) return;
      this.cancelarIa();
      this.limpiarCelebracion();
      this.limpiarModales();
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.errorMaquina = false;
      const partida = instantanea.partida;
      this.partida = partida;
      this.serie = instantanea.serie;
      this.variante = partida.estado.variante;
      this.nivel = partida.nivel;
      this.modo = partida.modo;
      this.personaje = partida.personaje;
      this.color = partida.colorHumano;
      this.inicioMs = Date.now() - instantanea.transcurridoMs;
      this.ahoraMs = Date.now();
      this.duracionFinalMs = instantanea.transcurridoMs;
      this.instantaneaPendiente = null;
      this.vista = "juego";
      if (partidaTerminada(partida)) {
        this.partidaCerradaId = partida.id;
        this.resultadoAbierto = true;
        this.anunciarTurno();
        return;
      }
      this.partidaCerradaId = null;
      this.iniciarReloj();
      this.anunciarTurno();
      if (esTurnoMaquina(partida)) void this.jugarMaquina();
    },
    cargarEstado(): void {
      const almacen = this.almacen;
      if (!almacen) return;
      const preferencias = cargarPreferencias(almacen);
      const valores = preferencias.ok ? preferencias.valor : PREFERENCIAS_POR_DEFECTO;
      this.apariencia = valores.apariencia;
      this.sonidoActivo = valores.sonido;
      this.nivel = valores.nivel;
      this.modo = valores.modo;
      this.variante = valores.variante;
      this.color = valores.color;
      this.ayudasActivas = valores.ayudas;
      this.personaje = valores.personaje;
      const historial = cargarHistorial(almacen);
      if (historial.ok) this.historial = historial.valor;
      const logros = cargarLogros(almacen);
      if (logros.ok) this.logros = logros.valor;
      const instantanea = cargarInstantanea(almacen);
      if (!instantanea.ok && instantanea.motivo === "incompatible") {
        this.bloqueoGuardado = "incompatible";
        this.avisoGuardado = AVISO_PARTIDA_INCOMPATIBLE;
      }
      if (instantanea.ok) {
        const valor = instantanea.valor;
        if (partidaTerminada(valor.partida)) {
          const cierre = this.cerrarPartidaActual(
            valor.partida,
            valor.serie,
            valor.guardadaEn,
            valor.transcurridoMs,
          );
          if (cierre?.historialGuardado && cierre.logrosGuardados) {
            if (cierre.serie && !serieTerminada(cierre.serie)) {
              this.instantaneaPendiente = {
                partida: valor.partida,
                serie: cierre.serie,
                guardadaEn: valor.guardadaEn,
                transcurridoMs: valor.transcurridoMs,
              };
            } else {
              borrarInstantanea(almacen);
            }
          }
        } else {
          this.instantaneaPendiente = valor;
        }
      }
    },
  },
});
</script>

<template>
  <div class="app">
    <a
      class="saltar"
      href="#contenido-principal"
      :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
      >{{
        texto("nav.saltar")
      }}</a
    >

    <header class="cabecera" :inert="modal !== null || fichaModalAbierta ? 'true' : undefined">
      <button class="marca" type="button" @click="irAInicio">
        <img
          class="marca-sky cabecera-sky"
          :src="cielo"
          :style="{ objectPosition: posicionCielo }"
          alt=""
          aria-hidden="true"
          width="1920"
          height="640"
          fetchpriority="high"
          decoding="async"
        >
        <span class="marca-cartela">
          <img
            class="marca-imagen"
            src="/art/jade-vi/emblema.webp"
            :alt="texto('marca.cartela')"
            width="442"
            height="236"
            fetchpriority="high"
            decoding="async"
          >
        </span>
        <span class="sr-only">{{ texto("nav.inicioCabecera") }}</span>
      </button>

      <div class="cabecera-barra">
        <div class="cabecera-barra-interior contenedor">
          <nav
            class="navegacion"
            :aria-label="texto('nav.principal')"
            :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
          >
            <div class="navegacion-interior">
              <button
                v-for="item in navegacion"
                :key="item.vista"
                class="nav-boton"
                :class="{ activo: vista === item.vista }"
                type="button"
                :aria-current="vista === item.vista ? 'page' : undefined"
                @click="cambiarVista(item.vista)"
              >
                <img class="icono-menu" :src="item.icono" alt="" aria-hidden="true" width="24" height="24">
                <span>{{ texto(item.clave) }}</span>
              </button>
            </div>
          </nav>
          <div class="cabecera-acciones">
            <button
              class="boton-icono"
              type="button"
              :aria-label="texto('nav.sonido')"
              :aria-pressed="sonidoActivo"
              @click="alternarSonido"
            >
              <img class="icono-menu" :src="iconoSonido" alt="" aria-hidden="true" width="24" height="24">
            </button>
            <button
              class="boton-icono"
              type="button"
              :aria-label="texto('nav.apariencia')"
              @click="ciclarApariencia"
            >
              <img class="icono-menu" :src="iconoApariencia" alt="" aria-hidden="true" width="24" height="24">
            </button>
          </div>
        </div>
      </div>
    </header>

    <p v-if="almacenLleno" class="aviso-almacen contenedor" role="status">
      {{ texto("general.noGuardado") }}
    </p>
    <p v-if="avisoGuardado" class="aviso-almacen contenedor" role="alert">
      {{ avisoGuardado }}
    </p>

    <main
      id="contenido-principal"
      class="vistas"
      :class="{
        'vistas-inicio': vista === 'inicio',
        'vistas-juego': vista === 'juego',
      }"
      :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
    >
      <!-- biome-ignore format: preservar la indentación original del bloque de vistas -->
      <Transition name="vista-seccion" mode="out-in" :duration="duracionMovimientoVista">
        <!-- Portada editorial: escena protagonista, identidad, caminos, variantes y vitrina -->
        <div v-if="vista === 'inicio'" class="inicio">
        <section class="hero hero-portada" aria-labelledby="titulo-inicio">
          <div class="hero-escena" aria-hidden="true" />
          <div class="hero-contenido contenedor movimiento-vista">
            <div v-revelar class="hero-texto">
              <p class="etiqueta">{{ texto("inicio.capitulo") }}</p>
              <h1 id="titulo-inicio">{{ texto("inicio.titulo") }}</h1>
              <p class="hero-descripcion">{{ texto("inicio.descripcion") }}</p>
              <div class="hero-acciones">
                <button class="hero-boton hero-boton-jade" type="button" @click="empezarPartida">
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/botones/jugar.webp"
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.jugar") }}</span>
                </button>
                <button class="hero-boton hero-boton-marfil" type="button" @click="cambiarVista('academia')">
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/botones/academia.webp"
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.academiaAccion") }}</span>
                </button>
                <button
                  class="hero-boton hero-boton-laca hero-boton-configurar"
                  type="button"
                  @click="cambiarVista('configuracion')"
                >
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/botones/configurar.webp"
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.configurar") }}</span>
                </button>
                <button
                  v-if="partidaReanudable"
                  class="hero-boton hero-boton-laca hero-continuar"
                  type="button"
                  @click="reanudarPartida"
                >
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/botones/continuar.webp"
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.continuar") }}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section class="inicio-identidad" aria-labelledby="titulo-identidad">
          <div class="contenedor movimiento-vista">
            <h2 id="titulo-identidad" class="sr-only">{{ texto("inicio.indicadores") }}</h2>
            <ul v-revelar.grupo class="identidad-indicadores" :aria-label="texto('inicio.indicadores')">
              <li v-for="indicador in indicadoresInicio" :key="indicador.clave" class="identidad-indicador">
                <button class="identidad-panel" type="button" @click="cambiarVista(indicador.vista)">
                  <span class="identidad-cabecera">
                    <span class="identidad-medallon" aria-hidden="true">
                      <img
                        :src="indicador.medallon"
                        alt=""
                        width="256"
                        height="256"
                        loading="lazy"
                        decoding="async"
                      >
                    </span>
                    <span class="identidad-texto">
                      <span class="identidad-cifra">{{ indicador.valor }}</span>
                      <span class="identidad-etiqueta">{{ texto(indicador.clave) }}</span>
                    </span>
                  </span>
                  <span class="identidad-desc">{{ texto(indicador.descripcion) }}</span>
                  <span class="identidad-accion">
                    {{ texto(indicador.accion) }}
                    <Icono nombre="flecha" />
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </section>

        <section class="inicio-seccion inicio-caminos contenedor movimiento-vista" aria-labelledby="titulo-caminos">
          <header v-revelar class="seccion-cabecera">
            <h2 id="titulo-caminos">{{ texto("inicio.caminosTitulo") }}</h2>
            <p>{{ texto("inicio.caminosDesc") }}</p>
          </header>
          <div v-revelar.grupo class="caminos-rejilla">
            <button class="camino-tarjeta" type="button" data-camino="jugar" @click="cambiarVista('juego')">
              <span class="camino-ilustracion">
                <img
                  :src="rutaPublica('/art/jade-vi/accesos/jugar.webp')"
                  :alt="texto('inicio.camino.jugarAlt')"
                  width="455"
                  height="141"
                  loading="lazy"
                  decoding="async"
                >
              </span>
              <span class="camino-cartela">
                <span class="camino-titulo">{{ texto("inicio.camino.jugar") }}</span>
              </span>
              <span class="camino-desc">{{ texto("inicio.camino.jugarDesc") }}</span>
            </button>
            <button
              class="camino-tarjeta"
              type="button"
              data-camino="academia"
              @click="cambiarVista('academia')"
            >
              <span class="camino-ilustracion">
                <img
                  :src="rutaPublica('/art/jade-vi/accesos/academia.webp')"
                  :alt="texto('inicio.camino.academiaAlt')"
                  width="452"
                  height="141"
                  loading="lazy"
                  decoding="async"
                >
              </span>
              <span class="camino-cartela">
                <span class="camino-titulo">{{ texto("inicio.camino.academia") }}</span>
              </span>
              <span class="camino-desc">{{ texto("inicio.camino.academiaDesc") }}</span>
            </button>
            <button
              class="camino-tarjeta"
              type="button"
              data-camino="progreso"
              @click="cambiarVista('progreso')"
            >
              <span class="camino-ilustracion">
                <img
                  :src="rutaPublica('/art/jade-vi/accesos/progreso.webp')"
                  :alt="texto('inicio.camino.progresoAlt')"
                  width="452"
                  height="141"
                  loading="lazy"
                  decoding="async"
                >
              </span>
              <span class="camino-cartela">
                <span class="camino-titulo">{{ texto("inicio.camino.progreso") }}</span>
              </span>
              <span class="camino-desc">{{ texto("inicio.camino.progresoDesc") }}</span>
            </button>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <SeparadorOrnamental />
        </div>

        <section class="inicio-seccion inicio-variantes contenedor movimiento-vista" aria-labelledby="titulo-variantes">
          <header v-revelar class="seccion-cabecera">
            <h2 id="titulo-variantes">{{ texto("inicio.varianteTitulo") }}</h2>
            <p>{{ texto("inicio.varianteDesc") }}</p>
          </header>
          <div v-revelar.grupo class="variantes-portada">
            <article
              v-for="variante in variantesInicio"
              :key="variante.id"
              class="variante-vista"
              :data-variante="variante.id"
            >
              <h3>{{ variante.nombre }}</h3>
              <figure
                class="variante-previa"
                :aria-label="texto('inicio.variantePrevia', { nombre: variante.nombre })"
              >
                <TableroDemo :variante="variante.id" orientacion="blancas" />
              </figure>
              <p class="variante-desc">{{ variante.descripcion }}</p>
              <div class="variante-datos">
                <span class="chip">{{ variante.fila }}</span>
                <span class="chip">{{ variante.promociones }}</span>
              </div>
              <button
                class="hero-boton hero-boton-laca variante-accion"
                type="button"
                :aria-label="`${texto('inicio.varianteAccion')}: ${variante.nombre}`"
                @click="abrirVariante(variante.id)"
              >
                <img
                  class="hero-boton-icono"
                  src="/art/jade-vi/portada/botones/configurar.webp"
                  alt=""
                  width="128"
                  height="128"
                  decoding="async"
                >
                {{ texto("inicio.varianteAccion") }}
              </button>
            </article>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <SeparadorOrnamental />
        </div>

        <section
          class="inicio-seccion inicio-protagonistas contenedor movimiento-vista"
          aria-labelledby="titulo-protagonistas"
        >
          <header v-revelar class="seccion-cabecera seccion-cabecera-centrada">
            <h2 id="titulo-protagonistas">{{ texto("inicio.protagonistasTitulo") }}</h2>
          </header>
          <div class="protagonistas-rejilla">
            <article class="protagonistas-panel personalidades">
              <header class="protagonistas-cabecera">
                <h3>{{ texto("inicio.personalidadTitulo") }}</h3>
                <p class="protagonistas-desc">{{ texto("inicio.personalidadDesc") }}</p>
              </header>
              <div v-revelar.grupo class="protagonistas-lista">
                <button
                  v-for="personajeItem in personajesDisponibles"
                  :key="personajeItem"
                  class="protagonista"
                  :class="{ seleccionado: personaje === personajeItem }"
                  type="button"
                  :aria-pressed="personaje === personajeItem"
                  aria-haspopup="dialog"
                  @click="abrirFichaPersonaje(personajeItem)"
                >
                  <span class="protagonista-marco">
                    <img
                      class="protagonista-retrato"
                      :src="retratoPersonaje(personajeItem)"
                      :alt="texto('retrato.personaje', { personaje: nombrePersonaje(personajeItem) })"
                      width="434"
                      height="362"
                      loading="lazy"
                      decoding="async"
                    >
                    <span
                      v-if="personaje === personajeItem"
                      class="protagonista-distintivo"
                      aria-hidden="true"
                      >◆</span
                    >
                  </span>
                  <span class="protagonista-nombre">{{ nombrePersonaje(personajeItem) }}</span>
                  <span class="protagonista-desc">{{ descripcionPersonaje(personajeItem) }}</span>
                  <span v-if="personaje === personajeItem" class="sr-only">
                    {{ texto("inicio.seleccionado") }}
                  </span>
                </button>
              </div>
              <div class="protagonistas-pie">
                <button
                  class="hero-boton hero-boton-laca protagonistas-accion"
                  type="button"
                  @click="cambiarVista('configuracion')"
                >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.personalidadAccion") }}</span>
                </button>
              </div>
            </article>

            <article class="protagonistas-panel adversarios">
              <header class="protagonistas-cabecera">
                <h3>{{ texto("inicio.adversariosTitulo") }}</h3>
                <p class="protagonistas-desc">{{ texto("inicio.adversariosDesc") }}</p>
              </header>
              <div v-revelar.grupo class="protagonistas-lista">
                <button
                  v-for="nivelItem in nivelesDisponibles"
                  :key="nivelItem"
                  class="protagonista"
                  :class="{ seleccionado: nivel === nivelItem }"
                  type="button"
                  :aria-pressed="nivel === nivelItem"
                  aria-haspopup="dialog"
                  @click="abrirFichaRival(nivelItem)"
                >
                  <span class="protagonista-marco">
                    <img
                      class="protagonista-retrato"
                      :src="retratoRival(nivelItem)"
                      :alt="texto('retrato.rival', { rival: nombreNivel(nivelItem) })"
                      width="434"
                      height="362"
                      loading="lazy"
                      decoding="async"
                    >
                    <span v-if="nivel === nivelItem" class="protagonista-distintivo" aria-hidden="true"
                      >◆</span
                    >
                  </span>
                  <span class="protagonista-nombre">{{ nombreRival(nivelItem) }}</span>
                  <span class="protagonista-nivel">{{ nombreNivel(nivelItem) }}</span>
                  <span v-if="nivel === nivelItem" class="sr-only">
                    {{ texto("inicio.seleccionado") }}
                  </span>
                </button>
              </div>
              <div class="protagonistas-pie">
                <button
                  class="hero-boton hero-boton-laca protagonistas-accion"
                  type="button"
                  @click="cambiarVista('configuracion')"
                >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.adversariosAccion") }}</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <SeparadorOrnamental />
        </div>

        <section class="inicio-seccion inicio-biblioteca contenedor" aria-labelledby="titulo-academia-inicio">
          <div class="inicio-biblioteca-panel">
            <div class="inicio-biblioteca-escena" aria-hidden="true" />
            <div class="inicio-biblioteca-contenido movimiento-vista">
              <div v-revelar class="inicio-biblioteca-texto">
                <p class="etiqueta">{{ texto("inicio.academiaEtiqueta") }}</p>
                <h2 id="titulo-academia-inicio">{{ texto("inicio.academiaTitulo") }}</h2>
                <p class="inicio-biblioteca-desc">{{ texto("inicio.academiaDesc") }}</p>
                <button class="hero-boton hero-boton-marfil biblioteca-accion" type="button" @click="cambiarVista('academia')">
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/botones/academia.webp"
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.academiaAccion") }}</span>
                </button>
              </div>
              <ul v-revelar.grupo class="inicio-tratados" :aria-label="texto('inicio.academiaEtiqueta')">
                <li v-for="leccion in leccionesAcademia" :key="leccion.id" class="inicio-tratado-item">
                  <button
                    class="inicio-tratado"
                    type="button"
                    :aria-label="texto('academia.abrir', { numero: leccion.numero, titulo: leccion.titulo })"
                    @click="abrirLeccionAcademia(leccion.id)"
                  >
                    <span class="inicio-tratado-portada">
                      <img
                        :src="portadaAcademia(leccion.id)"
                        alt=""
                        width="480"
                        height="580"
                        loading="lazy"
                        decoding="async"
                      >
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <SeparadorOrnamental />
        </div>

        <section v-revelar class="inicio-honores contenedor" aria-labelledby="titulo-honores">
          <h2 id="titulo-honores" class="sr-only">{{ texto("inicio.vitrinaTitulo") }}</h2>
          <VitrinaLogros
            :logros="logrosVista"
            :desbloqueados="logrosDesbloqueados"
            :titulo="texto('inicio.vitrinaTitulo')"
            :subtitulo="texto('inicio.vitrinaSubtituloPersonaje', { personaje: nombrePersonaje(personaje) })"
            :resaltados="logrosResaltados"
          >
            <template #pie>
              <div class="inicio-honores-pie">
                <p class="inicio-honores-contador">
                  {{
                    texto("inicio.vitrinaContador", {
                      personaje: nombrePersonaje(personaje),
                      n: logrosDesbloqueados,
                      total: logrosVista.length,
                    })
                  }}
                </p>
                <button class="hero-boton hero-boton-marfil inicio-honores-accion" type="button" @click="cambiarVista('progreso')">
                  <img
                    class="hero-boton-icono"
                    src="/art/jade-vi/portada/honors-medallion.webp"
                    alt=""
                    width="256"
                    height="256"
                    decoding="async"
                  >
                  <span class="hero-boton-etiqueta">{{ texto("inicio.vitrinaAccion") }}</span>
                </button>
              </div>
            </template>
          </VitrinaLogros>
        </section>
      </div>

      <!-- Vista Configuración / preparación -->
      <section
        v-else-if="vista === 'configuracion'"
        key="configuracion"
        class="vista-configuracion"
        aria-labelledby="titulo-configuracion"
      >
        <div class="vista-configuracion-escena escena-ambiental" aria-hidden="true" />
        <div class="contenedor">
          <CabeceraSeccion
            id-titulo="titulo-configuracion"
            :titulo="texto('config.titulo')"
            :descripcion="texto('config.descripcion')"
            :medallon="medallones.configuracion"
          />
          <PreparacionPartida
            class="movimiento-vista"
            :preferencias="preferencias"
            @cambiar="cambiarPreferencias"
            @empezar="empezarPartida"
            @abrir-ficha="abrirFicha"
          />
        </div>
      </section>

      <!-- Vista Academia -->
      <Academia
        v-else-if="vista === 'academia'"
        :key="academiaVersion"
        :leccion-inicial="leccionAcademia"
        @practicar="irAPreparar"
      />

      <!-- Vista Progreso -->
      <VistaProgreso
        v-else-if="vista === 'progreso'"
        :historial="historial"
        :logros="logros"
        :personaje="personaje"
        :hoy="hoy"
        @jugar="irAPreparar"
      />

      <!-- Vista Jugar / Duelo: Cámara de Estrategia -->
      <section v-else class="vista-juego" aria-labelledby="titulo-juego" key="juego">
        <div class="vista-juego-escena escena-ambiental" aria-hidden="true" />
        <div class="contenedor">
          <div
            class="arena"
            :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
          >
            <header v-revelar class="arena-cabecera">
              <p class="etiqueta arena-capitulo">{{ texto("juego.capitulo") }}</p>
              <div class="arena-titulo-fila">
                <SeparadorOrnamental class="arena-ornamento" />
                <h1 id="titulo-juego">{{ texto("juego.duelo") }}</h1>
                <SeparadorOrnamental class="arena-ornamento arena-ornamento-der" />
              </div>
              <p v-if="partida" class="arena-chips">
                <span class="arena-dato">{{ nombreVariante(partida.estado.variante) }}</span>
                <span class="arena-dato">{{ nombreModo(partida.modo) }}</span>
                <span class="arena-dato">{{ nombreNivel(partida.nivel) }}</span>
                <span class="arena-dato"
                  >{{ texto("juego.color") }}: {{ nombreBando(partida.colorHumano) }}</span
                >
              </p>
            </header>

            <div class="arena-disposicion">
              <div v-revelar.grupo class="arena-columna arena-columna-izq">
                <PanelJugador
                  v-if="partida"
                  class="humano"
                  :rol="texto('juego.desafiante')"
                  :nombre="nombreHumano"
                  :retrato="retratoHumano"
                  :alt-retrato="texto('retrato.personaje', { personaje: nombreHumano })"
                  :etiqueta-abrir="texto('ficha.abrir', { personaje: nombreHumano })"
                  :imagen-rey="imagenReyHumano"
                  :bando="partida.colorHumano"
                  :ayudas="ayudasUsadasHumano"
                  @abrir="abrirFichaPersonaje(partida.personaje)"
                />

                <BandejaCapturas
                  v-if="partida"
                  class="bandeja-desafiante"
                  :titulo="texto('juego.capturasDesafiante')"
                  :capturas="capturasVista.desafiante"
                />

                <section v-if="partida" class="juego-historial panel" aria-labelledby="titulo-historial">
                  <header class="cronica-cabecera">
                    <h2 id="titulo-historial" class="cronica-titulo">{{ texto("juego.cronica") }}</h2>
                    <SeparadorOrnamental class="cronica-ornamento" />
                  </header>
                  <div v-if="movimientosVista.length === 0" class="cronica-vacia">
                    <span class="cronica-vacia-marca" aria-hidden="true">◆</span>
                    <p>{{ texto("juego.historialVacio") }}</p>
                  </div>
                  <ol v-else ref="historialLista" class="historial-lista">
                    <li
                      v-for="movimiento in movimientosVista"
                      :key="movimiento.indice"
                      class="historial-fila"
                      :class="[`historial-${movimiento.bando}`, { 'historial-ultima': movimiento.esUltima }]"
                    >
                      <span class="historial-numero">{{ movimiento.indice }}.</span>
                      <span
                        class="historial-marca"
                        :class="`historial-marca-${movimiento.bando}`"
                        aria-hidden="true"
                      />
                      <span class="historial-notacion">{{ movimiento.notacion }}</span>
                      <span class="sr-only">{{ nombreBando(movimiento.bando) }}</span>
                      <span v-if="movimiento.esUltima" class="sr-only">
                        {{ texto("juego.ultimaJugada") }}
                      </span>
                    </li>
                  </ol>
                </section>
              </div>

              <div class="mesa-juego">
                <div class="estado-turno" :class="clasesEstadoTurno">
                  <div class="estado-turno-zona estado-turno-tiempo">
                    <span class="estado-turno-etiqueta">{{ texto("juego.tiempo") }}</span>
                    <span class="estado-turno-valor">{{ formatearDuracion(duracionTranscurrida()) }}</span>
                  </div>
                  <div class="estado-turno-centro">
                    <span class="estado-punto" aria-hidden="true" />
                    <div class="estado-turno-estado">
                      <span class="estado-turno-rol">{{ texto(etiquetaTurno) }}</span>
                      <span class="estado-turno-texto">{{ estadoTexto }}</span>
                    </div>
                    <span v-if="enJaque" class="chip aviso-jaque">{{ texto("juego.enJaque") }}</span>
                    <span v-if="pensando" class="chip calculando">{{ texto("juego.calculando") }}</span>
                  </div>
                  <div class="estado-turno-zona estado-turno-movimientos">
                    <span class="estado-turno-etiqueta">{{ texto("juego.movimientos") }}</span>
                    <span class="estado-turno-valor">{{ partida?.estado.historial.length ?? 0 }}</span>
                  </div>
                </div>
                <p v-if="errorMaquina" class="error-ia panel" role="alert">
                  {{ texto("general.errorIa") }}
                  <button class="boton secundario" type="button" @click="reintentarMaquina">
                    {{ texto("juego.reintentar") }}
                  </button>
                </p>
                <div class="mesa-tablero">
                  <TableroAjedrez
                    v-if="partida"
                    :estado="partida.estado"
                    :orientacion="orientacion"
                    :ultimo-movimiento="ultimoMovimiento"
                    :deshabilitado="bloqueadoTablero"
                    animar
                    @mover="moverHumano"
                  />
                </div>
                <p v-if="pensandoSugerencia" class="mensaje-ayuda panel" role="status">
                  {{ texto("juego.calculando") }}
                </p>
                <p v-else-if="mensajeAyuda" class="mensaje-ayuda panel" role="status">
                  {{ mensajeAyuda }}
                </p>
                <div v-if="partida && serie" class="serie panel">
                  <span class="etiqueta">{{ texto("juego.serieRonda", { n: rondaSerieMostrada }) }}</span>
                  <span>{{ texto("juego.serieMarcador", { a: serie.victorias, b: serie.derrotas }) }}</span>
                  <span v-if="serieTerminadaVista">{{ serieTerminadaVista }}</span>
                </div>
              </div>

              <div v-revelar.grupo class="arena-columna arena-columna-der">
                <PanelJugador
                  v-if="partida"
                  class="rival"
                  :rol="texto('juego.adversario')"
                  :nombre="nombreRivalActual"
                  :retrato="retratoRivalActual"
                  :alt-retrato="texto('retrato.rival', { rival: nombreRivalActual })"
                  :etiqueta-abrir="texto('ficha.abrir', { personaje: nombreRivalActual })"
                  :imagen-rey="imagenReyRival"
                  :bando="bandoRival"
                  :nivel="nombreNivel(partida.nivel)"
                  @abrir="abrirFichaRival(partida.nivel)"
                />

                <BandejaCapturas
                  v-if="partida"
                  class="bandeja-adversario"
                  :titulo="texto('juego.capturasAdversario')"
                  :capturas="capturasVista.adversario"
                />

                <section v-if="partida" class="acciones-panel" aria-labelledby="titulo-acciones">
                  <h2 id="titulo-acciones" class="etiqueta acciones-titulo">{{ texto("juego.acciones") }}</h2>
                  <div class="juego-acciones">
                    <div class="acciones-grupo">
                      <h3 class="etiqueta acciones-grupo-titulo">{{ texto("juego.ayudasJuego") }}</h3>
                      <button
                        class="boton accion-ayuda accion-jade"
                        type="button"
                        :disabled="!sugerirDisponible"
                        @click="pedirSugerencia"
                      >
                        <span>{{ texto("juego.sugerir") }}</span>
                      </button>
                      <button
                        class="boton accion-ayuda accion-marfil"
                        type="button"
                        :disabled="!avisoDisponible"
                        @click="pedirAviso"
                      >
                        <span>{{ texto("juego.aviso") }}</span>
                      </button>
                      <button
                        class="boton accion-ayuda accion-jade"
                        type="button"
                        :disabled="!deshacerDisponible"
                        @click="deshacer"
                      >
                        <span>{{ texto("juego.deshacer") }}</span>
                      </button>
                    </div>
                    <div class="acciones-grupo">
                      <h3 class="etiqueta acciones-grupo-titulo">{{ texto("juego.gestionPartida") }}</h3>
                      <button
                        v-if="serie && serieCompleta && !resultadoAbierto"
                        class="boton primario accion-jade"
                        type="button"
                        @click="siguienteRonda"
                      >
                        <span>{{ texto("juego.otraPartida") }}</span>
                      </button>
                      <button
                        class="boton accion-gestion accion-oscura"
                        type="button"
                        @click="solicitarNuevaPartida"
                      >
                        <span>{{ texto("juego.nuevaPartida") }}</span>
                      </button>
                      <button
                        class="boton accion-abandonar accion-cinabrio"
                        type="button"
                        @click="solicitarAbandono"
                      >
                        <span>{{ texto("juego.abandonar") }}</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div class="separador-ornamental separador-duelo" aria-hidden="true">
              <SeparadorOrnamental />
            </div>

            <VitrinaLogros
              v-if="partida"
              v-revelar
              class="vitrina-arena"
              :logros="logrosVista"
              :desbloqueados="logrosDesbloqueados"
              :titulo="texto('inicio.vitrinaTitulo')"
              :subtitulo="texto('inicio.vitrinaSubtituloPersonaje', { personaje: nombreHumano })"
              :resaltados="logrosResaltados"
            />

            <div v-if="celebracionVictoria" class="celebracion-victoria" aria-hidden="true">
              <span class="cartel-victoria">{{ texto("juego.victoria") }}</span>
              <span
                v-for="(particula, indice) in particulasVictoria"
                :key="indice"
                class="particula"
                :style="particula"
              />
            </div>
          </div>
        </div>
      </section>
      </Transition>
    </main>
    <!-- Diálogos modales -->
    <div v-if="modal" class="velo" :class="{ 'velo-resultado': modal === 'resultado' }" aria-hidden="true" />

    <section
      v-if="modal === 'confirmacion'"
      class="dialogo confirmacion panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-confirmacion"
      ref="dialogoConfirmacion"
      tabindex="-1"
      @keydown.esc="cancelarConfirmacion"
      @keydown="alPulsarDialogo"
    >
      <p class="dialogo-marca etiqueta">{{ texto("marca.nombre") }} · {{ texto("marca.lema") }}</p>
      <h2 id="titulo-confirmacion">
        {{ texto(confirmacionVista.titulo) }}
      </h2>
      <div class="dialogo-acciones">
        <button
          class="boton secundario"
          type="button"
          ref="cancelarConfirmacion"
          @click="cancelarConfirmacion"
        >
          {{ texto(confirmacionVista.no) }}
        </button>
        <button class="boton" :class="confirmacionVista.clase" type="button" @click="confirmarModal">
          {{ texto(confirmacionVista.si) }}
        </button>
      </div>
    </section>

    <section
      v-if="modal === 'logro' && logroActualVista"
      class="dialogo desbloqueo panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-desbloqueo"
      ref="dialogoLogro"
      tabindex="-1"
      @keydown.esc="cerrarLogro"
      @keydown="alPulsarDialogo"
    >
      <p class="etiqueta">{{ texto("desbloqueo.etiqueta") }}</p>
      <h2 id="titulo-desbloqueo">{{ logroActualVista.nombre }}</h2>
      <p class="etiqueta desbloqueo-personaje">
        {{ texto("desbloqueo.personaje", { personaje: logroActualVista.personaje }) }}
      </p>
      <img
        class="desbloqueo-medalla"
        :src="logroActualVista.imagen"
        alt=""
        aria-hidden="true"
        width="128"
        height="128"
      >
      <p>{{ logroActualVista.descripcion }}</p>
      <p class="etiqueta">{{ texto("desbloqueo.distincion") }}</p>
      <button class="boton primario" type="button" @click="cerrarLogro">
        {{ texto("desbloqueo.continuar") }}
      </button>
    </section>

    <section
      v-if="modal === 'resultado' && resultadoVista"
      class="dialogo resultado panel"
      :class="resultadoTipo ? `resultado-${resultadoTipo}` : undefined"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-resultado"
      ref="dialogoResultado"
      tabindex="-1"
      @keydown.esc="cerrarResultado"
      @keydown="alPulsarDialogo"
    >
      <SeparadorOrnamental class="dialogo-ornamento" />
      <p class="dialogo-marca etiqueta">{{ texto("marca.nombre") }} · {{ texto("marca.lema") }}</p>
      <h2 id="titulo-resultado">{{ resultadoVista.titulo }}</h2>
      <p class="resultado-texto">{{ resultadoVista.texto }}</p>
      <p v-if="resultadoVista.motivo" class="chip resultado-motivo">
        {{ texto("resultado.motivo", { motivo: resultadoVista.motivo }) }}
      </p>
      <p v-if="serieTerminadaVista" class="serie-resultado">{{ serieTerminadaVista }}</p>
      <div class="dialogo-acciones">
        <button
          class="boton primario"
          type="button"
          @click="serieAbierta ? siguienteRonda() : empezarPartida()"
        >
          {{ texto(serieAbierta ? "juego.siguienteRonda" : "juego.otraPartida") }}
        </button>
        <button class="boton secundario" type="button" @click="cerrarResultado">
          {{ texto("resultado.cerrar") }}
        </button>
      </div>
    </section>

    <Transition
      name="ficha-modal"
      appear
      :css="modal === null"
      @before-leave="alIniciarSalidaFicha"
      @after-leave="alTerminarSalidaFicha"
    >
      <FichaPersonaje
        v-if="fichaAbierta"
        :ficha="fichaAbierta"
        :puede-elegir="puedeElegirFicha"
        :restaurar-foco="false"
        @cerrar="cerrarFicha"
        @elegir="elegirFicha"
        @navegar="abrirFicha"
      />
    </Transition>

    <footer
      class="pie"
      :class="{
        'pie-inicio': vista === 'inicio',
        'pie-juego': vista === 'juego',
      }"
      :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
    >
      <div class="pie-composicion">
        <figure class="pie-lado pie-izquierda" aria-hidden="true">
          <img
            src="/art/jade-vi/pie/izquierda.webp"
            alt=""
            width="600"
            height="533"
            loading="lazy"
            decoding="async"
          >
        </figure>
        <div class="pie-centro">
          <SeparadorOrnamental class="pie-ornamento" />
          <p class="pie-marca">{{ texto("marca.nombre") }}</p>
          <p class="pie-lema">{{ texto("pie.lema") }}</p>
          <SeparadorOrnamental class="pie-ornamento pie-ornamento-inferior" />
          <p class="pie-info">{{ texto("pie.info") }}</p>
        </div>
        <figure class="pie-lado pie-derecha" aria-hidden="true">
          <img
            src="/art/jade-vi/pie/derecha.webp"
            alt=""
            width="600"
            height="533"
            loading="lazy"
            decoding="async"
          >
        </figure>
      </div>
    </footer>

    <p class="sr-only" aria-live="polite">{{ anuncio }}</p>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  min-height: 100vh;
  flex-direction: column;
}
@supports (min-height: 100dvh) {
  .app {
    min-height: 100dvh;
  }
}

.saltar {
  position: absolute;
  top: -100px;
  left: 1rem;
  z-index: 100;
  padding: 0.7rem 1rem;
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface);
  color: var(--jv-text);
  border: 1px solid var(--jv-gold);
}
.saltar:focus {
  top: 1rem;
}

.cabecera {
  position: relative;
  z-index: 20;
  overflow: hidden;
  border-bottom: 1px solid var(--jv-gold);
  background: var(--jv-lacquer);
  color: var(--jv-ivory);
  box-shadow: 0 1px 0 rgb(var(--jv-rgb-negro) / 0.28);
}
.marca {
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  overflow: hidden;
  background: linear-gradient(180deg, var(--jv-jade-panel-2), var(--jv-jade-panel-3));
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.marca-sky {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 46%;
  opacity: 0.96;
  filter: var(--jv-cielo-filtro);
  transition: filter var(--jv-dur-tema) ease;
}
.marca::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--jv-lacquer) 4%, transparent),
      transparent 46%,
      color-mix(in srgb, var(--jv-lacquer) 24%, transparent)
    ),
    radial-gradient(
      ellipse 54% 76% at 50% 52%,
      color-mix(in srgb, var(--jv-lacquer) 26%, transparent),
      transparent 72%
    );
}
.marca-cartela {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: min(430px, 70vw, 36vh);
  aspect-ratio: 442 / 236;
  margin: 0 auto;
  padding-block: clamp(0.5rem, 1vw, 0.85rem);
}
.marca-imagen {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  filter: drop-shadow(0 8px 16px rgb(var(--jv-rgb-negro) / 0.48));
  transition: filter var(--jv-dur-micro) ease;
}
.marca:hover .marca-imagen,
.marca:focus-visible .marca-imagen {
  filter: drop-shadow(0 10px 20px rgb(var(--jv-rgb-negro) / 0.56)) brightness(1.04);
}
.marca:focus-visible {
  outline-offset: -3px;
}

.cabecera-barra {
  position: relative;
  z-index: 2;
  overflow: hidden;
  border-top: 2px solid var(--jv-gold);
  background:
    linear-gradient(100deg, transparent, rgb(var(--jv-rgb-oro) / 0.08) 50%, transparent),
    var(--jv-textura-jade) center / 120px repeat,
    linear-gradient(100deg, var(--jv-jade-panel-3), var(--jv-jade-panel-1) 50%, var(--jv-jade-panel-3));
  background-blend-mode: normal, soft-light, normal;
  box-shadow:
    inset 0 1px 0 rgb(var(--jv-rgb-blanco) / 0.12),
    inset 0 -1px 0 rgb(var(--jv-rgb-negro) / 0.35);
}
.cabecera-barra::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  background: var(--jv-textura-celosia) center / 96px repeat;
  opacity: 0.16;
  pointer-events: none;
}
.cabecera-barra-interior {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 54px;
  padding-block: 5px;
}
.navegacion {
  display: flex;
  justify-content: center;
  max-width: 100%;
  padding: 3px;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 68%, var(--jv-jade-panel-3));
  border-radius: var(--jv-radius-m);
  background: linear-gradient(
    180deg,
    var(--jv-jade-panel-1) 0%,
    var(--jv-jade-panel-2) 52%,
    var(--jv-jade-panel-3) 100%
  );
  box-shadow:
    inset 0 0 0 1px rgb(var(--jv-rgb-negro) / 0.28),
    inset 0 1px 0 rgb(var(--jv-rgb-blanco) / 0.08);
}
.navegacion-interior {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px;
  overflow: visible;
}
.cabecera-acciones {
  position: absolute;
  right: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}
.cabecera-acciones .boton-icono {
  width: 44px;
  height: 44px;
  border-color: color-mix(in srgb, var(--jv-gold) 75%, var(--jv-wood-deep));
  background:
    radial-gradient(circle at 35% 24%, rgb(var(--jv-rgb-blanco) / 0.18), transparent 62%),
    linear-gradient(180deg, var(--jv-jade-panel-1), var(--jv-jade-panel-2) 52%, var(--jv-jade-panel-3));
  color: var(--jv-jade-panel-gold);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-jade-panel-3) 82%, transparent),
    inset 0 0 0 2px color-mix(in srgb, var(--jv-gold) 34%, transparent),
    inset 0 1px 0 rgb(var(--jv-rgb-blanco) / 0.18),
    0 2px 4px rgb(var(--jv-rgb-negro) / 0.32);
}
.cabecera-acciones .boton-icono:hover {
  border-color: var(--jv-gold-bright);
  color: var(--jv-paper-1);
  filter: brightness(1.08);
}
.nav-boton {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  flex: 0 0 auto;
  padding: 0.35rem clamp(0.65rem, 1.4vw, 1.25rem);
  border: 1px solid transparent;
  border-radius: var(--jv-radius-s);
  background: linear-gradient(180deg, rgb(var(--jv-rgb-negro) / 0.12), rgb(var(--jv-rgb-negro) / 0.24));
  color: color-mix(in srgb, var(--jv-ivory) 92%, transparent);
  font-family: inherit;
  font-weight: 700;
  font-size: 0.95rem;
  line-height: 1.2;
  white-space: nowrap;
  text-shadow: 0 1px 0 rgb(var(--jv-rgb-negro) / 0.42);
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    color var(--jv-dur-micro) var(--jv-curva),
    background var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva),
    box-shadow var(--jv-dur-micro) var(--jv-curva);
}
.icono-menu {
  display: block;
  flex: none;
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.nav-boton:hover {
  border-color: color-mix(in srgb, var(--jv-gold) 58%, transparent);
  background: linear-gradient(180deg, rgb(var(--jv-rgb-oro-palido) / 0.16), rgb(var(--jv-rgb-negro) / 0.08));
  color: var(--jv-ivory);
  transform: translateY(-1px);
}
.nav-boton:active {
  transform: translateY(1px);
  box-shadow: inset 0 2px 4px rgb(var(--jv-rgb-negro) / 0.45);
}
.nav-boton.activo::after {
  content: "";
  position: absolute;
  right: 18%;
  bottom: 2px;
  left: 18%;
  height: 2px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, var(--jv-gold-bright), transparent);
  pointer-events: none;
}
.nav-boton.activo {
  border-color: var(--jv-gold-bright);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--jv-jade-panel-1) 86%, var(--jv-gold-bright)) 0%,
    var(--jv-jade-panel-2) 55%,
    var(--jv-jade-panel-3) 100%
  );
  color: var(--jv-paper-1);
  box-shadow:
    inset 0 1px 0 rgb(var(--jv-rgb-blanco) / 0.2),
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 18%, transparent);
}
.nav-boton:focus-visible {
  outline: 2px solid var(--jv-jade-panel-gold);
  outline-offset: 2px;
}

.aviso-almacen {
  margin-block: 0.75rem;
  padding: 0.65rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--jv-accent-cinnabar) 60%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-accent-cinnabar) 12%, var(--jv-surface));
  color: var(--jv-text);
  font-size: 0.95rem;
}

.vistas {
  flex: 1 0 auto;
  padding-block: 1.5rem 2.5rem;
}
.vistas-inicio {
  padding-bottom: 0;
}
.vistas-juego {
  padding-bottom: 0;
}

h1:where(:not(.etiqueta)),
h2:where(:not(.etiqueta)),
h3:where(:not(.etiqueta)) {
  font-family: var(--jv-font-display);
  line-height: var(--jv-leading-display);
  letter-spacing: 0.01em;
  text-wrap: balance;
}
.acciones-titulo.etiqueta {
  font-size: 0.68rem;
}
h1:where(:not(.etiqueta)) {
  margin: 0.2rem 0 0.6rem;
  font-size: clamp(1.55rem, 3.2vw, 2.1rem);
  line-height: var(--jv-leading-display);
  color: var(--jv-text);
}
h2:where(:not(.etiqueta)) {
  font-size: clamp(1.08rem, 1.8vw, 1.32rem);
  color: var(--jv-text);
}
h3:where(:not(.etiqueta)) {
  font-size: 0.96rem;
  color: var(--jv-text);
}
p {
  margin: 0.35rem 0;
}

.inicio {
  margin-top: -1.5rem;
}
.inicio-seccion {
  margin-top: clamp(2.1rem, 4.6vw, 3.6rem);
}
.seccion-cabecera {
  display: grid;
  gap: 0.2rem;
  margin-bottom: clamp(1rem, 2.2vw, 1.5rem);
}
.seccion-cabecera h2 {
  margin: 0;
  color: var(--jv-text);
}
.seccion-cabecera p {
  margin: 0;
  max-width: 62ch;
  color: var(--jv-text-soft);
}
.seccion-cabecera-centrada {
  justify-items: center;
  text-align: center;
}

.hero-portada {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  min-height: clamp(460px, 40vw, 760px);
  margin-top: 0;
  color: var(--jv-hero-texto);
  background: var(--jv-hero-fondo);
}
.hero-escena {
  position: absolute;
  inset: 0;
  z-index: -2;
  pointer-events: none;
  background: var(--jv-escena-portada) 68% center / cover no-repeat;
}
.hero-escena::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--jv-hero-velo-lateral), var(--jv-hero-velo-inferior);
}
.hero-contenido {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  width: min(100% - 2rem, 1180px);
  margin-inline: auto;
  padding-block: clamp(3.5rem, 8vw, 6.5rem);
}
.hero-texto {
  min-width: 0;
  max-width: min(570px, 94%);
}
.hero-texto .etiqueta {
  margin: 0;
  color: var(--jv-oro-claro);
  font-size: clamp(0.78rem, 1vw, 0.92rem);
  letter-spacing: 0.22em;
}
.hero-texto h1 {
  margin: 1rem 0 1.05rem;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-marfil-claro);
  font-size: clamp(1.7rem, 1.1rem + 2.1vw, 2.75rem);
  line-height: var(--jv-leading-display);
  letter-spacing: 0.005em;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 2px 10px rgb(var(--jv-rgb-negro) / 0.35));
}
.hero-descripcion {
  max-width: 48ch;
  margin: 0;
  color: var(--jv-hero-descripcion);
  font-size: clamp(1rem, 0.95rem + 0.3vw, 1.12rem);
  line-height: 1.55;
}
.hero-acciones {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 1.45rem;
}
.hero-boton {
  --hero-borde: color-mix(in srgb, var(--jv-gold-bright) 70%, var(--jv-oro-borde-oscuro));
  --hero-borde-hover: var(--jv-oro-brillo);
  --hero-filete: color-mix(in srgb, var(--jv-gold-bright) 42%, transparent);
  --hero-marca: var(--jv-gold-bright);
  --hero-fondo:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.12), transparent 55%), rgb(var(--jv-rgb-laca) / 0.72);
  --hero-fondo-hover:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.18), transparent 55%), rgb(var(--jv-rgb-laca) / 0.84);
  --hero-texto: var(--jv-hero-boton-texto);
  --hero-texto-hover: var(--jv-hero-boton-texto);
  --hero-sombra:
    inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.16), 0 8px 18px -12px rgb(var(--jv-rgb-negro) / 0.65);
  --hero-sombra-hover:
    inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.24), 0 12px 22px -12px rgb(var(--jv-rgb-negro) / 0.78);
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 0.7rem;
  width: 100%;
  min-width: 0;
  min-height: 60px;
  padding: 0.35rem 0.6rem;
  overflow: hidden;
  border: 1px solid var(--hero-borde);
  border-radius: var(--jv-radius-m);
  background: var(--hero-fondo);
  box-shadow: var(--hero-sombra);
  color: var(--hero-texto);
  font-family: var(--jv-font);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.01em;
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva),
    box-shadow var(--jv-dur-micro) var(--jv-curva),
    filter var(--jv-dur-micro) var(--jv-curva);
}
.hero-boton-jade {
  --hero-borde: color-mix(in srgb, var(--jv-gold-bright) 84%, var(--jv-oro-borde-oscuro));
  --hero-filete: rgb(var(--jv-rgb-oro-luz) / 0.32);
  --hero-fondo:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.22), transparent 42%),
    radial-gradient(
      120% 100% at 50% 0%,
      var(--jv-jade-vivo-1) 0%,
      var(--jv-jade-vivo-2) 46%,
      var(--jv-jade-vivo-3) 100%
    );
  --hero-fondo-hover:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.26), transparent 44%),
    radial-gradient(
      120% 100% at 50% 0%,
      var(--jv-jade-vivo-hover-1) 0%,
      var(--jv-jade-vivo-hover-2) 46%,
      var(--jv-jade-vivo-hover-3) 100%
    );
  --hero-texto: var(--jv-hero-jade-texto);
  --hero-texto-hover: var(--jv-hero-jade-texto-hover);
  --hero-sombra:
    inset 0 -10px 16px rgb(var(--jv-rgb-verde-noche) / 0.42),
    0 11px 22px -12px rgb(var(--jv-rgb-negro) / 0.72), 0 0 0 3px rgb(var(--jv-rgb-oro) / 0.12);
  --hero-sombra-hover:
    inset 0 -10px 16px rgb(var(--jv-rgb-verde-noche) / 0.38),
    0 14px 26px -12px rgb(var(--jv-rgb-negro) / 0.78), 0 0 0 3px rgb(var(--jv-rgb-oro) / 0.2);
}
.hero-boton-marfil {
  --hero-borde: color-mix(in srgb, var(--jv-gold-deep) 82%, var(--jv-hero-marfil-borde-sombra));
  --hero-borde-hover: var(--jv-oro-marfil-borde);
  --hero-filete: color-mix(in srgb, var(--jv-oro-profundo) 48%, transparent);
  --hero-marca: var(--jv-oro-profundo);
  --hero-fondo:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.5), transparent 45%),
    linear-gradient(
      180deg,
      var(--jv-hero-marfil-1) 0%,
      var(--jv-hero-marfil-2) 52%,
      var(--jv-hero-marfil-3) 100%
    );
  --hero-fondo-hover:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.58), transparent 46%),
    linear-gradient(
      180deg,
      var(--jv-hero-marfil-hover-1) 0%,
      var(--jv-hero-marfil-hover-2) 52%,
      var(--jv-hero-marfil-hover-3) 100%
    );
  --hero-texto: var(--jv-marfil-texto);
  --hero-texto-hover: var(--jv-marfil-texto-hover);
  --hero-sombra:
    inset 0 -8px 12px rgb(var(--jv-rgb-miel) / 0.28), 0 8px 16px -12px rgb(var(--jv-rgb-negro) / 0.62);
  --hero-sombra-hover:
    inset 0 -8px 12px rgb(var(--jv-rgb-miel) / 0.22), 0 12px 20px -12px rgb(var(--jv-rgb-negro) / 0.68);
}
.hero-boton-laca {
  --hero-borde: color-mix(in srgb, var(--jv-oro-claro) 56%, var(--jv-hero-laca-borde-oscuro));
  --hero-fondo:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.09), transparent 55%),
    linear-gradient(180deg, rgb(var(--jv-rgb-laca-jade) / 0.86), rgb(var(--jv-rgb-laca) / 0.74));
  --hero-fondo-hover:
    linear-gradient(180deg, rgb(var(--jv-rgb-blanco) / 0.13), transparent 55%),
    linear-gradient(180deg, rgb(var(--jv-rgb-laca-profundo) / 0.92), rgb(var(--jv-rgb-laca) / 0.86));
  backdrop-filter: blur(4px);
}
.hero-boton:focus-visible {
  outline: 3px solid var(--jv-jade-panel-gold);
  outline-offset: 3px;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--jv-jade-panel-gold) 22%, transparent);
}
.hero-boton:disabled {
  cursor: not-allowed;
  filter: saturate(0.55) brightness(0.82);
  opacity: 0.62;
  transform: none;
}
.hero-boton:hover:not(:disabled) {
  border-color: var(--hero-borde-hover);
  background: var(--hero-fondo-hover);
  box-shadow: var(--hero-sombra-hover);
  color: var(--hero-texto-hover);
  transform: translateY(-1px);
}
.hero-boton:active:not(:disabled) {
  transform: translateY(1px);
  box-shadow:
    inset 0 3px 7px rgb(var(--jv-rgb-negro) / 0.34),
    inset 0 0 0 1px rgb(var(--jv-rgb-oro-luz) / 0.18);
}
.hero-boton-icono {
  flex: none;
  position: relative;
  z-index: 1;
  width: 36px;
  height: 36px;
  object-fit: contain;
}
.hero-boton-etiqueta {
  position: relative;
  z-index: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.hero-boton::before {
  content: "";
  position: absolute;
  inset: 4px;
  border: 1px solid var(--hero-filete);
  border-radius: calc(var(--jv-radius-m) - 3px);
  pointer-events: none;
}
.hero-boton::after {
  content: "";
  position: absolute;
  top: 7px;
  right: 8px;
  width: 4px;
  height: 4px;
  background: var(--hero-marca);
  opacity: 0.68;
  transform: rotate(45deg);
  pointer-events: none;
}

.vista-juego-escena {
  background: var(--jv-escena-duelo) center 28% / cover no-repeat;
}

.inicio-identidad {
  position: relative;
  z-index: 2;
  margin-top: calc(-1 * clamp(1.2rem, 2.4vw, 2.4rem));
  margin-bottom: clamp(2rem, 4.5vw, 3.4rem);
}
.identidad-indicadores {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(0.5rem, 1.4vw, 0.9rem);
  margin: 0;
  padding: 0;
  list-style: none;
}
.identidad-indicador {
  position: relative;
  min-width: 0;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 64%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background:
    var(--jv-brillo), linear-gradient(165deg, var(--jv-ficha-contenido-1), var(--jv-ficha-contenido-2));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 24%, transparent),
    var(--jv-shadow-soft);
  transition:
    transform var(--jv-dur-entrada) var(--jv-curva),
    border-color var(--jv-dur-entrada) var(--jv-curva),
    box-shadow var(--jv-dur-entrada) var(--jv-curva);
}
.identidad-indicador:hover {
  border-color: var(--jv-gold-bright);
  box-shadow: 0 18px 34px -22px rgb(var(--jv-rgb-negro) / 0.6);
  transform: translateY(-3px);
}
.identidad-indicador:focus-within {
  border-color: var(--jv-gold-bright);
}
.identidad-panel {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 0.55rem;
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 0.75rem 0.85rem 0.7rem;
  border: 0;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.identidad-panel:focus-visible {
  outline: 2px solid var(--jv-gold-bright);
  outline-offset: 2px;
}
.identidad-cabecera {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
}
.identidad-indicador::before,
.identidad-indicador::after {
  content: "";
  position: absolute;
  width: 11px;
  height: 11px;
  background: url("/art/jade-vi/esquina.svg") center / contain no-repeat;
  opacity: 0.55;
  pointer-events: none;
}
.identidad-indicador::before {
  top: 3px;
  left: 3px;
}
.identidad-indicador::after {
  right: 3px;
  bottom: 3px;
  transform: rotate(180deg);
}
.identidad-medallon {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: clamp(44px, 4vw, 56px);
  aspect-ratio: 1;
}
.identidad-medallon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.identidad-texto {
  display: grid;
  min-width: 0;
  line-height: 1.1;
}
.identidad-cifra {
  color: var(--jv-gold);
  font-family: var(--jv-font-title);
  font-size: clamp(1.35rem, 2vw, 1.85rem);
  font-weight: 700;
  line-height: 1;
}
.identidad-etiqueta {
  overflow-wrap: anywhere;
  color: var(--jv-text-soft);
  font-size: 0.78rem;
  line-height: 1.25;
}
.identidad-desc {
  color: var(--jv-text-soft);
  font-size: 0.82rem;
  line-height: 1.4;
}
.identidad-accion {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--jv-gold);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.2;
}
.identidad-accion .icono {
  width: 14px;
  height: 14px;
}

.caminos-rejilla {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.8rem, 1.8vw, 1.2rem);
}
.camino-tarjeta {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 68%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background: var(--jv-brillo), linear-gradient(180deg, var(--jv-surface), var(--jv-surface-2));
  box-shadow: var(--jv-shadow-soft);
  color: var(--jv-text);
  text-align: left;
  transition:
    transform var(--jv-dur-entrada) var(--jv-curva),
    border-color var(--jv-dur-entrada) var(--jv-curva),
    box-shadow var(--jv-dur-entrada) var(--jv-curva);
}
.camino-tarjeta:hover {
  border-color: var(--jv-gold-bright);
  box-shadow: 0 18px 34px -22px rgb(var(--jv-rgb-negro) / 0.6);
  transform: translateY(-4px);
}
.camino-tarjeta:active {
  transform: translateY(0);
}
.camino-tarjeta:focus-visible {
  outline-offset: 4px;
}
.camino-ilustracion {
  position: relative;
  display: block;
  overflow: hidden;
  background: var(--jv-camino-fondo);
}
.camino-ilustracion::after {
  content: "";
  position: absolute;
  inset: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--jv-gold) 62%, transparent);
  box-shadow: inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.25);
  pointer-events: none;
}
.camino-ilustracion img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
  transition:
    transform var(--jv-dur-panel) var(--jv-curva),
    filter var(--jv-dur-panel) var(--jv-curva);
}
.camino-cartela {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(86%, 260px);
  margin: -1.15rem auto 0;
  padding: 0.38rem 1.3rem 0.42rem;
  border: 1px solid var(--jv-gold);
  border-radius: 3px;
  background: linear-gradient(180deg, var(--jv-metal-1), var(--jv-metal-2));
  box-shadow:
    inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.24),
    0 6px 14px -8px rgb(var(--jv-rgb-negro) / 0.7);
}
.camino-cartela::before,
.camino-cartela::after {
  content: "◆";
  position: absolute;
  top: 50%;
  color: color-mix(in srgb, var(--jv-oro-claro) 70%, transparent);
  font-size: 0.5rem;
  transform: translateY(-50%);
}
.camino-cartela::before {
  left: 0.55rem;
}
.camino-cartela::after {
  right: 0.55rem;
}
.camino-titulo {
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-oro-claro);
  font-family: var(--jv-font-display);
  font-size: clamp(0.98rem, 1.2vw, 1.22rem);
  font-weight: 700;
  line-height: 1.95;
  letter-spacing: 0.05em;
  -webkit-text-fill-color: transparent;
}
.camino-desc {
  display: block;
  padding: 0.75rem clamp(0.85rem, 1.6vw, 1.15rem) 1.05rem;
  color: var(--jv-text-soft);
  font-size: 0.93rem;
  line-height: 1.45;
}

.variantes-portada {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.8rem, 1.8vw, 1.2rem);
}
.variante-vista {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
  padding: clamp(0.8rem, 1.6vw, 1.1rem);
  border: 1px solid color-mix(in srgb, var(--jv-border) 86%, var(--jv-gold));
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-brillo), linear-gradient(165deg, var(--jv-ficha-contenido-1), var(--jv-ficha-contenido-2));
  box-shadow: var(--jv-shadow-soft);
  text-align: center;
  transition:
    transform var(--jv-dur-entrada) var(--jv-curva),
    border-color var(--jv-dur-entrada) var(--jv-curva),
    box-shadow var(--jv-dur-entrada) var(--jv-curva);
}
.variante-vista:hover,
.variante-vista:focus-within {
  border-color: var(--jv-gold);
}
.variante-vista h3 {
  margin: 0;
  font-size: clamp(1rem, 1.35vw, 1.2rem);
  line-height: 1.95;
}
.variante-previa {
  margin: 0;
  padding: 0.45rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 48%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background:
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 16%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    var(--jv-bg-2);
  background-blend-mode: normal, soft-light, normal;
}
.variante-previa :deep(.tablero) {
  width: 100%;
  max-width: 250px;
  margin-inline: auto;
}
.variante-desc {
  margin: 0;
  color: var(--jv-text-soft);
  font-size: 0.88rem;
  line-height: 1.42;
}
.variante-datos {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem;
  margin-bottom: 0.75rem;
}
.variante-datos .chip {
  font-size: 0.72rem;
}
.variante-accion,
.protagonistas-accion {
  --hero-borde: var(--jv-boton-laca-borde);
  --hero-borde-hover: var(--jv-boton-laca-borde-hover);
  --hero-filete: var(--jv-boton-laca-filete);
  --hero-marca: var(--jv-boton-laca-rombo);
  --hero-fondo: var(--jv-boton-laca-fondo);
  --hero-fondo-hover: var(--jv-boton-laca-fondo-hover);
  --hero-texto: var(--jv-boton-laca-texto);
  --hero-texto-hover: var(--jv-boton-laca-texto);
  --hero-sombra: var(--jv-boton-laca-sombra);
  --hero-sombra-hover: var(--jv-boton-laca-sombra-hover);
}
.variante-accion {
  gap: 0.45rem;
  margin-top: auto;
  justify-content: center;
  min-height: 54px;
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}
.variante-accion .hero-boton-icono {
  width: 24px;
  height: 24px;
}

.protagonistas-rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: clamp(0.9rem, 2vw, 1.35rem);
}
.protagonistas-panel {
  --panel-1: var(--jv-jade-panel-1);
  --panel-2: var(--jv-jade-panel-2);
  --panel-3: var(--jv-jade-panel-3);
  --panel-texto: var(--jv-jade-panel-text);
  --panel-texto-suave: var(--jv-jade-panel-text-soft);
  --panel-oro: var(--jv-jade-panel-gold);
  --panel-textura: var(--jv-textura-jade);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: clamp(1.05rem, 2vw, 1.5rem) clamp(0.85rem, 1.8vw, 1.35rem) clamp(0.95rem, 1.6vw, 1.2rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 70%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--panel-1) 50%, transparent),
      color-mix(in srgb, var(--panel-3) 58%, transparent)
    ),
    var(--panel-textura) center / 190px repeat,
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-gold-bright) 16%, transparent),
      transparent 58%
    ),
    linear-gradient(165deg, var(--panel-1) 0%, var(--panel-2) 52%, var(--panel-3) 100%);
  background-blend-mode: soft-light, normal, soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 34%, transparent),
    inset 0 0 0 4px color-mix(in srgb, var(--panel-3) 45%, transparent),
    inset 0 0 28px rgb(var(--jv-rgb-negro) / 0.32),
    var(--jv-shadow-soft);
  color: var(--panel-texto);
}
.protagonistas-panel.adversarios {
  --panel-1: var(--jv-cinnabar-panel-1);
  --panel-2: var(--jv-cinnabar-panel-2);
  --panel-3: var(--jv-cinnabar-panel-3);
  --panel-texto: var(--jv-cinnabar-panel-text);
  --panel-texto-suave: var(--jv-cinnabar-panel-text-soft);
  --panel-oro: var(--jv-oro-panel);
  --panel-textura: var(--jv-textura-cinabrio);
}
.protagonistas-panel::before,
.protagonistas-panel::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 34px;
  height: 34px;
  background: url("/art/jade-vi/esquina.svg") center / contain no-repeat;
  pointer-events: none;
  opacity: 0.85;
}
.protagonistas-panel::before {
  top: 8px;
  left: 8px;
}
.protagonistas-panel::after {
  right: 8px;
  bottom: 8px;
  transform: rotate(180deg);
}
.protagonistas-cabecera {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.25rem;
  padding-inline: 1rem;
  text-align: center;
}
.protagonistas-panel h3 {
  margin: 0;
  background-image: none;
  color: var(--panel-oro);
  font-family: var(--jv-font-display);
  font-size: clamp(1.05rem, 1.45vw, 1.28rem);
  line-height: 1.55;
  -webkit-text-fill-color: currentColor;
}
.protagonistas-desc {
  margin: 0;
  color: var(--panel-texto-suave);
  font-size: 0.92rem;
  line-height: 1.4;
}
.protagonistas-lista {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.65rem clamp(0.45rem, 1vw, 0.75rem);
  margin-top: 1rem;
}
.protagonista {
  grid-column: span 2;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.28rem;
  min-width: 0;
  padding: 0.55rem 0.45rem 0.65rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 32%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--panel-3) 42%, transparent);
  color: var(--panel-texto);
  text-align: center;
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva),
    background-color var(--jv-dur-micro) var(--jv-curva),
    box-shadow var(--jv-dur-micro) var(--jv-curva);
}
.protagonista:nth-child(4) {
  grid-column: 2 / span 2;
}
.protagonista:nth-child(5) {
  grid-column: 4 / span 2;
}
.protagonista:hover {
  border-color: color-mix(in srgb, var(--panel-oro) 78%, transparent);
  background: color-mix(in srgb, var(--panel-2) 55%, transparent);
  transform: translateY(-2px);
}
.protagonista:active {
  transform: translateY(0);
}
.protagonista.seleccionado {
  border-color: var(--panel-oro);
  background: color-mix(in srgb, var(--panel-1) 72%, var(--jv-lacquer));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--panel-oro) 52%, transparent),
    0 10px 18px -12px rgb(var(--jv-rgb-negro) / 0.85);
}
.protagonista:focus-visible {
  outline-color: var(--panel-oro);
  outline-offset: 2px;
}
.protagonista-marco {
  position: relative;
  display: block;
  width: 100%;
  max-width: 148px;
  padding: 3px;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 52%, transparent);
  border-radius: calc(var(--jv-radius-m) + 2px);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--panel-oro) 22%, transparent), transparent 55%),
    color-mix(in srgb, var(--panel-3) 60%, transparent);
  box-shadow: 0 8px 16px -12px rgb(var(--jv-rgb-negro) / 0.85);
}
.protagonista-retrato {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 434 / 362;
  border-radius: var(--jv-radius-m);
  object-fit: cover;
}
.protagonista-distintivo {
  position: absolute;
  top: 0.42rem;
  right: 0.42rem;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--panel-oro);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%, var(--jv-distintivo-1), var(--jv-distintivo-2) 70%);
  box-shadow: 0 2px 6px rgb(var(--jv-rgb-negro) / 0.55);
  color: var(--jv-distintivo-texto);
  font-size: 0.65rem;
  line-height: 1;
}
.protagonista-nombre {
  color: var(--panel-oro);
  font-family: var(--jv-font-display);
  font-size: clamp(0.86rem, 0.95vw, 0.98rem);
  font-weight: 700;
  line-height: 1.68;
  overflow-wrap: anywhere;
}
.protagonista-desc,
.protagonista-nivel {
  color: var(--panel-texto-suave);
  font-size: 0.78rem;
  line-height: 1.3;
}
.protagonista-nivel {
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.protagonistas-pie {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: center;
  margin-top: auto;
  padding-top: 1rem;
}
.protagonistas-accion {
  justify-content: center;
  width: auto;
  max-width: 100%;
  min-height: 56px;
  padding: 0.7rem 2rem;
  font-size: 0.95rem;
}
.protagonistas-accion:focus-visible {
  outline-color: var(--panel-oro);
}

.inicio-biblioteca-panel {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 54%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 32px rgb(var(--jv-rgb-negro) / 0.34),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
}
.inicio-biblioteca-escena {
  position: absolute;
  inset: 0;
  z-index: -2;
  pointer-events: none;
  background: var(--jv-escena-biblioteca) center / cover no-repeat;
  opacity: 0.62;
  -webkit-mask-image: linear-gradient(
    90deg,
    var(--jv-mascara) 0%,
    rgb(var(--jv-rgb-negro) / 0.72) 42%,
    var(--jv-mascara) 100%
  );
  mask-image: linear-gradient(
    90deg,
    var(--jv-mascara) 0%,
    rgb(var(--jv-rgb-negro) / 0.72) 42%,
    var(--jv-mascara) 100%
  );
}
.inicio-biblioteca-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse at 20% 15%,
      color-mix(in srgb, var(--jv-gold-bright) 16%, transparent),
      transparent 55%
    ),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--jv-jade-panel-3) 82%, transparent) 0%,
      color-mix(in srgb, var(--jv-jade-panel-3) 62%, transparent) 46%,
      color-mix(in srgb, var(--jv-jade-panel-3) 44%, transparent) 100%
    ),
    linear-gradient(180deg, transparent 52%, color-mix(in srgb, var(--jv-jade-panel-3) 68%, transparent) 100%);
}
.inicio-biblioteca-panel::after {
  content: "";
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 0;
  width: 34px;
  height: 34px;
  background: url("/art/jade-vi/esquina.svg") center / contain no-repeat;
  opacity: 0.85;
  pointer-events: none;
}
.inicio-biblioteca-contenido {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.18fr);
  gap: clamp(1rem, 3vw, 2.4rem);
  align-items: center;
  padding: clamp(1.15rem, 2.8vw, 2.2rem);
}
.inicio-biblioteca-texto {
  display: grid;
  justify-items: start;
  gap: 0.35rem;
  max-width: 44ch;
  min-width: 0;
}
.inicio-biblioteca-texto .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-gold);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-wrap: balance;
}
.inicio-biblioteca-texto h2 {
  margin: 0;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-display);
  font-size: clamp(1.28rem, 2vw, 1.85rem);
  line-height: 1.95;
  -webkit-text-fill-color: transparent;
}
.inicio-biblioteca-desc {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.98rem;
  line-height: 1.55;
}
.biblioteca-accion,
.inicio-honores-accion {
  justify-content: center;
  gap: 0.45rem;
  width: auto;
  max-width: 100%;
  min-height: 54px;
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}
.biblioteca-accion {
  margin-top: 0.65rem;
}
.biblioteca-accion .hero-boton-icono,
.inicio-honores-accion .hero-boton-icono {
  width: 24px;
  height: 24px;
}
.inicio-tratados {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(0.5rem, 1.2vw, 0.9rem);
  align-items: start;
  margin: 0;
  padding: clamp(0.7rem, 1.5vw, 1.05rem) clamp(0.55rem, 1.3vw, 0.95rem) clamp(0.75rem, 1.5vw, 1rem);
  list-style: none;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 42%, transparent);
  border-radius: var(--jv-radius-m);
  background:
    linear-gradient(180deg, rgb(var(--jv-rgb-tinta) / 0.42), rgb(var(--jv-rgb-tinta) / 0.62)),
    var(--jv-textura-madera) center / 140px repeat;
  box-shadow:
    inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.14),
    inset 0 -18px 26px rgb(var(--jv-rgb-negro) / 0.45);
}
.inicio-tratado-item {
  min-width: 0;
}
.inicio-tratado {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--jv-radius-s);
  background: none;
  color: var(--jv-jade-panel-text);
  font: inherit;
  text-align: center;
  cursor: pointer;
}
.inicio-tratado-portada {
  display: block;
  width: 100%;
  padding: 3px;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 52%, var(--jv-oro-borde-tenue));
  border-radius: var(--jv-radius-s);
  background: linear-gradient(180deg, rgb(var(--jv-rgb-oro) / 0.25), rgb(var(--jv-rgb-marron) / 0.35));
  box-shadow:
    0 10px 16px -10px rgb(var(--jv-rgb-negro) / 0.85),
    inset 0 0 0 1px rgb(var(--jv-rgb-oro-luz) / 0.18);
  transition:
    transform var(--jv-dur-entrada) var(--jv-curva),
    border-color var(--jv-dur-entrada) var(--jv-curva),
    box-shadow var(--jv-dur-entrada) var(--jv-curva);
}
.inicio-tratado-portada img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 480 / 580;
  border-radius: calc(var(--jv-radius-s) - 1px);
  object-fit: cover;
}
.inicio-tratado:hover .inicio-tratado-portada,
.inicio-tratado:focus-visible .inicio-tratado-portada {
  border-color: var(--jv-gold-bright);
  box-shadow:
    0 16px 22px -12px rgb(var(--jv-rgb-negro) / 0.9),
    0 0 0 1px rgb(var(--jv-rgb-oro) / 0.35);
  transform: translateY(-4px);
}
.inicio-tratado:active .inicio-tratado-portada {
  transform: translateY(-1px);
}
.inicio-tratado:focus-visible {
  outline: 2px solid var(--jv-gold-bright);
  outline-offset: 4px;
}
.separador-ornamental {
  display: flex;
  justify-content: center;
  margin: clamp(1rem, 2.6vw, 1.8rem) auto;
  padding-inline: 1rem;
  pointer-events: none;
}
.separador-ornamental img {
  display: block;
  width: min(256px, 76%);
  height: auto;
  opacity: 0.86;
}

.inicio-honores {
  display: block;
  margin-top: clamp(1rem, 2.4vw, 1.8rem);
}
.inicio-honores :deep(.vitrina) {
  width: 100%;
  max-width: none;
  margin: 0 0 clamp(1.25rem, 2.5vw, 2rem);
}
@media (min-width: 900px) {
  .inicio-honores :deep(.vitrina-medallas) {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
.inicio-honores-pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.75rem 1rem;
}
.inicio-honores-contador {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-mono);
  font-size: clamp(0.92rem, 1.2vw, 1.05rem);
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.4;
  text-shadow: 0 1px 2px rgb(var(--jv-rgb-negro) / 0.35);
}
.inicio-honores-accion {
  margin-top: 0;
}

.vista-configuracion {
  position: relative;
  isolation: isolate;
  padding-block: clamp(1rem, 2.4vw, 2rem) clamp(2rem, 4vw, 3rem);
  min-width: 0;
  color: var(--jv-text);
}
.vista-configuracion .contenedor {
  display: grid;
  gap: clamp(0.75rem, 1.5vw, 1rem);
}
.vista-configuracion-escena {
  background: var(--jv-escena-honores) center top / cover no-repeat;
}
.vista-configuracion *,
.vista-configuracion *::before,
.vista-configuracion *::after {
  min-width: 0;
}

.vista-juego {
  --mesa-padding: 8px;
  position: relative;
  isolation: isolate;
  padding-block: 0.15rem 0;
}
.vista-juego .contenedor {
  width: min(100% - 2rem, 1360px);
}
.arena {
  position: relative;
}
.arena-cabecera {
  position: relative;
  isolation: isolate;
  display: grid;
  justify-items: center;
  gap: 0;
  margin-bottom: 0.35rem;
  padding: 0.12rem 1rem 0.08rem;
  text-align: center;
}
.arena-cabecera::before {
  content: "";
  position: absolute;
  inset: -0.4rem 5% -0.3rem;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(
    ellipse at 50% 50%,
    rgb(var(--jv-rgb-verde-pino) / 0.74) 0%,
    rgb(var(--jv-rgb-verde-pino) / 0.46) 48%,
    transparent 82%
  );
}
.arena-capitulo {
  margin: 0;
  color: var(--jv-oro-claro);
  font-size: 0.68rem;
  line-height: 1.25;
  letter-spacing: 0.22em;
  text-shadow: 0 1px 6px rgb(var(--jv-rgb-negro) / 0.72);
}
.arena-titulo-fila {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(0.65rem, 2vw, 1.4rem);
  width: 100%;
}
.arena-ornamento {
  display: block;
  flex: 0 1 clamp(54px, 11vw, 150px);
  min-width: 0;
  height: auto;
  opacity: 0.88;
  filter: drop-shadow(0 1px 4px rgb(var(--jv-rgb-negro) / 0.55));
}
.arena-ornamento-der {
  transform: scaleX(-1);
}
.arena-titulo-fila h1 {
  flex: 0 1 auto;
  margin: 0;
  padding-inline: 0.15rem;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-marfil-claro);
  font-family: var(--jv-font-display);
  font-size: clamp(1.35rem, 1.1rem + 1vw, 1.7rem);
  line-height: 1.5;
  letter-spacing: 0.02em;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 3px 10px rgb(var(--jv-rgb-negro) / 0.55));
}
.arena-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.1rem 0;
  margin: 0.22rem 0 0;
  color: var(--jv-texto-calido);
  font-family: var(--jv-font-mono);
  font-size: clamp(0.68rem, 0.64rem + 0.16vw, 0.76rem);
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.4;
  text-shadow: 0 1px 5px rgb(var(--jv-rgb-negro) / 0.78);
}
.arena-dato {
  display: inline-flex;
  align-items: center;
}
.arena-dato + .arena-dato::before {
  content: "·";
  margin-inline: 0.55rem;
  color: var(--jv-oro-claro);
}
.arena-disposicion {
  display: grid;
  grid-template-columns: minmax(210px, 257px) minmax(0, 708px) minmax(210px, 257px);
  justify-content: center;
  align-items: stretch;
  gap: clamp(0.75rem, 1.4vw, 1.15rem);
}
.arena-columna {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
  align-content: start;
}
.acciones-panel {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  gap: 0.42rem;
  min-width: 0;
  padding: 0.62rem 0.7rem 0.7rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 58%, var(--jv-marfil-borde));
  border-radius: var(--jv-radius-l);
  background:
    linear-gradient(180deg, rgb(var(--jv-rgb-verde-oscuro) / 0.05), rgb(var(--jv-rgb-verde-sombra) / 0.34)),
    var(--jv-textura-panel-jade) center / 150px auto repeat;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 36%, transparent),
    inset 0 0 0 4px color-mix(in srgb, var(--jv-jade-panel-3) 55%, transparent),
    inset 0 0 0 5px color-mix(in srgb, var(--jv-gold) 26%, transparent),
    inset 0 0 22px rgb(var(--jv-rgb-negro) / 0.3),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
}
.acciones-panel::before,
.acciones-panel::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 26px;
  height: 26px;
  background: url("/art/jade-vi/duelo/esquina-imperial.svg") center / contain no-repeat;
  opacity: 0.86;
  pointer-events: none;
}
.acciones-panel::before {
  top: 5px;
  left: 5px;
}
.acciones-panel::after {
  right: 5px;
  bottom: 5px;
  transform: rotate(180deg);
}
.acciones-panel > * {
  position: relative;
  z-index: 1;
}
.acciones-panel .acciones-titulo {
  position: relative;
  z-index: 1;
  margin: 0;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-align: center;
  text-shadow: 0 1px 3px rgb(var(--jv-rgb-negro) / 0.5);
}
.juego-acciones {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.5rem;
  width: 100%;
}
.acciones-grupo {
  display: grid;
  gap: 0.34rem;
}
.acciones-grupo + .acciones-grupo {
  padding-top: 0.44rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 36%, transparent);
}
.acciones-grupo .acciones-grupo-titulo {
  margin: 0 0 0.04rem;
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.dialogo .boton {
  /* Niramit apoya los glifos bajos en la caja de línea: el relleno inferior extra los sube al centro visible. */
  padding: 0.5rem 1.4rem 0.7rem;
}
.juego-acciones .boton {
  --boton-textura: var(--jv-boton-jade);
  --boton-color: var(--jv-oro-claro);
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 44px;
  margin: 0;
  /* El arte deja ~3 px de sombra bajo el filete inferior; se compensa para centrar el texto en el marco visible. */
  padding: 0.08rem 0.35rem 0.3rem;
  border: 12px solid transparent;
  border-image-source: var(--boton-textura);
  border-image-slice: 20 fill;
  border-image-width: 12px;
  border-image-repeat: stretch;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: var(--boton-color);
  font-family: var(--jv-font);
  font-size: 0.85rem;
  font-weight: 700;
  line-height: 1;
  text-align: center;
  text-shadow: 0 1px 2px rgb(var(--jv-rgb-negro) / 0.55);
  transition:
    filter var(--jv-dur-micro) var(--jv-curva),
    transform var(--jv-dur-micro) var(--jv-curva);
}
.juego-acciones .boton > span {
  position: relative;
  z-index: 1;
  display: block;
}
.juego-acciones .boton.accion-jade {
  --boton-textura: var(--jv-boton-jade);
  --boton-color: var(--jv-oro-claro);
}
.juego-acciones .boton.accion-marfil {
  --boton-textura: var(--jv-boton-marfil);
  --boton-color: var(--jv-marfil-texto);
  text-shadow: 0 1px 0 rgb(var(--jv-rgb-oro-crema) / 0.45);
}
.juego-acciones .boton.accion-oscura {
  --boton-textura: var(--jv-boton-oscuro);
  --boton-color: var(--jv-boton-oscuro-texto);
}
.juego-acciones .boton.accion-cinabrio,
.juego-acciones .boton.accion-abandonar {
  --boton-textura: var(--jv-boton-cinabrio);
  --boton-color: var(--jv-boton-cinabrio-texto);
}
.juego-acciones .boton:disabled,
.juego-acciones .boton[aria-disabled="true"] {
  cursor: not-allowed;
  background: none;
  border-color: transparent;
  box-shadow: none;
  filter: grayscale(0.72) brightness(0.8);
  opacity: 0.56;
  transform: none;
}
.juego-acciones .boton:focus-visible {
  outline: 3px solid var(--jv-oro-brillo);
  outline-offset: 3px;
  filter: brightness(1.08);
}
.juego-acciones .boton:hover:not(:disabled) {
  background: none;
  border-color: transparent;
  box-shadow: none;
  filter: brightness(1.13) saturate(1.04);
  transform: translateY(-1px);
}
.juego-acciones .boton:active:not(:disabled) {
  background: none;
  border-color: transparent;
  box-shadow: none;
  filter: brightness(0.95);
  transform: translateY(1px);
}

.mesa-juego {
  display: grid;
  gap: 0.5rem;
  min-width: 0;
  justify-items: stretch;
  width: 100%;
  max-width: 708px;
  margin-inline: auto;
}
.mesa-tablero {
  width: min(100%, 708px);
  margin-inline: auto;
  padding: var(--mesa-padding);
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 56%, var(--jv-marfil-borde));
  border-radius: var(--jv-radius-xl);
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 16%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--jv-lacquer) 90%, transparent);
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 26%, transparent),
    var(--jv-shadow);
}
.mesa-tablero :deep(.tablero.tablero) {
  width: 100%;
  max-width: 690px;
  margin-inline: auto;
}
.estado-turno {
  --cartela-texto: var(--jv-jade-panel-text);
  --cartela-oro: var(--jv-jade-panel-gold);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  width: min(calc(100% - 2 * var(--mesa-padding) - 2px), 690px);
  min-height: 58px;
  margin-inline: auto;
  padding: 0;
  border: 9px solid transparent;
  border-image-source: var(--jv-barra-turno-jade);
  border-image-slice: 14 fill;
  border-image-width: 9px;
  border-image-repeat: stretch;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: var(--cartela-texto);
  font-family: var(--jv-font-title);
  font-weight: 700;
  filter: drop-shadow(0 6px 14px rgb(var(--jv-rgb-negro) / 0.3));
  transition: filter var(--jv-dur-micro) var(--jv-curva);
}
.estado-turno.turno-adversario {
  --cartela-texto: var(--jv-cinnabar-panel-text);
  --cartela-oro: var(--jv-oro-panel);
  border-image-source: var(--jv-barra-turno-cinabrio);
}
.estado-turno.turno-jaque {
  filter: drop-shadow(0 6px 14px rgb(var(--jv-rgb-negro) / 0.3))
    drop-shadow(0 0 6px rgb(var(--jv-rgb-cinabrio) / 0.55));
}
.estado-turno.resultado-victoria {
  --cartela-texto: var(--jv-marfil-claro);
  --cartela-oro: var(--jv-oro-panel);
  border-image-source: var(--jv-barra-turno-jade);
}
.estado-turno.resultado-derrota {
  --cartela-texto: var(--jv-cinnabar-panel-text);
  --cartela-oro: var(--jv-cartela-derrota-oro);
  border-image-source: var(--jv-barra-turno-cinabrio);
}
.estado-turno.resultado-tablas {
  --cartela-texto: var(--jv-cartela-tablas-texto);
  --cartela-oro: var(--jv-titulo-oro-3);
  border-image-source: var(--jv-barra-turno-jade);
}
.estado-turno-zona {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.05rem;
  min-width: 0;
  padding: 0.16rem 0.62rem 0.18rem;
  border: 1px solid color-mix(in srgb, var(--cartela-oro) 30%, transparent);
  border-radius: calc(var(--jv-radius-m) - 1px);
  background: linear-gradient(180deg, rgb(var(--jv-rgb-negro) / 0.14), rgb(var(--jv-rgb-negro) / 0.26));
  box-shadow: inset 0 0 0 1px rgb(var(--jv-rgb-blanco) / 0.04);
  line-height: 1.1;
}
.estado-turno-tiempo {
  align-items: flex-start;
  justify-self: start;
  margin-left: 0.7rem;
}
.estado-turno-movimientos {
  align-items: flex-end;
  justify-self: end;
  margin-right: 0.7rem;
}
.estado-turno-etiqueta {
  color: var(--cartela-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.15;
  text-transform: uppercase;
  opacity: 0.82;
}
.estado-turno-valor {
  color: var(--cartela-texto);
  font-family: var(--jv-font-mono);
  font-size: 0.86rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.estado-turno-centro {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 0.5rem;
  min-width: 0;
  padding: 0.08rem clamp(0.8rem, 1.8vw, 1.35rem) 0.08rem;
  border-inline: 1px solid color-mix(in srgb, var(--cartela-oro) 32%, transparent);
  background: radial-gradient(
    ellipse at 50% 50%,
    color-mix(in srgb, var(--cartela-oro) 10%, transparent),
    transparent 72%
  );
}
.estado-turno-estado {
  display: grid;
  justify-items: center;
  gap: 0.02rem;
  min-width: 0;
  text-align: center;
}
.estado-punto {
  flex: none;
  width: 9px;
  height: 9px;
  border: 1px solid var(--cartela-oro);
  border-radius: 2px;
  background: var(--cartela-oro);
  box-shadow: 0 0 6px color-mix(in srgb, var(--cartela-oro) 55%, transparent);
  transform: rotate(45deg);
}
.turno-adversario .estado-punto {
  background: var(--jv-turno-adversario-acento);
}
.estado-turno-rol {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.42rem;
  border: 1px solid color-mix(in srgb, var(--cartela-oro) 44%, transparent);
  border-radius: 999px;
  background: rgb(var(--jv-rgb-negro) / 0.24);
  color: var(--cartela-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  line-height: 1.4;
  text-transform: uppercase;
  white-space: nowrap;
}
.estado-turno-texto {
  color: var(--cartela-texto);
  font-family: var(--jv-font-title);
  font-size: clamp(1.02rem, 0.94rem + 0.32vw, 1.24rem);
  font-weight: 700;
  line-height: 1.2;
  text-shadow:
    0 1px 4px rgb(var(--jv-rgb-negro) / 0.55),
    0 0 12px color-mix(in srgb, var(--cartela-oro) 26%, transparent);
}
.estado-turno .chip {
  padding: 0.08rem 0.4rem;
  border-color: color-mix(in srgb, var(--cartela-oro) 60%, transparent);
  background: rgb(var(--jv-rgb-negro) / 0.28);
  box-shadow: none;
  color: var(--cartela-oro);
  font-size: 0.64rem;
  font-weight: 700;
}
.estado-turno .aviso-jaque {
  border-color: var(--jv-aviso-jaque-borde);
  color: var(--jv-aviso-jaque-texto);
}
.estado-turno .calculando {
  border-color: var(--cartela-oro);
  color: var(--cartela-oro);
}
.error-ia {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: min(calc(100% - 2 * var(--mesa-padding) - 2px), 690px);
  margin: 0 auto;
  padding: 0.6rem 0.8rem;
  border-color: color-mix(in srgb, var(--jv-accent-cinnabar) 60%, var(--jv-border));
  color: var(--jv-text);
  font-size: 0.9rem;
}
.mensaje-ayuda {
  width: min(calc(100% - 2 * var(--mesa-padding) - 2px), 690px);
  margin: 0 auto;
  padding: 0.5rem 0.8rem;
  border-color: color-mix(in srgb, var(--jv-accent-jade) 55%, var(--jv-border));
  border-left: 3px solid var(--jv-accent-jade);
  color: var(--jv-text);
  font-size: 0.88rem;
  text-align: center;
}
.serie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.35rem 0.9rem;
  width: min(calc(100% - 2 * var(--mesa-padding) - 2px), 690px);
  margin: 0 auto;
  padding: 0.5rem 0.75rem;
  font-size: 0.82rem;
}
.separador-duelo {
  margin: clamp(36px, 3.6vw, 52px) auto 0;
}
.separador-duelo img {
  width: min(220px, 62%);
  opacity: 0.9;
  filter: drop-shadow(0 1px 3px rgb(var(--jv-rgb-negro) / 0.45));
}
.vitrina.vitrina-arena {
  position: relative;
  width: min(74%, 930px);
  max-width: 930px;
  margin: 24px auto clamp(44px, 4vw, 58px);
}
.juego-historial {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 0.68rem 0.74rem 0.66rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 58%, var(--jv-marfil-borde));
  border-radius: var(--jv-radius-l);
  background:
    linear-gradient(180deg, rgb(var(--jv-rgb-verde-oscuro) / 0.05), rgb(var(--jv-rgb-verde-sombra) / 0.36)),
    var(--jv-textura-panel-jade) center / 150px auto repeat;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 36%, transparent),
    inset 0 0 0 4px color-mix(in srgb, var(--jv-jade-panel-3) 55%, transparent),
    inset 0 0 0 5px color-mix(in srgb, var(--jv-gold) 26%, transparent),
    inset 0 0 22px rgb(var(--jv-rgb-negro) / 0.3),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
}
.juego-historial::before,
.juego-historial::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 26px;
  height: 26px;
  background: url("/art/jade-vi/duelo/esquina-imperial.svg") center / contain no-repeat;
  opacity: 0.86;
  pointer-events: none;
}
.juego-historial::before {
  top: 5px;
  left: 5px;
}
.juego-historial::after {
  right: 5px;
  bottom: 5px;
  transform: rotate(180deg);
}
.juego-historial > * {
  position: relative;
  z-index: 1;
}
.cronica-cabecera {
  display: grid;
  justify-items: center;
  gap: 0.02rem;
  margin-bottom: 0.32rem;
  padding-top: 0.06rem;
  text-align: center;
}
.cronica-titulo {
  margin: 0;
  background-image: none;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-display);
  font-size: clamp(1.04rem, 1.12vw, 1.2rem);
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0.02em;
  text-shadow: 0 2px 6px rgb(var(--jv-rgb-negro) / 0.42);
  -webkit-text-fill-color: currentColor;
}
.cronica-ornamento {
  display: block;
  width: min(158px, 68%);
  height: auto;
  opacity: 0.86;
  filter: drop-shadow(0 1px 2px rgb(var(--jv-rgb-negro) / 0.5));
}
.cronica-vacia {
  display: grid;
  align-content: center;
  place-items: center;
  gap: 0.22rem;
  height: clamp(120px, 14vh, 156px);
  text-align: center;
}
.cronica-vacia-marca {
  color: var(--jv-jade-panel-gold);
  font-size: 0.62rem;
  line-height: 1;
}
.cronica-vacia p {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.84rem;
}
.historial-lista {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 0.12rem;
  height: clamp(120px, 14vh, 156px);
  margin: 0;
  padding: 0.05rem 0.24rem 0.05rem 0;
  overflow-y: auto;
  list-style: none;
  font-family: var(--jv-font-mono);
  font-size: 0.82rem;
  scrollbar-width: thin;
}
.historial-fila {
  display: grid;
  grid-template-columns: 2.1em 0.55em minmax(0, 1fr);
  align-items: center;
  gap: 0.45rem;
  padding: 0.18rem 0.4rem;
  border-left: 2px solid transparent;
  border-radius: 0 var(--jv-radius-s) var(--jv-radius-s) 0;
  color: var(--jv-jade-panel-text);
}
.historial-fila.historial-blancas {
  background: color-mix(in srgb, var(--jv-ivory) 10%, transparent);
}
.historial-fila.historial-negras {
  background: color-mix(in srgb, var(--jv-lacquer) 24%, transparent);
}
.historial-numero {
  color: var(--jv-jade-panel-text-soft);
  font-variant-numeric: tabular-nums;
  text-align: right;
  opacity: 0.85;
}
.historial-marca {
  display: block;
  width: 8px;
  height: 8px;
  justify-self: center;
}
.historial-marca-blancas {
  border: 1px solid var(--jv-jade-panel-gold);
  border-radius: 50%;
  background: var(--jv-ivory);
}
.historial-marca-negras {
  width: 7px;
  height: 7px;
  border: 1px solid var(--jv-jade-panel-gold);
  border-radius: 2px;
  background: var(--jv-lacquer);
  transform: rotate(45deg);
}
.historial-notacion {
  overflow-wrap: anywhere;
}
.historial-ultima {
  border-left-color: var(--jv-jade-panel-gold);
  background: color-mix(in srgb, var(--jv-jade-panel-gold) 16%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--jv-jade-panel-gold) 22%, transparent);
}
@media (min-width: 1121px) {
  .arena-columna-izq {
    grid-template-rows: auto auto minmax(0, 1fr);
  }
  .juego-historial {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }
  .cronica-vacia,
  .historial-lista {
    flex: 1 1 0;
    height: 0;
    min-height: 0;
  }
}

.celebracion-victoria {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  overflow: hidden;
}
.cartel-victoria {
  position: absolute;
  top: 38%;
  left: 50%;
  padding: 0.5rem 1.4rem;
  border: 1px solid var(--jv-gold);
  border-radius: 999px;
  background: color-mix(in srgb, var(--jv-lacquer) 82%, transparent);
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-title);
  font-size: clamp(1.2rem, 3vw, 1.8rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  transform: translate(-50%, -50%);
  animation: aparecer-cartel var(--jv-dur-celebracion) var(--jv-curva) both;
}
.particula {
  position: absolute;
  top: var(--p-y);
  left: var(--p-x);
  width: var(--p-tam);
  height: var(--p-tam);
  border-radius: 50%;
  background: var(--jv-gold);
  opacity: 0;
  animation: subir-particula var(--p-dur) var(--jv-curva) var(--p-retardo) 1;
}
@keyframes aparecer-cartel {
  0% {
    opacity: 0;
    transform: translate(-50%, -40%) scale(0.94);
  }
  20%,
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -55%) scale(1);
  }
}
@keyframes subir-particula {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.6);
  }
  25% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
    transform: translate(var(--p-dx), var(--p-dy)) scale(1.1);
  }
}

.velo {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: var(--jv-overlay);
}
.dialogo {
  position: fixed;
  top: 50%;
  left: 50%;
  z-index: 70;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: min(92vw, 460px);
  max-height: 90vh;
  overflow-y: auto;
  padding: 1.25rem;
  text-align: center;
  transform: translate(-50%, -50%);
}
.dialogo h2 {
  margin: 0;
  font-family: var(--jv-font-title);
}
.dialogo-marca {
  margin: 0;
}
.dialogo-acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.55rem;
  margin-top: 0.4rem;
}
.desbloqueo-medalla {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  object-fit: contain;
}
.serie-resultado {
  color: var(--jv-gold);
  font-family: var(--jv-font-title);
  font-weight: 700;
}
.velo-resultado {
  background: color-mix(in srgb, var(--jv-overlay) 58%, transparent);
}
.dialogo.resultado {
  width: min(92vw, 520px);
  max-height: min(72vh, 540px);
  gap: 0.45rem;
  padding: 1.1rem 1.35rem 1.2rem;
  border: 2px solid var(--jv-resultado-victoria-borde);
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgb(var(--jv-rgb-oro) / 0.16), transparent 60%),
    linear-gradient(
      165deg,
      var(--jv-resultado-victoria-1) 0%,
      var(--jv-resultado-victoria-2) 58%,
      var(--jv-resultado-victoria-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px rgb(var(--jv-rgb-oro) / 0.34),
    inset 0 0 0 4px rgb(var(--jv-rgb-laca-verde) / 0.6),
    inset 0 0 26px rgb(var(--jv-rgb-negro) / 0.38),
    0 24px 60px -28px rgb(var(--jv-rgb-negro) / 0.95);
  color: var(--jv-hero-texto);
  transition: border-color var(--jv-dur-micro) var(--jv-curva);
}
.dialogo.resultado.resultado-derrota {
  border-color: var(--jv-resultado-derrota-borde);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgb(var(--jv-rgb-cinabrio) / 0.2), transparent 60%),
    linear-gradient(
      165deg,
      var(--jv-resultado-derrota-1) 0%,
      var(--jv-resultado-derrota-2) 55%,
      var(--jv-resultado-derrota-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
}
.dialogo.resultado.resultado-tablas {
  border-color: var(--jv-resultado-tablas-borde);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgb(var(--jv-rgb-jade) / 0.14), transparent 60%),
    linear-gradient(
      165deg,
      var(--jv-resultado-tablas-1) 0%,
      var(--jv-resultado-tablas-2) 55%,
      var(--jv-resultado-tablas-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
}
.dialogo-ornamento {
  display: block;
  width: min(190px, 54%);
  height: auto;
  opacity: 0.88;
}
.dialogo.resultado .dialogo-marca {
  color: var(--jv-jade-panel-gold);
}
.dialogo.resultado h2 {
  margin: 0;
  background-image: linear-gradient(
    180deg,
    var(--jv-resultado-victoria-titulo-1) 0%,
    var(--jv-resultado-titulo-2) 52%,
    var(--jv-titulo-oro-3) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-marfil-claro);
  font-family: var(--jv-font-display);
  font-size: clamp(1.55rem, 3vw, 2rem);
  font-weight: 700;
  line-height: 1.55;
  letter-spacing: 0.02em;
  -webkit-text-fill-color: transparent;
}
.dialogo.resultado.resultado-derrota h2 {
  background-image: linear-gradient(
    180deg,
    var(--jv-resultado-derrota-titulo-1) 0%,
    var(--jv-resultado-derrota-titulo-2) 55%,
    var(--jv-resultado-derrota-titulo-3) 100%
  );
}
.dialogo.resultado.resultado-tablas h2 {
  background-image: linear-gradient(
    180deg,
    var(--jv-resultado-tablas-titulo-1) 0%,
    var(--jv-resultado-titulo-2) 52%,
    var(--jv-resultado-tablas-titulo-3) 100%
  );
}
.dialogo.resultado .resultado-texto {
  margin: 0;
  color: var(--jv-texto-calido);
  font-size: 0.95rem;
}
.dialogo.resultado .resultado-motivo {
  border-color: color-mix(in srgb, var(--jv-oro-claro) 54%, transparent);
  background: rgb(var(--jv-rgb-negro) / 0.24);
  box-shadow: none;
  color: var(--jv-oro-panel);
  font-family: var(--jv-font-mono);
}
.dialogo.resultado .serie-resultado {
  margin: 0;
  color: var(--jv-oro-claro);
}
.dialogo.resultado .dialogo-acciones {
  margin-top: 0.25rem;
}
.dialogo.resultado :focus-visible {
  outline-color: var(--jv-oro-brillo);
}

.pie {
  position: relative;
  margin-top: clamp(2rem, 4vw, 3rem);
  overflow: hidden;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(180deg, color-mix(in srgb, var(--jv-bg) 34%, transparent) 0%, transparent 24%),
    radial-gradient(ellipse 60% 90% at 50% 100%, rgb(var(--jv-rgb-oro) / 0.09), transparent 70%),
    linear-gradient(180deg, var(--jv-pie-fondo-1) 0%, var(--jv-pie-fondo-2) 50%, var(--jv-pie-fondo-3) 100%);
  background-blend-mode: soft-light, normal, normal, normal;
  box-shadow: inset 0 1px 0 rgb(var(--jv-rgb-brillo) / 0.08);
  color: var(--jv-hero-texto);
}
.pie-inicio {
  margin-top: clamp(1.25rem, 2.5vw, 2rem);
}
.pie-juego {
  margin-top: 1rem;
}
.pie::before {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: min(560px, 72%);
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--jv-gold-bright), transparent);
  transform: translateX(-50%);
  pointer-events: none;
}
.pie-composicion {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(280px, 1.35fr) minmax(0, 0.9fr);
  align-items: center;
  gap: clamp(0.75rem, 2vw, 1.5rem);
  width: 100%;
  max-width: none;
  margin-inline: 0;
}
.pie-lado {
  display: flex;
  align-items: flex-end;
  min-width: 0;
  margin: 0;
}
.pie-lado img {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: clamp(200px, 19vw, 290px);
  height: auto;
  pointer-events: none;
  user-select: none;
}
.pie-izquierda {
  justify-content: flex-start;
}
.pie-derecha {
  justify-content: flex-end;
}
.pie-izquierda img {
  -webkit-mask-image:
    linear-gradient(90deg, var(--jv-mascara) 0%, var(--jv-mascara) 70%, transparent 100%),
    linear-gradient(180deg, transparent 0%, var(--jv-mascara) 16%, var(--jv-mascara) 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(90deg, var(--jv-mascara) 0%, var(--jv-mascara) 70%, transparent 100%),
    linear-gradient(180deg, transparent 0%, var(--jv-mascara) 16%, var(--jv-mascara) 100%);
  mask-composite: intersect;
}
.pie-derecha img {
  -webkit-mask-image:
    linear-gradient(270deg, var(--jv-mascara) 0%, var(--jv-mascara) 70%, transparent 100%),
    linear-gradient(180deg, transparent 0%, var(--jv-mascara) 16%, var(--jv-mascara) 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(270deg, var(--jv-mascara) 0%, var(--jv-mascara) 70%, transparent 100%),
    linear-gradient(180deg, transparent 0%, var(--jv-mascara) 16%, var(--jv-mascara) 100%);
  mask-composite: intersect;
}
.camino-tarjeta:hover .camino-ilustracion img {
  filter: brightness(1.06);
  transform: scale(1.035);
}
.pie-centro {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 0.22rem;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  margin-inline: auto;
  padding-inline: 1rem;
  padding: clamp(0.85rem, 1.7vw, 1.35rem) 0 clamp(0.75rem, 1.4vw, 1.1rem);
  background: radial-gradient(ellipse at 50% 42%, rgb(var(--jv-rgb-oro) / 0.08), transparent 68%);
  text-align: center;
}
.pie-ornamento {
  display: block;
  width: min(200px, 64%);
  height: auto;
  opacity: 0.86;
}
.pie-ornamento-inferior {
  margin-top: 0.15rem;
  opacity: 0.72;
}
.pie-marca {
  margin: 0;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-oro-claro);
  font-family: var(--jv-font-display);
  font-size: clamp(1.22rem, 1.75vw, 1.58rem);
  font-weight: 700;
  letter-spacing: 0.13em;
  line-height: 1.95;
  -webkit-text-fill-color: transparent;
}
.pie-lema {
  margin: 0;
  color: var(--jv-pie-lema);
  font-family: var(--jv-font-title);
  font-size: clamp(0.7rem, 1vw, 0.86rem);
  letter-spacing: 0.18em;
  line-height: 1.35;
  text-transform: uppercase;
}
.pie-info {
  margin: 0.2rem 0 0;
  max-width: 46ch;
  color: var(--jv-pie-descripcion);
  font-size: 0.84rem;
  line-height: 1.5;
}

@media (max-width: 1120px) {
  .vista-juego .contenedor {
    width: min(100% - 2rem, 1020px);
  }
  .arena-disposicion {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-width: 980px;
    margin-inline: auto;
  }
  .arena-columna,
  .mesa-juego {
    display: contents;
  }
  .estado-turno {
    order: 1;
  }
  .mesa-tablero {
    order: 2;
  }
  .error-ia,
  .mensaje-ayuda,
  .serie {
    order: 3;
  }
  .panel-jugador.humano,
  .panel-jugador.rival {
    order: 4;
  }
  .bandeja-desafiante,
  .bandeja-adversario {
    order: 5;
  }
  .acciones-panel {
    order: 6;
  }
  .juego-historial {
    order: 7;
  }
  .vitrina-arena {
    order: 8;
    grid-column: 1 / -1;
  }
  .separador-duelo {
    margin-top: 32px;
  }
  .vitrina.vitrina-arena {
    width: min(calc(100% - 2 * var(--mesa-padding) - 2px), 690px);
    max-width: 690px;
    margin: 20px auto 44px;
  }
  .estado-turno,
  .mesa-tablero,
  .error-ia,
  .mensaje-ayuda,
  .serie {
    grid-column: 1 / -1;
  }
  .acciones-panel {
    align-self: start;
  }
}

@media (max-width: 760px) {
  .cabecera-barra-interior {
    flex-direction: column;
    gap: 6px;
    padding-block: 6px;
  }
  .cabecera-acciones {
    position: static;
    order: -1;
    justify-content: center;
  }
  .navegacion {
    width: 100%;
    justify-content: center;
  }
  .navegacion-interior {
    width: 100%;
    flex-wrap: nowrap;
    justify-content: space-between;
    gap: 2px;
  }
  .nav-boton {
    flex: 1 1 auto;
    flex-direction: column;
    gap: 2px;
    min-height: 0;
    padding: 0.3rem 0.2rem;
    font-size: 0.68rem;
  }
}

@media (min-width: 761px) and (max-width: 960px) {
  .cabecera-barra-interior {
    justify-content: space-between;
  }
  .cabecera-acciones {
    position: static;
  }
}

@media (max-width: 860px) {
  .hero-portada {
    display: block;
    min-height: 0;
    background: linear-gradient(
      180deg,
      var(--jv-hero-fondo) 0%,
      var(--jv-hero-fondo-2) 68%,
      var(--jv-bg) 100%
    );
  }
  .hero-escena {
    position: relative;
    inset: auto;
    width: 100%;
    height: clamp(200px, 56vw, 340px);
    background-position: 78% center;
  }
  .hero-escena::after {
    background: linear-gradient(
      180deg,
      rgb(var(--jv-rgb-verde-bosque) / 0.04) 0%,
      transparent 36%,
      var(--jv-hero-fondo-2) 96%,
      var(--jv-hero-fondo-2) 100%
    );
  }
  .hero-contenido {
    align-items: flex-start;
    padding-block: 0 2.6rem;
  }
  .hero-texto {
    max-width: 100%;
  }
  .hero-texto h1 {
    margin-top: 0.85rem;
    font-size: clamp(1.5rem, 5.4vw, 2.1rem);
    line-height: var(--jv-leading-display);
  }
  .identidad-indicadores {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pie-composicion {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas:
      "centro centro"
      "izquierda derecha";
    gap: 0 0.5rem;
  }
  .pie-centro {
    grid-area: centro;
    padding-bottom: 0.65rem;
  }
  .pie-izquierda {
    grid-area: izquierda;
    justify-content: flex-start;
  }
  .pie-derecha {
    grid-area: derecha;
    justify-content: flex-end;
  }
  .pie-lado img {
    width: auto;
    max-width: 100%;
    max-height: 150px;
    object-fit: contain;
    object-position: bottom;
  }
}

@media (max-width: 900px) {
  .protagonistas-rejilla,
  .inicio-biblioteca-contenido {
    grid-template-columns: minmax(0, 1fr);
  }
  .inicio-biblioteca-texto {
    max-width: none;
  }
}

@media (max-width: 600px) {
  .protagonistas-lista {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .protagonista,
  .protagonista:nth-child(4),
  .protagonista:nth-child(5) {
    grid-column: auto;
  }
  .protagonista:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    width: calc(50% - 0.3rem);
    justify-self: center;
  }
  .inicio-tratados {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .caminos-rejilla,
  .variantes-portada {
    grid-template-columns: minmax(0, 1fr);
    width: 100%;
    max-width: 420px;
    margin-inline: auto;
  }
  .variantes-portada {
    max-width: 360px;
  }
}

@media (max-width: 640px) {
  .marca-cartela {
    width: min(310px, 78vw);
  }
  .navegacion-interior {
    flex-wrap: wrap;
    justify-content: center;
  }
  .nav-boton {
    flex: 1 1 30%;
    padding: 0.35rem 0.4rem;
    font-size: 0.84rem;
  }
  .arena-cabecera {
    padding-inline: 0.25rem;
  }
  .arena-ornamento {
    flex-basis: clamp(38px, 14vw, 84px);
  }
  .identidad-indicadores {
    grid-template-columns: minmax(0, 1fr);
  }
  .identidad-panel {
    padding: 0.65rem 0.7rem 0.6rem;
    gap: 0.5rem;
  }
  .hero-acciones {
    grid-template-columns: minmax(0, 1fr);
  }
  .vista-juego {
    --mesa-padding: 6px;
  }
  .estado-turno {
    grid-template-columns: auto minmax(0, 1fr) auto;
    min-height: 54px;
    border-width: 8px;
    border-image-width: 8px;
  }
  .estado-turno-zona {
    margin: 0;
    padding: 0.02rem 0.1rem;
    border: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
  }
  .estado-turno-tiempo {
    padding-left: 0.25rem;
  }
  .estado-turno-movimientos {
    padding-right: 0.25rem;
  }
  .estado-turno-etiqueta {
    font-size: 0.54rem;
    letter-spacing: 0.04em;
  }
  .estado-turno-valor {
    font-size: 0.74rem;
  }
  .estado-turno-centro {
    gap: 0.15rem 0.25rem;
    padding: 0.02rem 0.25rem;
  }
  .estado-turno-rol {
    padding: 0 0.24rem;
    font-size: 0.54rem;
    letter-spacing: 0.04em;
  }
  .estado-turno-texto {
    font-size: 0.9rem;
  }
  .estado-turno .chip {
    padding: 0.06rem 0.3rem;
    font-size: 0.58rem;
  }
  .estado-punto {
    width: 7px;
    height: 7px;
  }
  .acciones-panel,
  .juego-historial {
    grid-column: 1 / -1;
  }
  .acciones-panel {
    padding: 0.55rem 0.6rem 0.6rem;
  }
  .juego-acciones .boton {
    min-height: 44px;
  }
}

@media (max-width: 380px) {
  .arena-disposicion {
    grid-template-columns: minmax(0, 1fr);
  }
  .acciones-panel,
  .juego-historial,
  .vitrina-arena {
    grid-column: auto;
  }
}

@media (max-width: 420px) {
  .identidad-etiqueta {
    font-size: 0.72rem;
  }
  .identidad-cifra {
    font-size: 1.25rem;
  }
  .protagonistas-panel {
    padding-inline: 0.7rem;
  }
  .protagonistas-lista {
    gap: 0.55rem 0.45rem;
  }
  .protagonista {
    padding: 0.45rem 0.35rem 0.55rem;
  }
  .inicio-biblioteca-contenido {
    padding: 0.85rem;
  }
  .inicio-tratados {
    gap: 0.45rem;
    padding: 0.55rem 0.45rem 0.65rem;
  }
  .pie-info {
    font-size: 0.78rem;
  }
  .pie-lado img {
    max-height: 118px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cartel-victoria,
  .particula {
    animation: none;
  }
  .particula {
    display: none;
  }
  .identidad-indicador,
  .variante-vista {
    transition: none;
  }
  .identidad-indicador:hover {
    transform: none;
  }
  .camino-tarjeta:hover,
  .camino-tarjeta:active,
  .protagonista:hover,
  .protagonista:active,
  .inicio-tratado:hover .inicio-tratado-portada,
  .inicio-tratado:active .inicio-tratado-portada {
    transform: none;
  }
}
</style>
