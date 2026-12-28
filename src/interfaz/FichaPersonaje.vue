<script lang="ts">
/** Diálogo único de la ficha narrativa de una personalidad o un adversario. */
import { defineComponent, markRaw, type PropType } from "vue";
import { rutaPublica } from "./arte.ts";
import {
  contenidoFicha,
  type FichaContenido,
  type FichaReferencia,
  type FichasVecinas,
  fichasVecinas,
} from "./fichas.ts";
import { t } from "./textos.ts";

let siguienteId = 0;

function esCampoEditable(objetivo: EventTarget | null): boolean {
  if (!(objetivo instanceof HTMLElement)) return false;
  return (
    objetivo.tagName === "INPUT" ||
    objetivo.tagName === "SELECT" ||
    objetivo.tagName === "TEXTAREA" ||
    objetivo.isContentEditable ||
    objetivo.closest('[contenteditable]:not([contenteditable="false"])') !== null
  );
}

export default defineComponent({
  name: "FichaPersonaje",
  props: {
    ficha: { type: Object as PropType<FichaReferencia>, required: true },
    puedeElegir: { type: Boolean, default: false },
    restaurarFoco: { type: Boolean, default: true },
  },
  emits: {
    cerrar: (): boolean => true,
    elegir: (): boolean => true,
    navegar: (ficha: FichaReferencia): boolean => ficha.tipo === "personaje" || ficha.tipo === "rival",
  },
  data() {
    siguienteId += 1;
    return {
      idBase: `ficha-personaje-${siguienteId}`,
      focoPrevio: null as HTMLElement | null,
      navegado: false,
    };
  },
  computed: {
    contenido(): FichaContenido {
      return contenidoFicha(this.ficha);
    },
    vecinas(): FichasVecinas {
      return fichasVecinas(this.ficha);
    },
    etiquetaElegir(): string {
      return t(this.ficha.tipo === "personaje" ? "inicio.personalidadAccion" : "inicio.adversariosAccion");
    },
    etiquetaAnterior(): string {
      return t(this.ficha.tipo === "personaje" ? "ficha.anteriorPersonaje" : "ficha.anteriorAdversario");
    },
    etiquetaSiguiente(): string {
      return t(this.ficha.tipo === "personaje" ? "ficha.siguientePersonaje" : "ficha.siguienteAdversario");
    },
  },
  watch: {
    ficha() {
      this.navegado = true;
      this.precargarVecinas();
    },
  },
  mounted() {
    const activo = document.activeElement;
    this.focoPrevio = activo instanceof HTMLElement ? markRaw(activo) : null;
    const dialogo = this.$refs.dialogo;
    if (dialogo instanceof HTMLElement) dialogo.focus();
    this.precargarVecinas();
  },
  beforeUnmount() {
    const previo = this.focoPrevio;
    this.focoPrevio = null;
    if (!this.restaurarFoco) return;
    if (previo instanceof HTMLElement && previo.isConnected) previo.focus();
  },
  methods: {
    t,
    rutaPublica,
    cerrar(): void {
      this.$emit("cerrar");
    },
    elegir(): void {
      this.$emit("elegir");
    },
    navegar(destino: FichaReferencia): void {
      this.$emit("navegar", destino);
    },
    precargarVecinas(): void {
      if (typeof Image === "undefined") return;
      for (const vecina of [this.vecinas.anterior, this.vecinas.siguiente]) {
        const imagen = new Image();
        imagen.src = contenidoFicha(vecina).imagen;
      }
    },
    alPulsarTecla(evento: KeyboardEvent): void {
      if (evento.key === "Escape") {
        evento.preventDefault();
        this.cerrar();
        return;
      }
      if (evento.key === "ArrowLeft" || evento.key === "ArrowRight") {
        if (
          evento.defaultPrevented ||
          evento.altKey ||
          evento.ctrlKey ||
          evento.metaKey ||
          evento.shiftKey ||
          esCampoEditable(evento.target)
        ) {
          return;
        }
        evento.preventDefault();
        this.navegar(evento.key === "ArrowLeft" ? this.vecinas.anterior : this.vecinas.siguiente);
        return;
      }
      if (evento.key !== "Tab") return;
      const dialogo = this.$refs.dialogo;
      if (!(dialogo instanceof HTMLElement)) return;
      const enfocables = Array.from(
        dialogo.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (!primero || !ultimo) {
        evento.preventDefault();
        dialogo.focus();
        return;
      }
      const activo = document.activeElement;
      const fuera = !dialogo.contains(activo);
      if (evento.shiftKey) {
        if (activo === primero || activo === dialogo || fuera) {
          evento.preventDefault();
          ultimo.focus();
        }
      } else if (activo === ultimo || activo === dialogo || fuera) {
        evento.preventDefault();
        primero.focus();
      }
    },
  },
});
</script>

<template>
  <div class="ficha-capa">
    <div class="ficha-fondo" aria-hidden="true" @click="cerrar"></div>
    <section
      ref="dialogo"
      class="ficha-dialogo panel"
      :class="{ 'ficha-dialogo-rival': contenido.tipo === 'rival' }"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="`${idBase}-titulo`"
      :aria-describedby="`${idBase}-subtitulo`"
      tabindex="-1"
      :data-ficha="contenido.id"
      @keydown="alPulsarTecla"
    >
      <span class="ficha-esquina ficha-esquina-sup-izq" aria-hidden="true" />
      <span class="ficha-esquina ficha-esquina-sup-der" aria-hidden="true" />
      <span class="ficha-esquina ficha-esquina-inf-izq" aria-hidden="true" />
      <span class="ficha-esquina ficha-esquina-inf-der" aria-hidden="true" />

      <button
        class="ficha-cerrar"
        type="button"
        :aria-label="t('ficha.cerrar', { personaje: contenido.nombre })"
        @click="cerrar"
      >
        <img
          class="ficha-cerrar-icono"
          :src="rutaPublica('/art/jade-vi/cerrar.webp')"
          alt=""
          aria-hidden="true"
          width="128"
          height="128"
          decoding="async"
        >
      </button>

      <button
        class="ficha-nav ficha-nav-anterior"
        type="button"
        :aria-label="etiquetaAnterior"
        @click="navegar(vecinas.anterior)"
      >
        <img
          class="ficha-nav-icono ficha-nav-icono-anterior"
          :src="rutaPublica('/art/jade-vi/portada/botones/continuar.webp')"
          alt=""
          aria-hidden="true"
          width="128"
          height="128"
          decoding="async"
        >
      </button>

      <button
        class="ficha-nav ficha-nav-siguiente"
        type="button"
        :aria-label="etiquetaSiguiente"
        @click="navegar(vecinas.siguiente)"
      >
        <img
          class="ficha-nav-icono"
          :src="rutaPublica('/art/jade-vi/portada/botones/continuar.webp')"
          alt=""
          aria-hidden="true"
          width="128"
          height="128"
          decoding="async"
        >
      </button>

      <div class="ficha-cuerpo" :class="{ 'ficha-cuerpo-navegada': navegado }">
        <figure :key="`imagen-${contenido.id}`" class="ficha-ilustracion">
          <img
            class="ficha-imagen"
            :src="contenido.imagen"
            :alt="t('ficha.ilustracion', { personaje: contenido.nombre })"
            width="1024"
            height="1536"
            decoding="async"
          >
        </figure>

        <div class="ficha-contenido">
          <div :key="`texto-${contenido.id}`" class="ficha-narrativa">
            <h2 :id="`${idBase}-titulo`" class="ficha-nombre">{{ contenido.nombre }}</h2>
            <p :id="`${idBase}-subtitulo`" class="ficha-subtitulo">{{ contenido.subtitulo }}</p>
            <p v-if="contenido.dificultad" class="ficha-dificultad">{{ contenido.dificultad }}</p>
            <img
              class="ficha-separador"
              :src="rutaPublica('/art/jade-vi/ornamentos/separador.webp')"
              alt=""
              aria-hidden="true"
              width="256"
              height="34"
              decoding="async"
            >
            <p class="ficha-historia">{{ contenido.historia }}</p>
            <blockquote class="ficha-cita">
              <p>«{{ contenido.cita }}»</p>
            </blockquote>
          </div>
          <img
            v-if="puedeElegir"
            class="ficha-separador ficha-separador-accion"
            :src="rutaPublica('/art/jade-vi/ornamentos/separador.webp')"
            alt=""
            aria-hidden="true"
            width="256"
            height="34"
            decoding="async"
          >
          <div v-if="puedeElegir" class="ficha-acciones">
            <button class="boton primario ficha-elegir" type="button" @click="elegir">
              {{ etiquetaElegir }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ficha-capa {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: 1.85rem clamp(1.85rem, 2.6vw, 2.4rem);
  overflow: visible;
  background: var(--jv-overlay);
}

.ficha-fondo {
  position: absolute;
  inset: 0;
}

.ficha-modal-enter-active {
  animation: ficha-velo var(--jv-dur-entrada) ease both;
}

.ficha-modal-leave-active {
  animation: ficha-velo-salida calc(var(--jv-dur-entrada) * 0.7) ease both;
  pointer-events: none;
}

.ficha-modal-enter-active .ficha-dialogo {
  animation: ficha-entrada var(--jv-dur-entrada) var(--jv-curva) both;
}

.ficha-modal-leave-active .ficha-dialogo {
  animation: ficha-salida calc(var(--jv-dur-entrada) * 0.7) var(--jv-curva) both;
}

.ficha-dialogo {
  position: relative;
  width: min(100%, 1040px);
  max-height: min(calc(100dvh - 3.7rem), 820px);
  overflow: visible;
  padding: 0;
  border: 2px solid color-mix(in srgb, var(--jv-gold) 88%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background:
    var(--jv-grano),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--jv-surface) 96%, var(--jv-paper-1)),
      color-mix(in srgb, var(--jv-surface) 92%, var(--jv-lacquer))
    );
  background-blend-mode: soft-light, normal;
  box-shadow: 0 28px 70px -28px rgba(0, 0, 0, 0.92);
  color: var(--jv-text);
}

