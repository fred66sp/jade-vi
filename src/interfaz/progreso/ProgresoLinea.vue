<script lang="ts">
/** Evolución cronológica: niveles de resultado, puntos reales y sentido antiguo → reciente. */
import { defineComponent, type PropType } from "vue";
import type { Resultado } from "../../dominio/index.ts";
import { t } from "../textos.ts";

let siguienteId = 0;

const ANCHO = 360;
const ALTO = 116;
const MARGEN_IZQ = 48;
const MARGEN_DER = 12;
const MARGEN_SUP = 12;
const BASE = 88;
const ALTO_TRAZADO = BASE - MARGEN_SUP;

interface Nivel {
  readonly clave: Resultado;
  readonly etiqueta: string;
  readonly y: number;
}

export default defineComponent({
  name: "ProgresoLinea",
  props: {
    puntos: { type: Array as PropType<readonly number[]>, required: true },
    etiqueta: { type: String, required: true },
    resultados: { type: Array as PropType<readonly Resultado[]>, default: () => [] },
    fechaInicio: { type: String, default: "" },
    fechaFin: { type: String, default: "" },
  },
  data() {
    siguienteId += 1;
    return { uid: siguienteId };
  },
  computed: {
    depurados(): number[] {
      return this.puntos.map((valor) => Math.max(0, Math.min(1, valor)));
    },
    coordenadas(): { x: number; y: number }[] {
      const total = this.depurados.length;
      const anchoTrazado = ANCHO - MARGEN_IZQ - MARGEN_DER;
      return this.depurados.map((valor, indice) => {
        const x =
          total <= 1 ? MARGEN_IZQ + anchoTrazado / 2 : MARGEN_IZQ + (indice / (total - 1)) * anchoTrazado;
        const y = BASE - valor * ALTO_TRAZADO;
        return { x, y };
      });
    },
    hayVarios(): boolean {
      return this.puntos.length > 1;
    },
    polilinea(): string {
      return this.coordenadas.map((punto) => `${punto.x},${punto.y}`).join(" ");
    },
    area(): string {
      const puntos = this.coordenadas;
      const primero = puntos[0];
      const ultimo = puntos.at(-1);
      if (!primero || !ultimo) return "";
      const trazo = puntos.map((punto) => `L ${punto.x} ${punto.y}`).join(" ");
      return `M ${primero.x} ${BASE} ${trazo} L ${ultimo.x} ${BASE} Z`;
    },
    marcas(): { x1: number; x2: number; y1: number; y2: number }[] {
      return [0, 0.25, 0.5, 0.75, 1].map((fraccion) => {
        const x = MARGEN_IZQ + fraccion * (ANCHO - MARGEN_IZQ - MARGEN_DER);
        return { x1: x, x2: x, y1: BASE, y2: BASE + 4 };
      });
    },
    rejillas(): number[] {
      return [1, 0.75, 0.5, 0.25].map((fraccion) => BASE - fraccion * ALTO_TRAZADO);
    },
    niveles(): Nivel[] {
      return [
        { clave: "victoria", etiqueta: t("progreso.resultado.victoria"), y: BASE - ALTO_TRAZADO },
        { clave: "tablas", etiqueta: t("progreso.resultado.tablas"), y: BASE - ALTO_TRAZADO / 2 },
        { clave: "derrota", etiqueta: t("progreso.resultado.derrota"), y: BASE },
      ];
    },
    idGradiente(): string {
      return `linea-grad-${this.uid}`;
    },
    base(): number {
      return BASE;
    },
    ancho(): number {
      return ANCHO;
    },
    alto(): number {
      return ALTO;
    },
    margenIzq(): number {
      return MARGEN_IZQ;
    },
    margenDer(): number {
      return MARGEN_DER;
    },
    centro(): number {
      return (MARGEN_IZQ + ANCHO - MARGEN_DER) / 2;
    },
    descripcion(): string {
      const sentido = t("progreso.evolucionSentido");
      if (this.fechaInicio && this.fechaFin) {
        return t("progreso.lineaDescripcionFechas", {
          etiqueta: this.etiqueta,
          n: this.puntos.length,
          sentido,
          inicio: this.fechaInicio,
          fin: this.fechaFin,
        });
      }
      return t("progreso.lineaDescripcion", {
        etiqueta: this.etiqueta,
        n: this.puntos.length,
        sentido,
      });
    },
    puntoUnico(): { x: number; y: number } | null {
      return this.puntos.length === 1 ? (this.coordenadas[0] ?? null) : null;
    },
    claseUnico(): string {
      return this.claseResultado(0);
    },
    mostrarFlecha(): boolean {
      return Boolean(this.fechaInicio && this.fechaFin && this.fechaInicio !== this.fechaFin);
    },
  },
  methods: {
    claseResultado(indice: number): string {
      const resultado = this.resultados[indice];
      return resultado === "victoria" || resultado === "tablas" || resultado === "derrota"
        ? `resultado-${resultado}`
        : "resultado-neutral";
    },
  },
});
</script>

