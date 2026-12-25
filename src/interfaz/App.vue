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
  COLORES,
  type ColorElegido,
  crearPartida,
  crearSerie,
  deshacerPermitido,
  deshacerRonda,
  esTurnoHumano,
  esTurnoMaquina,
  MODOS_JUEGO,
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
  type EstadoPartida,
  estaEnJaque,
  type Movimiento,
  type Pieza,
  VARIANTES,
  type VarianteId,
  varianteDe,
} from "../motor/index.ts";
import {
  type Almacen,
  type Apariencia,
  borrarInstantanea,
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
  type Logro,
  type RegistroPartida,
} from "../progresion/index.ts";
import Academia from "./Academia.vue";
import { crearAlmacenLocal } from "./almacen-local.ts";
import { imagenCondecoracion, RETRATO_PERSONAJE, RETRATO_RIVAL } from "./arte.ts";
import { cerrarPartidaEnAlmacen, idPartidaConRonda, rondaDePartidaId } from "./cierre.ts";
import { formatearDuracion, nombreCasilla, nombrePieza, notacionMovimiento } from "./formato.ts";
import Icono, { type NombreIcono } from "./Icono.vue";
import { crearGestorIa, type FuenteIa, type GestorIa } from "./ia-gestor.ts";
import PreparacionPartida from "./PreparacionPartida.vue";
import { crearReproductorSonido, type EventoSonido, type ReproductorSonido } from "./sonido.ts";
import TableroAjedrez from "./TableroAjedrez.vue";
import { type ClaveTexto, t } from "./textos.ts";
import VistaProgreso from "./VistaProgreso.vue";
import VitrinaLogros, { type LogroVitrina } from "./VitrinaLogros.vue";

export { RETRATO_PERSONAJE, RETRATO_RIVAL };

type Vista = "inicio" | "configuracion" | "juego" | "progreso" | "academia";
type Confirmacion = "nueva" | "abandono" | null;

export const DURACION_CELEBRACION_MS = 1600;
export const DURACION_RESPLANDOR_MS = 1100;
export const CIELOS_CABECERA = [
  "/art/jade-vi/cabeceras/palacio.webp",
  "/art/jade-vi/cabeceras/palacio-nocturno.webp",
  "/art/jade-vi/cabeceras/jardin-amanecer.webp",
  "/art/jade-vi/cabeceras/jardin-ocaso.webp",
  "/art/jade-vi/cabeceras/montanas.webp",
] as const;

const POSICION_CIELO: Readonly<Record<string, string>> = {
  [CIELOS_CABECERA[0]]: "center 42%",
  [CIELOS_CABECERA[1]]: "center 45%",
  [CIELOS_CABECERA[2]]: "center 56%",
  [CIELOS_CABECERA[3]]: "center 52%",
  [CIELOS_CABECERA[4]]: "center 48%",
};

