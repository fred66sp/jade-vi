<script lang="ts">
/**
 * Historial de partidas de Progreso: filtros y paginación sobre los registros
 * reales.
 */
import { defineComponent, type PropType } from "vue";
import type { ModoJuego } from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
import { VARIANTES } from "../../motor/index.ts";
import {
  type FiltroHistorial,
  type PaginaHistorial,
  paginarHistorial,
  type RegistroPartida,
} from "../../progresion/index.ts";
import { formatearDuracion, formatearFecha } from "../formato.ts";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "ProgresoHistorial",
  directives: { revelar: vRevelar },
  props: {
    historial: {
      type: Array as PropType<readonly RegistroPartida[]>,
      required: true,
    },
  },
  data() {
    return {
      filtroHistorial: "todas" as FiltroHistorial,
      paginaHistorialActual: 1,
    };
  },
  computed: {
    paginaHistorial(): PaginaHistorial {
      return paginarHistorial(this.historial, this.filtroHistorial, this.paginaHistorialActual, 8);
    },
    filtros(): readonly { id: FiltroHistorial; clave: ClaveTexto }[] {
      return [
        { id: "todas", clave: "progreso.filtro.todas" },
        { id: "victorias", clave: "progreso.filtro.victorias" },
        { id: "derrotas", clave: "progreso.filtro.derrotas" },
        { id: "tablas", clave: "progreso.filtro.tablas" },
      ];
    },
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    nombreVariante(id: RegistroPartida["variante"]): string {
      return VARIANTES[id].nombre;
    },
    nombreNivel(nivel: NivelIa): string {
      return t(`nivel.${nivel}` as ClaveTexto);
    },
    nombreModo(modo: ModoJuego): string {
      return t(`modo.${modo}` as ClaveTexto);
    },
    nombreResultado(resultado: RegistroPartida["resultado"]): string {
      return t(`progreso.resultado.${resultado}` as ClaveTexto);
    },
    fecha(iso: string): string {
      return formatearFecha(iso);
    },
    duracion(ms: number): string {
      return formatearDuracion(ms);
    },
    cambiarFiltro(filtro: FiltroHistorial): void {
      this.filtroHistorial = filtro;
      this.paginaHistorialActual = 1;
    },
    irAPagina(pagina: number): void {
      this.paginaHistorialActual = Math.min(Math.max(1, pagina), this.paginaHistorial.totalPaginas);
    },
  },
});
</script>

<template>
  <article v-revelar class="panel bloque historial">
    <h2>{{ texto("progreso.historial") }}</h2>
    <div class="historial-controles">
      <fieldset class="filtros" :aria-label="texto('progreso.filtro')">
        <button
          v-for="opcion in filtros"
          :key="opcion.id"
          class="boton filtro"
          :class="{ activo: filtroHistorial === opcion.id }"
          type="button"
          :aria-pressed="filtroHistorial === opcion.id ? 'true' : 'false'"
          @click="cambiarFiltro(opcion.id)"
        >
          {{ texto(opcion.clave) }}
        </button>
      </fieldset>
      <nav class="paginacion" :aria-label="texto('progreso.paginacion')">
        <button
          class="boton secundario"
          type="button"
          :disabled="paginaHistorial.pagina <= 1"
          @click="irAPagina(paginaHistorial.pagina - 1)"
        >
          {{ texto("progreso.anterior") }}
        </button>
        <p class="pagina" aria-live="polite">
          {{
            texto("progreso.pagina", {
              actual: paginaHistorial.pagina,
              total: paginaHistorial.totalPaginas,
            })
          }}
        </p>
        <button
          class="boton secundario"
          type="button"
          :disabled="paginaHistorial.pagina >= paginaHistorial.totalPaginas"
          @click="irAPagina(paginaHistorial.pagina + 1)"
        >
          {{ texto("progreso.siguiente") }}
        </button>
      </nav>
    </div>

    <div v-if="paginaHistorial.registros.length > 0" class="tabla-envoltura">
      <table class="tabla-historial">
        <caption class="sr-only">
          {{ texto("progreso.historial") }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ texto("progreso.columna.fecha") }}</th>
            <th scope="col">{{ texto("progreso.columna.variante") }}</th>
            <th scope="col">{{ texto("progreso.columna.modo") }}</th>
            <th scope="col">{{ texto("progreso.columna.nivel") }}</th>
            <th scope="col">{{ texto("progreso.columna.resultado") }}</th>
            <th scope="col">{{ texto("progreso.columna.duracion") }}</th>
            <th scope="col">{{ texto("progreso.columna.movimientos") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="registro in paginaHistorial.registros" :key="registro.partidaId">
            <td :data-etiqueta="texto('progreso.columna.fecha')">
              <time :datetime="registro.fecha">{{ fecha(registro.fecha) }}</time>
            </td>
            <td :data-etiqueta="texto('progreso.columna.variante')">
              {{ nombreVariante(registro.variante) }}
            </td>
            <td :data-etiqueta="texto('progreso.columna.modo')">
              {{ nombreModo(registro.modo) }}
            </td>
            <td :data-etiqueta="texto('progreso.columna.nivel')">
              {{ nombreNivel(registro.nivel) }}
            </td>
            <td :data-etiqueta="texto('progreso.columna.resultado')">
              <span class="chip" :class="`resultado-${registro.resultado}`">
                {{ nombreResultado(registro.resultado) }}
              </span>
            </td>
            <td :data-etiqueta="texto('progreso.columna.duracion')" class="numerica">
              {{ duracion(registro.duracionMs) }}
            </td>
            <td :data-etiqueta="texto('progreso.columna.movimientos')" class="numerica">
              {{ registro.movimientos }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="filtro-vacio">{{ texto("progreso.filtroVacio") }}</p>
  </article>
</template>

<style scoped src="../estilos/progreso-comun.css"></style>

<style scoped src="../estilos/progreso-historial.css"></style>