.ficha-dialogo::after {
  content: "";
  position: absolute;
  inset: 4px;
  z-index: 2;
  border: 2px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-gold-bright));
  border-radius: calc(var(--jv-radius-m) - 3px);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--jv-lacquer) 88%, var(--jv-jade-panel-3));
  pointer-events: none;
}

.ficha-dialogo:focus {
  outline: none;
}

.ficha-dialogo:focus-visible {
  outline: 3px solid var(--jv-focus);
  outline-offset: 3px;
}

.ficha-cuerpo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-height: inherit;
  overflow-y: auto;
  border-radius: inherit;
  overscroll-behavior: contain;
}

.ficha-esquina {
  position: absolute;
  z-index: 3;
  width: clamp(38px, 4.4vw, 56px);
  height: clamp(38px, 4.4vw, 56px);
  background: url("/art/jade-vi/duelo/esquina-imperial.svg") center / contain no-repeat;
  opacity: 0.95;
  pointer-events: none;
}

.ficha-esquina-sup-izq {
  top: 6px;
  left: 6px;
}

.ficha-esquina-sup-der {
  top: 6px;
  right: 6px;
  transform: rotate(90deg);
}

.ficha-esquina-inf-izq {
  bottom: 6px;
  left: 6px;
  transform: rotate(270deg);
}