export const PORTADAS_ACADEMIA: Readonly<Record<string, string>> = {
  "tablero-y-piezas": "/art/jade-vi/academia-tablero-y-piezas.webp",
  "desarrollo-y-centro": "/art/jade-vi/academia-desarrollo-y-centro.webp",
  "jaque-y-jaque-mate": "/art/jade-vi/academia-jaque-y-jaque-mate.webp",
  "promocion-y-finales": "/art/jade-vi/academia-promocion-y-finales.webp",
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
          const { buscarMovimiento, azarConSemilla } = await import("../ia/index.ts");
          const { validarEstadoExterno } = await import("../motor/index.ts");
          const estado = validarEstadoExterno(peticion.estado);
          if (estado === null) throw new Error("Estado inválido");
          const resultado = buscarMovimiento(estado, peticion.nivel, {
            azar: azarConSemilla(peticion.semilla),
            ...(peticion.presupuestoNodos !== undefined
              ? { presupuestoNodos: peticion.presupuestoNodos }
              : {}),
            ...(peticion.presupuestoMs !== undefined ? { presupuestoMs: peticion.presupuestoMs } : {}),
          });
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
    Icono,
    PreparacionPartida,
    TableroAjedrez,
    VistaProgreso,
    VitrinaLogros,
  },
  data() {
    return {
      vista: "inicio" as Vista,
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
      logros: [] as readonly Logro[],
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
      hoy: "",
      ahoraMs: 0,
      inicioMs: 0,
      duracionFinalMs: 0,
      secuenciaId: 0,
      reloj: null as number | null,
      almacen: null as Almacen | null,
      gestor: null as GestorIa | null,
      reproductor: null as ReproductorSonido | null,
      cargandoEstado: true,
      focoPrevio: null as HTMLElement | null,
      solicitudMaquina: 0,
      solicitudSugerencia: 0,
    };
  },
  computed: {
    navegacion(): {
      vista: Vista;
      icono: NombreIcono;
      clave: ClaveTexto;
    }[] {
      return [
        { vista: "inicio", icono: "inicio", clave: "nav.inicio" },
        { vista: "juego", icono: "jugar", clave: "nav.jugar" },
        { vista: "academia", icono: "academia", clave: "nav.academia" },
        { vista: "progreso", icono: "progreso", clave: "nav.progreso" },
        { vista: "configuracion", icono: "configuracion", clave: "nav.configuracion" },
      ];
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
    modosDisponibles(): {
      id: ModoJuego;
      nombre: ClaveTexto;
      descripcion: ClaveTexto;
      icono: NombreIcono;
    }[] {
      return [
        { id: "clasica", nombre: "modo.clasica", descripcion: "modo.clasica.desc", icono: "clasica" },
        { id: "rapida", nombre: "modo.rapida", descripcion: "modo.rapida.desc", icono: "rapida" },
        {
          id: "mejor_de_tres",
          nombre: "modo.mejor_de_tres",
          descripcion: "modo.mejor_de_tres.desc",
          icono: "mejor_de_tres",
        },
        {
          id: "entrenamiento",
          nombre: "modo.entrenamiento",
          descripcion: "modo.entrenamiento.desc",
          icono: "entrenamiento",
        },
      ];
    },
    leccionesAcademia() {
      return LECCIONES;
    },
    indicadoresInicio(): { valor: number; clave: ClaveTexto }[] {
      return [
        { valor: this.personajesDisponibles.length, clave: "inicio.indicador.personalidades" },
        { valor: this.nivelesDisponibles.length, clave: "inicio.indicador.adversarios" },
        { valor: this.modosDisponibles.length, clave: "inicio.indicador.modos" },
        { valor: this.leccionesAcademia.length, clave: "inicio.indicador.tratados" },
        { valor: this.logrosVista.length, clave: "inicio.indicador.condecoraciones" },
      ];
    },
    estadoHero(): EstadoPartida {
      if (this.partida && !partidaTerminada(this.partida)) return this.partida.estado;
      return crearEstadoInicial(this.variante);
    },
    orientacion(): Bando {
      return this.partida?.colorHumano === "negras" ? "negras" : "blancas";
    },
    ultimoMovimiento(): Movimiento | null {
      return this.partida?.estado.historial.at(-1) ?? null;
    },
    turnoHumano(): boolean {
      return this.partida !== null && esTurnoHumano(this.partida);
    },
    turnoMaquina(): boolean {
      return this.partida !== null && esTurnoMaquina(this.partida);
    },
    puedeJugar(): boolean {
      return this.partida !== null && esTurnoHumano(this.partida) && !this.pensando && this.modal === null;
    },
    bloqueadoTablero(): boolean {
      return !this.puedeJugar || this.vista !== "juego";
    },
    deshacerDisponible(): boolean {
      return (
        this.partida !== null && this.modal === null && !this.pensando && deshacerPermitido(this.partida)
      );
    },
    sugerirDisponible(): boolean {
      return (
        this.partida !== null &&
        esTurnoHumano(this.partida) &&
        this.modal === null &&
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
        const resultado = resultadoPartida(partida);
        return this.texto(
          resultado === "victoria"
            ? "juego.victoria"
            : resultado === "derrota"
              ? "juego.derrota"
              : "juego.tablas",
        );
      }
      if (this.pensando || esTurnoMaquina(partida)) return this.texto("juego.turnoMaquina");
      return this.texto("juego.turnoTu");
    },
    modal(): "logro" | "resultado" | "confirmacion" | null {
      if (this.vista !== "juego") return null;
      if (this.logroActual) return "logro";
      if (this.resultadoAbierto) return "resultado";
      return this.confirmacion ? "confirmacion" : null;
    },
    resultadoVista(): { titulo: string; texto: string; motivo: string } | null {
      const partida = this.partida;
      if (!partida || !partidaTerminada(partida)) return null;
      const resultado = resultadoPartida(partida);
      const motivo = motivoTerminacion(partida);
      return {
        titulo: this.texto(
          resultado === "victoria"
            ? "resultado.victoria.titulo"
            : resultado === "derrota"
              ? "resultado.derrota.titulo"
              : "resultado.tablas.titulo",
        ),
        texto: this.texto(
          resultado === "victoria"
            ? "resultado.victoria.texto"
            : resultado === "derrota"
              ? "resultado.derrota.texto"
              : "resultado.tablas.texto",
        ),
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
    capturas(): { blancas: string[]; negras: string[] } {
      const partida = this.partida;
      if (!partida) return { blancas: [], negras: [] };
      let estado = crearEstadoInicial(partida.estado.variante);
      const blancas: string[] = [];
      const negras: string[] = [];
      for (const movimiento of partida.estado.historial) {
        const capturada: Pieza | null = estado.tablero[movimiento.hasta] ?? null;
        if (capturada) {
          const nombre = nombrePieza(capturada.tipo);
          if (capturada.bando === "blancas") blancas.push(nombre);
          else negras.push(nombre);
        }
        const resultado = aplicarMovimiento(estado, movimiento);
        if (!resultado.ok) break;
        estado = resultado.estado;
      }
      return { blancas, negras };
    },
    movimientosVista(): { indice: number; notacion: string }[] {
      return (this.partida?.estado.historial ?? []).map((movimiento, indice) => ({
        indice: indice + 1,
        notacion: notacionMovimiento(movimiento),
      }));
    },
    logrosVista(): LogroVitrina[] {
      return estadoLogros(this.historial, this.logros).map((estado) => ({
        id: estado.id,
        nombre: this.texto(`logro.${estado.id}` as ClaveTexto),
        descripcion: this.texto(`logro.${estado.id}.desc` as ClaveTexto),
        desbloqueado: estado.conseguido,
        progresoTexto: this.texto("progreso.progresoLogro", {
          valor: Math.min(estado.valor, estado.meta),
          meta: estado.meta,
        }),
      }));
    },
    logrosDesbloqueados(): number {
      return this.logrosVista.filter((logro) => logro.desbloqueado).length;
    },
    logroActualVista(): { nombre: string; descripcion: string; imagen: string } | null {
      const id = this.logroActual;
      if (!id) return null;
      return {
        nombre: this.texto(`logro.${id}` as ClaveTexto),
        descripcion: this.texto(`logro.${id}.desc` as ClaveTexto),
        imagen: imagenCondecoracion(id, true),
      };
    },
    etiquetaReanudar(): string {
      const instantanea = this.instantaneaPendiente;
      if (!instantanea) return "";
      const partida = instantanea.partida;
      return this.texto("inicio.continuarDetalle", {
        variante: this.nombreVariante(partida.estado.variante),
        nivel: this.nombreNivel(partida.nivel),
        modo: this.nombreModo(partida.modo),
        turno: this.texto(partida.estado.turno === partida.colorHumano ? "juego.tu" : "juego.maquina"),
      });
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
    colorTurno(): string {
      return this.partida?.estado.turno ?? "blancas";
    },
    retratoHumano(): string {
      return this.partida
        ? this.retratoPersonaje(this.partida.personaje)
        : this.retratoPersonaje(this.personaje);
    },
    retratoRivalActual(): string {
      return this.retratoRival((this.partida?.nivel ?? this.nivel) as NivelIa);
    },
    nombreHumano(): string {
      return this.partida ? this.nombrePersonaje(this.partida.personaje) : "";
    },
    nombreRivalActual(): string {
      return this.nombreNivel(this.partida?.nivel ?? this.nivel);
    },
  },
  watch: {
    modal: {
      flush: "post",
      handler(tipo: string | null, anterior: string | null) {
        if (tipo !== null && anterior === null) {
          const activo = document.activeElement;
          this.focoPrevio = activo instanceof HTMLElement ? markRaw(activo) : null;
        }
        if (tipo === null && anterior !== null) {
          this.dispararResplandor();
          const previo = this.focoPrevio;
          this.focoPrevio = null;
          if (previo instanceof HTMLElement && previo.isConnected) previo.focus();
          return;
        }
        if (tipo === "confirmacion") {
          const destino = this.$refs.cancelarConfirmacion;
          if (destino instanceof HTMLElement) destino.focus();
          return;
        }
        const nombre =
          tipo === "resultado"
            ? "dialogoResultado"
            : tipo === "logro"
              ? "dialogoLogro"
              : "dialogoConfirmacion";
        const destino = this.$refs[nombre];
        if (destino instanceof HTMLElement) destino.focus();
      },
    },
    vista(nueva: Vista) {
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
      this.aplicarApariencia(true);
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
    this.gestor = markRaw(crearGestorIa(crearFuenteNavegador));
    this.reproductor = markRaw(crearReproductorSonido({ activo: () => this.sonidoActivo }));
    this.ahoraMs = Date.now();
    this.inicioMs = this.ahoraMs;
    this.hoy = new Date().toISOString().slice(0, 10);
    this.cargarEstado();
    this.cargandoEstado = false;
  },
  mounted() {
    this.aplicarApariencia();
  },
  beforeUnmount() {
    this.limpiarCelebracion();
    this.cancelarResplandor();
    this.detenerReloj();
    this.cancelarIa();
    this.gestor?.terminar();
    if (this.partida && !partidaTerminada(this.partida)) this.persistirPartida();
  },
  methods: {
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
    portadaAcademia(id: string): string {
      return PORTADAS_ACADEMIA[id] ?? "";
    },
    cambiarVista(vista: Vista): void {
      if (vista === "juego") {
        this.abrirJuego();
        return;
      }
      if (this.vista === "juego") {
        this.cancelarIa();
        this.confirmacion = null;
      }
      if (vista === "progreso") this.hoy = new Date().toISOString().slice(0, 10);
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
    elegirModo(modo: ModoJuego): void {
      this.modo = modo;
      if (modo === "rapida") {
        this.empezarPartida();
      } else {
        this.vista = "configuracion";
      }
    },
    nuevoIdPartida(ronda: number | null): string {
      this.secuenciaId += 1;
      const base = `jv-${Date.now().toString(36)}-${this.secuenciaId}`;
      return idPartidaConRonda(base, ronda);
    },
    limpiarModales(): void {
      this.confirmacion = null;
      this.resultadoAbierto = false;
      this.logroActual = null;
      this.logrosPendientes = [];
    },
    empezarPartida(): void {
      this.cancelarIa();
      this.limpiarCelebracion();
      this.cancelarResplandor();
      this.limpiarModales();
      this.instantaneaPendiente = null;
      this.serie = this.modo === "mejor_de_tres" ? crearSerie(this.variante, this.nivel) : null;
      const ronda = this.serie ? this.serie.ronda + 1 : null;
      const id = this.nuevoIdPartida(ronda);
      this.partida = crearPartida({
        id,
        modo: this.modo,
        nivel: this.nivel,
        variante: this.variante,
        color: this.color,
        personaje: this.personaje,
      });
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
      this.persistirPreferencias();
      this.persistirPartida();
      this.anunciarTurno();
      if (esTurnoMaquina(this.partida)) void this.jugarMaquina();
    },
    cambiarPreferencias(cambios: Partial<Preferencias>): void {
      if (cambios.apariencia !== undefined) this.apariencia = cambios.apariencia;
      if (cambios.sonido !== undefined) this.sonidoActivo = cambios.sonido;
      if (cambios.nivel !== undefined) this.nivel = cambios.nivel;
      if (cambios.modo !== undefined) this.modo = cambios.modo;
      if (cambios.variante !== undefined) this.variante = cambios.variante;
      if (cambios.color !== undefined) this.color = cambios.color;
      if (cambios.ayudas !== undefined) this.ayudasActivas = cambios.ayudas;
      if (cambios.personaje !== undefined) this.personaje = cambios.personaje;
    },
    seleccionarPersonaje(personaje: PersonajeHumano): void {
      this.personaje = personaje;
    },
    seleccionarNivel(nivel: NivelIa): void {
      this.nivel = nivel;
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
      const notacion = notacionMovimiento(movimiento);
      this.reproducir(estaEnJaque(siguiente.estado) ? "jaque" : capturada ? "captura" : "jugada");
      this.anuncio = this.texto("anuncio.jugada", { jugada: notacion });
      if (capturada) {
        this.anuncio += ` ${this.texto("anuncio.captura", { casilla: nombreCasilla(movimiento.hasta) })}`;
      }
      if (estaEnJaque(siguiente.estado)) {
        this.anuncio += ` ${this.texto(siguiente.estado.turno === siguiente.colorHumano ? "anuncio.jaque" : "anuncio.jaqueMaquina")}`;
      }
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
      this.anuncio = this.texto("anuncio.turnoMaquina");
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
          this.anuncio = this.texto("anuncio.errorIa");
        }
        return;
      }
      const nueva = aplicarRespuestaMaquina(actual, identidad, resultado);
      this.pensando = false;
      if (nueva === actual) {
        if (esTurnoMaquina(actual)) {
          this.errorMaquina = true;
          this.anuncio = this.texto("anuncio.errorIa");
        }
        return;
      }
      this.partida = nueva;
      this.errorMaquina = false;
      const ultimo = nueva.estado.historial.at(-1) ?? null;
      const capturada = ultimo ? (actual.estado.tablero[ultimo.hasta] ?? null) : null;
      this.reproducir(estaEnJaque(nueva.estado) ? "jaque" : capturada ? "captura" : "maquina");
      if (ultimo) {
        this.anuncio = this.texto("anuncio.jugadaMaquina", { jugada: notacionMovimiento(ultimo) });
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
        this.anuncio = this.texto("anuncio.sugerencia", { jugada: notacion });
        this.persistirPartida();
      } else {
        this.mensajeAyuda = this.texto("juego.ayudaSinSugerencia");
        this.anuncio = this.texto("anuncio.sinSugerencia");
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
      this.anuncio = this.texto("anuncio.aviso", { texto: mensaje });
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
      if (this.partida && !partidaTerminada(this.partida)) {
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
      const almacen = this.almacen;
      let desbloqueados: readonly Logro[] = [];
      if (almacen) {
        const cierre = cerrarPartidaEnAlmacen(almacen, {
          partida,
          serie: this.serie,
          fecha: new Date().toISOString(),
          duracionMs: this.duracionFinalMs,
          historialActual: this.historial,
          logrosActuales: this.logros,
        });
        this.historial = cierre.historial;
        this.logros = cierre.logros;
        this.serie = cierre.serie;
        desbloqueados = cierre.desbloqueados;
        if (!cierre.historialGuardado || !cierre.logrosGuardados || !cierre.instantaneaGuardada) {
          this.almacenLleno = true;
        }
      }
      this.confirmacion = null;
      this.logroActual = null;
      this.logrosPendientes = [...desbloqueados];
      this.resplandorPendiente = [...desbloqueados];
      const resultado = resultadoPartida(partida);
      if (resultado === "victoria") {
        this.anuncio = this.texto("anuncio.victoria");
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
        this.anuncio = this.texto("anuncio.derrota");
        this.reproducir("derrota");
      } else {
        const motivo = motivoTerminacion(partida);
        this.anuncio = this.texto("anuncio.tablas", {
          motivo: motivo ? this.texto(`motivo.${motivo}` as ClaveTexto) : "",
        });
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
      this.partida = crearPartida({
        id,
        modo: "mejor_de_tres",
        nivel: serie.nivel,
        variante: serie.variante,
        color: this.color,
        personaje: this.personaje,
      });
      this.partidaCerradaId = null;
      this.inicioMs = Date.now();
      this.ahoraMs = this.inicioMs;
      this.duracionFinalMs = 0;
      this.pensando = false;
      this.errorMaquina = false;
      this.almacenLleno = false;
      this.mensajeAyuda = "";
      this.sugerencia = null;
      this.vista = "juego";
      this.iniciarReloj();
      this.persistirPartida();
      this.anunciarTurno();
      if (this.partida && esTurnoMaquina(this.partida)) void this.jugarMaquina();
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
    aplicarApariencia(transicionar = false): void {
      if (typeof document === "undefined") return;
      const apariencia = this.apariencia;
      const actual = document.documentElement.dataset.theme;
      const nuevo = apariencia === "" ? undefined : apariencia;
      if (nuevo === actual) return;
      const aplicar = (): void => {
        if (apariencia === "") delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = apariencia;
      };
      const reducido =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
      const doc = document as Document & { startViewTransition?: (callback: () => void) => unknown };
      if (transicionar && typeof doc.startViewTransition === "function" && !reducido) {
        doc.startViewTransition(aplicar);
      } else {
        aplicar();
      }
    },
    reproducir(evento: EventoSonido): void {
      this.reproductor?.reproducir(evento);
    },
    anunciarTurno(): void {
      const partida = this.partida;
      if (!partida) {
        this.anuncio = "";
        return;
      }
      if (partidaTerminada(partida)) {
        const resultado = resultadoPartida(partida);
        this.anuncio = this.texto(
          resultado === "victoria"
            ? "anuncio.victoria"
            : resultado === "derrota"
              ? "anuncio.derrota"
              : "anuncio.tablas",
          resultado === "tablas"
            ? {
                motivo: motivoTerminacion(partida)
                  ? this.texto(`motivo.${motivoTerminacion(partida)}` as ClaveTexto)
                  : "",
              }
            : undefined,
        );
        return;
      }
      if (esTurnoMaquina(partida)) {
        this.anuncio = this.texto("anuncio.turnoMaquina");
        return;
      }
      this.anuncio = this.texto("anuncio.turnoTu", {
        bando: this.texto(partida.colorHumano === "blancas" ? "pieza.bando.blancas" : "pieza.bando.negras"),
      });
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
      if (evento.key !== "Tab") return;
      const dialogo = evento.currentTarget instanceof HTMLElement ? evento.currentTarget : null;
      if (!dialogo) return;
      const enfocables = Array.from(dialogo.querySelectorAll<HTMLElement>("button:not([disabled])"));
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (!primero || !ultimo) {
        evento.preventDefault();
        dialogo.focus();
        return;
      }
      const activo = document.activeElement;
      if (evento.shiftKey) {
        if (activo === primero || activo === dialogo) {
          evento.preventDefault();
          ultimo.focus();
        }
      } else if (activo === ultimo || activo === dialogo) {
        evento.preventDefault();
        primero.focus();
      }
    },
    persistirPreferencias(): void {
      if (!this.almacen) return;
      if (!guardarPreferencias(this.almacen, this.preferencias)) this.almacenLleno = true;
    },
    persistirPartida(): void {
      const almacen = this.almacen;
      const partida = this.partida;
      if (!almacen || !partida) return;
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
      if (preferencias.ok) {
        this.apariencia = preferencias.valor.apariencia;
        this.sonidoActivo = preferencias.valor.sonido;
        this.nivel = preferencias.valor.nivel;
        this.modo = preferencias.valor.modo;
        this.variante = preferencias.valor.variante;
        this.color = preferencias.valor.color;
        this.ayudasActivas = preferencias.valor.ayudas;
        this.personaje = preferencias.valor.personaje;
      } else {
        this.apariencia = PREFERENCIAS_POR_DEFECTO.apariencia;
        this.sonidoActivo = PREFERENCIAS_POR_DEFECTO.sonido;
        this.nivel = PREFERENCIAS_POR_DEFECTO.nivel;
        this.modo = PREFERENCIAS_POR_DEFECTO.modo;
        this.variante = PREFERENCIAS_POR_DEFECTO.variante;
        this.color = PREFERENCIAS_POR_DEFECTO.color;
        this.ayudasActivas = PREFERENCIAS_POR_DEFECTO.ayudas;
        this.personaje = PREFERENCIAS_POR_DEFECTO.personaje;
      }
      const historial = cargarHistorial(almacen);
      if (historial.ok) this.historial = historial.valor;
      const logros = cargarLogros(almacen);
      if (logros.ok) this.logros = logros.valor;
      const instantanea = cargarInstantanea(almacen);
      if (instantanea.ok) {
        const valor = instantanea.valor;
        if (partidaTerminada(valor.partida)) {
          const cierre = cerrarPartidaEnAlmacen(almacen, {
            partida: valor.partida,
            serie: valor.serie,
            fecha: valor.guardadaEn,
            duracionMs: valor.transcurridoMs,
            historialActual: this.historial,
            logrosActuales: this.logros,
          });
          this.historial = cierre.historial;
          this.logros = cierre.logros;
          this.serie = cierre.serie;
          if (!cierre.historialGuardado || !cierre.logrosGuardados || !cierre.instantaneaGuardada) {
            this.almacenLleno = true;
          }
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
    <a class="saltar" href="#contenido-principal" :inert="modal !== null ? 'true' : undefined">{{
      texto("nav.saltar")
    }}</a>

    <header class="cabecera" :inert="modal !== null ? 'true' : undefined">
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
            width="1100"
            height="417"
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
            :inert="modal !== null ? 'true' : undefined"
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
                <Icono :nombre="item.icono" />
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
              <Icono :nombre="sonidoActivo ? 'sonido' : 'silencio'" />
            </button>
            <button
              class="boton-icono"
              type="button"
              :aria-label="texto('nav.apariencia')"
              @click="ciclarApariencia"
            >
              <Icono
                :nombre="apariencia === 'light' ? 'claro' : apariencia === 'dark' ? 'oscuro' : 'claro'"
              />
            </button>
          </div>
        </div>
      </div>
    </header>

    <p v-if="almacenLleno" class="aviso-almacen contenedor" role="status">
      {{ texto("general.noGuardado") }}
    </p>

    <main id="contenido-principal" class="vistas">
      <!-- 3-9: portada de diez bloques -->
      <div v-if="vista === 'inicio'" class="inicio contenedor">
        <section class="hero" aria-labelledby="titulo-inicio">
          <div class="hero-escena" aria-hidden="true" />
          <div class="hero-texto panel">
            <p class="etiqueta">{{ texto("inicio.capitulo") }}</p>
            <h1 id="titulo-inicio">{{ texto("inicio.titulo") }}</h1>
            <p class="hero-descripcion">{{ texto("inicio.descripcion") }}</p>
            <div class="hero-acciones">
              <button class="boton primario" type="button" @click="empezarPartida">
                <Icono nombre="jugar" />
                {{ texto("inicio.jugar") }}
              </button>
              <button class="boton secundario" type="button" @click="cambiarVista('configuracion')">
                <Icono nombre="configuracion" />
                {{ texto("inicio.configurar") }}
              </button>
              <button
                v-if="instantaneaPendiente"
                class="boton continuar"
                type="button"
                @click="continuarPartida"
              >
                <Icono nombre="flecha" />
                <span>
                  {{ texto("inicio.continuar") }}
                  <small>{{ etiquetaReanudar }}</small>
                </span>
              </button>
            </div>
            <div class="hero-variante">
              <span class="chip">{{ nombreVariante(variante) }}</span>
              <span class="chip">{{ texto(`config.color.${color}` as ClaveTexto) }}</span>
              <span class="chip">{{ nombreModo(modo) }}</span>
              <span class="chip">{{ nombreNivel(nivel) }}</span>
            </div>
            <ul class="hero-indicadores" :aria-label="texto('inicio.indicadores')">
              <li v-for="indicador in indicadoresInicio" :key="indicador.clave" class="hero-indicador">
                <span class="hero-indicador-cifra">{{ indicador.valor }}</span>
                <span class="hero-indicador-etiqueta">{{ texto(indicador.clave) }}</span>
              </li>
            </ul>
          </div>
          <div class="hero-composicion">
            <aside class="hero-personaje hero-personaje-humano" :aria-label="texto('juego.desafiante')">
              <span class="etiqueta">{{ texto("juego.desafiante") }}</span>
              <span class="retrato-marco hero-retrato-marco">
                <img
                  class="retrato hero-retrato"
                  :src="retratoPersonaje(personaje)"
                  :alt="texto('retrato.personaje', { personaje: nombrePersonaje(personaje) })"
                  width="434"
                  height="362"
                  decoding="async"
                >
              </span>
              <p class="hero-personaje-nombre">{{ nombrePersonaje(personaje) }}</p>
            </aside>
            <figure class="hero-tablero panel">
              <TableroAjedrez :estado="estadoHero" :orientacion="orientacion" solo-lectura compacto />
              <figcaption>{{ nombreVariante(variante) }} · {{ texto("juego.tablero") }}</figcaption>
            </figure>
            <aside class="hero-personaje hero-personaje-rival" :aria-label="texto('juego.adversario')">
              <span class="etiqueta">{{ texto("juego.adversario") }}</span>
              <span class="retrato-marco hero-retrato-marco">
                <img
                  class="retrato hero-retrato"
                  :src="retratoRival(nivel)"
                  :alt="texto('retrato.rival', { rival: nombreNivel(nivel) })"
                  width="434"
                  height="362"
                  decoding="async"
                >
              </span>
              <p class="hero-personaje-nombre">{{ nombreRival(nivel) }}</p>
              <span class="hero-personaje-nivel">{{ nombreNivel(nivel) }}</span>
            </aside>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <img
            :src="'/art/jade-vi/ornamentos/separador.webp'"
            alt=""
            width="256"
            height="34"
            loading="lazy"
            decoding="async"
          >
        </div>

        <section class="inicio-modos" aria-labelledby="titulo-modos">
          <p class="etiqueta">{{ texto("inicio.modosTitulo") }}</p>
          <div class="rejilla-modos">
            <button
              v-for="modoItem in modosDisponibles"
              :key="modoItem.id"
              class="tarjeta modo"
              :class="{ seleccionado: modo === modoItem.id }"
              type="button"
              @click="elegirModo(modoItem.id)"
            >
              <Icono :nombre="modoItem.icono" />
              <span class="modo-nombre">{{ texto(modoItem.nombre) }}</span>
              <span class="modo-desc">{{ texto(modoItem.descripcion) }}</span>
            </button>
          </div>
          <div class="como-jugar panel">
            <h2 class="como-jugar-titulo">{{ texto("inicio.comoJugar") }}</h2>
            <ol>
              <li>{{ texto("inicio.regla1") }}</li>
              <li>{{ texto("inicio.regla2") }}</li>
              <li>{{ texto("inicio.regla3") }}</li>
            </ol>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <img
            :src="'/art/jade-vi/ornamentos/separador.webp'"
            alt=""
            width="256"
            height="34"
            loading="lazy"
            decoding="async"
          >
        </div>

        <section class="protagonistas" aria-labelledby="titulo-protagonistas">
          <h2 id="titulo-protagonistas" class="etiqueta">{{ texto("inicio.protagonistasTitulo") }}</h2>
          <div class="protagonistas-rejilla">
            <article class="protagonistas-panel personalidades panel">
              <h3>{{ texto("inicio.personalidadTitulo") }}</h3>
              <p class="protagonistas-desc">{{ texto("inicio.personalidadDesc") }}</p>
              <div class="protagonistas-lista">
                <button
                  v-for="personajeItem in personajesDisponibles"
                  :key="personajeItem"
                  class="protagonista"
                  :class="{ seleccionado: personaje === personajeItem }"
                  type="button"
                  :aria-pressed="personaje === personajeItem"
                  @click="seleccionarPersonaje(personajeItem)"
                >
                  <img
                    class="protagonista-retrato"
                    :src="retratoPersonaje(personajeItem)"
                    :alt="texto('retrato.personaje', { personaje: nombrePersonaje(personajeItem) })"
                    width="434"
                    height="362"
                    loading="lazy"
                    decoding="async"
                  >
                  <span class="protagonista-nombre">{{ nombrePersonaje(personajeItem) }}</span>
                  <span class="protagonista-desc">{{ descripcionPersonaje(personajeItem) }}</span>
                  <span v-if="personaje === personajeItem" class="protagonista-distintivo" aria-hidden="true"
                    >◆</span
                  >
                  <span v-if="personaje === personajeItem" class="sr-only">
                    {{ texto("inicio.seleccionado") }}
                  </span>
                </button>
              </div>
              <div class="protagonistas-pie">
                <button class="boton" type="button" @click="cambiarVista('configuracion')">
                  {{ texto("inicio.personalidadAccion") }}
                </button>
              </div>
            </article>

            <article class="protagonistas-panel adversarios panel">
              <h3>{{ texto("inicio.adversariosTitulo") }}</h3>
              <p class="protagonistas-desc">{{ texto("inicio.adversariosDesc") }}</p>
              <div class="protagonistas-lista">
                <button
                  v-for="nivelItem in nivelesDisponibles"
                  :key="nivelItem"
                  class="protagonista"
                  :class="{ seleccionado: nivel === nivelItem }"
                  type="button"
                  :aria-pressed="nivel === nivelItem"
                  @click="seleccionarNivel(nivelItem)"
                >
                  <img
                    class="protagonista-retrato"
                    :src="retratoRival(nivelItem)"
                    :alt="texto('retrato.rival', { rival: nombreNivel(nivelItem) })"
                    width="434"
                    height="362"
                    loading="lazy"
                    decoding="async"
                  >
                  <span class="protagonista-nombre">{{ nombreRival(nivelItem) }}</span>
                  <span class="protagonista-nivel">{{ nombreNivel(nivelItem) }}</span>
                  <span v-if="nivel === nivelItem" class="protagonista-distintivo" aria-hidden="true">◆</span>
                  <span v-if="nivel === nivelItem" class="sr-only">
                    {{ texto("inicio.seleccionado") }}
                  </span>
                </button>
              </div>
              <div class="protagonistas-pie">
                <button class="boton" type="button" @click="cambiarVista('configuracion')">
                  {{ texto("inicio.adversariosAccion") }}
                </button>
              </div>
            </article>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <img
            :src="'/art/jade-vi/ornamentos/separador.webp'"
            alt=""
            width="256"
            height="34"
            loading="lazy"
            decoding="async"
          >
        </div>

        <section class="inicio-academia panel" aria-labelledby="titulo-academia-inicio">
          <div class="inicio-academia-escena" aria-hidden="true" />
          <div class="inicio-academia-texto">
            <p class="etiqueta">{{ texto("inicio.academiaEtiqueta") }}</p>
            <h2 id="titulo-academia-inicio">{{ texto("inicio.academiaTitulo") }}</h2>
            <p class="inicio-academia-desc">{{ texto("inicio.academiaDesc") }}</p>
            <button class="boton primario" type="button" @click="cambiarVista('academia')">
              {{ texto("inicio.academiaAccion") }}
            </button>
          </div>
          <div class="inicio-tratados">
            <article v-for="leccion in leccionesAcademia" :key="leccion.id" class="inicio-tratado">
              <img
                :src="portadaAcademia(leccion.id)"
                alt=""
                width="480"
                height="580"
                loading="lazy"
                decoding="async"
              >
              <span class="inicio-tratado-numero etiqueta">{{ leccion.numero }}</span>
              <h3 class="inicio-tratado-titulo">{{ leccion.titulo }}</h3>
            </article>
          </div>
        </section>

        <div class="separador-ornamental" aria-hidden="true">
          <img
            :src="'/art/jade-vi/ornamentos/separador.webp'"
            alt=""
            width="256"
            height="34"
            loading="lazy"
            decoding="async"
          >
        </div>

        <section class="inicio-honores" aria-labelledby="titulo-honores">
          <h2 id="titulo-honores" class="sr-only">{{ texto("inicio.vitrinaTitulo") }}</h2>
          <VitrinaLogros
            :logros="logrosVista"
            :desbloqueados="logrosDesbloqueados"
            :titulo="texto('inicio.vitrinaTitulo')"
            :subtitulo="texto('inicio.vitrinaSubtitulo')"
            :resaltados="logrosResaltados"
          >
            <template #pie>
              <div class="inicio-honores-pie">
                <p class="inicio-honores-contador">
                  {{ texto("inicio.vitrinaContador", { n: logrosDesbloqueados, total: logrosVista.length }) }}
                </p>
                <button class="boton" type="button" @click="cambiarVista('progreso')">
                  {{ texto("inicio.vitrinaAccion") }}
                </button>
              </div>
            </template>
          </VitrinaLogros>
        </section>
      </div>

      <!-- Vista Configuración / preparación -->
      <section
        v-else-if="vista === 'configuracion'"
        class="vista-configuracion"
        aria-labelledby="titulo-configuracion"
      >
        <div class="vista-configuracion-escena" aria-hidden="true" />
        <div class="contenedor">
          <header class="vista-cabecera panel">
            <p class="etiqueta">{{ texto("config.capitulo") }}</p>
            <h1 id="titulo-configuracion">{{ texto("config.titulo") }}</h1>
            <p>{{ texto("config.descripcion") }}</p>
          </header>
          <PreparacionPartida
            :preferencias="preferencias"
            @cambiar="cambiarPreferencias"
            @empezar="empezarPartida"
          />
        </div>
      </section>

      <!-- Vista Academia -->
      <Academia v-else-if="vista === 'academia'" @practicar="irAPreparar" />

      <!-- Vista Progreso -->
      <VistaProgreso
        v-else-if="vista === 'progreso'"
        :historial="historial"
        :logros="logros"
        :hoy="hoy"
        @jugar="irAPreparar"
      />

      <!-- Vista Jugar / Duelo: Cámara de Estrategia -->
      <section v-else class="vista-juego" aria-labelledby="titulo-juego">
        <div class="vista-juego-escena" aria-hidden="true" />
        <div class="contenedor">
          <div class="arena" :inert="modal !== null ? 'true' : undefined">
            <header class="arena-cabecera">
              <div class="arena-titulo">
                <p class="etiqueta">{{ texto("juego.duelo") }}</p>
                <h1 id="titulo-juego">{{ texto("juego.duelo") }}</h1>
              </div>
              <div v-if="partida" class="arena-chips">
                <span class="chip">{{ nombreVariante(partida.estado.variante) }}</span>
                <span class="chip">{{ nombreModo(partida.modo) }}</span>
                <span class="chip">{{ nombreNivel(partida.nivel) }}</span>
                <span class="chip">{{ texto("juego.color") }}: {{ nombreBando(partida.colorHumano) }}</span>
              </div>
            </header>

            <div class="arena-disposicion">
              <div class="arena-columna">
                <aside v-if="partida" class="panel-jugador humano panel">
                  <span class="etiqueta">{{ texto("juego.desafiante") }}</span>
                  <div class="retrato-marco">
                    <img
                      class="retrato"
                      :src="retratoHumano"
                      :alt="texto('retrato.personaje', { personaje: nombreHumano })"
                      width="434"
                      height="362"
                    >
                  </div>
                  <h2 class="jugador-nombre">{{ nombreHumano }}</h2>
                  <p class="estado">{{ estadoTexto }}</p>
                  <dl class="jugador-datos">
                    <div>
                      <dt>{{ texto("juego.tiempo") }}</dt>
                      <dd>{{ formatearDuracion(duracionTranscurrida()) }}</dd>
                    </div>
                    <div>
                      <dt>{{ texto("juego.movimientos") }}</dt>
                      <dd>{{ partida.estado.historial.length }}</dd>
                    </div>
                    <div>
                      <dt>{{ texto("juego.ayudasUsadas") }}</dt>
                      <dd>
                        {{ partida.ayudas.sugerencias + partida.ayudas.avisos + partida.ayudas.deshaceres }}
                      </dd>
                    </div>
                  </dl>
                </aside>

                <section v-if="partida" class="juego-historial panel" aria-labelledby="titulo-historial">
                  <h2 id="titulo-historial" class="etiqueta">{{ texto("juego.historial") }}</h2>
                  <p v-if="movimientosVista.length === 0">{{ texto("juego.historialVacio") }}</p>
                  <ol v-else class="historial-lista">
                    <li v-for="movimiento in movimientosVista" :key="movimiento.indice">
                      <span class="historial-numero">{{ movimiento.indice }}.</span>
                      <span class="historial-notacion">{{ movimiento.notacion }}</span>
                    </li>
                  </ol>
                </section>
              </div>

              <div class="mesa-juego">
                <div class="estado-turno" :class="`turno-${colorTurno}`">
                  <span class="estado-punto" aria-hidden="true" />
                  <span>{{ estadoTexto }}</span>
                  <span v-if="enJaque" class="chip aviso-jaque">{{ texto("juego.enJaque") }}</span>
                  <span v-if="pensando" class="chip calculando">{{ texto("juego.calculando") }}</span>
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
                <VitrinaLogros
                  v-if="partida"
                  class="vitrina-arena"
                  :logros="logrosVista"
                  :desbloqueados="logrosDesbloqueados"
                  :resaltados="logrosResaltados"
                />
              </div>

              <div class="arena-columna">
                <aside v-if="partida" class="panel-jugador rival panel">
                  <span class="etiqueta">{{ texto("juego.adversario") }}</span>
                  <div class="retrato-marco">
                    <img
                      class="retrato"
                      :src="retratoRivalActual"
                      :alt="texto('retrato.rival', { rival: nombreRivalActual })"
                      width="434"
                      height="362"
                    >
                  </div>
                  <h2 class="jugador-nombre">{{ nombreRivalActual }}</h2>
                  <p class="estado">{{ texto("juego.adversario") }} · {{ nombreNivel(partida.nivel) }}</p>
                  <div class="capturas">
                    <span class="etiqueta">{{ texto("juego.piezasCapturadas") }}</span>
                    <p v-if="capturas.blancas.length === 0 && capturas.negras.length === 0">
                      {{ texto("juego.sinCapturas") }}
                    </p>
                    <div v-else>
                      <p v-if="capturas.blancas.length > 0">
                        {{ texto("juego.capturasBlancas") }}: {{ capturas.blancas.join(", ") }}
                      </p>
                      <p v-if="capturas.negras.length > 0">
                        {{ texto("juego.capturasNegras") }}: {{ capturas.negras.join(", ") }}
                      </p>
                    </div>
                  </div>
                  <h3 class="acciones-titulo etiqueta">{{ texto("juego.acciones") }}</h3>
                  <div class="juego-acciones">
                    <button
                      v-if="serie && serieCompleta && !resultadoAbierto"
                      class="boton primario"
                      type="button"
                      @click="siguienteRonda"
                    >
                      {{ texto("juego.otraPartida") }}
                    </button>
                    <button class="boton secundario" type="button" @click="solicitarNuevaPartida">
                      {{ texto("juego.nuevaPartida") }}
                    </button>
                    <button class="boton secundario" type="button" @click="solicitarAbandono">
                      {{ texto("juego.abandonar") }}
                    </button>
                    <button
                      class="boton secundario"
                      type="button"
                      :disabled="!sugerirDisponible"
                      @click="pedirSugerencia"
                    >
                      {{ texto("juego.sugerir") }}
                    </button>
                    <button
                      class="boton secundario"
                      type="button"
                      :disabled="!avisoDisponible"
                      @click="pedirAviso"
                    >
                      {{ texto("juego.aviso") }}
                    </button>
                    <button
                      class="boton secundario"
                      type="button"
                      :disabled="!deshacerDisponible"
                      @click="deshacer"
                    >
                      {{ texto("juego.deshacer") }}
                    </button>
                  </div>
                </aside>
              </div>
            </div>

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

        <!-- Diálogos modales -->
        <div v-if="modal" class="velo" aria-hidden="true" />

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
            {{ texto(confirmacion === "abandono" ? "juego.confirmarAbandono" : "juego.confirmarNueva") }}
          </h2>
          <div class="dialogo-acciones">
            <button
              class="boton secundario"
              type="button"
              ref="cancelarConfirmacion"
              @click="cancelarConfirmacion"
            >
              {{ texto(confirmacion === "abandono" ? "juego.confirmarAbandonoNo" : "juego.confirmarNo") }}
            </button>
            <button
              class="boton primario"
              type="button"
              @click="confirmacion === 'abandono' ? confirmarAbandono() : confirmarNueva()"
            >
              {{ texto(confirmacion === "abandono" ? "juego.confirmarAbandonoSi" : "juego.confirmarSi") }}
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
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-resultado"
          ref="dialogoResultado"
          tabindex="-1"
          @keydown.esc="cerrarResultado"
          @keydown="alPulsarDialogo"
        >
          <p class="dialogo-marca etiqueta">{{ texto("marca.nombre") }} · {{ texto("marca.lema") }}</p>
          <h2 id="titulo-resultado">{{ resultadoVista.titulo }}</h2>
          <p>{{ resultadoVista.texto }}</p>
          <p v-if="resultadoVista.motivo" class="chip">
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
      </section>
    </main>

    <footer class="pie" :inert="modal !== null ? 'true' : undefined">
      <img
        class="pie-arte"
        src="/art/jade-vi/footer.webp"
        alt=""
        aria-hidden="true"
        width="1600"
        height="533"
        loading="lazy"
        decoding="async"
      >
      <div class="pie-texto contenedor">
        <p class="pie-marca">{{ texto("marca.nombre") }} — {{ texto("marca.lema") }}</p>
        <p>{{ texto("progreso.nota") }}</p>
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
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.28);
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
  width: min(410px, 64vw, 30vh);
  aspect-ratio: 1100 / 417;
  margin: 0 auto;
  padding-block: clamp(0.65rem, 1.2vw, 1rem);
}
.marca-imagen {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.48));
  transition: filter var(--jv-dur-micro) ease;
}
.marca:hover .marca-imagen,
.marca:focus-visible .marca-imagen {
  filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.56)) brightness(1.04);
}
.marca:focus-visible {
  outline: 3px solid var(--jv-focus);
  outline-offset: -3px;
}

.cabecera-barra {
  position: relative;
  z-index: 2;
  overflow: hidden;
  border-top: 2px solid var(--jv-gold);
  background: linear-gradient(
    100deg,
    var(--jv-jade-panel-3),
    var(--jv-jade-panel-1) 50%,
    var(--jv-jade-panel-3)
  );
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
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
  border: 1px solid color-mix(in srgb, var(--jv-gold) 62%, transparent);
  border-radius: var(--jv-radius-m);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.07), transparent 46%),
    color-mix(in srgb, var(--jv-lacquer) 24%, transparent);
  box-shadow:
    inset 0 0 0 1px rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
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
  width: 42px;
  height: 42px;
  border-color: color-mix(in srgb, var(--jv-gold) 75%, var(--jv-wood-deep));
  background:
    radial-gradient(circle at 35% 24%, rgba(255, 255, 255, 0.18), transparent 62%),
    linear-gradient(180deg, var(--jv-jade-panel-1), var(--jv-jade-panel-2) 52%, var(--jv-jade-panel-3));
  color: var(--jv-jade-panel-gold);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-jade-panel-3) 82%, transparent),
    inset 0 0 0 2px color-mix(in srgb, var(--jv-gold) 34%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 2px 4px rgba(0, 0, 0, 0.32);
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
  gap: 0.45rem;
  min-height: 40px;
  flex: 0 0 auto;
  padding: 0.4rem clamp(0.6rem, 1.5vw, 1.35rem);
  border: 1px solid transparent;
  border-radius: var(--jv-radius-s);
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.08), rgba(0, 0, 0, 0.12));
  color: color-mix(in srgb, var(--jv-ivory) 84%, transparent);
  font-weight: 700;
  font-size: 0.95rem;
  white-space: nowrap;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.42);
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    color var(--jv-dur-micro) var(--jv-curva),
    background var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva),
    box-shadow var(--jv-dur-micro) var(--jv-curva);
}
.nav-boton .icono {
  width: 17px;
  height: 17px;
}
.nav-boton:hover {
  border-color: color-mix(in srgb, var(--jv-gold) 58%, transparent);
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.16), rgba(0, 0, 0, 0.08));
  color: var(--jv-ivory);
  transform: translateY(-1px);
}
.nav-boton:active {
  transform: translateY(1px);
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.45);
}
.nav-boton.activo {
  border-color: var(--jv-gold-bright);
  background:
    radial-gradient(110% 80% at 50% 0%, rgba(255, 255, 255, 0.24), transparent 58%),
    linear-gradient(
      180deg,
      var(--jv-jade-panel-1) 0%,
      var(--jv-jade-panel-2) 44%,
      var(--jv-jade-panel-3) 100%
    );
  color: var(--jv-paper-1);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.32),
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 26%, transparent),
    inset 0 -8px 12px rgba(0, 0, 0, 0.26),
    0 2px 0 rgba(0, 0, 0, 0.32);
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

