<script lang="ts">
/**
 * Vista de Progreso: estadísticas, gráficos y logros derivados solo del
 * historial real. No guarda estado de dominio ni inventa cifras.
 */
import { defineComponent, type PropType } from "vue";
import type { PersonajeHumano } from "../../dominio/index.ts";
import { VARIANTES } from "../../motor/index.ts";
import {
  calcularEstadisticas,
  type Estadisticas,
  type LogrosPorPersonaje,
  type RegistroPartida,
} from "../../progresion/index.ts";
import { MEDALLON_CABECERA } from "../arte.ts";
import CabeceraSeccion from "../comun/CabeceraSeccion.vue";
import Icono from "../comun/Icono.vue";
import { fechaHoyIso, formatearDuracion, formatearFecha } from "../formato.ts";
import ProgresoActividad from "../progreso/ProgresoActividad.vue";
import ProgresoBarras, { type ItemBarra } from "../progreso/ProgresoBarras.vue";
import ProgresoCondecoraciones from "../progreso/ProgresoCondecoraciones.vue";
import ProgresoDonut from "../progreso/ProgresoDonut.vue";
import ProgresoHistorial from "../progreso/ProgresoHistorial.vue";
import ProgresoLinea from "../progreso/ProgresoLinea.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "VistaProgreso",
  components: {
    CabeceraSeccion,
    Icono,
    ProgresoActividad,
    ProgresoBarras,
    ProgresoCondecoraciones,
    ProgresoDonut,
    ProgresoHistorial,
    ProgresoLinea,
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
    hoy: {
      type: String,
      required: false,
    },
  },
  emits: {
    jugar: () => true,
  },
  data() {
    return {
      medallonProgreso: MEDALLON_CABECERA.progreso,
    };
  },
  computed: {
    diaHoy(): string {
      return this.hoy ? this.hoy : fechaHoyIso();
    },
    estadisticas(): Estadisticas {
      return calcularEstadisticas(this.historial, this.diaHoy);
    },
    porcentajeTexto(): string {
      const valor = this.estadisticas.porcentajeVictorias;
      return valor === null ? t("progreso.sinDatos") : `${valor} %`;
    },
    duracionMediaTexto(): string | null {
      const media = this.estadisticas.duracionMedia;
      return media === null ? null : formatearDuracion(media.mediaMs);
    },
    evolucionRegistros(): readonly RegistroPartida[] {
      return this.historial.slice(-12);
    },
    evolucion(): readonly number[] {
      return this.evolucionRegistros.map((registro) =>
        registro.resultado === "victoria" ? 1 : registro.resultado === "tablas" ? 0.5 : 0,
      );
    },
    evolucionResultados(): readonly RegistroPartida["resultado"][] {
      return this.evolucionRegistros.map((registro) => registro.resultado);
    },
    evolucionFechaInicio(): string {
      const primero = this.evolucionRegistros[0];
      return primero ? formatearFecha(primero.fecha) : "";
    },
    evolucionFechaFin(): string {
      const ultimo = this.evolucionRegistros.at(-1);
      return ultimo ? formatearFecha(ultimo.fecha) : "";
    },
    barrasVariante(): readonly ItemBarra[] {
      return this.estadisticas.porVariante.map((grupo) => ({
        etiqueta: VARIANTES[grupo.variante].nombre,
        victorias: grupo.victorias,
        total: grupo.partidas,
      }));
    },
    barrasNivel(): readonly ItemBarra[] {
      return this.estadisticas.porNivel.map((grupo) => ({
        etiqueta: t(`nivel.${grupo.nivel}` as ClaveTexto),
        victorias: grupo.victorias,
        total: grupo.partidas,
      }));
    },
    barrasModo(): readonly ItemBarra[] {
      return this.estadisticas.porModo.map((grupo) => ({
        etiqueta: t(`modo.${grupo.modo}` as ClaveTexto),
        victorias: grupo.victorias,
        total: grupo.partidas,
      }));
    },
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    emitirJugar(): void {
      this.$emit("jugar");
    },
  },
});
</script>

