<script lang="ts">
/**
 * Cabecera y lectura de una lección de la Academia, con capitular decorativa.
 */
import { defineComponent, type PropType } from "vue";
import type { Leccion } from "../../academia/index.ts";
import { VARIANTES } from "../../motor/index.ts";
import { rutaPublica } from "../arte.ts";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";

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
  name: "LecturaLeccion",
  directives: { revelar: vRevelar },
  props: {
    leccion: { type: Object as PropType<Leccion>, required: true },
  },
  emits: {
    volver: () => true,
  },
  computed: {
    capitularPrimera(): string | null {
      const parrafo = this.leccion.explicacion[0];
      return parrafo === undefined ? null : this.capitularDe(parrafo);
    },
    nombreVariante(): string {
      return VARIANTES[this.leccion.demostracion.variante].nombre;
    },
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
  },
});
</script>

<template>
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
    <button class="boton secundario volver" type="button" @click="$emit('volver')">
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
</template>

<style scoped src="../estilos/academia-comun.css"></style>

<style scoped src="../estilos/academia-lectura.css"></style>