h1,
h2,
h3 {
  font-family: var(--jv-font-title);
  letter-spacing: 0.01em;
  text-wrap: balance;
}
h1 {
  margin: 0.2rem 0 0.6rem;
  font-size: clamp(1.9rem, 4.4vw, 3rem);
  line-height: 1.1;
  color: var(--jv-text);
}
h2 {
  font-size: clamp(1.25rem, 2.4vw, 1.65rem);
  color: var(--jv-text);
}
h3 {
  font-size: 1.12rem;
  color: var(--jv-text);
}
p {
  margin: 0.35rem 0;
}

.inicio > section {
  margin-top: clamp(1.8rem, 4vw, 3rem);
}
.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1rem, 2.6vw, 2rem);
  align-items: center;
}
.inicio > .hero {
  margin-top: 0;
  padding-top: clamp(1.8rem, 4vw, 3rem);
}
.hero-escena,
.vista-juego-escena {
  position: absolute;
  top: -1.5rem;
  left: 50%;
  z-index: -1;
  width: 100vw;
  height: min(78svh, 780px);
  transform: translateX(-50%);
  pointer-events: none;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%);
}
.hero-escena {
  background: var(--jv-escena-portada) center top / cover no-repeat;
}
.vista-juego-escena {
  background: var(--jv-escena-duelo) center top / cover no-repeat;
}
.hero-escena::after,
.vista-juego-escena::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, var(--jv-bg) 8%, transparent) 52%,
    var(--jv-bg) 100%
  );
}
.hero-texto {
  position: relative;
  z-index: 1;
  min-width: 0;
  padding: clamp(1.05rem, 2.4vw, 1.75rem);
  border-color: color-mix(in srgb, var(--jv-gold) 62%, var(--jv-border));
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 0% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 14%, transparent),
      transparent 62%
    ),
    linear-gradient(
      166deg,
      color-mix(in srgb, var(--jv-surface) 94%, var(--jv-paper-1)),
      color-mix(in srgb, var(--jv-surface) 92%, var(--jv-lacquer))
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 22%, transparent),
    inset 0 0 24px color-mix(in srgb, var(--jv-lacquer) 22%, transparent),
    var(--jv-shadow);
}
.hero-texto h1 {
  margin: 0.35rem 0 0.7rem;
  font-size: clamp(2rem, 1.35rem + 2.6vw, 3.25rem);
  line-height: 1.04;
  letter-spacing: 0.005em;
}
.hero-descripcion {
  max-width: 46ch;
  color: var(--jv-text-soft);
  font-size: 1.06rem;
}
.hero-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.1rem;
}
.hero-acciones .boton {
  flex: 0 1 auto;
}
.continuar {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.1rem;
  text-align: left;
}
.continuar small {
  color: var(--jv-text-soft);
  font-weight: 400;
  font-size: 0.78rem;
}
.hero-variante {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 1rem;
}
.hero-indicadores {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 1.25rem 0 0;
  padding: 0;
  list-style: none;
}
.hero-indicador {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
  padding: 0.55rem 0.35rem;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-surface-2) 74%, transparent);
  text-align: center;
}
.hero-indicador-cifra {
  color: var(--jv-gold);
  font-family: var(--jv-font-title);
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1;
}
.hero-indicador-etiqueta {
  color: var(--jv-text-soft);
  font-size: 0.72rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.hero-composicion {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 0.72fr) minmax(0, 2.1fr) minmax(0, 0.72fr);
  grid-template-areas: "humano tablero rival";
  align-items: center;
  gap: clamp(0.45rem, 1.2vw, 0.9rem);
  min-width: 0;
}
.hero-personaje {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.35rem;
  min-width: 0;
  padding: clamp(0.45rem, 1vw, 0.75rem) clamp(0.25rem, 0.8vw, 0.55rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 66%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.1), transparent 60%),
    linear-gradient(
      165deg,
      var(--jv-jade-panel-1) 0%,
      var(--jv-jade-panel-2) 52%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 20px rgba(0, 0, 0, 0.28),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
  text-align: center;
}
.hero-personaje-humano {
  grid-area: humano;
}
.hero-personaje-rival {
  grid-area: rival;
}
.hero-personaje .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-size: 0.6rem;
  letter-spacing: 0.12em;
}
.hero-retrato-marco {
  display: block;
  overflow: hidden;
  border-radius: var(--jv-radius-m);
  box-shadow: 0 8px 16px -10px rgba(0, 0, 0, 0.7);
}
.hero-retrato {
  display: block;
  width: clamp(72px, 7.4vw, 108px);
  height: auto;
  aspect-ratio: 434 / 362;
  border-radius: var(--jv-radius-m);
  object-fit: cover;
}
.hero-personaje-nombre {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-title);
  font-size: clamp(0.76rem, 1vw, 0.96rem);
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
}
.hero-personaje-nivel {
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.66rem;
  line-height: 1.2;
}
.hero-tablero {
  grid-area: tablero;
  min-width: 0;
  margin: 0;
  padding: clamp(0.55rem, 1.5vw, 0.95rem);
  border-color: color-mix(in srgb, var(--jv-gold) 64%, var(--jv-border));
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 16%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--jv-surface) 94%, transparent);
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 22%, transparent),
    var(--jv-shadow);
}
.hero-tablero :deep(.tablero) {
  width: 100%;
  max-width: 520px;
  margin-inline: auto;
}
.hero-tablero figcaption {
  margin-top: 0.55rem;
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.8rem;
  text-align: center;
}
.separador-ornamental {
  display: flex;
  justify-content: center;
  margin: clamp(0.8rem, 2.2vw, 1.4rem) auto;
  padding-inline: 1rem;
  pointer-events: none;
}
.separador-ornamental img {
  display: block;
  width: min(256px, 76%);
  height: auto;
  opacity: 0.86;
}

