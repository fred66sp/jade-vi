<script lang="ts">
/**
 * Academia de Estrategia: índice de lecciones, demostración guiada y ejercicio
 * interactivo. Solo orquesta contenido de src/academia y reglas del motor.
 */
import { defineComponent, nextTick, type PropType } from "vue";
import {
  aMovimiento,
  esJugadaCorrecta,
  estadoDemostracion,
  estadoEjercicio,
  LECCIONES,
  type Leccion,
  solucionesValidas,
} from "../academia/index.ts";
import { aplicarMovimiento, type EstadoPartida, type Movimiento, VARIANTES } from "../motor/index.ts";
import TableroAjedrez from "./TableroAjedrez.vue";
import { type ClaveTexto, t } from "./textos.ts";

type Fase = "demostracion" | "practica";
type TipoMensaje = "info" | "acierto" | "error";

export default defineComponent({
  name: "AcademiaEstrategia",
  components: { TableroAjedrez },
  props: {
    leccionInicial: { type: String as PropType<string | null>, default: null },
  },
  emits: {
    practicar: () => true,
  },
  data() {
    return {
      leccionActiva: null as string | null,
      fase: "demostracion" as Fase,
      demoPaso: 0,
      demoEstado: null as EstadoPartida | null,
      demoUltimo: null as Movimiento | null,
      ejercicioEstado: null as EstadoPartida | null,
      ejercicioUltimo: null as Movimiento | null,
      resuelto: false,
      pistaVisible: false,
      mensaje: "",
      tipoMensaje: "info" as TipoMensaje,
    };
  },
  computed: {
    lecciones(): readonly Leccion[] {
      return LECCIONES;
    },
    leccion(): Leccion | null {
      return LECCIONES.find((leccion) => leccion.id === this.leccionActiva) ?? null;
    },
    indiceLeccion(): number {
      return LECCIONES.findIndex((leccion) => leccion.id === this.leccionActiva);
    },
    demoTotal(): number {
      return this.leccion?.demostracion.pasos.length ?? 0;
    },
    demoCompleta(): boolean {
      return this.demoTotal > 0 && this.demoPaso >= this.demoTotal;
    },
    demoTexto(): string {
      if (this.demoPaso === 0) return t("academia.demoInicio");
      return this.leccion?.demostracion.pasos[this.demoPaso - 1]?.texto ?? t("academia.demoInicio");
    },
    nombreVariante(): string {
      return this.leccion ? VARIANTES[this.leccion.demostracion.variante].nombre : "";
    },
    hayAnterior(): boolean {
      return this.indiceLeccion > 0;
    },
    haySiguiente(): boolean {
      return this.indiceLeccion >= 0 && this.indiceLeccion < LECCIONES.length - 1;
    },
    destinoAnterior(): Leccion | null {
      return LECCIONES[this.indiceLeccion - 1] ?? null;
    },
    destinoSiguiente(): Leccion | null {
      return this.indiceLeccion >= 0 ? (LECCIONES[this.indiceLeccion + 1] ?? null) : null;
    },
    etiquetaMensaje(): ClaveTexto {
      if (this.tipoMensaje === "acierto") return "academia.etiquetaAcierto";
      if (this.tipoMensaje === "error") return "academia.etiquetaError";
      return "academia.etiquetaInfo";
    },
  },
  watch: {
    leccionInicial(nueva: string | null) {
      if (nueva !== null && LECCIONES.some((leccion) => leccion.id === nueva)) {
        this.abrirLeccion(nueva);
      } else {
        this.leccionActiva = null;
      }
    },
  },
  created() {
    if (this.leccionInicial && LECCIONES.some((leccion) => leccion.id === this.leccionInicial)) {
      this.abrirLeccion(this.leccionInicial);
    }
  },
  methods: {
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    abrirLeccion(id: string): void {
      this.leccionActiva = id;
      this.fase = "demostracion";
      this.iniciarDemo();
      this.iniciarEjercicio();
    },
    volverAlIndice(): void {
      this.leccionActiva = null;
    },
    cambiarFase(fase: Fase): void {
      this.fase = fase;
    },
    alPulsarFase(evento: KeyboardEvent): void {
      if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
      evento.preventDefault();
      const destino: Fase = this.fase === "demostracion" ? "practica" : "demostracion";
      this.fase = destino;
      const ref = destino === "demostracion" ? this.$refs.tabDemostracion : this.$refs.tabPractica;
      (ref as HTMLButtonElement | undefined)?.focus();
    },
    practicarLoAprendido(): void {
      this.fase = "practica";
      void nextTick().then(() => {
        (this.$refs.tabPractica as HTMLButtonElement | undefined)?.focus();
      });
    },
    // --- Demostración ---
    iniciarDemo(): void {
      this.irAPasoDemo(0);
    },
    irAPasoDemo(paso: number): void {
      const leccion = this.leccion;
      if (!leccion) return;
      const inicial = estadoDemostracion(leccion.demostracion);
      if (inicial === null) return;
      const total = leccion.demostracion.pasos.length;
      const destino = Math.max(0, Math.min(total, Math.trunc(paso)));
      let estado = inicial;
      let ultimo: Movimiento | null = null;
      let aplicados = 0;
      for (let indice = 0; indice < destino; indice += 1) {
        const paso = leccion.demostracion.pasos[indice];
        if (!paso) break;
        const movimiento = aMovimiento(paso.jugada);
        if (movimiento === null) break;
        const resultado = aplicarMovimiento(estado, movimiento);
        if (!resultado.ok) break;
        estado = resultado.estado;
        ultimo = movimiento;
        aplicados += 1;
      }
      this.demoEstado = estado;
      this.demoPaso = aplicados;
      this.demoUltimo = ultimo;
    },
    avanzarDemo(): void {
      if (this.demoCompleta) {
        this.practicarLoAprendido();
        return;
      }
      this.irAPasoDemo(this.demoPaso + 1);
    },
    retrocederDemo(): void {
      this.irAPasoDemo(this.demoPaso - 1);
    },
    reiniciarDemo(): void {
      this.irAPasoDemo(0);
    },
    // --- Práctica ---
    iniciarEjercicio(): void {
      const leccion = this.leccion;
      if (!leccion) return;
      this.ejercicioEstado = estadoEjercicio(leccion.ejercicio);
      this.ejercicioUltimo = null;
      this.resuelto = false;
      this.pistaVisible = false;
      this.mensaje = "";
      this.tipoMensaje = "info";
    },
    intentarJugada(movimiento: Movimiento): void {
      const leccion = this.leccion;
      if (!leccion || this.resuelto || this.ejercicioEstado === null) return;
      if (!esJugadaCorrecta(leccion.ejercicio, movimiento)) {
        this.mensaje = t("academia.eligeOtra");
        this.tipoMensaje = "error";
        return;
      }
      const resultado = aplicarMovimiento(this.ejercicioEstado, movimiento);
      if (!resultado.ok) {
        this.mensaje = t("academia.eligeOtra");
        this.tipoMensaje = "error";
        return;
      }
      this.ejercicioEstado = resultado.estado;
      this.ejercicioUltimo = movimiento;
      this.resuelto = true;
      this.tipoMensaje = "acierto";
      this.mensaje = `${leccion.ejercicio.paso.textoAcierto} ${leccion.ejercicio.conclusion} ${t("academia.completada")}`;
    },
    mostrarPista(): void {
      const leccion = this.leccion;
      if (!leccion || this.resuelto) return;
      this.pistaVisible = true;
    },
    verSolucion(): void {
      const leccion = this.leccion;
      if (!leccion || this.resuelto) return;
      const inicial = estadoEjercicio(leccion.ejercicio);
      if (inicial === null) return;
      const soluciones = solucionesValidas(inicial, leccion.ejercicio.paso.criterio);
      const movimiento = soluciones[0];
      if (movimiento === undefined) return;
      const resultado = aplicarMovimiento(inicial, movimiento);
      if (!resultado.ok) return;
      this.ejercicioEstado = resultado.estado;
      this.ejercicioUltimo = movimiento;
      this.resuelto = true;
      this.tipoMensaje = "acierto";
      this.mensaje = `${t("academia.solucionMostrada")} ${leccion.ejercicio.paso.textoAcierto}`;
    },
    reiniciarEjercicio(): void {
      this.iniciarEjercicio();
    },
    // --- Navegación ---
    leccionAnterior(): void {
      const anterior = LECCIONES[this.indiceLeccion - 1];
      if (anterior) this.abrirLeccion(anterior.id);
    },
    leccionSiguiente(): void {
      const siguiente = LECCIONES[this.indiceLeccion + 1];
      if (siguiente) this.abrirLeccion(siguiente.id);
    },
    emitirPracticar(): void {
      this.$emit("practicar");
    },
  },
});
</script>

