<script lang="ts">
/** Panel de jugador del duelo: retrato, nombre, ayuda o nivel y rey del bando. */
import { defineComponent, type PropType } from "vue";
import type { Bando } from "../../motor/index.ts";
import { t } from "../textos.ts";

export default defineComponent({
  name: "PanelJugador",
  props: {
    rol: { type: String, required: true },
    nombre: { type: String, required: true },
    retrato: { type: String, required: true },
    altRetrato: { type: String, required: true },
    etiquetaAbrir: { type: String, required: true },
    imagenRey: { type: String, required: true },
    bando: { type: String as PropType<Bando>, required: true },
    nivel: { type: String, default: "" },
    ayudas: { type: Number as PropType<number | null>, default: null },
  },
  emits: ["abrir"],
  methods: {
    t,
  },
});
</script>

<template>
  <aside class="panel-jugador panel">
    <span class="etiqueta jugador-rol">{{ rol }}</span>
    <button
      class="retrato-marco retrato-boton"
      type="button"
      :aria-label="etiquetaAbrir"
      aria-haspopup="dialog"
      @click="$emit('abrir')"
    >
      <img class="retrato" :src="retrato" :alt="altRetrato" width="448" height="448">
    </button>
    <h2 class="jugador-nombre">{{ nombre }}</h2>
    <p v-if="nivel" class="jugador-meta jugador-nivel">{{ nivel }}</p>
    <p v-else class="jugador-meta jugador-ayudas">
      <span>{{ t("juego.ayudasUsadas") }}</span>
      <strong class="jugador-ayudas-cifra">{{ ayudas }}</strong>
    </p>
    <div class="jugador-color">
      <img
        class="jugador-rey"
        :src="imagenRey"
        alt=""
        aria-hidden="true"
        width="256"
        height="360"
        loading="lazy"
        decoding="async"
      >
      <span class="sr-only">{{ t("pieza.K") }} {{ t(`pieza.bando.${bando}`) }}</span>
    </div>
  </aside>
</template>