.rejilla-modos {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.7rem;
  margin-top: 0.65rem;
}
.tarjeta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  min-width: 0;
  padding: 0.78rem 0.85rem;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface);
  color: var(--jv-text);
  text-align: left;
  box-shadow: var(--jv-shadow-soft);
}
.tarjeta.modo:hover,
.tarjeta.modo.seleccionado {
  border-color: var(--jv-gold);
  background: color-mix(in srgb, var(--jv-surface-2) 88%, var(--jv-accent-jade));
}
.modo-nombre {
  font-family: var(--jv-font-title);
  font-weight: 700;
  font-size: 1rem;
}
.modo-desc {
  color: var(--jv-text-soft);
  font-size: 0.84rem;
  line-height: 1.35;
}
.como-jugar {
  margin-top: 0.9rem;
  padding: 1rem 1.15rem;
}
.como-jugar-titulo {
  margin: 0 0 0.35rem;
  font-size: 1.05rem;
}
.como-jugar ol {
  margin: 0;
  padding-left: 1.25rem;
  color: var(--jv-text-soft);
}
.como-jugar li {
  margin-block: 0.25rem;
}

.protagonistas-rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 1rem;
  margin-top: 0.75rem;
}
.protagonistas-panel {
  display: flex;
  flex-direction: column;
  padding: 1.1rem;
  color: var(--jv-jade-panel-text);
  border-color: color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.1), transparent 60%),
    linear-gradient(
      165deg,
      var(--jv-jade-panel-1) 0%,
      var(--jv-jade-panel-2) 52%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 24px rgba(0, 0, 0, 0.3),
    var(--jv-shadow-soft);
}
.protagonistas-panel h3 {
  margin: 0;
  color: var(--jv-jade-panel-text);
}
.protagonistas-desc {
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.94rem;
}
.protagonistas-lista {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.55rem;
  margin-top: 0.8rem;
}
.protagonista {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  min-width: 0;
  padding: 0.5rem 0.35rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 46%, var(--jv-jade-panel-3));
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-jade-panel-3) 58%, transparent);
  color: var(--jv-jade-panel-text);
  text-align: center;
}
.protagonista:hover {
  border-color: var(--jv-gold-bright);
}
.protagonista.seleccionado {
  border-color: var(--jv-gold-bright);
  background: color-mix(in srgb, var(--jv-jade-panel-1) 68%, var(--jv-lacquer));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 42%, transparent),
    0 6px 14px -10px rgba(0, 0, 0, 0.8);
}
.protagonista-retrato {
  width: 100%;
  max-width: 108px;
  height: auto;
  aspect-ratio: 434 / 362;
  border-radius: var(--jv-radius-m);
  box-shadow: 0 6px 14px -10px rgba(0, 0, 0, 0.8);
  object-fit: cover;
}
.protagonista-nombre {
  font-family: var(--jv-font-title);
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--jv-jade-panel-text);
}
.protagonista-desc,
.protagonista-nivel {
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.72rem;
  line-height: 1.25;
}
.protagonista-distintivo {
  position: absolute;
  top: 0.25rem;
  right: 0.35rem;
  color: var(--jv-jade-panel-text);
  font-size: 0.7rem;
}
.protagonistas-pie {
  display: flex;
  justify-content: flex-end;
  margin-top: auto;
  padding-top: 0.85rem;
}
.protagonistas-pie .boton {
  border-color: color-mix(in srgb, var(--jv-gold) 58%, var(--jv-jade-panel-1));
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.1), rgba(0, 0, 0, 0.16));
  color: var(--jv-jade-panel-text);
}
.protagonistas-pie .boton:hover:not(:disabled) {
  border-color: var(--jv-gold-bright);
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.18), rgba(0, 0, 0, 0.1));
  color: var(--jv-paper-1);
}

