<script lang="ts">
/**
 * Preparación de partida de Jade VI: componente controlado que lee las
 * preferencias, emite cambios parciales y pide empezar la partida.
 */
import { defineComponent, type PropType } from "vue";
import {
  COLORES,
  type ColorElegido,
  MODOS_JUEGO,
  type ModoJuego,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
} from "../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../ia/index.ts";
import {
  type Bando,
  crearEstadoInicial,
  type EstadoPartida,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import type { Apariencia, Preferencias } from "../persistencia/index.ts";
import { RETRATO_PERSONAJE, RETRATO_RIVAL } from "./arte.ts";
import TableroAjedrez from "./TableroAjedrez.vue";
import { type ClaveTexto, t } from "./textos.ts";

interface VarianteVista {
  readonly id: VarianteId;
  readonly nombre: string;
  readonly descripcion: string;
  readonly fila: string;
  readonly promociones: string;
  readonly estado: EstadoPartida;
}

interface OpcionTexto<T extends string> {
  readonly id: T;
  readonly nombre: string;
  readonly descripcion?: string;
}

interface RetratoVista<T extends string> {
  readonly id: T;
  readonly nombre: string;
  readonly descripcion: string;
  readonly retrato: string;
}

const OPCIONES_APARIENCIA: readonly { readonly id: Apariencia; readonly clave: ClaveTexto }[] = [
  { id: "", clave: "config.apariencia.auto" },
  { id: "light", clave: "config.apariencia.claro" },
  { id: "dark", clave: "config.apariencia.oscuro" },
];

export default defineComponent({
  name: "PreparacionPartida",
  components: { TableroAjedrez },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    cambiar: (cambio: Partial<Preferencias>): boolean =>
      typeof cambio === "object" && cambio !== null && Object.keys(cambio).length > 0,
    empezar: (): boolean => true,
  },
  computed: {
    variantes(): readonly VarianteVista[] {
      return Object.values(VARIANTES).map((variante) => ({
        id: variante.id,
        nombre: variante.nombre,
        descripcion: t(`config.variante.desc.${variante.id}` as ClaveTexto),
        fila: t("config.variante.fila", { fila: variante.filaPrincipal }),
        promociones: t("config.variante.promociones", {
          piezas: variante.promociones.map((pieza) => t(`pieza.${pieza}` as ClaveTexto)).join(", "),
        }),
        estado: crearEstadoInicial(variante.id),
      }));
    },
    colores(): readonly OpcionTexto<ColorElegido>[] {
      return COLORES.map((color) => ({
        id: color,
        nombre: t(`config.color.${color}` as ClaveTexto),
      }));
    },
    modos(): readonly OpcionTexto<ModoJuego>[] {
      return MODOS_JUEGO.map((modo) => ({
        id: modo,
        nombre: t(`modo.${modo}` as ClaveTexto),
        descripcion: t(`modo.${modo}.desc` as ClaveTexto),
      }));
    },
    personajes(): readonly RetratoVista<PersonajeHumano>[] {
      return PERSONAJES_HUMANOS.map((personaje) => ({
        id: personaje,
        nombre: t(`personaje.${personaje}` as ClaveTexto),
        descripcion: t(`personaje.${personaje}.desc` as ClaveTexto),
        retrato: RETRATO_PERSONAJE[personaje],
      }));
    },
    niveles(): readonly RetratoVista<NivelIa>[] {
      return NIVELES_IA.map((nivel) => ({
        id: nivel,
        nombre: t(`rival.${nivel}`),
        descripcion: t(`nivel.${nivel}.desc` as ClaveTexto),
        retrato: RETRATO_RIVAL[nivel],
      }));
    },
    personajeElegido(): RetratoVista<PersonajeHumano> {
      const elegido =
        this.personajes.find((item) => item.id === this.preferencias.personaje) ?? this.personajes[0];
      return elegido as RetratoVista<PersonajeHumano>;
    },
    rivalElegido(): RetratoVista<NivelIa> {
      const elegido = this.niveles.find((item) => item.id === this.preferencias.nivel) ?? this.niveles[0];
      return elegido as RetratoVista<NivelIa>;
    },
    apariencias(): readonly { readonly id: Apariencia; readonly nombre: string }[] {
      return OPCIONES_APARIENCIA.map((opcion) => ({ id: opcion.id, nombre: t(opcion.clave) }));
    },
    claveComienza(): ClaveTexto {
      if (this.preferencias.color === "blancas") return "config.comienza.humano";
      if (this.preferencias.color === "negras") return "config.comienza.maquina";
      return "config.comienza.aleatorio";
    },
    varianteElegida(): VarianteVista {
      const elegida =
        this.variantes.find((item) => item.id === this.preferencias.variante) ?? this.variantes[0];
      return elegida as VarianteVista;
    },
    orientacionPrevia(): Bando {
      return this.preferencias.color === "negras" ? "negras" : "blancas";
    },
    resumen(): string {
      return t("config.resumen", {
        variante: this.varianteElegida.nombre,
        nivel: t(`nivel.${this.preferencias.nivel}` as ClaveTexto),
        modo: t(`modo.${this.preferencias.modo}` as ClaveTexto),
        color: t(`config.color.${this.preferencias.color}` as ClaveTexto),
      });
    },
  },
  methods: {
    t,
    emitir(cambio: Partial<Preferencias>): void {
      this.$emit("cambiar", cambio);
    },
    alCambiarCasilla(campo: "ayudas" | "sonido", evento: Event): void {
      const origen = evento.target as HTMLInputElement | null;
      this.emitir({ [campo]: origen?.checked === true } as Partial<Preferencias>);
    },
    empezar(): void {
      this.$emit("empezar");
    },
  },
});
</script>