<template>
  <section class="academia" :aria-labelledby="leccion ? 'titulo-leccion' : 'titulo-academia'">
    <div class="academia-escena" aria-hidden="true" />
    <div class="contenedor academia-contenido">
      <template v-if="!leccion">
        <header class="cabecera panel">
          <p class="etiqueta">{{ texto("academia.capitulo") }}</p>
          <h1 id="titulo-academia">{{ texto("academia.titulo") }}</h1>
          <p class="subtitulo">{{ texto("academia.subtitulo") }}</p>
          <p class="introduccion">{{ texto("academia.introduccion") }}</p>
        </header>

        <section class="indice" aria-labelledby="titulo-indice">
          <div class="indice-cabecera">
            <h2 id="titulo-indice">{{ texto("academia.indice") }}</h2>
            <p>{{ texto("academia.indiceDesc") }}</p>
          </div>
          <ul class="catalogo">
            <li v-for="entrada in lecciones" :key="entrada.id" class="volumen">
              <button
                type="button"
                class="libro panel"
                :aria-label="texto('academia.abrir', { numero: entrada.numero, titulo: entrada.titulo })"
                @click="abrirLeccion(entrada.id)"
              >
                <span class="libro-portada">
                  <img
                    :src="`/art/jade-vi/academia-${entrada.id}.webp`"
                    alt=""
                    width="600"
                    height="800"
                    draggable="false"
                  >
                </span>
                <span class="libro-cartela">
                  <span class="libro-numero etiqueta" aria-hidden="true">{{ entrada.numero }}</span>
                  <span class="libro-titulo">{{ entrada.titulo }}</span>
                  <span class="libro-resumen">{{ entrada.resumen }}</span>
                  <span class="libro-conceptos">
                    <span v-for="concepto in entrada.conceptos" :key="concepto" class="chip">
                      {{ concepto }}
                    </span>
                  </span>
                  <span class="libro-accion">{{ texto("academia.abrirLeccion") }}</span>
                </span>
              </button>
            </li>
          </ul>
        </section>
      </template>

      <template v-else>
        <header class="leccion-cabecera panel">
          <img
            class="leccion-portada"
            :src="`/art/jade-vi/academia-${leccion.id}.webp`"
            alt=""
            width="600"
            height="800"
            draggable="false"
          >
          <div class="leccion-identidad">
            <p class="etiqueta">{{ texto("academia.leccion", { numero: leccion.numero }) }}</p>
            <h1 id="titulo-leccion">{{ leccion.titulo }}</h1>
            <p class="leccion-resumen">{{ leccion.resumen }}</p>
            <p class="leccion-variante etiqueta">
              {{ texto("academia.variante", { variante: nombreVariante }) }}
            </p>
            <ul class="conceptos" :aria-label="texto('academia.conceptos')">
              <li v-for="concepto in leccion.conceptos" :key="concepto" class="chip">
                {{ concepto }}
              </li>
            </ul>
          </div>
          <button class="boton secundario volver" type="button" @click="volverAlIndice">
            {{ texto("academia.volver") }}
          </button>
        </header>

        <article class="lectura panel">
          <p class="etiqueta">{{ texto("academia.ficha") }}</p>
          <div class="prosa">
            <p v-for="(parrafo, indice) in leccion.explicacion" :key="indice">{{ parrafo }}</p>
          </div>
          <blockquote class="principio">
            <span class="etiqueta">{{ texto("academia.principio") }}</span>
            <p>{{ leccion.principio }}</p>
          </blockquote>
          <aside class="conclusion-leccion">
            <span class="etiqueta">{{ texto("academia.conclusion") }}</span>
            <p>{{ leccion.conclusion }}</p>
          </aside>
        </article>

        <section class="taller panel" :aria-label="texto('academia.titulo')">
          <div
            class="fases"
            role="tablist"
            :aria-label="`${texto('academia.faseDemostracion')} · ${texto('academia.fasePractica')}`"
          >
            <button
              id="tab-demostracion"
              ref="tabDemostracion"
              type="button"
              role="tab"
              class="fase"
              :class="{ activa: fase === 'demostracion' }"
              :aria-selected="fase === 'demostracion'"
              aria-controls="panel-demostracion"
              :tabindex="fase === 'demostracion' ? 0 : -1"
              @click="cambiarFase('demostracion')"
              @keydown="alPulsarFase"
            >
              {{ texto("academia.faseDemostracion") }}
            </button>
            <button
              id="tab-practica"
              ref="tabPractica"
              type="button"
              role="tab"
              class="fase"
              :class="{ activa: fase === 'practica' }"
              :aria-selected="fase === 'practica'"
              aria-controls="panel-practica"
              :tabindex="fase === 'practica' ? 0 : -1"
              @click="cambiarFase('practica')"
              @keydown="alPulsarFase"
            >
              {{ texto("academia.fasePractica") }}
            </button>
          </div>

          <div class="tablero-zona">
            <TableroAjedrez
              v-if="fase === 'demostracion' && demoEstado"
              :estado="demoEstado"
              :ultimo-movimiento="demoUltimo"
              solo-lectura
              animar
            />
            <TableroAjedrez
              v-else-if="fase === 'practica' && ejercicioEstado"
              :estado="ejercicioEstado"
              :ultimo-movimiento="ejercicioUltimo"
              :deshabilitado="resuelto"
              @mover="intentarJugada"
            />
          </div>

          <div
            v-if="fase === 'demostracion'"
            id="panel-demostracion"
            role="tabpanel"
            aria-labelledby="tab-demostracion"
            class="fase-contenido"
          >
            <div class="fase-cabecera">
              <h2>{{ texto("academia.demostracion") }}</h2>
              <span class="paso">
                {{
                  demoPaso > 0
                    ? texto("academia.paso", { n: demoPaso, total: demoTotal })
                    : texto("academia.demoPasos", { total: demoTotal })
                }}
              </span>
            </div>

            <fieldset class="segmentos" :aria-label="texto('academia.demoPasosIndicador')">
              <button
                v-for="n in demoTotal"
                :key="n"
                type="button"
                class="segmento"
                :class="{ completo: n <= demoPaso, actual: n === demoPaso }"
                :aria-current="n === demoPaso ? 'step' : undefined"
                :aria-label="texto('academia.verPaso', { n, total: demoTotal })"
                @click="irAPasoDemo(n)"
              >
                <span aria-hidden="true">{{ n }}</span>
              </button>
            </fieldset>

            <p class="demo-texto" role="status" aria-live="polite">{{ demoTexto }}</p>
            <p v-if="demoCompleta" class="demo-completa etiqueta">
              {{ texto("academia.demoCompleta") }}
            </p>
            <p v-if="demoCompleta" class="demo-cierre">{{ leccion.demostracion.cierre }}</p>

            <div class="controles">
              <button
                class="boton secundario demo-anterior"
                type="button"
                :disabled="demoPaso === 0"
                @click="retrocederDemo"
              >
                {{ texto("academia.pasoAnterior") }}
              </button>
              <button class="boton primario demo-principal" type="button" @click="avanzarDemo">
                {{ demoCompleta ? texto("academia.practicarLoAprendido") : texto("academia.siguientePaso") }}
              </button>
              <button
                class="boton fantasma demo-reiniciar"
                type="button"
                :disabled="demoPaso === 0"
                @click="reiniciarDemo"
              >
                {{ texto("academia.reiniciar") }}
              </button>
            </div>
          </div>

          <div
            v-else
            id="panel-practica"
            role="tabpanel"
            aria-labelledby="tab-practica"
            class="fase-contenido"
          >
            <div class="fase-cabecera">
              <h2>{{ texto("academia.ejercicio") }}</h2>
              <span class="etiqueta">{{ texto("academia.interactivo") }}</span>
            </div>
            <p class="enunciado">{{ leccion.ejercicio.paso.enunciado }}</p>
            <p class="mensaje" :class="`mensaje-${tipoMensaje}`" role="status" aria-live="polite">
              <template v-if="mensaje">
                <span class="mensaje-etiqueta etiqueta">{{ texto(etiquetaMensaje) }}</span>
                {{ mensaje }}
              </template>
            </p>
            <p v-if="pistaVisible" class="pista" role="status" aria-live="polite">
              <span class="etiqueta">{{ texto("academia.pista") }}</span>
              {{ leccion.ejercicio.paso.pista }}
            </p>
            <p v-if="resuelto" class="conclusion">
              <span class="etiqueta">{{ texto("academia.conclusion") }}</span>
              {{ leccion.ejercicio.conclusion }}
            </p>
            <div class="controles">
              <button class="boton secundario" type="button" :disabled="resuelto" @click="mostrarPista">
                {{ texto("academia.pista") }}
              </button>
              <button class="boton secundario" type="button" :disabled="resuelto" @click="verSolucion">
                {{ texto("academia.solucion") }}
              </button>
              <button class="boton fantasma" type="button" @click="reiniciarEjercicio">
                {{ texto("academia.reiniciar") }}
              </button>
            </div>
            <p v-if="!resuelto" class="ayuda">{{ texto("academia.eligePieza") }}</p>
          </div>
        </section>

        <section class="practicar panel">
          <p class="practicar-desc">{{ texto("academia.practicarDesc") }}</p>
          <button class="boton primario" type="button" @click="emitirPracticar">
            {{ texto("academia.practicar") }}
          </button>
        </section>

        <nav class="navegacion" :aria-label="texto('academia.indice')">
          <button class="boton secundario" type="button" :disabled="!hayAnterior" @click="leccionAnterior">
            <span class="nav-etiqueta">{{ texto("academia.anterior") }}</span>
            <span v-if="destinoAnterior" class="nav-titulo">{{ destinoAnterior.titulo }}</span>
          </button>
          <button class="boton secundario" type="button" :disabled="!haySiguiente" @click="leccionSiguiente">
            <span class="nav-etiqueta">{{ texto("academia.siguiente") }}</span>
            <span v-if="destinoSiguiente" class="nav-titulo">{{ destinoSiguiente.titulo }}</span>
          </button>
        </nav>
      </template>
    </div>
  </section>
