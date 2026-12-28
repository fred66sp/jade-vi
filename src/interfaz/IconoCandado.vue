<script lang="ts">
/** Candado de los logros y medallas bloqueados. */
import { defineComponent } from "vue";

export default defineComponent({
  name: "IconoCandado",
});
</script>

<template>
  <svg class="candado" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path class="candado-arco" d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
    <rect class="candado-cuerpo" x="6" y="10" width="12" height="10" rx="2" />
    <circle class="candado-hoja" cx="12" cy="14.4" r="1.5" />
    <path class="candado-garganta" d="M12 15.2v2.6" />
  </svg>
</template>

<style scoped>
.candado-arco {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 2.2;
}
.candado-cuerpo {
  fill: currentColor;
}
.candado-hoja {
  fill: var(--jv-surface);
}
.candado-garganta {
  fill: none;
  stroke: var(--jv-surface);
  stroke-linecap: round;
  stroke-width: 1.6;
}
</style>
