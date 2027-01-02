<script lang="ts">
/**
 * Taller de una lección: demostración guiada y práctica interactiva.
 */
import { defineComponent, nextTick, type PropType } from "vue";
import {
  aMovimiento,
  esJugadaCorrecta,
  estadoDemostracion,
  estadoEjercicio,
  type Leccion,
  solucionesValidas,
} from "../../academia/index.ts";
import { aplicarMovimiento, type EstadoPartida, type Movimiento } from "../../motor/index.ts";
import TableroAjedrez from "../juego/TableroAjedrez.vue";
import { type ClaveTexto, t } from "../textos.ts";

type Fase = "demostracion" | "practica";
type TipoMensaje = "info" | "acierto" | "error";

export default defineComponent({
  name: "TallerLeccion",
  components: { TableroAjedrez },
  props: {
    leccion: { type: Object as PropType<Leccion>, required: true },
  },
  data() {
    return {
      fase: "demostracion" as Fase,
      demoPaso: 0,
      demoEstado: null as EstadoPartida | null,
      demoUltimo: null as Movimiento | null,
      ejercicioEstado: null as EstadoPartida | null,
      ejercicioUltimo: null as Movimiento | null,
      resuelto: false,
      pistaVisible: false,
      mensaje: "",
      tipoMensaje: "info" as TipoMensaje,
    };
  },
  computed: {
    demoTotal(): number {
      return this.leccion.demostracion.pasos.length;
    },
    demoCompleta(): boolean {
      return this.demoTotal > 0 && this.demoPaso >= this.demoTotal;
    },
    demoTexto(): string {
      if (this.demoPaso === 0) return t("academia.demoInicio");
      return this.leccion.demostracion.pasos[this.demoPaso - 1]?.texto ?? t("academia.demoInicio");
    },
    etiquetaMensaje(): ClaveTexto {
      if (this.tipoMensaje === "acierto") return "academia.etiquetaAcierto";
      if (this.tipoMensaje === "error") return "academia.etiquetaError";
      return "academia.etiquetaInfo";
    },
  },
  created() {
    this.iniciarDemo();
    this.iniciarEjercicio();
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    cambiarFase(fase: Fase): void {
      this.fase = fase;
    },
    alPulsarFase(evento: KeyboardEvent): void {
      if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
      evento.preventDefault();
      const destino: Fase = this.fase === "demostracion" ? "practica" : "demostracion";
      this.fase = destino;
      const ref = destino === "demostracion" ? this.$refs.tabDemostracion : this.$refs.tabPractica;
      (ref as HTMLButtonElement | undefined)?.focus();
    },
    practicarLoAprendido(): void {
      this.fase = "practica";
      void nextTick().then(() => {
        (this.$refs.tabPractica as HTMLButtonElement | undefined)?.focus();
      });
    },
    // --- Demostración ---
    iniciarDemo(): void {
      this.irAPasoDemo(0);
    },
    irAPasoDemo(paso: number): void {
      const leccion = this.leccion;
      const inicial = estadoDemostracion(leccion.demostracion);
      if (inicial === null) return;
      const total = leccion.demostracion.pasos.length;
      const destino = Math.max(0, Math.min(total, Math.trunc(paso)));
      let estado = inicial;
      let ultimo: Movimiento | null = null;
      let aplicados = 0;
      for (let indice = 0; indice < destino; indice += 1) {
        const paso = leccion.demostracion.pasos[indice];
        if (!paso) break;
        const movimiento = aMovimiento(paso.jugada);
        if (movimiento === null) break;
        const resultado = aplicarMovimiento(estado, movimiento);
        if (!resultado.ok) break;
        estado = resultado.estado;
        ultimo = movimiento;
        aplicados += 1;
      }
      this.demoEstado = estado;
      this.demoPaso = aplicados;
      this.demoUltimo = ultimo;
    },
    avanzarDemo(): void {
      if (this.demoCompleta) {
        this.practicarLoAprendido();
        return;
      }
      this.irAPasoDemo(this.demoPaso + 1);
    },
    retrocederDemo(): void {
      this.irAPasoDemo(this.demoPaso - 1);
    },
    reiniciarDemo(): void {
      this.irAPasoDemo(0);
    },
    // --- Práctica ---
    iniciarEjercicio(): void {
      const leccion = this.leccion;
      this.ejercicioEstado = estadoEjercicio(leccion.ejercicio);
      this.ejercicioUltimo = null;
      this.resuelto = false;
      this.pistaVisible = false;
      this.mensaje = "";
      this.tipoMensaje = "info";
    },
    intentarJugada(movimiento: Movimiento): void {
      const leccion = this.leccion;
      if (this.resuelto || this.ejercicioEstado === null) return;
      if (!esJugadaCorrecta(leccion.ejercicio, movimiento)) {
        this.mensaje = t("academia.eligeOtra");
        this.tipoMensaje = "error";
        return;
      }
      const resultado = aplicarMovimiento(this.ejercicioEstado, movimiento);
      if (!resultado.ok) {
        this.mensaje = t("academia.eligeOtra");
        this.tipoMensaje = "error";
        return;
      }
      this.ejercicioEstado = resultado.estado;
      this.ejercicioUltimo = movimiento;
      this.resuelto = true;
      this.tipoMensaje = "acierto";
      this.mensaje = leccion.ejercicio.paso.textoAcierto;
    },
    mostrarPista(): void {
      if (this.resuelto) return;
      this.pistaVisible = true;
    },
    verSolucion(): void {
      const leccion = this.leccion;
      if (this.resuelto) return;
      const inicial = estadoEjercicio(leccion.ejercicio);
      if (inicial === null) return;
      const soluciones = solucionesValidas(inicial, leccion.ejercicio.paso.criterio);
      const movimiento = soluciones[0];
      if (movimiento === undefined) return;
      const resultado = aplicarMovimiento(inicial, movimiento);
      if (!resultado.ok) return;
      this.ejercicioEstado = resultado.estado;
      this.ejercicioUltimo = movimiento;
      this.resuelto = true;
      this.tipoMensaje = "info";
      this.mensaje = `${t("academia.solucionMostrada")} ${leccion.ejercicio.paso.textoAcierto}`;
    },
    reiniciarEjercicio(): void {
      this.iniciarEjercicio();
    },
  },
});
</script>