<template>
  <div class="preparacion">
    <div class="preparacion-opciones">
      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.variante") }}</legend>
        <div class="rejilla variantes">
          <label
            v-for="variante in variantes"
            :key="variante.id"
            class="tarjeta variante"
            :class="{ seleccionada: preferencias.variante === variante.id }"
            :data-variante="variante.id"
          >
            <input
              class="control"
              type="radio"
              name="variante"
              :value="variante.id"
              :checked="preferencias.variante === variante.id"
              @change="emitir({ variante: variante.id })"
            >
            <span class="tarjeta-cabecera">
              <span class="tarjeta-nombre">{{ variante.nombre }}</span>
              <span v-if="preferencias.variante === variante.id" class="chip seleccion">
                {{ t("inicio.seleccionado") }}
              </span>
            </span>
            <span class="tarjeta-desc">{{ variante.descripcion }}</span>
            <span class="etiquetas">
              <span class="chip">{{ variante.fila }}</span>
              <span class="chip">{{ variante.promociones }}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <div class="rejilla-selectores">
        <fieldset class="seccion panel">
          <legend class="etiqueta">{{ t("config.color") }}</legend>
          <div class="opciones-linea">
            <label
              v-for="color in colores"
              :key="color.id"
              class="opcion"
              :class="{ seleccionada: preferencias.color === color.id }"
            >
              <input
                class="control"
                type="radio"
                name="color"
                :value="color.id"
                :checked="preferencias.color === color.id"
                @change="emitir({ color: color.id })"
              >
              <span>{{ color.nombre }}</span>
            </label>
          </div>
          <p class="nota">{{ t("config.colorNota") }}</p>
        </fieldset>

        <fieldset class="seccion panel">
          <legend class="etiqueta">{{ t("config.modo") }}</legend>
          <div class="lista-opciones">
            <label
              v-for="modo in modos"
              :key="modo.id"
              class="opcion opcion-bloque"
              :class="{ seleccionada: preferencias.modo === modo.id }"
            >
              <input
                class="control"
                type="radio"
                name="modo"
                :value="modo.id"
                :checked="preferencias.modo === modo.id"
                @change="emitir({ modo: modo.id })"
              >
              <span class="opcion-texto">
                <span class="opcion-nombre">{{ modo.nombre }}</span>
                <span class="opcion-desc">{{ modo.descripcion }}</span>
              </span>
            </label>
          </div>
          <p v-if="preferencias.modo === 'mejor_de_tres'" class="nota">{{ t("config.rondaSerie") }}</p>
        </fieldset>
      </div>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.personaje") }}</legend>
        <div class="rejilla retratos">
          <label
            v-for="personaje in personajes"
            :key="personaje.id"
            class="tarjeta retrato-tarjeta"
            :class="{ seleccionada: preferencias.personaje === personaje.id }"
          >
            <input
              class="control"
              type="radio"
              name="personaje"
              :value="personaje.id"
              :checked="preferencias.personaje === personaje.id"
              @change="emitir({ personaje: personaje.id })"
            >
            <img
              class="retrato-opcion"
              :src="personaje.retrato"
              :alt="t('retrato.personaje', { personaje: personaje.nombre })"
              width="434"
              height="362"
              loading="lazy"
              decoding="async"
            >
            <span class="tarjeta-nombre">{{ personaje.nombre }}</span>
            <span class="tarjeta-desc">{{ personaje.descripcion }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.nivel") }}</legend>
        <div class="rejilla retratos">
          <label
            v-for="nivel in niveles"
            :key="nivel.id"
            class="tarjeta retrato-tarjeta"
            :class="{ seleccionada: preferencias.nivel === nivel.id }"
          >
            <input
              class="control"
              type="radio"
              name="nivel"
              :value="nivel.id"
              :checked="preferencias.nivel === nivel.id"
              @change="emitir({ nivel: nivel.id })"
            >
            <img
              class="retrato-opcion"
              :src="nivel.retrato"
              :alt="t('retrato.rival', { rival: nivel.nombre })"
              width="434"
              height="362"
              loading="lazy"
              decoding="async"
            >
            <span class="tarjeta-nombre">{{ nivel.nombre }}</span>
            <span class="chip">{{ t(`nivel.${nivel.id}` as ClaveTexto) }}</span>
            <span class="tarjeta-desc">{{ nivel.descripcion }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.ajustes") }}</legend>
        <div class="rejilla ajustes">
          <label class="opcion opcion-bloque" :class="{ seleccionada: preferencias.ayudas }">
            <input
              class="control"
              type="checkbox"
              name="ayudas"
              :checked="preferencias.ayudas"
              @change="alCambiarCasilla('ayudas', $event)"
            >
            <span class="opcion-texto">
              <span class="opcion-nombre">{{ t("config.ayudas") }}</span>
              <span class="opcion-desc">{{ t("config.ayudasDesc") }}</span>
            </span>
          </label>

          <label class="opcion opcion-bloque" :class="{ seleccionada: preferencias.sonido }">
            <input
              class="control"
              type="checkbox"
              name="sonido"
              :checked="preferencias.sonido"
              @change="alCambiarCasilla('sonido', $event)"
            >
            <span class="opcion-texto">
              <span class="opcion-nombre">{{ t("config.sonido") }}</span>
              <span class="opcion-desc">{{ t("config.sonidoDesc") }}</span>
            </span>
          </label>

          <fieldset class="ajuste-apariencia">
            <legend class="opcion-nombre">{{ t("config.apariencia") }}</legend>
            <div class="opciones-linea">
              <label
                v-for="apariencia in apariencias"
                :key="apariencia.id || 'auto'"
                class="opcion opcion-apariencia"
                :class="{ seleccionada: preferencias.apariencia === apariencia.id }"
              >
                <input
                  class="control"
                  type="radio"
                  name="apariencia"
                  :value="apariencia.id"
                  :checked="preferencias.apariencia === apariencia.id"
                  @change="emitir({ apariencia: apariencia.id })"
                >
                <span>{{ apariencia.nombre }}</span>
              </label>
            </div>
          </fieldset>
        </div>
      </fieldset>
    </div>

    <aside class="seccion panel resumen" aria-labelledby="preparacion-resumen">
      <header class="resumen-cabecera">
        <h2 id="preparacion-resumen" class="etiqueta">{{ t("config.previa") }}</h2>
        <span class="chip variante-chip">{{ varianteElegida.nombre }}</span>
      </header>

      <div class="previa-personajes">
        <figure class="previa-personaje">
          <span class="etiqueta">{{ t("config.personajeElegido") }}</span>
          <img
            class="previa-retrato"
            :src="personajeElegido.retrato"
            :alt="t('retrato.personaje', { personaje: personajeElegido.nombre })"
            width="434"
            height="362"
            decoding="async"
          >
          <figcaption class="previa-texto">
            <strong class="previa-nombre">{{ personajeElegido.nombre }}</strong>
            <span class="previa-desc">{{ personajeElegido.descripcion }}</span>
          </figcaption>
        </figure>

        <figure class="previa-personaje">
          <span class="etiqueta">{{ t("config.rivalElegido") }}</span>
          <img
            class="previa-retrato"
            :src="rivalElegido.retrato"
            :alt="t('retrato.rival', { rival: rivalElegido.nombre })"
            width="434"
            height="362"
            decoding="async"
          >
          <figcaption class="previa-texto">
            <strong class="previa-nombre">{{ rivalElegido.nombre }}</strong>
            <span class="chip">{{ t(`nivel.${rivalElegido.id}` as ClaveTexto) }}</span>
            <span class="previa-desc">{{ rivalElegido.descripcion }}</span>
          </figcaption>
        </figure>
      </div>

      <figure
        class="previa-tablero"
        :aria-label="t('config.variante.previa', { nombre: varianteElegida.nombre })"
      >
        <TableroAjedrez
          :estado="varianteElegida.estado"
          :orientacion="orientacionPrevia"
          solo-lectura
          compacto
        />
      </figure>

      <p class="resumen-texto">{{ resumen }}</p>
      <p class="resumen-comienza">
        <span class="etiqueta">{{ t("config.comienza") }}</span>
        <strong>{{ t(claveComienza) }}</strong>
      </p>
      <button type="button" class="boton primario" @click="empezar">{{ t("config.empezar") }}</button>
    </aside>
  </div>
</template>

<style scoped>
.preparacion {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.82fr);
  align-items: start;
  gap: clamp(1rem, 2vw, 1.5rem);
  padding-block: 0.25rem 1.5rem;
  min-width: 0;
}

.preparacion-opciones {
  display: grid;
  gap: 0.85rem;
  min-width: 0;
}

.seccion {
  margin: 0;
  padding: 0.85rem 0.95rem 0.95rem;
  min-width: 0;
}

.seccion > legend {
  padding-inline: 0.45rem;
}

.rejilla {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
}

.variantes {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 165px), 1fr));
  gap: 0.55rem;
}

