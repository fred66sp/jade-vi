<script lang="ts">
/**
 * Preparación de partida de Jade VI: orquesta opciones, elenco y previa, y
 * reenvía los cambios de preferencias, el arranque y las fichas.
 */
import { defineComponent, type PropType } from "vue";
import type { Preferencias } from "../../persistencia/index.ts";
import type { FichaReferencia } from "../fichas.ts";
import ElencoPartida from "./ElencoPartida.vue";
import PreferenciasPartida from "./PreferenciasPartida.vue";
import PreviaPartida from "./PreviaPartida.vue";

export default defineComponent({
  name: "PreparacionPartida",
  components: { ElencoPartida, PreferenciasPartida, PreviaPartida },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    cambiar: (cambio: Partial<Preferencias>): boolean =>
      typeof cambio === "object" && cambio !== null && Object.keys(cambio).length > 0,
    empezar: (): boolean => true,
    "abrir-ficha": (ficha: FichaReferencia): boolean =>
      (ficha.tipo === "personaje" || ficha.tipo === "rival") && typeof ficha.id === "string",
  },
});
</script>

<template>
  <div class="preparacion">
    <PreferenciasPartida :preferencias="preferencias" @cambiar="$emit('cambiar', $event)">
      <ElencoPartida :preferencias="preferencias" @abrir-ficha="$emit('abrir-ficha', $event)" />
    </PreferenciasPartida>
    <PreviaPartida
      :preferencias="preferencias"
      @empezar="$emit('empezar')"
      @abrir-ficha="$emit('abrir-ficha', $event)"
    />
  </div>
</template>

<style scoped src="../estilos/preparacion-base.css"></style>
