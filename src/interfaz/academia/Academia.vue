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
} from "../../academia/index.ts";
import { aplicarMovimiento, type EstadoPartida, type Movimiento, VARIANTES } from "../../motor/index.ts";
import { MEDALLON_CABECERA, rutaPublica } from "../arte.ts";
import CabeceraSeccion from "../comun/CabeceraSeccion.vue";
import TableroAjedrez from "../juego/TableroAjedrez.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

type Fase = "demostracion" | "practica";
type TipoMensaje = "info" | "acierto" | "error";

const CAPITULARES: Readonly<Record<string, string>> = {
  e: rutaPublica("/art/jade-vi/capitulares/e.webp"),
  u: rutaPublica("/art/jade-vi/capitulares/u.webp"),
  c: rutaPublica("/art/jade-vi/capitulares/c.webp"),
  a: rutaPublica("/art/jade-vi/capitulares/a.webp"),
  l: rutaPublica("/art/jade-vi/capitulares/l.webp"),
  p: rutaPublica("/art/jade-vi/capitulares/p.webp"),
  d: rutaPublica("/art/jade-vi/capitulares/d.webp"),
};

export default defineComponent({
  name: "AcademiaEstrategia",
  components: { CabeceraSeccion, TableroAjedrez },
  directives: { revelar: vRevelar },
  props: {
    leccionInicial: { type: String as PropType<string | null>, default: null },
  },
  emits: {
    practicar: () => true,
  },
  data() {
    return {
      medallonAcademia: MEDALLON_CABECERA.academia,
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
    capitularPrimera(): string | null {
      const parrafo = this.leccion?.explicacion[0];
      return parrafo === undefined ? null : this.capitularDe(parrafo);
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
    rutaPublica,
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    capitularDe(parrafo: string): string | null {
      const inicial = parrafo.trimStart().charAt(0).toLowerCase();
      return CAPITULARES[inicial] ?? null;
    },
    abrirLeccion(id: string): void {
      this.leccionActiva = id;
      this.fase = "demostracion";
      this.iniciarDemo();
      this.iniciarEjercicio();
      const raiz = document.scrollingElement ?? document.documentElement;
      raiz.scrollTop = 0;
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
      this.mensaje = leccion.ejercicio.paso.textoAcierto;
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
      this.tipoMensaje = "info";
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
    <div class="academia-escena escena-ambiental" aria-hidden="true" />
    <div class="contenedor academia-contenido">
      <template v-if="!leccion">
        <CabeceraSeccion
          id-titulo="titulo-academia"
          :titulo="texto('academia.titulo')"
          :descripcion="texto('academia.subtitulo')"
          :medallon="medallonAcademia"
        />

        <section class="indice movimiento-vista" :aria-label="texto('academia.indice')">
          <ul v-revelar.grupo class="catalogo">
            <li v-for="entrada in lecciones" :key="entrada.id" class="volumen">
              <article class="libro panel">
                <span class="libro-portada">
                  <img
                    :src="rutaPublica(`/art/jade-vi/academia-${entrada.id}.webp`)"
                    alt=""
                    width="480"
                    height="581"
                    draggable="false"
                  >
                </span>
                <div class="libro-cartela">
                  <span class="libro-numero etiqueta">{{ entrada.numero }}</span>
                  <h2 class="libro-titulo">{{ entrada.titulo }}</h2>
                  <p class="libro-resumen">{{ entrada.resumen }}</p>
                </div>
                <button
                  type="button"
                  class="boton primario libro-accion"
                  :aria-label="`${texto('academia.abrirLeccion')} ${entrada.numero}: ${entrada.titulo}`"
                  @click="abrirLeccion(entrada.id)"
                >
                  {{ texto("academia.abrirLeccion") }}
                </button>
              </article>
            </li>
          </ul>
        </section>
      </template>

      <template v-else>
        <header v-revelar class="leccion-cabecera panel">
          <img
            class="leccion-portada"
            :src="rutaPublica(`/art/jade-vi/academia-${leccion.id}.webp`)"
            alt=""
            width="480"
            height="581"
            draggable="false"
          >
          <div class="leccion-identidad">
            <div class="leccion-meta">
              <span class="leccion-numero">{{ texto("academia.leccion", { numero: leccion.numero }) }}</span>
              <p class="leccion-variante">
                {{ texto("academia.variante", { variante: nombreVariante }) }}
              </p>
            </div>
            <h1 id="titulo-leccion">{{ leccion.titulo }}</h1>
            <p class="leccion-resumen">{{ leccion.resumen }}</p>
          </div>
          <button class="boton secundario volver" type="button" @click="volverAlIndice">
            {{ texto("academia.volver") }}
          </button>
        </header>

        <article v-revelar class="lectura panel" :aria-label="leccion.titulo">
          <div class="prosa">
            <p
              v-for="(parrafo, indice) in leccion.explicacion"
              :key="indice"
              :class="{ 'parrafo-capitular': indice === 0 && capitularPrimera !== null }"
            >
              <template v-if="indice === 0 && capitularPrimera !== null">
                <span class="sr-only">{{ parrafo }}</span>
                <img
                  class="capitular"
                  :src="capitularPrimera ?? ''"
                  alt=""
                  aria-hidden="true"
                  width="256"
                  height="256"
                  decoding="async"
                  draggable="false"
                ><span aria-hidden="true" v-text="parrafo.slice(1)"></span>
              </template>
              <template v-else>{{ parrafo }}</template>
            </p>
          </div>
          <blockquote class="principio">
            <span class="etiqueta principio-etiqueta">{{ texto("academia.principio") }}</span>
            <p>{{ leccion.principio }}</p>
          </blockquote>
          <div class="conclusion-leccion">
            <span class="etiqueta">{{ texto("academia.conclusion") }}</span>
            <p>{{ leccion.conclusion }}</p>
          </div>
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
              <span class="paso">{{ texto("academia.paso", { n: demoPaso, total: demoTotal }) }}</span>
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
            <div v-if="demoCompleta" class="demo-cierre">
              <span class="etiqueta demo-completa">{{ texto("academia.demoCompleta") }}</span>
              <p>{{ leccion.demostracion.cierre }}</p>
            </div>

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
                class="boton secundario demo-reiniciar"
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
            </div>
            <p class="enunciado">{{ leccion.ejercicio.paso.enunciado }}</p>
            <p
              v-if="mensaje"
              class="mensaje"
              :class="`mensaje-${tipoMensaje}`"
              role="status"
              aria-live="polite"
            >
              <span class="mensaje-etiqueta etiqueta">{{ texto(etiquetaMensaje) }}</span>
              {{ mensaje }}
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
              <button class="boton primario" type="button" :disabled="resuelto" @click="verSolucion">
                {{ texto("academia.solucion") }}
              </button>
              <button class="boton secundario" type="button" @click="reiniciarEjercicio">
                {{ texto("academia.reiniciar") }}
              </button>
            </div>
            <p v-if="!resuelto" class="ayuda">{{ texto("academia.eligePieza") }}</p>
          </div>
        </section>

        <div class="practicar">
          <button class="boton primario" type="button" @click="emitirPracticar">
            {{ texto("academia.practicar") }}
          </button>
        </div>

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
  background: var(--jv-escena-biblioteca) center top / cover no-repeat;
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
  line-height: 1.3;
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

.indice {
  display: grid;
  gap: 1rem;
}

.catalogo {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(1rem, 2vw, 1.5rem);
  margin: 0;
  padding: 0;
  list-style: none;
  align-items: stretch;
}

.volumen {
  display: flex;
}

.libro {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  flex: 1;
  width: 100%;
  padding: clamp(0.65rem, 1.2vw, 0.85rem);
  background:
    var(--jv-brillo), linear-gradient(180deg, var(--jv-ficha-contenido-1), var(--jv-ficha-contenido-2));
  color: var(--jv-text);
  text-align: left;
  transition:
    transform var(--jv-dur-micro) var(--jv-curva),
    border-color var(--jv-dur-micro) var(--jv-curva);
}

.libro:hover,
.libro:focus-within {
  border-color: var(--jv-gold);
  transform: translateY(-2px);
}

.libro-portada {
  display: block;
  width: 100%;
  line-height: 0;
}

.libro-portada img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--jv-radius-s);
  box-shadow: var(--jv-shadow-soft);
}

.libro-cartela {
  display: grid;
  gap: 0.45rem;
  flex: 1;
  align-content: start;
}

.libro-numero {
  justify-self: start;
  color: var(--jv-gold);
}

.libro-titulo {
  margin: 0;
  background-image: none;
  color: var(--jv-gold);
  font-family: var(--jv-font-display);
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
  -webkit-text-fill-color: currentColor;
}

.libro-resumen {
  margin: 0;
  color: var(--jv-text-soft);
  font-size: 0.92rem;
  line-height: 1.55;
}

.libro-accion {
  width: 100%;
  margin-top: auto;
}

.leccion-cabecera {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(0.75rem, 1.5vw, 1.25rem);
  min-height: 104px;
  padding: clamp(0.65rem, 1.2vw, 0.85rem) clamp(0.85rem, 1.8vw, 1.25rem);
  border: 1px solid color-mix(in srgb, var(--jv-gold) 72%, var(--jv-border));
  background:
    var(--jv-grano),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--jv-jade-panel-1) 94%, var(--jv-lacquer)) 0%,
      var(--jv-jade-panel-2) 54%,
      var(--jv-jade-panel-3) 100%
    ),
    var(--jv-textura-jade) center / 190px repeat;
  background-blend-mode: soft-light, normal, soft-light;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--jv-gold-bright) 30%, transparent),
    inset 0 0 20px rgba(0, 0, 0, 0.28),
    var(--jv-shadow-soft);
  color: var(--jv-jade-panel-text);
}

