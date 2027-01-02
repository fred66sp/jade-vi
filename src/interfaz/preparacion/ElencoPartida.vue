<script lang="ts">
/**
 * Elenco de personajes y adversarios disponibles para la partida.
 */
import { defineComponent, type PropType } from "vue";
import type { PersonajeHumano } from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
import type { Preferencias } from "../../persistencia/index.ts";
import type { FichaReferencia } from "../fichas.ts";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";
import { nivelesVista, type PersonajeVista, personajesVista, type RetratoVista } from "./datos.ts";

export default defineComponent({
  name: "ElencoPartida",
  directives: { revelar: vRevelar },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    "abrir-ficha": (ficha: FichaReferencia): boolean =>
      (ficha.tipo === "personaje" || ficha.tipo === "rival") && typeof ficha.id === "string",
  },
  computed: {
    personajes(): readonly PersonajeVista[] {
      return personajesVista();
    },
    niveles(): readonly RetratoVista<NivelIa>[] {
      return nivelesVista();
    },
  },
  methods: {
    t,
    abrirFichaPersonaje(personaje: PersonajeHumano): void {
      this.$emit("abrir-ficha", { tipo: "personaje", id: personaje });
    },
    abrirFichaRival(nivel: NivelIa): void {
      this.$emit("abrir-ficha", { tipo: "rival", id: nivel });
    },
  },
});
</script>

<template>
  <fieldset class="seccion panel personalidades">
    <legend class="etiqueta">{{ t("config.personaje") }}</legend>
    <div v-revelar.grupo class="rejilla retratos">
      <button
        v-for="personaje in personajes"
        :key="personaje.id"
        class="tarjeta retrato-tarjeta"
        :class="{ seleccionada: preferencias.personaje === personaje.id }"
        :data-personaje="personaje.id"
        type="button"
        :aria-pressed="preferencias.personaje === personaje.id"
        aria-haspopup="dialog"
        @click="abrirFichaPersonaje(personaje.id)"
      >
        <span class="retrato-marco">
          <img
            class="retrato-opcion"
            :src="personaje.retrato"
            :alt="t('retrato.personaje', { personaje: personaje.nombre })"
            width="434"
            height="362"
            loading="lazy"
            decoding="async"
          >
          <span v-if="preferencias.personaje === personaje.id" class="distintivo" aria-hidden="true">◆</span>
        </span>
        <span class="tarjeta-nombre">{{ personaje.nombre }}</span>
        <span v-if="preferencias.personaje === personaje.id" class="sr-only">
          {{ t("inicio.seleccionado") }}
        </span>
      </button>
    </div>
  </fieldset>

  <fieldset class="seccion panel adversarios">
    <legend class="etiqueta">{{ t("config.nivel") }}</legend>
    <div v-revelar.grupo class="rejilla retratos">
      <button
        v-for="nivel in niveles"
        :key="nivel.id"
        class="tarjeta retrato-tarjeta"
        :class="{ seleccionada: preferencias.nivel === nivel.id }"
        :data-nivel="nivel.id"
        type="button"
        :aria-pressed="preferencias.nivel === nivel.id"
        aria-haspopup="dialog"
        @click="abrirFichaRival(nivel.id)"
      >
        <span class="retrato-marco">
          <img
            class="retrato-opcion"
            :src="nivel.retrato"
            :alt="t('retrato.rival', { rival: nivel.nombre })"
            width="434"
            height="362"
            loading="lazy"
            decoding="async"
          >
          <span v-if="preferencias.nivel === nivel.id" class="distintivo" aria-hidden="true">◆</span>
        </span>
        <span class="tarjeta-nombre">{{ nivel.nombre }}</span>
        <span class="retrato-nivel">{{ t(`nivel.${nivel.id}` as ClaveTexto) }}</span>
        <span v-if="preferencias.nivel === nivel.id" class="sr-only">
          {{ t("inicio.seleccionado") }}
        </span>
      </button>
    </div>
  </fieldset>
</template>

<style scoped src="../estilos/preparacion-comun.css"></style>

<style scoped src="../estilos/preparacion-elenco.css"></style>
