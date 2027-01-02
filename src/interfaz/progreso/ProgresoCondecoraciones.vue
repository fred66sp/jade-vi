<script lang="ts">
/**
 * Condecoraciones de Progreso: vitrina completa por personaje derivada del
 * historial real y del estado de logros.
 */
import { defineComponent, type PropType } from "vue";
import { PERSONAJES_HUMANOS, type PersonajeHumano } from "../../dominio/index.ts";
import {
  estadoLogros,
  historialDePersonaje,
  type LogrosPorPersonaje,
  type RegistroPartida,
} from "../../progresion/index.ts";
import MedallaLogro from "../progreso/MedallaLogro.vue";
import type { LogroVitrina } from "../progreso/VitrinaLogros.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "ProgresoCondecoraciones",
  components: {
    MedallaLogro,
  },
  directives: { revelar: vRevelar },
  props: {
    historial: {
      type: Array as PropType<readonly RegistroPartida[]>,
      required: true,
    },
    logros: {
      type: Object as PropType<LogrosPorPersonaje>,
      required: true,
    },
    personaje: {
      type: String as PropType<PersonajeHumano>,
      required: true,
    },
  },
  data() {
    return {
      personajeLogros: null as PersonajeHumano | null,
    };
  },
  computed: {
    personajeSeleccionado(): PersonajeHumano {
      return this.personajeLogros ?? this.personaje;
    },
    personajes(): readonly { id: PersonajeHumano; nombre: string }[] {
      return PERSONAJES_HUMANOS.map((id) => ({
        id,
        nombre: t(`personaje.${id}` as ClaveTexto),
      }));
    },
    logrosVista(): readonly LogroVitrina[] {
      const personaje = this.personajeSeleccionado;
      return estadoLogros(historialDePersonaje(this.historial, personaje), this.logros[personaje] ?? []).map(
        (estado) => ({
          id: estado.id,
          nombre: t(`logro.${estado.id}` as ClaveTexto),
          descripcion: t(`logro.${estado.id}.desc` as ClaveTexto),
          desbloqueado: estado.conseguido,
          progresoTexto: t("progreso.progresoLogro", { valor: estado.valor, meta: estado.meta }),
        }),
      );
    },
    logrosDesbloqueados(): number {
      return this.logrosVista.filter((logro) => logro.desbloqueado).length;
    },
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    elegirPersonaje(personaje: PersonajeHumano): void {
      this.personajeLogros = personaje;
    },
  },
});
</script>

<template>
  <article v-revelar class="panel bloque logros">
    <header class="logros-cabecera">
      <h2>{{ texto("progreso.logros") }}</h2>
      <span class="logros-contador" aria-hidden="true">
        {{ logrosDesbloqueados }} / {{ logrosVista.length }}
      </span>
      <span class="sr-only">
        {{
          texto("progreso.logrosDescPersonaje", {
            personaje: texto(`personaje.${personajeSeleccionado}` as ClaveTexto),
            n: logrosDesbloqueados,
            total: logrosVista.length,
          })
        }}
      </span>
    </header>
    <fieldset class="filtros logros-personajes" :aria-label="texto('progreso.logrosPersonaje')">
      <button
        v-for="opcion in personajes"
        :key="opcion.id"
        class="boton filtro"
        :class="{ activo: personajeSeleccionado === opcion.id }"
        type="button"
        :aria-pressed="personajeSeleccionado === opcion.id ? 'true' : 'false'"
        @click="elegirPersonaje(opcion.id)"
      >
        {{ opcion.nombre }}
      </button>
    </fieldset>
    <ul class="medallas-detalle">
      <li v-for="logro in logrosVista" :key="logro.id">
        <MedallaLogro
          :nombre="logro.nombre"
          :descripcion="logro.descripcion"
          :desbloqueado="logro.desbloqueado"
          :logro="logro.id"
          :progreso-texto="logro.progresoTexto"
        />
      </li>
    </ul>
  </article>
</template>

<style scoped src="../estilos/progreso-comun.css"></style>

<style scoped src="../estilos/progreso-condecoraciones.css"></style>