<style scoped>
.panel-jugador.panel {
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
  align-items: center;
  gap: 0.24rem;
  min-width: 0;
  padding: 0.78rem 0.8rem 0.74rem;
  border: 1.5px solid color-mix(in srgb, var(--jv-gold-bright) 82%, var(--jv-oro-marfil-borde));
  border-radius: var(--jv-radius-l);
  background:
    linear-gradient(180deg, rgb(var(--jv-rgb-verde-oscuro) / 0.08), rgb(var(--jv-rgb-verde-sombra) / 0.38)),
    var(--panel-textura) center / 148px auto repeat;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 42%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 54%, transparent),
    inset 0 0 0 5px color-mix(in srgb, var(--panel-3) 55%, transparent),
    inset 0 0 0 6.5px color-mix(in srgb, var(--jv-gold) 46%, transparent),
    inset 0 0 28px rgb(var(--jv-rgb-negro) / 0.36),
    var(--jv-shadow-soft);
  color: var(--panel-texto);
  text-align: center;
}
.panel-jugador.panel::before,
.panel-jugador.panel::after {
  content: "";
  position: absolute;
  z-index: 0;
  width: 36px;
  height: 36px;
  background: url("/art/jade-vi/duelo/esquina-imperial.svg") center / contain no-repeat;
  pointer-events: none;
  opacity: 0.96;
  filter: drop-shadow(0 1px 2px rgb(var(--jv-rgb-negro) / 0.5));
}
.panel-jugador.panel::before {
  top: 4px;
  left: 4px;
}
.panel-jugador.panel::after {
  right: 4px;
  bottom: 4px;
  transform: rotate(180deg);
}
.panel-jugador.rival.panel {
  --panel-1: var(--jv-cinnabar-panel-1);
  --panel-2: var(--jv-cinnabar-panel-2);
  --panel-3: var(--jv-cinnabar-panel-3-duelo);
  --panel-texto: var(--jv-cinnabar-panel-text);
  --panel-texto-suave: var(--jv-cinnabar-panel-text-soft);
  --panel-oro: var(--jv-oro-panel);
  --panel-textura: var(--jv-textura-panel-cinabrio);
  border-color: color-mix(in srgb, var(--jv-gold-bright) 76%, var(--jv-cinnabar-panel-borde));
}
.panel-jugador :focus-visible {
  outline-color: var(--jv-oro-brillo);
}
.jugador-rol {
  margin: 0;
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.17em;
  line-height: 1.3;
  text-shadow: 0 1px 3px rgb(var(--jv-rgb-negro) / 0.5);
}
.retrato-marco {
  display: grid;
  place-items: center;
  width: clamp(132px, 12vw, 168px);
  aspect-ratio: 1 / 1;
}
.panel-jugador .retrato-boton {
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}
.panel-jugador .retrato {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.jugador-nombre {
  margin: 0.1rem 0 0;
  background-image: none;
  color: var(--panel-oro);
  font-family: var(--jv-font-display);
  font-size: clamp(0.9rem, 0.98vw, 1.04rem);
  font-weight: 700;
  line-height: 1.55;
  letter-spacing: 0.01em;
  text-shadow: 0 2px 6px rgb(var(--jv-rgb-negro) / 0.45);
  -webkit-text-fill-color: currentColor;
}
.jugador-meta {
  margin: 0;
  color: var(--panel-texto-suave);
  font-family: var(--jv-font-title);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.3;
}
.jugador-nivel {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.04rem 0.5rem 0.06rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 34%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-3) 42%, transparent);
  color: var(--panel-oro);
  font-family: var(--jv-font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.jugador-ayudas {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.04rem 0.5rem 0.06rem;
  border: 1px solid color-mix(in srgb, var(--panel-oro) 34%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-3) 42%, transparent);
  font-family: var(--jv-font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.jugador-ayudas-cifra {
  color: var(--panel-oro);
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
}
.jugador-color {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 0.08rem;
  padding-top: 0.16rem;
  border-top: 1px solid color-mix(in srgb, var(--panel-oro) 24%, transparent);
}
.jugador-rey {
  display: block;
  width: auto;
  height: clamp(48px, 4.2vw, 60px);
  max-width: none;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgb(var(--jv-rgb-negro) / 0.55));
}
.panel-jugador.panel > * {
  position: relative;
  z-index: 1;
}
@media (max-width: 1120px) {
  .panel-jugador.panel {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 0.6rem;
    padding: 0.5rem 0.55rem;
    text-align: left;
  }
  .panel-jugador .retrato-marco {
    grid-column: 1;
    grid-row: 1 / -1;
    align-self: center;
    width: 72px;
    margin: 0;
  }
  .jugador-rol,
  .jugador-nombre,
  .jugador-meta {
    grid-column: 2;
    justify-self: start;
  }
  .jugador-nombre {
    margin: 0;
  }
  .jugador-color {
    grid-column: 3;
    grid-row: 1 / -1;
    align-self: stretch;
    width: auto;
    margin: 0;
    padding: 0 0 0 0.45rem;
    border-top: 0;
    border-left: 1px solid color-mix(in srgb, var(--panel-oro) 24%, transparent);
  }
  .jugador-rey {
    height: 48px;
  }
}
@media (max-width: 760px) {
  .panel-jugador.panel {
    grid-template-columns: auto minmax(0, 1fr) auto;
    column-gap: 0.25rem;
    padding: 0.35rem 0.35rem;
  }
  .panel-jugador .retrato-marco {
    width: 42px;
  }
  .panel-jugador .jugador-nombre {
    font-size: 0.7rem;
    line-height: 1.35;
    letter-spacing: 0;
  }
  .jugador-rol {
    font-size: 0.5rem;
    letter-spacing: 0.06em;
  }
  .jugador-nivel,
  .jugador-meta {
    font-size: 0.58rem;
  }
  .jugador-nivel {
    padding: 0.02rem 0.28rem 0.04rem;
    font-size: 0.58rem;
    letter-spacing: 0.05em;
  }
  .jugador-ayudas {
    gap: 0.18rem;
    padding: 0.02rem 0.28rem 0.04rem;
    font-size: 0.5rem;
    letter-spacing: 0.04em;
  }
  .jugador-ayudas-cifra {
    font-size: 0.58rem;
  }
  .jugador-color {
    padding-left: 0.2rem;
  }
  .jugador-rey {
    height: 30px;
  }
}
</style>