.inicio-academia {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1rem, 3vw, 2rem);
  align-items: center;
  padding: clamp(1rem, 2.5vw, 1.8rem);
  color: var(--jv-jade-panel-text);
  border-color: color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 52%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 28px rgba(0, 0, 0, 0.32),
    var(--jv-shadow-soft);
}
.inicio-academia-escena {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: var(--jv-escena-biblioteca) center / cover no-repeat;
  opacity: 0.4;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 24%, #000 66%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 24%, #000 66%, transparent 100%);
}
.inicio-academia::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse at 22% 18%,
      color-mix(in srgb, var(--jv-gold-bright) 14%, transparent),
      transparent 58%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--jv-jade-panel-3) 28%, transparent),
      color-mix(in srgb, var(--jv-jade-panel-3) 68%, transparent)
    );
}
.inicio-academia-texto,
.inicio-tratados {
  position: relative;
  z-index: 1;
  min-width: 0;
}
.inicio-academia .etiqueta {
  color: var(--jv-jade-panel-text);
}
.inicio-academia h2 {
  color: var(--jv-jade-panel-text);
}
.inicio-academia-desc {
  color: var(--jv-jade-panel-text-soft);
  max-width: 44ch;
}
.inicio-tratados {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.6rem;
}
.inicio-tratado {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.3rem;
  min-width: 0;
  padding: 0.35rem 0.35rem 0.5rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 38%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-jade-panel-3) 46%, transparent);
  text-align: center;
}
.inicio-tratado img {
  width: 100%;
  height: auto;
  border-radius: var(--jv-radius-s);
  box-shadow: var(--jv-shadow-soft);
}
.inicio-tratado-numero {
  margin-top: 0.25rem;
  color: var(--jv-jade-panel-text);
}
.inicio-tratado-titulo {
  margin: 0;
  font-family: var(--jv-font-title);
  font-size: 0.82rem;
  line-height: 1.25;
  color: var(--jv-jade-panel-text);
}