</template>

<style scoped>
.academia {
  position: relative;
  isolation: isolate;
  padding-block: clamp(1rem, 2.4vw, 2rem) clamp(2rem, 4vw, 3rem);
  min-width: 0;
}

.academia-escena {
  position: absolute;
  inset: -1.5rem 0 auto 0;
  z-index: -1;
  height: min(64svh, 620px);
  pointer-events: none;
  background: var(--jv-escena-biblioteca) center top / cover no-repeat;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%);
}

.academia-escena::after {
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

.academia-contenido {
  display: grid;
  gap: clamp(1.1rem, 2.4vw, 1.8rem);
  min-width: 0;
}

.academia *,
.academia *::before,
.academia *::after {
  min-width: 0;
}

h1,
h2 {
  margin: 0;
  font-family: var(--jv-font-display);
  line-height: var(--jv-leading-display);
}

h1 {
  font-size: clamp(1.4rem, 2.7vw, 1.95rem);
}

h2 {
  font-size: clamp(1rem, 1.5vw, 1.18rem);
}

p {
  margin: 0;
}

.etiqueta {
  margin: 0;
}

.cabecera,
.leccion-cabecera,
.practicar.panel {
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

.cabecera {
  display: grid;
  gap: 0.55rem;
  padding: clamp(1rem, 2.6vw, 1.8rem);
}

.cabecera h1 {
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-jade-panel-text);
  -webkit-text-fill-color: transparent;
}

.leccion-cabecera h1 {
  background-image: none;
  color: var(--jv-jade-panel-gold);
  font-size: clamp(1.3rem, 2.45vw, 1.8rem);
  line-height: 2;
  -webkit-text-fill-color: currentColor;
}

.practicar h2 {
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.cabecera .etiqueta,
.leccion-cabecera .etiqueta,
.leccion-cabecera .leccion-variante {
  color: var(--jv-jade-panel-text-soft);
}

.subtitulo {
  color: var(--jv-jade-panel-text-soft);
  font-size: clamp(1.05rem, 1.8vw, 1.3rem);
  font-style: italic;
}

.introduccion {
  color: var(--jv-jade-panel-text-soft);
  max-width: 68ch;
}

.indice {
  display: grid;
  gap: 1rem;
}

.indice-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem 1rem;
  padding: 0.55rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 55%, var(--jv-border));
  border-radius: var(--jv-radius-l);
  background: color-mix(in srgb, var(--jv-bg) 84%, transparent);
  box-shadow: var(--jv-shadow-soft);
  backdrop-filter: blur(7px);
}

