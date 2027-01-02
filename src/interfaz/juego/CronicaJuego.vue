<script lang="ts">
/** Crónica de la partida: lista de jugadas con bando, notación y autoscroll. */
import { defineComponent, type PropType } from "vue";
import type { Bando, Movimiento } from "../../motor/index.ts";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import { notacionMovimiento } from "../formato.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "CronicaJuego",
  components: { SeparadorOrnamental },
  props: {
    historial: {
      type: Array as PropType<readonly Movimiento[]>,
      required: true,
    },
  },
  computed: {
    movimientos(): { indice: number; notacion: string; bando: Bando; esUltima: boolean }[] {
      return this.historial.map((movimiento, indice) => ({
        indice: indice + 1,
        notacion: notacionMovimiento(movimiento),
        bando: indice % 2 === 0 ? "blancas" : "negras",
        esUltima: indice === this.historial.length - 1,
      }));
    },
  },
  watch: {
    historial: {
      flush: "post",
      handler(): void {
        this.desplazarHistorial();
      },
    },
  },
  mounted() {
    this.desplazarHistorial();
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    nombreBando(bando: Bando): string {
      return t(bando === "blancas" ? "juego.blancas" : "juego.negras");
    },
    desplazarHistorial(): void {
      void this.$nextTick().then(() => {
        const lista = this.$refs.historialLista as HTMLOListElement | null | undefined;
        if (lista) lista.scrollTop = lista.scrollHeight;
      });
    },
  },
});
</script>

<template>
  <section class="juego-historial panel" aria-labelledby="titulo-historial">
    <header class="cronica-cabecera">
      <h2 id="titulo-historial" class="cronica-titulo">{{ texto("juego.cronica") }}</h2>
      <SeparadorOrnamental class="cronica-ornamento" />
    </header>
    <div v-if="movimientos.length === 0" class="cronica-vacia">
      <span class="cronica-vacia-marca" aria-hidden="true">◆</span>
      <p>{{ texto("juego.historialVacio") }}</p>
    </div>
    <ol v-else ref="historialLista" class="historial-lista">
      <li
        v-for="movimiento in movimientos"
        :key="movimiento.indice"
        class="historial-fila"
        :class="[`historial-${movimiento.bando}`, { 'historial-ultima': movimiento.esUltima }]"
      >
        <span class="historial-numero">{{ movimiento.indice }}.</span>
        <span class="historial-marca" :class="`historial-marca-${movimiento.bando}`" aria-hidden="true" />
        <span class="historial-notacion">{{ movimiento.notacion }}</span>
        <span class="sr-only">{{ nombreBando(movimiento.bando) }}</span>
        <span v-if="movimiento.esUltima" class="sr-only">
          {{ texto("juego.ultimaJugada") }}
        </span>
      </li>
    </ol>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/juego-cronica.css"></style>
