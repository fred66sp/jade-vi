<script lang="ts">
/**
 * Vista de Inicio: portada editorial con identidad, caminos, variantes,
 * protagonistas, Academia y vitrina de honores. Presenta datos y emite
 * acciones; la sesión y las preferencias viven en App.
 */
import { defineComponent, type PropType } from "vue";
import type { PersonajeHumano } from "../../dominio/index.ts";
import type { NivelIa } from "../../ia/index.ts";
import type { VarianteId } from "../../motor/index.ts";
import type { Logro } from "../../progresion/index.ts";
import { rutaPublica } from "../arte.ts";
import {
  descripcionPersonaje,
  nombreNivel,
  nombrePersonaje,
  nombreRival,
  retratoPersonaje,
  retratoRival,
} from "../comun/etiquetas.ts";
import Icono from "../comun/Icono.vue";
import SeparadorOrnamental from "../comun/SeparadorOrnamental.vue";
import TableroDemo from "../juego/TableroDemo.vue";
import VitrinaLogros, { type LogroVitrina } from "../progreso/VitrinaLogros.vue";
import { vRevelar } from "../revelar.ts";
import { type ClaveTexto, t } from "../textos.ts";
import {
  indicadoresInicio,
  LECCIONES_INICIO,
  NIVELES_INICIO,
  PERSONAJES_INICIO,
  portadaAcademia,
  variantesInicio,
} from "./datos.ts";

type VistaNavegable = "juego" | "academia" | "progreso" | "configuracion";

export default defineComponent({
  name: "VistaInicio",
  components: { Icono, SeparadorOrnamental, TableroDemo, VitrinaLogros },
  directives: { revelar: vRevelar },
  props: {
    personaje: {
      type: String as PropType<PersonajeHumano>,
      required: true,
    },
    nivel: {
      type: String as PropType<NivelIa>,
      required: true,
    },
    logros: {
      type: Array as PropType<readonly LogroVitrina[]>,
      required: true,
    },
    desbloqueados: {
      type: Number,
      required: true,
    },
    resaltados: {
      type: Array as PropType<readonly Logro[]>,
      required: true,
    },
    reanudable: {
      type: Boolean,
      required: true,
    },
  },
  emits: {
    navegar: (vista: VistaNavegable): boolean => vista !== undefined,
    "abrir-variante": (variante: VarianteId): boolean => variante !== undefined,
    "abrir-leccion": (id: string): boolean => id !== undefined,
    "abrir-ficha-personaje": (personaje: PersonajeHumano): boolean => personaje !== undefined,
    "abrir-ficha-rival": (nivel: NivelIa): boolean => nivel !== undefined,
    empezar: (): boolean => true,
    continuar: (): boolean => true,
  },
  computed: {
    indicadoresInicio(): ReturnType<typeof indicadoresInicio> {
      return indicadoresInicio(this.logros.length);
    },
    variantesInicio(): ReturnType<typeof variantesInicio> {
      return variantesInicio();
    },
    personajesDisponibles(): readonly PersonajeHumano[] {
      return PERSONAJES_INICIO;
    },
    nivelesDisponibles(): readonly NivelIa[] {
      return NIVELES_INICIO;
    },
    leccionesAcademia(): typeof LECCIONES_INICIO {
      return LECCIONES_INICIO;
    },
  },
  methods: {
    rutaPublica,
    texto(clave: ClaveTexto, valores?: Record<string, string | number>): string {
      return t(clave, valores);
    },
    nombrePersonaje,
    descripcionPersonaje,
    retratoPersonaje,
    nombreNivel,
    nombreRival,
    retratoRival,
    portadaAcademia,
  },
});
</script>