.indice-cabecera p {
  color: var(--jv-text-soft);
  font-size: 0.95rem;
}

.catalogo {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(1rem, 2vw, 1.5rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

.volumen {
  display: flex;
}

.libro {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
  padding: 0.7rem;
  color: var(--jv-text);
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva);
}

.libro:hover,
.libro:focus-visible {
  transform: translateY(-3px);
  border-color: var(--jv-gold);
}

.libro-portada {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  padding: 0.35rem;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 48%, var(--jv-border));
  border-radius: var(--jv-radius-m);
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--jv-surface-2) 86%, var(--jv-gold) 14%),
    var(--jv-surface-2)
  );
  box-shadow: var(--jv-shadow-soft);
}

.libro-portada img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--jv-radius-s);
  object-fit: contain;
}

.libro-cartela {
  display: grid;
  gap: 0.45rem;
  flex: 1;
}

.libro-numero {
  justify-self: start;
  padding-inline-start: 0.45rem;
  border-inline-start: 2px solid var(--jv-gold);
}

.libro-titulo {
  background-image: none;
  color: var(--jv-gold);
  font-family: var(--jv-font-display);
  font-size: clamp(0.86rem, 0.98vw, 0.98rem);
  font-weight: 700;
  line-height: 2.05;
  -webkit-text-fill-color: currentColor;
}

