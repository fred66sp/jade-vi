<script lang="ts">
/** Separador ornamental del sistema visual, con la ruta pública de la base. */
import { defineComponent } from "vue";
import { rutaPublica } from "../arte.ts";

export default defineComponent({
  name: "SeparadorOrnamental",
  data() {
    return { src: rutaPublica("/art/jade-vi/ornamentos/separador.webp") };
  },
});
</script>

<template>
  <img :src="src" alt="" aria-hidden="true" width="256" height="34" loading="lazy" decoding="async">
</template>
