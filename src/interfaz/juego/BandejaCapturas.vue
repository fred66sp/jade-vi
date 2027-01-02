<script lang="ts">
/** Bandeja de piezas capturadas de un bando, con contador y etiqueta accesible. */
import { defineComponent, type PropType } from "vue";
import { t } from "../textos.ts";

interface CapturaVista {
  readonly clave: string;
  readonly imagen: string;
  readonly etiqueta: string;
  readonly cantidad: number;
}

export default defineComponent({
  name: "BandejaCapturas",
  props: {
    titulo: { type: String, required: true },
    capturas: { type: Array as PropType<readonly CapturaVista[]>, required: true },
  },
  methods: {
    t,
  },
});
</script>

<template>
  <section class="bandeja-capturas" :aria-label="titulo">
    <h2 class="etiqueta bandeja-titulo">{{ titulo }}</h2>
    <p v-if="capturas.length === 0" class="bandeja-vacio">{{ t("juego.sinCapturas") }}</p>
    <ul v-else class="bandeja-lista">
      <li v-for="captura in capturas" :key="captura.clave" class="captura">
        <img
          class="captura-pieza"
          :src="captura.imagen"
          alt=""
          aria-hidden="true"
          width="256"
          height="360"
          loading="lazy"
          decoding="async"
        >
        <span v-if="captura.cantidad > 1" class="captura-contador" aria-hidden="true">
          ×{{ captura.cantidad }}
        </span>
        <span class="sr-only">{{ captura.etiqueta }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.bandeja-capturas {
  --panel-1: var(--jv-jade-panel-1);
  --panel-2: var(--jv-jade-panel-2);
  --panel-3: var(--jv-jade-panel-3);
  --panel-texto: var(--jv-jade-panel-text);
  --panel-texto-suave: var(--jv-jade-panel-text-soft);
  --panel-oro: var(--jv-jade-panel-gold);
  --panel-textura: var(--jv-textura-panel-jade);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
  height: 92px;
  padding: 0.52rem 0.72rem 0.56rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 58%, var(--jv-marfil-borde));
  border-radius: var(--jv-radius-l);
  background:
    linear-gradient(180deg, rgb(var(--jv-rgb-verde-oscuro) / 0.06), rgb(var(--jv-rgb-verde-sombra) / 0.34)),
    var(--panel-textura) center / 140px auto repeat;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 0 3px color-mix(in srgb, var(--panel-3) 52%, transparent),
    inset 0 0 18px rgb(var(--jv-rgb-negro) / 0.28),
    var(--jv-shadow-soft);
  color: var(--panel-texto);
}
.bandeja-capturas::before,
.bandeja-capturas::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 22px;
  height: 22px;
  background: url("/art/jade-vi/duelo/esquina-imperial.svg") center / contain no-repeat;
  opacity: 0.78;
  pointer-events: none;
}
.bandeja-capturas::before {
  top: 5px;
  left: 5px;
}
.bandeja-capturas::after {
  right: 5px;
  bottom: 5px;
  transform: rotate(180deg);
}
.bandeja-capturas > * {
  position: relative;
  z-index: 1;
}
.bandeja-adversario {
  --panel-1: var(--jv-cinnabar-panel-1);
  --panel-2: var(--jv-cinnabar-panel-2);
  --panel-3: var(--jv-cinnabar-panel-3-duelo);
  --panel-texto: var(--jv-cinnabar-panel-text);
  --panel-texto-suave: var(--jv-cinnabar-panel-text-soft);
  --panel-oro: var(--jv-oro-panel);
  --panel-textura: var(--jv-textura-panel-cinabrio);
  border-color: color-mix(in srgb, var(--jv-gold-bright) 54%, var(--jv-cinnabar-panel-borde));
}
.bandeja-capturas .bandeja-titulo {
  margin: 0;
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.25;
  text-align: center;
  text-shadow: 0 1px 2px rgb(var(--jv-rgb-negro) / 0.5);
}
.bandeja-vacio {
  display: grid;
  flex: 1;
  place-items: center;
  margin: 0;
  color: var(--panel-texto-suave);
  font-size: 0.76rem;
  font-style: italic;
  line-height: 1.3;
  text-align: center;
}
.bandeja-lista {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  align-content: center;
  justify-content: center;
  gap: 0.22rem 0.34rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.captura {
  position: relative;
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  min-width: 24px;
  padding: 2px 3px 1px;
  border-radius: var(--jv-radius-s);
  background: color-mix(in srgb, var(--panel-3) 36%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--panel-oro) 20%, transparent);
}
.captura-pieza {
  display: block;
  width: auto;
  height: 36px;
  max-width: none;
  object-fit: contain;
  filter: drop-shadow(0 2px 2px rgb(var(--jv-rgb-negro) / 0.5));
}
.captura-contador {
  margin-left: 0.1rem;
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 1px 2px rgb(var(--jv-rgb-negro) / 0.6);
}
@media (max-width: 1120px) {
  .bandeja-capturas {
    height: 88px;
    padding: 0.45rem 0.55rem;
  }
  .captura-pieza {
    height: 32px;
  }
}
@media (max-width: 760px) {
  .bandeja-capturas {
    height: 90px;
    gap: 0.2rem;
    padding: 0.4rem 0.4rem 0.45rem;
  }
  .bandeja-capturas::before,
  .bandeja-capturas::after {
    width: 17px;
    height: 17px;
  }
  .bandeja-capturas .bandeja-titulo {
    font-size: 0.52rem;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }
  .captura-pieza {
    height: 24px;
  }
  .captura {
    min-width: 18px;
    padding: 1px 2px;
  }
  .captura-contador {
    font-size: 0.6rem;
  }
}
</style>
