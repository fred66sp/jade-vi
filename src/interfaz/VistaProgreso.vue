<script lang="ts">
/**
 * Vista de Progreso: estadísticas, gráficos y logros derivados solo del
 * historial real. No guarda estado de dominio ni inventa cifras.
 */
import { defineComponent, type PropType } from "vue";
import type { ModoJuego } from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import { VARIANTES } from "../motor/index.ts";
import {
  calcularEstadisticas,
  type Estadisticas,
  estadoLogros,
  type FiltroHistorial,
  type Logro,
  type PaginaHistorial,
  paginarHistorial,
  type RegistroPartida,
} from "../progresion/index.ts";
import Icono from "./Icono.vue";
import MedallaLogro, { FORMA_LOGRO, type FormaMedalla } from "./MedallaLogro.vue";
import ProgresoActividad from "./ProgresoActividad.vue";
import ProgresoBarras, { type ItemBarra } from "./ProgresoBarras.vue";
import ProgresoDonut from "./ProgresoDonut.vue";
import ProgresoLinea from "./ProgresoLinea.vue";
import { type ClaveTexto, t } from "./textos.ts";
import VitrinaLogros, { type LogroVitrina } from "./VitrinaLogros.vue";

function fechaLocal(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  const dia = String(fecha.getDate()).padStart(2, "0");
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const hora = String(fecha.getHours()).padStart(2, "0");
  const minuto = String(fecha.getMinutes()).padStart(2, "0");
  return `${dia}/${mes} ${hora}:${minuto}`;
}