.libro-resumen {
  color: var(--jv-text-soft);
  font-size: 0.94rem;
  line-height: 1.55;
}

.libro-conceptos,
.conceptos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.libro-accion {
  align-self: end;
  margin-top: auto;
  padding-top: 0.55rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-border) 55%, transparent);
  color: var(--jv-gold);
  font-family: var(--jv-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.leccion-cabecera {
  display: grid;
  grid-template-columns: minmax(8.5rem, 12rem) minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem clamp(1.1rem, 2.5vw, 1.8rem);
  padding: clamp(1rem, 2.2vw, 1.5rem);
}

.leccion-portada {
  display: block;
  width: 100%;
  max-width: 12rem;
  height: auto;
  aspect-ratio: 3 / 4;
  padding: 0.3rem;
  object-fit: cover;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 62%, transparent);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-jade-panel-3) 55%, transparent);
  box-shadow: var(--jv-shadow-soft);
}

.leccion-identidad {
  display: grid;
  gap: 0.5rem;
}

.leccion-resumen {
  color: var(--jv-jade-panel-text-soft);
  font-style: italic;
}

.leccion-cabecera .volver {
  border-color: color-mix(in srgb, var(--jv-gold) 58%, var(--jv-jade-panel-1));
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.1), rgba(0, 0, 0, 0.16));
  color: var(--jv-jade-panel-text);
}

