<script lang="ts">
/** Diálogo modal de confirmación de acciones de partida. */
import { defineComponent } from "vue";
import { atraparFocoEnEvento } from "../control-foco.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "DialogoConfirmacion",
  props: {
    titulo: { type: String, required: true },
    textoNo: { type: String, required: true },
    textoSi: { type: String, required: true },
    claseSi: { type: String, required: true },
  },
  emits: {
    cancelar: () => true,
    confirmar: () => true,
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    alPulsarDialogo(evento: KeyboardEvent): void {
      atraparFocoEnEvento(evento);
    },
    enfocar(): void {
      const boton = this.$refs.cancelarConfirmacion;
      if (boton instanceof HTMLElement) boton.focus();
    },
  },
});
</script>

<template>
  <section
    class="dialogo confirmacion panel"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-confirmacion"
    tabindex="-1"
    @keydown.esc="$emit('cancelar')"
    @keydown="alPulsarDialogo"
  >
    <p class="dialogo-marca etiqueta">{{ texto("marca.nombre") }} · {{ texto("marca.lema") }}</p>
    <h2 id="titulo-confirmacion">{{ titulo }}</h2>
    <div class="dialogo-acciones">
      <button class="boton secundario" type="button" ref="cancelarConfirmacion" @click="$emit('cancelar')">
        {{ textoNo }}
      </button>
      <button class="boton" :class="claseSi" type="button" @click="$emit('confirmar')">
        {{ textoSi }}
      </button>
    </div>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/dialogos.css"></style>
