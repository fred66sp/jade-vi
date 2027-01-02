<script lang="ts">
/** Condecoración de logro con su ilustración v2 y estado conseguido o bloqueado. */
import { defineComponent, type PropType } from "vue";
import type { Logro } from "../../progresion/index.ts";
import { imagenCondecoracion } from "../arte.ts";
import IconoCandado from "../comun/IconoCandado.vue";
import { t } from "../textos.ts";

export default defineComponent({
  name: "MedallaLogro",
  components: { IconoCandado },
  props: {
    logro: { type: String as PropType<Logro>, required: true },
    nombre: { type: String, required: true },
    descripcion: { type: String, required: true },
    desbloqueado: { type: Boolean, required: true },
    progresoTexto: { type: String, required: true },
  },
  computed: {
    imagen(): string {
      return imagenCondecoracion(this.logro, this.desbloqueado);
    },
    estado(): string {
      return t(this.desbloqueado ? "progreso.desbloqueado" : "progreso.bloqueado");
    },
  },
});
</script>

<template>
  <article class="medalla" :class="[desbloqueado ? 'desbloqueada' : 'bloqueada', `logro-${logro}`]">
    <div class="medalla-figura">
      <img
        class="medalla-imagen"
        :src="imagen"
        alt=""
        aria-hidden="true"
        draggable="false"
        width="128"
        height="128"
        loading="lazy"
        decoding="async"
      >
      <IconoCandado v-if="!desbloqueado" />
    </div>
    <div class="medalla-texto">
      <h3 class="medalla-nombre">{{ nombre }}</h3>
      <p class="medalla-descripcion">{{ descripcion }}</p>
      <p class="medalla-pie">
        <span class="medalla-estado">{{ estado }}</span>
        <span class="medalla-progreso">{{ progresoTexto }}</span>
      </p>
    </div>
  </article>
</template>

<style scoped>
.medalla {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  height: 100%;
  min-width: 0;
  padding: 16px 14px 14px;
  text-align: center;
  color: var(--jv-text);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--jv-gold) 14%, transparent), transparent 58%),
    linear-gradient(180deg, color-mix(in srgb, var(--jv-surface) 92%, var(--jv-gold)), var(--jv-surface));
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-l);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 7%, transparent);
}
.medalla.desbloqueada {
  border-color: color-mix(in srgb, var(--jv-gold) 64%, var(--jv-border));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold) 22%, transparent),
    inset 0 1px 0 color-mix(in srgb, #fff 10%, transparent),
    var(--jv-shadow-soft);
}
.medalla.bloqueada {
  color: var(--jv-text-soft);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--jv-border) 12%, transparent), transparent 58%),
    color-mix(in srgb, var(--jv-surface) 70%, var(--jv-bg));
  border-style: dashed;
  border-color: color-mix(in srgb, var(--jv-border-strong) 72%, var(--jv-border));
  box-shadow: none;
}
.medalla-figura {
  position: relative;
  flex: 0 0 auto;
  width: 96px;
  max-width: 100%;
  padding: 4px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--jv-surface-2) 60%, var(--jv-surface));
  border: 1px solid color-mix(in srgb, var(--jv-gold) 34%, var(--jv-border));
}
.medalla.bloqueada .medalla-figura {
  background: color-mix(in srgb, var(--jv-surface) 82%, var(--jv-bg));
  border-color: color-mix(in srgb, var(--jv-border) 70%, transparent);
}
.medalla-imagen {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1 / 1;
  object-fit: contain;
  border-radius: 50%;
}
.candado {
  position: absolute;
  top: 0;
  left: 0;
  width: 22px;
  height: 22px;
  box-sizing: border-box;
  padding: 3px;
  border: 1px solid var(--jv-border-strong);
  border-radius: 50%;
  color: var(--jv-text);
  background: color-mix(in srgb, var(--jv-surface) 88%, transparent);
}
.medalla-texto {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.medalla-nombre {
  margin: 0 0 2px;
  color: var(--jv-text);
  font-family: var(--jv-font-title);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1.25;
}
.medalla-descripcion {
  margin: 0 0 10px;
  color: var(--jv-text-soft);
  font-size: 14px;
  line-height: 1.48;
}
.medalla-pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  margin: auto 0 0;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--jv-gold) 32%, var(--jv-border));
  font-size: 12.5px;
}
.medalla.bloqueada .medalla-pie {
  border-top-color: color-mix(in srgb, var(--jv-border) 60%, transparent);
}
.medalla-estado {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--jv-accent-jade);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.medalla-estado::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 24%, transparent);
}
.bloqueada .medalla-nombre {
  color: var(--jv-text-soft);
}
.bloqueada .medalla-estado {
  color: var(--jv-text-tenue);
}
.bloqueada .medalla-estado::before {
  box-shadow: none;
  background: transparent;
  border: 1.5px solid currentColor;
}
.medalla-progreso {
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-variant-numeric: lining-nums tabular-nums;
}
</style>
