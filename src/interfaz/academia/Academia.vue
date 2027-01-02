<script lang="ts">
/**
 * Academia de Estrategia: orquesta índice, lectura y taller de cada lección.
 */
import { defineComponent, type PropType } from "vue";
import { LECCIONES, type Leccion } from "../../academia/index.ts";
import { type ClaveTexto, t } from "../textos.ts";
import IndiceAcademia from "./IndiceAcademia.vue";
import LecturaLeccion from "./LecturaLeccion.vue";
import TallerLeccion from "./TallerLeccion.vue";

export default defineComponent({
  name: "AcademiaEstrategia",
  components: { IndiceAcademia, LecturaLeccion, TallerLeccion },
  props: {
    leccionInicial: { type: String as PropType<string | null>, default: null },
  },
  emits: {
    practicar: () => true,
  },
  data() {
    return {
      leccionActiva: null as string | null,
    };
  },
  computed: {
    leccion(): Leccion | null {
      return LECCIONES.find((leccion) => leccion.id === this.leccionActiva) ?? null;
    },
    indiceLeccion(): number {
      return LECCIONES.findIndex((leccion) => leccion.id === this.leccionActiva);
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
      const raiz = document.scrollingElement ?? document.documentElement;
      raiz.scrollTop = 0;
    },
    volverAlIndice(): void {
      this.leccionActiva = null;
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
        <IndiceAcademia @abrir="abrirLeccion" />
      </template>

      <template v-else>
        <LecturaLeccion :leccion="leccion" @volver="volverAlIndice" />

        <TallerLeccion :key="leccion.id" :leccion="leccion" />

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

<style scoped src="../estilos/academia-comun.css"></style>

<style scoped src="../estilos/academia-base.css"></style>
