<script lang="ts">
/**
 * Vista Juego: presentación del duelo, barra de estado, crónica, acciones y
 * vitrina. Recibe el estado de la partida y emite las acciones a la raíz.
 */
import { defineComponent, type PropType } from "vue";
import {
  esTurnoHumano,
  esTurnoMaquina,
  type Partida,
  type PersonajeHumano,
  partidaTerminada,
  type Resultado,
  resultadoPartida,
  resultadoSerie,
  type Serie,
  serieTerminada,
} from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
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
import type { Logro } from "../../progresion/index.ts";
import { imagenPieza, RETRATO_MEDALLON_PERSONAJE, RETRATO_MEDALLON_RIVAL } from "../arte.ts";
import { nombreNivel, nombrePersonaje, nombreRival } from "../comun/etiquetas.ts";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import { formatearDuracion, nombrePieza } from "../formato.ts";
import VitrinaLogros, { type LogroVitrina } from "../progreso/VitrinaLogros.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";
import AccionesJuego from "./AccionesJuego.vue";
import BandejaCapturas from "./BandejaCapturas.vue";
import CronicaJuego from "./CronicaJuego.vue";
import PanelJugador from "./PanelJugador.vue";
import TableroAjedrez from "./TableroAjedrez.vue";

interface CapturaVista {
  readonly clave: string;
  readonly imagen: string;
  readonly etiqueta: string;
  readonly cantidad: number;
}

const CLAVES_ESTADO_RESULTADO: Readonly<Record<Resultado, ClaveTexto>> = {
  victoria: "juego.victoria",
  derrota: "juego.derrota",
  tablas: "juego.tablas",
};