<template>
  <svg
    v-if="puntos.length > 0"
    class="linea"
    :viewBox="`0 0 ${ancho} ${alto}`"
    role="img"
    :aria-label="descripcion"
    focusable="false"
  >
    <title>{{ etiqueta }}</title>
    <defs>
      <linearGradient :id="idGradiente" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" class="parada-superior" />
        <stop offset="100%" class="parada-inferior" />
      </linearGradient>
    </defs>
    <rect class="marco" x="1" y="1" :width="ancho - 2" :height="alto - 2" rx="3" />
    <g aria-hidden="true">
      <line
        v-for="(y, indice) in rejillas"
        :key="indice"
        class="rejilla"
        :x1="margenIzq"
        :y1="y"
        :x2="ancho - margenDer"
        :y2="y"
      />
    </g>
    <g class="niveles" aria-hidden="true">
      <text
        v-for="nivel in niveles"
        :key="nivel.clave"
        class="nivel-etiqueta"
        :class="`nivel-${nivel.clave}`"
        :x="margenIzq - 6"
        :y="nivel.y + 2.8"
        text-anchor="end"
      >
        {{ nivel.etiqueta }}
      </text>
    </g>
    <line class="eje" :x1="margenIzq" :y1="base" :x2="ancho - margenDer" :y2="base" />
    <g aria-hidden="true">
      <line
        v-for="(marca, indice) in marcas"
        :key="indice"
        class="marca-eje"
        :x1="marca.x1"
        :y1="marca.y1"
        :x2="marca.x2"
        :y2="marca.y2"
      />
    </g>
    <path v-if="hayVarios" class="area" :d="area" :fill="`url(#${idGradiente})`" />
    <polyline
      v-if="hayVarios"
      class="trazo-halo"
      :points="polilinea"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    />
    <polyline
      v-if="hayVarios"
      class="trazo"
      :points="polilinea"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g v-if="hayVarios" class="puntos" aria-hidden="true">
      <circle
        v-for="(punto, indice) in coordenadas"
        :key="`halo-${indice}`"
        class="punto-halo"
        :class="claseResultado(indice)"
        :cx="punto.x"
        :cy="punto.y"
        r="5.4"
      />
      <circle
        v-for="(punto, indice) in coordenadas"
        :key="indice"
        class="punto-linea"
        :class="claseResultado(indice)"
        :cx="punto.x"
        :cy="punto.y"
        r="2.3"
      />
    </g>
    <g v-if="puntoUnico">
      <circle
        class="punto-halo"
        :class="claseUnico"
        :cx="puntoUnico.x"
        :cy="puntoUnico.y"
        r="8"
        aria-hidden="true"
      />
      <circle class="punto" :class="claseUnico" :cx="puntoUnico.x" :cy="puntoUnico.y" r="4" />
    </g>
    <g v-if="fechaInicio || fechaFin" class="fechas" aria-hidden="true">
      <text class="eje-fecha" :x="margenIzq" y="108" text-anchor="start">{{ fechaInicio }}</text>
      <g v-if="mostrarFlecha" class="flecha-tiempo">
        <line :x1="centro - 10" y1="105" :x2="centro + 10" y2="105" />
        <polyline :points="`${centro + 5},100.5 ${centro + 10},105 ${centro + 5},109.5`" />
      </g>
      <text class="eje-fecha" :x="ancho - margenDer" y="108" text-anchor="end">{{ fechaFin }}</text>
    </g>
  </svg>
</template>

<style scoped>
.linea {
  display: block;
  width: 100%;
  height: auto;
}
.marco {
  fill: none;
  stroke: var(--jv-border-strong);
  stroke-width: 0.8;
  opacity: 0.5;
}
.rejilla {
  stroke: var(--jv-border);
  stroke-width: 0.8;
  stroke-dasharray: 2 3;
  opacity: 0.65;
}
.eje {
  stroke: var(--jv-border-strong);
  stroke-width: 1.3;
}
.marca-eje {
  stroke: var(--jv-border-strong);
  stroke-width: 1.2;
  opacity: 0.8;
}
.nivel-etiqueta,
.eje-fecha {
  fill: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 8px;
  font-variant-numeric: lining-nums tabular-nums;
  letter-spacing: 0.02em;
}
.nivel-etiqueta {
  font-weight: 600;
}
.parada-superior {
  stop-color: var(--jv-gold);
  stop-opacity: 0.24;
}
.parada-inferior {
  stop-color: var(--jv-gold);
  stop-opacity: 0.02;
}
.trazo-halo {
  stroke: var(--jv-gold);
  stroke-width: 6.5;
  opacity: 0.16;
}
.trazo {
  stroke: var(--jv-gold);
  stroke-width: 2.4;
}
.flecha-tiempo line,
.flecha-tiempo polyline {
  fill: none;
  stroke: var(--jv-text-tenue);
  stroke-width: 1;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.punto-halo {
  fill: var(--jv-draw);
  opacity: 0.2;
}
.punto,
.punto-linea {
  fill: var(--jv-draw);
  stroke: var(--jv-surface);
  stroke-width: 1;
}
.punto {
  stroke-width: 1.2;
}
.punto-halo.resultado-victoria {
  fill: var(--jv-victory);
}
.punto-halo.resultado-derrota {
  fill: var(--jv-defeat);
}
.punto-halo.resultado-tablas {
  fill: var(--jv-draw);
}
.punto.resultado-victoria,
.punto-linea.resultado-victoria {
  fill: var(--jv-victory);
}
.punto.resultado-derrota,
.punto-linea.resultado-derrota {
  fill: var(--jv-defeat);
}
.punto.resultado-tablas,
.punto-linea.resultado-tablas {
  fill: var(--jv-draw);
}
</style>
