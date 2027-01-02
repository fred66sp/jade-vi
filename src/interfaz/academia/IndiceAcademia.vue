<script lang="ts">
/**
 * Índice de la Academia de Estrategia: cabecera de sección y catálogo de libros.
 */
import { defineComponent } from "vue";
import { LECCIONES, type Leccion } from "../../academia/index.ts";
import { MEDALLON_CABECERA, rutaPublica } from "../arte.ts";
import CabeceraSeccion from "../comun/CabeceraSeccion.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

export default defineComponent({
  name: "IndiceAcademia",
  components: { CabeceraSeccion },
  directives: { revelar: vRevelar },
  emits: {
    abrir: (id: string): boolean => typeof id === "string",
  },
  data() {
    return {
      medallonAcademia: MEDALLON_CABECERA.academia,
    };
  },
  computed: {
    lecciones(): readonly Leccion[] {
      return LECCIONES;
    },
  },
  methods: {
    rutaPublica,
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    abrir(id: string): void {
      this.$emit("abrir", id);
    },
  },
});
</script>

<template>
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
            @click="abrir(entrada.id)"
          >
            {{ texto("academia.abrirLeccion") }}
          </button>
        </article>
      </li>
    </ul>
  </section>
</template>

<style scoped src="../estilos/academia-comun.css"></style>

<style scoped src="../estilos/academia-indice.css"></style>