export default defineComponent({
  name: "VistaJuego",
  components: {
    AccionesJuego,
    BandejaCapturas,
    CronicaJuego,
    PanelJugador,
    SeparadorOrnamental,
    TableroAjedrez,
    VitrinaLogros,
  },
  directives: { revelar: vRevelar },
  inheritAttrs: false,
  props: {
    partida: {
      type: Object as PropType<Partida | null>,
      default: null,
    },
    duracionMs: {
      type: Number,
      required: true,
    },
    bloqueadoTablero: {
      type: Boolean,
      required: true,
    },
    pensando: {
      type: Boolean,
      required: true,
    },
    pensandoSugerencia: {
      type: Boolean,
      required: true,
    },
    errorMaquina: {
      type: Boolean,
      required: true,
    },
    mensajeAyuda: {
      type: String,
      required: true,
    },
    sugerirDisponible: {
      type: Boolean,
      required: true,
    },
    avisoDisponible: {
      type: Boolean,
      required: true,
    },
    deshacerDisponible: {
      type: Boolean,
      required: true,
    },
    serie: {
      type: Object as PropType<Serie | null>,
      default: null,
    },
    resultadoAbierto: {
      type: Boolean,
      required: true,
    },
    celebracionVictoria: {
      type: Boolean,
      required: true,
    },
    logros: {
      type: Array as PropType<readonly LogroVitrina[]>,
      required: true,
    },
    desbloqueados: {
      type: Number,
      required: true,
    },
    resaltados: {
      type: Array as PropType<readonly Logro[]>,
      required: true,
    },
  },
  emits: {
    mover: (movimiento: Movimiento): boolean => movimiento !== undefined,
    "abrir-ficha-personaje": (personaje: PersonajeHumano): boolean => personaje !== undefined,
    "abrir-ficha-rival": (nivel: NivelIa): boolean => nivel !== undefined,
    "reintentar-maquina": (): boolean => true,
    sugerir: (): boolean => true,
    aviso: (): boolean => true,
    deshacer: (): boolean => true,
    "siguiente-ronda": (): boolean => true,
    "nueva-partida": (): boolean => true,
    abandonar: (): boolean => true,
  },
  computed: {
    orientacion(): Bando {
      return this.partida?.colorHumano === "negras" ? "negras" : "blancas";
    },
    ultimoMovimiento(): Movimiento | null {
      return this.partida?.estado.historial.at(-1) ?? null;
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
    bandoRival(): Bando {
      const colorHumano = this.partida?.colorHumano ?? "blancas";
      return colorHumano === "blancas" ? "negras" : "blancas";
    },
    retratoHumano(): string {
      const partida = this.partida;
      return partida ? RETRATO_MEDALLON_PERSONAJE[partida.personaje] : "";
    },
    retratoRivalActual(): string {
      const partida = this.partida;
      return partida ? RETRATO_MEDALLON_RIVAL[partida.nivel] : "";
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
      return this.partida ? this.nombreRival(this.partida.nivel) : "";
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
    mostrarOtraPartida(): boolean {
      const serie = this.serie;
      return serie !== null && serieTerminada(serie) && !this.resultadoAbierto;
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
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    nombreNivel,
    nombreRival,
    nombrePersonaje,
    nombreModo(modo: Partida["modo"]): string {
      return this.texto(`modo.${modo}` as ClaveTexto);
    },
    nombreVariante(variante: VarianteId): string {
      return VARIANTES[variante].nombre;
    },
    nombreBando(bando: Bando): string {
      return this.texto(bando === "blancas" ? "juego.blancas" : "juego.negras");
    },
    formatearDuracion(ms: number): string {
      return formatearDuracion(ms);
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
  },
});
</script>

<template>
  <section class="vista-juego" aria-labelledby="titulo-juego">
    <div class="vista-juego-escena escena-ambiental" aria-hidden="true" />
    <div class="contenedor">
      <div class="arena" v-bind="$attrs">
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
            <span class="arena-dato">{{ texto("juego.color") }}: {{ nombreBando(partida.colorHumano) }}</span>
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
              @abrir="$emit('abrir-ficha-personaje', partida.personaje)"
            />

            <BandejaCapturas
              v-if="partida"
              class="bandeja-desafiante"
              :titulo="texto('juego.capturasDesafiante')"
              :capturas="capturasVista.desafiante"
            />

            <CronicaJuego v-if="partida" :historial="partida.estado.historial" />
          </div>

          <div class="mesa-juego">
            <div class="estado-turno" :class="clasesEstadoTurno">
              <div class="estado-turno-zona estado-turno-tiempo">
                <span class="estado-turno-etiqueta">{{ texto("juego.tiempo") }}</span>
                <span class="estado-turno-valor">{{ formatearDuracion(duracionMs) }}</span>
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
              <button class="boton secundario" type="button" @click="$emit('reintentar-maquina')">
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
                @mover="$emit('mover', $event)"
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
              @abrir="$emit('abrir-ficha-rival', partida.nivel)"
            />

            <BandejaCapturas
              v-if="partida"
              class="bandeja-adversario"
              :titulo="texto('juego.capturasAdversario')"
              :capturas="capturasVista.adversario"
            />

            <AccionesJuego
              v-if="partida"
              :sugerir-disponible="sugerirDisponible"
              :aviso-disponible="avisoDisponible"
              :deshacer-disponible="deshacerDisponible"
              :mostrar-otra-partida="mostrarOtraPartida"
              @sugerir="$emit('sugerir')"
              @aviso="$emit('aviso')"
              @deshacer="$emit('deshacer')"
              @siguiente-ronda="$emit('siguiente-ronda')"
              @nueva-partida="$emit('nueva-partida')"
              @abandonar="$emit('abandonar')"
            />
          </div>
        </div>

        <div class="separador-ornamental separador-duelo" aria-hidden="true">
          <SeparadorOrnamental />
        </div>

        <VitrinaLogros
          v-if="partida"
          v-revelar
          class="vitrina-arena"
          :logros="logros"
          :desbloqueados="desbloqueados"
          :titulo="texto('inicio.vitrinaTitulo')"
          :subtitulo="texto('inicio.vitrinaSubtituloPersonaje', { personaje: nombreHumano })"
          :resaltados="resaltados"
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
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/juego-vista.css"></style>

<style scoped>
.mesa-tablero :deep(.tablero.tablero) {
  width: 100%;
  max-width: 690px;
  margin-inline: auto;
}
</style>
