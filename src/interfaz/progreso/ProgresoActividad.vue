<script lang="ts">
/** Actividad diaria: tira de casillas esmaltadas; intensidad, altura y marca de nivel. */
import { defineComponent, type PropType } from "vue";
import { t } from "../textos.ts";

export interface DiaActividad {
  readonly dia: string;
  readonly partidas: number;
}

let siguienteId = 0;

const ALTO_BARRA = 60;
const ALTO_MINIMO = 3;
const BASE = 72;
const PASO = 22;

export default defineComponent({
  name: "ProgresoActividad",
  props: {
    dias: { type: Array as PropType<readonly DiaActividad[]>, required: true },
    etiqueta: { type: String, required: true },
  },
  data() {
    siguienteId += 1;
    return { uid: siguienteId };
  },
  computed: {
    idGradiente(): string {
      return `actividad-grad-${this.uid}`;
    },
    maximo(): number {
      return Math.max(1, ...this.dias.map((dia) => dia.partidas));
    },
    barras(): {
      dia: string;
      partidas: number;
      x: number;
      y: number;
      alto: number;
      opacidad: number;
      nivel: number;
      texto: string;
    }[] {
      return this.dias.map((dia, indice) => {
        const valor = Math.max(0, dia.partidas);
        const alto = valor === 0 ? ALTO_MINIMO : Math.max(ALTO_MINIMO, (valor / this.maximo) * ALTO_BARRA);
        const opacidad = valor === 0 ? 0.24 : 0.24 + 0.76 * (valor / this.maximo);
        const nivel = valor === 0 ? 0 : Math.min(3, Math.max(1, Math.ceil((valor / this.maximo) * 3)));
        return {
          dia: dia.dia,
          partidas: valor,
          x: 4 + indice * PASO,
          y: BASE - alto,
          alto,
          opacidad,
          nivel,
          texto: t(valor === 1 ? "progreso.actividad.partida" : "progreso.actividad.partidas", {
            dia: dia.dia,
            valor,
          }),
        };
      });
    },
    etiquetasFecha(): { x: number; texto: string }[] {
      const total = this.barras.length;
      if (total === 0) return [];
      const indices: number[] = [];
      for (let indice = 0; indice <= total - 4; indice += 3) indices.push(indice);
      const ultimo = total - 1;
      if (indices.at(-1) !== ultimo) indices.push(ultimo);
      return indices.flatMap((indice) => {
        const barra = this.barras[indice];
        return barra ? [{ x: barra.x + 9, texto: this.fechaCorta(barra.dia) }] : [];
      });
    },
    ancho(): number {
      return Math.max(1, this.dias.length) * PASO + 4;
    },
    alto(): number {
      return 92;
    },
    base(): number {
      return BASE;
    },
  },
  methods: {
    fechaCorta(iso: string): string {
      const [anio, mes, dia] = iso.slice(0, 10).split("-");
      return anio && mes && dia ? `${dia}/${mes}` : iso;
    },
  },
});
</script>

