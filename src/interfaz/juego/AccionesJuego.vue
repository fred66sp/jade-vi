<script lang="ts">
/** Panel de acciones de la partida: ayudas y gestión, sin lógica de sesión. */
import { defineComponent } from "vue";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "AccionesJuego",
  props: {
    sugerirDisponible: { type: Boolean, required: true },
    avisoDisponible: { type: Boolean, required: true },
    deshacerDisponible: { type: Boolean, required: true },
    mostrarOtraPartida: { type: Boolean, required: true },
  },
  emits: {
    sugerir: (): boolean => true,
    aviso: (): boolean => true,
    deshacer: (): boolean => true,
    "siguiente-ronda": (): boolean => true,
    "nueva-partida": (): boolean => true,
    abandonar: (): boolean => true,
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
  },
});
</script>

<template>
  <section class="acciones-panel" aria-labelledby="titulo-acciones">
    <h2 id="titulo-acciones" class="etiqueta acciones-titulo">{{ texto("juego.acciones") }}</h2>
    <div class="juego-acciones">
      <div class="acciones-grupo">
        <h3 class="etiqueta acciones-grupo-titulo">{{ texto("juego.ayudasJuego") }}</h3>
        <button
          class="boton accion-ayuda accion-jade"
          type="button"
          :disabled="!sugerirDisponible"
          @click="$emit('sugerir')"
        >
          <span>{{ texto("juego.sugerir") }}</span>
        </button>
        <button
          class="boton accion-ayuda accion-marfil"
          type="button"
          :disabled="!avisoDisponible"
          @click="$emit('aviso')"
        >
          <span>{{ texto("juego.aviso") }}</span>
        </button>
        <button
          class="boton accion-ayuda accion-jade"
          type="button"
          :disabled="!deshacerDisponible"
          @click="$emit('deshacer')"
        >
          <span>{{ texto("juego.deshacer") }}</span>
        </button>
      </div>
      <div class="acciones-grupo">
        <h3 class="etiqueta acciones-grupo-titulo">{{ texto("juego.gestionPartida") }}</h3>
        <button
          v-if="mostrarOtraPartida"
          class="boton primario accion-jade"
          type="button"
          @click="$emit('siguiente-ronda')"
        >
          <span>{{ texto("juego.otraPartida") }}</span>
        </button>
        <button class="boton accion-gestion accion-oscura" type="button" @click="$emit('nueva-partida')">
          <span>{{ texto("juego.nuevaPartida") }}</span>
        </button>
        <button class="boton accion-abandonar accion-cinabrio" type="button" @click="$emit('abandonar')">
          <span>{{ texto("juego.abandonar") }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/juego-acciones.css"></style>