.rejilla-selectores {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 0.85rem;
  align-items: stretch;
}

.lista-opciones {
  display: grid;
  gap: 0.4rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
}

.retratos {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem;
}

.ajustes {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
}

.tarjeta,
.opcion {
  position: relative;
  display: flex;
  min-width: 0;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-surface-2) 82%, transparent);
  color: var(--jv-text);
  cursor: pointer;
  transition:
    border-color var(--jv-dur-micro) ease,
    background-color var(--jv-dur-micro) ease;
}

.tarjeta {
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.7rem;
}

.opcion {
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.45rem 0.75rem;
}

.control {
  position: absolute;
  top: 0.35rem;
  left: 0.35rem;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
}

.tarjeta.variante {
  border-top: 3px solid
    color-mix(in srgb, var(--variante-acento, var(--jv-accent-jade)) 75%, var(--jv-border));
}

.tarjeta.variante[data-variante="imperial"] {
  --variante-acento: var(--jv-accent-jade);
}

.tarjeta.variante[data-variante="caballeria"] {
  --variante-acento: var(--jv-gold);
}

.tarjeta.variante[data-variante="los-alamos"] {
  --variante-acento: var(--jv-accent-cinnabar);
}

.tarjeta-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}

.tarjeta-nombre {
  background-image: var(--jv-title-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  font-family: var(--jv-font-display);
  font-size: 0.82rem;
  font-weight: 700;
  line-height: var(--jv-leading-display);
  -webkit-text-fill-color: transparent;
}

.tarjeta-desc,
.opcion-desc,
.nota {
  color: var(--jv-text-soft);
  font-size: 0.84rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.etiquetas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.variante .chip {
  padding: 0.1rem 0.42rem;
  font-size: 0.68rem;
}

.seleccion {
  border-color: var(--jv-accent-jade);
  color: var(--jv-accent-jade);
}

.opciones-linea {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.opcion-bloque {
  align-items: flex-start;
  width: 100%;
  padding: 0.55rem 0.65rem;
}

.opcion-texto {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.opcion-nombre {
  font-weight: 700;
}

.ajuste-apariencia {
  display: flex;
  flex-direction: column;
  grid-column: 1 / -1;
  gap: 0.35rem;
  min-width: 0;
  margin: 0;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-surface-2) 82%, transparent);
}

.ajuste-apariencia > legend {
  padding: 0;
}

.opcion-apariencia {
  min-height: 40px;
  padding: 0.3rem 0.55rem;
  font-size: 0.9rem;
}

.nota {
  margin: 0.55rem 0 0;
}

.retrato-tarjeta {
  align-items: center;
  gap: 0.22rem;
  padding: 0.55rem 0.4rem;
  text-align: center;
}

.retrato-opcion {
  width: min(100%, 104px);
  height: auto;
  aspect-ratio: 434 / 362;
  object-fit: cover;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-3);
}

.retrato-tarjeta .tarjeta-nombre {
  background-image: none;
  color: var(--jv-gold);
  font-size: 0.84rem;
  line-height: 2.05;
  -webkit-text-fill-color: currentColor;
}

.retrato-tarjeta .tarjeta-desc {
  font-size: 0.78rem;
  line-height: 1.35;
}

.retrato-tarjeta .chip {
  padding: 0.08rem 0.38rem;
  font-size: 0.66rem;
}

.resumen {
  position: sticky;
  top: 1rem;
  display: grid;
  gap: 0.75rem;
  align-content: start;
  padding: 0.95rem 1rem 1.05rem;
  border-color: color-mix(in srgb, var(--jv-gold) 62%, var(--jv-border));
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 0% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 12%, transparent),
      transparent 62%
    ),
    linear-gradient(
      166deg,
      color-mix(in srgb, var(--jv-surface) 94%, var(--jv-paper-1)),
      color-mix(in srgb, var(--jv-surface) 92%, var(--jv-lacquer))
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 22%, transparent),
    inset 0 0 24px color-mix(in srgb, var(--jv-lacquer) 22%, transparent),
    var(--jv-shadow);
}

