<script lang="ts">
/** Condecoración de logro con ilustración original de Jade VI. */
import { defineComponent, type PropType } from "vue";
import type { Logro } from "../progresion/index.ts";
import { t } from "./textos.ts";

export type FormaMedalla = "rey" | "caballo" | "torre" | "alfil" | "dama" | "peon" | "loto" | "montana";

export const IMAGEN_MEDALLA: Readonly<Record<FormaMedalla, string>> = {
  rey: "/art/jade-vi/medalla-primera-victoria.webp",
  caballo: "/art/jade-vi/medalla-racha-tres.webp",
  torre: "/art/jade-vi/medalla-victoria-facil.webp",
  alfil: "/art/jade-vi/medalla-victoria-dificil.webp",
  dama: "/art/jade-vi/medalla-victoria-experto.webp",
  peon: "/art/jade-vi/medalla-victoria-sin-ayudas.webp",
  loto: "/art/jade-vi/medalla-diez-partidas.webp",
  montana: "/art/jade-vi/medalla-serie-ganada.webp",
};

export const FORMA_LOGRO: Readonly<Record<Logro, FormaMedalla>> = {
  primera_victoria: "rey",
  racha_tres: "caballo",
  victoria_facil: "torre",
  victoria_dificil: "alfil",
  victoria_experto: "dama",
  victoria_sin_ayudas: "peon",
  diez_partidas: "loto",
  serie_ganada: "montana",
};

export default defineComponent({
  name: "MedallaLogro",
  props: {
    nombre: { type: String, required: true },
    descripcion: { type: String, required: true },
    desbloqueado: { type: Boolean, required: true },
    forma: { type: String as PropType<FormaMedalla>, required: true },
    progresoTexto: { type: String, required: true },
  },
  computed: {
    imagen(): string {
      return IMAGEN_MEDALLA[this.forma];
    },
    estado(): string {
      return t(this.desbloqueado ? "progreso.desbloqueado" : "progreso.bloqueado");
    },
  },
});
</script>

<template>
  <article class="medalla" :class="[desbloqueado ? 'desbloqueada' : 'bloqueada', `forma-${forma}`]">
    <div class="medalla-figura">
      <img
        class="medalla-imagen"
        :src="imagen"
        alt=""
        aria-hidden="true"
        draggable="false"
        width="192"
        height="192"
        loading="lazy"
        decoding="async"
      >
      <svg v-if="!desbloqueado" class="candado" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path class="candado-arco" d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
        <rect class="candado-cuerpo" x="6" y="10" width="12" height="10" rx="2" />
        <circle class="candado-hoja" cx="12" cy="14.4" r="1.5" />
        <path class="candado-garganta" d="M12 15.2v2.6" />
      </svg>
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
  gap: 6px;
  height: 100%;
  min-width: 0;
  padding: 14px 12px;
  text-align: center;
  color: var(--jv-text);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--jv-gold) 10%, transparent), transparent 58%),
    linear-gradient(180deg, color-mix(in srgb, var(--jv-surface) 94%, var(--jv-gold)), var(--jv-surface));
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-l);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 7%, transparent);
}
.medalla.desbloqueada {
  border-color: color-mix(in srgb, var(--jv-gold) 52%, var(--jv-border));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold) 18%, transparent),
    inset 0 1px 0 color-mix(in srgb, #fff 8%, transparent);
}
.medalla.bloqueada {
  color: var(--jv-text-soft);
  background: color-mix(in srgb, var(--jv-surface) 74%, var(--jv-bg));
  border-style: dashed;
}
.medalla-figura {
  position: relative;
  flex: 0 0 auto;
  width: 96px;
}
.medalla-imagen {
  display: block;
  width: 96px;
  height: 96px;
  aspect-ratio: 1 / 1;
  object-fit: contain;
  border-radius: 50%;
}
.bloqueada .medalla-imagen {
  filter: grayscale(0.72) sepia(0.42) saturate(0.55) brightness(0.8) contrast(0.9);
  opacity: 0.78;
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
.candado-arco {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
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
  stroke-width: 1.6;
  stroke-linecap: round;
}
.medalla-texto {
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
  margin: 0 0 6px;
  color: var(--jv-text-soft);
  font-size: 14px;
  line-height: 1.48;
}
.medalla-pie {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px 10px;
  margin: 0;
  font-size: 13px;
}
.medalla-estado {
  color: var(--jv-accent-jade);
  font-weight: 700;
  letter-spacing: 0.02em;
}
.bloqueada .medalla-nombre {
  color: var(--jv-text-soft);
}
.bloqueada .medalla-estado {
  color: var(--jv-text-tenue);
}
.medalla-progreso {
  color: var(--jv-text-tenue);
  font-family: var(--jv-font-mono);
  font-variant-numeric: lining-nums tabular-nums;
}
</style>