.leccion-cabecera .volver:hover:not(:disabled) {
  border-color: var(--jv-gold-bright);
  background: linear-gradient(180deg, rgba(255, 246, 218, 0.18), rgba(0, 0, 0, 0.1));
  color: var(--jv-jade-panel-text);
}

.lectura {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 0.42fr);
  grid-template-areas:
    "etiqueta etiqueta"
    "prosa conclusion"
    "principio conclusion";
  gap: 1rem clamp(1rem, 2.6vw, 2rem);
  align-items: start;
  padding: clamp(1rem, 2.4vw, 1.75rem);
}

.lectura > .etiqueta {
  grid-area: etiqueta;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid color-mix(in srgb, var(--jv-gold) 45%, var(--jv-border));
}

.prosa {
  grid-area: prosa;
  display: grid;
  gap: 0.85rem;
  max-width: 68ch;
  font-size: clamp(1rem, 1.5vw, 1.1rem);
  line-height: 1.65;
}

.principio,
.conclusion-leccion {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0.9rem 1rem;
  border-left: 3px solid var(--jv-gold);
  border-radius: 0 var(--jv-radius-m) var(--jv-radius-m) 0;
}

.principio {
  grid-area: principio;
  background: color-mix(in srgb, var(--jv-gold) 8%, transparent);
}