.resumen-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
}

.resumen-cabecera h2 {
  margin: 0;
}

.variante-chip {
  border-color: color-mix(in srgb, var(--jv-gold) 64%, var(--jv-border));
}

.previa-personajes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
}

.previa-personaje {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.28rem;
  min-width: 0;
  margin: 0;
  padding: 0.55rem 0.45rem 0.6rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background:
    var(--jv-grano), radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.12), transparent 58%),
    linear-gradient(
      165deg,
      var(--jv-jade-panel-1) 0%,
      var(--jv-jade-panel-2) 52%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 20px rgba(0, 0, 0, 0.28),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
  text-align: center;
}

.previa-personaje .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-text);
  font-size: 0.58rem;
  letter-spacing: 0.12em;
}

.previa-retrato {
  display: block;
  width: min(100%, 112px);
  height: auto;
  aspect-ratio: 434 / 362;
  object-fit: cover;
  border: 1px solid color-mix(in srgb, var(--jv-gold-bright) 45%, transparent);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-3);
  box-shadow: 0 8px 16px -10px rgba(0, 0, 0, 0.7);
}

.previa-texto {
  display: grid;
  justify-items: center;
  gap: 0.12rem;
  min-width: 0;
}

.previa-nombre {
  background-image: none;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font-display);
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 2.05;
  -webkit-text-fill-color: currentColor;
}

