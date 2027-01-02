<script lang="ts">
/**
 * Vista de Configuración: prepara la partida y delega el cambio de
 * preferencias en la raíz.
 */
import { defineComponent, type PropType } from "vue";
import type { Preferencias } from "../../persistencia/index.ts";
import { MEDALLON_CABECERA } from "../arte.ts";
import CabeceraSeccion from "../comun/CabeceraSeccion.vue";
import type { FichaReferencia } from "../fichas.ts";
import PreparacionPartida from "../preparacion/PreparacionPartida.vue";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "VistaConfiguracion",
  components: { CabeceraSeccion, PreparacionPartida },
  props: {
    preferencias: {
      type: Object as PropType<Preferencias>,
      required: true,
    },
  },
  emits: {
    cambiar: (cambio: Partial<Preferencias>): boolean =>
      typeof cambio === "object" && cambio !== null && Object.keys(cambio).length > 0,
    empezar: (): boolean => true,
    "abrir-ficha": (ficha: FichaReferencia): boolean =>
      (ficha.tipo === "personaje" || ficha.tipo === "rival") && typeof ficha.id === "string",
  },
  data() {
    return {
      medallonConfiguracion: MEDALLON_CABECERA.configuracion,
    };
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
  },
});
</script>

<template>
  <section class="vista-configuracion" aria-labelledby="titulo-configuracion">
    <div class="vista-configuracion-escena escena-ambiental" aria-hidden="true" />
    <div class="contenedor">
      <CabeceraSeccion
        id-titulo="titulo-configuracion"
        :titulo="texto('config.titulo')"
        :descripcion="texto('config.descripcion')"
        :medallon="medallonConfiguracion"
      />
      <PreparacionPartida
        class="movimiento-vista"
        :preferencias="preferencias"
        @cambiar="$emit('cambiar', $event)"
        @empezar="$emit('empezar')"
        @abrir-ficha="$emit('abrir-ficha', $event)"
      />
    </div>
  </section>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/configuracion.css"></style>