<template>
  <svg
    class="actividad"
    :viewBox="`0 0 ${ancho} ${alto}`"
    role="img"
    :aria-label="etiqueta"
    focusable="false"
  >
    <title>{{ etiqueta }}</title>
    <defs>
      <linearGradient :id="idGradiente" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" class="parada-alta" />
        <stop offset="100%" class="parada-baja" />
      </linearGradient>
    </defs>
    <g aria-hidden="true">
      <line class="guia" x1="0" y1="32" :x2="ancho" y2="32" />
      <line class="guia" x1="0" y1="52" :x2="ancho" y2="52" />
      <rect
        v-for="(barra, indice) in barras"
        :key="`casilla-${indice}`"
        class="casilla"
        :x="barra.x"
        y="8"
        width="18"
        height="64"
        rx="2"
      />
      <rect
        v-for="(barra, indice) in barras"
        :key="`filete-${indice}`"
        class="casilla-filete"
        :x="barra.x + 1.6"
        y="9.6"
        width="14.8"
        height="60.8"
        rx="1"
      />
      <line class="eje" x1="0" :y1="base" :x2="ancho" :y2="base" />
      <line
        v-for="(fecha, indice) in etiquetasFecha"
        :key="`marca-${indice}`"
        class="marca-fecha"
        :x1="fecha.x"
        :y1="base"
        :x2="fecha.x"
        :y2="base + 4"
      />
      <text
        v-for="(fecha, indice) in etiquetasFecha"
        :key="`fecha-${indice}`"
        class="etiqueta-fecha"
        :x="fecha.x"
        y="86"
        text-anchor="middle"
      >
        {{ fecha.texto }}
      </text>
    </g>
    <rect
      v-for="(barra, indice) in barras"
      :key="indice"
      class="barra-actividad"
      :x="barra.x + 2"
      :y="barra.y"
      width="14"
      :height="barra.alto"
      rx="1.5"
      :fill="`url(#${idGradiente})`"
      :opacity="barra.opacidad"
      :aria-label="barra.texto"
    >
      <title>{{ barra.texto }}</title>
    </rect>
    <g
      v-for="(barra, indice) in barras"
      :key="`nivel-${indice}`"
      class="nivel"
      :class="`nivel-${barra.nivel}`"
      aria-hidden="true"
    >
      <circle v-if="barra.nivel === 0" class="nivel-marca nivel-hueco" :cx="barra.x + 9" cy="11" r="1.5" />
      <circle v-else-if="barra.nivel === 1" class="nivel-marca" :cx="barra.x + 9" cy="11" r="1.3" />
      <rect
        v-else-if="barra.nivel === 2"
        class="nivel-marca"
        :x="barra.x + 6.8"
        y="9.8"
        width="4.4"
        height="2.4"
        rx="0.5"
      />
      <path
        v-else
        class="nivel-marca"
        :d="`M ${barra.x + 9} 8.6 L ${barra.x + 11.4} 11 L ${barra.x + 9} 13.4 L ${barra.x + 6.6} 11 Z`"
      />
    </g>
  </svg>
</template>

<style scoped>
.actividad {
  --lat-claro: color-mix(in srgb, var(--jv-gold) 72%, white);
  --lat-medio: var(--jv-gold);
  --lat-oscuro: color-mix(in srgb, var(--jv-gold) 55%, black);
  display: block;
  width: 100%;
  height: auto;
}
.guia {
  stroke: var(--jv-border);
  stroke-width: 0.8;
  stroke-dasharray: 2 3;
  opacity: 0.6;
}
.casilla {
  fill: color-mix(in srgb, var(--jv-surface-2) 74%, var(--jv-surface));
  stroke: var(--jv-border-strong);
  stroke-width: 0.9;
}
.casilla-filete {
  fill: none;
  stroke: var(--lat-oscuro);
  stroke-width: 0.6;
  opacity: 0.55;
}
.barra-actividad {
  stroke: color-mix(in srgb, var(--jv-border-strong) 68%, var(--lat-oscuro));
  stroke-width: 0.8;
  transition: opacity var(--jv-dur-progreso) var(--jv-curva);
}
.parada-alta {
  stop-color: color-mix(in srgb, var(--jv-accent-jade) 80%, white);
}
.parada-baja {
  stop-color: color-mix(in srgb, var(--jv-accent-jade) 66%, black);
}
.eje {
  stroke: var(--jv-border-strong);
  stroke-width: 1.3;
}
.marca-fecha {
  stroke: var(--jv-border-strong);
  stroke-width: 0.9;
  opacity: 0.8;
}
.etiqueta-fecha {
  fill: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 7px;
  font-variant-numeric: lining-nums tabular-nums;
  letter-spacing: 0.02em;
}
.nivel {
  color: var(--lat-medio);
  fill: currentColor;
}
.nivel-hueco {
  fill: none;
  stroke: currentColor;
  stroke-width: 0.9;
}
@media (prefers-reduced-motion: reduce) {
  .barra-actividad {
    transition: none;
  }
}
</style>