.previa-desc {
  color: var(--jv-jade-panel-text-soft);
  font-size: 0.76rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.previa-personaje .chip {
  border-color: color-mix(in srgb, var(--jv-gold) 66%, transparent);
  background: color-mix(in srgb, var(--jv-lacquer) 30%, transparent);
  color: var(--jv-jade-panel-text);
}

.previa-tablero {
  display: block;
  margin: 0;
  padding: clamp(0.5rem, 1.2vw, 0.7rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 58%, var(--jv-border));
  border-radius: var(--jv-radius-xl);
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 18%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--jv-surface) 92%, transparent);
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 24%, transparent),
    var(--jv-shadow-soft);
}

.previa-tablero :deep(.tablero) {
  width: 100%;
  max-width: 360px;
  margin-inline: auto;
}

.resumen-texto {
  margin: 0;
  font-family: var(--jv-font-title);
  font-size: 1rem;
  line-height: 1.35;
}

.resumen-comienza {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem;
  margin: 0;
}

.resumen-comienza .etiqueta {
  margin: 0;
}

.resumen .boton {
  width: 100%;
}

.tarjeta:hover,
.opcion:hover {
  border-color: var(--jv-border-strong);
}

.tarjeta.variante:hover {
  border-color: var(--variante-acento);
}

.tarjeta:focus-within,
.opcion:focus-within {
  outline: 3px solid var(--jv-focus);
  outline-offset: 2px;
}

.tarjeta.seleccionada,
.opcion.seleccionada {
  border-color: var(--jv-accent-jade);
  background: color-mix(in srgb, var(--jv-accent-jade) 14%, var(--jv-surface));
  box-shadow: inset 0 0 0 1px var(--jv-accent-jade);
}

.tarjeta.variante.seleccionada {
  border-color: var(--variante-acento);
  background: color-mix(in srgb, var(--variante-acento) 12%, var(--jv-surface));
  box-shadow: inset 0 0 0 1px var(--variante-acento);
}

@media (max-width: 980px) {
  .preparacion {
    grid-template-columns: minmax(0, 1fr);
  }

  .resumen {
    position: static;
  }
}

@media (max-width: 720px) {
  .rejilla-selectores {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 700px) {
  .retratos {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .preparacion {
    gap: 0.9rem;
    padding-block: 0.25rem 1rem;
  }

  .seccion {
    padding: 0.75rem 0.8rem 0.85rem;
  }

  .ajustes {
    grid-template-columns: minmax(0, 1fr);
  }

  .previa-retrato {
    width: min(100%, 96px);
  }
}

@media (max-width: 460px) {
  .retratos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