.inicio-honores {
  display: block;
}
.inicio-honores :deep(.vitrina) {
  width: 100%;
  max-width: none;
  margin-inline: 0;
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
  gap: 0.75rem;
}
.inicio-honores-contador {
  margin: 0;
  color: var(--jv-text-soft);
  font-size: 0.9rem;
}

.vista-configuracion {
  position: relative;
  isolation: isolate;
  padding-block: clamp(1rem, 2.4vw, 2rem) clamp(2rem, 4vw, 3rem);
  min-width: 0;
  color: var(--jv-text);
}
.vista-configuracion-escena {
  position: absolute;
  inset: -1.5rem 0 auto 0;
  z-index: -1;
  height: min(62svh, 600px);
  pointer-events: none;
  background: var(--jv-escena-honores) center top / cover no-repeat;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 56%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 56%, transparent 100%);
}
.vista-configuracion-escena::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, var(--jv-bg) 8%, transparent) 52%,
    var(--jv-bg) 100%
  );
}
.vista-configuracion *,
.vista-configuracion *::before,
.vista-configuracion *::after {
  min-width: 0;
}
.vista-cabecera {
  display: grid;
  gap: 0.55rem;
  margin-bottom: clamp(1rem, 2.2vw, 1.6rem);
  padding: clamp(1rem, 2.6vw, 1.8rem);
  border-color: color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 54%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal;
  color: var(--jv-jade-panel-text);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 28px rgba(0, 0, 0, 0.32),
    var(--jv-shadow-soft);
}
.vista-cabecera .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
}
.vista-cabecera h1 {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-title);
  font-size: clamp(1.75rem, 4vw, 2.75rem);
  line-height: 1.15;
}
.vista-cabecera p:not(.etiqueta) {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-style: italic;
}

