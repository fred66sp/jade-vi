<script lang="ts">
/** Cabecera interior común de Jade VI: medallón temático, título y descripción. */
import { defineComponent } from "vue";

export default defineComponent({
  name: "CabeceraSeccion",
  props: {
    idTitulo: { type: String, required: true },
    titulo: { type: String, required: true },
    descripcion: { type: String, default: "" },
    medallon: { type: String, required: true },
  },
});
</script>

<template>
  <header class="cabecera-seccion panel">
    <img
      class="cabecera-seccion-medallon"
      :src="medallon"
      alt=""
      aria-hidden="true"
      width="128"
      height="128"
      decoding="async"
    >
    <div class="cabecera-seccion-texto">
      <h1 :id="idTitulo" class="cabecera-seccion-titulo">{{ titulo }}</h1>
      <p v-if="descripcion" class="cabecera-seccion-descripcion">{{ descripcion }}</p>
    </div>
  </header>
</template>

<style scoped>
.cabecera-seccion {
  display: flex;
  align-items: center;
  gap: clamp(0.7rem, 1.4vw, 1rem);
  width: 100%;
  min-height: 104px;
  padding: clamp(0.65rem, 1.2vw, 0.85rem) clamp(0.85rem, 1.8vw, 1.25rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 54%,
      var(--jv-jade-panel-3) 100%
    ),
    var(--jv-textura-jade) center / 190px repeat;
  background-blend-mode: soft-light, normal, soft-light;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 20px rgba(0, 0, 0, 0.28),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
}

.cabecera-seccion-medallon {
  flex: none;
  width: clamp(56px, 5.4vw, 76px);
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
}

.cabecera-seccion-texto {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
}

.cabecera-seccion-titulo {
  margin: 0;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-display);
  font-size: clamp(1.35rem, 2.2vw, 1.85rem);
  line-height: 1.4;
  -webkit-text-fill-color: transparent;
}

.cabecera-seccion-descripcion {
  margin: 0.15rem 0 0;
  max-width: 72ch;
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font);
  font-size: 0.95rem;
  line-height: 1.5;
}

@media (max-width: 640px) {
  .cabecera-seccion {
    min-height: 0;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.6rem 0.75rem;
  }

  .cabecera-seccion-medallon {
    width: 52px;
  }

  .cabecera-seccion-titulo {
    font-size: clamp(1.2rem, 5.5vw, 1.45rem);
  }

  .cabecera-seccion-descripcion {
    font-size: 0.9rem;
  }
}
</style>
