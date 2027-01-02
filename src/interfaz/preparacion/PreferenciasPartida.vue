<script lang="ts">
/**
 * Opciones de la preparación de partida: variante, color, modo y ajustes.
 */
import { defineComponent, type PropType } from "vue";
import type { Preferencias } from "../../persistencia/index.ts";
import Icono from "../comun/Icono.vue";
import { vRevelar } from "../revelar.ts";
import { t } from "../textos.ts";
import {
  type AparienciaVista,
  aparienciasVista,
  type ColorVista,
  coloresVista,
  type ModoVista,
  modosVista,
  type VarianteVista,
  variantesVista,
} from "./datos.ts";

export default defineComponent({
  name: "PreferenciasPartida",
  components: { Icono },
  directives: { revelar: vRevelar },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    cambiar: (cambio: Partial<Preferencias>): boolean =>
      typeof cambio === "object" && cambio !== null && Object.keys(cambio).length > 0,
  },
  computed: {
    variantes(): readonly VarianteVista[] {
      return variantesVista();
    },
    colores(): readonly ColorVista[] {
      return coloresVista();
    },
    modos(): readonly ModoVista[] {
      return modosVista();
    },
    apariencias(): readonly AparienciaVista[] {
      return aparienciasVista();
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
  },
});
</script>

<template>
  <div class="preparacion-opciones">
    <fieldset class="seccion panel">
      <legend class="etiqueta">{{ t("config.variante") }}</legend>
      <div v-revelar.grupo class="rejilla variantes">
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
              <span aria-hidden="true">◆</span>
              {{ t("inicio.seleccionado") }}
            </span>
          </span>
          <span class="variante-fila" aria-hidden="true">
            <img
              v-for="(pieza, indice) in variante.piezas"
              :key="indice"
              class="variante-pieza"
              :src="pieza"
              alt=""
              width="256"
              height="360"
              loading="lazy"
              decoding="async"
            >
          </span>
          <span class="tarjeta-desc">{{ variante.descripcion }}</span>
          <span class="etiquetas">
            <span class="chip">{{ variante.promociones }}</span>
          </span>
        </label>
      </div>
    </fieldset>

    <div class="rejilla-selectores">
      <fieldset class="seccion panel panel-color">
        <legend class="etiqueta">{{ t("config.color") }}</legend>
        <div class="color-contenido">
          <div v-revelar.grupo class="colores">
            <label
              v-for="color in colores"
              :key="color.id"
              class="tarjeta color-tarjeta"
              :class="{ seleccionada: preferencias.color === color.id }"
              :data-color="color.id"
            >
              <input
                class="control"
                type="radio"
                name="color"
                :value="color.id"
                :checked="preferencias.color === color.id"
                @change="emitir({ color: color.id })"
              >
              <span v-if="preferencias.color === color.id" class="distintivo" aria-hidden="true">◆</span>
              <span class="color-piezas" aria-hidden="true">
                <img
                  v-for="(pieza, indice) in color.piezas"
                  :key="indice"
                  class="color-pieza"
                  :class="{ dual: color.piezas.length > 1 }"
                  :src="pieza"
                  alt=""
                  width="256"
                  height="360"
                  loading="lazy"
                  decoding="async"
                >
              </span>
              <span class="tarjeta-nombre">{{ color.nombre }}</span>
              <span v-if="preferencias.color === color.id" class="sr-only">
                {{ t("inicio.seleccionado") }}
              </span>
            </label>
          </div>
          <p class="nota">{{ t("config.colorNota") }}</p>
        </div>
      </fieldset>

      <fieldset class="seccion panel">
        <legend class="etiqueta">{{ t("config.modo") }}</legend>
        <div v-revelar.grupo class="modos">
          <label
            v-for="modo in modos"
            :key="modo.id"
            class="tarjeta modo-tarjeta"
            :class="{ seleccionada: preferencias.modo === modo.id }"
            :data-modo="modo.id"
          >
            <input
              class="control"
              type="radio"
              name="modo"
              :value="modo.id"
              :checked="preferencias.modo === modo.id"
              @change="emitir({ modo: modo.id })"
            >
            <span class="modo-cabecera">
              <span class="modo-icono" aria-hidden="true">
                <Icono :nombre="modo.icono" />
              </span>
              <span class="tarjeta-nombre">{{ modo.nombre }}</span>
              <span v-if="preferencias.modo === modo.id" class="distintivo" aria-hidden="true">◆</span>
            </span>
            <span class="tarjeta-desc">{{ modo.descripcion }}</span>
            <span v-if="preferencias.modo === modo.id" class="sr-only">
              {{ t("inicio.seleccionado") }}
            </span>
          </label>
        </div>
      </fieldset>
    </div>

    <slot />

    <fieldset class="seccion panel">
      <legend class="etiqueta">{{ t("config.ajustes") }}</legend>
      <div class="ajustes-rejilla">
        <label class="interruptor" :class="{ seleccionada: preferencias.ayudas }">
          <input
            class="control"
            type="checkbox"
            role="switch"
            name="ayudas"
            :aria-checked="preferencias.ayudas ? 'true' : 'false'"
            :checked="preferencias.ayudas"
            @change="alCambiarCasilla('ayudas', $event)"
          >
          <span class="interruptor-texto">
            <span class="opcion-nombre">{{ t("config.ayudas") }}</span>
            <span class="opcion-desc">{{ t("config.ayudasDesc") }}</span>
          </span>
          <span class="interruptor-control">
            <span class="interruptor-pista" aria-hidden="true">
              <span class="interruptor-bola" />
            </span>
          </span>
        </label>

        <label class="interruptor" :class="{ seleccionada: preferencias.sonido }">
          <input
            class="control"
            type="checkbox"
            role="switch"
            name="sonido"
            :aria-checked="preferencias.sonido ? 'true' : 'false'"
            :checked="preferencias.sonido"
            @change="alCambiarCasilla('sonido', $event)"
          >
          <span class="interruptor-texto">
            <span class="opcion-nombre">{{ t("config.sonido") }}</span>
            <span class="opcion-desc">{{ t("config.sonidoDesc") }}</span>
          </span>
          <span class="interruptor-control">
            <span class="interruptor-pista" aria-hidden="true">
              <span class="interruptor-bola" />
            </span>
          </span>
        </label>

        <fieldset class="ajuste-apariencia">
          <legend class="opcion-nombre">{{ t("config.apariencia") }}</legend>
          <div class="segmentado">
            <label
              v-for="apariencia in apariencias"
              :key="apariencia.id || 'auto'"
              class="segmento"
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
</template>

<style scoped src="../estilos/preparacion-comun.css"></style>

<style scoped src="../estilos/preparacion-preferencias.css"></style>
