<script lang="ts">
/** Diálogo modal con el resultado de la partida y la serie. */
import { defineComponent, type PropType } from "vue";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import { atraparFocoEnEvento } from "../control-foco.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "DialogoResultado",
  components: { SeparadorOrnamental },
  props: {
    titulo: { type: String, required: true },
    texto: { type: String, required: true },
    motivo: { type: String, required: true },
    resultadoTipo: {
      type: [String, null] as unknown as PropType<string | null>,
      required: true,
    },
    serieTerminada: { type: String, required: true },
    serieAbierta: { type: Boolean, required: true },
  },
  emits: {
    "siguiente-ronda": () => true,
    empezar: () => true,
    cerrar: () => true,
  },
  methods: {
    t(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    alPulsarDialogo(evento: KeyboardEvent): void {
      atraparFocoEnEvento(evento);
    },
    enfocar(): void {
      const dialogo = this.$refs.dialogo;
      if (dialogo instanceof HTMLElement) dialogo.focus();
    },
    alPulsarPrincipal(): void {
      if (this.serieAbierta) this.$emit("siguiente-ronda");
      else this.$emit("empezar");
    },
  },
});
</script>

<template>
  <section
    ref="dialogo"
    class="dialogo resultado panel"
    :class="resultadoTipo ? `resultado-${resultadoTipo}` : undefined"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-resultado"
    tabindex="-1"
    @keydown.esc="$emit('cerrar')"
    @keydown="alPulsarDialogo"
  >
    <SeparadorOrnamental class="dialogo-ornamento" />
    <p class="dialogo-marca etiqueta">{{ t("marca.nombre") }} · {{ t("marca.lema") }}</p>
    <h2 id="titulo-resultado">{{ titulo }}</h2>
    <p class="resultado-texto">{{ texto }}</p>
    <p v-if="motivo" class="chip resultado-motivo">
      {{ t("resultado.motivo", { motivo }) }}
    </p>
    <p v-if="serieTerminada" class="serie-resultado">{{ serieTerminada }}</p>
    <div class="dialogo-acciones">
      <button class="boton primario" type="button" @click="alPulsarPrincipal">
        {{ t(serieAbierta ? "juego.siguienteRonda" : "juego.otraPartida") }}
      </button>
      <button class="boton secundario" type="button" @click="$emit('cerrar')">
        {{ t("resultado.cerrar") }}
      </button>
    </div>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/dialogos.css"></style>

<style scoped src="../estilos/dialogo-resultado.css"></style>
