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
import MedallaLogro from "./MedallaLogro.vue";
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
    <div class="vista-progreso-escena" aria-hidden="true" />
    <div class="contenedor vista-progreso-contenido">
      <header class="cabecera panel">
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
        </div>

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
                :logro="logro.id"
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

        <p class="nota">{{ texto("progreso.nota") }}</p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.vista-progreso {
  position: relative;
  isolation: isolate;
  padding-block: clamp(1rem, 2.4vw, 2rem) clamp(2rem, 4vw, 3rem);
  min-width: 0;
  color: var(--jv-text);
}
.vista-progreso-escena {
  position: absolute;
  inset: -1.5rem 0 auto 0;
  z-index: -1;
  height: min(62svh, 600px);
  pointer-events: none;
  background: var(--jv-escena-honores) center top / cover no-repeat;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 56%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 56%, transparent 100%);
}
.vista-progreso-escena::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, var(--jv-bg) 8%, transparent) 52%,
    var(--jv-bg) 100%
  );
}
.vista-progreso-contenido {
  display: grid;
  gap: clamp(1rem, 2.2vw, 1.6rem);
  min-width: 0;
}
.vista-progreso *,
.vista-progreso *::before,
.vista-progreso *::after {
  min-width: 0;
}
.cabecera {
  display: grid;
  gap: 0.55rem;
  padding: clamp(1rem, 2.6vw, 1.8rem);
  border-color: color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 54%,
      var(--jv-jade-panel-3) 100%
    );
  background-blend-mode: soft-light, normal;
  color: var(--jv-jade-panel-text);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 28px rgba(0, 0, 0, 0.32),
    var(--jv-shadow-soft);
}
.cabecera .etiqueta {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
}
.cabecera h1 {
  margin: 0;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-display);
  font-size: clamp(1.4rem, 2.7vw, 1.95rem);
  line-height: var(--jv-leading-display);
  -webkit-text-fill-color: transparent;
}
.descripcion {
  margin: 0;
  max-width: 64ch;
  color: var(--jv-jade-panel-text-soft);
  font-style: italic;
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
  font-family: var(--jv-font-display);
  font-size: 1.15rem;
  line-height: var(--jv-leading-display);
}
.vacio p {
  margin: 0;
  max-width: 44ch;
  color: var(--jv-text-soft);
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: clamp(0.65rem, 1.2vw, 0.9rem);
  margin: 0;
}
.kpi {
  padding: clamp(0.8rem, 1.4vw, 1.1rem) clamp(0.85rem, 1.5vw, 1.15rem);
  min-width: 0;
  border-color: color-mix(in srgb, var(--jv-gold) 46%, var(--jv-border));
  border-top: 2px solid color-mix(in srgb, var(--jv-gold) 70%, var(--jv-border));
}
.kpi dt {
  color: var(--jv-gold);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  line-height: 1.35;
  text-transform: uppercase;
}
.kpi dd {
  margin: 0.35rem 0 0;
  font-family: var(--jv-font-title);
  font-size: clamp(1.35rem, 2.6vw, 1.9rem);
  font-weight: 700;
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1.1;
  overflow-wrap: anywhere;
}
.rejilla {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(0.75rem, 1.4vw, 1rem);
  align-items: stretch;
}
.bloque {
  display: grid;
  align-content: start;
  gap: 0.65rem;
  min-width: 0;
  padding: clamp(0.9rem, 1.8vw, 1.3rem);
  border-color: color-mix(in srgb, var(--jv-gold) 40%, var(--jv-border));
}
.bloque h2 {
  margin: 0;
  font-family: var(--jv-font-display);
  font-size: clamp(0.9rem, 1.2vw, 1rem);
  line-height: var(--jv-leading-display);
}
.panel-descripcion {
  margin: -0.2rem 0 0;
  color: var(--jv-text-soft);
  font-size: 0.9rem;
  line-height: 1.45;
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
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(0.6rem, 1.2vw, 0.85rem);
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
  border: 1px solid color-mix(in srgb, var(--jv-border) 60%, transparent);
  border-radius: var(--jv-radius-m);
}
.tabla-historial {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.92rem;
}
.tabla-historial th {
  padding: 10px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--jv-gold) 45%, var(--jv-border));
  background: color-mix(in srgb, var(--jv-surface-2) 88%, var(--jv-surface));
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-align: left;
  text-transform: uppercase;
  white-space: nowrap;
}
.tabla-historial td {
  padding: 11px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--jv-border) 55%, transparent);
  vertical-align: middle;
}
.tabla-historial tbody tr:nth-child(even) td {
  background: color-mix(in srgb, var(--jv-surface-2) 34%, transparent);
}
.tabla-historial tbody tr:hover td {
  background: color-mix(in srgb, var(--jv-accent-jade) 10%, transparent);
}
.tabla-historial tbody tr:last-child td {
  border-bottom: 0;
}
.tabla-historial .numerica {
  font-family: var(--jv-font-mono);
  font-variant-numeric: lining-nums tabular-nums;
  text-align: right;
  white-space: nowrap;
}
.tabla-historial th:nth-last-child(-n + 2) {
  text-align: right;
}
.tabla-historial .chip {
  font-weight: 700;
}
.chip.resultado-victoria {
  border-color: color-mix(in srgb, var(--jv-victory) 62%, var(--jv-border));
  background: color-mix(in srgb, var(--jv-victory) 12%, transparent);
  color: var(--jv-victory);
}
.chip.resultado-derrota {
  border-color: color-mix(in srgb, var(--jv-defeat) 62%, var(--jv-border));
  background: color-mix(in srgb, var(--jv-defeat) 12%, transparent);
  color: var(--jv-defeat);
}
.chip.resultado-tablas {
  border-color: color-mix(in srgb, var(--jv-draw) 62%, var(--jv-border));
  background: color-mix(in srgb, var(--jv-draw) 12%, transparent);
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
@media (max-width: 1200px) {
  .kpis {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 960px) {
  .medallas-detalle {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
}
@media (max-width: 760px) {
  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rejilla {
    grid-template-columns: minmax(0, 1fr);
  }
  .tabla-envoltura {
    border: 0;
    border-radius: 0;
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
    margin-bottom: 8px;
    padding: 10px 12px;
    border: 1px solid color-mix(in srgb, var(--jv-border) 55%, transparent);
    border-radius: var(--jv-radius-m);
    background: color-mix(in srgb, var(--jv-surface-2) 28%, transparent);
  }
  .tabla-historial tbody tr:last-child {
    margin-bottom: 0;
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
  .tabla-historial tbody tr:nth-child(even) td,
  .tabla-historial tbody tr:hover td {
    background: transparent;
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
