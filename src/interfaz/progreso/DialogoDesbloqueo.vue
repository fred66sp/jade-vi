<script lang="ts">
/** Diálogo modal de desbloqueo de condecoración. */
import { defineComponent } from "vue";
import { atraparFocoEnEvento } from "../control-foco.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "DialogoDesbloqueo",
  props: {
    nombre: { type: String, required: true },
    personaje: { type: String, required: true },
    descripcion: { type: String, required: true },
    imagen: { type: String, required: true },
  },
  emits: {
    cerrar: () => true,
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    alPulsarDialogo(evento: KeyboardEvent): void {
      atraparFocoEnEvento(evento);
    },
    enfocar(): void {
      const dialogo = this.$refs.dialogo;
      if (dialogo instanceof HTMLElement) dialogo.focus();
    },
  },
});
</script>

<template>
  <section
    ref="dialogo"
    class="dialogo desbloqueo panel"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-desbloqueo"
    tabindex="-1"
    @keydown.esc="$emit('cerrar')"
    @keydown="alPulsarDialogo"
  >
    <p class="etiqueta">{{ texto("desbloqueo.etiqueta") }}</p>
    <h2 id="titulo-desbloqueo">{{ nombre }}</h2>
    <p class="etiqueta desbloqueo-personaje">
      {{ texto("desbloqueo.personaje", { personaje }) }}
    </p>
    <img class="desbloqueo-medalla" :src="imagen" alt="" aria-hidden="true" width="128" height="128">
    <p>{{ descripcion }}</p>
    <p class="etiqueta">{{ texto("desbloqueo.distincion") }}</p>
    <button class="boton primario" type="button" @click="$emit('cerrar')">
      {{ texto("desbloqueo.continuar") }}
    </button>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/dialogos.css"></style>

<style scoped src="../estilos/dialogo-desbloqueo.css"></style>
