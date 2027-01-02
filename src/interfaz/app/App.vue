<script lang="ts">
/**
 * Jade VI — raíz de la interfaz. Orquesta vistas, partida, IA en segundo
 * plano, persistencia y progresión. Las reglas viven en el motor; el ciclo de
 * partida, en el dominio; aquí solo se conecta todo.
 */
import { defineComponent, markRaw } from "vue";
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
import type { NivelIa, ResultadoBusqueda } from "../../ia/index.ts";
import { estaEnJaque, type Movimiento, type VarianteId } from "../../motor/index.ts";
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
import { ICONOS_MENU, imagenCondecoracion, RETRATO_PERSONAJE, RETRATO_RIVAL, rutaPublica } from "../arte.ts";
import { cerrarPartidaEnAlmacen, idPartidaConRonda, type ResultadoCierre } from "../cierre.ts";
import { nombrePersonaje } from "../comun/etiquetas.ts";
import FichaPersonaje from "../comun/FichaPersonaje.vue";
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
import { fechaHoyIso, notacionMovimiento } from "../formato.ts";
import { crearGestorIa, type FuenteIa, type GestorIa } from "../ia-gestor.ts";
import VistaInicio from "../inicio/VistaInicio.vue";
import VistaJuego from "../juego/VistaJuego.vue";
import VistaProgreso from "../progreso/VistaProgreso.vue";
import type { LogroVitrina } from "../progreso/VitrinaLogros.vue";
import { duracionTransicionVista, prefiereMovimientoReducido } from "../revelar.ts";
import {
  almacenSoloLectura,
  mismasPreferencias,
  suscribirSincronizacionPestanas,
} from "../sincronizacion-pestanas.ts";
import { crearReproductorSonido, type EventoSonido, type ReproductorSonido } from "../sonido.ts";
import { type ClaveTexto, t } from "../textos.ts";
import PieJade from "./PieJade.vue";
import VistaConfiguracion from "./VistaConfiguracion.vue";

export { RETRATO_PERSONAJE, RETRATO_RIVAL };

type Vista = "inicio" | "configuracion" | "juego" | "progreso" | "academia";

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
    FichaPersonaje,
    PieJade,
    SeparadorOrnamental,
    VistaConfiguracion,
    VistaInicio,
    VistaJuego,
    VistaProgreso,
  },
  data() {
    return {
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
    resultadoTipo(): Resultado | null {
      const partida = this.partida;
      if (!partida || !partidaTerminada(partida)) return null;
      return resultadoPartida(partida);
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
    nombrePersonaje,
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
        <VistaInicio
          v-if="vista === 'inicio'"
          :personaje="personaje"
          :nivel="nivel"
          :logros="logrosVista"
          :desbloqueados="logrosDesbloqueados"
          :resaltados="logrosResaltados"
          :reanudable="partidaReanudable !== null"
          @navegar="cambiarVista"
          @abrir-variante="abrirVariante"
          @abrir-leccion="abrirLeccionAcademia"
          @abrir-ficha-personaje="abrirFichaPersonaje"
          @abrir-ficha-rival="abrirFichaRival"
          @empezar="empezarPartida"
          @continuar="reanudarPartida"
        />

      <!-- Vista Configuración / preparación -->
      <VistaConfiguracion
        v-else-if="vista === 'configuracion'"
        key="configuracion"
        :preferencias="preferencias"
        @cambiar="cambiarPreferencias"
        @empezar="empezarPartida"
        @abrir-ficha="abrirFicha"
      />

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
      <VistaJuego
        v-else
        key="juego"
        :partida="partida"
        :duracion-ms="duracionTranscurrida()"
        :bloqueado-tablero="bloqueadoTablero"
        :pensando="pensando"
        :pensando-sugerencia="pensandoSugerencia"
        :error-maquina="errorMaquina"
        :mensaje-ayuda="mensajeAyuda"
        :sugerir-disponible="sugerirDisponible"
        :aviso-disponible="avisoDisponible"
        :deshacer-disponible="deshacerDisponible"
        :serie="serie"
        :resultado-abierto="resultadoAbierto"
        :celebracion-victoria="celebracionVictoria"
        :logros="logrosVista"
        :desbloqueados="logrosDesbloqueados"
        :resaltados="logrosResaltados"
        :inert="modal !== null || fichaModalAbierta ? 'true' : undefined"
        @mover="moverHumano"
        @abrir-ficha-personaje="abrirFichaPersonaje"
        @abrir-ficha-rival="abrirFichaRival"
        @reintentar-maquina="reintentarMaquina"
        @sugerir="pedirSugerencia"
        @aviso="pedirAviso"
        @deshacer="deshacer"
        @siguiente-ronda="siguienteRonda"
        @nueva-partida="solicitarNuevaPartida"
        @abandonar="solicitarAbandono"
      />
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

    <PieJade :vista="vista" :inert="modal !== null || fichaModalAbierta" />

    <p class="sr-only" aria-live="polite">{{ anuncio }}</p>
  </div>
</template>

<style scoped src="../estilos/app-base.css"></style>

<style scoped src="../estilos/app-game.css"></style>

<style scoped src="../estilos/app-dialogs-responsive.css"></style>