<template>
  <section class="taller panel" :aria-label="texto('academia.titulo')">
    <div
      class="fases"
      role="tablist"
      :aria-label="`${texto('academia.faseDemostracion')} · ${texto('academia.fasePractica')}`"
    >
      <button
        id="tab-demostracion"
        ref="tabDemostracion"
        type="button"
        role="tab"
        class="fase"
        :class="{ activa: fase === 'demostracion' }"
        :aria-selected="fase === 'demostracion'"
        aria-controls="panel-demostracion"
        :tabindex="fase === 'demostracion' ? 0 : -1"
        @click="cambiarFase('demostracion')"
        @keydown="alPulsarFase"
      >
        {{ texto("academia.faseDemostracion") }}
      </button>
      <button
        id="tab-practica"
        ref="tabPractica"
        type="button"
        role="tab"
        class="fase"
        :class="{ activa: fase === 'practica' }"
        :aria-selected="fase === 'practica'"
        aria-controls="panel-practica"
        :tabindex="fase === 'practica' ? 0 : -1"
        @click="cambiarFase('practica')"
        @keydown="alPulsarFase"
      >
        {{ texto("academia.fasePractica") }}
      </button>
    </div>

    <div class="tablero-zona">
      <TableroAjedrez
        v-if="fase === 'demostracion' && demoEstado"
        :estado="demoEstado"
        :ultimo-movimiento="demoUltimo"
        solo-lectura
        animar
      />
      <TableroAjedrez
        v-else-if="fase === 'practica' && ejercicioEstado"
        :estado="ejercicioEstado"
        :ultimo-movimiento="ejercicioUltimo"
        :deshabilitado="resuelto"
        @mover="intentarJugada"
      />
    </div>

    <div
      v-if="fase === 'demostracion'"
      id="panel-demostracion"
      role="tabpanel"
      aria-labelledby="tab-demostracion"
      class="fase-contenido"
    >
      <div class="fase-cabecera">
        <h2>{{ texto("academia.demostracion") }}</h2>
        <span class="paso">{{ texto("academia.paso", { n: demoPaso, total: demoTotal }) }}</span>
      </div>

      <fieldset class="segmentos" :aria-label="texto('academia.demoPasosIndicador')">
        <button
          v-for="n in demoTotal"
          :key="n"
          type="button"
          class="segmento"
          :class="{ completo: n <= demoPaso, actual: n === demoPaso }"
          :aria-current="n === demoPaso ? 'step' : undefined"
          :aria-label="texto('academia.verPaso', { n, total: demoTotal })"
          @click="irAPasoDemo(n)"
        >
          <span aria-hidden="true">{{ n }}</span>
        </button>
      </fieldset>

      <p class="demo-texto" role="status" aria-live="polite">{{ demoTexto }}</p>
      <div v-if="demoCompleta" class="demo-cierre">
        <span class="etiqueta demo-completa">{{ texto("academia.demoCompleta") }}</span>
        <p>{{ leccion.demostracion.cierre }}</p>
      </div>

      <div class="controles">
        <button
          class="boton secundario demo-anterior"
          type="button"
          :disabled="demoPaso === 0"
          @click="retrocederDemo"
        >
          {{ texto("academia.pasoAnterior") }}
        </button>
        <button class="boton primario demo-principal" type="button" @click="avanzarDemo">
          {{ demoCompleta ? texto("academia.practicarLoAprendido") : texto("academia.siguientePaso") }}
        </button>
        <button
          class="boton secundario demo-reiniciar"
          type="button"
          :disabled="demoPaso === 0"
          @click="reiniciarDemo"
        >
          {{ texto("academia.reiniciar") }}
        </button>
      </div>
    </div>

    <div v-else id="panel-practica" role="tabpanel" aria-labelledby="tab-practica" class="fase-contenido">
      <div class="fase-cabecera">
        <h2>{{ texto("academia.ejercicio") }}</h2>
      </div>
      <p class="enunciado">{{ leccion.ejercicio.paso.enunciado }}</p>
      <p v-if="mensaje" class="mensaje" :class="`mensaje-${tipoMensaje}`" role="status" aria-live="polite">
        <span class="mensaje-etiqueta etiqueta">{{ texto(etiquetaMensaje) }}</span>
        {{ mensaje }}
      </p>
      <p v-if="pistaVisible" class="pista" role="status" aria-live="polite">
        <span class="etiqueta">{{ texto("academia.pista") }}</span>
        {{ leccion.ejercicio.paso.pista }}
      </p>
      <p v-if="resuelto" class="conclusion">
        <span class="etiqueta">{{ texto("academia.conclusion") }}</span>
        {{ leccion.ejercicio.conclusion }}
      </p>
      <div class="controles">
        <button class="boton secundario" type="button" :disabled="resuelto" @click="mostrarPista">
          {{ texto("academia.pista") }}
        </button>
        <button class="boton primario" type="button" :disabled="resuelto" @click="verSolucion">
          {{ texto("academia.solucion") }}
        </button>
        <button class="boton secundario" type="button" @click="reiniciarEjercicio">
          {{ texto("academia.reiniciar") }}
        </button>
      </div>
      <p v-if="!resuelto" class="ayuda">{{ texto("academia.eligePieza") }}</p>
    </div>
  </section>
</template>

<style scoped src="../estilos/academia-comun.css"></style>

<style scoped src="../estilos/academia-taller.css"></style>

<style scoped>
.tablero-zona :deep(.tablero) {
  width: 100%;
  max-width: 480px;
  margin-inline: auto;
}
</style>