.vista-juego {
  position: relative;
  isolation: isolate;
  padding-block: 0.65rem 2.5rem;
}

.arena {
  position: relative;
}
.arena-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.55rem 1.2rem;
  margin-bottom: 0.9rem;
  padding: 0.65rem 0.95rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 55%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background: color-mix(in srgb, var(--jv-bg) 92%, transparent);
  box-shadow: var(--jv-shadow-soft);
  backdrop-filter: blur(7px);
}
.arena-titulo h1 {
  margin: 0.1rem 0 0;
  font-size: clamp(1.55rem, 2.8vw, 2.2rem);
  line-height: 1.08;
}
.arena-titulo .etiqueta {
  margin: 0;
}
.arena-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.arena-disposicion {
  display: grid;
  grid-template-columns: minmax(190px, 232px) minmax(0, 580px) minmax(190px, 232px);
  justify-content: center;
  align-items: start;
  gap: clamp(0.75rem, 1.5vw, 1.15rem);
}
.arena-columna {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
}
.panel-jugador.panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.95rem 0.8rem;
  color: var(--jv-jade-panel-text);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.05), transparent 58%),
    linear-gradient(
      165deg,
      var(--jv-jade-panel-1) 0%,
      var(--jv-jade-panel-2) 52%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 32%, transparent),
    inset 0 0 24px rgba(0, 0, 0, 0.3),
    0 18px 42px -28px rgba(0, 0, 0, 0.78);
  text-align: center;
}
.panel-jugador .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-gold);
  font-size: 0.68rem;
  letter-spacing: 0.16em;
}
.retrato-marco {
  overflow: hidden;
  border-radius: var(--jv-radius-m);
  box-shadow: 0 9px 18px -12px rgba(0, 0, 0, 0.7);
}
.panel-jugador .retrato {
  display: block;
  width: clamp(124px, 11vw, 168px);
  height: auto;
  aspect-ratio: 434 / 362;
  border-radius: var(--jv-radius-m);
  object-fit: cover;
}
.jugador-nombre {
  margin: 0.15rem 0 0;
  color: var(--jv-jade-panel-text);
  font-size: clamp(1rem, 1.3vw, 1.15rem);
  line-height: 1.15;
}
.estado {
  margin: 0;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-title);
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.25;
}
.jugador-datos {
  display: grid;
  gap: 0.2rem;
  width: 100%;
  margin: 0.45rem 0 0;
}
.jugador-datos > div {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.22rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 42%, transparent);
  font-size: 0.8rem;
}
.jugador-datos dt {
  color: var(--jv-jade-panel-text-soft);
}
.jugador-datos dd {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-mono);
}
.capturas {
  width: 100%;
  padding-top: 0.45rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 42%, transparent);
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.78rem;
  text-align: left;
  overflow-wrap: anywhere;
}
.capturas .etiqueta {
  color: var(--jv-jade-panel-gold);
}
.capturas p {
  margin: 0.15rem 0;
}
.acciones-titulo {
  margin: 0.45rem 0 0;
  font-size: 0.68rem;
}
.juego-acciones {
  display: grid;
  gap: 0.35rem;
  width: 100%;
}
.juego-acciones .boton {
  width: 100%;
  min-height: 40px;
  padding: 0.4rem 0.65rem;
  border-color: color-mix(in srgb, var(--jv-gold) 58%, var(--jv-jade-panel-1));
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.1), rgba(0, 0, 0, 0.16));
  color: var(--jv-jade-panel-text);
  font-size: 0.84rem;
}
.juego-acciones .boton:hover:not(:disabled) {
  border-color: var(--jv-gold-bright);
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.18), rgba(0, 0, 0, 0.1));
  color: var(--jv-paper-1);
}
.juego-acciones .boton.primario {
  background: linear-gradient(180deg, var(--jv-gold-bright), var(--jv-gold) 55%, var(--jv-gold-deep));
  color: var(--jv-gold-ink);
}

