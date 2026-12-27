<script lang="ts">
/** Barras horizontales: porcentaje real de victorias sobre escala común 0-100 %. */
import { defineComponent, type PropType } from "vue";

export interface ItemBarra {
  readonly etiqueta: string;
  readonly victorias: number;
  readonly total: number;
}

export default defineComponent({
  name: "ProgresoBarras",
  props: {
    items: { type: Array as PropType<readonly ItemBarra[]>, required: true },
  },
  computed: {
    filas(): { etiqueta: string; porcentaje: number; texto: string }[] {
      return this.items.map((item) => {
        const total = Math.max(0, Number.isFinite(item.total) ? item.total : 0);
        const victorias = Math.max(0, Number.isFinite(item.victorias) ? item.victorias : 0);
        const porcentaje =
          total === 0 ? 0 : Math.max(0, Math.min(100, Math.round((victorias / total) * 100)));
        return {
          etiqueta: item.etiqueta,
          porcentaje,
          texto: `${victorias}/${total} · ${porcentaje} %`,
        };
      });
    },
  },
});
</script>

<template>
  <div v-if="items.length > 0" class="barras">
    <div v-for="(fila, indice) in filas" :key="indice" class="barra">
      <span class="barra-etiqueta">{{ fila.etiqueta }}</span>
      <div class="barra-pista">
        <div class="barra-relleno" :style="{ width: `${fila.porcentaje}%` }" />
      </div>
      <span class="barra-detalle">{{ fila.texto }}</span>
    </div>
    <div class="escala" aria-hidden="true">
      <span class="escala-marcas">
        <span>0 %</span>
        <span>50 %</span>
        <span>100 %</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.barras {
  --lat-claro: color-mix(in srgb, var(--jv-gold) 72%, white);
  --lat-medio: var(--jv-gold);
  --lat-oscuro: color-mix(in srgb, var(--jv-gold) 55%, black);
  display: grid;
  gap: 12px;
}
.barra,
.escala {
  display: grid;
  grid-template-columns: minmax(84px, 0.9fr) minmax(0, 2.6fr);
  column-gap: 12px;
}
.barra {
  align-items: center;
  row-gap: 4px;
}
.barra-etiqueta {
  grid-column: 1;
  grid-row: 1;
  color: var(--jv-text-soft);
  font-family: var(--jv-font);
  font-size: 0.9rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.barra-pista {
  grid-column: 2;
  grid-row: 1;
  height: 14px;
  padding: 2px;
  background-image:
    repeating-linear-gradient(
      90deg,
      transparent 0,
      transparent calc(25% - 1px),
      color-mix(in srgb, var(--lat-oscuro) 46%, transparent) calc(25% - 1px),
      color-mix(in srgb, var(--lat-oscuro) 46%, transparent) 25%
    ),
    linear-gradient(180deg, var(--lat-claro), var(--lat-medio) 46%, var(--lat-oscuro));
  border: 1px solid color-mix(in srgb, var(--lat-oscuro) 82%, black);
  border-radius: var(--jv-radius-s);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #fff 30%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--lat-oscuro) 35%, transparent);
  overflow: hidden;
}
.barra-relleno {
  height: 100%;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--jv-victory) 76%, white),
    var(--jv-victory) 52%,
    color-mix(in srgb, var(--jv-victory) 68%, black)
  );
  border-radius: 1px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 32%, transparent);
  transition: width var(--jv-dur-progreso) var(--jv-curva);
}
.barra-detalle {
  grid-column: 2;
  grid-row: 2;
  color: var(--jv-text-tenue);
  font-family: var(--jv-font-mono);
  font-size: 0.8rem;
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1.4;
}
.escala-marcas {
  grid-column: 2;
  display: flex;
  justify-content: space-between;
  color: var(--jv-text-tenue);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1.2;
}
@media (prefers-reduced-motion: reduce) {
  .barra-relleno {
    transition: none;
  }
}
</style>
