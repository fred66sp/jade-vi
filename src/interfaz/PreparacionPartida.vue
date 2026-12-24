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
import { crearEstadoInicial, type EstadoPartida, VARIANTES, type VarianteId } from "../motor/index.ts";
import type { Apariencia, Preferencias } from "../persistencia/index.ts";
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
  readonly indice: number;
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
      return PERSONAJES_HUMANOS.map((personaje, indice) => ({
        id: personaje,
        indice,
        nombre: t(`personaje.${personaje}` as ClaveTexto),
        descripcion: t(`personaje.${personaje}.desc` as ClaveTexto),
        retrato: `/art/jade-vi/personaje-${indice}.webp`,
      }));
    },
    niveles(): readonly RetratoVista<NivelIa>[] {
      return NIVELES_IA.map((nivel, indice) => ({
        id: nivel,
        indice,
        nombre: t(`rival.${nivel}`),
        descripcion: t(`nivel.${nivel}.desc` as ClaveTexto),
        retrato: `/art/jade-vi/rival-${indice}.webp`,
      }));
    },
    personajeElegido(): RetratoVista<PersonajeHumano> {
      const indice = PERSONAJES_HUMANOS.indexOf(this.preferencias.personaje);
      const personaje = PERSONAJES_HUMANOS[indice] ?? "estratega";
      return {
        id: personaje,
        indice: Math.max(indice, 0),
        nombre: t(`personaje.${personaje}` as ClaveTexto),
        descripcion: t(`personaje.${personaje}.desc` as ClaveTexto),
        retrato: `/art/jade-vi/personaje-${Math.max(indice, 0)}.webp`,
      };
    },
    rivalElegido(): RetratoVista<NivelIa> {
      const indice = NIVELES_IA.indexOf(this.preferencias.nivel);
      const nivel = NIVELES_IA[indice] ?? "normal";
      return {
        id: nivel,
        indice: Math.max(indice, 0),
        nombre: t(`rival.${nivel}`),
        descripcion: t(`nivel.${nivel}.desc` as ClaveTexto),
        retrato: `/art/jade-vi/rival-${Math.max(indice, 0)}.webp`,
      };
    },
    apariencias(): readonly { readonly id: Apariencia; readonly nombre: string }[] {
      return OPCIONES_APARIENCIA.map((opcion) => ({ id: opcion.id, nombre: t(opcion.clave) }));
    },
    claveComienza(): ClaveTexto {
      if (this.preferencias.color === "blancas") return "config.comienza.humano";
      if (this.preferencias.color === "negras") return "config.comienza.maquina";
      return "config.comienza.aleatorio";
    },
    resumen(): string {
      const variante = VARIANTES[this.preferencias.variante];
      return t("config.resumen", {
        variante: variante.nombre,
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
  <div class="preparacion contenedor">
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
          <figure
            class="previa-tablero"
            :aria-label="t('config.variante.previa', { nombre: variante.nombre })"
          >
            <TableroAjedrez :estado="variante.estado" orientacion="blancas" solo-lectura compacto />
          </figure>
        </label>
      </div>
    </fieldset>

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
            width="96"
            height="96"
            loading="lazy"
          >
          <span class="tarjeta-nombre">{{ personaje.nombre }}</span>
          <span class="tarjeta-desc">{{ personaje.descripcion }}</span>
        </label>
      </div>
      <figure class="previa panel">
        <img
          class="previa-retrato"
          :src="personajeElegido.retrato"
          :alt="t('retrato.personaje', { personaje: personajeElegido.nombre })"
          width="160"
          height="160"
        >
        <figcaption class="previa-texto">
          <span class="etiqueta">{{ t("config.personajeElegido") }}</span>
          <strong class="previa-nombre">{{ personajeElegido.nombre }}</strong>
          <span class="previa-desc">{{ personajeElegido.descripcion }}</span>
        </figcaption>
      </figure>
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
            width="96"
            height="96"
            loading="lazy"
          >
          <span class="tarjeta-nombre">{{ nivel.nombre }}</span>
          <span class="chip">{{ t(`nivel.${nivel.id}` as ClaveTexto) }}</span>
          <span class="tarjeta-desc">{{ nivel.descripcion }}</span>
        </label>
      </div>
      <figure class="previa panel">
        <img
          class="previa-retrato"
          :src="rivalElegido.retrato"
          :alt="t('retrato.rival', { rival: rivalElegido.nombre })"
          width="160"
          height="160"
        >
        <figcaption class="previa-texto">
          <span class="etiqueta">{{ t("config.rivalElegido") }}</span>
          <strong class="previa-nombre">{{ rivalElegido.nombre }}</strong>
          <span class="chip">{{ t(`nivel.${rivalElegido.id}` as ClaveTexto) }}</span>
        </figcaption>
      </figure>
    </fieldset>

    <div class="rejilla ajustes">
      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.ayudas") }}</legend>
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
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.sonido") }}</legend>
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
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.apariencia") }}</legend>
        <div class="opciones-linea">
          <label
            v-for="apariencia in apariencias"
            :key="apariencia.id || 'auto'"
            class="opcion"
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

    <section class="seccion panel resumen" aria-labelledby="preparacion-resumen">
      <h2 id="preparacion-resumen" class="etiqueta">{{ t("config.previa") }}</h2>
      <p class="resumen-texto">{{ resumen }}</p>
      <p class="resumen-comienza">
        <span class="etiqueta">{{ t("config.comienza") }}</span>
        <strong>{{ t(claveComienza) }}</strong>
      </p>
      <button type="button" class="boton primario" @click="empezar">{{ t("config.empezar") }}</button>
    </section>
  </div>
</template>

<style scoped>
.preparacion {
  display: grid;
  gap: 1.25rem;
  padding-block: 1.5rem;
  min-width: 0;
}

.seccion {
  margin: 0;
  padding: 1rem 1.1rem 1.15rem;
  min-width: 0;
}

.seccion > legend {
  padding-inline: 0.45rem;
}

.rejilla {
  display: grid;
  gap: 0.85rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
}

.retratos {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
}

.ajustes {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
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
  gap: 0.5rem;
  padding: 0.85rem;
}

.opcion {
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.5rem 0.85rem;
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

.tarjeta-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.tarjeta-nombre {
  font-family: var(--jv-font-title);
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.25;
}

.tarjeta-desc,
.opcion-desc,
.nota,
.previa-desc {
  color: var(--jv-text-soft);
  font-size: 0.92rem;
  overflow-wrap: anywhere;
}

.etiquetas {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.seleccion {
  border-color: var(--jv-accent-jade);
  color: var(--jv-accent-jade);
}

.previa-tablero {
  display: block;
  width: 100%;
  max-width: 230px;
  margin: 0.25rem auto 0;
}

.opciones-linea {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.opcion-bloque {
  align-items: flex-start;
  width: 100%;
  padding: 0.7rem 0.85rem;
}

.opcion-texto {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.opcion-nombre {
  font-weight: 700;
}

.lista-opciones {
  display: grid;
  gap: 0.6rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
}

.nota {
  margin: 0.7rem 0 0;
}

.retrato-tarjeta {
  align-items: center;
  text-align: center;
}

.retrato-opcion {
  width: 96px;
  height: 96px;
  object-fit: cover;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-3);
}

.previa {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1rem 0 0;
  padding: 0.85rem;
  background: color-mix(in srgb, var(--jv-surface-2) 78%, transparent);
}

.previa-retrato {
  flex: 0 0 auto;
  width: 112px;
  height: 112px;
  object-fit: cover;
  border: 1px solid var(--jv-border-strong);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-3);
}

.previa-texto {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.3rem;
  min-width: 0;
}

.previa-nombre {
  font-family: var(--jv-font-title);
  font-size: 1.15rem;
}

.resumen {
  display: grid;
  gap: 0.6rem;
  justify-items: start;
}

.resumen h2,
.resumen p {
  margin: 0;
}

.resumen-texto {
  font-family: var(--jv-font-title);
  font-size: 1.1rem;
}

.resumen-comienza {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
}

.tarjeta:hover,
.opcion:hover {
  border-color: var(--jv-border-strong);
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

@media (max-width: 640px) {
  .preparacion {
    gap: 1rem;
    padding-block: 1rem;
  }

  .seccion {
    padding: 0.85rem;
  }

  .previa {
    flex-direction: column;
    align-items: flex-start;
  }

  .resumen .boton {
    width: 100%;
  }
}
</style>
