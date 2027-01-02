<script lang="ts">
/**
 * Pie de Jade VI con la marca, el lema y la nota de privacidad.
 */
import { defineComponent, type PropType } from "vue";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import { type ClaveTexto, t } from "../textos.ts";

type Vista = "inicio" | "configuracion" | "juego" | "progreso" | "academia";

export default defineComponent({
  name: "PieJade",
  components: { SeparadorOrnamental },
  props: {
    vista: {
      type: String as PropType<Vista>,
      required: true,
    },
    inert: {
      type: Boolean,
      default: false,
    },
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
  },
});
</script>

<template>
  <footer
    class="pie"
    :class="{
      'pie-inicio': vista === 'inicio',
      'pie-juego': vista === 'juego',
    }"
    :inert="inert ? 'true' : undefined"
  >
    <div class="pie-composicion">
      <figure class="pie-lado pie-izquierda" aria-hidden="true">
        <img
          src="/art/jade-vi/pie/izquierda.webp"
          alt=""
          width="600"
          height="533"
          loading="lazy"
          decoding="async"
        >
      </figure>
      <div class="pie-centro">
        <SeparadorOrnamental class="pie-ornamento" />
        <p class="pie-marca">{{ texto("marca.nombre") }}</p>
        <p class="pie-lema">{{ texto("pie.lema") }}</p>
        <SeparadorOrnamental class="pie-ornamento pie-ornamento-inferior" />
        <p class="pie-info">{{ texto("pie.info") }}</p>
      </div>
      <figure class="pie-lado pie-derecha" aria-hidden="true">
        <img
          src="/art/jade-vi/pie/derecha.webp"
          alt=""
          width="600"
          height="533"
          loading="lazy"
          decoding="async"
        >
      </figure>
    </div>
  </footer>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/pie.css"></style>