.principio p,
.conclusion-leccion p {
  font-size: clamp(1rem, 1.6vw, 1.12rem);
  line-height: 1.55;
}

.principio p {
  font-style: italic;
}

.conclusion-leccion {
  grid-area: conclusion;
  align-self: start;
  padding: 1rem 1.1rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 52%, var(--jv-border));
  border-left: 3px solid var(--jv-gold);
  border-radius: var(--jv-radius-m);
  background:
    var(--jv-grano),
    linear-gradient(165deg, var(--jv-jade-panel-1), var(--jv-jade-panel-2) 54%, var(--jv-jade-panel-3));
  background-blend-mode: soft-light, normal;
  color: var(--jv-jade-panel-text);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 26%, transparent),
    var(--jv-shadow-soft);
}

.conclusion-leccion .etiqueta {
  color: var(--jv-jade-panel-text-soft);
}

.conclusion-leccion p {
  color: var(--jv-jade-panel-text);
}

.taller {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 1.1rem clamp(1rem, 2.5vw, 1.8rem);
  align-items: start;
  padding: clamp(1rem, 2.2vw, 1.5rem);
}

.fases {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  justify-self: center;
  padding: 0.25rem;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: color-mix(in srgb, var(--jv-lacquer) 24%, transparent);
}

.fase {
  min-height: 44px;
  padding: 0.5rem 1rem;
  border: 1px solid transparent;
  border-radius: var(--jv-radius-s);
  background: transparent;
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
}

.fase:hover {
  color: var(--jv-text);
  background: color-mix(in srgb, var(--jv-surface-2) 75%, transparent);
}

.fase.activa {
  border-color: var(--jv-gold);
  background: var(--jv-accent-jade);
  color: var(--jv-accent-jade-ink);
}

.tablero-zona {
  display: grid;
  place-items: center;
  width: 100%;
  padding: clamp(0.45rem, 1.1vw, 0.8rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 58%, var(--jv-border));
  border-radius: var(--jv-radius-xl);
  background:
    var(--jv-grano),
    radial-gradient(
      ellipse at 50% 0%,
      color-mix(in srgb, var(--jv-accent-jade) 18%, transparent),
      transparent 64%
    ),
    var(--jv-textura-madera) center / 150px repeat,
    color-mix(in srgb, var(--jv-surface) 92%, transparent);
  background-blend-mode: soft-light, normal, soft-light, normal;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 24%, transparent),
    var(--jv-shadow);
}

.tablero-zona :deep(.tablero) {
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
}

.fase-contenido {
  display: grid;
  gap: 0.8rem;
  align-content: start;
  padding: clamp(0.85rem, 1.8vw, 1.15rem);
  border: 1px solid color-mix(in srgb, var(--jv-border) 70%, var(--jv-gold));
  border-radius: var(--jv-radius-l);
  background: color-mix(in srgb, var(--jv-surface-2) 42%, transparent);
}

.fase-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem 0.85rem;
}

.paso {
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.85rem;
}

.segmentos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  border: 0;
}

.segmento {
  display: grid;
  place-items: center;
  min-width: 40px;
  min-height: 40px;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--jv-border-strong);
  border-radius: var(--jv-radius-s);
  background: var(--jv-surface-2);
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
}

.segmento.completo {
  border-color: var(--jv-gold);
  color: var(--jv-gold);
}

.segmento.actual {
  border-color: var(--jv-accent-jade);
  background: var(--jv-accent-jade);
  color: var(--jv-accent-jade-ink);
}

.demo-texto,
.enunciado {
  line-height: 1.55;
}

.demo-texto {
  min-height: 4.65em;
}