.leccion-portada {
  display: block;
  width: clamp(56px, 5.4vw, 76px);
  height: auto;
  object-fit: contain;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 45%, transparent);
  border-radius: var(--jv-radius-s);
  box-shadow: var(--jv-shadow-soft);
}

.leccion-identidad {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
}

.leccion-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
  color: var(--jv-jade-panel-gold);
  font-family: var(--jv-font);
  font-size: 0.85rem;
  font-weight: 600;
}

.leccion-meta .leccion-variante {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-weight: 500;
}

.leccion-cabecera h1 {
  margin: 0;
  background-image: var(--jv-title-gradient-inverse);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--jv-jade-panel-text);
  font-family: var(--jv-font-display);
  font-size: clamp(1.25rem, 2vw, 1.65rem);
  line-height: 1.3;
  -webkit-text-fill-color: transparent;
}

.leccion-resumen {
  margin: 0;
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font);
  font-size: 0.92rem;
  line-height: 1.45;
}

.lectura {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  grid-template-rows: auto 1fr;
  gap: 1rem clamp(1.25rem, 3vw, 2.25rem);
  align-content: start;
  align-items: start;
  padding: clamp(1rem, 2.2vw, 1.5rem);
}

.prosa {
  grid-column: 1;
  grid-row: 1 / span 2;
  display: grid;
  gap: 0.85rem;
  color: var(--jv-text);
  font-size: clamp(1rem, 1.25vw, 1.08rem);
  line-height: 1.7;
}

