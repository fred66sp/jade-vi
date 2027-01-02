<script lang="ts">
/**
 * Jade VI — raíz de la interfaz. Orquesta vistas, partida, IA en segundo
 * plano, persistencia y progresión. Las reglas viven en el motor; el ciclo de
 * partida, en el dominio; aquí solo se conecta todo.
 */
import { defineComponent, markRaw } from "vue";
import { LECCIONES } from "../../academia/index.ts";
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
} from "../../dominio/index.ts";
import { NIVELES_IA, type NivelIa, type ResultadoBusqueda } from "../../ia/index.ts";
import {
  aplicarMovimiento,
  type Bando,
  crearEstadoInicial,
  estaEnJaque,
  type Movimiento,
  type Pieza,
  VARIANTES,
  type VarianteId,
} from "../../motor/index.ts";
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
} from "../../persistencia/index.ts";
import {
  cargarHistorial,
  cargarLogros,
  estadoLogros,
  historialDePersonaje,
  LOGROS_POR_PERSONAJE_VACIO,
  type Logro,
  type LogrosPorPersonaje,
  type RegistroPartida,
} from "../../progresion/index.ts";
import Academia from "../academia/Academia.vue";
import { crearAlmacenLocal } from "../almacen-local.ts";
import {
  anuncioAviso,
  anuncioErrorIa,
  anuncioJugadaHumana,
  anuncioJugadaMaquina,
  anuncioResultado,
  anuncioSugerencia,
  anuncioTurno,
} from "../anuncios.ts";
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
} from "../arte.ts";
import { cerrarPartidaEnAlmacen, idPartidaConRonda, type ResultadoCierre } from "../cierre.ts";
import CabeceraSeccion from "../comun/CabeceraSeccion.vue";
import FichaPersonaje from "../comun/FichaPersonaje.vue";
import Icono from "../comun/Icono.vue";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import { atraparFocoEnEvento, ControlFoco, enfocarDialogo } from "../control-foco.ts";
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
} from "../dialogos.ts";
import {
  crearGestorEscenas,
  type GestorEscenas,
  observarTemaSistema,
  prefiereTemaClaro,
  temaEfectivo,
} from "../escena-tema.ts";
import type { FichaReferencia } from "../fichas.ts";
import { fechaHoyIso, formatearDuracion, nombrePieza, notacionMovimiento } from "../formato.ts";
import { crearGestorIa, type FuenteIa, type GestorIa } from "../ia-gestor.ts";
import BandejaCapturas from "../juego/BandejaCapturas.vue";
import PanelJugador from "../juego/PanelJugador.vue";
import TableroAjedrez from "../juego/TableroAjedrez.vue";
import TableroDemo from "../juego/TableroDemo.vue";
import PreparacionPartida from "../preparacion/PreparacionPartida.vue";
import VistaProgreso from "../progreso/VistaProgreso.vue";
import VitrinaLogros, { type LogroVitrina } from "../progreso/VitrinaLogros.vue";
import { duracionTransicionVista, prefiereMovimientoReducido, vRevelar } from "../revelar.ts";
import {
  almacenSoloLectura,
  mismasPreferencias,
  suscribirSincronizacionPestanas,
} from "../sincronizacion-pestanas.ts";
import { crearReproductorSonido, type EventoSonido, type ReproductorSonido } from "../sonido.ts";
import { type ClaveTexto, t } from "../textos.ts";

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
      return new Worker(new URL("../ia.worker.ts", import.meta.url), {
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
          const { ejecutarBusquedaIa, leerPeticionIa } = await import("../ia-ejecucion.ts");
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

<style scoped src="../estilos/app-base.css"></style>

<style scoped>
.variante-previa :deep(.tablero) {
  width: 100%;
  max-width: 250px;
  margin-inline: auto;
}
</style>

<style scoped src="../estilos/app-home.css"></style>

<style scoped>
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
</style>

<style scoped src="../estilos/app-game.css"></style>

<style scoped>
.mesa-tablero :deep(.tablero.tablero) {
  width: 100%;
  max-width: 690px;
  margin-inline: auto;
}
</style>

<style scoped src="../estilos/app-dialogs-responsive.css"></style>