<template>
  <section class="vista-progreso" aria-labelledby="titulo-progreso">
    <div class="vista-progreso-escena escena-ambiental" aria-hidden="true" />
    <div class="contenedor vista-progreso-contenido">
      <CabeceraSeccion
        id-titulo="titulo-progreso"
        :titulo="texto('progreso.titulo')"
        :descripcion="texto('progreso.descripcion')"
        :medallon="medallonProgreso"
      />

      <div v-if="historial.length === 0" v-revelar class="vacio panel">
        <Icono nombre="progreso" />
        <h2>{{ texto("progreso.vacio") }}</h2>
        <p>{{ texto("progreso.vacioDesc") }}</p>
        <button class="boton primario" type="button" @click="emitirJugar">
          <Icono nombre="jugar" />
          {{ texto("progreso.jugar") }}
        </button>
      </div>

      <template v-else>
        <dl v-revelar.grupo class="kpis">
          <div class="kpi panel">
            <dt>{{ texto("progreso.partidas") }}</dt>
            <dd>{{ estadisticas.partidas }}</dd>
          </div>
          <div class="kpi panel">
            <dt>{{ texto("progreso.victorias") }}</dt>
            <dd>{{ estadisticas.victorias }}</dd>
          </div>
          <div class="kpi panel">
            <dt>{{ texto("progreso.porcentaje") }}</dt>
            <dd>{{ porcentajeTexto }}</dd>
          </div>
          <div class="kpi panel">
            <dt>{{ texto("progreso.mejorRacha") }}</dt>
            <dd>{{ estadisticas.mejorRacha }}</dd>
          </div>
          <div class="kpi panel">
            <dt>{{ texto("progreso.rachaActual") }}</dt>
            <dd>{{ estadisticas.rachaActual }}</dd>
          </div>
          <div v-if="duracionMediaTexto !== null" class="kpi panel">
            <dt>{{ texto("progreso.duracionMedia") }}</dt>
            <dd>{{ duracionMediaTexto }}</dd>
          </div>
          <div class="kpi panel">
            <dt>{{ texto("progreso.conAyudas") }}</dt>
            <dd>{{ estadisticas.partidasConAyudas }}</dd>
          </div>
        </dl>

        <div v-revelar.grupo class="rejilla">
          <article class="panel bloque donut">
            <h2>{{ texto("progreso.donut") }}</h2>
            <ProgresoDonut
              :victorias="estadisticas.victorias"
              :derrotas="estadisticas.derrotas"
              :empates="estadisticas.tablas"
              :etiqueta="texto('progreso.donut')"
            />
            <ul class="leyenda">
              <li>
                <i class="muestra victorias" aria-hidden="true" />
                {{ texto("progreso.victorias") }} · {{ estadisticas.victorias }}
              </li>
              <li>
                <i class="muestra derrotas" aria-hidden="true" />
                {{ texto("progreso.derrotas") }} · {{ estadisticas.derrotas }}
              </li>
              <li>
                <i class="muestra tablas" aria-hidden="true" />
                {{ texto("progreso.tablas") }} · {{ estadisticas.tablas }}
              </li>
            </ul>
          </article>

          <article class="panel bloque linea">
            <h2>{{ texto("progreso.evolucion") }}</h2>
            <p class="panel-descripcion">{{ texto("progreso.evolucionDesc") }}</p>
            <ProgresoLinea
              :puntos="evolucion"
              :resultados="evolucionResultados"
              :fecha-inicio="evolucionFechaInicio"
              :fecha-fin="evolucionFechaFin"
              :etiqueta="texto('progreso.evolucion')"
            />
          </article>

          <article v-if="barrasVariante.length > 0" class="panel bloque">
            <h2>{{ texto("progreso.porVariante") }}</h2>
            <ProgresoBarras :items="barrasVariante" />
          </article>

          <article v-if="barrasNivel.length > 0" class="panel bloque">
            <h2>{{ texto("progreso.porNivel") }}</h2>
            <ProgresoBarras :items="barrasNivel" />
          </article>

          <article v-if="barrasModo.length > 0" class="panel bloque">
            <h2>{{ texto("progreso.porModo") }}</h2>
            <ProgresoBarras :items="barrasModo" />
          </article>

          <article class="panel bloque actividad">
            <h2>{{ texto("progreso.actividad") }}</h2>
            <p class="panel-descripcion">{{ texto("progreso.actividadDesc") }}</p>
            <ProgresoActividad :dias="estadisticas.actividad" :etiqueta="texto('progreso.actividad')" />
          </article>
        </div>

        <ProgresoCondecoraciones :historial :logros :personaje />

        <ProgresoHistorial :historial />
      </template>
    </div>
  </section>
</template>

<style scoped src="../estilos/progreso-comun.css"></style>

<style scoped src="../estilos/progreso-base.css"></style>