.parrafo-capitular {
  display: flow-root;
}

.capitular {
  float: left;
  width: 5.25rem;
  height: auto;
  margin: 0.12rem 0.7rem 0.1rem 0;
}

.principio {
  grid-column: 2;
  grid-row: 1;
  display: grid;
  gap: 0.3rem;
  margin: 0;
  padding: 0.75rem 1rem;
  border-left: 3px solid var(--jv-gold);
  border-radius: 0 var(--jv-radius-s) var(--jv-radius-s) 0;
  background: color-mix(in srgb, var(--jv-gold) 10%, transparent);
}

.principio p {
  margin: 0;
  color: var(--jv-text);
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.55;
}

.conclusion-leccion {
  grid-column: 2;
  grid-row: 2;
  align-self: start;
  display: grid;
  gap: 0.35rem;
  padding-top: 0.9rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-border) 65%, transparent);
}

.conclusion-leccion p {
  margin: 0;
  color: var(--jv-text);
  font-size: 1rem;
  line-height: 1.6;
}

.taller {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(1rem, 2vw, 1.5rem);
  align-items: start;
  padding: clamp(1rem, 2vw, 1.35rem);
}

.fases {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
  justify-self: center;
  width: min(100%, 24rem);
  padding: 0.25rem;
  border: 1px solid color-mix(in srgb, var(--jv-gold) 45%, transparent);
  border-radius: 999px;
  background: linear-gradient(180deg, var(--jv-jade-panel-2), var(--jv-jade-panel-3));
  box-shadow: var(--jv-shadow-soft);
}

.fase {
  min-height: 40px;
  padding: 0.4rem 0.9rem;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  color: var(--jv-jade-panel-text-soft);
  font-family: var(--jv-font);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: normal;
  text-transform: none;
  cursor: pointer;
  transition:
    background-color var(--jv-dur-micro) ease,
    border-color var(--jv-dur-micro) ease,
    color var(--jv-dur-micro) ease;
}

.fase:focus-visible {
  outline-offset: 2px;
}

.fase:hover:not(.activa) {
  border-color: color-mix(in srgb, var(--jv-jade-panel-gold) 40%, transparent);
  background: transparent;
  color: var(--jv-jade-panel-text);
}

