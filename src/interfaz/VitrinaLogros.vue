<script lang="ts">
/** Vitrina compacta de condecoraciones, con el mismo estado que Progreso. */
import { defineComponent, type PropType } from "vue";
import type { Logro } from "../progresion/index.ts";
import { imagenCondecoracion } from "./arte.ts";
import { t } from "./textos.ts";

export interface LogroVitrina {
  id: Logro;
  nombre: string;
  descripcion: string;
  desbloqueado: boolean;
  progresoTexto: string;
}

export default defineComponent({
  name: "VitrinaLogros",
  props: {
    logros: { type: Array as PropType<readonly LogroVitrina[]>, required: true },
    desbloqueados: { type: Number, required: true },
    resaltados: { type: Array as PropType<readonly Logro[]>, default: () => [] },
    titulo: { type: String, default: t("progreso.logros") },
    subtitulo: { type: String, default: "" },
  },
  computed: {
    total(): number {
      return this.logros.length;
    },
    resumen(): string {
      return t("progreso.logrosDesc", { n: this.desbloqueados, total: this.total });
    },
  },
  methods: {
    imagen(logro: LogroVitrina): string {
      return imagenCondecoracion(logro.id, logro.desbloqueado);
    },
    estado(logro: LogroVitrina): string {
      return t(logro.desbloqueado ? "progreso.desbloqueado" : "progreso.bloqueado");
    },
    tooltipId(id: Logro): string {
      return `vitrina-tooltip-${id}`;
    },
    resaltado(id: Logro): boolean {
      return this.resaltados.includes(id);
    },
  },
});
</script>