<template>
  <div class="inicio">
    <section class="hero hero-portada" aria-labelledby="titulo-inicio">
      <div class="hero-escena" aria-hidden="true" />
      <div class="hero-contenido contenedor movimiento-vista">
        <div v-revelar class="hero-texto">
          <p class="etiqueta">{{ texto("inicio.capitulo") }}</p>
          <h1 id="titulo-inicio">{{ texto("inicio.titulo") }}</h1>
          <p class="hero-descripcion">{{ texto("inicio.descripcion") }}</p>
          <div class="hero-acciones">
            <button class="hero-boton hero-boton-jade" type="button" @click="$emit('empezar')">
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/botones/jugar.webp"
                alt=""
                width="128"
                height="128"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.jugar") }}</span>
            </button>
            <button class="hero-boton hero-boton-marfil" type="button" @click="$emit('navegar', 'academia')">
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/botones/academia.webp"
                alt=""
                width="128"
                height="128"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.academiaAccion") }}</span>
            </button>
            <button
              class="hero-boton hero-boton-laca hero-boton-configurar"
              type="button"
              @click="$emit('navegar', 'configuracion')"
            >
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/botones/configurar.webp"
                alt=""
                width="128"
                height="128"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.configurar") }}</span>
            </button>
            <button
              v-if="reanudable"
              class="hero-boton hero-boton-laca hero-continuar"
              type="button"
              @click="$emit('continuar')"
            >
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/botones/continuar.webp"
                alt=""
                width="128"
                height="128"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.continuar") }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="inicio-identidad" aria-labelledby="titulo-identidad">
      <div class="contenedor movimiento-vista">
        <h2 id="titulo-identidad" class="sr-only">{{ texto("inicio.indicadores") }}</h2>
        <ul v-revelar.grupo class="identidad-indicadores" :aria-label="texto('inicio.indicadores')">
          <li v-for="indicador in indicadoresInicio" :key="indicador.clave" class="identidad-indicador">
            <button class="identidad-panel" type="button" @click="$emit('navegar', indicador.vista)">
              <span class="identidad-cabecera">
                <span class="identidad-medallon" aria-hidden="true">
                  <img
                    :src="indicador.medallon"
                    alt=""
                    width="256"
                    height="256"
                    loading="lazy"
                    decoding="async"
                  >
                </span>
                <span class="identidad-texto">
                  <span class="identidad-cifra">{{ indicador.valor }}</span>
                  <span class="identidad-etiqueta">{{ texto(indicador.clave) }}</span>
                </span>
              </span>
              <span class="identidad-desc">{{ texto(indicador.descripcion) }}</span>
              <span class="identidad-accion">
                {{ texto(indicador.accion) }}
                <Icono nombre="flecha" />
              </span>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <section
      class="inicio-seccion inicio-caminos contenedor movimiento-vista"
      aria-labelledby="titulo-caminos"
    >
      <header v-revelar class="seccion-cabecera">
        <h2 id="titulo-caminos">{{ texto("inicio.caminosTitulo") }}</h2>
        <p>{{ texto("inicio.caminosDesc") }}</p>
      </header>
      <div v-revelar.grupo class="caminos-rejilla">
        <button class="camino-tarjeta" type="button" data-camino="jugar" @click="$emit('navegar', 'juego')">
          <span class="camino-ilustracion">
            <img
              :src="rutaPublica('/art/jade-vi/accesos/jugar.webp')"
              :alt="texto('inicio.camino.jugarAlt')"
              width="455"
              height="141"
              loading="lazy"
              decoding="async"
            >
          </span>
          <span class="camino-cartela">
            <span class="camino-titulo">{{ texto("inicio.camino.jugar") }}</span>
          </span>
          <span class="camino-desc">{{ texto("inicio.camino.jugarDesc") }}</span>
        </button>
        <button
          class="camino-tarjeta"
          type="button"
          data-camino="academia"
          @click="$emit('navegar', 'academia')"
        >
          <span class="camino-ilustracion">
            <img
              :src="rutaPublica('/art/jade-vi/accesos/academia.webp')"
              :alt="texto('inicio.camino.academiaAlt')"
              width="452"
              height="141"
              loading="lazy"
              decoding="async"
            >
          </span>
          <span class="camino-cartela">
            <span class="camino-titulo">{{ texto("inicio.camino.academia") }}</span>
          </span>
          <span class="camino-desc">{{ texto("inicio.camino.academiaDesc") }}</span>
        </button>
        <button
          class="camino-tarjeta"
          type="button"
          data-camino="progreso"
          @click="$emit('navegar', 'progreso')"
        >
          <span class="camino-ilustracion">
            <img
              :src="rutaPublica('/art/jade-vi/accesos/progreso.webp')"
              :alt="texto('inicio.camino.progresoAlt')"
              width="452"
              height="141"
              loading="lazy"
              decoding="async"
            >
          </span>
          <span class="camino-cartela">
            <span class="camino-titulo">{{ texto("inicio.camino.progreso") }}</span>
          </span>
          <span class="camino-desc">{{ texto("inicio.camino.progresoDesc") }}</span>
        </button>
      </div>
    </section>

    <div class="separador-ornamental" aria-hidden="true">
      <SeparadorOrnamental />
    </div>

    <section
      class="inicio-seccion inicio-variantes contenedor movimiento-vista"
      aria-labelledby="titulo-variantes"
    >
      <header v-revelar class="seccion-cabecera">
        <h2 id="titulo-variantes">{{ texto("inicio.varianteTitulo") }}</h2>
        <p>{{ texto("inicio.varianteDesc") }}</p>
      </header>
      <div v-revelar.grupo class="variantes-portada">
        <article
          v-for="variante in variantesInicio"
          :key="variante.id"
          class="variante-vista"
          :data-variante="variante.id"
        >
          <h3>{{ variante.nombre }}</h3>
          <figure
            class="variante-previa"
            :aria-label="texto('inicio.variantePrevia', { nombre: variante.nombre })"
          >
            <TableroDemo :variante="variante.id" orientacion="blancas" />
          </figure>
          <p class="variante-desc">{{ variante.descripcion }}</p>
          <div class="variante-datos">
            <span class="chip">{{ variante.fila }}</span>
            <span class="chip">{{ variante.promociones }}</span>
          </div>
          <button
            class="hero-boton hero-boton-laca variante-accion"
            type="button"
            :aria-label="`${texto('inicio.varianteAccion')}: ${variante.nombre}`"
            @click="$emit('abrir-variante', variante.id)"
          >
            <img
              class="hero-boton-icono"
              src="/art/jade-vi/portada/botones/configurar.webp"
              alt=""
              width="128"
              height="128"
              decoding="async"
            >
            {{ texto("inicio.varianteAccion") }}
          </button>
        </article>
      </div>
    </section>

    <div class="separador-ornamental" aria-hidden="true">
      <SeparadorOrnamental />
    </div>

    <section
      class="inicio-seccion inicio-protagonistas contenedor movimiento-vista"
      aria-labelledby="titulo-protagonistas"
    >
      <header v-revelar class="seccion-cabecera seccion-cabecera-centrada">
        <h2 id="titulo-protagonistas">{{ texto("inicio.protagonistasTitulo") }}</h2>
      </header>
      <div class="protagonistas-rejilla">
        <article class="protagonistas-panel personalidades">
          <header class="protagonistas-cabecera">
            <h3>{{ texto("inicio.personalidadTitulo") }}</h3>
            <p class="protagonistas-desc">{{ texto("inicio.personalidadDesc") }}</p>
          </header>
          <div v-revelar.grupo class="protagonistas-lista">
            <button
              v-for="personajeItem in personajesDisponibles"
              :key="personajeItem"
              class="protagonista"
              :class="{ seleccionado: personaje === personajeItem }"
              type="button"
              :aria-pressed="personaje === personajeItem"
              aria-haspopup="dialog"
              @click="$emit('abrir-ficha-personaje', personajeItem)"
            >
              <span class="protagonista-marco">
                <img
                  class="protagonista-retrato"
                  :src="retratoPersonaje(personajeItem)"
                  :alt="texto('retrato.personaje', { personaje: nombrePersonaje(personajeItem) })"
                  width="434"
                  height="362"
                  loading="lazy"
                  decoding="async"
                >
                <span v-if="personaje === personajeItem" class="protagonista-distintivo" aria-hidden="true"
                  >◆</span
                >
              </span>
              <span class="protagonista-nombre">{{ nombrePersonaje(personajeItem) }}</span>
              <span class="protagonista-desc">{{ descripcionPersonaje(personajeItem) }}</span>
              <span v-if="personaje === personajeItem" class="sr-only">
                {{ texto("inicio.seleccionado") }}
              </span>
            </button>
          </div>
          <div class="protagonistas-pie">
            <button
              class="hero-boton hero-boton-laca protagonistas-accion"
              type="button"
              @click="$emit('navegar', 'configuracion')"
            >
              <span class="hero-boton-etiqueta">{{ texto("inicio.personalidadAccion") }}</span>
            </button>
          </div>
        </article>

        <article class="protagonistas-panel adversarios">
          <header class="protagonistas-cabecera">
            <h3>{{ texto("inicio.adversariosTitulo") }}</h3>
            <p class="protagonistas-desc">{{ texto("inicio.adversariosDesc") }}</p>
          </header>
          <div v-revelar.grupo class="protagonistas-lista">
            <button
              v-for="nivelItem in nivelesDisponibles"
              :key="nivelItem"
              class="protagonista"
              :class="{ seleccionado: nivel === nivelItem }"
              type="button"
              :aria-pressed="nivel === nivelItem"
              aria-haspopup="dialog"
              @click="$emit('abrir-ficha-rival', nivelItem)"
            >
              <span class="protagonista-marco">
                <img
                  class="protagonista-retrato"
                  :src="retratoRival(nivelItem)"
                  :alt="texto('retrato.rival', { rival: nombreNivel(nivelItem) })"
                  width="434"
                  height="362"
                  loading="lazy"
                  decoding="async"
                >
                <span v-if="nivel === nivelItem" class="protagonista-distintivo" aria-hidden="true">◆</span>
              </span>
              <span class="protagonista-nombre">{{ nombreRival(nivelItem) }}</span>
              <span class="protagonista-nivel">{{ nombreNivel(nivelItem) }}</span>
              <span v-if="nivel === nivelItem" class="sr-only">
                {{ texto("inicio.seleccionado") }}
              </span>
            </button>
          </div>
          <div class="protagonistas-pie">
            <button
              class="hero-boton hero-boton-laca protagonistas-accion"
              type="button"
              @click="$emit('navegar', 'configuracion')"
            >
              <span class="hero-boton-etiqueta">{{ texto("inicio.adversariosAccion") }}</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <div class="separador-ornamental" aria-hidden="true">
      <SeparadorOrnamental />
    </div>

    <section class="inicio-seccion inicio-biblioteca contenedor" aria-labelledby="titulo-academia-inicio">
      <div class="inicio-biblioteca-panel">
        <div class="inicio-biblioteca-escena" aria-hidden="true" />
        <div class="inicio-biblioteca-contenido movimiento-vista">
          <div v-revelar class="inicio-biblioteca-texto">
            <p class="etiqueta">{{ texto("inicio.academiaEtiqueta") }}</p>
            <h2 id="titulo-academia-inicio">{{ texto("inicio.academiaTitulo") }}</h2>
            <p class="inicio-biblioteca-desc">{{ texto("inicio.academiaDesc") }}</p>
            <button
              class="hero-boton hero-boton-marfil biblioteca-accion"
              type="button"
              @click="$emit('navegar', 'academia')"
            >
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/botones/academia.webp"
                alt=""
                width="128"
                height="128"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.academiaAccion") }}</span>
            </button>
          </div>
          <ul v-revelar.grupo class="inicio-tratados" :aria-label="texto('inicio.academiaEtiqueta')">
            <li v-for="leccion in leccionesAcademia" :key="leccion.id" class="inicio-tratado-item">
              <button
                class="inicio-tratado"
                type="button"
                :aria-label="texto('academia.abrir', { numero: leccion.numero, titulo: leccion.titulo })"
                @click="$emit('abrir-leccion', leccion.id)"
              >
                <span class="inicio-tratado-portada">
                  <img
                    :src="portadaAcademia(leccion.id)"
                    alt=""
                    width="480"
                    height="580"
                    loading="lazy"
                    decoding="async"
                  >
                </span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <div class="separador-ornamental" aria-hidden="true">
      <SeparadorOrnamental />
    </div>

    <section v-revelar class="inicio-honores contenedor" aria-labelledby="titulo-honores">
      <h2 id="titulo-honores" class="sr-only">{{ texto("inicio.vitrinaTitulo") }}</h2>
      <VitrinaLogros
        :logros="logros"
        :desbloqueados="desbloqueados"
        :titulo="texto('inicio.vitrinaTitulo')"
        :subtitulo="texto('inicio.vitrinaSubtituloPersonaje', { personaje: nombrePersonaje(personaje) })"
        :resaltados="resaltados"
      >
        <template #pie>
          <div class="inicio-honores-pie">
            <p class="inicio-honores-contador">
              {{
                texto("inicio.vitrinaContador", {
                  personaje: nombrePersonaje(personaje),
                  n: desbloqueados,
                  total: logros.length,
                })
              }}
            </p>
            <button
              class="hero-boton hero-boton-marfil inicio-honores-accion"
              type="button"
              @click="$emit('navegar', 'progreso')"
            >
              <img
                class="hero-boton-icono"
                src="/art/jade-vi/portada/honors-medallion.webp"
                alt=""
                width="256"
                height="256"
                decoding="async"
              >
              <span class="hero-boton-etiqueta">{{ texto("inicio.vitrinaAccion") }}</span>
            </button>
          </div>
        </template>
      </VitrinaLogros>
    </section>
  </div>
</template>

<style scoped src="../estilos/comunes.css"></style>

<style scoped src="../estilos/inicio-base.css"></style>

<style scoped>
.variante-previa :deep(.tablero) {
  width: 100%;
  max-width: 250px;
  margin-inline: auto;
}
</style>

<style scoped src="../estilos/inicio-portada.css"></style>

<style scoped>
.inicio-honores :deep(.vitrina) {
  width: 100%;
  max-width: none;
  margin: 0 0 clamp(1.25rem, 2.5vw, 2rem);
}
@media (min-width: 900px) {
  .inicio-honores :deep(.vitrina-medallas) {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
</style>

<style scoped src="../estilos/inicio-responsive.css"></style>
