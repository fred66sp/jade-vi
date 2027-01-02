<script lang="ts">
/**
 * Previa del duelo: personajes elegidos, tablero y resumen de la partida.
 */
import { defineComponent, type PropType } from "vue";
import type { PersonajeHumano } from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
import type { Bando } from "../../motor/index.ts";
import type { Preferencias } from "../../persistencia/index.ts";
import { RITMO_CONFIGURACION, type RitmoDemo } from "../demo-tablero.ts";
import type { FichaReferencia } from "../fichas.ts";
import TableroDemo from "../juego/TableroDemo.vue";
import { type ClaveTexto, t } from "../textos.ts";
import {
  type DatoResumen,
  elegirPorId,
  nivelesVista,
  type PersonajeVista,
  personajesVista,
  type RetratoVista,
  type VarianteVista,
  variantesVista,
} from "./datos.ts";

export default defineComponent({
  name: "PreviaPartida",
  components: { TableroDemo },
  props: {
    preferencias: { type: Object as PropType<Preferencias>, required: true },
  },
  emits: {
    empezar: (): boolean => true,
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
    variantes(): readonly VarianteVista[] {
      return variantesVista();
    },
    personajeElegido(): PersonajeVista {
      return elegirPorId(this.personajes, this.preferencias.personaje);
    },
    rivalElegido(): RetratoVista<NivelIa> {
      return elegirPorId(this.niveles, this.preferencias.nivel);
    },
    varianteElegida(): VarianteVista {
      return elegirPorId(this.variantes, this.preferencias.variante);
    },
    orientacionPrevia(): Bando {
      return this.preferencias.color === "negras" ? "negras" : "blancas";
    },
    ritmoConfiguracion(): RitmoDemo {
      return RITMO_CONFIGURACION;
    },
    resumenDatos(): readonly DatoResumen[] {
      return [
        { etiqueta: t("config.resumen.variante"), valor: this.varianteElegida.nombre },
        {
          etiqueta: t("config.resumen.modalidad"),
          valor: t(`modo.${this.preferencias.modo}` as ClaveTexto),
        },
        {
          etiqueta: t("config.resumen.dificultad"),
          valor: t(`nivel.${this.preferencias.nivel}` as ClaveTexto),
        },
        {
          etiqueta: t("config.resumen.color"),
          valor: t(`config.color.${this.preferencias.color}` as ClaveTexto),
        },
      ];
    },
  },
  methods: {
    t,
    empezar(): void {
      this.$emit("empezar");
    },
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
  <fieldset class="seccion panel resumen">
    <legend class="etiqueta">{{ t("config.duelo") }}</legend>

    <div class="previa-personajes">
      <figure class="previa-personaje previa-humano">
        <button
          class="previa-retrato-boton"
          type="button"
          :aria-label="t('ficha.abrir', { personaje: personajeElegido.nombre })"
          aria-haspopup="dialog"
          @click="abrirFichaPersonaje(personajeElegido.id)"
        >
          <img
            class="previa-retrato"
            :src="personajeElegido.retrato"
            :alt="t('retrato.personaje', { personaje: personajeElegido.nombre })"
            width="434"
            height="362"
            decoding="async"
          >
        </button>
        <figcaption class="previa-texto">
          <strong class="previa-nombre">{{ personajeElegido.nombre }}</strong>
          <span class="previa-desc">{{ personajeElegido.previa }}</span>
        </figcaption>
      </figure>

      <figure class="previa-personaje previa-rival">
        <button
          class="previa-retrato-boton"
          type="button"
          :aria-label="t('ficha.abrir', { personaje: rivalElegido.nombre })"
          aria-haspopup="dialog"
          @click="abrirFichaRival(rivalElegido.id)"
        >
          <img
            class="previa-retrato"
            :src="rivalElegido.retrato"
            :alt="t('retrato.rival', { rival: rivalElegido.nombre })"
            width="434"
            height="362"
            decoding="async"
          >
        </button>
        <figcaption class="previa-texto">
          <strong class="previa-nombre">{{ rivalElegido.nombre }}</strong>
          <span class="chip previa-nivel">{{ t(`nivel.${rivalElegido.id}` as ClaveTexto) }}</span>
          <span class="previa-desc">{{ rivalElegido.descripcion }}</span>
        </figcaption>
      </figure>
    </div>

    <figure
      class="previa-tablero"
      :aria-label="t('config.variante.previa', { nombre: varianteElegida.nombre })"
    >
      <TableroDemo
        :variante="varianteElegida.id"
        :orientacion="orientacionPrevia"
        :ritmo="ritmoConfiguracion"
      />
    </figure>

    <dl class="resumen-datos">
      <div v-for="dato in resumenDatos" :key="dato.etiqueta" class="resumen-dato">
        <dt>{{ dato.etiqueta }}</dt>
        <dd>{{ dato.valor }}</dd>
      </div>
    </dl>

    <button type="button" class="boton primario resumen-empezar" @click="empezar">
      {{ t("config.empezar") }}
    </button>
  </fieldset>
</template>

<style scoped src="../estilos/preparacion-comun.css"></style>

<style scoped src="../estilos/preparacion-previa.css"></style>

<style scoped>
.previa-tablero :deep(.tablero) {
  width: 100%;
  max-width: 340px;
  margin-inline: auto;
}
</style>