.demo-cierre {
  padding: 0.7rem 0.85rem;
  border-left: 3px solid var(--jv-gold);
  background: color-mix(in srgb, var(--jv-gold) 8%, transparent);
  line-height: 1.5;
}

.demo-completa {
  color: var(--jv-accent-jade);
}

.controles,
.navegacion {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.controles .boton {
  flex: 1 1 auto;
}

.mensaje {
  min-height: 1.5em;
  line-height: 1.5;
}

.mensaje:not(:empty) {
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--jv-border);
  border-radius: var(--jv-radius-m);
  background: var(--jv-surface-2);
}

.mensaje-etiqueta {
  display: block;
  margin-bottom: 0.15rem;
}

.mensaje-acierto {
  border-color: color-mix(in srgb, var(--jv-accent-jade) 65%, var(--jv-border));
}

.mensaje-acierto .mensaje-etiqueta {
  color: var(--jv-accent-jade);
}

.mensaje-error {
  border-color: color-mix(in srgb, var(--jv-accent-cinnabar) 70%, var(--jv-border));
  color: var(--jv-accent-cinnabar);
}

.mensaje-error .mensaje-etiqueta {
  color: var(--jv-accent-cinnabar);
}

.pista,
.conclusion {
  padding: 0.6rem 0.75rem;
  border-left: 3px solid var(--jv-accent-jade);
  background: color-mix(in srgb, var(--jv-accent-jade) 8%, transparent);
  line-height: 1.5;
}

.pista .etiqueta,
.conclusion .etiqueta {
  display: block;
  margin-bottom: 0.15rem;
  color: var(--jv-accent-jade);
}

.ayuda {
  color: var(--jv-text-soft);
  font-size: 0.9rem;
}

.practicar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem 1.2rem;
  padding: clamp(1rem, 2vw, 1.35rem);
}

.practicar-desc {
  flex: 1 1 22rem;
  color: var(--jv-jade-panel-text-soft);
}

.practicar .boton.primario {
  border-color: color-mix(in srgb, var(--jv-gold-bright) 76%, var(--jv-border));
  background: linear-gradient(
    180deg,
    var(--jv-gold),
    color-mix(in srgb, var(--jv-gold) 82%, var(--jv-gold-deep))
  );
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--jv-gold-bright) 45%, transparent),
    0 4px 12px color-mix(in srgb, var(--jv-lacquer) 32%, transparent);
  color: var(--jv-gold-ink);
}

.practicar .boton.primario:hover:not(:disabled) {
  border-color: var(--jv-gold-bright);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--jv-gold) 88%, var(--jv-gold-bright)),
    var(--jv-gold)
  );
  color: var(--jv-gold-ink);
}

.navegacion {
  justify-content: space-between;
}

.navegacion .boton {
  display: grid;
  justify-content: start;
  justify-items: start;
  gap: 0.15rem;
  flex: 1 1 16rem;
  max-width: 100%;
  padding-block: 0.65rem;
  text-align: left;
}

.navegacion .boton:last-child {
  justify-content: end;
  justify-items: end;
  text-align: right;
}

.nav-etiqueta {
  color: var(--jv-text-soft);
  font-family: var(--jv-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.nav-titulo {
  color: var(--jv-text);
  font-family: var(--jv-font-title);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.2;
}

@media (max-width: 1024px) {
  .catalogo {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .leccion-cabecera {
    grid-template-columns: minmax(6.5rem, 9rem) minmax(0, 1fr);
  }

  .volver {
    grid-column: 1 / -1;
    justify-self: start;
  }
}

@media (max-width: 860px) {
  .lectura {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "etiqueta"
      "prosa"
      "principio"
      "conclusion";
  }

  .taller {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .catalogo {
    grid-template-columns: minmax(0, 1fr);
  }

  .academia-escena {
    height: min(52svh, 460px);
  }
}

@media (max-width: 560px) {
  .leccion-cabecera {
    grid-template-columns: minmax(0, 1fr);
  }

  .leccion-portada {
    max-width: 10rem;
  }
}

@media (max-width: 520px) {
  .controles .boton,
  .navegacion .boton {
    flex-basis: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .libro:hover,
  .libro:focus-visible {
    transform: none;
  }
}
</style>