.mesa-juego {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  justify-items: stretch;
}
.mesa-tablero {
  padding: clamp(0.4rem, 1vw, 0.75rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 58%, var(--jv-border));
  border-radius: var(--jv-radius-xl);
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 18%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--jv-surface) 92%, transparent);
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 24%, transparent),
    var(--jv-shadow);
}
.mesa-tablero :deep(.tablero) {
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
}
.estado-turno {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  padding: 0.45rem 0.75rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 52%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-bg) 92%, transparent);
  box-shadow: var(--jv-shadow-soft);
  backdrop-filter: blur(6px);
  font-family: var(--jv-font-title);
  font-weight: 700;
}
.estado-punto {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--jv-ivory);
  border: 2px solid var(--jv-lacquer);
}
.turno-negras .estado-punto {
  background: var(--jv-lacquer);
  border-color: var(--jv-gold);
}
.aviso-jaque {
  border-color: var(--jv-accent-cinnabar);
  color: var(--jv-accent-cinnabar);
  font-weight: 700;
}
.calculando {
  border-color: var(--jv-gold);
  color: var(--jv-gold);
}
.error-ia {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  margin: 0;
  padding: 0.6rem 0.8rem;
  border-color: color-mix(in srgb, var(--jv-accent-cinnabar) 60%, var(--jv-border));
  color: var(--jv-text);
  font-size: 0.9rem;
}
.mensaje-ayuda {
  width: 100%;
  margin: 0;
  padding: 0.55rem 0.8rem;
  border-color: color-mix(in srgb, var(--jv-accent-jade) 50%, var(--jv-border));
  color: var(--jv-text);
  font-size: 0.9rem;
  text-align: center;
}
.serie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.35rem 0.9rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  font-size: 0.86rem;
}
.vitrina-arena {
  width: 100%;
  max-width: 100%;
  margin: 0.15rem 0 0;
}
.juego-historial {
  padding: 0.7rem 0.8rem;
}
.juego-historial h2 {
  margin: 0 0 0.35rem;
}
.juego-historial p {
  margin: 0;
  color: var(--jv-text-soft);
  font-size: 0.84rem;
}
.historial-lista {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.16rem;
  max-height: 190px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  font-family: var(--jv-font-mono);
  font-size: 0.84rem;
}
.historial-lista li {
  display: flex;
  gap: 0.45rem;
}
.historial-numero {
  color: var(--jv-text-tenue);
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
.dialogo:focus {
  outline: none;
}
.dialogo:focus-visible {
  outline: 3px solid var(--jv-focus);
  outline-offset: 3px;
}
.dialogo h2 {
  margin: 0;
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

.pie {
  position: relative;
  margin-top: auto;
  overflow: hidden;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 68%, var(--jv-border));
  background: linear-gradient(180deg, var(--jv-bg-2), var(--jv-wood-deep));
  color: var(--jv-ivory);
}
.pie-arte {
  display: block;
  width: 100%;
  height: clamp(150px, 22vw, 240px);
  object-fit: cover;
  object-position: center 62%;
  opacity: 0.94;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 16%, #000 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 16%, #000 100%);
}
.pie-texto {
  position: absolute;
  inset: auto 0 0;
  padding: 0.7rem 1rem;
  background: linear-gradient(
    180deg,
    transparent,
    color-mix(in srgb, var(--jv-wood-deep) 82%, transparent) 55%,
    color-mix(in srgb, var(--jv-wood-deep) 92%, transparent)
  );
  color: var(--jv-paper-1);
  text-align: center;
  font-size: 0.82rem;
}
.pie-marca {
  color: color-mix(in srgb, var(--jv-gold-bright) 25%, var(--jv-paper-1));
  font-family: var(--jv-font-title);
  font-weight: 700;
  letter-spacing: 0.06em;
}

@media (max-width: 1000px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
  }
  .hero-composicion {
    max-width: 720px;
    margin-inline: auto;
  }
  .rejilla-modos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .protagonistas-rejilla,
  .inicio-academia {
    grid-template-columns: minmax(0, 1fr);
  }
  .arena-disposicion {
    grid-template-columns: minmax(0, 1fr);
  }
  .mesa-juego {
    order: -1;
  }
  .arena-columna {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }
  .panel-jugador.panel {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    text-align: left;
    column-gap: 0.8rem;
  }
  .panel-jugador .retrato-marco {
    grid-row: span 3;
  }
  .panel-jugador .estado,
  .jugador-datos,
  .capturas,
  .juego-acciones,
  .acciones-titulo {
    grid-column: 2;
  }
  .juego-acciones {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .juego-acciones .boton:first-child:nth-last-child(1),
  .juego-acciones .boton:first-child:nth-last-child(2),
  .juego-acciones .boton:first-child:nth-last-child(3) {
    grid-column: 1 / -1;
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
    gap: 1px;
    padding: 0.32rem 0.2rem;
    font-size: 0.68rem;
  }
  .nav-boton .icono {
    width: 16px;
    height: 16px;
  }
}

@media (max-width: 720px) {
  .hero-composicion {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas:
      "tablero tablero"
      "humano rival";
    align-items: stretch;
  }
  .hero-retrato {
    width: 86px;
    height: auto;
  }
  .hero-personaje {
    padding: 0.5rem 0.3rem;
  }
}

@media (max-width: 640px) {
  .marca-cartela {
    width: min(330px, 76vw);
  }
  .cabecera-acciones .boton-icono {
    width: 40px;
    height: 40px;
  }
  .navegacion-interior {
    flex-wrap: wrap;
    justify-content: center;
  }
  .nav-boton {
    flex: 0 1 auto;
    padding: 0.35rem 0.4rem;
    font-size: 0.84rem;
  }
  .arena-cabecera {
    padding: 0.55rem 0.7rem;
  }
  .hero-indicadores {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .rejilla-modos,
  .protagonistas-lista,
  .inicio-tratados {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .protagonistas-lista {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .inicio-tratados {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .panel-jugador.panel {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .juego-acciones {
    grid-template-columns: minmax(0, 1fr);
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
}
</style>