.ficha-esquina-inf-der {
  right: 6px;
  bottom: 6px;
  transform: rotate(180deg);
}

.ficha-cerrar,
.ficha-nav {
  position: absolute;
  z-index: 4;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  min-height: 44px;
  padding: 0.32rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 76%, var(--jv-border));
  border-radius: 999px;
  background: color-mix(in srgb, var(--jv-lacquer) 82%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 26%, transparent),
    0 6px 16px -8px rgba(0, 0, 0, 0.85);
  transform: var(--ficha-control-transform);
  transition:
    border-color var(--jv-dur-micro) ease,
    box-shadow var(--jv-dur-micro) ease,
    transform var(--jv-dur-micro) var(--jv-curva);
}

.ficha-cerrar {
  --ficha-control-transform: translateX(-50%);
  top: -23px;
  left: 50%;
  right: auto;
}

.ficha-nav {
  --ficha-control-transform: translateY(-50%);
  top: 50%;
}

.ficha-nav-anterior {
  left: -23px;
}

.ficha-nav-siguiente {
  right: -23px;
}

.ficha-cerrar:hover,
.ficha-nav:hover {
  border-color: var(--jv-gold-bright);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 38%, transparent),
    0 8px 18px -8px rgba(0, 0, 0, 0.9);
  transform: var(--ficha-control-transform) scale(1.06);
}