.fase.activa {
  border-color: var(--jv-jade-panel-gold);
  background: color-mix(in srgb, var(--jv-jade-panel-1) 72%, var(--jv-lacquer));
  color: var(--jv-jade-panel-gold);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--jv-jade-panel-gold) 35%, transparent);
}

.tablero-zona {
  display: grid;
  place-items: center;
  width: 100%;
  padding: 0;
}

.tablero-zona :deep(.tablero) {
  width: 100%;
  max-width: 480px;
  margin-inline: auto;
}

.fase-contenido {
  display: grid;
  gap: 0.8rem;
  align-content: start;
  padding: 0;
  border: 0;
  background: none;
}

.fase-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem 0.85rem;
}

.fase-cabecera h2 {
  line-height: 1.3;
}

.paso {
  color: var(--jv-gold);
  font-family: var(--jv-font);
  font-size: 0.9rem;
  font-weight: 700;
}

.segmentos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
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
  border-radius: 999px;
  background: var(--jv-surface-2);
  color: var(--jv-text-soft);
  font-family: var(--jv-font);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--jv-dur-micro) ease,
    border-color var(--jv-dur-micro) ease,
    color var(--jv-dur-micro) ease;
}

.segmento:focus-visible {
  outline-offset: 2px;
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
  color: var(--jv-text);
  line-height: 1.6;
}

.demo-cierre {
  display: grid;
  gap: 0.3rem;
  margin: 0;
  padding: 0.65rem 0.85rem;
  border-left: 3px solid var(--jv-draw);
  border-radius: 0 var(--jv-radius-s) var(--jv-radius-s) 0;
  background: var(--jv-surface);
  color: var(--jv-text);
  line-height: 1.55;
}

.demo-cierre p {
  margin: 0;
}

.demo-completa {
  color: var(--jv-draw);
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
  margin: 0;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--jv-border);
  border-left-width: 3px;
  border-radius: var(--jv-radius-s);
  background: var(--jv-surface);
  color: var(--jv-text);
  line-height: 1.55;
}

.mensaje-etiqueta {
  display: block;
  margin-bottom: 0.15rem;
}

.mensaje-acierto {
  border-left-color: var(--jv-victory);
}

.mensaje-acierto .mensaje-etiqueta {
  color: var(--jv-victory);
}

.mensaje-error {
  border-color: var(--jv-border);
  border-left-color: var(--jv-defeat);
  color: var(--jv-text);
}

.mensaje-error .mensaje-etiqueta {
  color: var(--jv-defeat);
}

.mensaje-info {
  border-left-color: var(--jv-border-strong);
}

.mensaje-info .mensaje-etiqueta {
  color: var(--jv-text-soft);
}

.pista {
  margin: 0;
  padding: 0.6rem 0.75rem;
  border-left: 3px solid var(--jv-border-strong);
  border-radius: 0 var(--jv-radius-s) var(--jv-radius-s) 0;
  background: transparent;
  color: var(--jv-text);
  line-height: 1.55;
}

.pista .etiqueta {
  display: block;
  margin-bottom: 0.15rem;
  color: var(--jv-text-soft);
}

.conclusion {
  margin: 0;
  padding-top: 0.75rem;
  border-top: 1px solid color-mix(in srgb, var(--jv-border) 60%, transparent);
  color: var(--jv-text);
  line-height: 1.55;
}

.conclusion .etiqueta {
  display: block;
  margin-bottom: 0.15rem;
}

.ayuda {
  color: var(--jv-text-soft);
  font-size: 0.9rem;
}

.practicar {
  display: flex;
  justify-content: center;
}

.navegacion {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.navegacion .boton {
  display: grid;
  justify-content: start;
  justify-items: start;
  gap: 0.15rem;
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
  color: color-mix(in srgb, var(--jv-gold-bright) 78%, transparent);
  font-family: var(--jv-font);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.nav-titulo {
  color: var(--jv-gold-bright);
  font-family: var(--jv-font-title);
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.3;
}

@media (max-width: 1024px) {
  .catalogo {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .lectura {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: none;
    row-gap: 1.15rem;
  }

  .prosa,
  .principio,
  .conclusion-leccion {
    grid-column: 1;
    grid-row: auto;
  }

  .taller {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .leccion-cabecera {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.65rem 0.85rem;
    padding: 0.65rem 0.75rem;
  }

  .leccion-cabecera .volver {
    grid-column: 1 / -1;
    justify-self: start;
  }
}

@media (max-width: 640px) {
  .catalogo {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .navegacion {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .controles .boton {
    flex-basis: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .libro,
  .fase,
  .segmento {
    transition: none;
  }

  .libro:hover,
  .libro:focus-within {
    transform: none;
  }
}
</style>