function duracion(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${minutos}:${String(segundos).padStart(2, "0")}`;
}

export default defineComponent({
  name: "VistaProgreso",
  components: {
    Icono,
    MedallaLogro,
    ProgresoActividad,
    ProgresoBarras,
    ProgresoDonut,
    ProgresoLinea,
    VitrinaLogros,
  },
  props: {
    historial: {
      type: Array as PropType<readonly RegistroPartida[]>,
      required: true,
    },
    logros: {
      type: Array as PropType<readonly Logro[]>,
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
      filtroHistorial: "todas" as FiltroHistorial,
      paginaHistorialActual: 1,
    };
  },
  computed: {
    diaHoy(): string {
      return this.hoy ? this.hoy : new Date().toISOString().slice(0, 10);
    },
    estadisticas(): Estadisticas {
      return calcularEstadisticas(this.historial, this.diaHoy);
    },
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
    porcentajeTexto(): string {
      const valor = this.estadisticas.porcentajeVictorias;
      return valor === null ? t("progreso.sinDatos") : `${valor} %`;
    },
    duracionMediaTexto(): string | null {
      const media = this.estadisticas.duracionMedia;
      return media === null ? null : duracion(media.mediaMs);
    },
    evolucion(): readonly number[] {
      return this.historial
        .slice(-12)
        .map((registro) =>
          registro.resultado === "victoria" ? 1 : registro.resultado === "tablas" ? 0.5 : 0,
        );
    },
    barrasVariante(): readonly ItemBarra[] {
      return this.estadisticas.porVariante.map((grupo) => ({
        etiqueta: VARIANTES[grupo.variante].nombre,
        valor: grupo.partidas,
        detalle: `${grupo.victorias}/${grupo.partidas} · ${grupo.porcentaje} %`,
      }));
    },
    barrasNivel(): readonly ItemBarra[] {
      return this.estadisticas.porNivel.map((grupo) => ({
        etiqueta: t(`nivel.${grupo.nivel}` as ClaveTexto),
        valor: grupo.partidas,
        detalle: `${grupo.victorias}/${grupo.partidas} · ${grupo.porcentaje} %`,
      }));
    },
    barrasModo(): readonly ItemBarra[] {
      return this.estadisticas.porModo.map((grupo) => ({
        etiqueta: t(`modo.${grupo.modo}` as ClaveTexto),
        valor: grupo.partidas,
        detalle: `${grupo.victorias}/${grupo.partidas}`,
      }));
    },
    logrosVista(): readonly LogroVitrina[] {
      return estadoLogros(this.historial, this.logros).map((estado) => ({
        id: estado.id,
        nombre: t(`logro.${estado.id}` as ClaveTexto),
        descripcion: t(`logro.${estado.id}.desc` as ClaveTexto),
        desbloqueado: estado.conseguido,
        forma: FORMA_LOGRO[estado.id],
        progresoTexto: t("progreso.progresoLogro", { valor: estado.valor, meta: estado.meta }),
      }));
    },
    logrosDesbloqueados(): number {
      return this.logrosVista.filter((logro) => logro.desbloqueado).length;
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
    formaLogro(id: Logro): FormaMedalla {
      return FORMA_LOGRO[id];
    },
    fecha(iso: string): string {
      return fechaLocal(iso);
    },
    duracion(ms: number): string {
      return duracion(ms);
    },
    cambiarFiltro(filtro: FiltroHistorial): void {
      this.filtroHistorial = filtro;
      this.paginaHistorialActual = 1;
    },
    irAPagina(pagina: number): void {
      this.paginaHistorialActual = Math.min(Math.max(1, pagina), this.paginaHistorial.totalPaginas);
    },
    emitirJugar(): void {
      this.$emit("jugar");
    },
  },
});
</script>

<template>
  <section class="vista-progreso" aria-labelledby="titulo-progreso">
    <header class="cabecera">
      <p class="etiqueta">{{ texto("progreso.capitulo") }}</p>
      <h1 id="titulo-progreso">{{ texto("progreso.titulo") }}</h1>
      <p class="descripcion">{{ texto("progreso.descripcion") }}</p>
    </header>

    <div v-if="historial.length === 0" class="vacio panel">
      <Icono nombre="progreso" />
      <h2>{{ texto("progreso.vacio") }}</h2>
      <p>{{ texto("progreso.vacioDesc") }}</p>
      <button class="boton primario" type="button" @click="emitirJugar">
        <Icono nombre="jugar" />
        {{ texto("progreso.jugar") }}
      </button>
    </div>

    <template v-else>
      <dl class="kpis">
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

      <div class="rejilla">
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
          <ProgresoLinea :puntos="evolucion" :etiqueta="texto('progreso.evolucion')" />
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

        <article class="panel bloque logros">
          <h2>{{ texto("progreso.logros") }}</h2>
          <p class="panel-descripcion">
            {{ texto("progreso.logrosDesc", { n: logrosDesbloqueados, total: logrosVista.length }) }}
          </p>
          <VitrinaLogros
            class="vitrina-progreso"
            :logros="logrosVista"
            :desbloqueados="logrosDesbloqueados"
          />
          <ul class="medallas-detalle">
            <li v-for="logro in logrosVista" :key="logro.id">
              <MedallaLogro
                :nombre="logro.nombre"
                :descripcion="logro.descripcion"
                :desbloqueado="logro.desbloqueado"
                :forma="formaLogro(logro.id)"
                :progreso-texto="logro.progresoTexto"
              />
            </li>
          </ul>
        </article>

        <article class="panel bloque historial">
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
      </div>

      <p class="nota">{{ texto("progreso.nota") }}</p>
    </template>
  </section>
</template>

<style scoped>
.vista-progreso {
  display: grid;
  gap: 18px;
  min-width: 0;
  color: var(--jv-text);
}
.cabecera {
  display: grid;
  gap: 6px;
}
.cabecera h1 {
  margin: 0;
  font-family: var(--jv-font-title);
  font-size: clamp(1.9rem, 4vw, 2.7rem);
  line-height: 1.12;
}
.descripcion {
  margin: 0;
  max-width: 62ch;
  color: var(--jv-text-soft);
}
.vacio {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: clamp(24px, 5vw, 48px) 20px;
  text-align: center;
}
.vacio h2 {
  margin: 0;
  font-family: var(--jv-font-title);
  font-size: 1.5rem;
}
.vacio p {
  margin: 0;
  max-width: 44ch;
  color: var(--jv-text-soft);
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin: 0;
}
.kpi {
  padding: 14px 16px;
  min-width: 0;
}
.kpi dt {
  color: var(--jv-gold);
  font-family: var(--jv-font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.kpi dd {
  margin: 6px 0 0;
  font-family: var(--jv-font-title);
  font-size: clamp(1.4rem, 3vw, 2rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.bloque {
  display: grid;
  align-content: start;
  gap: 10px;
  min-width: 0;
  padding: clamp(14px, 2.2vw, 22px);
}
.bloque h2 {
  margin: 0;
  font-family: var(--jv-font-title);
  font-size: 1.15rem;
}
.panel-descripcion {
  margin: -4px 0 0;
  color: var(--jv-text-soft);
  font-size: 0.9rem;
}
.donut,
.logros,
.historial {
  grid-column: 1 / -1;
}
.donut {
  justify-items: center;
}
.donut h2 {
  justify-self: start;
}
.leyenda {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 18px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--jv-text-soft);
  font-size: 0.9rem;
}
.leyenda li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.muestra {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.muestra.victorias {
  background: var(--jv-accent-jade);
}
.muestra.derrotas {
  background: var(--jv-defeat);
}
.muestra.tablas {
  background: var(--jv-gold);
}
.vitrina-progreso {
  width: 100%;
  max-width: none;
  margin: 0;
}
.medallas-detalle {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.medallas-detalle > li {
  min-width: 0;
}
.historial-controles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
}
.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
  min-inline-size: 0;
}
.filtro {
  min-height: 40px;
  padding: 0.4rem 0.8rem;
  font-size: 0.9rem;
}
.filtro.activo {
  border-color: var(--jv-gold);
  background: color-mix(in srgb, var(--jv-accent-jade) 24%, var(--jv-surface-2));
  color: var(--jv-text);
}
.paginacion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.paginacion .boton {
  min-height: 40px;
  padding: 0.4rem 0.85rem;
  font-size: 0.9rem;
}
.pagina {
  margin: 0;
  min-width: 7.5em;
  text-align: center;
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}
.tabla-envoltura {
  max-width: 100%;
  overflow-x: auto;
}
.tabla-historial {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.tabla-historial th {
  padding: 0 10px 8px;
  border-bottom: 1px solid var(--jv-border);
  color: var(--jv-text-tenue);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-align: left;
  text-transform: uppercase;
  white-space: nowrap;
}
.tabla-historial td {
  padding: 10px;
  border-bottom: 1px solid color-mix(in srgb, var(--jv-border) 55%, transparent);
  vertical-align: middle;
}
.tabla-historial tbody tr:last-child td {
  border-bottom: 0;
}
.tabla-historial .numerica {
  font-family: var(--jv-font-mono);
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}
.tabla-historial th:nth-last-child(-n + 2) {
  text-align: right;
}
.chip.resultado-victoria {
  border-color: color-mix(in srgb, var(--jv-victory) 55%, var(--jv-border));
  color: var(--jv-victory);
}
.chip.resultado-derrota {
  border-color: color-mix(in srgb, var(--jv-defeat) 55%, var(--jv-border));
  color: var(--jv-defeat);
}
.chip.resultado-tablas {
  border-color: color-mix(in srgb, var(--jv-draw) 55%, var(--jv-border));
  color: var(--jv-draw);
}
.filtro-vacio {
  margin: 0;
  color: var(--jv-text-soft);
}
.nota {
  margin: 0;
  color: var(--jv-text-tenue);
  font-size: 0.85rem;
}
@media (max-width: 760px) {
  .rejilla {
    grid-template-columns: minmax(0, 1fr);
  }
  .tabla-historial,
  .tabla-historial tbody,
  .tabla-historial tr,
  .tabla-historial td {
    display: block;
    width: 100%;
  }
  .tabla-historial thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
  .tabla-historial tr {
    padding: 10px 0;
    border-bottom: 1px solid color-mix(in srgb, var(--jv-border) 55%, transparent);
  }
  .tabla-historial tbody tr:last-child {
    border-bottom: 0;
  }
  .tabla-historial td {
    display: grid;
    grid-template-columns: minmax(92px, 40%) minmax(0, 1fr);
    gap: 8px;
    padding: 4px 0;
    border: 0;
    text-align: left;
    white-space: normal;
  }
  .tabla-historial td::before {
    content: attr(data-etiqueta);
    color: var(--jv-text-tenue);
    font-family: var(--jv-font-mono);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .tabla-historial .numerica {
    text-align: left;
    white-space: normal;
  }
  .tabla-historial td > * {
    justify-self: start;
  }
}
@media (prefers-reduced-motion: reduce) {
  .filtro,
  .paginacion .boton {
    transition: none;
  }
}
</style>