.ficha-cerrar:active,
.ficha-nav:active {
  transform: var(--ficha-control-transform) scale(0.98);
}

.ficha-cerrar:focus-visible,
.ficha-nav:focus-visible {
  outline: 3px solid var(--jv-focus);
  outline-offset: 3px;
}

.ficha-cerrar-icono,
.ficha-nav-icono {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.ficha-nav-icono-anterior {
  transform: scaleX(-1);
}

.ficha-ilustracion {
  display: grid;
  place-items: center;
  min-width: 0;
  margin: 0;
  padding: clamp(0.65rem, 1.8vw, 1.2rem);
  border-right: 1px solid color-mix(in srgb, var(--jv-gold) 82%, var(--jv-border));
  background:
    radial-gradient(
      ellipse at 50% 20%,
      color-mix(in srgb, var(--jv-gold-bright) 20%, transparent),
      transparent 62%
    ),
    linear-gradient(180deg, rgba(4, 18, 14, 0.06), rgba(3, 14, 11, 0.34)),
    var(--jv-textura-panel-jade) center / 176px auto repeat,
    linear-gradient(165deg, var(--jv-jade-panel-1), var(--jv-jade-panel-2) 52%, var(--jv-jade-panel-3));
  background-blend-mode: normal, normal, soft-light, normal;
}

.ficha-dialogo-rival .ficha-ilustracion {
  background:
    radial-gradient(ellipse at 50% 20%, color-mix(in srgb, #f3d89a 22%, transparent), transparent 62%),
    linear-gradient(180deg, rgba(24, 5, 3, 0.08), rgba(10, 2, 1, 0.42)),
    var(--jv-textura-panel-cinabrio) center / 184px auto repeat,
    linear-gradient(165deg, #742821, #521814 56%, #2a0907);
  background-blend-mode: normal, normal, soft-light, normal;
}

.ficha-imagen {
  display: block;
  width: 100%;
  height: auto;
  max-height: min(86dvh, 760px);
  object-fit: contain;
  object-position: center;
}

.ficha-contenido {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.65rem;
  min-width: 0;
  padding: clamp(1rem, 2.4vw, 1.85rem);
  padding-top: clamp(2.6rem, 4.6vw, 3.4rem);
  overflow-wrap: anywhere;
  background: linear-gradient(180deg, var(--jv-ficha-contenido-1), var(--jv-ficha-contenido-2));
}

.ficha-narrativa {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
}

.ficha-nombre {
  margin: 0;
  background-image: var(--jv-title-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-gold);
  font-family: var(--jv-font-display);
  font-size: clamp(1.55rem, 2.8vw, 2.15rem);
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
  -webkit-text-fill-color: transparent;
}

.ficha-subtitulo {
  margin: 0;
  color: var(--jv-gold);
  font-family: var(--jv-font-title);
  font-size: 1rem;
  font-style: italic;
  font-weight: 600;
  line-height: 1.4;
  text-align: center;
  text-wrap: balance;
}

.ficha-dificultad {
  margin: 0.1rem 0 0;
  padding: 0 0 0 0.28em;
  color: var(--jv-gold);
  font-family: var(--jv-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.28em;
  text-align: center;
  text-transform: uppercase;
}

.ficha-separador {
  display: block;
  align-self: center;
  width: min(200px, 60%);
  height: auto;
  margin: 0.1rem auto;
  opacity: 0.9;
  pointer-events: none;
}

.ficha-historia {
  margin: 0.15rem 0 0;
  color: var(--jv-text);
  font-size: 0.98rem;
  line-height: 1.65;
  text-align: left;
}

.ficha-cita {
  margin: 0.4rem 0 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: var(--jv-gold);
  font-family: var(--jv-font-title);
  font-size: 1.05rem;
  font-style: italic;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  text-wrap: balance;
}

.ficha-cita p {
  margin: 0;
}

.ficha-acciones {
  display: flex;
  justify-content: center;
  padding-top: 0.9rem;
}

.ficha-elegir.boton.primario {
  --boton-textura: var(--jv-boton-jade);
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: min(100%, 360px);
  min-width: 190px;
  min-height: 52px;
  margin: 0;
  padding: 0 0.35rem 0.22rem;
  border: 12px solid transparent;
  border-image-source: var(--boton-textura);
  border-image-slice: 20 fill;
  border-image-width: 12px;
  border-image-repeat: stretch;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: #f0d48e;
  font-family: var(--jv-font);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
  transition:
    filter var(--jv-dur-micro) var(--jv-curva),
    transform var(--jv-dur-micro) var(--jv-curva);
}

.ficha-elegir.boton.primario:focus-visible {
  outline: 3px solid var(--jv-jade-panel-gold);
  outline-offset: 3px;
}

.ficha-elegir.boton.primario:hover:not(:disabled) {
  border-color: transparent;
  background: none;
  box-shadow: none;
  filter: brightness(1.13) saturate(1.04);
  transform: translateY(-1px);
}

.ficha-elegir.boton.primario:active:not(:disabled) {
  background: none;
  box-shadow: none;
  filter: brightness(0.98);
  transform: translateY(0);
}

@keyframes ficha-velo {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes ficha-velo-salida {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

@keyframes ficha-entrada {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes ficha-salida {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

.ficha-cuerpo-navegada .ficha-imagen,
.ficha-cuerpo-navegada .ficha-narrativa {
  animation: ficha-intercambio var(--jv-dur-entrada) ease both;
}

@keyframes ficha-intercambio {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (max-width: 760px) {
  .ficha-capa {
    padding: 1.85rem 1.85rem 1rem;
  }

  .ficha-dialogo {
    max-height: min(calc(100dvh - 3.2rem), 92dvh);
    border-radius: var(--jv-radius-m);
  }

  .ficha-cuerpo {
    grid-template-columns: minmax(0, 1fr);
  }

  .ficha-esquina {
    width: 34px;
    height: 34px;
  }

  .ficha-esquina-sup-izq,
  .ficha-esquina-sup-der {
    top: 4px;
  }

  .ficha-esquina-sup-izq,
  .ficha-esquina-inf-izq {
    left: 4px;
  }

  .ficha-esquina-sup-der,
  .ficha-esquina-inf-der {
    right: 4px;
  }

  .ficha-esquina-inf-izq,
  .ficha-esquina-inf-der {
    bottom: 4px;
  }

  .ficha-ilustracion {
    padding: 1.75rem 0.75rem 0.5rem;
    border-right: 0;
    border-bottom: 1px solid color-mix(in srgb, var(--jv-gold) 82%, var(--jv-border));
    border-radius: var(--jv-radius-m) var(--jv-radius-m) 0 0;
  }

  .ficha-imagen {
    width: auto;
    max-width: 100%;
    height: auto;
    max-height: min(38dvh, 340px);
  }

  .ficha-contenido {
    padding: 0.9rem 1rem 1.1rem;
    gap: 0.45rem;
  }

  .ficha-separador {
    width: min(160px, 54%);
  }

  .ficha-elegir.boton.primario {
    width: 100%;
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ficha-capa,
  .ficha-dialogo,
  .ficha-capa.ficha-modal-enter-active,
  .ficha-capa.ficha-modal-leave-active,
  .ficha-modal-enter-active .ficha-dialogo,
  .ficha-modal-leave-active .ficha-dialogo,
  .ficha-cerrar,
  .ficha-nav,
  .ficha-elegir,
  .ficha-cuerpo-navegada .ficha-imagen,
  .ficha-cuerpo-navegada .ficha-narrativa {
    animation: none;
    transition: none;
  }
}
</style>