<template>
  <section class="vitrina" :aria-label="titulo">
    <div class="vitrina-cuerpo">
      <header class="vitrina-cabecera">
        <div class="vitrina-titulo-fila">
          <h2 class="vitrina-titulo">{{ titulo }}</h2>
          <span class="vitrina-contador">
            <span aria-hidden="true">{{ desbloqueados }} / {{ total }}</span>
            <span class="vitrina-sr">{{ resumen }}</span>
          </span>
        </div>
        <p v-if="subtitulo" class="vitrina-subtitulo">{{ subtitulo }}</p>
      </header>

      <ul class="vitrina-medallas">
        <li
          v-for="logro in logros"
          :key="logro.id"
          class="vitrina-logro"
          :class="{
            desbloqueada: logro.desbloqueado,
            bloqueada: !logro.desbloqueado,
            resplandor: resaltado(logro.id),
          }"
        >
          <button
            class="vitrina-ficha"
            type="button"
            :aria-label="logro.nombre"
            :aria-describedby="tooltipId(logro.id)"
          >
            <span class="vitrina-medalla">
              <span class="vitrina-halo" aria-hidden="true" />
              <img
                class="vitrina-imagen"
                :src="imagen(logro)"
                alt=""
                aria-hidden="true"
                draggable="false"
                width="128"
                height="128"
                loading="lazy"
                decoding="async"
              >
              <svg
                v-if="!logro.desbloqueado"
                class="candado"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path class="candado-arco" d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
                <rect class="candado-cuerpo" x="6" y="10" width="12" height="10" rx="2" />
                <circle class="candado-hoja" cx="12" cy="14.4" r="1.5" />
                <path class="candado-garganta" d="M12 15.2v2.6" />
              </svg>
            </span>
          </button>
          <span class="vitrina-tooltip" role="tooltip" :id="tooltipId(logro.id)">
            <strong class="vitrina-tooltip-nombre">{{ logro.nombre }}</strong>
            <span class="vitrina-tooltip-descripcion">{{ logro.descripcion }}</span>
            <span class="vitrina-tooltip-pie">
              <span class="vitrina-tooltip-estado" :class="{ bloqueada: !logro.desbloqueado }">
                {{ estado(logro) }}
              </span>
              <span class="vitrina-tooltip-progreso">{{ logro.progresoTexto }}</span>
            </span>
          </span>
        </li>
      </ul>

      <div v-if="$slots.pie" class="vitrina-pie">
        <slot name="pie" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.vitrina {
  container-name: vitrina;
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  width: 86%;
  max-width: 602px;
  margin: clamp(20px, 2.4vw, 32px) auto clamp(26px, 3.4vw, 42px);
  padding: clamp(10px, 1.5vw, 14px) clamp(14px, 2.4vw, 24px) clamp(12px, 1.8vw, 16px);
  color: var(--jv-jade-panel-text);
  background:
    var(--jv-grano),
    linear-gradient(
      166deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 58%, transparent),
      color-mix(in srgb, var(--jv-jade-panel-3) 72%, transparent)
    ),
    var(--jv-textura-jade) center / 210px repeat,
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-gold-bright) 14%, transparent),
      transparent 60%
    ),
    linear-gradient(
      166deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)),
      var(--jv-jade-panel-2) 48%,
      var(--jv-jade-panel-3)
    );
  background-blend-mode: soft-light, normal, soft-light, normal, normal;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 82%, #5e4214);
  border-radius: var(--jv-radius-l);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 46%, transparent),
    inset 0 0 0 4px color-mix(in srgb, var(--jv-jade-panel-3) 52%, transparent),
    inset 0 0 0 5px color-mix(in srgb, var(--jv-gold-bright) 24%, transparent),
    inset 0 0 26px rgba(0, 0, 0, 0.42),
    var(--jv-shadow-soft);
}
.vitrina::before,
.vitrina::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 30px;
  height: 30px;
  background: url("/art/jade-vi/esquina.svg") center / contain no-repeat;
  pointer-events: none;
  opacity: 0.92;
}
.vitrina::before {
  top: 7px;
  left: 7px;
}
.vitrina::after {
  right: 7px;
  bottom: 7px;
  transform: rotate(180deg);
}
.vitrina-cabecera {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  margin: 0 0 10px;
  padding-inline: 12px;
  text-align: center;
}
.vitrina-titulo-fila {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 2px 10px;
  width: 100%;
}
.vitrina-titulo-fila::before,
.vitrina-titulo-fila::after {
  content: "";
  flex: 0 1 clamp(14px, 8cqi, 48px);
  height: 1px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--jv-gold-bright) 72%, transparent));
}
.vitrina-titulo-fila::after {
  background: linear-gradient(90deg, color-mix(in srgb, var(--jv-gold-bright) 72%, transparent), transparent);
}
.vitrina-subtitulo {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font);
  font-size: 14px;
  font-style: italic;
  letter-spacing: 0.01em;
  line-height: 1.4;
}
.vitrina-titulo {
  margin: 0;
  background-image: none;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-display);
  font-size: clamp(17px, 2.2cqi, 24px);
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.45;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  text-wrap: balance;
  -webkit-text-fill-color: currentColor;
}
.vitrina-contador {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 8px 2px;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 46%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--jv-lacquer) 30%, transparent);
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-mono);
  font-size: clamp(14px, 1.8cqi, 19px);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  line-height: 1.35;
  white-space: nowrap;
}
.vitrina-pie {
  position: relative;
  z-index: 1;
  margin-top: 12px;
}
.vitrina-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.vitrina-medallas {
  --vitrina-medalla: clamp(52px, 18cqi, 88px);
  --vitrina-sep-x: clamp(6px, 2.4cqi, 14px);
  --vitrina-sep-y: clamp(8px, 2cqi, 12px);
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: end;
  gap: var(--vitrina-sep-y) var(--vitrina-sep-x);
  margin: 0;
  padding: 0;
  list-style: none;
}
.vitrina-logro {
  position: relative;
  display: grid;
  justify-items: center;
  min-width: 0;
}
.vitrina-ficha {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--jv-radius-m);
  background: transparent;
  appearance: none;
  color: inherit;
  font: inherit;
  cursor: help;
}
.vitrina-ficha:focus-visible {
  outline: 2px solid var(--jv-focus);
  outline-offset: 3px;
}
.vitrina-medalla {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--vitrina-medalla);
  max-width: 100%;
  aspect-ratio: 1 / 1;
}
.vitrina-medalla::after {
  content: "";
  position: absolute;
  inset: 4%;
  z-index: 2;
  border-radius: 50%;
  pointer-events: none;
}
.vitrina-logro.desbloqueada .vitrina-medalla::after {
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 50%, transparent);
  box-shadow: inset 0 0 14px color-mix(in srgb, var(--jv-gold-bright) 18%, transparent);
}
.vitrina-logro.bloqueada .vitrina-medalla::after {
  border: 1px dashed color-mix(in srgb, var(--jv-jade-panel-text-soft) 28%, transparent);
}
.vitrina-imagen {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: contain;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45));
  transition:
    filter var(--jv-dur-micro) var(--jv-curva),
    transform var(--jv-dur-micro) var(--jv-curva),
    opacity var(--jv-dur-micro) var(--jv-curva);
}
.vitrina-logro.bloqueada .vitrina-imagen {
  opacity: 0.82;
  filter: saturate(0.52) brightness(0.9) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
}
.vitrina-logro.desbloqueada .vitrina-ficha:hover .vitrina-imagen,
.vitrina-logro.desbloqueada .vitrina-ficha:focus-visible .vitrina-imagen {
  filter: drop-shadow(0 0 10px color-mix(in srgb, var(--jv-gold-bright) 62%, transparent));
  transform: translateY(-2px);
}
.vitrina-halo {
  position: absolute;
  inset: -32%;
  z-index: 0;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--jv-gold) 55%, white) 0%,
    color-mix(in srgb, var(--jv-gold) 50%, transparent) 42%,
    transparent 72%
  );
  opacity: 0;
  pointer-events: none;
}
.vitrina-logro.resplandor .vitrina-halo {
  animation: resplandor-vitrina var(--jv-dur-celebracion) var(--jv-curva) 1;
}
.vitrina-logro.desbloqueada.resplandor .vitrina-imagen {
  animation: brillo-vitrina var(--jv-dur-celebracion) var(--jv-curva) 1;
}
@keyframes resplandor-vitrina {
  0% {
    opacity: 0;
    transform: scale(0.72);
  }
  30% {
    opacity: 1;
    transform: scale(1.05);
  }
  100% {
    opacity: 0;
    transform: scale(1.32);
  }
}
@keyframes brillo-vitrina {
  0%,
  100% {
    filter: drop-shadow(0 0 0 transparent);
  }
  32% {
    filter: drop-shadow(0 0 8px color-mix(in srgb, var(--jv-gold) 85%, white));
  }
}
.candado {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  width: clamp(14px, 3.4cqi, 19px);
  height: clamp(14px, 3.4cqi, 19px);
  padding: 2px;
  border: 1px solid var(--jv-border-strong);
  border-radius: 50%;
  color: var(--jv-text);
  background: color-mix(in srgb, var(--jv-surface) 90%, transparent);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--jv-lacquer) 50%, transparent);
}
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
.vitrina-tooltip {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  z-index: 20;
  display: grid;
  gap: 3px;
  width: max-content;
  max-width: min(210px, 62vw);
  padding: 8px 10px 9px;
  color: var(--jv-text);
  background: var(--jv-surface-2);
  border: 1px solid var(--jv-border-strong);
  border-radius: var(--jv-radius-m);
  box-shadow: var(--jv-shadow-soft);
  text-align: left;
  transform: translateX(-50%);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity var(--jv-dur-micro) var(--jv-curva),
    visibility var(--jv-dur-micro) var(--jv-curva);
}
.vitrina-tooltip::after {
  content: "";
  position: absolute;
  bottom: -5px;
  left: 50%;
  width: 8px;
  height: 8px;
  background: var(--jv-surface-2);
  border-right: 1px solid var(--jv-border-strong);
  border-bottom: 1px solid var(--jv-border-strong);
  transform: translateX(-50%) rotate(45deg);
}
.vitrina-logro:hover .vitrina-tooltip,
.vitrina-logro:focus-within .vitrina-tooltip {
  opacity: 1;
  visibility: visible;
}
.vitrina-tooltip-nombre {
  color: var(--jv-text);
  font-family: var(--jv-font-title);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.25;
}
.vitrina-tooltip-descripcion {
  color: var(--jv-text-soft);
  font-size: 12.5px;
  line-height: 1.4;
}
.vitrina-tooltip-pie {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 8px;
  margin-top: 1px;
  font-size: 11.5px;
}
.vitrina-tooltip-estado {
  color: var(--jv-accent-jade);
  font-weight: 700;
  letter-spacing: 0.02em;
}
.vitrina-tooltip-estado.bloqueada {
  color: var(--jv-text-tenue);
}
.vitrina-tooltip-progreso {
  color: var(--jv-text-tenue);
  font-family: var(--jv-font-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}
.vitrina-logro:nth-child(4n + 1) .vitrina-tooltip {
  left: 0;
  transform: none;
}
.vitrina-logro:nth-child(4n + 1) .vitrina-tooltip::after {
  left: 32px;
}
.vitrina-logro:nth-child(4n) .vitrina-tooltip {
  left: auto;
  right: 0;
  transform: none;
}
.vitrina-logro:nth-child(4n) .vitrina-tooltip::after {
  left: auto;
  right: 32px;
}
@container vitrina (width < 350px) {
  .vitrina-medallas {
    --vitrina-medalla: clamp(56px, 30cqi, 92px);
    --vitrina-sep-x: clamp(6px, 3cqi, 16px);
    --vitrina-sep-y: clamp(10px, 3cqi, 16px);
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .vitrina-logro:nth-child(2n + 1) .vitrina-tooltip {
    left: 0;
    transform: none;
  }
  .vitrina-logro:nth-child(2n + 1) .vitrina-tooltip::after {
    left: 32px;
  }
  .vitrina-logro:nth-child(2n) .vitrina-tooltip {
    left: auto;
    right: 0;
    transform: none;
  }
  .vitrina-logro:nth-child(2n) .vitrina-tooltip::after {
    left: auto;
    right: 32px;
  }
}
@container vitrina (width >= 500px) {
  .vitrina-medallas {
    --vitrina-medalla: clamp(44px, 10.4cqi, 88px);
    --vitrina-sep-x: clamp(4px, 1.6cqi, 12px);
    --vitrina-sep-y: clamp(8px, 1.6cqi, 12px);
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
  .vitrina-logro:nth-child(4n + 1):not(:first-child) .vitrina-tooltip,
  .vitrina-logro:nth-child(4n):not(:last-child) .vitrina-tooltip {
    left: 50%;
    right: auto;
    transform: translateX(-50%);
  }
  .vitrina-logro:nth-child(4n + 1):not(:first-child) .vitrina-tooltip::after,
  .vitrina-logro:nth-child(4n):not(:last-child) .vitrina-tooltip::after {
    left: 50%;
    right: auto;
  }
}
@media (prefers-reduced-motion: reduce) {
  .vitrina-halo {
    display: none;
  }
  .vitrina-tooltip {
    transition: none;
  }
  .vitrina-logro.resplandor .vitrina-halo,
  .vitrina-logro.desbloqueada.resplandor .vitrina-imagen {
    animation: none;
  }
}
</style>
